T01 | AC-8.11 | Project setup: 384x216 pixelated canvas, fixed-timestep loop, seeded RNG, constants, and node --test
T02 | AC-6.1, AC-6.2, AC-6.3, AC-6.4, AC-6.6, AC-6.7, AC-6.8, AC-5.3 | Movement and physics: pure physics step, WASD/Shift/mouse input, placeholder circle diver, smoothed 30 m camera, surface and 40 m seabed bounds
T03 | AC-5.1, AC-5.2, AC-5.3, AC-5.8 | World, rocks, and collision: sloped seabed 15-40 m, 20 circle rocks, zoneAt, substepped sliding collision, and terrain rendering
T03b | AC-5.10, AC-5.11 | Fix rock placement: seabed-computed rock formations, pure rock validator, and rocks drawn before seabed
T04 | AC-1.1..1.11, AC-5.6, AC-5.12, AC-8.1, AC-8.2 | Oxygen and dive end: pure oxygen rules, dive state machine (DIVING/SUCCESS/BLACKOUT), HUD oxygen bar with flashing ascent marker, and temporary Enter restart
T05 | AC-2.1 to 2.11, 6.5, 8.3 to 8.5 | Ear pressure, E key, HUD
T06 | AC-3.1 to 3.6 | Hunting: hold-to-raise firing, reload, straight arrows, rock and range collision, dummy fish and HUD
T07 | AC-3.7 to 3.11, AC-4.1, AC-4.6 | Fish: generic flee states, sardine school, seabream near rocks, seeded shallow spawns, fish rendering
T08a | AC-4.2, AC-4.8 (retreated grouper), AC-5.7, AC-5.9 (deep groupers only), AC-5.13, AC-5.14 | Crevices, seeded hide slots, grouper retreat/emergence, moray markers, and terrain validator
T10a | AC-5.4, AC-5.5, AC-5.15, AC-5.16, AC-8.6, AC-8.7 | Light, darkness, creature visibility, and low-oxygen edge darkening
T08c | AC-4.9, AC-4.10, AC-4.11, AC-5.17 | Grouper retreat threshold, crevice line of sight, and fixed layout variety
T11 | AC-4.5, AC-7.1 to AC-7.8 | Economy, upgrade purchases, profile storage fallback, successful dive sales, and temporary result controls
T12 | AC-8.8, AC-8.9, AC-8.10, AC-8.16 | Main menu, equipment/settings, result screens, navigation, and menu-only background image
T12b | AC-8.12 to AC-8.15 | Add seven-page How to Play instructions with constants-driven values and navigation
T13 | AC-8.3, AC-8.4, AC-8.5, AC-8.7, AC-8.10 | Add ear, low-oxygen, blackout, and hazard-hit visual effects
T10b | Spec 5.4 (parallax; no dedicated AC row) | Add far, mid, and near placeholder scenery layers
T14 | AC-4.6, AC-4.8, AC-6.7, AC-8.1 | Add sprite animation, facing, textures, and shallow seagrass rendering
T09 | AC-4.3, AC-4.7, AC-4.8 (jellyfish), AC-5.9 (jellyfish and dentex spawns) | Add jellyfish contact hazard, seeded jellyfish and dentex spawns, and dentex behavior
T18 | AC-4.3, AC-4.8, AC-4.12, AC-4.13, AC-5.7, AC-5.9, AC-5.18, AC-8.17 | Remove moray and placeholder scenery; update creature populations, water bounds, backdrop, and catch feedback
T19 | AC-5.15, AC-5.16, AC-5.18 | Use creature-depth visibility and replace the gameplay backdrop with solid water color
T17 | AC-8.18, AC-8.19, AC-8.20, AC-8.21 (AC-8.8–AC-8.16 retained) | Polish screens with pixel font, nine-slice UI, menu states, and HUD labels
T20 | AC-5.18 to AC-5.22 | Add depth-anchored water and sky, surface effects, boat, and isolated cosmetic particles

T21 | AC-8.16 | Draw the menu background whenever the main menu is current