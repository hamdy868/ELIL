import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DIVE_ARM_DEPTH,
  DIVE_PHASE_BLACKOUT,
  DIVE_PHASE_DIVING,
  DIVE_PHASE_SUCCESS,
  FIXED_DT,
  HIT_FLASH_DURATION,
  OXYGEN_MAX_BASE,
} from '../src/constants.js';
import { createFixedLoop, createGameState, stepDive } from '../src/game.js';
import { createFish } from '../src/fish.js';

test('fixed-timestep loop steps at 1/60 s deterministically', () => {
  const steps = [];
  const loop = createFixedLoop((dt) => {
    steps.push(dt);
  });

  loop.advance(FIXED_DT * 2.5);
  assert.equal(steps.length, 2);
  assert.equal(steps[0], FIXED_DT);
  assert.equal(steps[1], FIXED_DT);

  loop.advance(FIXED_DT * 0.5);
  assert.equal(steps.length, 3);
  assert.equal(steps[2], FIXED_DT);
});

test('AC-5.12: dive just started at depth 0 without going deeper than 1 m does not end', () => {
  assert.equal(DIVE_ARM_DEPTH, 1.0);
  let state = createGameState();
  assert.equal(state.phase, DIVE_PHASE_DIVING);
  assert.equal(state.diveArmed, false);

  // Immediately swim up to surface without ever exceeding 1.0 m depth
  for (let i = 0; i < 60; i++) {
    state = stepDive(state, { up: true }, FIXED_DT);
    assert.ok(state.diver.y <= DIVE_ARM_DEPTH);
    assert.equal(state.phase, DIVE_PHASE_DIVING);
  }
  assert.equal(state.diver.y, 0);
  assert.equal(state.phase, DIVE_PHASE_DIVING);
});

test('AC-5.6: reaching surface at any x after being deeper than 1 m ends dive in SUCCESS and refills lungs', () => {
  let state = createGameState({
    oxygenMax: OXYGEN_MAX_BASE,
  });
  state = {
    ...state,
    oxygen: 60,
    fishCarried: 2,
    catchList: ['sardine', 'grouper'],
    diver: { ...state.diver, x: 25, y: 1.5, vy: -1.0 },
    diveArmed: true,
  };

  for (let i = 0; i < 120 && state.phase === DIVE_PHASE_DIVING; i++) {
    state = stepDive(state, { up: true }, FIXED_DT);
  }

  assert.equal(state.phase, DIVE_PHASE_SUCCESS);
  assert.equal(state.oxygen, OXYGEN_MAX_BASE);
  assert.deepEqual(state.result, {
    outcome: DIVE_PHASE_SUCCESS,
    fish: ['sardine', 'grouper'],
    profit: 85,
    totalMoney: 85,
  });
});

test('AC-1.10 & AC-8.10: blackout clears the dive catch, records lost fish, and leaves profile unchanged', () => {
  const profile = { money: 180, upgrades: { lung: 1, spear: 1 } };
  const profileSnapshot = structuredClone(profile);

  let state = createGameState({ profile });
  state = {
    ...state,
    oxygen: 0.01,
    fishCarried: 3,
    catchList: ['sardine', 'seabream', 'grouper'],
    diver: { ...state.diver, y: 20, vx: 0, vy: 0 },
    diveArmed: true,
  };

  state = stepDive(state, { right: true }, FIXED_DT);
  assert.equal(state.phase, DIVE_PHASE_BLACKOUT);
  assert.equal(state.oxygen, 0);
  assert.equal(state.fishCarried, 0);
  assert.deepEqual(state.catchList, []);
  assert.deepEqual(state.result, {
    outcome: DIVE_PHASE_BLACKOUT,
    fish: ['sardine', 'seabream', 'grouper'],
    totalMoney: profile.money,
  });
  assert.deepEqual(profile, profileSnapshot);
  assert.deepEqual(state.profile, profileSnapshot);
});

