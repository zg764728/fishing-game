// world.js — the state of one day on Mallowmere and the bookkeeping around
// it: clock, coins, the catch log, gear tiers, swimming fish shadows,
// ripples, splash particles, birds and fireflies. Fishing rules live in
// fishing.js; this file only holds and advances the ambient world.

import { DAY_SECONDS, GEAR, STARTING_COINS, STREAK_BONUS_CAP, STREAK_BONUS_PER, HORIZON_Y } from './config.js';
import { clamp } from './random.js';

export function createWorld(rng) {
  const world = {
    rng,
    mode: 'title',            // title | aim | charging | casting | waiting | bite | reeling | caught | dayend
    panel: null,              // null | 'book' (day log + tackle shop side by side)
    paused: false,
    shot: false,
    time: 0,                  // animation clock, seconds
    day: 1,
    dayT: 0.04,               // 0 dawn .. 1 full dark
    coins: STARTING_COINS,
    earnedToday: 0,
    caughtToday: 0,
    streak: 0,
    bestStreak: 0,
    log: {},                  // speciesId -> {count, bestKg, coins}
    bestCatch: null,          // {species, kg, cm, coins}
    gear: { rod: 0, line: 0, lure: 0, lantern: 0 },
    message: '',
    messageT: 0,
    // Tackle in the water / in the air.
    aimX: 820,
    power: 0,
    powerDir: 1,
    bobber: null,             // {x, y, vx, vy, landed}
    zone: null,
    waitT: 0,
    biteAt: 0,
    biteWindow: 0,
    hooked: null,             // {species, kg, cm, coins, distance, tension, surgeT, surgePhase, fishX, fishY, leap}
    lastCatch: null,
    reelHeld: false,
    reelClickT: 0,
    rodBend: 0,
    castAnimT: 0,
    // Ambient life.
    shadows: [],
    ripples: [],
    particles: [],
    birds: [],
    fireflies: [],
    clouds: [],
    mistSeed: rng.range(0, 100),
    birdTimer: 4,
  };
  seedAmbientLife(world);
  return world;
}

function seedAmbientLife(world) {
  const rng = world.rng;
  for (let i = 0; i < 9; i++) {
    world.shadows.push({
      x: rng.range(500, 1210),
      y: rng.range(HORIZON_Y + 46, 660),
      len: rng.range(46, 110),
      dir: rng.chance(0.5) ? 1 : -1,
      speed: rng.range(7, 20),
      wobble: rng.range(0, Math.PI * 2),
      curious: 0,
    });
  }
  for (let i = 0; i < 7; i++) {
    world.clouds.push({
      x: rng.range(-80, 1280), y: rng.range(36, 190),
      scale: rng.range(0.7, 1.7), speed: rng.range(2.5, 7),
      puffs: Array.from({ length: 5 }, () => ({ dx: rng.range(-70, 70), dy: rng.range(-14, 14), r: rng.range(22, 46) })),
    });
  }
  for (let i = 0; i < 26; i++) {
    world.fireflies.push({
      x: rng.range(60, 1240), y: rng.range(360, 640),
      phase: rng.range(0, Math.PI * 2), drift: rng.range(4, 14),
    });
  }
}

export function say(world, text, seconds = 2.6) {
  world.message = text;
  world.messageT = seconds;
}

