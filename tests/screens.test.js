import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  MAIN_MENU_BACKGROUND_SRC,
  MENU_NOTICE_DURATION,
  OXYGEN_MAX_BASE,
  PIXEL_FONT_SRC,
  SPEAR_RANGE,
  FLEE_DIST_SMALL,
  FLEE_DIST_MEDIUM,
  FLEE_DIST_LARGE,
  UI_ASSET_SOURCES,
  SCREEN_EQUIPMENT,
  SCREEN_GAMEPLAY,
  SCREEN_INSTRUCTIONS,
  SCREEN_MAIN_MENU,
  SCREEN_RESULT,
  SCREEN_SETTINGS,
} from '../src/constants.js';
import { createProfile } from '../src/economy.js';
import { createDiveState } from '../src/physics.js';
import {
  getDiveResultModel,
  getEquipmentModel,
  getMenuModel,
  getInstructionsModel,
  isDisabledMenuButtonAt,
  loadPixelFont,
  renderScreen,
  screenActionAt,
  transitionScreen,
} from '../src/screens.js';

test('AC-8.8: menu enables Play, Equipment, How to Play and Settings; other entries are disabled', () => {
  const menu = getMenuModel();
  const enabled = menu.items.filter((item) => item.enabled).map((item) => item.label);
  const disabled = menu.items.filter((item) => !item.enabled);
  assert.deepEqual(enabled, ['Play', 'Equipment', 'How to Play', 'Settings']);
  assert.deepEqual(disabled.map((item) => item.label), ['Locations', 'Achievements', 'Collection']);
  assert.ok(disabled.every((item) => item.hint === 'Coming soon'));
  assert.equal(transitionScreen(SCREEN_MAIN_MENU, 'locations'), SCREEN_MAIN_MENU);
  assert.equal(transitionScreen(SCREEN_MAIN_MENU, 'play'), SCREEN_GAMEPLAY);
  assert.equal(transitionScreen(SCREEN_MAIN_MENU, 'equipment'), SCREEN_EQUIPMENT);
  assert.equal(transitionScreen(SCREEN_MAIN_MENU, 'howToPlay'), SCREEN_INSTRUCTIONS);
  assert.equal(transitionScreen(SCREEN_MAIN_MENU, 'settings'), SCREEN_SETTINGS);
  const playButton = menu.items.find((item) => item.action === 'play');
  assert.equal(screenActionAt(SCREEN_MAIN_MENU, playButton.rect.x, playButton.rect.y, createProfile()), 'play');
  const locations = menu.items.find((item) => item.action === 'locations');
  assert.equal(screenActionAt(SCREEN_MAIN_MENU, locations.rect.x, locations.rect.y, createProfile()), null);
});

test('AC-8.9: Equipment shows current money and one upgrade card with level and next price', () => {
  const model = getEquipmentModel({
    money: 150,
    upgrades: { lung: 1, range: 0, light: 2, net: 0 },
  });
  assert.equal(model.money, 150);
  assert.equal(model.cards.length, 4);
  assert.deepEqual(model.cards.map(({ key }) => key), ['lung', 'range', 'light', 'net']);
  assert.equal(model.cards[0].level, 1);
  assert.equal(model.cards[0].price, 250);
  assert.equal(model.cards[1].level, 0);
  assert.equal(model.cards[1].price, 120);
  assert.equal(model.cards[2].level, 2);
  assert.equal(model.cards[2].price, null);
  assert.equal(screenActionAt(SCREEN_EQUIPMENT, model.cards[0].rect.x, model.cards[0].rect.y, {
    money: 150,
    upgrades: { lung: 1, range: 0, light: 2, net: 0 },
  }), 'buy:lung');
});

test('AC-8.10: results show successful sales or blackout with the lost catch', () => {
  const success = getDiveResultModel({
    outcome: 'SUCCESS',
    fish: ['sardine', 'grouper'],
    profit: 85,
    totalMoney: 135,
  });
  assert.equal(success.title, 'Dive complete');
  assert.equal(success.details, 'Sold: sardine, grouper');
  assert.equal(success.profit, 85);
  assert.equal(success.totalMoney, 135);

  const blackout = getDiveResultModel({
    outcome: 'BLACKOUT',
    fish: ['seabream', 'grouper'],
    totalMoney: 135,
  });
  assert.equal(blackout.title, 'You blacked out – catch lost');
  assert.equal(blackout.details, 'Lost: seabream, grouper');
  assert.equal(blackout.totalMoney, 135);
});

