// fishing.js — the rules of the cast, the bite and the fight.
// Aim with the mouse, hold to charge, release to throw. Where the bobber
// lands picks the water; the water and the hour pick the fish. Hook inside
// the bite window, then reel against tension: holding gains line and winds
// tension up, a surging fish spikes it, and the red end snaps the line.

import { ANGLER, HORIZON_Y, zoneAtX } from './config.js';
import { clamp, lerp } from './random.js';
import { rollIndividual, rollSpecies } from './species.js';
import { breakStreak, recordCatch, say, spawnRipple, spawnSplash } from './world.js';
import { sfx } from './audio.js';

export const ROD_TIP = { x: ANGLER.x + 148, y: ANGLER.feetY - 196 };

// How far a full-power cast flies, by rod tier.
function maxCastX(world) {
  return 980 + world.gear.rod * 62;
}

export function beginCharge(world) {
  if (world.mode !== 'aim') return;
  world.mode = 'charging';
  world.power = 0;
  world.powerDir = 1;
}

export function updateCharge(world, dt) {
  if (world.mode !== 'charging') return;
  world.power += world.powerDir * dt * 95;
  if (world.power >= 100) { world.power = 100; world.powerDir = -1; }
  if (world.power <= 0) { world.power = 0; world.powerDir = 1; }
}

// Where a cast of the current power would land, shown as an aim marker.
export function castLandingX(world) {
  const reach = maxCastX(world);
  return lerp(500, reach, Math.pow(world.power / 100, 0.92));
}

export function releaseCast(world) {
  if (world.mode !== 'charging') return;
  const landX = castLandingX(world);
  const landY = HORIZON_Y + 66 + (landX - 500) * 0.16;
  world.mode = 'casting';
  world.castAnimT = 0;
  world.bobber = {
    x: ROD_TIP.x, y: ROD_TIP.y,
    fromX: ROD_TIP.x, fromY: ROD_TIP.y,
    landX, landY, t: 0, flight: 0.85 + world.power / 160, landed: false,
  };
  world.zone = zoneAtX(landX);
  sfx.castWhoosh();
}

function updateCasting(world, dt) {
  const bobber = world.bobber;
  bobber.t += dt / bobber.flight;
  const t = clamp(bobber.t, 0, 1);
  bobber.x = lerp(bobber.fromX, bobber.landX, t);
  const arc = Math.sin(t * Math.PI) * (150 + world.power * 1.1);
  bobber.y = lerp(bobber.fromY, bobber.landY, t) - arc;
  if (bobber.t >= 1) {
    bobber.x = bobber.landX;
    bobber.y = bobber.landY;
    bobber.landed = true;
    world.mode = 'waiting';
    world.waitT = 0;
    // Better lures and lantern light shorten the wait; deep water is slower
    // but worth it.
    const lureCut = 1 - world.gear.lure * 0.13;
    const nightCut = world.dayT > 0.9 ? 1 - world.gear.lantern * 0.1 : 1;
    world.biteAt = world.rng.range(2.4, 6.4) * lureCut * nightCut * (0.8 + world.zone.depth * 0.55);
    spawnSplash(world, bobber.x, bobber.y, 0.7);
    sfx.splash(false);
    say(world, `${world.zone.name}. Watch the bobber…`, 2.2);
  }
}

function updateWaiting(world, dt) {
  world.waitT += dt;
  const bobber = world.bobber;
  // Nibbles telegraph the real bite: little dips and rings as it nears.
  const nearness = clamp(world.waitT / world.biteAt, 0, 1);
  if (nearness > 0.55 && world.rng.chance(dt * (1.2 + nearness * 2.4))) {
    spawnRipple(world, bobber.x + world.rng.range(-14, 14), bobber.y + 3, 26);
    if (world.rng.chance(0.5)) sfx.plip();
  }
  if (world.waitT >= world.biteAt) {
    world.mode = 'bite';
    world.biteWindow = 0.95;
    spawnSplash(world, bobber.x, bobber.y, 0.55);
    sfx.bite();
  }
}

// Pressing during the wait scares the fish; pressing in the window hooks it.
export function strike(world) {
  if (world.mode === 'waiting') {
    breakStreak(world);
    world.bobber = null;
    world.mode = 'aim';
    say(world, 'Too eager — you pulled it away from its nose.', 2.4);
    sfx.escaped();
    return;
  }
  if (world.mode !== 'bite') return;
  const species = rollSpecies(world.rng, world.zone.id, world.dayT, world.gear.lure, world.gear.lantern);
  const fish = rollIndividual(world.rng, species);
  const startDistance = clamp((world.bobber.x - ROD_TIP.x) / 7.2, 34, 100);
  world.hooked = {
    ...fish,
    distance: startDistance,
    maxDistance: startDistance,
    tension: 26,
    surgeT: world.rng.range(1.4, 2.6),
    surging: 0,
    leap: 0,
    fishX: world.bobber.x,
    fishY: world.bobber.y + 10,
    fightT: 0,
  };
  world.mode = 'reeling';
  spawnSplash(world, world.bobber.x, world.bobber.y, 1.1);
  sfx.hookSet();
  sfx.splash(true);
  say(world, 'Hooked! Hold to reel — ease off when it surges!', 2.6);
}

