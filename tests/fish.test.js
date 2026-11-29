import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AIMING_FLEE_MULT,
  FLEE_DIST_LARGE,
  FLEE_DIST_MEDIUM,
  FLEE_DIST_SMALL,
  RETURN_TO_ROAM_DELAY,
  SARDINE_SCHOOL_SIZE,
  SPEED_NORMAL,
} from '../src/constants.js';
import { createRng } from '../src/rng.js';
import { createTerrain, getSeabedDepth } from '../src/world.js';
import { createGameState } from '../src/game.js';
import {
  createFish,
  createSardineSchool,
  fleeDistance,
  spawnShallowFish,
  stepFish,
  stepFishPopulation,
} from '../src/fish.js';

test('AC-3.7: generic large fish stays ROAM at 6 m and flees at 5 m', () => {
  const fish = createFish({ size: 'large', x: 0, y: 10 });
  assert.equal(FLEE_DIST_LARGE, 5.5);
  assert.equal(stepFish(fish, { player: { x: 6, y: 10 }, dt: 0 }).state, 'ROAM');
  assert.equal(stepFish(fish, { player: { x: 5, y: 10 }, dt: 0 }).state, 'FLEE');
});

test('AC-3.8: raised weapon multiplies large-fish flee distance to 7.15 m', () => {
  const fish = createFish({ size: 'large', x: 0, y: 10 });
  assert.equal(AIMING_FLEE_MULT, 1.3);
  assert.ok(Math.abs(fleeDistance(fish, true) - 7.15) <= 0.05);
  assert.equal(stepFish(fish, { player: { x: 7.15, y: 10 }, weaponRaised: true, dt: 0 }).state, 'FLEE');
});

test('AC-3.9: generic medium fish flees at 3.9 m without raised weapon', () => {
  const fish = createFish({ size: 'medium', x: 0, y: 10 });
  assert.equal(FLEE_DIST_MEDIUM, 4);
  assert.equal(stepFish(fish, { player: { x: 3.9, y: 10 }, dt: 0 }).state, 'FLEE');
  assert.equal(FLEE_DIST_SMALL, 2.5);
});

test('AC-4.1: a fish returns to ROAM after 3 s outside flee distance', () => {
  const fish = createFish({ size: 'large', x: 0, y: 10 });
  const fleeing = stepFish(fish, { player: { x: 5, y: 10 }, dt: 0 });
  assert.equal(fleeing.state, 'FLEE');
  const waiting = stepFish(fleeing, { player: { x: 30, y: 10 }, dt: RETURN_TO_ROAM_DELAY - 0.01 });
  assert.equal(waiting.state, 'FLEE');
  const returned = stepFish(waiting, { player: { x: 30, y: 10 }, dt: 0.01 });
  assert.equal(returned.state, 'ROAM');
});

test('AC-4.9: grouper retreats at 3 m, or 3.9 m with the weapon raised', () => {
  const crevice = createTerrain().crevices[0];
  const grouper = createFish({ type: 'grouper', id: `grouper-${crevice.id}`, x: crevice.mouth.x,
    y: crevice.mouth.y + 0.8, fleeSpeed: 0.8 });
  const fixedGrouper = {
    ...grouper,
    value: 80,
    creviceId: crevice.id,
    frontX: crevice.mouth.x,
    frontY: crevice.mouth.y + 0.8,
    backX: crevice.mouth.x,
    backY: crevice.mouth.y + 2.4,
    retreated: false,
  };
  const playerAtThreePointFive = { x: fixedGrouper.frontX + 3.5, y: fixedGrouper.frontY };
  assert.equal(stepFish(fixedGrouper, { player: playerAtThreePointFive, weaponRaised: false, dt: 0 }).retreated, false);
  assert.equal(stepFish(fixedGrouper, { player: playerAtThreePointFive, weaponRaised: true, dt: 0 }).retreated, true);
  assert.equal(stepFish(fixedGrouper, {
    player: { x: fixedGrouper.frontX + 4, y: fixedGrouper.frontY }, weaponRaised: true, dt: 0,
  }).retreated, false);
});

