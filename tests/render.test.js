import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CANVAS_WIDTH, CANVAS_HEIGHT, HIT_FLASH_DURATION, OXYGEN_MAX_BASE, PIXELS_PER_METER, SPRITE_TILE_SIZE_PX } from '../src/constants.js';
import { computeCanvasLayout, renderDive } from '../src/render.js';
import { createDiveState } from '../src/physics.js';

test('AC-8.11: resize keeps crisp integer scale with letterboxing', () => {
  assert.equal(CANVAS_WIDTH, 384);
  assert.equal(CANVAS_HEIGHT, 216);

  const cases = [
    { vw: 1920, vh: 1080, expectedScale: 5 },
    { vw: 1600, vh: 900, expectedScale: 4 },
    { vw: 1280, vh: 800, expectedScale: 3 },
    { vw: 800, vh: 600, expectedScale: 2 },
    { vw: 500, vh: 300, expectedScale: 1 },
    { vw: 300, vh: 200, expectedScale: 1 },
  ];

  for (const { vw, vh, expectedScale } of cases) {
    const layout = computeCanvasLayout(vw, vh);
    assert.equal(Number.isInteger(layout.scale), true);
    assert.equal(layout.scale, expectedScale);
    assert.equal(layout.width, CANVAS_WIDTH * expectedScale);
    assert.equal(layout.height, CANVAS_HEIGHT * expectedScale);
    assert.equal(layout.offsetX, Math.floor((vw - layout.width) / 2));
    assert.equal(layout.offsetY, Math.floor((vh - layout.height) / 2));
  }

  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /image-rendering:\s*pixelated/i);
  assert.match(html, /<canvas\b/i);
});

test('renderDive draws rocks before seabed so embedded bases are hidden', () => {
  const fills = [];
  let currentFill = '';
  const ctx = {
    imageSmoothingEnabled: true,
    set fillStyle(val) {
      currentFill = val;
    },
    get fillStyle() {
      return currentFill;
    },
    fillRect() {
      fills.push(currentFill);
    },
    beginPath() {},
    rect() {},
    moveTo() {},
    lineTo() {},
    closePath() {},
    arc() {},
    fill() {
      fills.push(currentFill);
    },
    save() {},
    translate() {},
    rotate() {},
    restore() {},
  };

  const state = createDiveState({
    camera: { x: 0, y: 5 },
  });
  renderDive(ctx, state);

  const rockIndex = fills.indexOf('#5c5852');
  const seabedIndex = fills.indexOf('#3b2f22');
  assert.ok(rockIndex !== -1, 'expected rocks to be drawn');
  assert.ok(seabedIndex !== -1, 'expected seabed to be drawn');
  assert.ok(rockIndex < seabedIndex, 'expected rocks to be drawn before seabed');
});

test('AC-8.3/T13: PAIN applies a small time-varying image sway', () => {
  const state = createDiveState({ camera: { x: 0, y: 5 } });
  const first = renderCapture({ ...state, earDebt: 75, elapsedTime: 0.25 });
  const later = renderCapture({ ...state, earDebt: 75, elapsedTime: 0.75 });
  assert.notEqual(first.translations[0][0], 0);
  assert.ok(Math.abs(first.translations[0][0]) <= 2);
  assert.notEqual(first.translations[0][0], later.translations[0][0]);
  assert.ok(first.fills.some((fill) => fill.style === '#ff3b30' && fill.args[2] === CANVAS_WIDTH));
});

test('AC-8.5/T13: injury depth draws a red line at the matching screen row', () => {
  const state = createDiveState({ camera: { x: 0, y: 4 } });
  const injuryDepth = 10;
  const capture = renderCapture({ ...state, earDebt: 100, earInjured: true, injuryDepth });
  const lineY = Math.round((injuryDepth - state.camera.y) * PIXELS_PER_METER);
  assert.ok(capture.fills.some((fill) => fill.style === '#ff3b30' && fill.args[0] === 0 && fill.args[1] === lineY && fill.args[2] === CANVAS_WIDTH && fill.args[3] === 1));
});

