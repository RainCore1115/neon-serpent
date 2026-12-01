// Small deterministic PRNG (mulberry32). Used for seeded screenshot scenes.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRng(seed) {
  if (seed === undefined || seed === null || Number.isNaN(seed)) {
    return Math.random;
  }
  return mulberry32(seed);
}

export function randInt(rng, max) {
  return Math.floor(rng() * max);
}

export function randRange(rng, min, max) {
  return min + rng() * (max - min);
}
