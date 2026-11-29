import {
  CREATURE_ANIMATION_FPS,
  CREATURE_FRAME_COUNT,
  DENTEX_FRAME_HEIGHT_PX,
  DENTEX_FRAME_WIDTH_PX,
  DIVER_ANIMATION_FPS,
  DIVER_FAST_ANIMATION_FPS,
  DIVER_FRAME_COUNT,
  DIVER_FRAME_HEIGHT_PX,
  DIVER_FRAME_WIDTH_PX,
  FISH_ANIMATION_FPS,
  FISH_FRAME_COUNT,
  GROUPER_FRAME_HEIGHT_PX,
  GROUPER_FRAME_WIDTH_PX,
  JELLYFISH_FRAME_HEIGHT_PX,
  JELLYFISH_FRAME_WIDTH_PX,
  MORAY_FRAME_HEIGHT_PX,
  MORAY_FRAME_WIDTH_PX,
  SARDINE_FRAME_HEIGHT_PX,
  SARDINE_FRAME_WIDTH_PX,
  SEABREAM_FRAME_HEIGHT_PX,
  SEABREAM_FRAME_WIDTH_PX,
  SPEED_NORMAL,
} from './constants.js';

const SPRITE_DEFINITIONS = {
  diver: { key: 'diver', frameCount: DIVER_FRAME_COUNT, frameWidth: DIVER_FRAME_WIDTH_PX, frameHeight: DIVER_FRAME_HEIGHT_PX },
  sardine: { key: 'sardine', frameCount: FISH_FRAME_COUNT, frameWidth: SARDINE_FRAME_WIDTH_PX, frameHeight: SARDINE_FRAME_HEIGHT_PX },
  seabream: { key: 'seabream', frameCount: FISH_FRAME_COUNT, frameWidth: SEABREAM_FRAME_WIDTH_PX, frameHeight: SEABREAM_FRAME_HEIGHT_PX },
  grouper: { key: 'grouper', frameCount: FISH_FRAME_COUNT, frameWidth: GROUPER_FRAME_WIDTH_PX, frameHeight: GROUPER_FRAME_HEIGHT_PX },
  dentex: { key: 'dentex', frameCount: FISH_FRAME_COUNT, frameWidth: DENTEX_FRAME_WIDTH_PX, frameHeight: DENTEX_FRAME_HEIGHT_PX },
  jellyfish: { key: 'jellyfish', frameCount: CREATURE_FRAME_COUNT, frameWidth: JELLYFISH_FRAME_WIDTH_PX, frameHeight: JELLYFISH_FRAME_HEIGHT_PX },
  moray: { key: 'moray', frameCount: CREATURE_FRAME_COUNT, frameWidth: MORAY_FRAME_WIDTH_PX, frameHeight: MORAY_FRAME_HEIGHT_PX },
};

/** Select an animation frame without depending on browser rendering. */
export function getAnimationFrameIndex(elapsedTime = 0, framesPerSecond = DIVER_ANIMATION_FPS, frameCount = DIVER_FRAME_COUNT) {
  if (frameCount <= 1 || framesPerSecond <= 0) return 0;
  return Math.floor(Math.max(0, elapsedTime) * framesPerSecond) % frameCount;
}

/** Return source dimensions and key for a supported sprite type. */
export function getSpriteDefinition(type) {
  return SPRITE_DEFINITIONS[type] ?? null;
}

/** Pose for the diver; facing follows the mouse side, and aim rotation follows the mouse angle. */
export function getDiverSpritePose({ diver, mouseX = null, mouseY = null, weaponRaised = false, elapsedTime = 0 } = {}) {
  const hasMouse = typeof mouseX === 'number' && typeof mouseY === 'number';
  const flipX = hasMouse ? mouseX < diver.x : diver.facing === 'left';
  const speed = Math.hypot(diver.vx ?? 0, diver.vy ?? 0);
  const framesPerSecond = speed > SPEED_NORMAL ? DIVER_FAST_ANIMATION_FPS : DIVER_ANIMATION_FPS;
  const aimAngle = weaponRaised && hasMouse
    ? Math.atan2(mouseY - diver.y, mouseX - diver.x)
    : null;
  const rotation = aimAngle === null
    ? (flipX ? -1 : 1) * (diver.tilt ?? 0)
    : aimAngle - (flipX ? Math.PI : 0);

  return {
    frame: getAnimationFrameIndex(elapsedTime, framesPerSecond, DIVER_FRAME_COUNT),
    framesPerSecond,
    flipX,
    aiming: aimAngle !== null,
    aimAngle,
    rotation,
  };
}

/** Pose for fish and other moving creatures; horizontal velocity controls flipping. */
export function getFishSpritePose(entity, elapsedTime = 0) {
  const definition = getSpriteDefinition(entity?.type);
  if (!definition) return null;
  const framesPerSecond = entity.type === 'jellyfish' || entity.type === 'moray'
    ? CREATURE_ANIMATION_FPS
    : FISH_ANIMATION_FPS;
  return {
    ...definition,
    frame: getAnimationFrameIndex(elapsedTime, framesPerSecond, definition.frameCount),
    flipX: (entity.velocityX ?? 0) < 0,
  };
}
