import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  DIVE_PHASE_BLACKOUT,
  EQUIPMENT_CARD_BOTTOM_Y,
  EQUIPMENT_CARD_INSET,
  EQUIPMENT_CARD_HEIGHT,
  EQUIPMENT_CARD_LEFT_X,
  EQUIPMENT_CARD_PRICE_OFFSET,
  EQUIPMENT_CARD_RIGHT_X,
  EQUIPMENT_CARD_TITLE_OFFSET,
  EQUIPMENT_CARD_TOP_Y,
  EQUIPMENT_CARD_WIDTH,
  EQUIPMENT_GRID_COLUMNS,
  EQUIPMENT_GRID_ROW_SPLIT,
  EQUIPMENT_MONEY_Y,
  EQUIPMENT_CARD_LEVEL_OFFSET,
  INSTRUCTIONS_LINE_GAP,
  INSTRUCTIONS_PAGE_COUNT,
  INSTRUCTIONS_PAGE_LABEL_Y,
  INSTRUCTIONS_NEXT_X,
  INSTRUCTIONS_NEXT_WIDTH,
  INSTRUCTIONS_BODY_MAX_CHARS,
  INSTRUCTIONS_TEXT_Y,
  INSTRUCTIONS_TITLE_Y,
  OXYGEN_MAX_BASE,
  MOVE_IDLE,
  MOVE_SWIM,
  MOVE_FAST,
  WEIGHT_PER_FISH,
  EQUALIZE_COST,
  SHOT_COST,
  ASCENT_RISK_DEPTH,
  ASCENT_RISK_MULT,
  EAR_BASE_RATE,
  EAR_WARNING_THRESHOLD,
  EAR_PAIN_THRESHOLD,
  EAR_INJURED_THRESHOLD,
  EQUALIZE_REDUCTION,
  ASCENT_DEBT_RELIEF,
  PAIN_SPEED_MULT,
  RELOAD_TIME,
  SPEAR_RANGE,
  AIMING_FLEE_MULT,
  FLEE_DIST_SMALL,
  FLEE_DIST_MEDIUM,
  FLEE_DIST_LARGE,
  SPEED_NORMAL,
  SPEED_FAST,
  ACCEL_NORMAL,
  ACCEL_FAST,
  DECEL_RATE,
  SARDINE_VALUE,
  SEABREAM_VALUE,
  GROUPER_VALUE,
  DENTEX_VALUE,
  MENU_BUTTON_HEIGHT,
  MENU_BUTTON_STEP,
  MENU_BUTTON_WIDTH,
  MENU_BUTTON_X,
  MENU_BUTTON_Y,
  MENU_DISABLED_BUTTON_HEIGHT,
  MENU_DISABLED_BUTTON_STEP,
  MENU_DISABLED_BUTTON_Y,
  MENU_HINT_OFFSET,
  MENU_NOTICE_Y,
  MENU_PANEL_HEIGHT,
  MENU_PANEL_WIDTH,
  MENU_PANEL_X,
  MENU_PANEL_Y,
  MENU_TAGLINE_Y,
  MENU_TITLE_Y,
  MENU_DISABLED_HINT,
  RESULT_BLACKOUT_TITLE,
  RESULT_BUTTON_GAP,
  RESULT_BUTTON_COUNT,
  RESULT_BUTTON_WIDTH,
  RESULT_BUTTON_Y,
  RESULT_DETAILS_Y,
  RESULT_MONEY_Y,
  RESULT_TITLE,
  RESULT_TITLE_Y,
  SCREEN_BACK_BUTTON_WIDTH,
  SCREEN_BACK_BUTTON_X,
  SCREEN_BACK_BUTTON_Y,
  SCREEN_EQUIPMENT,
  SCREEN_GAMEPLAY,
  SCREEN_INSTRUCTIONS,
  SCREEN_MAIN_MENU,
  SCREEN_RESULT,
  SCREEN_SETTINGS,
  SCREEN_BUTTON_HEIGHT,
  SCREEN_BUTTON_LABEL_OFFSET,
  SCREEN_TEXT_FONT_PX,
  SCREEN_TITLE_FONT_PX,
  MENU_ITEM_FONT_PX,
  MENU_TITLE_FONT_PX,
  SETTINGS_RESET_HEIGHT,
  SETTINGS_RESET_WIDTH,
  SETTINGS_RESET_Y,
  SETTINGS_TITLE_Y,
  EQUIPMENT_TITLE_Y,
  SCREEN_PANEL_HEIGHT,
  SCREEN_PANEL_WIDTH,
  SCREEN_PANEL_X,
  SCREEN_PANEL_Y,
  RESULT_PROFIT_LINE_OFFSET,
  RESULT_MONEY_LINE_OFFSET,
  UPGRADE_KEYS,
  LUNG_UPGRADE_PRICES,
  RANGE_UPGRADE_PRICES,
  LIGHT_UPGRADE_PRICES,
  NET_UPGRADE_PRICES,
  PIXEL_FONT_FAMILY,
  PIXEL_FONT_SRC,
  PIXEL_FONT_SIZE_SMALL,
  PIXEL_TEXT_SHADOW_COLOR,
  PIXEL_TEXT_SHADOW_OFFSET,
  PIXEL_TEXT_SHADOW_BLUR,
  NINE_SLICE_BORDER_BUTTON,
  NINE_SLICE_BORDER_PANEL,
  UI_ASSET_SOURCES,
  UI_DISABLED_TEXT_COLOR,
  UI_PALETTE_DEEP_OCEAN,
  UI_PALETTE_OCEAN_BLUE,
  UI_PALETTE_SEA_FOAM,
  UI_PALETTE_GOLD,
  UI_PANEL_FALLBACK_ALPHA,
} from './constants.js';
import { upgradeValue } from './economy.js';
import { renderDive } from './render.js';
import { drawNineSlice } from './nine_slice.js';