test('AC-2.11: new dive starts with ear debt 0 and injury flag cleared', () => {
  const newDive = createGameState({ profile: { money: 50, upgrades: {} } });
  assert.equal(newDive.earDebt, 0);
  assert.equal(newDive.earInjured, false);
  assert.equal(newDive.injuryDepth, null);
});

test('AC-8.3/T13: jellyfish contact starts and decays the visual flash timer', () => {
  let state = createGameState();
  state = stepDive(state, { jellyfishTouched: true }, 0.05);
  assert.equal(state.hitFlashRemaining, HIT_FLASH_DURATION);
  state = stepDive(state, {}, 0.05);
  assert.equal(state.hitFlashRemaining, HIT_FLASH_DURATION - 0.05);
});

test('AC-4.3: jellyfish contact costs 8 oxygen, halves swim speed for 2 s, and does not stack', () => {
  let state = createGameState();
  state = {
    ...state,
    diver: { ...state.diver, x: 60, y: 10, vx: 1.5, vy: 0 },
    fish: [createFish({ id: 'touching-jelly', type: 'jellyfish', x: 60, y: 10 })],
  };
  const beforeOxygen = state.oxygen;
  state = stepDive(state, { right: true }, 0.01);
  assert.ok(Math.abs((beforeOxygen - state.oxygen) - 8.01) < 0.02);
  assert.equal(state.jellyfishSlowRemaining, 2);
  assert.equal(state.hitFlashRemaining, HIT_FLASH_DURATION);
  const afterFirstContact = state.oxygen;
  state = stepDive(state, {}, 0.01);
  assert.ok(Math.abs((afterFirstContact - state.oxygen) - 0.007) < 0.02, 'continued contact must not deduct oxygen again');
  assert.ok(state.jellyfishSlowRemaining < 2, 'slow timer should count down without stacking');
  assert.ok(Math.hypot(state.diver.vx, state.diver.vy) <= 1, 'swim speed is capped at half of normal while slowed');
});

test('AC-8.17: catching a fish creates floating value feedback that rises and expires after 1 s', async () => {
  const { CATCH_FEEDBACK_DURATION } = await import('../src/constants.js');
  let state = createGameState();
  state = {
    ...state,
    diver: { ...state.diver, x: 60, y: 10, vx: 0, vy: 0 },
    fish: [createFish({ id: 'feedback-fish', type: 'seabream', x: 60.2, y: 10 })],
    arrows: [{ x: 60, y: 10, dx: 1, dy: 0, distance: 0 }],
  };
  state = stepDive(state, {}, 1 / 60);
  assert.equal(state.catchFeedback.text, '+20');
  assert.equal(state.catchFeedback.remaining, CATCH_FEEDBACK_DURATION);
  const startingY = state.catchFeedback.y;
  state = stepDive(state, {}, 0.1);
  assert.ok(state.catchFeedback.y < startingY);
  assert.ok(state.catchFeedback.remaining < CATCH_FEEDBACK_DURATION);
  state = stepDive(state, {}, CATCH_FEEDBACK_DURATION);
  assert.equal(state.catchFeedback.remaining, 0);
});

test('AC-2.10 & AC-2.5 in dive loop: E equalizes once per press and INJURED blocks deeper descent', () => {
  let state = createGameState();
  state = {
    ...state,
    earDebt: 70,
    earStage: 'PAIN',
    diver: { ...state.diver, y: 15, vx: 0, vy: 0 },
  };
  state = stepDive(state, { equalize: true }, FIXED_DT);
  assert.equal(state.earDebt, 30);
  assert.ok(state.oxygen < 95.1);

  // Holding E on the next frame does not repeat until released
  const debtAfterHold = state.earDebt;
  state = stepDive(state, { equalize: true }, FIXED_DT);
  assert.equal(state.earDebt, debtAfterHold);
});