test('AC-8.16: menu background follows the current screen and returns after a dive', () => {
  assert.equal(existsSync(new URL('../assets/elil_menu_bg_exciting_lowres.png', import.meta.url)), true);
  const image = { complete: true, naturalWidth: 384, naturalHeight: 216 };
  const menuCtx = recordingContext();
  renderScreen(menuCtx, { screen: SCREEN_MAIN_MENU, profile: createProfile() }, { backgroundImage: image });
  assert.equal(menuCtx.drawnImages.length, 1);
  assert.ok(menuCtx.fillRects.some(({ alpha }) => alpha < 1), 'expected a translucent panel behind the menu');

  const resultScreen = transitionScreen(SCREEN_GAMEPLAY, 'success');
  const returnedScreen = transitionScreen(resultScreen, 'menu');
  const returnedMenuCtx = recordingContext();
  renderScreen(returnedMenuCtx, {
    screen: returnedScreen,
    profile: createProfile(),
    menuBackgroundEnabled: false,
  }, { backgroundImage: image });
  assert.equal(returnedMenuCtx.drawnImages.length, 1, 'the menu image is drawn again after returning from a dive');

  for (const screen of [SCREEN_GAMEPLAY, SCREEN_EQUIPMENT, SCREEN_SETTINGS, SCREEN_RESULT, SCREEN_INSTRUCTIONS]) {
    const ctx = recordingContext();
    renderScreen(ctx, {
      screen,
      gameState: createDiveState(),
      profile: createProfile(),
      result: { outcome: 'BLACKOUT', fish: ['sardine'], totalMoney: 0 },
    }, { backgroundImage: image });
    assert.equal(ctx.drawnImages.length, 0, `${screen} must not draw the menu background`);
  }
});

test('AC-8.18: the lowercase menu background asset is a loadable full-screen image', () => {
  const path = new URL('../assets/elil_menu_bg_exciting_lowres.png', import.meta.url);
  assert.equal(MAIN_MENU_BACKGROUND_SRC, 'assets/elil_menu_bg_exciting_lowres.png');
  assert.equal(existsSync(path), true);
  assert.ok(statSync(path).size > 0, 'menu background asset must contain image data');
  const png = readFileSync(path);
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(png.readUInt32BE(16), CANVAS_WIDTH);
  assert.equal(png.readUInt32BE(20), CANVAS_HEIGHT);
  const menu = getMenuModel();
  assert.equal(menu.panel.x, 14);
  assert.equal(menu.panel.y, 10);
  assert.equal(menu.panel.width, 132);
  assert.equal(menu.panel.height, 196);
  const background = { complete: true, naturalWidth: CANVAS_WIDTH, naturalHeight: CANVAS_HEIGHT };
  const ctx = recordingContext();
  renderScreen(ctx, { screen: SCREEN_MAIN_MENU, profile: createProfile() }, { backgroundImage: background });
  assert.deepEqual(ctx.drawImageCalls[0], [background, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT]);
});