const MENU_ENTRIES = [
  { label: 'Play', action: 'play', enabled: true },
  { label: 'Equipment', action: 'equipment', enabled: true },
  { label: 'How to Play', action: 'howToPlay', enabled: true },
  { label: 'Settings', action: 'settings', enabled: true },
  { label: 'Locations', action: 'locations', enabled: false, hint: MENU_DISABLED_HINT },
  { label: 'Achievements', action: 'achievements', enabled: false, hint: MENU_DISABLED_HINT },
  { label: 'Collection', action: 'collection', enabled: false, hint: MENU_DISABLED_HINT },
];

const UPGRADE_LABELS = {
  lung: 'Lung capacity',
  range: 'Spear range',
  light: 'Flashlight',
  net: 'Catch net',
};

const UPGRADE_PRICES = {
  lung: LUNG_UPGRADE_PRICES,
  range: RANGE_UPGRADE_PRICES,
  light: LIGHT_UPGRADE_PRICES,
  net: NET_UPGRADE_PRICES,
};

/** Return menu labels, actions, enabled state, and fixed button bounds. */
export function getMenuModel() {
  let enabledIndex = 0;
  let disabledIndex = 0;
  return {
    panel: { x: MENU_PANEL_X, y: MENU_PANEL_Y, width: MENU_PANEL_WIDTH, height: MENU_PANEL_HEIGHT },
    items: MENU_ENTRIES.map((item) => ({
      ...item,
      rect: {
        x: MENU_BUTTON_X,
        y: item.enabled
          ? MENU_BUTTON_Y + enabledIndex++ * MENU_BUTTON_STEP
          : MENU_DISABLED_BUTTON_Y + disabledIndex++ * MENU_DISABLED_BUTTON_STEP,
        width: MENU_BUTTON_WIDTH,
        height: item.enabled ? MENU_BUTTON_HEIGHT : MENU_DISABLED_BUTTON_HEIGHT,
      },
    })),
  };
}

/** Return whether a click is on a disabled main-menu entry. */
export function isDisabledMenuButtonAt(x, y) {
  return getMenuModel().items.some((item) => !item.enabled && contains(item.rect, x, y));
}

/** Load the pixel font before rendering; headless and unsupported contexts safely use the fallback font. */
export async function loadPixelFont(documentRef = globalThis.document, FontFaceClass = globalThis.FontFace) {
  if (!documentRef?.fonts || typeof documentRef.fonts.add !== 'function' || typeof FontFaceClass !== 'function') return false;
  try {
    const face = new FontFaceClass(PIXEL_FONT_FAMILY, `url("${PIXEL_FONT_SRC}")`);
    await face.load();
    documentRef.fonts.add(face);
    return true;
  } catch {
    return false;
  }
}

