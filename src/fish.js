import {
  AIMING_FLEE_MULT,
  CREATURE_SPAWN_ATTEMPTS,
  CREATURE_SPAWN_EDGE_MARGIN,
  CREATURE_MIN_DEPTH,
  DEEP_CREATURE_MIN_DEPTH,
  DEEP_CREATURE_SEABED_CLEARANCE,
  DEEP_DENTEX_COUNT,
  DEEP_SEABREAM_COUNT,
  DEEP_SARDINE_SCHOOL_COUNT,
  DEEP_JELLYFISH_COUNT,
  WORLD_DEPTH,
  DENTEX_FLEE_SPEED_MULT,
  DENTEX_HOME_RADIUS,
  DENTEX_ORBIT_ANGULAR_SPEED,
  DENTEX_ORBIT_RADIUS,
  DENTEX_STILL_SPEED,
  DENTEX_STILL_TIME,
  DENTEX_VALUE,
  FISH_DEFAULT_SEED,
  FISH_ROAM_SPEED,
  FLEE_DIST_LARGE,
  FLEE_DIST_MEDIUM,
  FLEE_DIST_SMALL,
  GENERIC_FISH_FLEE_SPEED_MULT,
  GENERIC_FISH_HIT_RADIUS,
  JELLYFISH_BOB_AMPLITUDE,
  JELLYFISH_BOB_ANGULAR_SPEED,
  JELLYFISH_DRIFT_SPEED,
  JELLYFISH_MAX_DEPTH,
  JELLYFISH_MIN_DEPTH,
  JELLYFISH_HOME_RADIUS,
  SHALLOW_JELLYFISH_COUNT,
  SHALLOW_SARDINE_SCHOOL_COUNT,
  GROUPER_BACK_OFFSET,
  GROUPER_EMERGE_DISTANCE,
  GROUPER_EMERGE_TIME,
  GROUPER_FLEE_SPEED_MULT,
  GROUPER_FRONT_OFFSET,
  GROUPER_RETREAT_DIST,
  GROUPER_VALUE,
  RETURN_TO_ROAM_DELAY,
  SARDINE_FLEE_SPEED_MULT,
  SARDINE_HIT_RADIUS,
  SARDINE_SCHOOL_SIZE,
  SARDINE_SCHOOL_SPREAD,
  SEABREAM_FLEE_SPEED_MULT,
  SEABREAM_HIT_RADIUS,
  SEABREAM_ROAM_RADIUS,
  SHALLOW_FISH_MAX_DEPTH,
  SHALLOW_FISH_MIN_DEPTH,
  SHALLOW_SEABREAM_COUNT,
  SARDINE_VALUE,
  SEABREAM_VALUE,
  SPEED_NORMAL,
  WORLD_WIDTH,
} from './constants.js';
import { createRng } from './rng.js';
import { getSeabedDepth, zoneAt } from './world.js';

const ROAM = 'ROAM';
const FLEE = 'FLEE';

function defaultSizeFor(type) {
  if (type === 'sardine') return 'small';
  if (type === 'seabream') return 'medium';
  return 'large';
}

function defaultValueFor(type) {
  if (type === 'sardine') return SARDINE_VALUE;
  if (type === 'seabream') return SEABREAM_VALUE;
  if (type === 'dentex') return DENTEX_VALUE;
  if (type === 'grouper') return GROUPER_VALUE;
  return 0;
}

function radiusFor(type, size) {
  if (type === 'sardine' || size === 'small') return SARDINE_HIT_RADIUS;
  if (type === 'seabream' || size === 'medium') return SEABREAM_HIT_RADIUS;
  return GENERIC_FISH_HIT_RADIUS;
}

function fleeSpeedMultiplier(type) {
  if (type === 'sardine') return SARDINE_FLEE_SPEED_MULT;
  if (type === 'seabream') return SEABREAM_FLEE_SPEED_MULT;
  if (type === 'dentex') return DENTEX_FLEE_SPEED_MULT;
  return GENERIC_FISH_FLEE_SPEED_MULT;
}

