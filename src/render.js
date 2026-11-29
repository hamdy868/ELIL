import {
  BOAT_X,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  DIVER_RADIUS,
  GROUPER_DRAW_SIZE_PX,
  MORAY_MARKER_SIZE_PX,
  SARDINE_DRAW_SIZE_PX,
  SEABREAM_DRAW_SIZE_PX,
  OXYGEN_BAR_HEIGHT,
  OXYGEN_BAR_WIDTH,
  OXYGEN_BAR_X,
  OXYGEN_BAR_Y,
  RELOAD_TIME,
  OXYGEN_MAX_BASE,
  PIXELS_PER_METER,
  WORLD_DEPTH,
  LIGHT_EDGE_STEPS,
  LIGHT_EDGE_WIDTH,
  LOW_OXYGEN_THRESHOLD,
  LOW_OXYGEN_EDGE_WIDTH_PX,
  LOW_OXYGEN_EDGE_ALPHA_MAX,
  EAR_EDGE_WIDTH_PX,
  EAR_STAGE_PAIN,
  PAIN_SWAY_AMPLITUDE_PX,
  PAIN_SWAY_HZ,
  WORLD_WIDTH,
  PARALLAX_FAR_COLOR,
  PARALLAX_FAR_HAZE,
  PARALLAX_FAR_RUINS,
  PARALLAX_HAZE_ALPHA,
  PARALLAX_HAZE_BAND_HEIGHT,
  PARALLAX_HAZE_DEPTHS,
  PARALLAX_MID_COLOR,
  PARALLAX_MID_ROCKS,
  PARALLAX_MID_GRASS_COLOR,
  PARALLAX_MID_SEAGRASS,
  PARALLAX_NEAR_COLOR,
  PARALLAX_NEAR_SEAGRASS,
  PARALLAX_GRASS_WIDTH,
  PARALLAX_MIN_PIXEL_SIZE_PX,
  PARALLAX_GRASS_BLADE_OFFSETS,
  PARALLAX_GRASS_HEIGHT_MULTIPLIERS,
  DIVER_FRAME_HEIGHT_PX,
  DIVER_FRAME_WIDTH_PX,
  MORAY_FRAME_HEIGHT_PX,
  MORAY_FRAME_WIDTH_PX,
  SPRITE_TILE_SIZE_PX,
  SEAGRASS_DRAW_HEIGHT_PX,
  SEAGRASS_DRAW_WIDTH_PX,
  SEAGRASS_PLACEHOLDER_STEM_WIDTH_PX,
  SEAGRASS_PLACEHOLDER_STEM_HEIGHT_PX,
  SEAGRASS_WORLD_X,
  SEAGRASS_PLACEHOLDER_BLADE_OFFSETS_PX,
  SEAGRASS_PLACEHOLDER_HEIGHT_MULTIPLIERS,
  CREATURE_ANIMATION_FPS,
  CREATURE_FRAME_COUNT,
  SPEARGUN_LINE_COLOR,
  SPEARGUN_LINE_LENGTH_PX,
  SPEARGUN_LINE_WIDTH_PX,
} from './constants.js';
import { darknessAt, isCreatureVisible, lightRadius } from './lighting.js';
import { getParallaxLayerOffsets } from './parallax.js';
import { getSeabedDepth } from './world.js';
import { getAnimationFrameIndex, getDiverSpritePose, getFishSpritePose } from './sprites.js';
import {
  getDepthCounterText,
  getDamageFlashHud,
  getEarHud,
  getOxygenBarHud,
} from './ui.js';

/**
 * Compute integer-scaled canvas dimensions and letterbox offsets for a viewport.
 * @param {number} viewportWidth
 * @param {number} viewportHeight
 */