/** Return current money and the four upgrade cards. */
export function getEquipmentModel(profile) {
  return {
    money: profile?.money ?? 0,
    cards: UPGRADE_KEYS.map((key, index) => {
      const level = profile?.upgrades?.[key] ?? 0;
      const price = UPGRADE_PRICES[key][level] ?? null;
      const cardX = index % EQUIPMENT_GRID_COLUMNS === 0 ? EQUIPMENT_CARD_LEFT_X : EQUIPMENT_CARD_RIGHT_X;
      const cardY = index < EQUIPMENT_GRID_ROW_SPLIT ? EQUIPMENT_CARD_TOP_Y : EQUIPMENT_CARD_BOTTOM_Y;
      return {
        key,
        label: UPGRADE_LABELS[key],
        level,
        value: upgradeValue(profile, key),
        nextValue: price === null ? null : upgradeValue({ upgrades: { ...profile?.upgrades, [key]: level + 1 } }, key),
        price,
        affordable: price !== null && (profile?.money ?? 0) >= price,
        rect: { x: cardX, y: cardY, width: EQUIPMENT_CARD_WIDTH, height: EQUIPMENT_CARD_HEIGHT },
      };
    }),
  };
}

/** Prepare text and values for the result screen. */
export function getDiveResultModel(result) {
  const fish = result?.fish ?? [];
  const fishList = fish.length ? fish.join(', ') : 'none';
  if (result?.outcome === DIVE_PHASE_BLACKOUT) {
    return {
      title: RESULT_BLACKOUT_TITLE,
      details: `Lost: ${fishList}`,
      profit: null,
      totalMoney: result.totalMoney ?? 0,
    };
  }
  return {
    title: RESULT_TITLE,
    details: `Sold: ${fishList}`,
    profit: result?.profit ?? 0,
    totalMoney: result?.totalMoney ?? 0,
  };
}

/** Resolve a menu/card/button click to a screen action. */
export function screenActionAt(screen, x, y, profile, instructionsPage = 1) {
  if (screen === SCREEN_MAIN_MENU) {
    return getMenuModel().items.find((item) => item.enabled && contains(item.rect, x, y))?.action ?? null;
  }
  if (screen === SCREEN_EQUIPMENT) {
    if (contains(backButton(), x, y)) return 'back';
    const card = getEquipmentModel(profile).cards.find((item) => contains(item.rect, x, y));
    return card ? `buy:${card.key}` : null;
  }
  if (screen === SCREEN_SETTINGS) {
    if (contains({ x: (CANVAS_WIDTH - SETTINGS_RESET_WIDTH) / 2, y: SETTINGS_RESET_Y, width: SETTINGS_RESET_WIDTH, height: SETTINGS_RESET_HEIGHT }, x, y)) return 'reset';
    if (contains(backButton(), x, y)) return 'back';
  }
  if (screen === SCREEN_INSTRUCTIONS) {
    const instructions = getInstructionsModel(instructionsPage);
    if (contains(backButton(), x, y)) return 'back';
    if (contains(instructions.nextRect, x, y)) return 'next';
  }
  if (screen === SCREEN_RESULT) {
    const leftX = (CANVAS_WIDTH - RESULT_BUTTON_WIDTH * RESULT_BUTTON_COUNT - RESULT_BUTTON_GAP) / 2;
    const button = { y: RESULT_BUTTON_Y, width: RESULT_BUTTON_WIDTH, height: SCREEN_BUTTON_HEIGHT };
    if (contains({ ...button, x: leftX }, x, y)) return 'again';
    if (contains({ ...button, x: leftX + RESULT_BUTTON_WIDTH + RESULT_BUTTON_GAP }, x, y)) return 'menu';
  }
  return null;
}

