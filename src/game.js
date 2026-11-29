import {
  DIVE_ARM_DEPTH,
  DIVE_PHASE_BLACKOUT,
  DIVE_PHASE_DIVING,
  DIVE_PHASE_SUCCESS,
  EAR_STAGE_NORMAL,
  FISH_DEFAULT_SEED,
  FIXED_DT,
  HIT_FLASH_DURATION,
  JELLYFISH_SLOW_MULT,
  JELLYFISH_SLOW_DURATION,
  CATCH_FEEDBACK_DURATION,
  CATCH_FEEDBACK_RISE_SPEED,
  CATCH_FEEDBACK_START_HEIGHT,
  OXYGEN_MAX_BASE,
  SPEAR_RANGE,
  WEIGHT_PER_FISH,
} from './constants.js';
import { equalize, stepEar } from './ear.js';
import { applyJellyfishContact, stepOxygen } from './oxygen.js';
import { createDiveState, step as stepPhysics } from './physics.js';
import { createHuntingState, stepHunting } from './hunting.js';
import { createRng } from './rng.js';
import { createGrouper, spawnDeepFish, spawnJellyfish, spawnShallowFish, stepFishPopulation } from './fish.js';
import { assignCreviceSlots } from './world.js';
import { createProfile, sellCatch, upgradeValue } from './economy.js';
import { lightRadius } from './lighting.js';

const STEP_EPSILON = 1e-12;

/**
 * Create a fixed-timestep accumulator loop.
 * @param {(dt: number) => void} onStep
 * @param {number} [dt=FIXED_DT]
 */
export function createFixedLoop(onStep, dt = FIXED_DT) {
  let accumulator = 0;

  return {
    advance(elapsedSeconds) {
      if (elapsedSeconds > 0) {
        accumulator += elapsedSeconds;
      }
      while (accumulator + STEP_EPSILON >= dt) {
        onStep(dt);
        accumulator = Math.max(0, accumulator - dt);
      }
    },
  };
}

/**
 * Create initial state for a dive including oxygen and dive state machine fields.
 * @param {object} [options]
 */
export function createGameState({ profile, oxygenMax, terrain, seed = FISH_DEFAULT_SEED } = {}) {
  const activeProfile = profile ?? createProfile();
  const maxOx = oxygenMax ?? upgradeValue(activeProfile, 'lung') ?? OXYGEN_MAX_BASE;
  const spearRange = upgradeValue(activeProfile, 'range') ?? SPEAR_RANGE;
  const flashlightLevel = activeProfile.upgrades?.light ?? 0;
  const activeWeightPerFish = upgradeValue(activeProfile, 'net') ?? WEIGHT_PER_FISH;
  const dive = createDiveState(terrain ? { terrain } : {});
  const rng = createRng(seed);
  const diveTerrain = {
    ...dive.terrain,
    crevices: assignCreviceSlots(dive.terrain.crevices ?? [], rng),
  };
  const fish = [
    ...spawnShallowFish({ terrain: diveTerrain, rng }),
    ...spawnJellyfish({ terrain: diveTerrain, rng }),
    ...spawnDeepFish({ terrain: diveTerrain, rng }),
    ...diveTerrain.crevices
      .filter((crevice) => crevice.slot === 'grouper')
      .map(createGrouper),
  ];

  return {
    ...dive,
    terrain: diveTerrain,
    ...createHuntingState({ spearRange }),
    fish,
    profile: activeProfile,
    flashlightLevel,
    lightRadius: lightRadius(flashlightLevel),
    weightPerFish: activeWeightPerFish,
    phase: DIVE_PHASE_DIVING,
    oxygen: maxOx,
    oxygenMax: maxOx,
    requiredOxygen: 0,
    oxygenWarning: false,
    earDebt: 0,
    earStage: EAR_STAGE_NORMAL,
    earInjured: false,
    injuryDepth: null,
    prevEqualizeHeld: false,
    diveArmed: false,
    catchList: [],
    elapsedTime: 0,
    hitFlashRemaining: 0,
    jellyfishSlowRemaining: 0,
    catchFeedback: null,
    result: null,
  };
}

/**
 * Advance one simulation step of the dive state machine (physics + ear + oxygen + dive end).
 * Pure function. Does not mutate state or state.profile.
 * @param {object} state
 * @param {object} [input]
 * @param {number} [dt=FIXED_DT]
 */
