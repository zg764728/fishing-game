// audio.js — every sound is synthesized live with WebAudio: no audio files.
// The context only starts on the first user gesture (browser rule), and shot
// mode never touches it, so screenshots stay silent and deterministic.

let ctx = null;
let master = null;
let muted = false;
let ambientStarted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  startAmbientWater();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.55;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, { type = 'sine', gain = 0.18, slideTo = null, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, { gain = 0.2, from = 1200, to = 300, delay = 0, q = 0.8 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), t0 + dur);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.02);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(env).connect(master);
  src.start(t0);
}

// A soft looping wash of filtered noise, breathing slowly — the lake itself.
function startAmbientWater() {
  if (!ctx || ambientStarted) return;
  ambientStarted = true;
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = last * 0.96 + (Math.random() * 2 - 1) * 0.04;
    data[i] = last * 3;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 520;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.022;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  lfo.start();
}

export const sfx = {
  castWhoosh() { noiseBurst(0.45, { gain: 0.14, from: 500, to: 2400, q: 1.4 }); },
  splash(big = false) {
    noiseBurst(big ? 0.5 : 0.3, { gain: big ? 0.3 : 0.16, from: 1800, to: 350 });
    tone(big ? 240 : 320, 0.22, { type: 'sine', gain: 0.08, slideTo: 90 });
  },
  plip() { tone(880, 0.14, { gain: 0.12, slideTo: 420 }); },
  bite() {
    tone(1320, 0.12, { type: 'triangle', gain: 0.2 });
    tone(1760, 0.18, { type: 'triangle', gain: 0.2, delay: 0.09 });
    noiseBurst(0.18, { gain: 0.12, from: 2000, to: 600 });
  },
  hookSet() { tone(520, 0.16, { type: 'triangle', gain: 0.18, slideTo: 780 }); },
  reelClick() { noiseBurst(0.03, { gain: 0.05, from: 3200, to: 2400, q: 3 }); },
  surge() { noiseBurst(0.4, { gain: 0.16, from: 700, to: 1800, q: 1.1 }); },
  lineSnap() {
    tone(1900, 0.2, { type: 'sawtooth', gain: 0.1, slideTo: 300 });
    noiseBurst(0.15, { gain: 0.14, from: 2800, to: 500 });
  },
  escaped() { tone(440, 0.35, { type: 'triangle', gain: 0.12, slideTo: 220 }); },
  catchJingle(rarity = 1) {
    const base = [523, 659, 784, 1047, 1319];
    const notes = rarity >= 4 ? base : base.slice(0, 4);
    notes.forEach((freq, i) => tone(freq, 0.32, { type: 'triangle', gain: 0.16, delay: i * 0.1 }));
    if (rarity >= 5) tone(1568, 0.6, { type: 'triangle', gain: 0.16, delay: 0.55 });
  },
  coin() {
    tone(1568, 0.1, { type: 'square', gain: 0.05 });
    tone(2093, 0.22, { type: 'square', gain: 0.05, delay: 0.07 });
  },
  buy() { sfx.coin(); tone(784, 0.2, { type: 'triangle', gain: 0.12, delay: 0.05 }); },
  denied() { tone(196, 0.2, { type: 'square', gain: 0.07 }); },
  birdChirp() {
    const base = 2400 + Math.random() * 900;
    tone(base, 0.09, { gain: 0.035, slideTo: base * 1.25 });
    tone(base * 1.1, 0.08, { gain: 0.03, slideTo: base * 0.9, delay: 0.13 });
  },
  uiClick() { tone(740, 0.06, { type: 'triangle', gain: 0.08 }); },
};
