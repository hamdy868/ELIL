import {
  WATER_BAND_COLORS,
  WATER_BAND_COUNT,
  WATER_BAND_MAX_DEPTH,
  WATER_COLOR,
  WATER_SURFACE_COLOR,
} from './constants.js';

/** Return the flat water-color band for a world depth in meters. */
export function waterColorAt(depth) {
  if (depth >= WATER_BAND_MAX_DEPTH) return WATER_COLOR;
  if (depth <= 0) return WATER_SURFACE_COLOR;
  const bandDepth = WATER_BAND_MAX_DEPTH / WATER_BAND_COUNT;
  const bandIndex = Math.min(WATER_BAND_COUNT - 1, Math.floor(depth / bandDepth));
  return WATER_BAND_COLORS[bandIndex];
}
