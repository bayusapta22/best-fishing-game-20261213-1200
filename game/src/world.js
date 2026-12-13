// The lake's inhabitants, the spots worth casting to, and the dockside shop.
export const SPECIES = [
  { id: 'perch',  name: 'Sun Perch',    rarity: 'Common',   kg: [0.2, 1.1],  coins: 6,   fight: 0.35, body: '#f2b04e', belly: '#ffe3a3', fin: '#d97b2f', stripe: '#b85c1e', spots: ['lilies', 'reeds', 'open'] },
  { id: 'trout',  name: 'Copper Trout', rarity: 'Common',   kg: [0.5, 2.4],  coins: 11,  fight: 0.55, body: '#b8734a', belly: '#f4d7b8', fin: '#7c4a2d', stripe: '#5d3620', spots: ['deep', 'open'] },
  { id: 'pike',   name: 'Reed Pike',    rarity: 'Uncommon', kg: [1.2, 4.6],  coins: 22,  fight: 0.8,  body: '#5d8a4c', belly: '#dce8b8', fin: '#3c5c30', stripe: '#2e4a24', spots: ['reeds', 'lilies'] },
  { id: 'eel',    name: 'Glass Eel',    rarity: 'Uncommon', kg: [0.4, 1.8],  coins: 26,  fight: 0.7,  body: '#7fd4c9', belly: '#e6fff8', fin: '#3d9a90', stripe: '#2b7a72', spots: ['deep'] },
  { id: 'koi',    name: 'Moon Koi',     rarity: 'Rare',     kg: [1.8, 5.5],  coins: 65,  fight: 1.0,  body: '#f6f0e6', belly: '#ffffff', fin: '#e8b4c8', stripe: '#d96a8a', spots: ['lilies', 'deep'] },
  { id: 'king',   name: 'King Dawnfin', rarity: 'Legendary',kg: [4.0, 9.5],  coins: 180, fight: 1.45, body: '#ffd94d', belly: '#fff3b0', fin: '#ff8a3d', stripe: '#c75b12', spots: ['deep', 'reeds'] },
];
export const SPOTS = [
  { id: 'lilies', name: 'Lily Beds',    x0: 430, x1: 640, hint: 'perch · koi at dawn' },
  { id: 'deep',   name: 'Deep Channel', x0: 640, x1: 860, hint: 'trout · eel · the King' },
  { id: 'reeds',  name: 'Reed Edge',    x0: 860, x1: 1000, hint: 'pike hide here' },
];
export function spotAt(x) {
  for (const s of SPOTS) if (x >= s.x0 && x < s.x1) return s;
  return { id: 'open', name: 'Open Water', hint: 'a little of everything' };
}
// Gear changes the cast: bait speeds bites, lures tempt rarer fish, rods widen the green.
export const SHOP = [
  { id: 'bait', name: 'Honey Bait',   max: 3, price: [25, 55, 110], desc: 'fish find you faster' },
  { id: 'lure', name: 'Dawn Lure',    max: 3, price: [40, 90, 170], desc: 'rarer fish take notice' },
  { id: 'rod',  name: 'Willow Rod',   max: 3, price: [45, 100, 190], desc: 'wider green tension zone' },
  { id: 'net',  name: 'Creel Net',    max: 1, price: [60], desc: '+25% on every sale' },
];
export function pickSpecies(rng, spotId, hour, lureLv) {
  const dawnBoost = (hour < 8.5 || hour > 17) ? 1.8 : 1;
  const weights = SPECIES.map((s, i) => {
    let w = [46, 30, 15, 9, 4.2, 0.9][i];
    if (s.spots.includes(spotId)) w *= 2.6; else w *= 0.35;
    if (i >= 4) w *= dawnBoost * (1 + lureLv * 1.15); // a Dawn Lure really does turn heads
    if (i === 5) w *= 1 + lureLv * 0.6;
    return w;
  });
  let total = weights.reduce((a, b) => a + b, 0), roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) { roll -= weights[i]; if (roll <= 0) return SPECIES[i]; }
  return SPECIES[0];
}
export function rollWeight(rng, sp) {
  const t = Math.pow(rng(), 1.6); // most fish modest, a few are stories
  return +(sp.kg[0] + t * (sp.kg[1] - sp.kg[0])).toFixed(1);
}
export function fishValue(sp, kg) {
  return Math.max(2, Math.round(sp.coins * (0.55 + kg / sp.kg[1])));
}
export const RARITY_COLOR = { Common: '#bfe3ff', Uncommon: '#9fe8a8', Rare: '#ffc4dd', Legendary: '#ffd94d' };
