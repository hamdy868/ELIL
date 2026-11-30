import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  BOAT_HEIGHT_PX,
  BOAT_FALLBACK_COLOR,
  BOAT_SOURCE,
  BOAT_WIDTH_PX,
  BOAT_X,
  BUBBLE_COLOR,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  MARINE_SNOW_COLOR,
  MARINE_SNOW_COUNT,
  LIGHT_RAY_COLOR,
  PIXELS_PER_METER,
  SEA_FOAM_COLOR,
  SKY_BAND_COLORS,
  SKY_VIEW_METERS,
  WATER_BAND_COLORS,
  WATER_COLOR,
  WATER_SURFACE_COLOR,
} from '../src/constants.js';
import { waterColorAt } from '../src/water.js';
import { renderDive } from '../src/render.js';
import { createDiveState } from '../src/physics.js';
import { createGameState } from '../src/game.js';

test('AC-5.19: waterColorAt returns six flat bands from surface color to constant deep water', () => {
  assert.equal(waterColorAt(0), WATER_SURFACE_COLOR);
  assert.equal(waterColorAt(7.5), WATER_BAND_COLORS[3]);
  assert.equal(waterColorAt(15), WATER_COLOR);
  assert.equal(waterColorAt(30), WATER_COLOR);
  assert.equal(new Set(WATER_BAND_COLORS).size, 6);
  assert.equal(WATER_BAND_COLORS[0], WATER_SURFACE_COLOR);
  assert.equal(WATER_BAND_COLORS.at(-1), WATER_COLOR);
  for (let band = 0; band < WATER_BAND_COLORS.length; band += 1) {
    assert.equal(waterColorAt(band * 2.5 + 0.1), WATER_BAND_COLORS[band]);
  }
});

test('AC-5.20: camera starts with 3 m of sky and never shows more', () => {
  const initial = createDiveState();
  assert.equal(initial.camera.y, -SKY_VIEW_METERS);
  assert.equal(Math.round((0 - initial.camera.y) * PIXELS_PER_METER), Math.round(SKY_VIEW_METERS * PIXELS_PER_METER));
  const highDiver = createDiveState({ diver: { y: -2.5 }, camera: { y: -SKY_VIEW_METERS } });
  assert.ok(highDiver.camera.y >= -SKY_VIEW_METERS);
});

test('AC-5.20: rendered sky uses three bands above the surface and the surface line shifts in half-second steps', () => {
  const events = [];
  const ctx = recordingContext(events);
  const base = createDiveState({ camera: { y: -SKY_VIEW_METERS } });
  renderDive(ctx, { ...base, elapsedTime: 0 });
  const skyEvents = events.filter((event) => event.type === 'rect' && SKY_BAND_COLORS.includes(event.style));
  assert.deepEqual([...new Set(skyEvents.map((event) => event.style))].sort(), [...SKY_BAND_COLORS].sort());
  const surfaceLine = events.filter((event) => event.type === 'rect' && event.style === SEA_FOAM_COLOR && event.args[3] === 2);
  assert.ok(surfaceLine.length > 1);
  const firstWave = surfaceLine.map(({ args }) => args[1]);
  events.length = 0;
  renderDive(ctx, { ...base, elapsedTime: 0.5 });
  const nextWave = events
    .filter((event) => event.type === 'rect' && event.style === SEA_FOAM_COLOR && event.args[3] === 2)
    .map(({ args }) => args[1]);
  assert.notDeepEqual(firstWave, nextWave);
  assert.ok(events.some((event) => event.style === LIGHT_RAY_COLOR && event.alpha > 0 && event.alpha <= 0.12));
});

