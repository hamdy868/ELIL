# ELIL

*ELIL means "the sea" in Amazigh.* A freediving spearfishing game for the browser, inspired by the sea of Zuwara, Libya.

**Play it:** https://hamdy868.github.io/ELIL/ (desktop browser, keyboard and mouse)

Dive on one breath, hunt fish among rocks and crevices, and decide when to go back up. Every second drains your breath, going down loads your ears, and the deeper water is dark: you only see what is close to you.

## How to play

| Input | Action |
|---|---|
| W A S D | Swim in all directions |
| Mouse | Aim |
| Left button (hold, then release) | Raise the speargun, then fire |
| Shift | Swim fast (uses more breath) |
| E | Equalize ear pressure (costs breath) |

- **Goal:** catch fish, reach the surface before your breath runs out, sell the catch, buy upgrades, dive deeper.
- **Breath:** the marker on the oxygen bar shows how much breath you need to get back. When the bar reaches it, go up.
- **Ears:** pressure builds as you descend, fastest near the surface. Press E in time, or you will be slowed by pain and finally unable to dive deeper.
- **Blackout:** if your breath reaches zero you lose the catch of that dive, but keep your money and upgrades.
- The **How to Play** screen in the main menu explains everything in the game.

## Run it locally

Requirements: Node.js 18 or newer.

```
npm test          # runs the automated tests
npx serve         # then open the printed address
```

The game uses ES modules, so open it through a local server (for example `npx serve` or the Live Server extension), not by double-clicking `index.html`.

## How it was built: Spec-Driven Development

The game was built from a written specification, not from code first.

| File | Role |
|---|---|
| `spec.md` | The source of truth. 12 sections and 104 acceptance criteria, each with an ID (for example `AC-2.1`). Every rule is tagged `[SOURCE]` (backed by scientific references) or `[GAMEPLAY]` (our design choice, tuned by playtesting) |
| `tasks.md` | The implementation plan: small tasks, each tied to the spec sections and acceptance criteria it covers |
| `AGENTS.md` | The rules the coding agent follows: read the spec, write failing tests first, never edit the spec, keep every number in `src/constants.js` |
| `docs/trace.md` | One line per finished task: task, acceptance criteria covered, what changed |
| `tests/` | Automated tests, named after the acceptance criteria they prove |

**The loop for every task:** read the spec section, write failing tests named after the acceptance criteria, implement the minimum code, run all tests, record the task in `docs/trace.md`.

Game rules (oxygen, ear pressure, hunting, fish, economy) live in pure modules with no screen access, so they are tested without a browser.

## Playtesting corrected the spec

Playing the game found gaps in the spec. Each time, the spec was fixed first, then the tests, then the code.

| Found by playing | Fix in the spec | Criteria |
|---|---|---|
| Rocks floated in open water | Rocks must rest on the seabed | AC-5.10, 5.11 |
| The dive ended the moment it started (it begins at depth 0) | The dive can only end after the diver has been deeper than 1 m | AC-5.12 |
| Large fish could never be caught at the starting range (they fled from farther than the range) | Crevice groupers retreat only at 3 m | AC-4.9 to 4.11 |
| Jellyfish fled from the diver and left the water | Jellyfish never flee and every creature stays in the water | AC-4.12, 4.13 |
| Fish visibility depended on the diver's depth instead of the fish's own depth | Visibility depends on the creature's depth | AC-5.15, 5.16 |
| The menu background disappeared after the first dive | It is drawn every time the main menu is shown | AC-8.16 |
| Moray eels made the dive frustrating | Removed from the game | AC-4.4 removed |

## Science behind the rules

Ear pressure, ascent blackout and fish wariness are based on diving medicine and marine biology references (DAN, peer-reviewed studies). The list of sources is in section 11 of `spec.md`, and numbers that are only game design are tagged `[GAMEPLAY]`.

## Project structure

```
index.html          entry page
src/                game rules and rendering (constants.js holds every tunable number)
tests/              automated tests
assets/             sprites, tiles, UI art, font
docs/trace.md       task log
spec.md  tasks.md  AGENTS.md
```

## Later (not in this version)

Polespear, zone caution (fish get warier where you hunt a lot), random terrain, buoyancy, more zones, a fish collection, achievements, sound, Arabic interface.

## Credits

- Pixel art sprites and tiles were generated with AI and processed to the game's palette and size. The menu background is built from the author's own photograph.
- Font: Press Start 2P, licensed under the SIL Open Font License (see `assets/fonts/`).
- Design, specification and code by the author, with a coding agent working from the specification.