/** Pure screen navigation for click and keyboard actions. */
export function transitionScreen(screen, action, page = 1) {
  if (screen === SCREEN_MAIN_MENU) {
    if (action === 'play') return SCREEN_GAMEPLAY;
    if (action === 'equipment') return SCREEN_EQUIPMENT;
    if (action === 'howToPlay') return SCREEN_INSTRUCTIONS;
    if (action === 'settings') return SCREEN_SETTINGS;
    return screen;
  }
  if (screen === SCREEN_INSTRUCTIONS && action === 'next') {
    return Math.min(INSTRUCTIONS_PAGE_COUNT, page + 1);
  }
  if (screen === SCREEN_INSTRUCTIONS && action === 'back') {
    return page > 1 ? page - 1 : SCREEN_MAIN_MENU;
  }
  if (screen === SCREEN_INSTRUCTIONS && action === 'escape') return SCREEN_MAIN_MENU;
  if ([SCREEN_EQUIPMENT, SCREEN_SETTINGS].includes(screen) && action === 'back') {
    return SCREEN_MAIN_MENU;
  }
  if (screen === SCREEN_GAMEPLAY && ['success', 'blackout'].includes(action)) return SCREEN_RESULT;
  if (screen === SCREEN_RESULT && action === 'menu') return SCREEN_MAIN_MENU;
  if (screen === SCREEN_RESULT && action === 'again') return SCREEN_GAMEPLAY;
  return screen;
}

/** Render one app screen. The menu background is only used in the menu branch. */
export function renderScreen(ctx, appState, { backgroundImage, spriteImages, uiImages } = {}) {
  ctx.imageSmoothingEnabled = false;
  setTextStyle(ctx);
  if (appState.screen === SCREEN_MAIN_MENU) {
    renderMainMenu(ctx, appState.menuBackgroundEnabled === false ? null : backgroundImage, uiImages, appState);
  } else if (appState.screen === SCREEN_EQUIPMENT) {
    renderEquipment(ctx, appState.profile, uiImages, appState);
  } else if (appState.screen === SCREEN_SETTINGS) {
    renderSettings(ctx, uiImages, appState);
  } else if (appState.screen === SCREEN_INSTRUCTIONS) {
    renderInstructions(ctx, appState.instructionsPage ?? 1, uiImages, appState);
  } else if (appState.screen === SCREEN_RESULT) {
    renderResult(ctx, appState.result, uiImages, appState);
  } else if (appState.screen === SCREEN_GAMEPLAY && appState.gameState) {
    renderDive(ctx, { ...appState.gameState, blackoutAlpha: appState.blackoutAlpha ?? 0 }, spriteImages);
  }
}

