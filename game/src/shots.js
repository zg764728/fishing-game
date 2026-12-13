// shots.js — deterministic screenshot states (?shot=cover&seed=7). Each one
// poses the real game mid-moment: the reeling fight at golden hour, a catch
// card, the day log & shop, and the title over dawn. Time is frozen and the
// RNG is seeded, so the same URL always renders the same frame.

import { speciesById } from './species.js';
import { spawnSplash } from './world.js';
import { surfaceYAt } from './fishing.js';

// A believable day already in progress, shared by the action shots.
function seedDayInProgress(world) {
  world.day = 2;
  world.coins = 342;
  world.caughtToday = 7;
  world.earnedToday = 486;
  world.streak = 3;
  world.bestStreak = 4;
  world.gear = { rod: 2, line: 1, lure: 2, lantern: 1 };
  world.log = {
    petalfin: { count: 2, bestKg: 0.3, coins: 18 },
    copperdace: { count: 1, bestKg: 0.7, coins: 24 },
    reedwhisper: { count: 2, bestKg: 1.5, coins: 96 },
    amberkoi: { count: 1, bestKg: 2.6, coins: 158 },
    duskfin: { count: 1, bestKg: 3.1, coins: 190 },
  };
  world.bestCatch = { species: speciesById('duskfin'), kg: 3.1, cm: 62, coins: 190 };
}

function poseCover(world) {
  seedDayInProgress(world);
  world.dayT = 0.74;                 // golden hour, sun low over the water
  world.time = 42.6;
  world.mode = 'reeling';
  world.rodBend = 0.86;
  world.reelHeld = true;
  const species = speciesById('duskfin');
  world.hooked = {
    species, kg: 4.2, cm: 71, coins: 330,
    distance: 38, maxDistance: 84, tension: 64,
    surgeT: 2, surging: 0.45, leap: 0.95,
    fishX: 876, fishY: surfaceYAt(876) - 86, fightT: 6,
  };
  world.bobber = { x: 876, y: surfaceYAt(876), landed: true };
  spawnSplash(world, 876, surfaceYAt(876) + 8, 1.9);
  spawnSplash(world, 802, surfaceYAt(802) + 10, 1.0);
  for (const p of world.particles) p.age = 0.1;
  for (const r of world.ripples) r.age = Math.max(0, r.age) + 0.3;
  world.message = '';
  world.messageT = 0;
}

function poseCatch(world) {
  seedDayInProgress(world);
  world.dayT = 0.8;
  world.time = 51.2;
  world.mode = 'caught';
  world.caughtToday = 8;
  world.coins = 342 + 402;
  world.earnedToday = 486 + 402;
  world.streak = 4;
  world.log.mallowcarp = { count: 1, bestKg: 5.4, coins: 402 };
  world.lastCatch = {
    species: speciesById('mallowcarp'), kg: 5.42, cm: 78, coins: 330, paid: 402, streak: 4,
  };
  world.rodBend = 0.14;
}

function poseLogShop(world) {
  seedDayInProgress(world);
  world.dayT = 0.66;
  world.time = 33.4;
  world.mode = 'aim';
  world.panel = 'book';
  world.caughtToday = 9;
  world.earnedToday = 612;
  world.coins = 428;
  world.log.mossback = { count: 1, bestKg: 2.1, coins: 74 };
  world.log.moonpike = { count: 1, bestKg: 3.4, coins: 52 };
  world.rodBend = 0.1;
}

function poseTitle(world) {
  world.dayT = 0.06;                 // first pink light
  world.time = 18.9;
  world.mode = 'title';
  world.rodBend = 0.1;
}

const POSES = {
  cover: poseCover,
  catch: poseCatch,
  logshop: poseLogShop,
  title: poseTitle,
};

export function shotFromQuery() {
  const params = new URLSearchParams(window.location.search);
  const name = params.get('shot');
  if (!name || !POSES[name]) return null;
  const seed = Number.parseInt(params.get('seed') || '7', 10);
  return { name, seed: Number.isFinite(seed) ? seed : 7 };
}

export function applyShot(world, name) {
  world.shot = true;
  POSES[name](world);
}