test('AC-8.19: screen text uses only the pixel font sizes and the dark one-pixel shadow', async () => {
  const loadEvents = [];
  class FakeFontFace {
    constructor(family, source) {
      assert.equal(family, 'PressStart2P');
      assert.equal(source, 'url("assets/fonts/PressStart2P.woff2")');
      loadEvents.push('created');
    }
    async load() { loadEvents.push('loaded'); return this; }
  }
  const fakeDocument = { fonts: { add: () => loadEvents.push('added') } };
  assert.equal(await loadPixelFont(fakeDocument, FakeFontFace), true);
  assert.deepEqual(loadEvents, ['created', 'loaded', 'added']);
  assert.equal(await loadPixelFont({}, null), false, 'headless contexts should use the fallback font');
  assert.equal(existsSync(new URL(`../${PIXEL_FONT_SRC}`, import.meta.url)), true);

  const ctx = recordingContext();
  const fonts = [];
  let font = '';
  let shadowColor = '';
  let shadowOffsetX = 0;
  let shadowOffsetY = 0;
  Object.defineProperties(ctx, {
    font: { get: () => font, set: (value) => { font = value; fonts.push(value); }, configurable: true },
    shadowColor: { get: () => shadowColor, set: (value) => { shadowColor = value; }, configurable: true },
    shadowOffsetX: { get: () => shadowOffsetX, set: (value) => { shadowOffsetX = value; }, configurable: true },
    shadowOffsetY: { get: () => shadowOffsetY, set: (value) => { shadowOffsetY = value; }, configurable: true },
  });
  renderScreen(ctx, { screen: SCREEN_MAIN_MENU, profile: createProfile() }, {
    backgroundImage: { complete: true, naturalWidth: 384, naturalHeight: 216 },
  });
  assert.ok(fonts.every((value) => /^(8|16|24)px PressStart2P,/.test(value)));
  assert.ok(fonts.some((value) => value.startsWith('24px ')));
  const screenStates = [
    { screen: SCREEN_EQUIPMENT, profile: createProfile() },
    { screen: SCREEN_SETTINGS },
    { screen: SCREEN_INSTRUCTIONS, instructionsPage: 3 },
    { screen: SCREEN_RESULT, result: { outcome: 'SUCCESS', fish: ['sardine'], profit: 5, totalMoney: 5 } },
    { screen: SCREEN_GAMEPLAY, gameState: { ...createDiveState(), oxygen: 100 } },
  ];
  for (const screenState of screenStates) {
    const screenFonts = [];
    const screenCtx = recordingContext();
    let screenFont = '';
    Object.defineProperty(screenCtx, 'font', {
      get: () => screenFont,
      set: (value) => { screenFont = value; screenFonts.push(value); },
      configurable: true,
    });
    renderScreen(screenCtx, screenState);
    assert.ok(screenFonts.every((value) => /^(8|16|24)px PressStart2P,/.test(value)), `${screenState.screen} uses allowed pixel font sizes`);
  }
  assert.equal(shadowColor, '#041a2b');
  assert.equal(shadowOffsetX, 1);
  assert.equal(shadowOffsetY, 1);
});

test('AC-8.20: menu buttons draw normal, hover and disabled 9-slice states', () => {
  const menu = getMenuModel();
  const enabled = menu.items.filter((item) => item.enabled);
  const disabled = menu.items.filter((item) => !item.enabled);
  assert.ok(enabled.every(({ rect }) => rect.width === 108 && rect.height === 18));
  assert.ok(disabled.every(({ rect }) => rect.width === 108 && rect.height === 14));
  assert.equal(MENU_NOTICE_DURATION, 1.5);
  const play = menu.items.find((item) => item.action === 'play');
  const assets = {
    panel: { complete: true, naturalWidth: 24, naturalHeight: 24 },
    button: { complete: true, naturalWidth: 16, naturalHeight: 16 },
    buttonHover: { complete: true, naturalWidth: 16, naturalHeight: 16 },
    buttonDisabled: { complete: true, naturalWidth: 16, naturalHeight: 16 },
  };
  const ctx = recordingContext();
  renderScreen(ctx, {
    screen: SCREEN_MAIN_MENU,
    profile: createProfile(),
    mouseX: play.rect.x + 1,
    mouseY: play.rect.y + 1,
    comingSoonNotice: 'Coming soon',
  }, {
    backgroundImage: { complete: true, naturalWidth: 384, naturalHeight: 216 },
    uiImages: assets,
  });
  assert.ok(ctx.drawnImages.includes(assets.panel));
  assert.ok(ctx.drawnImages.includes(assets.button));
  assert.ok(ctx.drawnImages.includes(assets.buttonHover));
  assert.ok(ctx.drawnImages.includes(assets.buttonDisabled));
  assert.ok(ctx.texts.includes('Coming soon'));
  for (const source of Object.values(UI_ASSET_SOURCES)) {
    assert.equal(existsSync(new URL(`../${source}`, import.meta.url)), true, `${source} should exist`);
  }
  assert.ok(isDisabledMenuButtonAt(menu.items.find((item) => !item.enabled).rect.x, menu.items.find((item) => !item.enabled).rect.y));
});

test('screen navigation can leave equipment, settings, instructions, and results for the menu', () => {
  assert.equal(transitionScreen(SCREEN_EQUIPMENT, 'back'), SCREEN_MAIN_MENU);
  assert.equal(transitionScreen(SCREEN_SETTINGS, 'back'), SCREEN_MAIN_MENU);
  assert.equal(transitionScreen(SCREEN_INSTRUCTIONS, 'back'), SCREEN_MAIN_MENU);
  assert.equal(transitionScreen(SCREEN_GAMEPLAY, 'success'), SCREEN_RESULT);
  assert.equal(transitionScreen(SCREEN_GAMEPLAY, 'blackout'), SCREEN_RESULT);
  assert.equal(transitionScreen(SCREEN_RESULT, 'menu'), SCREEN_MAIN_MENU);
  assert.equal(screenActionAt(SCREEN_SETTINGS, 192, 92, createProfile()), 'reset');
  assert.equal(screenActionAt(SCREEN_RESULT, 143, 158, createProfile()), 'again');
});