function renderMainMenu(ctx, backgroundImage, uiImages, appState) {
  if (backgroundImage && backgroundImage.complete && backgroundImage.naturalWidth > 0) {
    ctx.drawImage(backgroundImage, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  } else {
    ctx.fillStyle = UI_PALETTE_DEEP_OCEAN;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }
  drawPanel(ctx, getMenuModel().panel, uiImages);
  ctx.fillStyle = UI_PALETTE_GOLD;
  ctx.font = `${MENU_TITLE_FONT_PX}px ${PIXEL_FONT_FAMILY}, monospace`;
  ctx.textAlign = 'center';
  drawText(ctx, 'ELIL', MENU_PANEL_X + MENU_PANEL_WIDTH / 2, MENU_TITLE_Y);
  ctx.fillStyle = UI_PALETTE_SEA_FOAM;
  ctx.font = `${MENU_ITEM_FONT_PX}px ${PIXEL_FONT_FAMILY}, monospace`;
  drawText(ctx, 'ZUWARA SEA', MENU_PANEL_X + MENU_PANEL_WIDTH / 2, MENU_TAGLINE_Y);
  for (const item of getMenuModel().items) {
    const hovered = item.enabled && contains(item.rect, appState.mouseX ?? -1, appState.mouseY ?? -1);
    drawButton(ctx, item.rect, uiImages, item.enabled ? (hovered ? 'hover' : 'normal') : 'disabled');
    drawButtonLabel(ctx, item.rect, item.label, item.enabled ? '#ffffff' : UI_DISABLED_TEXT_COLOR);
  }
  if (appState.comingSoonNotice) {
    ctx.fillStyle = UI_DISABLED_TEXT_COLOR;
    ctx.font = `${MENU_ITEM_FONT_PX}px ${PIXEL_FONT_FAMILY}, monospace`;
    ctx.textAlign = 'center';
    drawText(ctx, appState.comingSoonNotice, MENU_PANEL_X + MENU_PANEL_WIDTH / 2, MENU_NOTICE_Y);
  }
}

function renderEquipment(ctx, profile, uiImages, appState) {
  fillScreen(ctx, UI_PALETTE_DEEP_OCEAN);
  drawPanel(ctx, screenPanel(), uiImages);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = `${SCREEN_TITLE_FONT_PX}px ${PIXEL_FONT_FAMILY}, monospace`;
  drawText(ctx, 'Equipment', CANVAS_WIDTH / 2, EQUIPMENT_TITLE_Y);
  ctx.font = `${SCREEN_TEXT_FONT_PX}px ${PIXEL_FONT_FAMILY}, monospace`;
  drawText(ctx, `Money: ${profile?.money ?? 0}`, CANVAS_WIDTH / 2, EQUIPMENT_MONEY_Y);
  for (const card of getEquipmentModel(profile).cards) {
    ctx.fillStyle = '#163b53';
    ctx.fillRect(card.rect.x, card.rect.y, card.rect.width, card.rect.height);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    drawText(ctx, card.label, card.rect.x + EQUIPMENT_CARD_INSET, card.rect.y + EQUIPMENT_CARD_TITLE_OFFSET);
    drawText(ctx, `Level ${card.level}: ${card.value}`, card.rect.x + EQUIPMENT_CARD_INSET, card.rect.y + EQUIPMENT_CARD_LEVEL_OFFSET);
    drawText(ctx, card.price === null ? 'MAX LEVEL' : `Price: ${card.price} | Buy`, card.rect.x + EQUIPMENT_CARD_INSET, card.rect.y + EQUIPMENT_CARD_PRICE_OFFSET);
  }
  drawLabeledButton(ctx, backButton(), 'Back', uiImages, appState);
}

function renderSettings(ctx, uiImages, appState) {
  fillScreen(ctx, UI_PALETTE_DEEP_OCEAN);
  drawPanel(ctx, screenPanel(), uiImages);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = `${SCREEN_TITLE_FONT_PX}px ${PIXEL_FONT_FAMILY}, monospace`;
  drawText(ctx, 'Settings', CANVAS_WIDTH / 2, SETTINGS_TITLE_Y);
  const resetButton = { x: (CANVAS_WIDTH - SETTINGS_RESET_WIDTH) / 2, y: SETTINGS_RESET_Y, width: SETTINGS_RESET_WIDTH, height: SETTINGS_RESET_HEIGHT };
  drawLabeledButton(ctx, resetButton, 'Reset profile', uiImages, appState);
  drawLabeledButton(ctx, backButton(), 'Back', uiImages, appState);
}

function getInstructionsPages() {
  return [
    {
      title: 'Goal',
      lines: [
        `Start with ${OXYGEN_MAX_BASE} breath units. Hunt fish and return to the surface before they run out.`,
        'Your catch is sold when you surface. Spend the money on upgrades, then dive deeper.',
        'Blackout loses only the catch from that dive; money and upgrades stay yours.',
      ],
    },
    {
      title: 'Controls',
      lines: [
        'W A S D — swim in four directions.',
        'Mouse — aim in any direction.',
        'Left mouse button — hold to raise the speargun; release to fire.',
        'Shift — fast swim.   E — equalize ear pressure.',
      ],
    },
    {
      title: 'Breath',
      lines: [
        `Oxygen starts at ${OXYGEN_MAX_BASE}. The ascent marker is the breath needed to get back; reach it and ascend.`,
        `Resting uses ${MOVE_IDLE}/s; swimming uses ${MOVE_SWIM}/s; fast swimming uses ${MOVE_FAST}/s.`,
        `Each fish adds ${WEIGHT_PER_FISH} weight and increases oxygen use. The last ${ASCENT_RISK_DEPTH} m up uses ×${ASCENT_RISK_MULT}.`,
        `A shot costs ${SHOT_COST} oxygen. Each E press costs ${EQUALIZE_COST}, even when ears feel fine.`,
      ],
    },
    {
      title: 'Ears',
      lines: [
        `Pressure debt builds while descending, fastest near the surface (base rate ${EAR_BASE_RATE}).`,
        `E equalizes up to ${EQUALIZE_REDUCTION} debt. Going up relieves ${ASCENT_DEBT_RELIEF} debt per meter.`,
        `Warning begins at ${EAR_WARNING_THRESHOLD}; pain begins at ${EAR_PAIN_THRESHOLD} and slows you to ×${PAIN_SPEED_MULT}.`,
        `At ${EAR_INJURED_THRESHOLD} debt you are injured and cannot go deeper for the rest of the dive.`,
      ],
    },
    {
      title: 'Hunting',
      lines: [
        `Hold the left button to raise the speargun; release to fire. Reload takes ${RELOAD_TIME} s.`,
        `Arrows stop at rocks and at ${SPEAR_RANGE} m range. Fish flee sooner while you aim.`,
        `Flee distance: small ${FLEE_DIST_SMALL} m, medium ${FLEE_DIST_MEDIUM} m, large ${FLEE_DIST_LARGE} m; aiming multiplies it by ${AIMING_FLEE_MULT}.`,
        'Approach large fish slowly or ambush from behind a rock. Range upgrades can make new shots possible.',
      ],
    },
    {
      title: 'Movement physics',
      lines: [
        `Normal speed reaches ${SPEED_NORMAL} m/s; fast speed reaches ${SPEED_FAST} m/s.`,
        `You glide and slow gradually when you release the keys (deceleration ${DECEL_RATE}/s). Diagonals are not faster.`,
        `Acceleration: ${ACCEL_NORMAL} m/s² normally and ${ACCEL_FAST} m/s² while fast swimming.`,
        `Fish do not slow you, but each adds ${WEIGHT_PER_FISH} weight and costs breath. Fast descent raises ear pressure faster.`,
      ],
    },
    {
      title: 'Fish and dangers',
      lines: [
        `Sardine: ${SARDINE_VALUE}; white seabream: ${SEABREAM_VALUE}; grouper: ${GROUPER_VALUE}; dentex: ${DENTEX_VALUE}.`,
        'Jellyfish drain oxygen and slow you briefly. Avoid touching them.',
        'Crevices may hold a valuable grouper or nothing.',
      ],
    },
  ];
}

/** Return one page of instruction copy and its navigation bounds. */
export function getInstructionsModel(page = 1) {
  const currentPage = Math.max(1, Math.min(INSTRUCTIONS_PAGE_COUNT, page));
  const content = getInstructionsPages()[currentPage - 1];
  return {
    page: currentPage,
    pageCount: INSTRUCTIONS_PAGE_COUNT,
    title: content.title,
    lines: content.lines.flatMap(wrapInstructionLine),
    nextRect: {
      x: INSTRUCTIONS_NEXT_X,
      y: SCREEN_BACK_BUTTON_Y,
      width: INSTRUCTIONS_NEXT_WIDTH,
      height: SCREEN_BUTTON_HEIGHT,
    },
  };
}

function wrapInstructionLine(line) {
  const words = line.split(' ');
  const wrapped = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > INSTRUCTIONS_BODY_MAX_CHARS && current) {
      wrapped.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) wrapped.push(current);
  return wrapped;
}

