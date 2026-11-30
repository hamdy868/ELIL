// Tunable game constants. Names must match spec.md exactly.

// Rendering & simulation (Spec 0.4, 8.1)
export const CANVAS_WIDTH = 384;
export const CANVAS_HEIGHT = 216;
export const FIXED_DT = 1 / 60;
export const PIXELS_PER_METER = 12.8;
export const BOAT_SOURCE = 'assets/boat.png';
export const BOAT_FALLBACK_COLOR = '#8b5a2b';

// Sprite assets, animation, and draw dimensions (Spec 8.1, 8.5)
export const SPRITE_ASSET_SOURCES = {
  diver: 'assets/diver_swim.png',
  sardine: 'assets/sardine.png',
  seabream: 'assets/seabream.png',
  grouper: 'assets/grouper.png',
  dentex: 'assets/dentex.png',
  jellyfish: 'assets/jellyfish.png',
  rockTile: 'assets/rock_tile.png',
  sandTile: 'assets/sand_tile.png',
  seagrass: 'assets/seagrass.png',
  boat: BOAT_SOURCE,
};
export const DIVER_FRAME_COUNT = 2;
export const FISH_FRAME_COUNT = 2;
export const CREATURE_FRAME_COUNT = 2;
export const DIVER_ANIMATION_FPS = 4;
export const DIVER_FAST_ANIMATION_FPS = 8;
export const FISH_ANIMATION_FPS = 4;
export const CREATURE_ANIMATION_FPS = 4;
export const DIVER_FRAME_WIDTH_PX = 44;
export const DIVER_FRAME_HEIGHT_PX = 20;
export const SARDINE_FRAME_WIDTH_PX = 14;
export const SARDINE_FRAME_HEIGHT_PX = 5;
export const SEABREAM_FRAME_WIDTH_PX = 20;
export const SEABREAM_FRAME_HEIGHT_PX = 9;
export const GROUPER_FRAME_WIDTH_PX = 30;
export const GROUPER_FRAME_HEIGHT_PX = 19;
export const DENTEX_FRAME_WIDTH_PX = 30;
export const DENTEX_FRAME_HEIGHT_PX = 17;
export const JELLYFISH_FRAME_WIDTH_PX = 14;
export const JELLYFISH_FRAME_HEIGHT_PX = 16;
export const SPRITE_TILE_SIZE_PX = 64;
export const SPEARGUN_LINE_LENGTH_PX = 18;
export const SPEARGUN_LINE_WIDTH_PX = 2;
export const SPEARGUN_LINE_COLOR = '#d6dce4';
export const SEAGRASS_DRAW_WIDTH_PX = 129;
export const SEAGRASS_DRAW_HEIGHT_PX = 26;
export const SEAGRASS_WORLD_X = [1, 10, 19];
export const WATER_SURFACE_COLOR = '#1798C0';
export const WATER_COLOR = '#0C3559';
export const WATER_BAND_COUNT = 6;
export const WATER_BAND_MAX_DEPTH = 15;
export const WATER_BAND_COLORS = [
  WATER_SURFACE_COLOR,
  '#1684B0',
  '#1473A0',
  '#12638A',
  '#104A6B',
  WATER_COLOR,
];
export const SKY_VIEW_METERS = 3;
export const SKY_BAND_COUNT = 3;
export const SKY_BAND_COLORS = ['#6FD0E0', '#88DDE1', '#A8E9E3'];
export const SEA_FOAM_COLOR = '#A8E9E3';
export const WATER_SURFACE_LINE_HEIGHT_PX = 2;
export const WATER_SURFACE_WAVE_SHIFT_SECONDS = 0.5;
export const WATER_SURFACE_WAVE_SEGMENT_WIDTH_PX = 4;
export const WATER_SURFACE_WAVE_PATTERN = [0, 1, 0, -1];
export const LIGHT_RAY_COUNT = 5;
export const LIGHT_RAY_MAX_DEPTH = 15;
export const LIGHT_RAY_SWAY_PERIOD_SECONDS = 8;
export const LIGHT_RAY_SWAY_AMPLITUDE_PX = 8;
export const LIGHT_RAY_WIDTH_PX = 24;
export const LIGHT_RAY_SLOPE_PX_PER_METER = 0.4;
export const LIGHT_RAY_ALPHA_LEVELS = [0.12, 0.08, 0.04];
export const LIGHT_RAY_COLOR = '#A8E9E3';
export const BOAT_WIDTH_PX = 80;
export const BOAT_HEIGHT_PX = 22;
export const BOAT_BOTTOM_BELOW_SURFACE_PX = 4;
export const BOAT_BOB_AMPLITUDE_PX = 1;
export const BOAT_BOB_PERIOD_SECONDS = 3;
export const MARINE_SNOW_COUNT = 40;
export const MARINE_SNOW_COLOR = '#A8E9E3';
export const MARINE_SNOW_SIZE_PX = 1;
export const MARINE_SNOW_CAMERA_SPEED_MULT = 0.5;
export const MARINE_SNOW_RISE_SPEED_PX_PER_SECOND = 0.35;
export const COSMETIC_RNG_SEED = 19417;
export const BUBBLE_COLOR = '#A8E9E3';
export const BUBBLE_PERIOD_SECONDS = 1;
export const BUBBLE_ACTIVE_DURATION_SECONDS = 0.5;
export const BUBBLE_RISE_SPEED_PX_PER_SECOND = 7;
export const BUBBLE_RADIUS_PX = 2;