/** Create a fish using the generic ROAM / FLEE behavior. */
export function createFish({
  id,
  type = 'generic',
  size = defaultSizeFor(type),
  x = 0,
  y = 0,
  radius = radiusFor(type, size),
  schoolId = null,
  schoolOffsetX = 0,
  schoolOffsetY = 0,
  zone = null,
  fleeSpeed = fleeSpeedMultiplier(type),
  rock = null,
  value = defaultValueFor(type),
} = {}) {
  return {
    id: id ?? `${type}-${x}-${y}`,
    type,
    value,
    size,
    x,
    y,
    radius,
    state: ROAM,
    homeX: x,
    homeY: y,
    velocityX: type === 'jellyfish' ? JELLYFISH_DRIFT_SPEED : FISH_ROAM_SPEED,
    velocityY: 0,
    fleeSpeed,
    outsideFleeTime: 0,
    schoolId,
    schoolOffsetX,
    schoolOffsetY,
    zone,
    rockX: rock?.x ?? null,
    rockY: rock?.y ?? null,
    rockRadius: rock?.radius ?? 0,
    bobTime: 0,
    stillTime: 0,
    orbitAngle: 0,
  };
}

/** Create a grouper at the front of a crevice with its fixed front/back coordinates. */
export function createGrouper(crevice) {
  const frontX = crevice.mouth.x;
  const frontY = crevice.mouth.y + GROUPER_FRONT_OFFSET;
  const backX = crevice.mouth.x;
  const backY = crevice.mouth.y + GROUPER_BACK_OFFSET;
  return {
    ...createFish({
      id: `grouper-${crevice.id}`,
      type: 'grouper',
      size: 'large',
      x: frontX,
      y: frontY,
      fleeSpeed: GROUPER_FLEE_SPEED_MULT,
      rock: null,
    }),
    value: GROUPER_VALUE,
    zone: 'DEEP',
    creviceId: crevice.id,
    frontX,
    frontY,
    backX,
    backY,
    retreated: false,
  };
}

/** Distance at which this fish flees, including the raised-weapon multiplier. */
export function fleeDistance(fish, weaponRaised = false) {
  const base = fish.size === 'small'
    ? FLEE_DIST_SMALL
    : fish.size === 'medium'
      ? FLEE_DIST_MEDIUM
      : FLEE_DIST_LARGE;
  return base * (weaponRaised ? AIMING_FLEE_MULT : 1);
}