test('AC-5.21: boat asset is correctly sized, positioned, bobbing and drawn before diver and creatures', () => {
  const boatPath = new URL(`../${BOAT_SOURCE}`, import.meta.url);
  assert.equal(existsSync(boatPath), true);
  const boatPng = readFileSync(boatPath);
  assert.equal(boatPng.readUInt32BE(16), BOAT_WIDTH_PX);
  assert.equal(boatPng.readUInt32BE(20), BOAT_HEIGHT_PX);
  const events = [];
  const ctx = recordingContext(events);
  const state = createDiveState({
    camera: { x: 0, y: -SKY_VIEW_METERS },
    diver: { x: BOAT_X, y: 0 },
  });
  state.elapsedTime = 0.75;
  state.fish = [{ type: 'sardine', x: BOAT_X + 8, y: 5 }];
  const boat = { complete: true, naturalWidth: BOAT_WIDTH_PX, naturalHeight: BOAT_HEIGHT_PX };
  renderDive(ctx, state, { boat });
  const boatEventIndex = events.findIndex((event) => event.image === boat);
  const boatEvent = events[boatEventIndex];
  const surfaceY = Math.round((0 - state.camera.y) * PIXELS_PER_METER);
  assert.equal(boatEvent.args[0], Math.round((BOAT_X - state.camera.x) * PIXELS_PER_METER) - BOAT_WIDTH_PX / 2);
  assert.ok(boatEvent.args[1] + BOAT_HEIGHT_PX - surfaceY >= 3);
  assert.ok(boatEvent.args[1] + BOAT_HEIGHT_PX - surfaceY <= 5);
  assert.equal(boatEvent.args[2], BOAT_WIDTH_PX);
  assert.equal(boatEvent.args[3], BOAT_HEIGHT_PX);
  const diverIndex = events.findIndex((event) => event.type === 'translate');
  const fishIndex = events.findIndex((event) => event.type === 'fill' && event.style === '#b7e4c7');
  assert.ok(boatEventIndex < diverIndex && diverIndex < fishIndex);

  const fallbackEvents = [];
  renderDive(recordingContext(fallbackEvents), state);
  assert.ok(fallbackEvents.some((event) => event.type === 'rect' && event.style === BOAT_FALLBACK_COLOR));
});

test('AC-5.22: cosmetic particles and bubbles are deterministic and do not change dive state or game RNG results', () => {
  const first = createGameState({ seed: 742 });
  const twin = createGameState({ seed: 742 });
  const before = structuredClone(first);
  const events = [];
  renderDive(recordingContext(events), first);
  assert.deepEqual(first, before);
  assert.deepEqual(first, twin);
  assert.equal(events.filter((event) => event.type === 'rect' && event.style === MARINE_SNOW_COLOR
    && event.args[2] === 1 && event.args[3] === 1).length, MARINE_SNOW_COUNT);
  assert.ok(events.some((event) => event.type === 'bubble-path'));

  events.length = 0;
  renderDive(recordingContext(events), { ...first, elapsedTime: 0.75 });
  assert.equal(events.some((event) => event.type === 'bubble-path'), false, 'bubble emission occurs about once per second');
});

function recordingContext(events) {
  let fillStyle = '';
  let globalAlpha = 1;
  return new Proxy({}, {
    get(_target, key) {
      if (key === 'fillStyle') return fillStyle;
      if (key === 'globalAlpha') return globalAlpha;
      if (key === 'fillRect') return (...args) => events.push({ type: 'rect', style: fillStyle, alpha: globalAlpha, args });
      if (key === 'drawImage') return (image, ...args) => events.push({ type: 'image', image, args });
      if (key === 'fill') return () => events.push({
        type: fillStyle === '#b7e4c7' ? 'fill' : fillStyle === BUBBLE_COLOR ? 'bubble' : fillStyle === LIGHT_RAY_COLOR && globalAlpha > 0 ? 'ray' : 'fill',
        style: fillStyle,
        alpha: globalAlpha,
      });
      if (key === 'arc') return (...args) => events.push({ type: fillStyle === BUBBLE_COLOR ? 'bubble-path' : 'arc', style: fillStyle, args });
      if (key === 'fillText') return () => {};
      if (key === 'beginPath' || key === 'moveTo' || key === 'lineTo' || key === 'closePath' || key === 'rect' || key === 'clip' || key === 'translate' || key === 'rotate' || key === 'scale' || key === 'stroke' || key === 'save' || key === 'restore') {
        return (...args) => events.push({ type: key, args });
      }
      return () => {};
    },
    set(_target, key, value) {
      if (key === 'fillStyle') fillStyle = value;
      if (key === 'globalAlpha') globalAlpha = value;
      return true;
    },
  });
}
