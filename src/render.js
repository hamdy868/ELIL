import {
  BOAT_X,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  DIVER_RADIUS,
  GROUPER_DRAW_SIZE_PX,
  SARDINE_DRAW_SIZE_PX,
  SEABREAM_DRAW_SIZE_PX,
  OXYGEN_BAR_HEIGHT,
  OXYGEN_BAR_WIDTH,
  OXYGEN_BAR_X,
  OXYGEN_BAR_Y,
  HUD_OXYGEN_LABEL_X,
  HUD_OXYGEN_LABEL_Y,
  HUD_EARS_LABEL_X,
  HUD_EARS_LABEL_Y,
  HUD_DEPTH_RIGHT_INSET,
  HUD_CATCH_X,
  HUD_CATCH_BOTTOM_INSET,
  HUD_FONT_PX,
  EAR_INDICATOR_X,
  EAR_INDICATOR_SIZE,
  PIXEL_FONT_FAMILY,
  PIXEL_TEXT_SHADOW_COLOR,
  PIXEL_TEXT_SHADOW_OFFSET,
  PIXEL_TEXT_SHADOW_BLUR,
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
  DIVER_FRAME_HEIGHT_PX,
  DIVER_FRAME_WIDTH_PX,
  SPRITE_TILE_SIZE_PX,
  SEAGRASS_DRAW_HEIGHT_PX,
  SEAGRASS_DRAW_WIDTH_PX,
  SEAGRASS_WORLD_X,
  WATER_COLOR,
  WATER_BAND_COUNT,
  WATER_BAND_MAX_DEPTH,
  WATER_SURFACE_LINE_HEIGHT_PX,
  WATER_SURFACE_WAVE_SHIFT_SECONDS,
  WATER_SURFACE_WAVE_SEGMENT_WIDTH_PX,
  WATER_SURFACE_WAVE_PATTERN,
  SKY_VIEW_METERS,
  SKY_BAND_COUNT,
  SKY_BAND_COLORS,
  SEA_FOAM_COLOR,
  LIGHT_RAY_COUNT,
  LIGHT_RAY_MAX_DEPTH,
  LIGHT_RAY_SWAY_PERIOD_SECONDS,
  LIGHT_RAY_SWAY_AMPLITUDE_PX,
  LIGHT_RAY_WIDTH_PX,
  LIGHT_RAY_SLOPE_PX_PER_METER,
  LIGHT_RAY_ALPHA_LEVELS,
  LIGHT_RAY_COLOR,
  BOAT_FALLBACK_COLOR,
  BOAT_WIDTH_PX,
  BOAT_HEIGHT_PX,
  BOAT_BOTTOM_BELOW_SURFACE_PX,
  BOAT_BOB_AMPLITUDE_PX,
  BOAT_BOB_PERIOD_SECONDS,
  MARINE_SNOW_COLOR,
  MARINE_SNOW_SIZE_PX,
  MARINE_SNOW_CAMERA_SPEED_MULT,
  MARINE_SNOW_RISE_SPEED_PX_PER_SECOND,
  BUBBLE_COLOR,
  BUBBLE_PERIOD_SECONDS,
  BUBBLE_ACTIVE_DURATION_SECONDS,
  BUBBLE_RISE_SPEED_PX_PER_SECOND,
  BUBBLE_RADIUS_PX,
  SPEARGUN_LINE_COLOR,
  SPEARGUN_LINE_LENGTH_PX,
  SPEARGUN_LINE_WIDTH_PX,
} from './constants.js';
import { createMarineSnowParticles } from './cosmetics.js';
import { waterColorAt } from './water.js';
import { darknessAt, isCreatureVisible, lightRadius } from './lighting.js';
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
  ctx.font = `${HUD_FONT_PX}px ${PIXEL_FONT_FAMILY}, monospace`;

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

  const surfaceScreenY = Math.round((0 - camera.y) * PIXELS_PER_METER);
  const elapsedTime = state.elapsedTime ?? 0;
  drawSkyAndWater(ctx, camera);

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

  drawSurfaceLine(ctx, surfaceScreenY, elapsedTime);
  drawLightRays(ctx, camera, elapsedTime);
  drawMarineSnow(ctx, camera, elapsedTime);
  drawBoat(ctx, spriteImages, camera, surfaceScreenY, elapsedTime);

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
    if (!isCreatureVisible(fish.y, distance, lightRadius(state.flashlightLevel ?? 0))) continue;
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
  ctx.strokeStyle = '#f5f5f5';
  for (const arrow of hunting.arrows ?? []) {
    const x = (arrow.x - camera.x) * PIXELS_PER_METER;
    const y = (arrow.y - camera.y) * PIXELS_PER_METER;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + arrow.dx * DIVER_RADIUS * PIXELS_PER_METER, y + arrow.dy * DIVER_RADIUS * PIXELS_PER_METER);
    ctx.stroke();
  }
  drawDiverBubble(ctx, diverScreenX, diverScreenY, elapsedTime);
  // The mask covers terrain and visible creatures equally; the clear circle keeps the diver lit.
  drawDarknessMask(ctx, diver, camera, darknessAt(diver.y), lightRadius(state.flashlightLevel ?? 0));
  if (state.catchFeedback?.remaining > 0 && typeof ctx.fillText === 'function') {
    ctx.fillStyle = '#ffffff';
    ctx.font = `${HUD_FONT_PX}px ${PIXEL_FONT_FAMILY}, monospace`;
    ctx.textAlign = 'center';
    drawTextWithShadow(ctx,
      state.catchFeedback.text,
      Math.round((state.catchFeedback.x - camera.x) * PIXELS_PER_METER),
      Math.round((state.catchFeedback.y - camera.y) * PIXELS_PER_METER)
    );
  }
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
    ctx.font = `${HUD_FONT_PX}px ${PIXEL_FONT_FAMILY}, monospace`;
    ctx.textAlign = 'left';
    drawTextWithShadow(ctx, `CATCH ${state.fishCarried}`, HUD_CATCH_X, CANVAS_HEIGHT - HUD_CATCH_BOTTOM_INSET);
  }

  // HUD: oxygen bar at top left with ascent marker
  if (typeof state.oxygen === 'number') {
    const hud = getOxygenBarHud({
      oxygen: state.oxygen,
      oxygenMax: state.oxygenMax ?? OXYGEN_MAX_BASE,
      requiredOxygen: state.requiredOxygen ?? 0,
      elapsedTime: state.elapsedTime ?? 0,
    });

    if (typeof ctx.fillText === 'function') {
      ctx.fillStyle = '#ffffff';
      ctx.font = `${HUD_FONT_PX}px ${PIXEL_FONT_FAMILY}, monospace`;
      ctx.textAlign = 'left';
      drawTextWithShadow(ctx, 'O2', HUD_OXYGEN_LABEL_X, HUD_OXYGEN_LABEL_Y);
    }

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
  const indicatorY = OXYGEN_BAR_Y;
  if (typeof ctx.fillText === 'function') {
    ctx.fillStyle = '#ffffff';
    ctx.font = `${HUD_FONT_PX}px ${PIXEL_FONT_FAMILY}, monospace`;
    ctx.textAlign = 'left';
    drawTextWithShadow(ctx, 'EARS', HUD_EARS_LABEL_X, HUD_EARS_LABEL_Y);
  }
  ctx.fillStyle = '#091526';
  ctx.fillRect(EAR_INDICATOR_X - 1, indicatorY - 1, EAR_INDICATOR_SIZE + 2, EAR_INDICATOR_SIZE + 2);
  ctx.fillStyle = earHud.indicatorHex;
  ctx.fillRect(EAR_INDICATOR_X, indicatorY, EAR_INDICATOR_SIZE, EAR_INDICATOR_SIZE);

  if (earHud.injuryIcon) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(EAR_INDICATOR_X + 3, indicatorY + 1, 2, 4);
    ctx.fillRect(EAR_INDICATOR_X + 3, indicatorY + 6, 2, 1);
  }

  if (typeof ctx.fillText === 'function') {
    ctx.fillStyle = '#ffffff';
    ctx.font = `${HUD_FONT_PX}px ${PIXEL_FONT_FAMILY}, monospace`;
    ctx.textAlign = 'right';
    drawTextWithShadow(ctx, getDepthCounterText(diver.y), CANVAS_WIDTH - HUD_DEPTH_RIGHT_INSET, OXYGEN_BAR_Y + 7);

    if (earHud.injuryMessage) {
      ctx.fillStyle = '#ff6b6b';
      ctx.textAlign = 'center';
      drawTextWithShadow(ctx, earHud.injuryMessage, CANVAS_WIDTH / 2, 26);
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
    }
  }
}

