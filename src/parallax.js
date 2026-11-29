import {
  PARALLAX_FAR_SPEED,
  PARALLAX_MID_SPEED,
  PARALLAX_NEAR_SPEED,
} from './constants.js';

/** Return camera-relative offsets in world meters for each parallax plane. */
export function getParallaxLayerOffsets(camera = { x: 0, y: 0 }) {
  const cameraX = camera.x ?? 0;
  const cameraY = camera.y ?? 0;
  return {
    far: { x: -cameraX * PARALLAX_FAR_SPEED, y: -cameraY * PARALLAX_FAR_SPEED },
    mid: { x: -cameraX * PARALLAX_MID_SPEED, y: -cameraY * PARALLAX_MID_SPEED },
    near: { x: -cameraX * PARALLAX_NEAR_SPEED, y: -cameraY * PARALLAX_NEAR_SPEED },
  };
}
