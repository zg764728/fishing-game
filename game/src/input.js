// input.js — mouse and keyboard, translated into fishing verbs. The same
// press means different things by mode: start the charge, strike at a bite,
// hold the reel. Buttons drawn by render-ui.js get first claim on a click.

import { VIEW } from './config.js';
import { beginCharge, dismissCatch, releaseCast, strike } from './fishing.js';
import { buyGear, say, startNewDay } from './world.js';
import { hitButton } from './render-ui.js';
import { ensureAudio, sfx, toggleMute } from './audio.js';

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
  };
}

function pressDown(world) {
  if (world.paused) { world.paused = false; return; }
  if (world.panel) return;
  switch (world.mode) {
    case 'title':
      world.mode = 'aim';
      say(world, 'Dawn on Mallowmere. Hold to charge your first cast.', 3.2);
      sfx.uiClick();
      break;
    case 'aim':
      beginCharge(world);
      break;
    case 'waiting':
    case 'bite':
      strike(world);
      break;
    case 'reeling':
      world.reelHeld = true;
      break;
    case 'caught':
      dismissCatch(world);
      break;
    case 'dayend':
      startNewDay(world);
      break;
    default:
      break;
  }
}

function pressUp(world) {
  if (world.mode === 'charging') releaseCast(world);
  world.reelHeld = false;
}

function activateButton(world, id) {
  if (!id) return false;
  if (id === 'book') {
    world.panel = world.panel ? null : 'book';
    sfx.uiClick();
  } else if (id === 'closeBook') {
    world.panel = null;
    sfx.uiClick();
  } else if (id === 'pause') {
    world.paused = !world.paused;
  } else if (id === 'mute') {
    say(world, toggleMute() ? 'Sound off.' : 'Sound on.', 1.4);
  } else if (id === 'start') {
    pressDown(world);
  } else if (id === 'continue') {
    dismissCatch(world);
  } else if (id === 'newDay') {
    startNewDay(world);
  } else if (id.startsWith('buy:')) {
    const gearId = id.slice(4);
    if (buyGear(world, gearId)) {
      sfx.buy();
      say(world, 'Fine tackle. The lake notices.', 2);
    } else {
      sfx.denied();
      say(world, 'Not enough coins yet — catch something grand.', 2.2);
    }
  } else {
    return false;
  }
  return true;
}

export function attachInput(canvas, world) {
  canvas.addEventListener('pointermove', (event) => {
    const point = canvasPoint(canvas, event);
    world.aimX = point.x;
  });

  canvas.addEventListener('pointerdown', (event) => {
    ensureAudio();
    const point = canvasPoint(canvas, event);
    if (activateButton(world, hitButton(point.x, point.y))) return;
    pressDown(world);
  });

  window.addEventListener('pointerup', () => pressUp(world));
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    ensureAudio();
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      if (world.mode === 'reeling' && key === ' ') world.reelHeld = true;
      else pressDown(world);
    } else if (key === 'l' || key === 'b') {
      if (world.mode !== 'title') {
        world.panel = world.panel ? null : 'book';
        sfx.uiClick();
      }
    } else if (key === 'escape') {
      world.panel = null;
      world.paused = false;
    } else if (key === 'p') {
      world.paused = !world.paused;
    } else if (key === 'm') {
      say(world, toggleMute() ? 'Sound off.' : 'Sound on.', 1.4);
    } else if (key === 'r' && world.mode === 'dayend') {
      startNewDay(world);
    } else if (world.panel && ['1', '2', '3', '4'].includes(key)) {
      const gearIds = ['rod', 'line', 'lure', 'lantern'];
      activateButton(world, `buy:${gearIds[Number(key) - 1]}`);
    } else if (key === 'arrowleft') {
      world.aimX = Math.max(470, world.aimX - 40);
    } else if (key === 'arrowright') {
      world.aimX = Math.min(1220, world.aimX + 40);
    }
  });

  window.addEventListener('keyup', (event) => {
    if (event.key === ' ') pressUp(world);
  });
}
