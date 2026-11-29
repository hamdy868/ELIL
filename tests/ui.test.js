import test from 'node:test';
import assert from 'node:assert/strict';
import { DIVE_PHASE_BLACKOUT, DIVE_PHASE_SUCCESS } from '../src/constants.js';
import { getBlackoutFadeHud, getDamageFlashHud, getDiveResultText, getEarHud, getOxygenBarHud } from '../src/ui.js';

test('AC-8.1: capacity 100 and required 37.5 places ascent marker at 37.5% of the bar', () => {
  const hud = getOxygenBarHud({
    oxygen: 80,
    oxygenMax: 100,
    requiredOxygen: 37.5,
    elapsedTime: 0,
  });
  assert.equal(hud.markerPercent, 37.5);
  assert.equal(hud.markerRatio, 0.375);
  assert.equal(hud.flashingRed, false);
});

test('AC-8.2: oxygen <= required makes ascent marker flash red', () => {
  const hudAtZero = getOxygenBarHud({
    oxygen: 37.5,
    oxygenMax: 100,
    requiredOxygen: 37.5,
    elapsedTime: 0,
  });
  assert.equal(hudAtZero.warning, true);
  assert.equal(hudAtZero.flashingRed, true);

  const states = new Set();
  for (let i = 0; i < 10; i++) {
    const hud = getOxygenBarHud({
      oxygen: 30,
      oxygenMax: 100,
      requiredOxygen: 37.5,
      elapsedTime: i * 0.1,
    });
    states.add(hud.flashOn);
  }
  assert.equal(states.has(true) && states.has(false), true, 'marker flashOn must alternate');

  assert.equal(getDiveResultText(DIVE_PHASE_SUCCESS), 'Dive complete');
  assert.equal(getDiveResultText(DIVE_PHASE_BLACKOUT), 'You blacked out');
});

test('AC-8.3: debt 45 sets ear indicator yellow and pulses screen edges light blue', () => {
  const hud = getEarHud({ earDebt: 45, earInjured: false, injuryDepth: null, elapsedTime: 0.1 });
  assert.equal(hud.indicatorColor, 'yellow');
  assert.equal(hud.injuryIcon, false);
  assert.equal(hud.edgePulse?.color, 'lightblue');
  assert.ok(hud.edgePulse.alpha > 0);
});

test('AC-8.4: debt 75 sets ear indicator red', () => {
  const hud = getEarHud({ earDebt: 75, earInjured: false, injuryDepth: null, elapsedTime: 0.1 });
  assert.equal(hud.indicatorColor, 'red');
  assert.equal(hud.edgePulse?.color, 'red');
});

test('AC-8.5: debt 100 shows injury message, injury icon, and injury line depth', () => {
  const hud = getEarHud({ earDebt: 100, earInjured: true, injuryDepth: 24.5, elapsedTime: 0.2 });
  assert.equal(hud.indicatorColor, 'red');
  assert.equal(hud.injuryIcon, true);
  assert.equal(hud.injuryMessage, 'Ears injured – cannot dive deeper');
  assert.equal(hud.injuryLineDepth, 24.5);
});

test('AC-8.4: PAIN edge pulse is red and changes over time', () => {
  const first = getEarHud({ earDebt: 75, elapsedTime: 0 });
  const later = getEarHud({ earDebt: 75, elapsedTime: 0.125 });
  assert.equal(first.edgePulse.color, 'red');
  assert.equal(first.edgePulse.hex, '#ff3b30');
  assert.notEqual(first.edgePulse.alpha, later.edgePulse.alpha);
});

test('AC-8.10/T13: blackout darkens gradually, then allows the result screen', () => {
  const start = getBlackoutFadeHud(0);
  const middle = getBlackoutFadeHud(start.duration / 2);
  const end = getBlackoutFadeHud(start.duration);
  assert.equal(start.alpha, 0);
  assert.ok(middle.alpha > 0 && middle.alpha < 1);
  assert.equal(end.alpha, 1);
  assert.equal(start.showResult, false);
  assert.equal(end.showResult, true);
});

test('AC-8.3/T13: jellyfish touch and moray bite trigger the same short red flash', () => {
  const jellyfish = getDamageFlashHud({ jellyfishTouched: true });
  const moray = getDamageFlashHud({ morayBitten: true });
  const inactive = getDamageFlashHud({ remaining: 0 });
  assert.equal(jellyfish.color, '#ff3b30');
  assert.equal(moray.alpha, jellyfish.alpha);
  assert.ok(jellyfish.alpha > 0);
  assert.equal(inactive.alpha, 0);
  assert.ok(getDamageFlashHud({ remaining: jellyfish.duration / 2 }).alpha > 0);
});

test('AC-4.5: successful result text shows fish sold, profit, and total money', async () => {
  const { getDiveResultDetails } = await import('../src/ui.js');
  assert.equal(getDiveResultDetails({
    outcome: DIVE_PHASE_SUCCESS,
    fish: ['sardine', 'grouper'],
    profit: 85,
    totalMoney: 135,
  }), 'Sold: sardine, grouper | Profit: 85 | Total: 135');
});