test('AC-8.12: How to Play opens at page 1 from the main menu', () => {
  const menu = getMenuModel();
  const howToPlay = menu.items.find((item) => item.action === 'howToPlay');
  assert.equal(screenActionAt(SCREEN_MAIN_MENU, howToPlay.rect.x, howToPlay.rect.y, createProfile()), 'howToPlay');
  assert.equal(getInstructionsModel(1).page, 1);
  assert.equal(transitionScreen(SCREEN_MAIN_MENU, 'howToPlay'), SCREEN_INSTRUCTIONS);
});

test('AC-8.13: Next and Back navigate all seven pages; Back on page 1 and Escape return to menu', () => {
  assert.equal(getInstructionsModel(1).pageCount, 7);
  for (let page = 1; page < 7; page += 1) {
    assert.equal(transitionScreen(SCREEN_INSTRUCTIONS, 'next', page), page + 1);
  }
  for (let page = 2; page <= 7; page += 1) {
    assert.equal(transitionScreen(SCREEN_INSTRUCTIONS, 'back', page), page - 1);
  }
  assert.equal(transitionScreen(SCREEN_INSTRUCTIONS, 'next', 7), 7);
  assert.equal(transitionScreen(SCREEN_INSTRUCTIONS, 'back', 1), SCREEN_MAIN_MENU);
  assert.equal(transitionScreen(SCREEN_INSTRUCTIONS, 'escape', 4), SCREEN_MAIN_MENU);
  const pageOne = getInstructionsModel(1);
  const pageTwo = getInstructionsModel(2);
  assert.equal(screenActionAt(SCREEN_INSTRUCTIONS, pageOne.nextRect.x, pageOne.nextRect.y, createProfile(), 1), 'next');
  assert.equal(screenActionAt(SCREEN_INSTRUCTIONS, 20, 190, createProfile(), 1), 'back');
  assert.equal(screenActionAt(SCREEN_INSTRUCTIONS, pageTwo.nextRect.x, pageTwo.nextRect.y, createProfile(), 2), 'next');
});

test('AC-8.14: the controls page lists all five inputs from section 6', () => {
  const controls = getInstructionsModel(2).lines.join(' ');
  for (const input of ['W A S D', 'Mouse', 'Left mouse button', 'Shift', 'E']) {
    assert.ok(controls.includes(input), `controls page should list ${input}`);
  }
});

test('AC-8.15: instruction numbers come from constants, including oxygen, range, and flee distances', () => {
  const allText = Array.from({ length: 7 }, (_, index) => getInstructionsModel(index + 1).lines.join(' ')).join(' ');
  for (const value of [OXYGEN_MAX_BASE, SPEAR_RANGE, FLEE_DIST_SMALL, FLEE_DIST_MEDIUM, FLEE_DIST_LARGE]) {
    assert.ok(allText.includes(String(value)), `instructions should display current constant ${value}`);
  }
  const breath = getInstructionsModel(3).lines.join(' ');
  assert.ok(breath.includes(String(OXYGEN_MAX_BASE)));
  const hunting = getInstructionsModel(5).lines.join(' ');
  assert.ok(hunting.includes(String(SPEAR_RANGE)));
  assert.ok(hunting.includes(String(FLEE_DIST_LARGE)));
});

function recordingContext() {
  const state = { drawnImages: [], drawImageCalls: [], fillRects: [], texts: [] };
  const context = new Proxy(state, {
    get(target, key) {
      if (key in target) return target[key];
      if (key === 'globalAlpha') return 1;
      if (key === 'drawImage') return (...args) => { target.drawnImages.push(args[0]); target.drawImageCalls.push(args); };
      if (key === 'fillText') return (text) => target.texts.push(text);
      if (key === 'fillRect') return function (...args) {
        target.fillRects.push({ alpha: context.globalAlpha ?? 1, style: context.fillStyle, args });
      };
      return () => {};
    },
    set(target, key, value) { target[key] = value; return true; },
  });
  return context;
}