function renderInstructions(ctx, page, uiImages, appState) {
  fillScreen(ctx, UI_PALETTE_DEEP_OCEAN);
  drawPanel(ctx, screenPanel(), uiImages);
  const model = getInstructionsModel(page);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = `${SCREEN_TITLE_FONT_PX}px ${PIXEL_FONT_FAMILY}, monospace`;
  drawText(ctx, model.title, CANVAS_WIDTH / 2, INSTRUCTIONS_TITLE_Y);
  ctx.font = `${SCREEN_TEXT_FONT_PX}px ${PIXEL_FONT_FAMILY}, monospace`;
  model.lines.forEach((line, index) => drawText(ctx, line, CANVAS_WIDTH / 2, INSTRUCTIONS_TEXT_Y + index * INSTRUCTIONS_LINE_GAP));
  drawText(ctx, `Page ${model.page} / ${model.pageCount}`, CANVAS_WIDTH / 2, INSTRUCTIONS_PAGE_LABEL_Y);
  drawLabeledButton(ctx, backButton(), 'Back', uiImages, appState);
  if (model.page < model.pageCount) drawLabeledButton(ctx, model.nextRect, 'Next', uiImages, appState);
}

function renderResult(ctx, result, uiImages, appState) {
  fillScreen(ctx, UI_PALETTE_DEEP_OCEAN);
  drawPanel(ctx, screenPanel(), uiImages);
  const model = getDiveResultModel(result);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = `${SCREEN_TITLE_FONT_PX}px ${PIXEL_FONT_FAMILY}, monospace`;
  drawText(ctx, model.title, CANVAS_WIDTH / 2, RESULT_TITLE_Y);
  ctx.font = `${SCREEN_TEXT_FONT_PX}px ${PIXEL_FONT_FAMILY}, monospace`;
  drawText(ctx, model.details, CANVAS_WIDTH / 2, RESULT_DETAILS_Y);
  if (model.profit !== null) drawText(ctx, `Total profit: ${model.profit}`, CANVAS_WIDTH / 2, RESULT_MONEY_Y + RESULT_PROFIT_LINE_OFFSET);
  drawText(ctx, `Money: ${model.totalMoney}`, CANVAS_WIDTH / 2, RESULT_MONEY_Y + RESULT_MONEY_LINE_OFFSET);
  const leftX = (CANVAS_WIDTH - RESULT_BUTTON_WIDTH * RESULT_BUTTON_COUNT - RESULT_BUTTON_GAP) / 2;
  const againButton = { x: leftX, y: RESULT_BUTTON_Y, width: RESULT_BUTTON_WIDTH, height: SCREEN_BUTTON_HEIGHT };
  const menuButton = { x: leftX + RESULT_BUTTON_WIDTH + RESULT_BUTTON_GAP, y: RESULT_BUTTON_Y, width: RESULT_BUTTON_WIDTH, height: SCREEN_BUTTON_HEIGHT };
  drawLabeledButton(ctx, againButton, 'Dive again', uiImages, appState);
  drawLabeledButton(ctx, menuButton, 'Main menu', uiImages, appState);
}

