// render-ui.js — everything that floats over the lake: the HUD (day clock,
// catch counter, coins, streak), contextual hints, cast power and line
// tension meters, the bite shout, the catch card, the day log & tackle shop
// panel, title, pause and day-end summary. Buttons register their rectangles
// here as they draw, so input.js can hit-test clicks against the same layout.

import { GEAR, VIEW, phaseName } from './config.js';
import { clamp } from './random.js';
import { SPECIES, rarityStars } from './species.js';
import { gearPrice } from './world.js';
import { castLandingX, surfaceYAt } from './fishing.js';
import { drawFish, fishLengthFor } from './render-scene.js';
import { isMuted } from './audio.js';

export const buttons = [];

function registerButton(id, x, y, w, h) {
  buttons.push({ id, x, y, w, h });
}

export function hitButton(x, y) {
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
  }
  return null;
}

const INK = '#fff8ea';
const PANEL = 'rgba(24,32,52,0.92)';
const PANEL_EDGE = 'rgba(255,214,150,0.55)';
const GOLD = '#ffd76e';

function panel(ctx, x, y, w, h, r = 18) {
  ctx.fillStyle = PANEL;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function pill(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(18,26,44,0.72)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,226,170,0.4)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function drawCoin(ctx, x, y, r = 11) {
  ctx.fillStyle = '#f2b83c';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b97e1e';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
}

function drawFishIcon(ctx, x, y, scale = 1, colour = '#ffb35c') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.quadraticCurveTo(4, -10, -8, -5);
  ctx.lineTo(-16, -11);
  ctx.lineTo(-12, 0);
  ctx.lineTo(-16, 11);
  ctx.lineTo(-8, 5);
  ctx.quadraticCurveTo(4, 10, 16, 0);
  ctx.fill();
  ctx.fillStyle = '#24304a';
  ctx.beginPath();
  ctx.arc(9, -2, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world) {
  // Day clock pill.
  pill(ctx, 18, 16, 268, 52);
  ctx.fillStyle = INK;
  ctx.font = '700 21px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Day ${world.day} · ${phaseName(world.dayT)}`, 38, 41);
  // Sun-path progress under the label.
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(38, 58);
  ctx.lineTo(266, 58);
  ctx.stroke();
  ctx.strokeStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(38, 58);
  ctx.lineTo(38 + 228 * world.dayT, 58);
  ctx.stroke();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(38 + 228 * world.dayT, 58, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Catch counter — the number the whole day is about.
  pill(ctx, 302, 16, 196, 52);
  drawFishIcon(ctx, 334, 42, 1.15);
  ctx.fillStyle = INK;
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText(`Caught ${world.caughtToday}`, 362, 50);

  // Coins.
  pill(ctx, 514, 16, 168, 52);
  drawCoin(ctx, 544, 42, 13);
  ctx.fillStyle = GOLD;
  ctx.font = '700 25px Georgia, serif';
  ctx.fillText(`${world.coins}`, 568, 51);

  // Streak flame.
  if (world.streak >= 2) {
    pill(ctx, 698, 16, 222, 52);
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.moveTo(728, 56);
    ctx.quadraticCurveTo(714, 38, 726, 24);
    ctx.quadraticCurveTo(730, 34, 738, 30);
    ctx.quadraticCurveTo(746, 42, 740, 56);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = '700 21px Georgia, serif';
    const bonus = Math.min(world.streak, 6) * 15;
    ctx.fillText(`Streak ${world.streak} · +${bonus}%`, 754, 50);
  }

  // Buttons.
  const defs = [
    { id: 'book', label: 'Log & Shop  L', w: 178 },
    { id: 'pause', label: '❚❚', w: 52 },
    { id: 'mute', label: isMuted() ? 'Muted' : 'Sound', w: 84 },
  ];
  let bx = VIEW.width - 18;
  for (let i = defs.length - 1; i >= 0; i--) {
    const def = defs[i];
    bx -= def.w;
    pill(ctx, bx, 16, def.w, 52);
    ctx.fillStyle = INK;
    ctx.font = '700 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(def.label, bx + def.w / 2, 50);
    ctx.textAlign = 'left';
    registerButton(def.id, bx, 16, def.w, 52);
    bx -= 12;
  }
}

function hintFor(world) {
  switch (world.mode) {
    case 'aim': return 'Hold mouse or Space to charge the cast — farther water, rarer fish';
    case 'charging': return 'Release to throw! Watch where the ring lands';
    case 'casting': return 'A fine arc…';
    case 'waiting': return 'Wait for the bobber to dip and the ! — striking early scares it';
    case 'bite': return 'STRIKE! Click or press Space NOW';
    case 'reeling':
      return world.hooked && world.hooked.surging > 0
        ? 'SURGE! Let go of the reel or the line snaps!'
        : 'Hold to reel in — watch the tension, ease off on the surge';
    case 'caught': return 'Enter or click to cast again';
    default: return '';
  }
}

function drawHint(ctx, world) {
  const hint = hintFor(world);
  if (!hint || world.panel) return;
  ctx.font = '600 21px Georgia, serif';
  const w = ctx.measureText(hint).width + 48;
  const x = (VIEW.width - w) / 2;
  const y = VIEW.height - 58;
  const urgent = world.mode === 'bite' || (world.mode === 'reeling' && world.hooked && world.hooked.surging > 0);
  ctx.fillStyle = urgent ? 'rgba(150,38,30,0.88)' : 'rgba(18,26,44,0.74)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 42, 21);
  ctx.fill();
  ctx.strokeStyle = urgent ? 'rgba(255,190,160,0.8)' : 'rgba(255,226,170,0.4)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#fff8ea';
  ctx.textAlign = 'center';
  ctx.fillText(hint, VIEW.width / 2, y + 29);
  ctx.textAlign = 'left';
}

function drawPowerMeter(ctx, world) {
  if (world.mode !== 'charging') return;
  const landX = castLandingX(world);
  const landY = surfaceYAt(landX);
  // Landing ring on the water.
  const pulse = 1 + Math.sin(world.time * 8) * 0.12;
  ctx.strokeStyle = 'rgba(255,240,200,0.95)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(landX, landY + 4, 34 * pulse, 11 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,215,110,0.7)';
  ctx.beginPath();
  ctx.ellipse(landX, landY + 4, 18 * pulse, 6 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();

  const w = 460, x = (VIEW.width - w) / 2, y = 596;
  panel(ctx, x - 18, y - 40, w + 36, 76, 16);
  ctx.fillStyle = INK;
  ctx.font = '700 19px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`CAST POWER  ${Math.round(world.power)}%`, VIEW.width / 2, y - 14);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 20, 10);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd08c');
  grad.addColorStop(0.55, '#ffd76e');
  grad.addColorStop(1, '#ff7a4c');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(20, (w * world.power) / 100), 20, 10);
  ctx.fill();
  ctx.textAlign = 'left';
}

function drawTensionMeter(ctx, world) {
  if (world.mode !== 'reeling' || !world.hooked) return;
  const fish = world.hooked;
  const w = 560, x = (VIEW.width - w) / 2, y = 584;
  panel(ctx, x - 22, y - 66, w + 44, 118, 18);

  ctx.fillStyle = INK;
  ctx.font = '700 20px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${fish.species.name} · ${fish.kg.toFixed(1)} kg`, x, y - 38);
  ctx.textAlign = 'right';
  ctx.fillStyle = GOLD;
  ctx.fillText(`${Math.max(0, Math.round(fish.distance))} m to the dock`, x + w, y - 38);
  ctx.textAlign = 'left';

  // Distance bar: how much line is still out.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(x, y - 26, w, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#7fc4e8';
  ctx.beginPath();
  ctx.roundRect(x, y - 26, Math.max(12, w * clamp(fish.distance / 100, 0, 1)), 12, 6);
  ctx.fill();

  // Tension bar with its safe / warning / snap zones.
  const ty = y + 2;
  const zones = [
    { until: 0.55, colour: '#69c779' },
    { until: 0.8, colour: '#f2c14e' },
    { until: 1, colour: '#e05252' },
  ];
  let zx = x;
  for (const zone of zones) {
    const zw = w * zone.until - (zx - x);
    ctx.fillStyle = zone.colour;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(zx, ty, zw, 22);
    zx += zw;
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x, ty, w, 22);
  const markerX = x + w * clamp(fish.tension / 100, 0, 1);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(markerX, ty - 9);
  ctx.lineTo(markerX - 8, ty - 20);
  ctx.lineTo(markerX + 8, ty - 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(markerX - 2, ty - 4, 4, 30);

  ctx.font = '700 17px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.fillText('LINE TENSION', x, ty + 44);
  ctx.textAlign = 'right';
  ctx.fillStyle = fish.tension > 80 ? '#ff8a7a' : 'rgba(255,248,234,0.75)';
  ctx.fillText(fish.tension > 80 ? 'ABOUT TO SNAP!' : fish.surging > 0 ? 'IT SURGES — LET GO!' : 'green is safe', x + w, ty + 44);
  ctx.textAlign = 'left';
}

function drawBiteShout(ctx, world) {
  if (world.mode !== 'bite' || !world.bobber) return;
  const bx = world.bobber.x;
  const by = world.bobber.y - 74 + Math.sin(world.time * 16) * 5;
  const scale = 1 + Math.sin(world.time * 16) * 0.1;
  ctx.save();
  ctx.translate(bx, by);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#e8b13c';
  ctx.strokeStyle = '#8a5a10';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#5a3a08';
  ctx.font = '900 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', 0, 16);
  ctx.restore();
  ctx.textAlign = 'left';
}

function drawMessage(ctx, world) {
  if (world.messageT <= 0 || !world.message) return;
  const alpha = clamp(world.messageT / 0.6, 0, 1);
  ctx.globalAlpha = alpha;
  ctx.font = 'italic 600 23px Georgia, serif';
  const w = ctx.measureText(world.message).width + 52;
  const x = (VIEW.width - w) / 2;
  pill(ctx, x, 84, w, 46);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.fillText(world.message, VIEW.width / 2, 115);
  ctx.textAlign = 'left';
  ctx.globalAlpha = 1;
}

function drawCatchCard(ctx, world) {
  if (world.mode !== 'caught' || !world.lastCatch) return;
  const caught = world.lastCatch;
  const species = caught.species;
  const w = 620, h = 404;
  const x = (VIEW.width - w) / 2, y = 128;
  ctx.fillStyle = 'rgba(10,16,30,0.42)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, x, y, w, h, 24);

  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText('— CAUGHT —', VIEW.width / 2, y + 42);
  ctx.fillStyle = INK;
  ctx.font = '700 42px Georgia, serif';
  ctx.fillText(species.name, VIEW.width / 2, y + 90);
  ctx.fillStyle = '#ffb35c';
  ctx.font = '28px Georgia, serif';
  ctx.fillText(rarityStars(species.rarity), VIEW.width / 2, y + 126);

  // The fish itself, big enough to admire, gently swimming in place.
  ctx.save();
  ctx.translate(VIEW.width / 2, y + 196);
  ctx.rotate(Math.sin(world.time * 2.2) * 0.045);
  drawFish(ctx, species, Math.min(340, fishLengthFor(caught.kg) * 1.55), Math.sin(world.time * 6) * 0.4);
  ctx.restore();

  ctx.fillStyle = INK;
  ctx.font = '700 27px Georgia, serif';
  ctx.fillText(`${caught.kg.toFixed(2)} kg   ·   ${caught.cm} cm`, VIEW.width / 2, y + 288);
  ctx.fillStyle = GOLD;
  ctx.font = '700 30px Georgia, serif';
  const streakText = caught.streak >= 2 ? `  (streak ${caught.streak})` : '';
  const paidText = `+${caught.paid} coins${streakText}`;
  const paidWidth = ctx.measureText(paidText).width;
  drawCoin(ctx, VIEW.width / 2 - paidWidth / 2 - 24, y + 326, 14);
  ctx.fillText(paidText, VIEW.width / 2 + 14, y + 337);
  ctx.fillStyle = 'rgba(255,248,234,0.78)';
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillText(species.note, VIEW.width / 2, y + 368);

  // Continue button.
  const bw = 250, bx = (VIEW.width - bw) / 2, by = y + h + 18;
  ctx.fillStyle = '#c95f3d';
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, 54, 27);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,190,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff8ea';
  ctx.font = '700 23px Georgia, serif';
  ctx.fillText(`Cast again · caught ${world.caughtToday}`, VIEW.width / 2, by + 36);
  registerButton('continue', bx, by, bw, 54);
  ctx.textAlign = 'left';
}

