# ELIL art assets (pixel art, transparent PNG)

All sprites face RIGHT. Flip horizontally when the creature moves left. Draw with image smoothing disabled.
Strips hold frames side by side, left to right. Frame width = file width / number of frames.

| File | Frames | Frame size (px) | Notes |
|---|---|---|---|
| diver_swim.png | 2 | 44 x 20 | fins up, fins down. Aiming reuses this sprite (rotate toward the mouse) and draws the speargun in code |
| sardine.png | 2 | 14 x 5 | school fish |
| seabream.png | 2 | 20 x 9 | |
| grouper.png | 2 | 30 x 19 | |
| dentex.png | 2 | 30 x 17 | |
| jellyfish.png | 2 | 14 x 16 | bell pulse |
| rock_tile.png | tile | 64 x 64 | seamless. 64 px = 5 m. Fill the rock circles with it (clip to the circles) |
| sand_tile.png | tile | 64 x 64 | seamless. Use for the seabed fill |
| seagrass.png | 1 | 258 x 52 | the bottom edge is cut flat: draw it BEFORE the seabed fill so the base is hidden. Scatter instances along the seabed in the shallow zone |

Scale: the game draws 12.8 px per meter. These sizes replace the placeholder sizes. Hit radii in the code do not change.
| ui_panel.png | 9-slice | 24 x 24, border 6 | menu and result panels |
| ui_button.png | 9-slice | 16 x 16, border 3 | normal button |
| ui_button_hover.png | 9-slice | 16 x 16, border 3 | mouse over |
| ui_button_disabled.png | 9-slice | 16 x 16, border 3 | disabled button |
| fonts/PressStart2P.woff2 | font | sizes 8, 16, 24 only | load with the FontFace API. License: fonts/PressStart2P-LICENSE.txt (OFL) |

There is no moray in the game. The old `moray.png` was deleted: remove any code that loads it.
| boat.png | 1 | 80 x 22 | rowboat at the surface. Draw it at BOAT_X with its lowest 4 px below the surface line |
| elil_menu_bg_exciting_lowres.png | background | 384 x 216 | main menu only. This is the real image (about 50 KB). A 0-byte or tiny placeholder copy must be replaced by it |
