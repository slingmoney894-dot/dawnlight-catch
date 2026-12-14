// Dawnlight Catch — the lake's own ledger of spots, species and gear.
// Every name here is invented for Glassmere: no commercial game's fish, places or prices.
export const VIEW = { width: 1280, height: 720, sceneWidth: 884 };
export const WATER_Y = 356;
export const DAY_LENGTH = 300; // five real minutes from first light to last
export const DAY_GOAL_COINS = 420;

export const SPOTS = [
  {
    id: 'reeds', name: 'Reed Shallows', key: '1',
    blurb: 'Warm, weedy, forgiving. Small fish, honest bites.',
    depth: 0.42, snag: 0.04, hue: '#2e7d6b',
  },
  {
    id: 'arch', name: 'Sunken Arch', key: '2',
    blurb: 'Old stone under black water. Bigger shadows patrol it.',
    depth: 0.68, snag: 0.1, hue: '#31597e',
  },
  {
    id: 'bell', name: 'The Deep Bell', key: '3',
    blurb: 'A drowned bell tolls under the drop-off. Rare things listen.',
    depth: 0.92, snag: 0.16, hue: '#3d3a6e',
  },
];

// activity: [dawn, morning, afternoon, dusk] weights. fight: how hard it pulls.
// pattern drives the painted markings in render.js so species read at a glance.
export const SPECIES = [
  { id: 'minnow', name: 'Ember Minnow', spots: ['reeds'], activity: [3, 4, 4, 2], rarity: 30,
    kg: [0.08, 0.4], value: 6, fight: 0.25, pattern: 'stripe',
    body: '#e8873a', belly: '#ffd9a0', fin: '#b85a1e', note: 'Sparkles like a struck match.' },
  { id: 'perch', name: 'Lantern Perch', spots: ['reeds', 'arch'], activity: [4, 3, 2, 4], rarity: 24,
    kg: [0.3, 1.6], value: 14, fight: 0.45, pattern: 'bars',
    body: '#d9a441', belly: '#f6e3ae', fin: '#8a5a1d', note: 'Its flank glows at first light.' },
  { id: 'dace', name: 'Mist Dace', spots: ['reeds', 'arch'], activity: [5, 2, 2, 5], rarity: 18,
    kg: [0.2, 1.1], value: 18, fight: 0.55, pattern: 'plain',
    body: '#9fb8c4', belly: '#eef6f8', fin: '#5d7d8c', note: 'Only surfaces while the mist holds.' },
  { id: 'pike', name: 'Arch Pike', spots: ['arch'], activity: [2, 4, 4, 3], rarity: 13,
    kg: [1.2, 5.5], value: 38, fight: 0.85, pattern: 'spots',
    body: '#4d7a4a', belly: '#d8e6b8', fin: '#2e4d2c', note: 'Ambush hunter of the sunken stones.' },
  { id: 'catfish', name: 'Bell Catfish', spots: ['arch', 'bell'], activity: [1, 2, 3, 5], rarity: 9,
    kg: [2.0, 9.0], value: 55, fight: 1.0, pattern: 'whiskers',
    body: '#5a5f7d', belly: '#c9cbe0', fin: '#343850', note: 'Answers the drowned bell, slowly.' },
  { id: 'koi', name: 'Paper Koi', spots: ['reeds', 'bell'], activity: [4, 1, 1, 4], rarity: 5,
    kg: [0.8, 3.2], value: 90, fight: 0.7, pattern: 'patches',
    body: '#f2ede2', belly: '#ffffff', fin: '#d96a4a', note: 'White as a folded letter, red-sealed.' },
  { id: 'eel', name: 'Ink Eel', spots: ['bell'], activity: [2, 1, 2, 6], rarity: 4,
    kg: [0.6, 2.8], value: 120, fight: 1.15, pattern: 'ribbon',
    body: '#23233d', belly: '#4a4a75', fin: '#12121f', note: 'Writes black ribbons in deep water.' },
  { id: 'mooncarp', name: 'Glassmere Mooncarp', spots: ['bell'], activity: [6, 0, 0, 6], rarity: 1.2,
    kg: [3.5, 8.5], value: 300, fight: 1.35, pattern: 'moon',
    body: '#cfd8ff', belly: '#ffffff', fin: '#8fa0e8', note: 'The ledger\'s last page. Dawn or dusk only.' },
];

export const GEAR = [
  { id: 'rod', name: 'Rod', icon: '🎣', tiers: ['Willow switch', 'Split-cane rod', 'Glassmere long rod'],
    prices: [0, 60, 160], blurb: 'Longer casts reach deeper water.' },
  { id: 'reel', name: 'Reel', icon: '🧵', tiers: ['Hand spool', 'Brass reel', 'Clockwork reel'],
    prices: [0, 55, 150], blurb: 'Winds a fighting fish in faster.' },
  { id: 'line', name: 'Line', icon: '〰️', tiers: ['Twine', 'Braided line', 'Moon-silk line'],
    prices: [0, 50, 140], blurb: 'Forgives a tighter tension band.' },
  { id: 'lure', name: 'Lure', icon: '🪱', tiers: ['Bread ball', 'Copper spinner', 'Dawn-glass lure'],
    prices: [0, 45, 130], blurb: 'Quicker bites, rarer visitors.' },
];

export const PHASES = [
  { name: 'First light', until: 0.22 },
  { name: 'Morning', until: 0.52 },
  { name: 'Afternoon', until: 0.8 },
  { name: 'Last light', until: 1.01 },
];

export function phaseIndex(dayT) {
  for (let i = 0; i < PHASES.length; i++) if (dayT < PHASES[i].until) return i;
  return PHASES.length - 1;
}