function updateBite(world, dt) {
  world.biteWindow -= dt;
  if (world.biteWindow <= 0) {
    breakStreak(world);
    world.bobber = null;
    world.mode = 'aim';
    say(world, 'It spat the hook and melted into the reeds.', 2.4);
    sfx.escaped();
  }
}

// The fight. distance 100 -> 0 lands the fish; tension 0..100, and the line
// tier decides how much headroom past the red you really have.
function updateReeling(world, dt) {
  const fish = world.hooked;
  const species = fish.species;
  fish.fightT += dt;

  // Surge cycle: a warning shiver, then the fish runs and leaps.
  fish.surgeT -= dt;
  if (fish.surging > 0) {
    fish.surging -= dt;
    fish.leap = Math.sin(clamp(1 - fish.surging / 0.9, 0, 1) * Math.PI);
  } else {
    fish.leap = Math.max(0, fish.leap - dt * 3);
    if (fish.surgeT <= 0) {
      fish.surging = 0.9;
      fish.surgeT = world.rng.range(1.7, 3.1) / species.speed;
      sfx.surge();
      spawnSplash(world, fish.fishX, surfaceYAt(fish.fishX), 1.2);
    }
  }

  const reelPower = 13.5 + world.gear.rod * 2.4;
  const fishPull = species.strength * (2.6 + fish.kg * 0.55);
  if (world.reelHeld) {
    fish.distance -= reelPower * dt * (fish.surging > 0 ? 0.35 : 1);
    const windUp = (15 + species.strength * 9) * (fish.surging > 0 ? 2.5 : 1);
    fish.tension += windUp * dt;
    world.reelClickT -= dt;
    if (world.reelClickT <= 0) {
      world.reelClickT = 0.09;
      sfx.reelClick();
    }
  } else {
    fish.distance += fishPull * dt * (fish.surging > 0 ? 2.1 : 0.55);
    fish.tension -= 34 * dt;
  }
  if (fish.surging > 0 && !world.reelHeld) fish.tension += 7 * dt;
  fish.distance = clamp(fish.distance, 0, 112);
  fish.tension = clamp(fish.tension, 0, 130);

  // The fish's place on the water follows its distance from the dock.
  const targetX = ROD_TIP.x + 96 + fish.distance * 7.0;
  fish.fishX += (targetX - fish.fishX) * Math.min(1, dt * 5);
  fish.fishY = surfaceYAt(fish.fishX) + 12 - fish.leap * 74;

  const snapAt = 100 + world.gear.line * 7;
  if (fish.tension >= snapAt) {
    breakStreak(world);
    world.hooked = null;
    world.bobber = null;
    world.mode = 'aim';
    say(world, `Snap! The ${species.name} keeps your lure as a trophy.`, 3);
    sfx.lineSnap();
    return;
  }
  if (fish.distance >= 111) {
    breakStreak(world);
    world.hooked = null;
    world.bobber = null;
    world.mode = 'aim';
    say(world, 'It reached the deep and shook free.', 2.8);
    sfx.escaped();
    return;
  }
  if (fish.distance <= 0) landFish(world);
}

export function surfaceYAt(x) {
  return HORIZON_Y + 66 + clamp(x - 500, 0, 720) * 0.16;
}

function landFish(world) {
  const fish = world.hooked;
  const paid = recordCatch(world, fish);
  world.lastCatch = { ...fish, paid, streak: world.streak };
  world.hooked = null;
  world.bobber = null;
  world.mode = 'caught';
  spawnSplash(world, ANGLER.x + 150, ANGLER.feetY + 26, 1.3);
  sfx.splash(true);
  sfx.catchJingle(fish.species.rarity);
  sfx.coin();
}

export function dismissCatch(world) {
  if (world.mode !== 'caught') return;
  world.mode = world.dayT >= 1 ? 'dayend' : 'aim';
}

// One dispatcher the main loop calls each frame.
export function updateFishing(world, dt) {
  world.castAnimT += dt;
  updateCharge(world, dt);
  if (world.mode === 'casting') updateCasting(world, dt);
  else if (world.mode === 'waiting') updateWaiting(world, dt);
  else if (world.mode === 'bite') updateBite(world, dt);
  else if (world.mode === 'reeling') updateReeling(world, dt);

  // Rod bend follows what the line is doing, for the renderer's sake.
  let bend = 0.08;
  if (world.mode === 'charging') bend = 0.12 + (world.power / 100) * 0.5;
  else if (world.mode === 'casting') bend = Math.max(0.08, 0.75 - world.castAnimT * 1.6);
  else if (world.mode === 'bite') bend = 0.55;
  else if (world.mode === 'reeling' && world.hooked) bend = 0.3 + (world.hooked.tension / 100) * 0.75;
  world.rodBend += (bend - world.rodBend) * Math.min(1, dt * 9);
}
