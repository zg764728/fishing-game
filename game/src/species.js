// species.js — the Mallowmere fish catalogue. Ten invented species, each with
// its own colours and markings (so a catch reads at a glance), the water and
// hour it favours, how hard it fights, and what a kilo of it is worth.
// `zones` and `hours` are weights: where and when you fish changes the odds.

export const SPECIES = [
  {
    id: 'petalfin', name: 'Petalfin Minnow', rarity: 1,
    body: [247, 183, 197], belly: [255, 236, 240], fin: [240, 130, 160], pattern: 'spots',
    kg: [0.08, 0.35], pricePerKg: 26, strength: 0.25, speed: 1.15,
    zones: { shallows: 10, lilies: 4, deep: 1 },
    hours: { dawn: 3, day: 5, dusk: 3, night: 1 },
    note: 'Pink as apple blossom. The lake gives these away.',
  },
  {
    id: 'copperdace', name: 'Copper Dace', rarity: 1,
    body: [201, 120, 66], belly: [245, 214, 170], fin: [160, 84, 44], pattern: 'stripes',
    kg: [0.25, 0.9], pricePerKg: 30, strength: 0.4, speed: 1.05,
    zones: { shallows: 8, lilies: 6, deep: 2 },
    hours: { dawn: 4, day: 6, dusk: 4, night: 1 },
    note: 'Flashes like a dropped coin when it turns.',
  },
  {
    id: 'reedwhisper', name: 'Reedwhisper Perch', rarity: 2,
    body: [96, 140, 84], belly: [224, 233, 190], fin: [214, 140, 60], pattern: 'bands',
    kg: [0.5, 1.8], pricePerKg: 38, strength: 0.65, speed: 0.95,
    zones: { shallows: 7, lilies: 8, deep: 3 },
    hours: { dawn: 5, day: 4, dusk: 6, night: 2 },
    note: 'Hunts the reed edge and argues all the way in.',
  },
  {
    id: 'mossback', name: 'Mossback Chub', rarity: 2,
    body: [84, 102, 74], belly: [196, 205, 168], fin: [70, 84, 58], pattern: 'spots',
    kg: [0.8, 2.6], pricePerKg: 34, strength: 0.8, speed: 0.8,
    zones: { shallows: 4, lilies: 8, deep: 5 },
    hours: { dawn: 3, day: 6, dusk: 4, night: 2 },
    note: 'Slow, stubborn, and older than the dock.',
  },
  {
    id: 'amberkoi', name: 'Amber Koi', rarity: 3,
    body: [240, 164, 62], belly: [255, 232, 196], fin: [222, 110, 52], pattern: 'spots',
    kg: [1.2, 3.8], pricePerKg: 58, strength: 0.95, speed: 0.9,
    zones: { shallows: 2, lilies: 8, deep: 4 },
    hours: { dawn: 6, day: 3, dusk: 7, night: 2 },
    note: 'A garden escapee gone grand. Collectors pay well.',
  },
  {
    id: 'moonpike', name: 'Moonstripe Pike', rarity: 3,
    body: [70, 96, 118], belly: [208, 224, 232], fin: [52, 72, 96], pattern: 'stripes',
    kg: [1.5, 5.2], pricePerKg: 52, strength: 1.25, speed: 1.2,
    zones: { shallows: 1, lilies: 6, deep: 8 },
    hours: { dawn: 4, day: 2, dusk: 7, night: 5 },
    note: 'A silver torpedo with opinions about your line.',
  },
  {
    id: 'glassribbon', name: 'Glassribbon Eel', rarity: 3,
    body: [150, 196, 214], belly: [232, 246, 250], fin: [110, 168, 196], pattern: 'none',
    kg: [0.6, 2.2], pricePerKg: 66, strength: 1.05, speed: 1.3,
    zones: { shallows: 2, lilies: 5, deep: 7 },
    hours: { dawn: 1, day: 1, dusk: 5, night: 9 },
    note: 'Nearly see-through. Only the lantern finds it.',
  },
  {
    id: 'duskfin', name: 'Duskfin Trout', rarity: 4,
    body: [122, 84, 140], belly: [240, 214, 226], fin: [240, 130, 110], pattern: 'spots',
    kg: [1.8, 6.0], pricePerKg: 78, strength: 1.45, speed: 1.1,
    zones: { shallows: 0, lilies: 4, deep: 9 },
    hours: { dawn: 5, day: 1, dusk: 9, night: 4 },
    note: 'Wears the sunset. Leaps like it means it.',
  },
  {
    id: 'mallowcarp', name: 'Golden Mallow Carp', rarity: 4,
    body: [236, 186, 74], belly: [255, 240, 200], fin: [206, 140, 48], pattern: 'bands',
    kg: [3.0, 9.5], pricePerKg: 92, strength: 1.6, speed: 0.75,
    zones: { shallows: 0, lilies: 5, deep: 8 },
    hours: { dawn: 6, day: 2, dusk: 8, night: 3 },
    note: 'Broad, bright, and worth a week of evenings.',
  },
  {
    id: 'lanternking', name: 'The Lantern King', rarity: 5,
    body: [52, 64, 110], belly: [168, 196, 240], fin: [255, 196, 84], pattern: 'stripes',
    kg: [7.0, 16.0], pricePerKg: 150, strength: 2.1, speed: 1.0,
    zones: { shallows: 0, lilies: 1, deep: 6 },
    hours: { dawn: 0, day: 0, dusk: 3, night: 10 },
    note: 'One per lake, they say. It carries its own light.',
  },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// Which slice of the day the odds tables should use.
export function hourBucket(dayT) {
  if (dayT < 0.16) return 'dawn';
  if (dayT < 0.62) return 'day';
  if (dayT < 0.9) return 'dusk';
  return 'night';
}

// Roll the fish that just bit: zone and hour weights, nudged by lure quality
// (rare fish notice a fine lure) and lantern light after dark.
export function rollSpecies(rng, zoneId, dayT, lureTier, lanternTier) {
  const bucket = hourBucket(dayT);
  const rows = SPECIES.map((species) => {
    let weight = (species.zones[zoneId] || 0) * (species.hours[bucket] || 0);
    if (species.rarity >= 3) weight *= 1 + lureTier * 0.35;
    if (bucket === 'night' && species.rarity >= 3) weight *= 1 + lanternTier * 0.3;
    return { species, weight };
  }).filter((row) => row.weight > 0);
  return rng.weighted(rows).species;
}

// A hooked individual's size: most are middling, a few are monsters.
export function rollIndividual(rng, species) {
  const skew = Math.pow(rng.next(), 1.6);            // lean small, tail long
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * skew;
  const cm = Math.round(14 + Math.cbrt(kg) * 26 + rng.range(-2, 2));
  const coins = Math.max(2, Math.round(kg * species.pricePerKg * rng.range(0.92, 1.12)));
  return { species, kg, cm, coins };
}

export function rarityStars(rarity) {
  return '★'.repeat(rarity) + '☆'.repeat(5 - rarity);
}