function drawSkyAndWater(ctx, camera) {
  for (let band = 0; band < SKY_BAND_COUNT; band += 1) {
    const bandDepth = SKY_VIEW_METERS / SKY_BAND_COUNT;
    const worldTop = -SKY_VIEW_METERS + band * bandDepth;
    const worldBottom = worldTop + bandDepth;
    const top = Math.max(0, Math.round((worldTop - camera.y) * PIXELS_PER_METER));
    const bottom = Math.min(CANVAS_HEIGHT, Math.round((worldBottom - camera.y) * PIXELS_PER_METER));
    if (bottom > top) {
      ctx.fillStyle = SKY_BAND_COLORS[SKY_BAND_COUNT - band - 1];
      ctx.fillRect(0, top, CANVAS_WIDTH, bottom - top);
    }
  }

  const waterBandDepth = WATER_BAND_MAX_DEPTH / WATER_BAND_COUNT;
  for (let band = 0; band < WATER_BAND_COUNT; band += 1) {
    const worldTop = band * waterBandDepth;
    const worldBottom = worldTop + waterBandDepth;
    const top = Math.max(0, Math.round((worldTop - camera.y) * PIXELS_PER_METER));
    const bottom = Math.min(CANVAS_HEIGHT, Math.round((worldBottom - camera.y) * PIXELS_PER_METER));
    if (bottom > top) {
      ctx.fillStyle = waterColorAt(worldTop);
      ctx.fillRect(0, top, CANVAS_WIDTH, bottom - top);
    }
  }
  const deepTop = Math.max(0, Math.round((WATER_BAND_MAX_DEPTH - camera.y) * PIXELS_PER_METER));
  if (deepTop < CANVAS_HEIGHT) {
    ctx.fillStyle = WATER_COLOR;
    ctx.fillRect(0, deepTop, CANVAS_WIDTH, CANVAS_HEIGHT - deepTop);
  }
}

