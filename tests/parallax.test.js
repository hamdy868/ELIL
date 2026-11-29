import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  SPRITE_ASSET_SOURCES,
  WATER_BACKGROUND_SCROLL_SPEED,
  PIXELS_PER_METER,
} from '../src/constants.js';
import { renderDive } from '../src/render.js';
import { createDiveState } from '../src/physics.js';

test('AC-5.18: water backdrop draws first, scrolls at 0.1 horizontally, and is darkened on top', () => {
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
  const backdrop = { complete: true, naturalWidth: 512, naturalHeight: 216 };
  assert.equal(SPRITE_ASSET_SOURCES.waterBackground, 'assets/water_bg.png');
  assert.equal(WATER_BACKGROUND_SCROLL_SPEED, 0.1);
  renderDive(ctx, state, { waterBackground: backdrop });
  const imageEvents = events.filter((event) => event.type === 'image');
  assert.equal(imageEvents[0].image, backdrop, 'backdrop must be the first draw');
  assert.ok(Math.abs(imageEvents[0].args[0] + state.camera.x * WATER_BACKGROUND_SCROLL_SPEED * PIXELS_PER_METER) < 1e-9);
  assert.equal(imageEvents[0].args[1], 0, 'backdrop stays fixed vertically');
  assert.equal(imageEvents[0].args[2], 512);
  assert.equal(imageEvents[0].args[3], CANVAS_HEIGHT);
  const backdropIndex = events.indexOf(imageEvents[0]);
  const darknessIndex = events.findIndex((event) => event.style === '#000000' && event.alpha > 0);
  assert.ok(darknessIndex > backdropIndex, 'darkness overlay must be drawn after backdrop');
  const placeholderColors = ['#536c77', '#8aa7aa', '#65705a', '#487b62', '#4f8060'];
  assert.equal(events.some((event) => placeholderColors.includes(event.style)), false);
  assert.equal(CANVAS_WIDTH, 384);
  assert.equal(CANVAS_HEIGHT, 216);
});
