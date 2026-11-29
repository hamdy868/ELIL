import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  WATER_COLOR,
} from '../src/constants.js';
import { renderDive } from '../src/render.js';
import { createDiveState } from '../src/physics.js';

test('AC-5.18: solid water draws first, then world, then darkness with no backdrop image', () => {
  const events = [];
  let fillStyle = '';
  let globalAlpha = 1;
  const ctx = new Proxy({}, {
    get(_target, key) {
      if (key === 'fillStyle') return fillStyle;
      if (key === 'globalAlpha') return globalAlpha;
      if (key === 'fillRect') return (...args) => events.push({ type: 'rect', style: fillStyle, alpha: globalAlpha, args });
      if (key === 'fill') return () => events.push({ type: 'fill', style: fillStyle, alpha: globalAlpha });
      if (key === 'drawImage') return (image, ...args) => events.push({ type: 'image', image, args });
      if (key === 'save' || key === 'restore') return () => {};
      return () => {};
    },
    set(_target, key, value) {
      if (key === 'fillStyle') fillStyle = value;
      if (key === 'globalAlpha') globalAlpha = value;
      return true;
    },
  });
  const dive = createDiveState({ camera: { x: 12, y: 14 } });
  const state = { ...dive, diver: { ...dive.diver, y: 20 } };
  const obsoleteBackdrop = { complete: true, naturalWidth: 512, naturalHeight: 216 };
  renderDive(ctx, state, { waterBackground: obsoleteBackdrop });
  const waterIndex = events.findIndex((event) => event.type === 'rect' && event.style === WATER_COLOR);
  assert.equal(waterIndex, 0, 'solid water must be the first draw');
  assert.equal(events[waterIndex].args[0], 0);
  assert.equal(events[waterIndex].args[1], 0);
  assert.equal(events[waterIndex].args[2], CANVAS_WIDTH);
  assert.equal(events[waterIndex].args[3], CANVAS_HEIGHT);
  assert.equal(events.some((event) => event.type === 'image' && event.image === obsoleteBackdrop), false);
  const worldIndex = events.findIndex((event) => event.style === '#3b2f22');
  const darknessIndex = events.findIndex((event) => event.style === '#000000' && event.alpha > 0);
  assert.ok(worldIndex > waterIndex, 'world must draw after water');
  assert.ok(darknessIndex > worldIndex, 'darkness overlay must draw after the world');
  const placeholderColors = ['#536c77', '#8aa7aa', '#65705a', '#487b62', '#4f8060'];
  assert.equal(events.some((event) => placeholderColors.includes(event.style)), false);
  assert.equal(CANVAS_WIDTH, 384);
  assert.equal(CANVAS_HEIGHT, 216);
});
