/**
 * Deterministic 32-bit seeded PRNG and spatial hash helpers for reproducible
 * sector generation, biome textures, and deterministic screenshot staging.
 */

export function createSeededRng(seedInput) {
  let state = (Number(seedInput) >>> 0) || 0x9e3779b9;

  function nextFloat() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function range(min, max) {
    return min + nextFloat() * (max - min);
  }

  function intRange(min, maxInclusive) {
    return Math.floor(range(min, maxInclusive + 1));
  }

  function chance(probability) {
    return nextFloat() < probability;
  }

  function pick(items) {
    return items[Math.floor(nextFloat() * items.length)];
  }

  function shuffle(items) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(nextFloat() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  return { nextFloat, range, intRange, chance, pick, shuffle };
}

export function hashCoords(x, y, salt = 1337) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(salt | 0, 1442695041)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