function drawBookPanel(ctx, world) {
  if (!world.panel) return;
  ctx.fillStyle = 'rgba(10,16,30,0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const x = 86, y = 74, w = 1108, h = 572;
  panel(ctx, x, y, w, h, 24);

  ctx.fillStyle = INK;
  ctx.font = '700 34px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Day Log & Tackle Shop', x + 36, y + 54);
  drawCoin(ctx, x + w - 262, y + 42, 15);
  ctx.fillStyle = GOLD;
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText(`${world.coins} coins`, x + w - 238, y + 53);

  // Left: the logbook — what the day was worth, species by species.
  const lx = x + 36, lw = 548;
  ctx.fillStyle = 'rgba(255,248,234,0.65)';
  ctx.font = '700 17px Georgia, serif';
  ctx.fillText('SPECIES', lx + 52, y + 96);
  ctx.textAlign = 'right';
  ctx.fillText('CAUGHT', lx + 356, y + 96);
  ctx.fillText('BEST', lx + 438, y + 96);
  ctx.fillText('EARNED', lx + lw, y + 96);
  ctx.textAlign = 'left';
  ctx.strokeStyle = 'rgba(255,214,150,0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(lx, y + 108);
  ctx.lineTo(lx + lw, y + 108);
  ctx.stroke();

  SPECIES.forEach((species, i) => {
    const ry = y + 136 + i * 38;
    const row = world.log[species.id];
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      ctx.fillRect(lx - 8, ry - 26, lw + 16, 38);
    }
    ctx.save();
    ctx.translate(lx + 26, ry - 6);
    if (!row) ctx.globalAlpha = 0.32;
    drawFish(ctx, species, 46, 0);
    ctx.restore();
    ctx.font = '600 20px Georgia, serif';
    ctx.fillStyle = row ? INK : 'rgba(255,248,234,0.42)';
    ctx.fillText(species.name, lx + 56, ry);
    const nameWidth = ctx.measureText(species.name).width;
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = '#ffb35c';
    ctx.fillText(rarityStars(species.rarity), lx + 56 + nameWidth + 10, ry);
    ctx.font = '600 20px Georgia, serif';
    ctx.textAlign = 'right';
    if (row) {
      ctx.fillStyle = INK;
      ctx.fillText(`${row.count}`, lx + 356, ry);
      ctx.fillText(`${row.bestKg.toFixed(1)} kg`, lx + 438, ry);
      ctx.fillStyle = GOLD;
      ctx.fillText(`${row.coins}`, lx + lw, ry);
    } else {
      ctx.fillStyle = 'rgba(255,248,234,0.4)';
      ctx.fillText('— not yet —', lx + lw, ry);
    }
    ctx.textAlign = 'left';
  });

  const totalY = y + 136 + SPECIES.length * 38 + 6;
  ctx.strokeStyle = 'rgba(255,214,150,0.35)';
  ctx.beginPath();
  ctx.moveTo(lx, totalY - 24);
  ctx.lineTo(lx + lw, totalY - 24);
  ctx.stroke();
  ctx.font = '700 22px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.fillText(`Day ${world.day} so far: ${world.caughtToday} fish`, lx, totalY + 8);
  ctx.textAlign = 'right';
  ctx.fillStyle = GOLD;
  ctx.fillText(`worth ${world.earnedToday} coins`, lx + lw, totalY + 8);
  ctx.textAlign = 'left';

  // Right: the shop — four gear lines, prices, tier pips.
  const sx = x + 636, sw = w - 636 - 36;
  ctx.strokeStyle = 'rgba(255,214,150,0.25)';
  ctx.beginPath();
  ctx.moveTo(sx - 26, y + 84);
  ctx.lineTo(sx - 26, y + h - 84);
  ctx.stroke();
  GEAR.forEach((gear, i) => {
    const gy = y + 92 + i * 112;
    const tier = world.gear[gear.id];
    const price = gearPrice(world, gear.id);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.beginPath();
    ctx.roundRect(sx, gy, sw, 98, 14);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = '700 23px Georgia, serif';
    ctx.fillText(`${i + 1} · ${gear.name}`, sx + 18, gy + 34);
    // Tier pips.
    for (let p = 0; p < 5; p++) {
      ctx.fillStyle = p <= tier ? GOLD : 'rgba(255,255,255,0.2)';
      ctx.beginPath();
      ctx.arc(sx + sw - 118 + p * 24, gy + 27, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.font = 'italic 18px Georgia, serif';
    ctx.fillStyle = 'rgba(255,248,234,0.85)';
    ctx.fillText(gear.tiers[tier], sx + 18, gy + 62);
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = 'rgba(255,248,234,0.6)';
    ctx.fillText(gear.blurb, sx + 18, gy + 85);

    const bw = 118, bx = sx + sw - bw - 14, by = gy + 48;
    if (price === null) {
      ctx.fillStyle = 'rgba(255,215,110,0.2)';
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, 38, 19);
      ctx.fill();
      ctx.fillStyle = GOLD;
      ctx.font = '700 18px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('BEST', bx + bw / 2, by + 25);
    } else {
      const afford = world.coins >= price;
      ctx.fillStyle = afford ? '#c95f3d' : 'rgba(120,120,130,0.4)';
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, 38, 19);
      ctx.fill();
      drawCoin(ctx, bx + 24, by + 19, 9);
      ctx.fillStyle = afford ? '#fff8ea' : 'rgba(255,248,234,0.55)';
      ctx.font = '700 19px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Buy ${price}`, bx + bw / 2 + 12, by + 26);
      registerButton(`buy:${gear.id}`, bx, by, bw, 38);
    }
    ctx.textAlign = 'left';
  });

  ctx.fillStyle = 'rgba(255,248,234,0.65)';
  ctx.font = '16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Keys 1–4 buy · L or Esc closes', sx + sw / 2, y + h - 22);
  ctx.fillText('The day clock waits while you shop.', lx + lw / 2, y + h - 22);
  ctx.textAlign = 'left';

  // Close button.
  const cx = x + w - 52, cy = y + 20;
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.beginPath();
  ctx.arc(cx, cy + 14, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 7, cy + 7);
  ctx.lineTo(cx + 7, cy + 21);
  ctx.moveTo(cx + 7, cy + 7);
  ctx.lineTo(cx - 7, cy + 21);
  ctx.stroke();
  registerButton('closeBook', cx - 20, cy - 6, 40, 40);
}