// World bounds and zones (Spec 5, 5.1)
export const WORLD_WIDTH = 120;
export const WORLD_DEPTH = 40;
export const BOAT_X = 60;
export const SHALLOW_DEPTH = 15;
export const ZONE_SHALLOW = 'SHALLOW';
export const ZONE_DEEP = 'DEEP';

// Fixed terrain data (Spec 5.1, 5.2)
export const SEABED_PROFILE = [
  [0, 15],
  [20, 16],
  [40, 19],
  [60, 23],
  [80, 29],
  [100, 35],
  [120, 40],
];

export const ROCK_EMBED_FRACTION = 0.25;
export const ROCK_STACK_OVERLAP_FRACTION = 0.15;
export const ROCK_MAX_GAP_BASE = 0.1;
export const ROCK_MAX_GAP_RADIUS_FACTOR = 0.05;
export const ROCK_MAX_EMBED_FACTOR = 0.5;
export const ROCK_MIN_TOP_DEPTH = 1;

// Rock formations defined by x and radius only (y is computed from seabed / support)
export const ROCK_FORMATIONS = [
  [
    { x: 7, radius: 2.2 },
    { x: 10.5, radius: 2.0 },
    { x: 8.8, radius: 1.5, support: 0 },
  ],
  [
    { x: 18, radius: 2.1 },
    { x: 19.2, radius: 1.4, support: 0 },
  ],
];

// Movement physics (Spec 6.1)
export const SPEED_NORMAL = 2.0;
export const SPEED_FAST = 3.2;
export const ACCEL_NORMAL = 4.0;
export const ACCEL_FAST = 6.4;
export const DECEL_RATE = 1.5;
export const DIVE_START_VY = 1.0;

// Diver collision & look (Spec 6.2, 6.3)
export const DIVER_RADIUS = 0.4;
export const COLLISION_MAX_STEP_DIST = 0.15;
export const COLLISION_ITERATIONS = 3;
export const DIVER_MAX_TILT_RAD = Math.PI / 4;
export const FIN_SWAY_RATE = 6.0;

// Camera (Spec 6.3)
export const CAMERA_WIDTH = CANVAS_WIDTH / PIXELS_PER_METER;
export const CAMERA_HEIGHT = CANVAS_HEIGHT / PIXELS_PER_METER;
export const CAMERA_SMOOTHING = 8.0;
export const CAMERA_MIN_Y = -SKY_VIEW_METERS;

