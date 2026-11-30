import { CANVAS_HEIGHT, CANVAS_WIDTH, COSMETIC_RNG_SEED, MARINE_SNOW_COUNT } from './constants.js';

/** Independent deterministic RNG reserved for cosmetic effects. */
export function createCosmeticRng(seed = COSMETIC_RNG_SEED) {
  let state = seed >>> 0;
  return {
    next() {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      return (state >>> 0) / 4294967296;
    },
  };
}

/** Recreate the same screen-space marine-snow field without touching dive state. */
export function createMarineSnowParticles(seed = COSMETIC_RNG_SEED) {
  const rng = createCosmeticRng(seed);
  return Array.from({ length: MARINE_SNOW_COUNT }, () => ({
    x: rng.next() * CANVAS_WIDTH,
    y: rng.next() * CANVAS_HEIGHT,
  }));
}
