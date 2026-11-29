import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
  DIVER_ANIMATION_FPS,
  DIVER_FAST_ANIMATION_FPS,
  FISH_ANIMATION_FPS,
  SPRITE_ASSET_SOURCES,
} from '../src/constants.js';
import {
  getAnimationFrameIndex,
  getDiverSpritePose,
  getFishSpritePose,
} from '../src/sprites.js';

test('AC-8.1/T14: configured sprite and tile paths match the lowercase manifest assets', () => {
  assert.equal(SPRITE_ASSET_SOURCES.waterBackground, 'assets/water_bg.png');
  for (const source of Object.values(SPRITE_ASSET_SOURCES)) {
    assert.match(source, /^assets\/[a-z0-9_]+\.png$/);
    assert.equal(existsSync(new URL(`../${source}`, import.meta.url)), true, `${source} should exist`);
  }
});

test('AC-8.1/T14: sprite frames alternate at the configured animation timing', () => {
  assert.equal(DIVER_ANIMATION_FPS, 4);
  assert.equal(DIVER_FAST_ANIMATION_FPS, 8);
  assert.equal(getAnimationFrameIndex(0, DIVER_ANIMATION_FPS), 0);
  assert.equal(getAnimationFrameIndex(0.25, DIVER_ANIMATION_FPS), 1);
  assert.equal(getAnimationFrameIndex(0.5, DIVER_ANIMATION_FPS), 0);
  assert.equal(getAnimationFrameIndex(0.125, DIVER_FAST_ANIMATION_FPS), 1);
  assert.equal(getAnimationFrameIndex(0.25, FISH_ANIMATION_FPS), 1);
});

test('AC-8.1/T14: fast diver animation uses the faster frame rate while swimming fast', () => {
  const normal = getDiverSpritePose({ diver: { x: 0, y: 0, vx: 1, vy: 0, facing: 'right' }, elapsedTime: 0.125 });
  const fast = getDiverSpritePose({ diver: { x: 0, y: 0, vx: 3, vy: 0, facing: 'right' }, elapsedTime: 0.125 });
  assert.equal(normal.framesPerSecond, DIVER_ANIMATION_FPS);
  assert.equal(normal.frame, 0);
  assert.equal(fast.framesPerSecond, DIVER_FAST_ANIMATION_FPS);
  assert.equal(fast.frame, 1);
});

test('AC-6.7/T14: diver sprite faces the mouse side regardless of movement direction', () => {
  const diver = { x: 5, y: 3, vx: 3, vy: 0, facing: 'right', tilt: 0 };
  const lookingLeft = getDiverSpritePose({ diver, mouseX: 2, mouseY: 3, elapsedTime: 0 });
  assert.equal(lookingLeft.flipX, true);
  const movingLeftButLookingRight = getDiverSpritePose({
    diver: { ...diver, vx: -3, facing: 'left' },
    mouseX: 8,
    mouseY: 3,
    elapsedTime: 0,
  });
  assert.equal(movingLeftButLookingRight.flipX, false);
});

test('AC-6.7/T14: raised diver aims the rotated sprite toward the mouse', () => {
  const pose = getDiverSpritePose({
    diver: { x: 4, y: 7, vx: 0, vy: 0, facing: 'right', tilt: 0 },
    mouseX: 4,
    mouseY: 2,
    weaponRaised: true,
    elapsedTime: 0,
  });
  assert.equal(pose.aiming, true);
  assert.equal(pose.aimAngle, -Math.PI / 2);
  assert.equal(pose.flipX, false);
  assert.equal(pose.rotation, pose.aimAngle);
});

test('AC-4.6/T14: fish frame selection animates and flips according to horizontal velocity', () => {
  const left = getFishSpritePose({ type: 'sardine', velocityX: -1 }, 0.25);
  const right = getFishSpritePose({ type: 'grouper', velocityX: 1 }, 0.25);
  assert.equal(left.frame, 1);
  assert.equal(left.flipX, true);
  assert.equal(right.frame, 1);
  assert.equal(right.flipX, false);
});