export function computeCanvasLayout(viewportWidth, viewportHeight) {
  const scaleX = Math.floor(viewportWidth / CANVAS_WIDTH);
  const scaleY = Math.floor(viewportHeight / CANVAS_HEIGHT);
  const scale = Math.max(1, Math.min(scaleX, scaleY));
  const width = CANVAS_WIDTH * scale;
  const height = CANVAS_HEIGHT * scale;
  const offsetX = Math.floor((viewportWidth - width) / 2);
  const offsetY = Math.floor((viewportHeight - height) / 2);

  return { scale, width, height, offsetX, offsetY };
}

/**
 * Resize and center the canvas element using crisp integer scaling.
 * @param {HTMLCanvasElement} canvas
 * @param {number} viewportWidth
 * @param {number} viewportHeight
 */
export function applyCanvasLayout(canvas, viewportWidth, viewportHeight) {
  const layout = computeCanvasLayout(viewportWidth, viewportHeight);
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  canvas.style.width = `${layout.width}px`;
  canvas.style.height = `${layout.height}px`;
  return layout;
}

/**
 * Draw placeholder frame onto the 384x216 canvas without smoothing.
 * @param {CanvasRenderingContext2D} ctx
 */
export function renderPlaceholder(ctx) {
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#0c3559';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#4fa3d1';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 24);
}

/**
 * Draw the dive scene using placeholder geometry (sloped seabed, rocks, boat, circle diver).
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} state
 */
