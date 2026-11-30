import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  WATER_BAND_COLORS,
} from '../src/constants.js';
import { renderDive } from '../src/render.js';
import { createDiveState } from '../src/physics.js';

test('AC-5.18: depth-band water draws first, then world, then darkness with no backdrop or placeholder scenery', () => {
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
  const dive = createDiveState({ camera: { x: 12, y: 0 } });
  const state = { ...dive, diver: { ...dive.diver, y: 5 } };
  renderDive(ctx, state);
  const firstWorldOrOverlay = events.findIndex((event) => event.style === '#3b2f22' || event.style === '#000000');
  const firstWater = events.findIndex((event) => WATER_BAND_COLORS.includes(event.style));
  assert.equal(firstWater, 0, 'water bands must draw first');
  assert.ok(firstWorldOrOverlay > firstWater, 'world and overlay draw after the water');
  const worldIndex = events.findIndex((event) => event.style === '#3b2f22');
  const darknessIndex = events.findIndex((event) => event.style === '#000000' && event.alpha > 0);
  assert.ok(worldIndex > firstWater, 'world must draw after water');
  assert.ok(darknessIndex > worldIndex, 'darkness overlay must draw after the world');
  assert.equal(events.some((event) => event.type === 'image' && /water_bg/i.test(String(event.image?.src))), false);
  const placeholderColors = ['#536c77', '#8aa7aa', '#65705a', '#487b62', '#4f8060'];
  assert.equal(events.some((event) => placeholderColors.includes(event.style)), false);
  assert.equal(CANVAS_WIDTH, 384);
  assert.equal(CANVAS_HEIGHT, 216);
});