function distanceBetween(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function keepCreatureInWater(creature, terrain) {
  if (!terrain?.seabed?.length) return creature;
  const minY = CREATURE_MIN_DEPTH;
  const maxY = Math.max(minY, getSeabedDepth(terrain, creature.x) - creature.radius);
  const y = Math.max(minY, Math.min(maxY, creature.y));
  return y === creature.y
    ? creature
    : { ...creature, y, velocityY: y < creature.y ? Math.min(0, creature.velocityY ?? 0) : Math.max(0, creature.velocityY ?? 0) };
}

function fleeDirection(fish, player, rocks = []) {
  if (fish.type === 'seabream') {
    let nearest = null;
    let nearestDistance = Infinity;
    for (const rock of rocks) {
      const distance = distanceBetween(fish, rock);
      if (distance < nearestDistance) {
        nearest = rock;
        nearestDistance = distance;
      }
    }
    if (nearest) {
      const dx = nearest.x - fish.x;
      const dy = nearest.y - fish.y;
      const length = Math.hypot(dx, dy);
      if (length > 0) return { x: dx / length, y: dy / length };
    }
  }
  const dx = fish.x - player.x;
  const dy = fish.y - player.y;
  const length = Math.hypot(dx, dy);
  return length > 0 ? { x: dx / length, y: dy / length } : { x: 1, y: 0 };
}

function advanceFish(fish, {
  player = { x: 0, y: 0 },
  weaponRaised = false,
  rocks = [],
  dt = 0,
  forcedState,
  sharedDirection,
  sharedOutsideFleeTime,
} = {}) {
  const threshold = fleeDistance(fish, weaponRaised);
  const distance = distanceBetween(fish, player);
  let state = forcedState ?? fish.state;
  let outsideFleeTime = sharedOutsideFleeTime ?? fish.outsideFleeTime;
  let direction = sharedDirection;

  if (forcedState === undefined) {
    if (state === ROAM && distance <= threshold) {
      state = FLEE;
      direction = fleeDirection(fish, player, rocks);
      outsideFleeTime = 0;
    } else if (state === FLEE) {
      if (distance > threshold) outsideFleeTime += dt;
      else outsideFleeTime = 0;
      if (outsideFleeTime >= RETURN_TO_ROAM_DELAY) {
        state = ROAM;
        outsideFleeTime = 0;
      }
      direction ??= fleeDirection(fish, player, rocks);
    }
  }

  const speed = state === FLEE ? SPEED_NORMAL * fish.fleeSpeed : FISH_ROAM_SPEED;
  let velocityX = state === FLEE ? direction.x * speed : fish.velocityX;
  let velocityY = state === FLEE ? direction.y * speed : fish.velocityY;
  let x = fish.x + velocityX * dt;
  let y = fish.y + velocityY * dt;

  if (state === ROAM && fish.type === 'seabream' && fish.rockX !== null) {
    const dx = x - fish.rockX;
    const dy = y - fish.rockY;
    const fromRock = Math.hypot(dx, dy);
    if (fromRock > SEABREAM_ROAM_RADIUS) {
      x = fish.rockX + dx / fromRock * SEABREAM_ROAM_RADIUS;
      y = fish.rockY + dy / fromRock * SEABREAM_ROAM_RADIUS;
      velocityX = -velocityX;
      velocityY = -velocityY;
    }
  }

  return {
    ...fish,
    x,
    y,
    state,
    velocityX,
    velocityY,
    speed,
    outsideFleeTime,
  };
}

/** Advance one fish, entering FLEE in range and returning to ROAM after the delay. */
export function stepFish(fish, context = {}) {
  if (fish.type === 'jellyfish') {
    const dt = context.dt ?? 0;
    const bobTime = (fish.bobTime ?? 0) + dt;
    const drift = fish.velocityX || JELLYFISH_DRIFT_SPEED;
    let x = fish.x + drift * dt;
    let y = fish.homeY + Math.sin(bobTime * JELLYFISH_BOB_ANGULAR_SPEED) * JELLYFISH_BOB_AMPLITUDE;
    let offsetX = x - fish.homeX;
    let offsetY = y - fish.homeY;
    const fromHome = Math.hypot(offsetX, offsetY);
    if (fromHome > JELLYFISH_HOME_RADIUS) {
      offsetX *= JELLYFISH_HOME_RADIUS / fromHome;
      offsetY *= JELLYFISH_HOME_RADIUS / fromHome;
      x = fish.homeX + offsetX;
      y = fish.homeY + offsetY;
    }
    const bounded = keepCreatureInWater({ ...fish, x, y, bobTime }, context.terrain);
    const velocityX = Math.abs(x - fish.homeX) >= JELLYFISH_HOME_RADIUS ? -drift : drift;
    return { ...bounded, velocityX };
  }
  if (fish.type === 'dentex') {
    const dt = context.dt ?? 0;
    const player = context.player ?? { x: 0, y: 0 };
    const playerSpeed = context.playerSpeed ?? Math.hypot(context.player?.vx ?? 0, context.player?.vy ?? 0);
    const stillTime = playerSpeed < DENTEX_STILL_SPEED ? (fish.stillTime ?? 0) + dt : 0;
    const orbitAngle = (fish.orbitAngle ?? 0) + DENTEX_ORBIT_ANGULAR_SPEED * dt;
    const base = { ...fish, stillTime, orbitAngle };
    if (fish.state === FLEE || distanceBetween(fish, player) <= fleeDistance(fish, context.weaponRaised)) {
      return { ...advanceFish(base, context), stillTime, orbitAngle };
    }
    if (stillTime >= DENTEX_STILL_TIME) {
      const dx = player.x - fish.x;
      const dy = player.y - fish.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 0) {
        const speed = SPEED_NORMAL * DENTEX_FLEE_SPEED_MULT;
        const targetY = context.terrain
          ? Math.min(player.y, getSeabedDepth(context.terrain, fish.x) - DEEP_CREATURE_SEABED_CLEARANCE)
          : player.y;
        const approachDy = targetY - fish.y;
        const approachDistance = Math.hypot(dx, approachDy);
        const approachLength = Math.max(approachDistance, Number.EPSILON);
        return {
          ...base,
          x: fish.x + dx / approachLength * speed * dt,
          y: fish.y + approachDy / approachLength * speed * dt,
          velocityX: dx / approachLength * speed,
          velocityY: approachDy / approachLength * speed,
          speed,
        };
      }
    }
    const x = fish.homeX + Math.cos(orbitAngle) * DENTEX_ORBIT_RADIUS;
    const orbitY = fish.homeY + Math.sin(orbitAngle) * DENTEX_ORBIT_RADIUS;
    const y = context.terrain
      ? Math.min(orbitY, getSeabedDepth(context.terrain, x) - DEEP_CREATURE_SEABED_CLEARANCE)
      : orbitY;
    if (Math.hypot(x - fish.homeX, y - fish.homeY) > DENTEX_HOME_RADIUS) return fish;
    return {
      ...base,
      x,
      y,
      velocityX: (x - fish.x) / Math.max(dt, Number.EPSILON),
      velocityY: (y - fish.y) / Math.max(dt, Number.EPSILON),
      speed: DENTEX_ORBIT_ANGULAR_SPEED * DENTEX_ORBIT_RADIUS,
    };
  }
  if (fish.type === 'grouper') {
    const player = context.player ?? { x: 0, y: 0 };
    const dt = context.dt ?? 0;
    if (!fish.retreated) {
      const retreatDistance = context.weaponRaised
        ? GROUPER_RETREAT_DIST * AIMING_FLEE_MULT
        : GROUPER_RETREAT_DIST;
      if (distanceBetween(fish, player) <= retreatDistance) {
        return {
          ...fish,
          state: FLEE,
          x: fish.backX,
          y: fish.backY,
          retreated: true,
          outsideFleeTime: 0,
          speed: SPEED_NORMAL * fish.fleeSpeed,
        };
      }
      return { ...fish, state: ROAM, x: fish.frontX, y: fish.frontY, outsideFleeTime: 0 };
    }

    const outsideFleeTime = distanceBetween(fish, player) >= GROUPER_EMERGE_DISTANCE
      ? fish.outsideFleeTime + dt
      : 0;
    if (outsideFleeTime >= GROUPER_EMERGE_TIME) {
      return {
        ...fish,
        state: ROAM,
        x: fish.frontX,
        y: fish.frontY,
        retreated: false,
        outsideFleeTime: 0,
      };
    }
    return { ...fish, state: FLEE, x: fish.backX, y: fish.backY, outsideFleeTime };
  }
  return advanceFish(fish, context);
}

