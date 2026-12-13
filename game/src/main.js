// main.js — boot and the frame loop. Normal play runs on requestAnimationFrame
// with a clamped delta; a ?shot= URL poses one frozen deterministic frame and
// raises window.__shotReady for the screenshot driver. A small debug handle
// (window.__mallowmere) lets play-tests drive the real state machine.

import { makeRng } from './random.js';
import { createWorld, updateAmbient } from './world.js';
import { updateFishing } from './fishing.js';
import { drawScene } from './render-scene.js';
import { drawUi } from './render-ui.js';
import { attachInput } from './input.js';
import { applyShot, shotFromQuery } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');

const shot = shotFromQuery();
const seed = shot ? shot.seed : (Date.now() % 2147483647);
const world = createWorld(makeRng(seed));

if (shot) {
  applyShot(world, shot.name);
  drawScene(ctx, world);
  drawUi(ctx, world);
  window.__shotReady = true;
} else {
  attachInput(canvas, world);
  let last = performance.now();
  let chirpTimer = 7;
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!world.paused) {
      updateAmbient(world, dt);
      if (!world.panel) updateFishing(world, dt);
      chirpTimer -= dt;
      if (chirpTimer <= 0) {
        chirpTimer = 6 + Math.random() * 9;
        if (world.dayT < 0.8 && world.mode !== 'title') sfx.birdChirp();
      }
    }
    drawScene(ctx, world);
    drawUi(ctx, world);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// Play-test handle: the live world, so a driver can assert the state machine
// advances through cast -> bite -> reel -> caught with no errors.
window.__mallowmere = { world };
