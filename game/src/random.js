// random.js — a tiny seeded generator (mulberry32) so a screenshot state or
// a play-test with ?seed=<n> always rolls the same lake, plus the handful of
// numeric helpers the rest of the game leans on.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => Math.floor(lo + next() * (hi - lo + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    chance: (p) => next() < p,
    // Weighted choice over [{weight, ...}] rows; returns the chosen row.
    weighted(rows) {
      let total = 0;
      for (const row of rows) total += row.weight;
      let roll = next() * total;
      for (const row of rows) {
        roll -= row.weight;
        if (roll <= 0) return row;
      }
      return rows[rows.length - 1];
    },
  };
}

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (t) => t * t * (3 - 2 * t);

// Colour helpers: palettes are [r, g, b] triples so dawn can melt into dusk.
export function mixColour(a, b, t) {
  return [
    Math.round(lerp(a[0], b[0], t)),
    Math.round(lerp(a[1], b[1], t)),
    Math.round(lerp(a[2], b[2], t)),
  ];
}

export function css(colour, alpha = 1) {
  return `rgba(${colour[0]},${colour[1]},${colour[2]},${alpha})`;
}

// Sample a keyframed palette: stops are [{at, colour}] sorted by `at`.
export function paletteAt(stops, t) {
  if (t <= stops[0].at) return stops[0].colour;
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i].at) {
      const span = stops[i].at - stops[i - 1].at;
      const k = span <= 0 ? 1 : (t - stops[i - 1].at) / span;
      return mixColour(stops[i - 1].colour, stops[i].colour, smoothstep(clamp(k, 0, 1)));
    }
  }
  return stops[stops.length - 1].colour;
}