function spawnOpenWaterCreatures({ terrain, rng, type, count, minDepth, maxDepth, zone, radius }) {
  const creatures = [];
  for (let index = 0; index < count; index++) {
    let x = CREATURE_SPAWN_EDGE_MARGIN + radius;
    let y = minDepth;
    for (let attempt = 0; attempt < CREATURE_SPAWN_ATTEMPTS; attempt++) {
      x = CREATURE_SPAWN_EDGE_MARGIN + radius + rng.next() * (WORLD_WIDTH - (CREATURE_SPAWN_EDGE_MARGIN + radius) * 2);
      const seabed = getSeabedDepth(terrain, x);
      const validMaxDepth = Math.min(maxDepth, seabed - DEEP_CREATURE_SEABED_CLEARANCE - radius);
      if (validMaxDepth < minDepth) continue;
      y = minDepth + rng.next() * Math.max(0, validMaxDepth - minDepth);
      const clearOfRocks = !(terrain?.rocks ?? []).some((rock) =>
        Math.hypot(x - rock.x, y - rock.y) <= rock.radius + GENERIC_FISH_HIT_RADIUS
      );
      if (clearOfRocks) break;
    }
    if (y + radius > getSeabedDepth(terrain, x) - DEEP_CREATURE_SEABED_CLEARANCE) {
      x = WORLD_WIDTH - CREATURE_SPAWN_EDGE_MARGIN - radius;
      y = Math.min(maxDepth, Math.max(minDepth, getSeabedDepth(terrain, x) - DEEP_CREATURE_SEABED_CLEARANCE - radius));
    }
    creatures.push({
      ...createFish({
        id: `${type}-${zone.toLowerCase()}-${index}`,
        type,
        x,
        y,
        radius,
        fleeSpeed: type === 'dentex' ? DENTEX_FLEE_SPEED_MULT : undefined,
      }),
      zone,
    });
  }
  return creatures;
}