export function renderDive(ctx, state, spriteImages = {}) {
  const { diver, camera, terrain } = state;

  ctx.imageSmoothingEnabled = false;

  const earHud = getEarHud({
    earDebt: state.earDebt ?? 0,
    earInjured: state.earInjured ?? false,
    injuryDepth: state.injuryDepth ?? null,
    elapsedTime: state.elapsedTime ?? 0,
  });
  ctx.save();
  if (earHud.stage === EAR_STAGE_PAIN) {
    const swayX = Math.sin((state.elapsedTime ?? 0) * 2 * Math.PI * PAIN_SWAY_HZ) * PAIN_SWAY_AMPLITUDE_PX;
    ctx.translate(swayX, 0);
  }

  // Water background
  ctx.fillStyle = '#0c3559';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Sky above depth 0
  const surfaceScreenY = Math.round((0 - camera.y) * PIXELS_PER_METER);
  if (surfaceScreenY > 0) {
    ctx.fillStyle = '#4fa3d1';
    ctx.fillRect(0, 0, CANVAS_WIDTH, Math.min(CANVAS_HEIGHT, surfaceScreenY));
  }

  const parallax = getParallaxLayerOffsets(camera);
  drawParallaxHaze(ctx, parallax.far.y);
  drawParallaxRects(ctx, PARALLAX_FAR_RUINS, parallax.far, PARALLAX_FAR_COLOR);

  // Rocks as placeholder circles (drawn before seabed so embedded bottoms are hidden)
  if (terrain?.rocks?.length) {
    const rockTile = getLoadedSprite(spriteImages, 'rockTile');
    ctx.fillStyle = '#5c5852';
    for (const rock of terrain.rocks) {
      const rx = Math.round((rock.x - camera.x) * PIXELS_PER_METER);
      const ry = Math.round((rock.y - camera.y) * PIXELS_PER_METER);
      const rr = Math.max(1, Math.round(rock.radius * PIXELS_PER_METER));
      if (rx + rr < 0 || rx - rr > CANVAS_WIDTH || ry + rr < 0 || ry - rr > CANVAS_HEIGHT) {
        continue;
      }
      if (rockTile) drawRockTexture(ctx, rockTile, rock, camera, rx, ry, rr);
      else {
        ctx.beginPath();
        ctx.arc(rx, ry, rr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawShallowSeagrass(ctx, terrain, camera, spriteImages);

  // Sloped seabed draw comes after rocks and seagrass so their bases are hidden.
  const sandTile = getLoadedSprite(spriteImages, 'sandTile');
  if (terrain?.seabed?.length) {
    traceSeabed(ctx, terrain, camera);
    if (sandTile) {
      ctx.save();
      ctx.clip();
      drawWorldTileGrid(ctx, sandTile, camera);
      ctx.restore();
    } else {
      ctx.fillStyle = '#3b2f22';
      ctx.fill();
    }
  } else {
    const seabedDepth = state.seabedDepth ?? WORLD_DEPTH;
    const seabedScreenY = Math.round((seabedDepth - camera.y) * PIXELS_PER_METER);
    if (seabedScreenY < CANVAS_HEIGHT) {
      const top = Math.max(0, seabedScreenY);
      if (sandTile) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, top, CANVAS_WIDTH, CANVAS_HEIGHT - top);
        ctx.clip();
        drawWorldTileGrid(ctx, sandTile, camera);
        ctx.restore();
      } else {
        ctx.fillStyle = '#3b2f22';
        ctx.fillRect(0, top, CANVAS_WIDTH, CANVAS_HEIGHT - top);
      }
    }
  }

  drawParallaxRects(ctx, PARALLAX_MID_ROCKS, parallax.mid, PARALLAX_MID_COLOR);
  drawParallaxGrass(ctx, PARALLAX_MID_SEAGRASS, parallax.mid, PARALLAX_MID_GRASS_COLOR);

  // Boat placeholder at surface, x = BOAT_X
  const boatScreenX = Math.round((BOAT_X - camera.x) * PIXELS_PER_METER);
  if (surfaceScreenY >= -20 && surfaceScreenY <= CANVAS_HEIGHT + 20) {
    ctx.fillStyle = '#8b5a2b';
    ctx.fillRect(boatScreenX - 24, surfaceScreenY - 8, 48, 8);
  }

  // Diver sprite (or placeholder circle) with mouse-facing and aiming pose.
  const diverScreenX = Math.round((diver.x - camera.x) * PIXELS_PER_METER);
  const diverScreenY = Math.round((diver.y - camera.y) * PIXELS_PER_METER);
  const diverRadiusPx = Math.max(1, Math.round(diver.radius * PIXELS_PER_METER));
  const diverPose = getDiverSpritePose({
    diver,
    mouseX: state.mouseX,
    mouseY: state.mouseY,
    weaponRaised: state.weaponRaised,
    elapsedTime: state.elapsedTime ?? 0,
  });
  const diverSprite = getLoadedSprite(spriteImages, 'diver');

  ctx.save();
  ctx.translate(diverScreenX, diverScreenY);
  ctx.rotate(diverPose.rotation);
  if (diverPose.flipX) ctx.scale(-1, 1);
  if (diverSprite) {
    drawSpriteFrame(ctx, diverSprite, diverPose.frame, DIVER_FRAME_WIDTH_PX, DIVER_FRAME_HEIGHT_PX, DIVER_FRAME_WIDTH_PX, DIVER_FRAME_HEIGHT_PX);
  } else {
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.arc(0, 0, diverRadiusPx, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b263b';
    ctx.fillRect(2, -2, 3, 3);
    ctx.fillStyle = '#e07a5f';
    ctx.fillRect(-(diverRadiusPx + 4), Math.round(diver.finSway * 2) - 1, 4, 2);
  }
  if (diverPose.aiming) {
    ctx.strokeStyle = SPEARGUN_LINE_COLOR;
    ctx.lineWidth = SPEARGUN_LINE_WIDTH_PX;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(SPEARGUN_LINE_LENGTH_PX, 0);
    ctx.stroke();
  }
  ctx.restore();

  // Placeholder fish, straight-flying arrows, and aiming/reload HUD.
  const hunting = state;
  for (const fish of hunting.fish ?? []) {
    const distance = Math.hypot(fish.x - diver.x, fish.y - diver.y);
    if (!isCreatureVisible(diver.y, distance, lightRadius(state.flashlightLevel ?? 0))) continue;
    const pose = getFishSpritePose(fish, state.elapsedTime ?? 0);
    const fishSprite = pose ? getLoadedSprite(spriteImages, pose.key) : null;
    const screenX = Math.round((fish.x - camera.x) * PIXELS_PER_METER);
    const screenY = Math.round((fish.y - camera.y) * PIXELS_PER_METER);
    if (fishSprite && pose) {
      ctx.save();
      ctx.translate(screenX, screenY);
      if (pose.flipX) ctx.scale(-1, 1);
      drawSpriteFrame(ctx, fishSprite, pose.frame, pose.frameWidth, pose.frameHeight, pose.frameWidth, pose.frameHeight);
      ctx.restore();
    } else {
      drawFishPlaceholder(ctx, fish, screenX, screenY);
    }
  }
  for (const marker of state.morayMarkers ?? []) {
    const distance = Math.hypot(marker.x - diver.x, marker.y - diver.y);
    if (!isCreatureVisible(diver.y, distance, lightRadius(state.flashlightLevel ?? 0))) continue;
    const moraySprite = getLoadedSprite(spriteImages, 'moray');
    const screenX = Math.round((marker.x - camera.x) * PIXELS_PER_METER);
    const screenY = Math.round((marker.y - camera.y) * PIXELS_PER_METER);
    if (moraySprite) {
      const frame = getAnimationFrameIndex(state.elapsedTime ?? 0, CREATURE_ANIMATION_FPS, CREATURE_FRAME_COUNT);
      drawSpriteFrame(ctx, moraySprite, frame, MORAY_FRAME_WIDTH_PX, MORAY_FRAME_HEIGHT_PX, MORAY_FRAME_WIDTH_PX, MORAY_FRAME_HEIGHT_PX, screenX, screenY, 'left');
    } else {
      ctx.fillStyle = '#e9c46a';
      ctx.fillRect(
        screenX - MORAY_MARKER_SIZE_PX / 2,
        screenY - MORAY_MARKER_SIZE_PX / 2,
        MORAY_MARKER_SIZE_PX,
        MORAY_MARKER_SIZE_PX
      );
    }
  }
  ctx.strokeStyle = '#f5f5f5';
  for (const arrow of hunting.arrows ?? []) {
    const x = (arrow.x - camera.x) * PIXELS_PER_METER;
    const y = (arrow.y - camera.y) * PIXELS_PER_METER;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + arrow.dx * DIVER_RADIUS * PIXELS_PER_METER, y + arrow.dy * DIVER_RADIUS * PIXELS_PER_METER);
    ctx.stroke();
  }
  drawParallaxGrass(ctx, PARALLAX_NEAR_SEAGRASS, parallax.near, PARALLAX_NEAR_COLOR);
  // The mask covers terrain and visible creatures equally; the clear circle keeps the diver lit.
  drawDarknessMask(ctx, diver, camera, darknessAt(diver.y), lightRadius(state.flashlightLevel ?? 0));
  if (typeof hunting.mouseX === 'number' && typeof hunting.mouseY === 'number') {
    const crossX = Math.round((hunting.mouseX - camera.x) * PIXELS_PER_METER);
    const crossY = Math.round((hunting.mouseY - camera.y) * PIXELS_PER_METER);
    const crossRadius = Math.max(2, Math.round(DIVER_RADIUS * PIXELS_PER_METER / 2));
    const reloading = (hunting.reloadRemaining ?? 0) > 0;
    ctx.strokeStyle = reloading ? '#9299a3' : '#f5f5f5';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(crossX - crossRadius, crossY);
    ctx.lineTo(crossX + crossRadius, crossY);
    ctx.moveTo(crossX, crossY - crossRadius);
    ctx.lineTo(crossX, crossY + crossRadius);
    ctx.stroke();
    const reloadRatio = Math.max(0, Math.min(1, 1 - (hunting.reloadRemaining ?? 0) / RELOAD_TIME));
    ctx.fillStyle = '#091526';
    ctx.fillRect(crossX - crossRadius, crossY + crossRadius + 2, crossRadius * 2, 2);
    ctx.fillStyle = '#4cc9f0';
    ctx.fillRect(crossX - crossRadius, crossY + crossRadius + 2, Math.round(crossRadius * 2 * reloadRatio), 2);
  }
  if (typeof ctx.fillText === 'function' && typeof state.fishCarried === 'number') {
    ctx.fillStyle = '#ffffff';
    ctx.font = '8px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`Catch: ${state.fishCarried}`, OXYGEN_BAR_X, CANVAS_HEIGHT - OXYGEN_BAR_Y);
  }

  // HUD: oxygen bar at top left with ascent marker
  if (typeof state.oxygen === 'number') {
    const hud = getOxygenBarHud({
      oxygen: state.oxygen,
      oxygenMax: state.oxygenMax ?? OXYGEN_MAX_BASE,
      requiredOxygen: state.requiredOxygen ?? 0,
      elapsedTime: state.elapsedTime ?? 0,
    });

    ctx.fillStyle = '#091526';
    ctx.fillRect(OXYGEN_BAR_X - 1, OXYGEN_BAR_Y - 1, OXYGEN_BAR_WIDTH + 2, OXYGEN_BAR_HEIGHT + 2);

    ctx.fillStyle = '#1b263b';
    ctx.fillRect(OXYGEN_BAR_X, OXYGEN_BAR_Y, OXYGEN_BAR_WIDTH, OXYGEN_BAR_HEIGHT);

    ctx.fillStyle = hud.warning ? '#e63946' : '#4cc9f0';
    ctx.fillRect(
      OXYGEN_BAR_X,
      OXYGEN_BAR_Y,
      Math.round(hud.fillRatio * OXYGEN_BAR_WIDTH),
      OXYGEN_BAR_HEIGHT
    );

    const markerX = OXYGEN_BAR_X + Math.round(hud.markerRatio * OXYGEN_BAR_WIDTH);
    ctx.fillStyle = hud.flashingRed && hud.flashOn ? '#ff3b30' : '#ffffff';
    ctx.fillRect(markerX, OXYGEN_BAR_Y - 1, 1, OXYGEN_BAR_HEIGHT + 2);
  }

  // Ear HUD, depth counter, edge pulses, and injury line
  if (typeof earHud.injuryLineDepth === 'number') {
    const lineY = Math.round((earHud.injuryLineDepth - camera.y) * PIXELS_PER_METER);
    if (lineY >= 0 && lineY < CANVAS_HEIGHT) {
      ctx.fillStyle = '#ff3b30';
      ctx.fillRect(0, lineY, CANVAS_WIDTH, 1);
    }
  }

  if (earHud.edgePulse) {
    ctx.save();
    ctx.globalAlpha = earHud.edgePulse.alpha;
    ctx.fillStyle = earHud.edgePulse.hex;
    const edge = EAR_EDGE_WIDTH_PX;
    ctx.fillRect(0, 0, CANVAS_WIDTH, edge);
    ctx.fillRect(0, CANVAS_HEIGHT - edge, CANVAS_WIDTH, edge);
    ctx.fillRect(0, edge, edge, CANVAS_HEIGHT - edge * 2);
    ctx.fillRect(CANVAS_WIDTH - edge, edge, edge, CANVAS_HEIGHT - edge * 2);
    ctx.restore();
  }

  const oxygenMax = state.oxygenMax ?? OXYGEN_MAX_BASE;
  const oxygenRatio = oxygenMax > 0 ? Math.max(0, Math.min(1, (state.oxygen ?? oxygenMax) / oxygenMax)) : 1;
  if (oxygenRatio < LOW_OXYGEN_THRESHOLD) {
    const intensity = (LOW_OXYGEN_THRESHOLD - oxygenRatio) / LOW_OXYGEN_THRESHOLD;
    drawDarkEdges(ctx, intensity * LOW_OXYGEN_EDGE_ALPHA_MAX);
  }

  // Depth counter at top right + ear indicator next to it
  const indicatorSize = 8;
  const indicatorX = CANVAS_WIDTH - 48;
  const indicatorY = OXYGEN_BAR_Y;
  ctx.fillStyle = '#091526';
  ctx.fillRect(indicatorX - 1, indicatorY - 1, indicatorSize + 2, indicatorSize + 2);
  ctx.fillStyle = earHud.indicatorHex;
  ctx.fillRect(indicatorX, indicatorY, indicatorSize, indicatorSize);

  if (earHud.injuryIcon) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(indicatorX + 3, indicatorY + 1, 2, 4);
    ctx.fillRect(indicatorX + 3, indicatorY + 6, 2, 1);
  }

  if (typeof ctx.fillText === 'function') {
    ctx.fillStyle = '#ffffff';
    ctx.font = '8px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(getDepthCounterText(diver.y), CANVAS_WIDTH - 8, OXYGEN_BAR_Y + 7);

    if (earHud.injuryMessage) {
      ctx.fillStyle = '#ff6b6b';
      ctx.textAlign = 'center';
      ctx.fillText(earHud.injuryMessage, CANVAS_WIDTH / 2, 26);
    }
  }

  if ((state.blackoutAlpha ?? 0) > 0) {
    ctx.save();
    ctx.globalAlpha = state.blackoutAlpha;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.restore();
  }
  const hitFlash = getDamageFlashHud({ remaining: state.hitFlashRemaining ?? 0 });
  if (hitFlash.alpha > 0) {
    ctx.save();
    ctx.globalAlpha = hitFlash.alpha;
    ctx.fillStyle = hitFlash.color;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.restore();
  }
  ctx.restore();

}

function drawParallaxHaze(ctx, verticalOffset) {
  ctx.save();
  ctx.globalAlpha = PARALLAX_HAZE_ALPHA;
  ctx.fillStyle = PARALLAX_FAR_HAZE;
  for (const depth of PARALLAX_HAZE_DEPTHS) {
    const y = Math.round((depth + verticalOffset) * PIXELS_PER_METER);
    ctx.fillRect(0, y, CANVAS_WIDTH, Math.max(PARALLAX_MIN_PIXEL_SIZE_PX, PARALLAX_HAZE_BAND_HEIGHT * PIXELS_PER_METER));
  }
  ctx.restore();
}

function drawParallaxRects(ctx, shapes, offset, color) {
  ctx.fillStyle = color;
  for (const shape of shapes) {
    const x = wrapWorldX(shape.x + offset.x);
    const y = Math.round((shape.y + offset.y) * PIXELS_PER_METER);
    const width = Math.max(PARALLAX_MIN_PIXEL_SIZE_PX, Math.round(shape.width * PIXELS_PER_METER));
    const height = Math.max(PARALLAX_MIN_PIXEL_SIZE_PX, Math.round(shape.height * PIXELS_PER_METER));
    drawWrappedRect(ctx, x, y, width, height);
  }
}

function drawParallaxGrass(ctx, plants, offset, color) {
  ctx.fillStyle = color;
  const width = Math.max(PARALLAX_MIN_PIXEL_SIZE_PX, Math.round(PARALLAX_GRASS_WIDTH * PIXELS_PER_METER));
  for (const plant of plants) {
    const baseX = wrapWorldX(plant.x + offset.x);
    const baseY = Math.round((plant.y + offset.y) * PIXELS_PER_METER);
    const height = plant.height * PIXELS_PER_METER;
    for (let blade = 0; blade < PARALLAX_GRASS_BLADE_OFFSETS.length; blade += 1) {
      const bladeX = wrapWorldX(baseX + PARALLAX_GRASS_BLADE_OFFSETS[blade]);
      const bladeHeight = Math.max(PARALLAX_MIN_PIXEL_SIZE_PX, Math.round(height * PARALLAX_GRASS_HEIGHT_MULTIPLIERS[blade]));
      drawWrappedRect(ctx, bladeX, baseY - bladeHeight, width, bladeHeight);
    }
  }
}

function wrapWorldX(x) {
  return ((x % WORLD_WIDTH) + WORLD_WIDTH) % WORLD_WIDTH;
}

function drawWrappedRect(ctx, worldX, y, width, height) {
  const screenX = worldX * PIXELS_PER_METER;
  const period = WORLD_WIDTH * PIXELS_PER_METER;
  for (const repeatOffset of [-period, 0, period]) {
    ctx.fillRect(Math.round(screenX + repeatOffset), y, width, height);
  }
}

function getLoadedSprite(spriteImages, key) {
  const image = spriteImages?.[key];
  return image?.complete && image.naturalWidth > 0 ? image : null;
}

function drawSpriteFrame(ctx, image, frame, sourceWidth, sourceHeight, drawWidth, drawHeight, x = 0, y = 0, anchorX = 'center') {
  const drawX = anchorX === 'left' ? x : x - drawWidth / 2;
  ctx.drawImage(
    image,
    frame * sourceWidth,
    0,
    sourceWidth,
    sourceHeight,
    drawX,
    y - drawHeight / 2,
    drawWidth,
    drawHeight
  );
}

function drawFishPlaceholder(ctx, fish, screenX, screenY) {
  const sardine = fish.type === 'sardine';
  const fishSize = sardine
    ? SARDINE_DRAW_SIZE_PX
    : fish.type === 'grouper'
      ? GROUPER_DRAW_SIZE_PX
      : SEABREAM_DRAW_SIZE_PX;
  ctx.fillStyle = sardine ? '#b7e4c7' : '#e89152';
  ctx.beginPath();
  ctx.arc(screenX, screenY, fishSize / 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawRockTexture(ctx, image, rock, camera, screenX, screenY, radiusPx) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(screenX, screenY, radiusPx, 0, Math.PI * 2);
  ctx.clip();
  const centerX = rock.x * PIXELS_PER_METER;
  const centerY = rock.y * PIXELS_PER_METER;
  drawWorldTileGrid(ctx, image, camera, {
    left: centerX - radiusPx,
    top: centerY - radiusPx,
    right: centerX + radiusPx,
    bottom: centerY + radiusPx,
  });
  ctx.restore();
}

function traceSeabed(ctx, terrain, camera) {
  ctx.beginPath();
  const first = terrain.seabed[0];
  ctx.moveTo(
    Math.round((first.x - camera.x) * PIXELS_PER_METER),
    Math.round((first.y - camera.y) * PIXELS_PER_METER)
  );
  for (let index = 1; index < terrain.seabed.length; index += 1) {
    const point = terrain.seabed[index];
    ctx.lineTo(
      Math.round((point.x - camera.x) * PIXELS_PER_METER),
      Math.round((point.y - camera.y) * PIXELS_PER_METER)
    );
  }
  const last = terrain.seabed[terrain.seabed.length - 1];
  ctx.lineTo(Math.round((last.x - camera.x) * PIXELS_PER_METER), CANVAS_HEIGHT);
  ctx.lineTo(Math.round((first.x - camera.x) * PIXELS_PER_METER), CANVAS_HEIGHT);
  ctx.closePath();
}

function drawWorldTileGrid(ctx, image, camera, bounds = null) {
  const cameraPixelX = camera.x * PIXELS_PER_METER;
  const cameraPixelY = camera.y * PIXELS_PER_METER;
  const left = bounds?.left ?? cameraPixelX;
  const top = bounds?.top ?? cameraPixelY;
  const right = bounds?.right ?? cameraPixelX + CANVAS_WIDTH;
  const bottom = bounds?.bottom ?? cameraPixelY + CANVAS_HEIGHT;
  const firstTileX = Math.floor(left / SPRITE_TILE_SIZE_PX) * SPRITE_TILE_SIZE_PX;
  const firstTileY = Math.floor(top / SPRITE_TILE_SIZE_PX) * SPRITE_TILE_SIZE_PX;
  const lastTileX = Math.ceil(right / SPRITE_TILE_SIZE_PX) * SPRITE_TILE_SIZE_PX;
  const lastTileY = Math.ceil(bottom / SPRITE_TILE_SIZE_PX) * SPRITE_TILE_SIZE_PX;

  for (let worldY = firstTileY; worldY < lastTileY; worldY += SPRITE_TILE_SIZE_PX) {
    for (let worldX = firstTileX; worldX < lastTileX; worldX += SPRITE_TILE_SIZE_PX) {
      ctx.drawImage(
        image,
        worldX - cameraPixelX,
        worldY - cameraPixelY,
        SPRITE_TILE_SIZE_PX,
        SPRITE_TILE_SIZE_PX
      );
    }
  }
}

function drawShallowSeagrass(ctx, terrain, camera, spriteImages) {
  if (!terrain) return;
  const image = getLoadedSprite(spriteImages, 'seagrass');
  for (const worldX of SEAGRASS_WORLD_X) {
    const depth = getSeabedDepth(terrain, worldX);
    const screenX = (worldX - camera.x) * PIXELS_PER_METER;
    const baselineY = (depth - camera.y) * PIXELS_PER_METER;
    if (image) {
      ctx.drawImage(
        image,
        screenX - SEAGRASS_DRAW_WIDTH_PX / 2,
        baselineY - SEAGRASS_DRAW_HEIGHT_PX,
        SEAGRASS_DRAW_WIDTH_PX,
        SEAGRASS_DRAW_HEIGHT_PX
      );
    } else {
      ctx.fillStyle = '#487b62';
      for (let blade = 0; blade < SEAGRASS_PLACEHOLDER_BLADE_OFFSETS_PX.length; blade += 1) {
        const bladeHeight = SEAGRASS_PLACEHOLDER_STEM_HEIGHT_PX * SEAGRASS_PLACEHOLDER_HEIGHT_MULTIPLIERS[blade];
        ctx.fillRect(
          screenX + SEAGRASS_PLACEHOLDER_BLADE_OFFSETS_PX[blade],
          baselineY - bladeHeight,
          SEAGRASS_PLACEHOLDER_STEM_WIDTH_PX,
          bladeHeight
        );
      }
    }
  }
}

function drawDarknessMask(ctx, diver, camera, darkness, radiusMeters) {
  const centerX = Math.round((diver.x - camera.x) * PIXELS_PER_METER);
  const centerY = Math.round((diver.y - camera.y) * PIXELS_PER_METER);
  const radius = radiusMeters * PIXELS_PER_METER;
  const edgeWidth = LIGHT_EDGE_WIDTH * PIXELS_PER_METER;

  ctx.save();
  ctx.fillStyle = '#000000';
  ctx.globalAlpha = darkness;
  beginScreenWithCircularHole(ctx, centerX, centerY, radius + edgeWidth);
  ctx.fill('evenodd');

  for (let step = 0; step < LIGHT_EDGE_STEPS; step++) {
    const inner = radius + edgeWidth * step / LIGHT_EDGE_STEPS;
    const outer = radius + edgeWidth * (step + 1) / LIGHT_EDGE_STEPS;
    ctx.globalAlpha = darkness * (step + 1) / LIGHT_EDGE_STEPS;
    ctx.beginPath();
    ctx.arc(centerX, centerY, outer, 0, Math.PI * 2);
    ctx.arc(centerX, centerY, inner, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
  }
  ctx.restore();
}

function beginScreenWithCircularHole(ctx, centerX, centerY, radius) {
  ctx.beginPath();
  ctx.rect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
}

function drawDarkEdges(ctx, alpha) {
  const edge = LOW_OXYGEN_EDGE_WIDTH_PX;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, CANVAS_WIDTH, edge);
  ctx.fillRect(0, CANVAS_HEIGHT - edge, CANVAS_WIDTH, edge);
  ctx.fillRect(0, edge, edge, CANVAS_HEIGHT - edge * 2);
  ctx.fillRect(CANVAS_WIDTH - edge, edge, edge, CANVAS_HEIGHT - edge * 2);
  ctx.restore();
}