// Light and visibility (Spec 5.3)
export const LIGHT_RADIUS = 5;
export const LIGHT_RADIUS_LEVEL_1 = 6.5;
export const LIGHT_RADIUS_LEVEL_2 = 8;
export const FLASHLIGHT_BASE_LEVEL = 0;
export const FLASHLIGHT_LEVEL_1 = 1;
export const FLASHLIGHT_LEVEL_2 = 2;
export const CREATURE_HIDE_DEPTH = 15;
export const DARKNESS_AT_SURFACE = 0;
export const DARKNESS_AT_SHALLOW_DEPTH = 0.6;
export const DARKNESS_AT_WORLD_DEPTH = 0.85;
export const LIGHT_EDGE_STEPS = 3;
export const LIGHT_EDGE_WIDTH = 1;
export const LOW_OXYGEN_THRESHOLD = 0.2;
export const LOW_OXYGEN_EDGE_WIDTH_PX = 8;
export const LOW_OXYGEN_EDGE_ALPHA_MAX = 1;

// Oxygen (Spec 1, 1.1)
export const OXYGEN_MAX_BASE = 100;
export const MOVE_IDLE = 0.7;
export const MOVE_SWIM = 1.0;
export const MOVE_FAST = 1.8;
export const WEIGHT_PER_FISH = 0.03;
export const EQUALIZE_COST = 5;
export const SHOT_COST = 1;
export const SPEAR_RANGE = 6;
export const RELOAD_TIME = 1.5;
export const ARROW_SPEED = 18;
export const FLEE_DIST_SMALL = 2.5;
export const FLEE_DIST_MEDIUM = 4;
export const FLEE_DIST_LARGE = 5.5;
export const AIMING_FLEE_MULT = 1.3;
export const RETURN_TO_ROAM_DELAY = 3;
export const DENTEX_FLEE_SPEED_MULT = 1.5;
export const DENTEX_HOME_RADIUS = 15;
export const DENTEX_ORBIT_RADIUS = 10;
export const DENTEX_ORBIT_ANGULAR_SPEED = 0.2;
export const DENTEX_STILL_SPEED = 0.3;
export const DENTEX_STILL_TIME = 1.5;
export const JELLYFISH_OXYGEN_COST = 8;
export const JELLYFISH_SLOW_MULT = 0.5;
export const JELLYFISH_SLOW_DURATION = 2;
export const JELLYFISH_DRIFT_SPEED = 0.1;
export const JELLYFISH_BOB_AMPLITUDE = 0.25;
export const JELLYFISH_BOB_ANGULAR_SPEED = 1;
export const JELLYFISH_HOME_RADIUS = 4;
export const SHALLOW_JELLYFISH_COUNT = 2;
export const DEEP_JELLYFISH_COUNT = 1;
export const DEEP_DENTEX_COUNT = 4;
export const DEEP_SEABREAM_COUNT = 6;
export const SHALLOW_SARDINE_SCHOOL_COUNT = 2;
export const DEEP_SARDINE_SCHOOL_COUNT = 1;
export const CREATURE_MIN_DEPTH = 0.5;
export const JELLYFISH_MIN_DEPTH = 2;
export const JELLYFISH_MAX_DEPTH = 13;
export const DEEP_CREATURE_MIN_DEPTH = 17;
export const DEEP_CREATURE_SEABED_CLEARANCE = 2;
export const CREATURE_SPAWN_EDGE_MARGIN = 2;
export const CREATURE_SPAWN_ATTEMPTS = 100;
export const SARDINE_SCHOOL_SIZE = 12;
export const SARDINE_HIT_RADIUS = 0.2;
export const SEABREAM_HIT_RADIUS = 0.4;
export const SEABREAM_ROAM_RADIUS = 3;
export const SARDINE_FLEE_SPEED_MULT = 1.4;
export const SEABREAM_FLEE_SPEED_MULT = 1.1;
export const GENERIC_FISH_FLEE_SPEED_MULT = 1;
export const SARDINE_DRAW_SIZE_PX = 5;
export const SEABREAM_DRAW_SIZE_PX = 10;
export const SHALLOW_FISH_MIN_DEPTH = 2;
export const SHALLOW_FISH_MAX_DEPTH = 13;
export const SHALLOW_SEABREAM_COUNT = 8;
export const CREVICE_COUNT_DEEP = 8;
export const CREVICE_DEPTH = 3.0;
export const CREVICE_MIN_WIDTH = 1.2;
export const CREVICE_MAX_WIDTH = 2.5;
export const CREVICE_LAYOUTS = [
  { x: 48, width: 1.2, wallHeight: 2 },
  { x: 55.5, width: 1.4, wallHeight: 3 },
  { x: 66, width: 1.6, wallHeight: 4 },
  { x: 75, width: 1.8, wallHeight: 2 },
  { x: 84, width: 2.0, wallHeight: 3 },
  { x: 93, width: 2.2, wallHeight: 4 },
  { x: 102, width: 2.4, wallHeight: 2 },
  { x: 111, width: 2.5, wallHeight: 4 },
];
export const CREVICE_ROCK_RADIUS = 1.2;
export const GROUPER_SLOT_PROBABILITY = 0.7;
export const GROUPER_FRONT_OFFSET = 0.8;
export const GROUPER_BACK_OFFSET = 2.4;
export const GROUPER_RETREAT_DIST = 3.0;
export const GROUPER_EMERGE_DISTANCE = 8;
export const GROUPER_EMERGE_TIME = 4;
export const GROUPER_FLEE_SPEED_MULT = 0.8;
export const GROUPER_VALUE = 80;
export const SARDINE_VALUE = 5;
export const SEABREAM_VALUE = 20;
export const DENTEX_VALUE = 120;
export const GROUPER_DRAW_SIZE_PX = 20;
export const CREVICE_SIDE_WALL_STACK_OFFSET = (CREVICE_DEPTH + 2 * DIVER_RADIUS) / 2;
export const CREVICE_VALIDATION_EPSILON = 1e-9;
export const FISH_ROAM_SPEED = 0.3;
export const SARDINE_SCHOOL_SPREAD = 0.5;
export const GENERIC_FISH_HIT_RADIUS = 0.4;
export const FISH_DEFAULT_SEED = 1;
export const CATCH_FEEDBACK_DURATION = 1;
export const CATCH_FEEDBACK_RISE_SPEED = 0.8;
export const CATCH_FEEDBACK_START_HEIGHT = 1;
export const ASCENT_RISK_DEPTH = 10;
export const ASCENT_RISK_MULT = 1.5;
export const ASCENT_SPEED = 1.5;
export const ASCENT_SAFETY = 1.25;