/** Spawn seeded shallow jellyfish in open water. */
export function spawnJellyfish({ terrain, rng = createRng(FISH_DEFAULT_SEED), zone = 'SHALLOW', count = SHALLOW_JELLYFISH_COUNT } = {}) {
  const minDepth = zone === 'SHALLOW' ? JELLYFISH_MIN_DEPTH : DEEP_CREATURE_MIN_DEPTH;
  return spawnOpenWaterCreatures({
    terrain,
    rng,
    type: 'jellyfish',
    count,
    minDepth,
    maxDepth: zone === 'SHALLOW' ? JELLYFISH_MAX_DEPTH : WORLD_DEPTH - DEEP_CREATURE_SEABED_CLEARANCE,
    zone,
    radius: GENERIC_FISH_HIT_RADIUS,
  });
}

function spawnSardineSchools({ terrain, rng, count, zone }) {
  const schools = [];
  for (let index = 0; index < count; index++) {
    let y;
    let x;
    if (zone === 'SHALLOW') {
      const margin = CREATURE_SPAWN_EDGE_MARGIN + SARDINE_SCHOOL_SPREAD;
      x = margin + rng.next() * (WORLD_WIDTH - margin * 2);
      y = SHALLOW_FISH_MIN_DEPTH + SARDINE_SCHOOL_SPREAD +
        rng.next() * (SHALLOW_FISH_MAX_DEPTH - SHALLOW_FISH_MIN_DEPTH - 2 * SARDINE_SCHOOL_SPREAD);
    } else {
      const radius = SARDINE_SCHOOL_SPREAD + SARDINE_HIT_RADIUS;
      const [anchor] = spawnOpenWaterCreatures({
        terrain, rng, type: 'sardine', count: 1,
        minDepth: DEEP_CREATURE_MIN_DEPTH,
        maxDepth: WORLD_DEPTH - DEEP_CREATURE_SEABED_CLEARANCE,
        zone,
        radius,
      });
      x = anchor.x;
      y = anchor.y;
    }
    const schoolId = `sardine-school-${zone.toLowerCase()}-${index}`;
    schools.push(...createSardineSchool({ x, y, rng, schoolId, zone }));
  }
  return schools;
}

/** Spawn seeded deep open-water creatures and one sardine school. */
export function spawnDeepFish({ terrain, rng = createRng(FISH_DEFAULT_SEED) } = {}) {
  return [
    ...spawnOpenWaterCreatures({
      terrain, rng, type: 'dentex', count: DEEP_DENTEX_COUNT,
      minDepth: DEEP_CREATURE_MIN_DEPTH, maxDepth: WORLD_DEPTH - DEEP_CREATURE_SEABED_CLEARANCE, zone: 'DEEP',
      radius: GENERIC_FISH_HIT_RADIUS,
    }),
    ...spawnOpenWaterCreatures({
      terrain, rng, type: 'seabream', count: DEEP_SEABREAM_COUNT,
      minDepth: DEEP_CREATURE_MIN_DEPTH, maxDepth: WORLD_DEPTH - DEEP_CREATURE_SEABED_CLEARANCE, zone: 'DEEP',
      radius: SEABREAM_HIT_RADIUS,
    }),
    ...spawnSardineSchools({ terrain, rng, count: DEEP_SARDINE_SCHOOL_COUNT, zone: 'DEEP' }),
    ...spawnJellyfish({ terrain, rng, zone: 'DEEP', count: DEEP_JELLYFISH_COUNT }),
  ];
}