test('AC-8.7/T13: low oxygen edges darken more as oxygen falls below 20%', () => {
  const state = createDiveState({ camera: { x: 0, y: 5 } });
  const atNineteen = renderCapture({ ...state, oxygen: OXYGEN_MAX_BASE * 0.19, oxygenMax: OXYGEN_MAX_BASE });
  const atFive = renderCapture({ ...state, oxygen: OXYGEN_MAX_BASE * 0.05, oxygenMax: OXYGEN_MAX_BASE });
  const alphaAtNineteen = atNineteen.fills.find((fill) => fill.style === '#000000' && fill.args[0] === 0 && fill.args[1] === 0 && fill.args[2] === CANVAS_WIDTH)?.alpha;
  const alphaAtFive = atFive.fills.find((fill) => fill.style === '#000000' && fill.args[0] === 0 && fill.args[1] === 0 && fill.args[2] === CANVAS_WIDTH)?.alpha;
  assert.ok(alphaAtNineteen > 0);
  assert.ok(alphaAtFive > alphaAtNineteen);
});

test('AC-8.3/T13: active hit flash renders a brief red screen overlay', () => {
  const state = createDiveState({ camera: { x: 0, y: 5 } });
  const capture = renderCapture({ ...state, hitFlashRemaining: HIT_FLASH_DURATION });
  assert.ok(capture.fills.some((fill) => fill.style === '#ff3b30' && fill.args[0] === 0 && fill.args[1] === 0 && fill.args[2] === CANVAS_WIDTH && fill.args[3] === CANVAS_HEIGHT));
});

test('AC-8.10/T13: blackout overlay darkens the full dive image before the result transition', () => {
  const state = createDiveState({ camera: { x: 0, y: 5 } });
  const capture = renderCapture({ ...state, blackoutAlpha: 0.5 });
  assert.ok(capture.fills.some((fill) => fill.style === '#000000' && fill.alpha === 0.5 && fill.args[0] === 0 && fill.args[1] === 0 && fill.args[2] === CANVAS_WIDTH && fill.args[3] === CANVAS_HEIGHT));
});

test('AC-8.1/T14: loaded diver uses the selected sprite frame and headless rendering keeps placeholders', () => {
  const state = { ...createDiveState({ camera: { x: 0, y: 5 } }), elapsedTime: 0.25 };
  const image = { complete: true, naturalWidth: 88, naturalHeight: 20 };
  const calls = [];
  const loadedCtx = renderContext({ drawImage: (...args) => calls.push(args) });
  renderDive(loadedCtx, state, { diver: image });
  const frameDraw = calls.find(([source]) => source === image);
  assert.ok(frameDraw, 'loaded diver sprite should draw');
  assert.deepEqual(frameDraw.slice(1), [44, 0, 44, 20, -22, -10, 44, 20]);

  const headless = renderCapture(state);
  assert.ok(headless.fills.some((fill) => fill.style === '#f2c14e'), 'headless rendering should retain the diver placeholder');
});

