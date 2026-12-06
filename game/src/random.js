// A small seeded random source, so a ?seed=N game always deals the same letters and the
// same screenshot always shows the same board. Mulberry32: short, fast, good enough here.

export function createRandom(seed) {
  let a = seed >>> 0;
  return {
    next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    /** An integer in [0, n). */
    int(n) {
      return Math.floor(this.next() * n);
    },
    /** Pick one entry of `items`. */
    pick(items) {
      return items[this.int(items.length)];
    },
  };
}
