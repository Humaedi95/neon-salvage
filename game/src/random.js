// NEON SALVAGE — seeded random numbers.
// One clear job: deterministic randomness, so a screenshot scene can be replayed
// exactly from a seed in the URL (?shot=play&seed=1) while live play stays random.

/** mulberry32: a tiny, fast seeded PRNG with a good spread for games. */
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

/** A small helper bundle around one PRNG stream. */
export function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    /** Float in [0, 1). */
    float: () => next(),
    /** Float in [min, max). */
    range: (min, max) => min + next() * (max - min),
    /** Integer in [min, max] inclusive. */
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    /** One element of an array, uniformly. */
    pick: (items) => items[Math.floor(next() * items.length)],
    /** A random angle in radians. */
    angle: () => next() * Math.PI * 2,
  };
}
