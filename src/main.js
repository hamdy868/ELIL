import {
  DIVE_PHASE_DIVING,
  DIVE_PHASE_BLACKOUT,
  DIVE_PHASE_SUCCESS,
  BLACKOUT_FADE_DURATION,
  FIXED_DT,
  MAIN_MENU_BACKGROUND_SRC,
  MENU_DISABLED_HINT,
  MENU_NOTICE_DURATION,
  SCREEN_EQUIPMENT,
  SCREEN_GAMEPLAY,
  SCREEN_INSTRUCTIONS,
  SCREEN_MAIN_MENU,
  SCREEN_RESULT,
  SCREEN_SETTINGS,
  SPRITE_ASSET_SOURCES,
  UI_ASSET_SOURCES,
  UPGRADE_KEYS,
} from './constants.js';
import { buyUpgrade } from './economy.js';
import { createFixedLoop, createGameState, stepDive } from './game.js';
import { createInput } from './input.js';
import { applyCanvasLayout } from './render.js';
import { isDisabledMenuButtonAt, loadPixelFont, renderScreen, screenActionAt, transitionScreen } from './screens.js';
import { getBlackoutFadeHud } from './ui.js';
import { loadProfile, resetProfile, saveProfile } from './storage.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function handleResize() {
  applyCanvasLayout(canvas, window.innerWidth, window.innerHeight);
}

window.addEventListener('resize', handleResize);
handleResize();

function nextDiveSeed() {
  lastDiveSeed = Math.max(Date.now(), lastDiveSeed + 1);
  return lastDiveSeed;
}

let lastDiveSeed = Date.now();
let profile = loadProfile();
let gameState = null;
let result = null;
let screen = SCREEN_MAIN_MENU;
let blackoutElapsed = 0;
let instructionsPage = 1;
let ignoreFireUntilRelease = false;
let menuBackgroundEnabled = true;
const menuBackground = new Image();
menuBackground.src = MAIN_MENU_BACKGROUND_SRC;
const spriteImages = Object.fromEntries(
  Object.entries(SPRITE_ASSET_SOURCES).map(([key, source]) => {
    const image = new Image();
    image.src = source;
    return [key, image];
  })
);
const uiImages = Object.fromEntries(
  Object.entries(UI_ASSET_SOURCES).map(([key, source]) => {
    const image = new Image();
    image.src = source;
    return [key, image];
  })
);
const input = createInput(window, canvas);
let mousePosition = { x: 0, y: 0 };
let comingSoonRemaining = 0;

function beginDive({ suppressHeldFire = false } = {}) {
  gameState = createGameState({ profile, seed: nextDiveSeed() });
  result = null;
  screen = SCREEN_GAMEPLAY;
  blackoutElapsed = 0;
  ignoreFireUntilRelease = suppressHeldFire;
  menuBackgroundEnabled = false;
}

const loop = createFixedLoop((dt) => {
  const currentInput = input.getInput(gameState?.camera ?? { x: 0, y: 0 });
  mousePosition = { x: currentInput.screenX, y: currentInput.screenY };
  comingSoonRemaining = Math.max(0, comingSoonRemaining - dt);

  if (screen === SCREEN_GAMEPLAY) {
    if (gameState.phase !== DIVE_PHASE_DIVING) {
      if (gameState.phase === DIVE_PHASE_BLACKOUT) {
        if (getBlackoutFadeHud(blackoutElapsed).showResult) {
          screen = SCREEN_RESULT;
        } else {
          blackoutElapsed = Math.min(BLACKOUT_FADE_DURATION, blackoutElapsed + dt);
        }
      }
      return;
    }
    let diveInput = currentInput;
    if (ignoreFireUntilRelease) {
      if (!currentInput.fireHeld) ignoreFireUntilRelease = false;
      else diveInput = { ...currentInput, fireHeld: false };
    }
    const previousPhase = gameState.phase;
    gameState = stepDive(gameState, diveInput, dt);
    if (previousPhase === DIVE_PHASE_DIVING && gameState.phase !== DIVE_PHASE_DIVING) {
      result = gameState.result;
      if (gameState.phase === DIVE_PHASE_SUCCESS) {
        profile = gameState.profile;
        saveProfile(profile);
        screen = SCREEN_RESULT;
      } else {
        blackoutElapsed = 0;
      }
    }
    return;
  }

  let action = currentInput.click
    ? screenActionAt(screen, currentInput.screenX, currentInput.screenY, profile, instructionsPage)
    : null;
  if (!action && currentInput.click && screen === SCREEN_MAIN_MENU &&
      isDisabledMenuButtonAt(currentInput.screenX, currentInput.screenY)) {
    action = 'comingSoon';
  }
  if (!action && currentInput.back) action = screen === SCREEN_INSTRUCTIONS ? 'escape' : 'back';
  if (!action && currentInput.confirm) {
    if (screen === SCREEN_MAIN_MENU) action = 'play';
    else if (screen === SCREEN_RESULT) action = 'again';
  }

  if (action === 'comingSoon') {
    comingSoonRemaining = MENU_NOTICE_DURATION;
  } else if (action === 'play' || action === 'again') {
    beginDive({ suppressHeldFire: currentInput.click && currentInput.fireHeld });
  } else if (action === 'reset') {
    profile = resetProfile();
  } else if (action?.startsWith('buy:')) {
    const key = action.slice('buy:'.length);
    if (UPGRADE_KEYS.includes(key)) {
      const purchase = buyUpgrade(profile, key);
      if (purchase.profile !== profile) {
        profile = purchase.profile;
        saveProfile(profile);
      }
    }
  } else if ([SCREEN_EQUIPMENT, SCREEN_INSTRUCTIONS, SCREEN_SETTINGS].includes(screen) && action === 'back') {
    if (screen === SCREEN_INSTRUCTIONS) {
      const destination = transitionScreen(screen, action, instructionsPage);
      if (typeof destination === 'number') instructionsPage = destination;
      else screen = destination;
    } else {
      screen = transitionScreen(screen, action);
    }
  } else if (screen === SCREEN_INSTRUCTIONS && ['next', 'escape'].includes(action)) {
    const destination = transitionScreen(screen, action, instructionsPage);
    if (typeof destination === 'number') instructionsPage = destination;
    else screen = destination;
  } else if (screen === SCREEN_RESULT && action === 'menu') {
    screen = transitionScreen(screen, action);
  } else if (screen === SCREEN_MAIN_MENU && ['equipment', 'howToPlay', 'settings'].includes(action)) {
    screen = transitionScreen(screen, action);
    if (action === 'howToPlay') instructionsPage = 1;
  }
}, FIXED_DT);

let lastTimeMs = performance.now();

function frame(nowMs) {
  const elapsedSeconds = Math.min((nowMs - lastTimeMs) / 1000, 0.25);
  lastTimeMs = nowMs;
  loop.advance(elapsedSeconds);
  const blackoutAlpha = screen === SCREEN_GAMEPLAY && gameState?.phase === DIVE_PHASE_BLACKOUT
    ? getBlackoutFadeHud(blackoutElapsed).alpha
    : 0;
  renderScreen(ctx, {
    screen,
    profile,
    gameState,
    result,
    instructionsPage,
    blackoutAlpha,
    menuBackgroundEnabled,
    mouseX: mousePosition.x,
    mouseY: mousePosition.y,
    comingSoonNotice: comingSoonRemaining > 0 ? MENU_DISABLED_HINT : null,
  }, { backgroundImage: menuBackground, spriteImages, uiImages });
  requestAnimationFrame(frame);
}

loadPixelFont(document).then(() => requestAnimationFrame(frame));