/** Advance a population, keeping each sardine school in shared movement and flee state. */
export function stepFishPopulation(fishList = [], context = {}, dt = context.dt ?? 0) {
  const groups = new Map();
  const results = new Array(fishList.length);
  fishList.forEach((fish, index) => {
    if (!fish.schoolId) {
      results[index] = stepFish(fish, { ...context, dt });
      return;
    }
    if (!groups.has(fish.schoolId)) groups.set(fish.schoolId, []);
    groups.get(fish.schoolId).push({ fish, index });
  });

  for (const members of groups.values()) {
    const { player = { x: 0, y: 0 }, weaponRaised = false, rocks = [] } = context;
    const center = members.reduce((sum, { fish }) => ({ x: sum.x + fish.x, y: sum.y + fish.y }), { x: 0, y: 0 });
    center.x /= members.length;
    center.y /= members.length;
    const threshold = Math.max(...members.map(({ fish }) => fleeDistance(fish, weaponRaised)));
    const nearestDistance = Math.min(...members.map(({ fish }) => distanceBetween(fish, player)));
    let state = members[0].fish.state;
    let outsideFleeTime = members[0].fish.outsideFleeTime;
    if (state === ROAM && nearestDistance <= threshold) {
      state = FLEE;
      outsideFleeTime = 0;
    } else if (state === FLEE) {
      outsideFleeTime = nearestDistance > threshold ? outsideFleeTime + dt : 0;
      if (outsideFleeTime >= RETURN_TO_ROAM_DELAY) {
        state = ROAM;
        outsideFleeTime = 0;
      }
    }
    let direction = null;
    if (state === FLEE) direction = fleeDirection(center, player, rocks);
    for (const { fish, index } of members) {
      results[index] = advanceFish(fish, {
        ...context,
        dt,
        forcedState: state,
        sharedDirection: direction,
        sharedOutsideFleeTime: outsideFleeTime,
      });
    }
  }
  return results.map((creature) => keepCreatureInWater(creature, context.terrain));
}

/** Create one moving school whose members share speed and flee state. */
export function createSardineSchool({ x = 0, y = 0, rng, schoolId = 'sardine-school', zone } = {}) {
  const source = rng ?? createRng(FISH_DEFAULT_SEED);
  const startAngle = source.next() * Math.PI * 2;
  return Array.from({ length: SARDINE_SCHOOL_SIZE }, (_, index) => {
    const angle = startAngle + Math.PI * 2 * index / SARDINE_SCHOOL_SIZE;
    const offsetX = Math.cos(angle) * SARDINE_SCHOOL_SPREAD;
    const offsetY = Math.sin(angle) * SARDINE_SCHOOL_SPREAD;
    return createFish({
      id: `${schoolId}-fish-${index}`,
      type: 'sardine',
      x: x + offsetX,
      y: y + offsetY,
      schoolId,
      schoolOffsetX: offsetX,
      schoolOffsetY: offsetY,
      zone,
    });
  });
}

/** Spawn seeded shallow sardine schools and seabream. */
export function spawnShallowFish({ terrain, rng = createRng(FISH_DEFAULT_SEED) } = {}) {
  const sardines = spawnSardineSchools({ terrain, rng, count: SHALLOW_SARDINE_SCHOOL_COUNT, zone: 'SHALLOW' });
  const shallowRocks = (terrain?.rocks ?? []).filter((rock) => zoneAt(rock.y) === 'SHALLOW');
  const seabream = Array.from({ length: SHALLOW_SEABREAM_COUNT }, (_, index) => {
    const rock = shallowRocks[Math.floor(rng.next() * shallowRocks.length)] ?? null;
    let x = rock?.x ?? rng.next() * WORLD_WIDTH;
    let y = rock
      ? Math.min(SHALLOW_FISH_MAX_DEPTH, rock.y - rock.radius - SEABREAM_HIT_RADIUS)
      : SHALLOW_FISH_MIN_DEPTH + rng.next() * (SHALLOW_FISH_MAX_DEPTH - SHALLOW_FISH_MIN_DEPTH);
    x = Math.max(SEABREAM_HIT_RADIUS, Math.min(WORLD_WIDTH - SEABREAM_HIT_RADIUS, x));
    y = Math.max(SHALLOW_FISH_MIN_DEPTH, y);
    return createFish({
      id: `seabream-${index}`,
      type: 'seabream',
      x,
      y,
      rock,
      zone: 'SHALLOW',
    });
  });

  if (!terrain) return [...sardines, ...seabream];
  return [...sardines, ...seabream].map((fish) => ({
    ...fish,
    y: Math.min(fish.y, getSeabedDepth(terrain, fish.x) - fish.radius - SARDINE_HIT_RADIUS),
  }));
}