// Economy and upgrade tables (Spec 7, 7.1)
export const LUNG_UPGRADE_VALUES = [OXYGEN_MAX_BASE, 125, 155];
export const LUNG_UPGRADE_PRICES = [100, 250];
export const RANGE_UPGRADE_VALUES = [SPEAR_RANGE, 7, 8];
export const RANGE_UPGRADE_PRICES = [120, 300];
export const LIGHT_UPGRADE_VALUES = [LIGHT_RADIUS, 6.5, 8];
export const LIGHT_UPGRADE_PRICES = [80, 200];
export const NET_UPGRADE_VALUES = [WEIGHT_PER_FISH, 0.02, 0.01];
export const NET_UPGRADE_PRICES = [80, 200];
export const UPGRADE_KEYS = ['lung', 'range', 'light', 'net'];
export const PROFILE_STORAGE_KEY = 'elil.profile';

// Pixel UI assets and typography (Spec 8.7)
export const UI_ASSET_SOURCES = {
  panel: 'assets/ui_panel.png',
  button: 'assets/ui_button.png',
  buttonHover: 'assets/ui_button_hover.png',
  buttonDisabled: 'assets/ui_button_disabled.png',
};
export const PIXEL_FONT_SRC = 'assets/fonts/PressStart2P.woff2';
export const PIXEL_FONT_FAMILY = 'PressStart2P';
export const PIXEL_FONT_SIZE_SMALL = 8;
export const PIXEL_FONT_SIZE_MEDIUM = 16;
export const PIXEL_FONT_SIZE_LARGE = 24;
export const PIXEL_TEXT_SHADOW_COLOR = '#041a2b';
export const PIXEL_TEXT_SHADOW_OFFSET = 1;
export const PIXEL_TEXT_SHADOW_BLUR = 0;
export const NINE_SLICE_BORDER_PANEL = 6;
export const NINE_SLICE_BORDER_BUTTON = 3;
export const UI_PALETTE_DEEP_OCEAN = '#062B46';
export const UI_PALETTE_OCEAN_BLUE = '#087EAA';
export const UI_PALETTE_AQUA = '#16C8D5';
export const UI_PALETTE_SEA_FOAM = '#A8E9E3';
export const UI_PALETTE_GOLD = '#D4A017';
export const UI_DISABLED_TEXT_COLOR = '#a9adb2';
export const UI_PANEL_FALLBACK_ALPHA = 0.9;
export const MENU_NOTICE_DURATION = 1.5;