export function stepDive(state, input = {}, dt = FIXED_DT) {
  if (state.phase !== DIVE_PHASE_DIVING) {
    return state;
  }

  let current = state;
  const equalizeHeld = Boolean(input.equalize);
  if (equalizeHeld && !state.prevEqualizeHeld) {
    current = equalize(current);
  }

  const prevDepth = current.diver.y;
  const nextPhysics = stepPhysics(current, input, dt);
  const nextDepth = nextPhysics.diver.y;
  const diveArmed = Boolean(current.diveArmed || nextDepth > DIVE_ARM_DEPTH);
  const movingTowardSurface = nextDepth < prevDepth;
  const downwardSpeed = dt > 0 ? (nextDepth - prevDepth) / dt : 0;

  const nextWithEar = stepEar(nextPhysics, {
    prevDepth,
    depth: nextDepth,
    downwardSpeed,
  });

  const nextWithOxygen = stepOxygen(nextWithEar, {
    input,
    dt,
    prevDepth,
    depth: nextDepth,
    movingTowardSurface,
  });
  const nextWithHunting = stepHunting(nextWithOxygen, input, dt);
  const fish = stepFishPopulation(nextWithHunting.fish, {
    player: nextWithHunting.diver,
    playerSpeed: Math.hypot(nextWithHunting.diver.vx, nextWithHunting.diver.vy),
    weaponRaised: nextWithHunting.weaponRaised,
    terrain: nextWithHunting.terrain,
    rocks: nextWithHunting.terrain?.rocks ?? [],
    dt,
  }, dt);
  const slowRemaining = Math.max(0, (current.jellyfishSlowRemaining ?? 0) - dt);
  const touchedJellyfish = fish.some((creature) => creature.type === 'jellyfish' &&
    Math.hypot(creature.x - nextWithHunting.diver.x, creature.y - nextWithHunting.diver.y) <=
      creature.radius + nextWithHunting.diver.radius);
  const applyJellyfishHit = touchedJellyfish && slowRemaining <= 0;
  const withJellyfishContact = applyJellyfishHit
    ? applyJellyfishContact(nextWithHunting)
    : nextWithHunting;
  const catchHappened = (nextWithHunting.catchList?.length ?? 0) > (current.catchList?.length ?? 0);
  const catchFeedback = catchHappened
    ? {
        text: `+${nextWithHunting.lastCaughtFish?.value ?? 0}`,
        value: nextWithHunting.lastCaughtFish?.value ?? 0,
        x: nextWithHunting.diver.x,
        y: nextWithHunting.diver.y - CATCH_FEEDBACK_START_HEIGHT,
        remaining: CATCH_FEEDBACK_DURATION,
      }
    : current.catchFeedback && current.catchFeedback.remaining > 0
      ? {
          ...current.catchFeedback,
          y: current.catchFeedback.y - CATCH_FEEDBACK_RISE_SPEED * dt,
          remaining: Math.max(0, current.catchFeedback.remaining - dt),
        }
      : null;
  const flashTriggered = Boolean(input.jellyfishTouched || applyJellyfishHit);
  const nextWithFish = {
    ...withJellyfishContact,
    diver: applyJellyfishHit
      ? {
          ...withJellyfishContact.diver,
          vx: withJellyfishContact.diver.vx * JELLYFISH_SLOW_MULT,
          vy: withJellyfishContact.diver.vy * JELLYFISH_SLOW_MULT,
        }
      : withJellyfishContact.diver,
    jellyfishSlowRemaining: applyJellyfishHit ? JELLYFISH_SLOW_DURATION : slowRemaining,
    catchFeedback,
    hitFlashRemaining: flashTriggered
      ? HIT_FLASH_DURATION
      : Math.max(0, (current.hitFlashRemaining ?? 0) - dt),
    fish,
  };

  const elapsedTime = (current.elapsedTime ?? 0) + dt;

  if (nextWithFish.oxygen <= 0) {
    const lostFish = [...(nextWithFish.catchList ?? [])];
    return {
      ...nextWithFish,
      phase: DIVE_PHASE_BLACKOUT,
      oxygen: 0,
      fishCarried: 0,
      catchList: [],
      prevEqualizeHeld: equalizeHeld,
      diveArmed,
      elapsedTime,
      result: {
        outcome: DIVE_PHASE_BLACKOUT,
        fish: lostFish,
        totalMoney: nextWithFish.profile?.money ?? 0,
      },
    };
  }

  if (diveArmed && nextDepth <= 0) {
    const fish = [...(nextWithFish.catchList ?? [])];
    const sale = sellCatch(nextWithFish.profile ?? createProfile(), fish);
    return {
      ...nextWithFish,
      profile: sale.profile,
      phase: DIVE_PHASE_SUCCESS,
      oxygen: current.oxygenMax,
      requiredOxygen: 0,
      oxygenWarning: false,
      earDebt: 0,
      earStage: EAR_STAGE_NORMAL,
      earInjured: false,
      injuryDepth: null,
      prevEqualizeHeld: equalizeHeld,
      diveArmed,
      elapsedTime,
      result: {
        outcome: DIVE_PHASE_SUCCESS,
        fish,
        profit: sale.total,
        totalMoney: sale.profile.money,
      },
    };
  }

  return {
    ...nextWithFish,
    phase: DIVE_PHASE_DIVING,
    prevEqualizeHeld: equalizeHeld,
    diveArmed,
    elapsedTime,
    result: null,
  };
}