function drawSurfaceLine(ctx, surfaceScreenY, elapsedTime) {
  if (surfaceScreenY < -WATER_SURFACE_LINE_HEIGHT_PX || surfaceScreenY >= CANVAS_HEIGHT) return;
  const shift = Math.floor(elapsedTime / WATER_SURFACE_WAVE_SHIFT_SECONDS);
  for (let x = 0; x < CANVAS_WIDTH; x += WATER_SURFACE_WAVE_SEGMENT_WIDTH_PX) {
    const patternIndex = (Math.floor(x / WATER_SURFACE_WAVE_SEGMENT_WIDTH_PX) + shift) % WATER_SURFACE_WAVE_PATTERN.length;
    const y = surfaceScreenY + WATER_SURFACE_WAVE_PATTERN[patternIndex];
    ctx.fillStyle = SEA_FOAM_COLOR;
    ctx.fillRect(x, y, WATER_SURFACE_WAVE_SEGMENT_WIDTH_PX, WATER_SURFACE_LINE_HEIGHT_PX);
  }
}

function drawLightRays(ctx, camera, elapsedTime) {
  const sway = Math.sin(elapsedTime * 2 * Math.PI / LIGHT_RAY_SWAY_PERIOD_SECONDS) * LIGHT_RAY_SWAY_AMPLITUDE_PX;
  const surfaceY = (0 - camera.y) * PIXELS_PER_METER;
  const maxDepthPx = LIGHT_RAY_MAX_DEPTH * PIXELS_PER_METER;
  for (let ray = 0; ray < LIGHT_RAY_COUNT; ray += 1) {
    const centerX = ((ray + 1) * CANVAS_WIDTH) / (LIGHT_RAY_COUNT + 1) + sway;
    for (let level = 0; level < LIGHT_RAY_ALPHA_LEVELS.length; level += 1) {
      const depthTop = (LIGHT_RAY_MAX_DEPTH * level) / LIGHT_RAY_ALPHA_LEVELS.length;
      const depthBottom = (LIGHT_RAY_MAX_DEPTH * (level + 1)) / LIGHT_RAY_ALPHA_LEVELS.length;
      const y1 = surfaceY + depthTop * PIXELS_PER_METER;
      const y2 = Math.min(surfaceY + maxDepthPx, surfaceY + depthBottom * PIXELS_PER_METER);
      if (y2 <= 0 || y1 >= CANVAS_HEIGHT) continue;
      const offset1 = depthTop * LIGHT_RAY_SLOPE_PX_PER_METER;
      const offset2 = depthBottom * LIGHT_RAY_SLOPE_PX_PER_METER;
      ctx.save();
      ctx.globalAlpha = LIGHT_RAY_ALPHA_LEVELS[level];
      ctx.fillStyle = LIGHT_RAY_COLOR;
      ctx.beginPath();
      ctx.moveTo(centerX + offset1 - LIGHT_RAY_WIDTH_PX / 2, y1);
      ctx.lineTo(centerX + offset1 + LIGHT_RAY_WIDTH_PX / 2, y1);
      ctx.lineTo(centerX + offset2 + LIGHT_RAY_WIDTH_PX / 2, y2);
      ctx.lineTo(centerX + offset2 - LIGHT_RAY_WIDTH_PX / 2, y2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawMarineSnow(ctx, camera, elapsedTime) {
  const particles = createMarineSnowParticles();
  const timeShift = elapsedTime * MARINE_SNOW_RISE_SPEED_PX_PER_SECOND;
  ctx.fillStyle = MARINE_SNOW_COLOR;
  for (const particle of particles) {
    const x = ((particle.x - camera.x * PIXELS_PER_METER * MARINE_SNOW_CAMERA_SPEED_MULT) % CANVAS_WIDTH + CANVAS_WIDTH) % CANVAS_WIDTH;
    const y = ((particle.y - camera.y * PIXELS_PER_METER * MARINE_SNOW_CAMERA_SPEED_MULT - timeShift) % CANVAS_HEIGHT + CANVAS_HEIGHT) % CANVAS_HEIGHT;
    ctx.fillRect(Math.round(x), Math.round(y), MARINE_SNOW_SIZE_PX, MARINE_SNOW_SIZE_PX);
  }
}

function drawBoat(ctx, spriteImages, camera, surfaceScreenY, elapsedTime) {
  if (surfaceScreenY < -BOAT_HEIGHT_PX || surfaceScreenY > CANVAS_HEIGHT + BOAT_HEIGHT_PX) return;
  const boatX = Math.round((BOAT_X - camera.x) * PIXELS_PER_METER) - BOAT_WIDTH_PX / 2;
  const bob = Math.round(Math.sin(elapsedTime * 2 * Math.PI / BOAT_BOB_PERIOD_SECONDS) * BOAT_BOB_AMPLITUDE_PX);
  const boatY = surfaceScreenY + BOAT_BOTTOM_BELOW_SURFACE_PX - BOAT_HEIGHT_PX + bob;
  const boat = getLoadedSprite(spriteImages, 'boat');
  if (boat) {
    ctx.drawImage(boat, boatX, boatY, BOAT_WIDTH_PX, BOAT_HEIGHT_PX);
  } else {
    ctx.fillStyle = BOAT_FALLBACK_COLOR;
    ctx.fillRect(boatX, boatY, BOAT_WIDTH_PX, BOAT_HEIGHT_PX);
  }
}

function drawDiverBubble(ctx, diverScreenX, diverScreenY, elapsedTime) {
  const age = elapsedTime % BUBBLE_PERIOD_SECONDS;
  if (age >= BUBBLE_ACTIVE_DURATION_SECONDS) return;
  ctx.fillStyle = BUBBLE_COLOR;
  ctx.beginPath();
  ctx.arc(diverScreenX, diverScreenY - age * BUBBLE_RISE_SPEED_PX_PER_SECOND, BUBBLE_RADIUS_PX, 0, 2 * Math.PI);
  ctx.fill();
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

function drawTextWithShadow(ctx, text, x, y) {
  ctx.save();
  ctx.shadowColor = PIXEL_TEXT_SHADOW_COLOR;
  ctx.shadowBlur = PIXEL_TEXT_SHADOW_BLUR;
  ctx.shadowOffsetX = PIXEL_TEXT_SHADOW_OFFSET;
  ctx.shadowOffsetY = PIXEL_TEXT_SHADOW_OFFSET;
  ctx.fillText(text, x, y);
  ctx.restore();
}