test('AC-8.1/T14: tiled textures use world-aligned clips and shallow seagrass draws before the seabed', () => {
  const state = createDiveState({ camera: { x: 1, y: 5 } });
  const rockTile = { complete: true, naturalWidth: 64 };
  const sandTile = { complete: true, naturalWidth: 64 };
  const seagrass = { complete: true, naturalWidth: 258 };
  const draws = [];
  let fillStyle = '';
  const ctx = new Proxy({}, {
    get(_target, key) {
      if (key === 'fillStyle') return fillStyle;
      if (key === 'drawImage') return (image, ...args) => draws.push({ image, args });
      if (key === 'save' || key === 'restore' || key === 'clip') return () => {};
      return () => {};
    },
    set(_target, key, value) {
      if (key === 'fillStyle') fillStyle = value;
      return true;
    },
  });
  renderDive(ctx, state, { rockTile, sandTile, seagrass });
  const rockIndex = draws.findIndex((draw) => draw.image === rockTile);
  const grassIndex = draws.findIndex((draw) => draw.image === seagrass);
  const sandIndex = draws.findIndex((draw) => draw.image === sandTile);
  assert.ok(rockIndex >= 0 && grassIndex > rockIndex && sandIndex > grassIndex);
  const worldTileOriginX = draws[rockIndex].args[0] + state.camera.x * PIXELS_PER_METER;
  const worldTileOriginY = draws[rockIndex].args[1] + state.camera.y * PIXELS_PER_METER;
  assert.ok(Math.abs(worldTileOriginX / SPRITE_TILE_SIZE_PX - Math.round(worldTileOriginX / SPRITE_TILE_SIZE_PX)) < 1e-9);
  assert.ok(Math.abs(worldTileOriginY / SPRITE_TILE_SIZE_PX - Math.round(worldTileOriginY / SPRITE_TILE_SIZE_PX)) < 1e-9);
});

test('AC-8.17: catch value is rendered above its saved position while feedback is active', () => {
  const state = createDiveState({ camera: { x: 1, y: 5 } });
  const texts = [];
  const ctx = renderContext({ fillText: (...args) => texts.push(args) });
  renderDive(ctx, {
    ...state,
    catchFeedback: { text: '+20', remaining: 0.5, x: state.diver.x, y: state.diver.y - 1 },
  });
  const feedback = texts.find(([text]) => text === '+20');
  assert.ok(feedback);
  assert.equal(feedback[1], Math.round((state.diver.x - state.camera.x) * PIXELS_PER_METER));
  assert.equal(feedback[2], Math.round((state.diver.y - 1 - state.camera.y) * PIXELS_PER_METER));
});

test('AC-8.21: gameplay HUD labels O2, EARS, depth in meters and CATCH count', () => {
  const state = createDiveState({ camera: { x: 0, y: 5 } });
  state.fishCarried = 3;
  state.oxygen = 100;
  const labels = [];
  renderDive(renderContext({ fillText: (text) => labels.push(text) }), state);
  assert.ok(labels.includes('O2'));
  assert.ok(labels.includes('EARS'));
  assert.ok(labels.some((text) => /^\d+\.\d m$/.test(text)));
  assert.ok(labels.includes('CATCH 3'));
});

function renderCapture(state) {
  const capture = { fills: [], translations: [] };
  let fillStyle = '';
  let globalAlpha = 1;
  const ctx = new Proxy({}, {
    get(_target, key) {
      if (key === 'fillStyle') return fillStyle;
      if (key === 'globalAlpha') return globalAlpha;
      if (key === 'fillRect') return (...args) => capture.fills.push({ style: fillStyle, alpha: globalAlpha, args });
      if (key === 'fill') return () => capture.fills.push({ style: fillStyle, alpha: globalAlpha, args: [] });
      if (key === 'translate') return (...args) => capture.translations.push(args);
      if (key === 'save') return () => {};
      if (key === 'restore') return () => {};
      if (key === 'imageSmoothingEnabled') return false;
      return () => {};
    },
    set(_target, key, value) {
      if (key === 'fillStyle') fillStyle = value;
      if (key === 'globalAlpha') globalAlpha = value;
      return true;
    },
  });
  renderDive(ctx, state);
  return capture;
}

function renderContext(overrides = {}) {
  let fillStyle = '';
  let globalAlpha = 1;
  return new Proxy({}, {
    get(_target, key) {
      if (key === 'fillStyle') return fillStyle;
      if (key === 'globalAlpha') return globalAlpha;
      if (key in overrides) return overrides[key];
      if (key === 'save' || key === 'restore') return () => {};
      return () => {};
    },
    set(_target, key, value) {
      if (key === 'fillStyle') fillStyle = value;
      if (key === 'globalAlpha') globalAlpha = value;
      return true;
    },
  });
}