test('AC-4.7: dentex circles near home and approaches a still player after 1.5 s', () => {
  const dentex = createFish({ id: 'dentex-test', type: 'dentex', x: 10, y: 10, fleeSpeed: 1.5 });
  assert.equal(dentex.size, 'large');
  assert.equal(dentex.value, 120);
  const circling = stepFish(dentex, { player: { x: 30, y: 10 }, playerSpeed: 1, dt: 1 });
  assert.ok(Math.hypot(circling.x - dentex.homeX, circling.y - dentex.homeY) <= 15);
  const waiting = stepFish(circling, { player: { x: 35, y: 10 }, playerSpeed: 0, dt: 1 });
  assert.equal(waiting.stillTime, 1);
  const approaching = stepFish(waiting, { player: { x: 35, y: 10 }, playerSpeed: 0, dt: 0.5 });
  assert.ok(Math.hypot(approaching.x - 35, approaching.y - 10) < Math.hypot(waiting.x - 35, waiting.y - 10));
  assert.equal(approaching.speed, 1.5 * SPEED_NORMAL);
  assert.equal(stepFish(dentex, { player: { x: 15, y: 10 }, playerSpeed: 1, dt: 0 }).state, 'FLEE');
  assert.equal(stepFish(dentex, { player: { x: 16, y: 10 }, playerSpeed: 1, weaponRaised: true, dt: 0 }).state, 'FLEE');
});

test('AC-4.3: jellyfish drift slowly and bob around their home depth', () => {
  const jellyfish = createFish({ id: 'jellyfish-motion', type: 'jellyfish', x: 2, y: 10 });
  const moved = stepFish(jellyfish, { dt: 1 });
  assert.ok(moved.x > jellyfish.x && moved.x - jellyfish.x < 0.2);
  assert.notEqual(moved.y, jellyfish.homeY);
  assert.ok(Math.abs(moved.y - jellyfish.homeY) < 0.3);
});

test('AC-4.12: jellyfish stays within its home radius near a raised or lowered weapon', async () => {
  const { JELLYFISH_HOME_RADIUS } = await import('../src/constants.js');
  const terrain = createTerrain();
  assert.equal(JELLYFISH_HOME_RADIUS, 4);
  const home = { x: 12, y: 8 };
  let jellyfish = createFish({ type: 'jellyfish', x: home.x, y: home.y });
  for (let frame = 0; frame < 600; frame++) {
    jellyfish = stepFish(jellyfish, {
      player: { x: jellyfish.x + 1, y: jellyfish.y },
      weaponRaised: frame % 2 === 0,
      terrain,
      dt: 1 / 60,
    });
    assert.notEqual(jellyfish.state, 'FLEE');
    assert.ok(Math.hypot(jellyfish.x - home.x, jellyfish.y - home.y) <= JELLYFISH_HOME_RADIUS);
  }
});

test('AC-4.13: every spawned creature stays in the water over 120 seconds for seeds 1 to 20', async () => {
  const { CREATURE_MIN_DEPTH } = await import('../src/constants.js');
  assert.equal(CREATURE_MIN_DEPTH, 0.5);
  for (let seed = 1; seed <= 20; seed++) {
    const dive = createGameState({ seed });
    let fish = dive.fish;
    for (let frame = 0; frame < 120; frame++) {
      fish = stepFishPopulation(fish, {
        player: { x: 60, y: 1 },
        playerSpeed: 1,
        weaponRaised: false,
        rocks: dive.terrain.rocks,
        terrain: dive.terrain,
        dt: 1,
      }, 1);
      for (const creature of fish) {
        assert.ok(creature.y >= CREATURE_MIN_DEPTH, `seed ${seed}: ${creature.type} crossed the surface`);
        assert.ok(creature.y + creature.radius <= getSeabedDepth(dive.terrain, creature.x), `seed ${seed}: ${creature.type} crossed the seabed`);
      }
    }
  }
});

