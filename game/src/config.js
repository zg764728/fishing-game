// config.js — every fixed number the lake is built from: canvas size, the
// horizon, where the dock and angler stand, the three fishing zones, the
// length of a day, and the gear ladder the shop sells.

export const VIEW = { width: 1280, height: 720 };
export const HORIZON_Y = 408;          // where sky ends and water begins
export const DOCK = { x: 96, deckY: 512, width: 330, plankH: 16 };
export const ANGLER = { x: 318, feetY: 512 };
export const ROD_LENGTH = 238;

// A cast lands in one of three waters. Farther water holds bigger, rarer
// fish but takes a stronger charge to reach and a longer fight to land.
export const ZONES = [
  { id: 'shallows', name: 'Reed Shallows', minX: 470, maxX: 700, depth: 0.25 },
  { id: 'lilies', name: 'Lily Beds', minX: 700, maxX: 960, depth: 0.55 },
  { id: 'deep', name: 'The Deep Middle', minX: 960, maxX: 1220, depth: 1.0 },
];

export function zoneAtX(x) {
  for (const zone of ZONES) {
    if (x >= zone.minX && x < zone.maxX) return zone;
  }
  return x < ZONES[0].minX ? ZONES[0] : ZONES[ZONES.length - 1];
}

// One in-game day, dawn (0) to full dark (1), lasts five real minutes.
export const DAY_SECONDS = 300;
export const DAY_PHASES = [
  { until: 0.14, name: 'Dawn' },
  { until: 0.38, name: 'Morning' },
  { until: 0.58, name: 'Midday' },
  { until: 0.78, name: 'Golden Hour' },
  { until: 0.92, name: 'Dusk' },
  { until: 1.01, name: 'Lantern Dark' },
];

export function phaseName(dayT) {
  for (const phase of DAY_PHASES) {
    if (dayT < phase.until) return phase.name;
  }
  return 'Lantern Dark';
}

// The tackle shop. Each line has four tiers above the starting kit; the
// numbers are what the fishing code actually reads, not decoration.
export const GEAR = [
  {
    id: 'rod', name: 'Rod', icon: 'rod',
    blurb: 'Longer casts, faster reeling',
    tiers: ['Bent Hazel', 'Split Cane', 'Graphite Whisper', 'Moonwood Longrod', 'The Duskcaller'],
    prices: [60, 140, 280, 520],
  },
  {
    id: 'line', name: 'Line', icon: 'line',
    blurb: 'Holds more tension before it snaps',
    tiers: ['Twine', 'Braided Silk', 'Spiderwire', 'Starthread', 'Unbroken'],
    prices: [50, 120, 240, 460],
  },
  {
    id: 'lure', name: 'Lure', icon: 'lure',
    blurb: 'Quicker bites, rarer fish take notice',
    tiers: ['Bread Crust', 'Copper Spoon', 'Firefly Jig', 'Aurora Spinner', 'Heart of the Lake'],
    prices: [55, 130, 260, 500],
  },
  {
    id: 'lantern', name: 'Lantern', icon: 'lantern',
    blurb: 'Night fish come closer to the light',
    tiers: ['Candle Jar', 'Oil Lamp', 'Storm Lantern', 'Firefly Globe', 'A Small Sun'],
    prices: [45, 110, 220, 420],
  },
];

export const STARTING_COINS = 40;
export const STREAK_BONUS_PER = 0.15;   // +15% coins per streak step, capped below
export const STREAK_BONUS_CAP = 6;