// Screen names and layout (Spec 8.4)
export const SCREEN_MAIN_MENU = 'MAIN_MENU';
export const SCREEN_GAMEPLAY = 'GAMEPLAY';
export const SCREEN_EQUIPMENT = 'EQUIPMENT';
export const SCREEN_INSTRUCTIONS = 'INSTRUCTIONS';
export const SCREEN_SETTINGS = 'SETTINGS';
export const SCREEN_RESULT = 'RESULT';
export const MAIN_MENU_BACKGROUND_SRC = 'assets/elil_menu_bg_exciting_lowres.png';
export const MENU_PANEL_X = 14;
export const MENU_PANEL_Y = 10;
export const MENU_PANEL_WIDTH = 132;
export const MENU_PANEL_HEIGHT = 196;
export const MENU_BUTTON_X = 26;
export const MENU_BUTTON_Y = 62;
export const MENU_BUTTON_WIDTH = 108;
export const MENU_BUTTON_HEIGHT = 18;
export const MENU_BUTTON_STEP = 20;
export const MENU_DISABLED_BUTTON_Y = 145;
export const MENU_DISABLED_BUTTON_HEIGHT = 14;
export const MENU_DISABLED_BUTTON_STEP = 18;
export const MENU_TITLE_Y = 39;
export const MENU_TAGLINE_Y = 53;
export const MENU_NOTICE_Y = 202;
export const MENU_HINT_OFFSET = 10;
export const MENU_TITLE_FONT_PX = PIXEL_FONT_SIZE_LARGE;
export const MENU_ITEM_FONT_PX = PIXEL_FONT_SIZE_SMALL;
export const EQUIPMENT_CARD_LEFT_X = 30;
export const EQUIPMENT_CARD_RIGHT_X = 198;
export const EQUIPMENT_CARD_TOP_Y = 48;
export const EQUIPMENT_CARD_BOTTOM_Y = 108;
export const EQUIPMENT_CARD_WIDTH = 156;
export const EQUIPMENT_CARD_HEIGHT = 52;
export const EQUIPMENT_CARD_INSET = 6;
export const EQUIPMENT_GRID_COLUMNS = 2;
export const EQUIPMENT_GRID_ROW_SPLIT = 2;
export const SCREEN_BACK_BUTTON_X = 12;
export const SCREEN_BACK_BUTTON_Y = 184;
export const SCREEN_BACK_BUTTON_WIDTH = 72;
export const SCREEN_BUTTON_HEIGHT = 18;
export const EQUIPMENT_MONEY_Y = 30;
export const EQUIPMENT_TITLE_Y = 15;
export const EQUIPMENT_CARD_TEXT_INSET = 6;
export const EQUIPMENT_CARD_TITLE_OFFSET = 12;
export const EQUIPMENT_CARD_LEVEL_OFFSET = 27;
export const EQUIPMENT_CARD_PRICE_OFFSET = 42;
export const SETTINGS_RESET_Y = 92;
export const SETTINGS_TITLE_Y = 42;
export const SETTINGS_RESET_WIDTH = 160;
export const SETTINGS_RESET_HEIGHT = 24;
export const RESULT_BUTTON_COUNT = 2;
export const MENU_DISABLED_HINT = 'Coming soon';
export const RESULT_TITLE_Y = 62;
export const RESULT_DETAILS_Y = 91;
export const RESULT_MONEY_Y = 109;
export const RESULT_BUTTON_Y = 158;
export const RESULT_BUTTON_WIDTH = 116;
export const RESULT_BUTTON_GAP = 16;
export const SCREEN_PANEL_X = 14;
export const SCREEN_PANEL_Y = 10;
export const SCREEN_PANEL_WIDTH = 356;
export const SCREEN_PANEL_HEIGHT = 196;
export const RESULT_PROFIT_LINE_OFFSET = -8;
export const RESULT_MONEY_LINE_OFFSET = 4;
export const RESULT_TITLE = 'Dive complete';
export const RESULT_BLACKOUT_TITLE = 'You blacked out – catch lost';
export const INSTRUCTIONS_TITLE_Y = 38;
export const INSTRUCTIONS_TEXT_Y = 67;
export const INSTRUCTIONS_LINE_GAP = 14;
export const INSTRUCTIONS_PAGE_COUNT = 7;
export const INSTRUCTIONS_PAGE_LABEL_Y = 176;
export const INSTRUCTIONS_NEXT_X = 300;
export const INSTRUCTIONS_NEXT_WIDTH = 72;
export const SCREEN_TITLE_FONT_PX = PIXEL_FONT_SIZE_MEDIUM;
export const SCREEN_TEXT_FONT_PX = PIXEL_FONT_SIZE_SMALL;
export const SCREEN_BUTTON_LABEL_OFFSET = 3;
export const INSTRUCTIONS_BODY_MAX_CHARS = 40;