function drawTitle(ctx, world) {
  if (world.mode !== 'title') return;
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, 'rgba(16,22,44,0.34)');
  grad.addColorStop(0.55, 'rgba(16,22,44,0.06)');
  grad.addColorStop(1, 'rgba(16,22,44,0.52)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,240,214,0.92)';
  ctx.font = '600 22px Georgia, serif';
  ctx.fillText('· one dock · one lake · one long day ·', VIEW.width / 2, 92);
  ctx.shadowColor = 'rgba(10,16,34,0.65)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#fff6e2';
  ctx.font = '700 96px Georgia, serif';
  ctx.fillText('MALLOWMERE', VIEW.width / 2, 186);
  ctx.font = 'italic 700 44px Georgia, serif';
  ctx.fillStyle = GOLD;
  ctx.fillText('Last Light Angler', VIEW.width / 2, 242);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Three-step how-to cards.
  const cards = [
    { title: '1 · CAST', body: 'Hold to charge, release to throw.\nShallows, lilies or the deep —\nwhere it lands decides the fish.' },
    { title: '2 · STRIKE', body: 'Ripples tighten, the bobber dips,\na bright ! pops. Click inside\nthe window to set the hook.' },
    { title: '3 · REEL', body: 'Hold to reel, watch the tension.\nWhen it surges and leaps,\nlet go — or the line snaps.' },
  ];
  cards.forEach((card, i) => {
    const cw = 330, ch = 138;
    const cx = 112 + i * (cw + 33), cy = 478;
    panel(ctx, cx, cy, cw, ch, 18);
    ctx.fillStyle = GOLD;
    ctx.font = '700 24px Georgia, serif';
    ctx.fillText(card.title, cx + cw / 2, cy + 40);
    ctx.fillStyle = INK;
    ctx.font = '18px Georgia, serif';
    card.body.split('\n').forEach((line, li) => {
      ctx.fillText(line, cx + cw / 2, cy + 72 + li * 24);
    });
  });

  const bw = 330, bx = (VIEW.width - bw) / 2, by = 352;
  const pulse = 1 + Math.sin(world.time * 3) * 0.02;
  ctx.save();
  ctx.translate(VIEW.width / 2, by + 32);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#c95f3d';
  ctx.beginPath();
  ctx.roundRect(-bw / 2, -32, bw, 64, 32);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,190,0.85)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#fff8ea';
  ctx.font = '700 28px Georgia, serif';
  ctx.fillText('▶  Start fishing', 0, 10);
  ctx.restore();
  registerButton('start', bx, by, bw, 64);

  ctx.fillStyle = 'rgba(255,248,234,0.88)';
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Mouse + Space to fish · L day log & shop · P pause · M mute · Enter to start', VIEW.width / 2, 664);
  ctx.textAlign = 'left';
}