test('AC-4.6: sardine school moves and flees together; shallow spawns are seeded and above seabed', () => {
  const school = createSardineSchool({ x: 0, y: 10 });
  assert.equal(SARDINE_SCHOOL_SIZE, 12);
  const beforeOffsets = school.map((fish) => ({
    x: fish.x - school[0].x,
    y: fish.y - school[0].y,
  }));
  const moved = stepFishPopulation(school, { player: { x: 0, y: 10 }, dt: 0.5 });
  assert.ok(moved.every((fish) => fish.state === 'FLEE'));
  assert.ok(moved.every((fish) => Math.abs(fish.velocityX - moved[0].velocityX) < 1e-9));
  assert.ok(moved.every((fish, index) => {
    const offset = beforeOffsets[index];
    return Math.abs((fish.x - moved[0].x) - offset.x) < 1e-9 &&
      Math.abs((fish.y - moved[0].y) - offset.y) < 1e-9;
  }));
  assert.ok(Math.abs(moved[0].speed - 1.4 * SPEED_NORMAL) < 1e-9);

  const terrain = createTerrain();
  const first = spawnShallowFish({ terrain, rng: createRng(17) });
  const second = spawnShallowFish({ terrain, rng: createRng(17) });
  assert.deepEqual(first, second);
  assert.equal(first.filter((fish) => fish.type === 'sardine').length, 24);
  assert.equal(new Set(first.filter((fish) => fish.schoolId).map((fish) => fish.schoolId)).size, 2);
  assert.equal(first.filter((fish) => fish.type === 'seabream').length, 8);
  for (const fish of first) {
    assert.ok(fish.y >= 2 && fish.y <= 13);
    assert.ok(fish.y + fish.radius < getSeabedDepth(terrain, fish.x));
  }
  const seabream = first.filter((fish) => fish.type === 'seabream');
  assert.ok(seabream.every((fish) => terrain.rocks.some((rock) =>
    Math.hypot(fish.x - rock.x, fish.y - rock.y) <= 3
  )));

  const dive = createGameState({ seed: 17 });
  assert.equal(dive.fish.filter((fish) => fish.type === 'sardine' && fish.zone === 'SHALLOW').length, 24);
  assert.equal(new Set(dive.fish.filter((fish) => fish.type === 'sardine' && fish.zone === 'SHALLOW').map((fish) => fish.schoolId)).size, 2);
  assert.equal(dive.fish.filter((fish) => fish.type === 'seabream' && fish.zone === 'SHALLOW').length, 8);
  assert.equal(dive.fish.filter((fish) => fish.type === 'jellyfish' && fish.zone === 'SHALLOW').length, 2);
  assert.equal(dive.fish.filter((fish) => fish.type === 'dentex' && fish.zone === 'DEEP').length, 4);
  assert.equal(dive.fish.filter((fish) => fish.type === 'jellyfish' && fish.zone === 'DEEP').length, 1);
  assert.deepEqual(createGameState({ seed: 17 }).fish, dive.fish);
  for (const hazardOrFish of dive.fish.filter((fish) => ['jellyfish', 'dentex'].includes(fish.type))) {
    assert.ok(hazardOrFish.y + hazardOrFish.radius < getSeabedDepth(dive.terrain, hazardOrFish.x));
  }
  assert.equal('targetFish' in dive, false);
});

test('AC-4.6: seabream flee toward the nearest rock and stay near it while roaming', () => {
  const fish = createFish({ type: 'seabream', x: 0, y: 0 });
  const rocks = [{ x: 2, y: 0, radius: 1 }, { x: 8, y: 0, radius: 1 }];
  const fleeing = stepFish(fish, { player: { x: -1, y: 0 }, rocks, dt: 0 });
  assert.ok(fleeing.velocityX > 0, 'expected seabream to flee toward the nearer rock');

  const anchored = createFish({ type: 'seabream', x: 0, y: 0, rock: rocks[0] });
  const roaming = stepFish(anchored, { player: { x: 20, y: 20 }, rocks, dt: 20 });
  assert.ok(Math.hypot(roaming.x - rocks[0].x, roaming.y - rocks[0].y) <= 3);
});
