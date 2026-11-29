import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  PARALLAX_FAR_SPEED,
  PARALLAX_MID_SPEED,
  PARALLAX_NEAR_SPEED,
} from '../src/constants.js';
import { getParallaxLayerOffsets } from '../src/parallax.js';
import { renderDive } from '../src/render.js';
import { createDiveState } from '../src/physics.js';

test('AC-5.4/T10b: far, mid, and near parallax layers scroll at the specified relative speeds', () => {
  assert.equal(PARALLAX_FAR_SPEED, 0.2);
  assert.equal(PARALLAX_MID_SPEED, 0.5);
  assert.equal(PARALLAX_NEAR_SPEED, 1.2);
  const offsets = getParallaxLayerOffsets({ x: 10, y: 20 });
  assert.equal(offsets.far.x, -10 * PARALLAX_FAR_SPEED);
  assert.equal(offsets.mid.x, -10 * PARALLAX_MID_SPEED);
  assert.equal(offsets.near.x, -10 * PARALLAX_NEAR_SPEED);
  assert.equal(offsets.far.y, -20 * PARALLAX_FAR_SPEED);
  assert.ok(Math.abs(offsets.far.x / offsets.mid.x - 0.4) < 1e-12);
  assert.ok(offsets.near.x < offsets.mid.x && offsets.mid.x < offsets.far.x);
});

test('AC-5.4/T10b: placeholder ruins, mid scenery, and near seagrass render in depth order', () => {
  const events = [];
  let fillStyle = '';
  const ctx = new Proxy({}, {
    get(_target, key) {
      if (key === 'fillStyle') return fillStyle;
      if (key === 'fillRect') return (...args) => events.push({ type: 'rect', style: fillStyle, args });
      if (key === 'fill') return () => events.push({ type: 'fill', style: fillStyle });
      if (key === 'save' || key === 'restore') return () => {};
      return () => {};
    },
    set(_target, key, value) {
      if (key === 'fillStyle') fillStyle = value;
      return true;
    },
  });
  const state = createDiveState({ camera: { x: 12, y: 14 } });
  renderDive(ctx, state);

  const farIndex = events.findIndex((event) => event.type === 'rect' && event.style === '#536c77');
  const midIndex = events.findIndex((event) => event.type === 'rect' && event.style === '#65705a');
  const diverIndex = events.findIndex((event) => event.type === 'fill' && event.style === '#f2c14e');
  const nearIndex = events.findIndex((event) => event.type === 'rect' && event.style === '#4f8060');
  assert.ok(farIndex >= 0, 'expected placeholder ruins or haze in the far layer');
  assert.ok(midIndex > farIndex, 'mid rocks and seagrass should draw after far scenery');
  assert.ok(diverIndex > midIndex, 'the diver should draw in front of the mid layer');
  assert.ok(nearIndex > diverIndex, 'large near seagrass should pass in front of the diver');
  assert.equal(CANVAS_WIDTH, 384);
  assert.equal(CANVAS_HEIGHT, 216);
});