function drawDayEnd(ctx, world) {
  if (world.mode !== 'dayend') return;
  ctx.fillStyle = 'rgba(10,14,30,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 640, h = 470, x = (VIEW.width - w) / 2, y = 104;
  panel(ctx, x, y, w, h, 24);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '700 22px Georgia, serif';
  ctx.fillText('· THE LANTERN BURNS LOW ·', VIEW.width / 2, y + 52);
  ctx.fillStyle = INK;
  ctx.font = '700 46px Georgia, serif';
  ctx.fillText(`Day ${world.day} is done`, VIEW.width / 2, y + 106);

  const speciesCount = Object.keys(world.log).length;
  ctx.font = '600 25px Georgia, serif';
  ctx.fillText(`${world.caughtToday} fish caught · ${speciesCount} species · best streak ${world.bestStreak}`, VIEW.width / 2, y + 156);
  drawCoin(ctx, VIEW.width / 2 - 170, y + 196, 15);
  ctx.fillStyle = GOLD;
  ctx.font = '700 31px Georgia, serif';
  ctx.fillText(`The day was worth ${world.earnedToday} coins`, VIEW.width / 2 + 18, y + 207);

  if (world.bestCatch) {
    ctx.fillStyle = 'rgba(255,248,234,0.75)';
    ctx.font = 'italic 20px Georgia, serif';
    ctx.fillText('Finest catch of the day', VIEW.width / 2, y + 252);
    ctx.save();
    ctx.translate(VIEW.width / 2, y + 306);
    drawFish(ctx, world.bestCatch.species, Math.min(280, fishLengthFor(world.bestCatch.kg) * 1.3), 0.2);
    ctx.restore();
    ctx.fillStyle = INK;
    ctx.font = '700 25px Georgia, serif';
    ctx.fillText(`${world.bestCatch.species.name} · ${world.bestCatch.kg.toFixed(2)} kg · ${world.bestCatch.coins} coins`, VIEW.width / 2, y + 372);
  } else {
    ctx.fillStyle = 'rgba(255,248,234,0.75)';
    ctx.font = 'italic 21px Georgia, serif';
    ctx.fillText('An empty bucket, but the lake was beautiful.', VIEW.width / 2, y + 300);
  }

  const bw = 300, bx = (VIEW.width - bw) / 2, by = y + h - 74;
  ctx.fillStyle = '#c95f3d';
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, 56, 28);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,190,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff8ea';
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText(`Begin day ${world.day + 1}`, VIEW.width / 2, by + 37);
  registerButton('newDay', bx, by, bw, 56);
  ctx.textAlign = 'left';
}

function drawPause(ctx, world) {
  if (!world.paused) return;
  ctx.fillStyle = 'rgba(10,14,30,0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = '700 54px Georgia, serif';
  ctx.fillText('Paused', VIEW.width / 2, 330);
  ctx.font = '21px Georgia, serif';
  ctx.fillStyle = 'rgba(255,248,234,0.85)';
  ctx.fillText('The lake waits. Press P or click to keep fishing.', VIEW.width / 2, 372);
  ctx.textAlign = 'left';
}

export function drawUi(ctx, world) {
  buttons.length = 0;
  if (world.mode !== 'title') drawHud(ctx, world);
  drawPowerMeter(ctx, world);
  drawTensionMeter(ctx, world);
  drawBiteShout(ctx, world);
  drawHint(ctx, world);
  drawMessage(ctx, world);
  drawCatchCard(ctx, world);
  drawBookPanel(ctx, world);
  drawTitle(ctx, world);
  drawDayEnd(ctx, world);
  drawPause(ctx, world);
}
