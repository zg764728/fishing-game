// render-scene.js — painting Mallowmere: a keyframed day palette (dawn pink
// to lantern dark), layered mountains and pine shore, glittering water with
// lily beds and reed shallows, the dock, the angler, the bent rod and line,
// fish shadows, the hooked fish, splashes and fireflies. Pure canvas paths;
// drawFish is shared with the UI so a species looks the same everywhere.

import { ANGLER, DOCK, HORIZON_Y, ROD_LENGTH, VIEW, ZONES } from './config.js';
import { clamp, css, paletteAt } from './random.js';
import { surfaceYAt } from './fishing.js';

const SKY_TOP = [
  { at: 0, colour: [84, 92, 150] }, { at: 0.22, colour: [96, 150, 205] },
  { at: 0.5, colour: [74, 144, 214] }, { at: 0.72, colour: [110, 104, 168] },
  { at: 0.88, colour: [62, 58, 118] }, { at: 1, colour: [16, 22, 52] },
];
const SKY_LOW = [
  { at: 0, colour: [255, 183, 150] }, { at: 0.22, colour: [205, 232, 246] },
  { at: 0.5, colour: [196, 234, 248] }, { at: 0.72, colour: [255, 166, 102] },
  { at: 0.88, colour: [238, 116, 92] }, { at: 1, colour: [40, 48, 92] },
];
const WATER_TOP = [
  { at: 0, colour: [214, 150, 140] }, { at: 0.22, colour: [110, 178, 205] },
  { at: 0.5, colour: [72, 166, 205] }, { at: 0.72, colour: [226, 138, 96] },
  { at: 0.88, colour: [150, 92, 112] }, { at: 1, colour: [30, 44, 84] },
];
const WATER_DEEP = [
  { at: 0, colour: [70, 84, 128] }, { at: 0.22, colour: [38, 104, 140] },
  { at: 0.5, colour: [26, 98, 148] }, { at: 0.72, colour: [88, 72, 110] },
  { at: 0.88, colour: [52, 52, 96] }, { at: 1, colour: [14, 24, 54] },
];
const RIDGE_FAR = [
  { at: 0, colour: [122, 116, 160] }, { at: 0.5, colour: [110, 150, 180] },
  { at: 0.8, colour: [96, 82, 130] }, { at: 1, colour: [30, 36, 70] },
];
const RIDGE_NEAR = [
  { at: 0, colour: [74, 92, 110] }, { at: 0.5, colour: [62, 116, 122] },
  { at: 0.8, colour: [58, 66, 100] }, { at: 1, colour: [22, 30, 58] },
];
const FOREST = [
  { at: 0, colour: [46, 76, 74] }, { at: 0.5, colour: [36, 92, 78] },
  { at: 0.8, colour: [34, 58, 70] }, { at: 1, colour: [16, 28, 44] },
];
const SUN_TINT = [
  { at: 0, colour: [255, 196, 140] }, { at: 0.5, colour: [255, 246, 200] },
  { at: 0.8, colour: [255, 150, 84] }, { at: 1, colour: [255, 120, 80] },
];