// Advance everything that is not the fishing fight itself.
export function updateAmbient(world, dt) {
  world.time += dt;
  if (world.messageT > 0) world.messageT -= dt;

  // The day only runs while you are actually fishing.
  if (!world.shot && world.mode !== 'title' && world.mode !== 'dayend' && !world.paused && !world.panel) {
    world.dayT = clamp(world.dayT + dt / DAY_SECONDS, 0, 1);
    if (world.dayT >= 1 && world.mode !== 'reeling' && world.mode !== 'caught') {
      world.mode = 'dayend';
      world.bobber = null;
      world.hooked = null;
    }
  }

  for (const cloud of world.clouds) {
    cloud.x += cloud.speed * dt;
    if (cloud.x > 1420) cloud.x = -160;
  }

  // Fish shadows cruise; a landed bobber draws the nearest one in.
  const bobber = world.bobber && world.bobber.landed ? world.bobber : null;
  let nearest = null;
  let nearestDist = Infinity;
  for (const shadow of world.shadows) {
    shadow.wobble += dt * 2.2;
    shadow.x += shadow.dir * shadow.speed * dt;
    if (shadow.x < 455) { shadow.x = 455; shadow.dir = 1; }
    if (shadow.x > 1245) { shadow.x = 1245; shadow.dir = -1; }
    if (bobber) {
      const d = Math.abs(shadow.x - bobber.x);
      if (d < nearestDist) { nearestDist = d; nearest = shadow; }
    }
  }
  if (nearest && (world.mode === 'waiting' || world.mode === 'bite')) {
    const targetX = bobber.x + Math.sin(world.time * 1.7) * 26;
    nearest.x += clamp(targetX - nearest.x, -46 * dt, 46 * dt);
    nearest.dir = targetX >= nearest.x ? 1 : -1;
    nearest.y += clamp((bobber.y + 34) - nearest.y, -18 * dt, 18 * dt);
    nearest.curious = 1;
  }

  world.ripples = world.ripples.filter((r) => (r.age += dt) < r.life);
  for (const p of world.particles) {
    p.vy += 620 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.age += dt;
  }
  world.particles = world.particles.filter((p) => p.age < p.life);

  world.birdTimer -= dt;
  if (world.birdTimer <= 0 && world.dayT < 0.85) {
    world.birdTimer = world.rng.range(6, 15);
    const fromLeft = world.rng.chance(0.5);
    world.birds.push({
      x: fromLeft ? -30 : 1310, y: world.rng.range(70, 210),
      vx: (fromLeft ? 1 : -1) * world.rng.range(34, 58),
      flap: world.rng.range(0, Math.PI * 2),
    });
  }
  for (const bird of world.birds) {
    bird.x += bird.vx * dt;
    bird.y += Math.sin(world.time * 2 + bird.flap) * 6 * dt;
    bird.flap += dt * 9;
  }
  world.birds = world.birds.filter((b) => b.x > -60 && b.x < 1340);
}

export function spawnSplash(world, x, y, strength = 1) {
  const rng = world.rng;
  const drops = Math.round(26 * strength);
  for (let i = 0; i < drops; i++) {
    world.particles.push({
      x: x + rng.range(-8, 8), y,
      vx: rng.range(-120, 120) * strength,
      vy: rng.range(-320, -80) * Math.sqrt(strength),
      r: rng.range(2.2, 5),
      age: 0, life: rng.range(0.4, 0.85),
    });
  }
  world.ripples.push({ x, y, age: 0, life: 1.6, maxR: 46 * strength });
  world.ripples.push({ x, y, age: -0.22, life: 1.9, maxR: 74 * strength });
}

export function spawnRipple(world, x, y, maxR = 34) {
  world.ripples.push({ x, y, age: 0, life: 1.5, maxR });
}

// ---- The day book: log, coins, gear ---------------------------------------

export function recordCatch(world, caught) {
  const streakBonus = 1 + Math.min(world.streak, STREAK_BONUS_CAP) * STREAK_BONUS_PER;
  const paid = Math.round(caught.coins * streakBonus);
  world.coins += paid;
  world.earnedToday += paid;
  world.caughtToday += 1;
  world.streak += 1;
  world.bestStreak = Math.max(world.bestStreak, world.streak);
  const row = world.log[caught.species.id] || { count: 0, bestKg: 0, coins: 0 };
  row.count += 1;
  row.bestKg = Math.max(row.bestKg, caught.kg);
  row.coins += paid;
  world.log[caught.species.id] = row;
  if (!world.bestCatch || caught.kg > world.bestCatch.kg) {
    world.bestCatch = { species: caught.species, kg: caught.kg, cm: caught.cm, coins: paid };
  }
  return paid;
}

export function breakStreak(world) {
  world.streak = 0;
}

export function gearPrice(world, gearId) {
  const gear = GEAR.find((g) => g.id === gearId);
  const tier = world.gear[gearId];
  return tier >= gear.prices.length ? null : gear.prices[tier];
}

export function buyGear(world, gearId) {
  const price = gearPrice(world, gearId);
  if (price === null || world.coins < price) return false;
  world.coins -= price;
  world.gear[gearId] += 1;
  return true;
}

export function startNewDay(world) {
  world.day += 1;
  world.dayT = 0.04;
  world.caughtToday = 0;
  world.earnedToday = 0;
  world.streak = 0;
  world.log = {};
  world.bestCatch = null;
  world.bobber = null;
  world.hooked = null;
  world.lastCatch = null;
  world.panel = null;
  world.mode = 'aim';
  say(world, `Day ${world.day} on Mallowmere. First light, flat water.`, 3.4);
}