// Dive state machine (Spec 5.6)
export const DIVE_ARM_DEPTH = 1.0;
export const DIVE_PHASE_DIVING = 'DIVING';
export const DIVE_PHASE_SUCCESS = 'SUCCESS';
export const DIVE_PHASE_BLACKOUT = 'BLACKOUT';

// HUD layout & timing (Spec 8.2)
export const HUD_OXYGEN_LABEL_X = 8;
export const HUD_OXYGEN_LABEL_Y = 15;
export const OXYGEN_BAR_X = 24;
export const OXYGEN_BAR_Y = 8;
export const OXYGEN_BAR_WIDTH = 80;
export const OXYGEN_BAR_HEIGHT = 8;
export const HUD_FONT_PX = PIXEL_FONT_SIZE_SMALL;
export const HUD_EARS_LABEL_X = 268;
export const HUD_EARS_LABEL_Y = 15;
export const EAR_INDICATOR_X = 310;
export const EAR_INDICATOR_SIZE = 8;
export const HUD_DEPTH_RIGHT_INSET = 8;
export const HUD_CATCH_X = 8;
export const HUD_CATCH_BOTTOM_INSET = 8;
export const OXYGEN_FLASH_HZ = 4;

// Ear pressure (Spec 2, 8.2, 8.3)
export const EAR_DEBT_MAX = 100;
export const EAR_BASE_RATE = 8;
export const EAR_PRESSURE_SCALE_DEPTH = 10;
export const FAST_DESCENT_MULT = 1.5;
export const FAST_DESCENT_SPEED = 2.0;
export const EQUALIZE_REDUCTION = 40;
export const ASCENT_DEBT_RELIEF = 10;
export const PAIN_SPEED_MULT = 0.7;

export const EAR_WARNING_THRESHOLD = 40;
export const EAR_PAIN_THRESHOLD = 70;
export const EAR_INJURED_THRESHOLD = 100;
export const EAR_STAGE_NORMAL = 'NORMAL';
export const EAR_STAGE_WARNING = 'WARNING';
export const EAR_STAGE_PAIN = 'PAIN';
export const EAR_STAGE_INJURED = 'INJURED';
export const EAR_PULSE_HZ = 2;
export const EAR_EDGE_WIDTH_PX = 4;
export const EAR_INJURY_MESSAGE = 'Ears injured – cannot dive deeper';
export const PAIN_SWAY_AMPLITUDE_PX = 1.5;
export const PAIN_SWAY_HZ = 1;
export const BLACKOUT_FADE_DURATION = 0.8;
export const HIT_FLASH_DURATION = 0.18;
export const HIT_FLASH_MAX_ALPHA = 0.45;