// Deterministic pseudo-random from an index, for stars and sparkles that
// must not shimmer between screenshot runs.
function hash01(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function sunPosition(dayT) {
  const arc = clamp(dayT / 0.92, 0, 1);
  return {
    x: 210 + arc * 860,
    y: HORIZON_Y - 26 - Math.sin(arc * Math.PI) * 300,
    up: dayT < 0.94,
  };
}

function drawSky(ctx, world) {
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON_Y + 6);
  grad.addColorStop(0, css(paletteAt(SKY_TOP, world.dayT)));
  grad.addColorStop(1, css(paletteAt(SKY_LOW, world.dayT)));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, HORIZON_Y + 6);

  // Stars fade in with the dark.
  const starAlpha = clamp((world.dayT - 0.82) / 0.16, 0, 1);
  if (starAlpha > 0) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 150; i++) {
      const x = hash01(i * 3 + 1) * VIEW.width;
      const y = hash01(i * 3 + 2) * 330;
      const tw = 0.55 + 0.45 * Math.sin(world.time * 2 + i);
      ctx.globalAlpha = starAlpha * tw * 0.9;
      ctx.fillRect(x, y, i % 7 === 0 ? 2.4 : 1.5, i % 7 === 0 ? 2.4 : 1.5);
    }
    ctx.globalAlpha = 1;
  }

  const sun = sunPosition(world.dayT);
  if (sun.up) {
    const tint = paletteAt(SUN_TINT, world.dayT);
    const glow = ctx.createRadialGradient(sun.x, sun.y, 8, sun.x, sun.y, 190);
    glow.addColorStop(0, css(tint, 0.85));
    glow.addColorStop(0.25, css(tint, 0.32));
    glow.addColorStop(1, css(tint, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(sun.x - 200, sun.y - 200, 400, 400);
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 34, 0, Math.PI * 2);
    ctx.fillStyle = css(tint);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 27, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,252,238,0.95)';
    ctx.fill();
  } else {
    // A crescent moon takes the late shift.
    const mx = 1064, my = 104;
    const glow = ctx.createRadialGradient(mx, my, 6, mx, my, 120);
    glow.addColorStop(0, 'rgba(220,232,255,0.5)');
    glow.addColorStop(1, 'rgba(220,232,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(mx - 130, my - 130, 260, 260);
    ctx.beginPath();
    ctx.arc(mx, my, 30, 0, Math.PI * 2);
    ctx.fillStyle = '#eef3ff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mx + 15, my - 7, 25, 0, Math.PI * 2);
    ctx.fillStyle = css(paletteAt(SKY_TOP, world.dayT));
    ctx.fill();
  }

  // Clouds, tinted by the hour.
  const cloudTint = paletteAt(SKY_LOW, world.dayT);
  for (const cloud of world.clouds) {
    ctx.fillStyle = css(cloudTint, 0.34);
    for (const puff of cloud.puffs) {
      ctx.beginPath();
      ctx.ellipse(cloud.x + puff.dx * cloud.scale, cloud.y + puff.dy, puff.r * cloud.scale, puff.r * 0.58 * cloud.scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    for (const puff of cloud.puffs) {
      ctx.beginPath();
      ctx.ellipse(cloud.x + puff.dx * cloud.scale, cloud.y + puff.dy - 8, puff.r * 0.72 * cloud.scale, puff.r * 0.42 * cloud.scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (const bird of world.birds) {
    const wing = Math.sin(bird.flap) * 7;
    ctx.strokeStyle = 'rgba(30,36,58,0.8)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(bird.x - 13, bird.y + wing);
    ctx.quadraticCurveTo(bird.x - 4, bird.y - 4, bird.x, bird.y);
    ctx.quadraticCurveTo(bird.x + 4, bird.y - 4, bird.x + 13, bird.y + wing);
    ctx.stroke();
  }
}

function ridgePath(ctx, baseY, amp, seed, jag) {
  ctx.beginPath();
  ctx.moveTo(-20, HORIZON_Y + 8);
  for (let x = -20; x <= VIEW.width + 20; x += 26) {
    const n = hash01(seed + Math.round(x / 26));
    const y = baseY - amp * (0.45 + 0.55 * n) - Math.sin(x * 0.004 + seed) * jag;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW.width + 20, HORIZON_Y + 8);
  ctx.closePath();
}

function drawShore(ctx, world) {
  ctx.fillStyle = css(paletteAt(RIDGE_FAR, world.dayT));
  ridgePath(ctx, HORIZON_Y - 46, 150, 41, 26);
  ctx.fill();
  ctx.fillStyle = css(paletteAt(RIDGE_NEAR, world.dayT));
  ridgePath(ctx, HORIZON_Y - 8, 86, 97, 18);
  ctx.fill();

  // The pine shore: a dark band of little triangles along the waterline.
  ctx.fillStyle = css(paletteAt(FOREST, world.dayT));
  ctx.fillRect(0, HORIZON_Y - 16, VIEW.width, 22);
  for (let x = -8; x < VIEW.width + 8; x += 15) {
    const h = 34 + hash01(x * 1.7) * 52;
    const w = 11 + hash01(x * 2.3) * 8;
    ctx.beginPath();
    ctx.moveTo(x - w, HORIZON_Y - 6);
    ctx.lineTo(x, HORIZON_Y - 6 - h);
    ctx.lineTo(x + w, HORIZON_Y - 6);
    ctx.closePath();
    ctx.fill();
  }

  // Morning and evening mist drifting off the water.
  const mist = Math.max(clamp(1 - world.dayT / 0.2, 0, 1), clamp((world.dayT - 0.8) / 0.2, 0, 1)) * 0.34;
  if (mist > 0.02) {
    for (let i = 0; i < 5; i++) {
      const y = HORIZON_Y - 26 + i * 17;
      const drift = Math.sin(world.time * 0.11 + i * 1.9 + world.mistSeed) * 60;
      const grad = ctx.createLinearGradient(0, y - 13, 0, y + 13);
      grad.addColorStop(0, `rgba(255,244,230,0)`);
      grad.addColorStop(0.5, `rgba(255,244,230,${mist})`);
      grad.addColorStop(1, `rgba(255,244,230,0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(drift - 80, y - 13, VIEW.width + 160, 26);
    }
  }
}

function drawWater(ctx, world) {
  const grad = ctx.createLinearGradient(0, HORIZON_Y, 0, VIEW.height);
  grad.addColorStop(0, css(paletteAt(WATER_TOP, world.dayT)));
  grad.addColorStop(0.45, css(paletteAt(WATER_DEEP, world.dayT)));
  grad.addColorStop(1, css(paletteAt(WATER_DEEP, world.dayT)));
  ctx.fillStyle = grad;
  ctx.fillRect(0, HORIZON_Y, VIEW.width, VIEW.height - HORIZON_Y);

  // The sun's glitter path, or the moon's silver one.
  const sun = sunPosition(world.dayT);
  const glitterX = sun.up ? sun.x : 1064;
  const tint = sun.up ? paletteAt(SUN_TINT, world.dayT) : [205, 222, 255];
  for (let i = 0; i < 190; i++) {
    const row = hash01(i * 7 + 3);
    const y = HORIZON_Y + 8 + row * 288;
    const spread = 26 + row * 190;
    const x = glitterX + (hash01(i * 7 + 4) - 0.5) * 2 * spread
      + Math.sin(world.time * 1.6 + i * 2.7) * 7;
    const len = 8 + hash01(i * 7 + 5) * (14 + row * 42);
    const alpha = (1 - row * 0.55) * (0.25 + 0.55 * Math.abs(Math.sin(world.time * 2.2 + i * 1.9)));
    ctx.fillStyle = css(tint, alpha * 0.75);
    ctx.fillRect(x - len / 2, y, len, 2.4);
  }

  // Wind lines across the whole surface.
  ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const y = HORIZON_Y + 16 + hash01(i * 11 + 1) * 282;
    const speed = 9 + hash01(i * 11 + 2) * 15;
    const x = ((hash01(i * 11 + 3) * 1400 + world.time * speed) % 1420) - 70;
    const len = 26 + hash01(i * 11 + 4) * 64;
    ctx.strokeStyle = `rgba(255,255,255,${0.05 + hash01(i * 11 + 5) * 0.1})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y - 2.5, x + len, y);
    ctx.stroke();
  }

  // Fish shadows cruising under the surface.
  for (const shadow of world.shadows) {
    ctx.save();
    ctx.translate(shadow.x, shadow.y + Math.sin(shadow.wobble) * 3);
    ctx.scale(shadow.dir, 0.62);
    ctx.fillStyle = 'rgba(16,34,52,0.34)';
    fishSilhouette(ctx, shadow.len, Math.sin(shadow.wobble * 2.4) * 0.16);
    ctx.restore();
  }

  drawLilyBeds(ctx, world);
  drawReeds(ctx, world, false);

  // Ripples.
  for (const ripple of world.ripples) {
    if (ripple.age < 0) continue;
    const t = ripple.age / ripple.life;
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - t)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y, ripple.maxR * t, ripple.maxR * t * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawLilyBeds(ctx, world) {
  const sway = Math.sin(world.time * 0.9) * 2;
  for (let i = 0; i < 15; i++) {
    const x = 724 + hash01(i * 13 + 1) * 216 + sway * hash01(i + 4);
    const y = HORIZON_Y + 92 + hash01(i * 13 + 2) * 128;
    const r = 15 + hash01(i * 13 + 3) * 17;
    ctx.fillStyle = world.dayT > 0.9 ? 'rgba(30,70,58,0.9)' : 'rgba(52,128,84,0.92)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.36, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    if (i % 4 === 0) {
      // A pale mallow-pink flower.
      ctx.fillStyle = '#f6b8c8';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(a) * 5, y - 3 + Math.sin(a) * 2.4, 5.4, 3.4, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd76e';
      ctx.beginPath();
      ctx.arc(x, y - 3, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawReeds(ctx, world, foreground) {
  const base = foreground ? VIEW.height + 6 : HORIZON_Y + 150;
  const from = foreground ? -10 : 452;
  const to = foreground ? 300 : 690;
  const heightMul = foreground ? 1.5 : 0.85;
  for (let x = from; x < to; x += foreground ? 17 : 13) {
    if (hash01(x * 3.1 + (foreground ? 500 : 0)) < 0.24) continue;
    const h = (52 + hash01(x * 1.3) * 66) * heightMul;
    const lean = Math.sin(world.time * 1.1 + x * 0.05) * 5 + 4;
    const y = base + hash01(x * 2.9) * (foreground ? 0 : 66);
    ctx.strokeStyle = foreground ? 'rgba(24,54,46,0.95)' : 'rgba(44,96,70,0.9)';
    ctx.lineWidth = foreground ? 4.4 : 3.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + lean * 0.4, y - h * 0.6, x + lean, y - h);
    ctx.stroke();
    if (hash01(x * 4.7) > 0.62) {
      ctx.fillStyle = '#7a5230';
      ctx.beginPath();
      ctx.ellipse(x + lean, y - h - 7, 3.6, 11, lean * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// A plain fish outline centred on the origin, nose to the right.
export function fishSilhouette(ctx, len, tailSwing = 0) {
  const h = len * 0.34;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.18, -h * 0.72, -len * 0.28, -h * 0.34);
  ctx.lineTo(-len * 0.52, -h * 0.78 + tailSwing * len * 0.2);
  ctx.lineTo(-len * 0.4, 0);
  ctx.lineTo(-len * 0.52, h * 0.78 + tailSwing * len * 0.2);
  ctx.lineTo(-len * 0.28, h * 0.34);
  ctx.quadraticCurveTo(len * 0.18, h * 0.72, len * 0.5, 0);
  ctx.closePath();
  ctx.fill();
}

// The full-colour fish: gradient body, fins, markings, eye. `len` is nose to
// tail tip; the fish faces right, centred on the origin.
export function drawFish(ctx, species, len, tailSwing = 0) {
  const h = len * 0.36;
  ctx.save();

  // Tail fin.
  ctx.fillStyle = css(species.fin, 0.92);
  ctx.beginPath();
  ctx.moveTo(-len * 0.3, 0);
  ctx.lineTo(-len * 0.52, -h * 0.58 + tailSwing * len * 0.16);
  ctx.quadraticCurveTo(-len * 0.42, 0, -len * 0.52, h * 0.58 + tailSwing * len * 0.16);
  ctx.closePath();
  ctx.fill();

  // Body.
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, css(species.body));
  grad.addColorStop(0.62, css(species.body));
  grad.addColorStop(1, css(species.belly));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.22, -h * 0.66, -len * 0.16, -h * 0.44);
  ctx.quadraticCurveTo(-len * 0.36, -h * 0.2, -len * 0.36, 0);
  ctx.quadraticCurveTo(-len * 0.36, h * 0.2, -len * 0.16, h * 0.44);
  ctx.quadraticCurveTo(len * 0.22, h * 0.66, len * 0.5, 0);
  ctx.closePath();
  ctx.fill();

  // Markings, clipped to the body.
  ctx.save();
  ctx.clip();
  if (species.pattern === 'stripes') {
    ctx.fillStyle = css(species.fin, 0.55);
    for (let i = 0; i < 5; i++) {
      const x = len * (0.3 - i * 0.15);
      ctx.beginPath();
      ctx.ellipse(x, 0, len * 0.035, h * 0.62, 0.24, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'bands') {
    ctx.fillStyle = css(species.fin, 0.4);
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(-len * 0.36, -h * 0.5 + i * h * 0.27, len * 0.9, h * 0.11);
    }
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = css(species.fin, 0.6);
    for (let i = 0; i < 16; i++) {
      const x = len * (0.36 - hash01(i * 3 + species.id.length) * 0.66);
      const y = (hash01(i * 5 + 2) - 0.5) * h * 0.72;
      ctx.beginPath();
      ctx.arc(x, y, len * (0.016 + hash01(i + 8) * 0.02), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Scale sheen along the flank.
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.beginPath();
  ctx.ellipse(len * 0.05, -h * 0.18, len * 0.34, h * 0.2, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Dorsal and pectoral fins.
  ctx.fillStyle = css(species.fin, 0.9);
  ctx.beginPath();
  ctx.moveTo(len * 0.14, -h * 0.4);
  ctx.quadraticCurveTo(-len * 0.02, -h * 0.68, -len * 0.2, -h * 0.42);
  ctx.quadraticCurveTo(-len * 0.02, -h * 0.3, len * 0.14, -h * 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(len * 0.2, h * 0.14);
  ctx.quadraticCurveTo(len * 0.05, h * 0.52, -len * 0.06, h * 0.4);
  ctx.quadraticCurveTo(len * 0.06, h * 0.14, len * 0.2, h * 0.14);
  ctx.fill();

  // Gill curve, mouth and eye.
  ctx.strokeStyle = 'rgba(20,30,44,0.35)';
  ctx.lineWidth = Math.max(1.6, len * 0.014);
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, h * 0.34, -1.15, 1.15);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.44, h * 0.08, len * 0.4, h * 0.05);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(len * 0.36, -h * 0.14, len * 0.045, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#17233a';
  ctx.beginPath();
  ctx.arc(len * 0.375, -h * 0.14, len * 0.026, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(len * 0.385, -h * 0.17, len * 0.01, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function fishLengthFor(kg) {
  return clamp(74 + Math.cbrt(kg) * 62, 78, 262);
}

function drawDockAndAngler(ctx, world) {
  const deckY = DOCK.deckY;
  // Posts going into the water, with their reflections.
  ctx.fillStyle = 'rgba(70,50,36,0.9)';
  for (const px of [118, 238, 392]) {
    ctx.fillRect(px, deckY + 6, 17, 118);
    ctx.fillStyle = 'rgba(70,50,36,0.28)';
    ctx.fillRect(px + 2, deckY + 124, 13, 46);
    ctx.fillStyle = 'rgba(70,50,36,0.9)';
  }
  // Planks.
  for (let i = 0; i < 9; i++) {
    const x = DOCK.x + i * 38;
    ctx.fillStyle = i % 2 ? '#8a6642' : '#966f47';
    ctx.fillRect(x, deckY, 36, DOCK.plankH);
    ctx.fillStyle = 'rgba(60,40,24,0.5)';
    ctx.fillRect(x, deckY + DOCK.plankH - 3, 36, 3);
    ctx.fillStyle = 'rgba(255,230,190,0.24)';
    ctx.fillRect(x, deckY, 36, 2.5);
  }
  ctx.fillStyle = '#6e4f30';
  ctx.fillRect(DOCK.x - 4, deckY + DOCK.plankH, DOCK.width + 14, 9);

  // Tackle box and the catch bucket (tails stick out once you have fish).
  ctx.fillStyle = '#3f6d5a';
  ctx.fillRect(196, deckY - 30, 58, 30);
  ctx.fillStyle = '#355c4c';
  ctx.fillRect(196, deckY - 30, 58, 9);
  ctx.strokeStyle = '#2c4a3e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(225, deckY - 30, 13, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#7d8a96';
  ctx.beginPath();
  ctx.moveTo(150, deckY - 34);
  ctx.lineTo(188, deckY - 34);
  ctx.lineTo(183, deckY);
  ctx.lineTo(155, deckY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5f6d78';
  ctx.fillRect(148, deckY - 38, 42, 6);
  if (world.caughtToday > 0) {
    ctx.fillStyle = '#e8a04c';
    for (let i = 0; i < Math.min(3, world.caughtToday); i++) {
      ctx.save();
      ctx.translate(160 + i * 10, deckY - 38);
      ctx.rotate(-0.5 + i * 0.42 + Math.sin(world.time * 6 + i * 2) * 0.08);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-7, -17);
      ctx.lineTo(6, -15);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  drawLanternPost(ctx, world);
  return drawAngler(ctx, world);
}

function drawLanternPost(ctx, world) {
  const x = 428;
  const topY = DOCK.deckY - 168;
  ctx.fillStyle = '#5d422a';
  ctx.fillRect(x - 4, topY, 8, 168);
  ctx.fillRect(x - 4, topY, 34, 7);
  const lx = x + 26, ly = topY + 26;
  ctx.strokeStyle = '#3c2c1c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(lx, topY + 7);
  ctx.lineTo(lx, ly - 12);
  ctx.stroke();
  const glowStrength = clamp((world.dayT - 0.55) / 0.4, 0.12, 1) * (0.55 + world.gear.lantern * 0.16);
  const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 150 + world.gear.lantern * 26);
  glow.addColorStop(0, `rgba(255,196,96,${0.55 * glowStrength})`);
  glow.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 190, ly - 190, 380, 380);
  ctx.fillStyle = '#2e2a33';
  ctx.fillRect(lx - 11, ly - 14, 22, 5);
  ctx.fillRect(lx - 11, ly + 11, 22, 5);
  const flicker = 0.9 + Math.sin(world.time * 11) * 0.06 + Math.sin(world.time * 23) * 0.04;
  ctx.fillStyle = `rgba(255,${Math.round(205 * flicker)},110,0.96)`;
  ctx.fillRect(lx - 8, ly - 9, 16, 20);
  ctx.fillStyle = 'rgba(255,246,214,0.95)';
  ctx.beginPath();
  ctx.ellipse(lx, ly + 1, 4.4, 7, 0, 0, Math.PI * 2);
  ctx.fill();
}

// Where the rod tip ends up for the current bend — the line starts here.
export function rodTip(world) {
  const handle = { x: ANGLER.x + 56, y: ANGLER.feetY - 92 };
  const angle = -0.66 + world.rodBend * 0.34;
  return {
    handle,
    x: handle.x + Math.cos(angle) * ROD_LENGTH - world.rodBend * 26,
    y: handle.y + Math.sin(angle) * ROD_LENGTH + world.rodBend * 58,
  };
}

function drawAngler(ctx, world) {
  const x = ANGLER.x;
  const feet = ANGLER.feetY;
  const bob = Math.sin(world.time * 1.8) * 1.6;
  const lean = world.rodBend * 9;
  ctx.save();
  ctx.translate(x, feet + bob * 0.3);

  // Boots and legs.
  ctx.fillStyle = '#37424e';
  ctx.fillRect(-13, -58, 13, 56);
  ctx.fillRect(7, -58, 13, 56);
  ctx.fillStyle = '#26303a';
  ctx.fillRect(-17, -8, 24, 9);
  ctx.fillRect(5, -8, 24, 9);
  // Coat.
  const coatGrad = ctx.createLinearGradient(0, -138, 0, -52);
  coatGrad.addColorStop(0, '#c95f3d');
  coatGrad.addColorStop(1, '#a84a2e');
  ctx.fillStyle = coatGrad;
  ctx.beginPath();
  ctx.moveTo(-19, -52);
  ctx.quadraticCurveTo(-24 + lean * 0.3, -104, -13 + lean * 0.5, -132);
  ctx.lineTo(17 + lean * 0.5, -132);
  ctx.quadraticCurveTo(25 + lean * 0.3, -100, 20, -52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,220,180,0.35)';
  ctx.fillRect(-2 + lean * 0.4, -130, 4, 76);
  // Scarf.
  ctx.fillStyle = '#e9b44c';
  ctx.beginPath();
  ctx.ellipse(3 + lean * 0.5, -134, 15, 7.5, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(12 + lean * 0.5, -132, 8, 30 + Math.sin(world.time * 2.4) * 3);
  // Head and hat.
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath();
  ctx.arc(4 + lean * 0.6, -152, 16.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d422a';
  ctx.beginPath();
  ctx.ellipse(4 + lean * 0.6, -162, 27, 7, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6e4f30';
  ctx.beginPath();
  ctx.ellipse(2 + lean * 0.6, -170, 16, 11, -0.05, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#c95f3d';
  ctx.fillRect(-14 + lean * 0.6, -166, 32, 5);
  // Eye, cheek, smile.
  ctx.fillStyle = '#26303a';
  ctx.beginPath();
  ctx.arc(13 + lean * 0.6, -152, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(240,140,110,0.55)';
  ctx.beginPath();
  ctx.arc(10 + lean * 0.6, -144, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5a3a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(13 + lean * 0.6, -145, 5, 0.25, 1.5);
  ctx.stroke();

  // Arms reaching to the rod handle.
  const tip = rodTip(world);
  const hx = tip.handle.x - x;
  const hy = tip.handle.y - feet;
  ctx.strokeStyle = '#b55234';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(12 + lean * 0.5, -122);
  ctx.quadraticCurveTo(38, -108, hx - 6, hy + 4);
  ctx.stroke();
  ctx.strokeStyle = '#a84a2e';
  ctx.beginPath();
  ctx.moveTo(8 + lean * 0.5, -116);
  ctx.quadraticCurveTo(30, -94, hx - 20, hy + 12);
  ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath();
  ctx.arc(hx - 4, hy + 3, 6.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(hx - 20, hy + 12, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // The rod: a tapered curve that bends with the fight.
  const bend = world.rodBend;
  const midX = (tip.handle.x + tip.x) / 2 + 20 - bend * 58;
  const midY = (tip.handle.y + tip.y) / 2 - 34 + bend * 92;
  ctx.strokeStyle = '#4a3626';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tip.handle.x - 26, tip.handle.y + 14);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,214,160,0.5)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(tip.handle.x - 24, tip.handle.y + 11);
  ctx.quadraticCurveTo(midX, midY - 3, tip.x, tip.y - 1);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#39424e';
  ctx.beginPath();
  ctx.arc(tip.handle.x - 12, tip.handle.y + 16, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c8d2dc';
  ctx.beginPath();
  ctx.arc(tip.handle.x - 12, tip.handle.y + 16, 5.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#39424e';
  ctx.lineWidth = 3;
  const reelAngle = world.mode === 'reeling' && world.reelHeld ? world.time * 14 : 0.8;
  ctx.beginPath();
  ctx.moveTo(tip.handle.x - 12, tip.handle.y + 16);
  ctx.lineTo(tip.handle.x - 12 + Math.cos(reelAngle) * 15, tip.handle.y + 16 + Math.sin(reelAngle) * 15);
  ctx.stroke();
  return tip;
}

function drawLineAndBobber(ctx, world, tip) {
  const bobber = world.bobber;
  const hooked = world.hooked;
  let end = null;
  if (hooked) end = { x: hooked.fishX + fishLengthFor(hooked.kg) * 0.42, y: hooked.fishY };
  else if (bobber) end = { x: bobber.x, y: bobber.y };
  if (!end) {
    // Idle: the lure dangles from the tip, swaying.
    const sway = Math.sin(world.time * 1.6) * 7;
    end = { x: tip.x + sway, y: tip.y + 54 };
    ctx.strokeStyle = 'rgba(245,248,255,0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + sway * 0.4, tip.y + 30, end.x, end.y);
    ctx.stroke();
    ctx.fillStyle = '#e8b13c';
    ctx.beginPath();
    ctx.ellipse(end.x, end.y + 5, 4, 7, sway * 0.03, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c93d3d';
    ctx.beginPath();
    ctx.arc(end.x, end.y + 1, 3, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  const taut = world.mode === 'reeling' || world.mode === 'bite';
  const sag = taut ? 4 : clamp((end.x - tip.x) * 0.14, 12, 86);
  ctx.strokeStyle = taut ? 'rgba(255,252,240,0.95)' : 'rgba(245,248,255,0.8)';
  ctx.lineWidth = taut ? 2.2 : 1.7;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, (tip.y + end.y) / 2 + sag, end.x, end.y);
  ctx.stroke();

  if (bobber && !hooked) {
    const dip = world.mode === 'bite' ? 7 : Math.sin(world.time * 2.6) * 2.2;
    const bx = bobber.x, by = bobber.y + (bobber.landed ? dip : 0);
    if (bobber.landed) {
      ctx.fillStyle = 'rgba(20,40,60,0.3)';
      ctx.beginPath();
      ctx.ellipse(bx, bobber.y + 6, 13, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f4f6f8';
    ctx.beginPath();
    ctx.arc(bx, by, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d63c32';
    ctx.beginPath();
    ctx.arc(bx, by, 9.5, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,40,56,0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(bx, by, 9.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd76e';
    ctx.fillRect(bx - 1.6, by - 17, 3.2, 8);
  }
}

function drawHookedFish(ctx, world) {
  const fish = world.hooked;
  if (!fish) return;
  const len = fishLengthFor(fish.kg);
  const surface = surfaceYAt(fish.fishX);
  // Shadow on the water, then the fish itself, leaping when it surges.
  ctx.fillStyle = 'rgba(14,30,48,0.35)';
  ctx.beginPath();
  ctx.ellipse(fish.fishX, surface + 16, len * 0.44, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // Churned foam where the fish breaks the surface.
  ctx.fillStyle = 'rgba(248,252,255,0.85)';
  for (let i = 0; i < 12; i++) {
    const fx = fish.fishX + (hash01(i * 3 + 21) - 0.5) * len * 0.95;
    const fy = surface + 8 + hash01(i * 3 + 22) * 13;
    ctx.beginPath();
    ctx.ellipse(fx, fy, 9 + hash01(i + 30) * 15, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(fish.fishX, fish.fishY);
  const tilt = fish.leap > 0.05
    ? -0.5 + fish.leap * 0.9
    : Math.sin(world.time * 7) * 0.09;
  ctx.rotate(tilt);
  ctx.scale(-1, 1);   // nose toward the dock, fighting the line
  drawFish(ctx, fish.species, len, Math.sin(world.time * 11) * 0.5);
  ctx.restore();
  if (fish.species.id === 'lanternking') {
    const glow = ctx.createRadialGradient(fish.fishX, fish.fishY, 4, fish.fishX, fish.fishY, 110);
    glow.addColorStop(0, 'rgba(255,205,96,0.55)');
    glow.addColorStop(1, 'rgba(255,205,96,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(fish.fishX - 120, fish.fishY - 120, 240, 240);
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const t = p.age / p.life;
    ctx.fillStyle = `rgba(240,250,255,${0.9 * (1 - t)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * (1 - t * 0.4), 0, Math.PI * 2);
    ctx.fill();
  }
  // Fireflies once the light goes.
  const fireflyAlpha = clamp((world.dayT - 0.8) / 0.18, 0, 1);
  if (fireflyAlpha > 0) {
    for (const fly of world.fireflies) {
      const x = fly.x + Math.sin(world.time * 0.5 + fly.phase) * fly.drift * 2.2;
      const y = fly.y + Math.cos(world.time * 0.7 + fly.phase * 1.7) * 12;
      const pulse = Math.max(0, Math.sin(world.time * 1.8 + fly.phase * 3));
      ctx.fillStyle = `rgba(255,224,130,${fireflyAlpha * pulse * 0.9})`;
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255,224,130,${fireflyAlpha * pulse * 0.22})`;
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Zone labels while aiming, so choosing water is a readable decision.
function drawZoneHints(ctx, world) {
  if (world.panel) return;
  if (world.mode !== 'aim' && world.mode !== 'charging') return;
  ctx.textAlign = 'center';
  for (const zone of ZONES) {
    const cx = (zone.minX + zone.maxX) / 2;
    const y = surfaceYAt(cx) + 96;
    ctx.font = '600 17px Georgia, serif';
    ctx.fillStyle = 'rgba(10,24,40,0.42)';
    const w = ctx.measureText(zone.name).width + 26;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, y - 17, w, 27, 13);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,250,238,0.92)';
    ctx.fillText(zone.name, cx, y + 3);
  }
  ctx.textAlign = 'left';
}

export function drawScene(ctx, world) {
  drawSky(ctx, world);
  drawShore(ctx, world);
  drawWater(ctx, world);
  drawZoneHints(ctx, world);
  const tip = drawDockAndAngler(ctx, world);
  drawLineAndBobber(ctx, world, tip);
  drawHookedFish(ctx, world);
  drawParticles(ctx, world);
  drawReeds(ctx, world, true);

  // A gentle vignette to hold the mood together.
  const vignette = ctx.createRadialGradient(640, 350, 420, 640, 380, 860);
  vignette.addColorStop(0, 'rgba(10,14,30,0)');
  vignette.addColorStop(1, 'rgba(10,14,30,0.32)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}