function fillScreen(ctx, color) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

function screenPanel() {
  return { x: SCREEN_PANEL_X, y: SCREEN_PANEL_Y, width: SCREEN_PANEL_WIDTH, height: SCREEN_PANEL_HEIGHT };
}

function drawPanel(ctx, rect, uiImages) {
  const image = getUiImage(uiImages, 'panel');
  if (drawNineSlice(ctx, image, rect, NINE_SLICE_BORDER_PANEL)) return;
  ctx.globalAlpha = UI_PANEL_FALLBACK_ALPHA;
  ctx.fillStyle = UI_PALETTE_DEEP_OCEAN;
  ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
  ctx.globalAlpha = 1;
}

function drawButton(ctx, rect, uiImages, mode = 'normal') {
  const sourceKey = mode === 'disabled' ? 'buttonDisabled' : mode === 'hover' ? 'buttonHover' : 'button';
  const image = getUiImage(uiImages, sourceKey);
  if (drawNineSlice(ctx, image, rect, NINE_SLICE_BORDER_BUTTON)) return;
  ctx.fillStyle = mode === 'disabled' ? '#41474d' : mode === 'hover' ? UI_PALETTE_OCEAN_BLUE : '#24536c';
  ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
}

function drawButtonLabel(ctx, rect, label, color) {
  ctx.fillStyle = '#ffffff';
  if (color) ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.font = `${SCREEN_TEXT_FONT_PX}px ${PIXEL_FONT_FAMILY}, monospace`;
  drawText(ctx, label, rect.x + rect.width / 2, rect.y + (rect.height + SCREEN_BUTTON_LABEL_OFFSET) / 2);
}

function drawText(ctx, text, x, y) {
  ctx.save();
  ctx.shadowColor = PIXEL_TEXT_SHADOW_COLOR;
  ctx.shadowBlur = PIXEL_TEXT_SHADOW_BLUR;
  ctx.shadowOffsetX = PIXEL_TEXT_SHADOW_OFFSET;
  ctx.shadowOffsetY = PIXEL_TEXT_SHADOW_OFFSET;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawLabeledButton(ctx, rect, label, uiImages, appState) {
  const mode = buttonMode(rect, appState);
  drawButton(ctx, rect, uiImages, mode);
  drawButtonLabel(ctx, rect, label, '#ffffff');
}

function buttonMode(rect, appState) {
  return contains(rect, appState.mouseX ?? -1, appState.mouseY ?? -1) ? 'hover' : 'normal';
}

function getUiImage(uiImages, key) {
  const image = uiImages?.[key];
  return image?.complete && image.naturalWidth > 0 ? image : null;
}

function setTextStyle(ctx) {
  ctx.font = `${PIXEL_FONT_SIZE_SMALL}px ${PIXEL_FONT_FAMILY}, monospace`;
}

function backButton() {
  return {
    x: SCREEN_BACK_BUTTON_X,
    y: SCREEN_BACK_BUTTON_Y,
    width: SCREEN_BACK_BUTTON_WIDTH,
    height: SCREEN_BUTTON_HEIGHT,
  };
}

function contains(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height;
}
