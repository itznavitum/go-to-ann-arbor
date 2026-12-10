# IMPLEMENT: big-house-game-day

feature: big-house-game-day
design_doc_path: docs/designs/big-house-game-day.md
goldfish_path: docs/egm/big-house-game-day/GOLDFISH.md
goldfish_round_used: 4
human_review_gate: skipped-solo
start_date: 2026-12-10
status: in-progress

Build producers before consumers: pure geometry/rules with isolated tests, then visuals/crowd/audio, coordinator, and city/input integration. The user explicitly requested an expedited functional implementation after the design review; no further perfection-oriented loops.

## Files touched

| path | change | status |
|---|---|---|
| Web/js/stadium-space.js | Enumerated design responsibility | planned |
| Web/js/football-plays.js | Enumerated design responsibility | planned |
| Web/js/football-sim.js | Enumerated design responsibility | planned |
| Web/js/stadium-actors.js | Enumerated design responsibility | planned |
| Web/js/stadium-crowd.js | Enumerated design responsibility | planned |
| Web/js/stadium-event.js | Enumerated design responsibility | planned |
| Web/js/stadium-ui.js | Enumerated design responsibility | planned |
| Web/js/stadium-audio.js | Enumerated design responsibility | planned |
| Web/js/main.js | Enumerated design responsibility | planned |
| Web/js/landmarks.js | Enumerated design responsibility | planned |
| Web/js/controllers.js | Enumerated design responsibility | planned |
| Web/js/gamepad-controls.js | Enumerated design responsibility | planned |
| Web/js/audio-system.js | Enumerated design responsibility | planned |
| Web/js/wanted.js | Enumerated design responsibility | planned |
| Web/js/traffic.js | Enumerated design responsibility | planned |
| Web/index.html | Enumerated design responsibility | planned |
| Web/css/style.css | Enumerated design responsibility | planned |
| tests/football-sim.test.mjs | Enumerated design responsibility | planned |
| tests/stadium-space.test.mjs | Enumerated design responsibility | planned |
| tests/stadium-event.test.mjs | Enumerated design responsibility | planned |
| tests/stadium-wanted.test.mjs | Enumerated design responsibility | planned |

## Drift

- date: 2026-12-10
- type: wrong-mechanism
- description: Bespoke formant synthesis and a human listening gate would block an expedited working version.
- proposed resolution: Use platform synthetic speech with local voice preference and bounded captions/queues, retaining shared Web Audio crowd mixing.
- resolved: doc edited in place at docs/designs/big-house-game-day.md, expedited disposition authorized by the user's direction.

## Verification

Pending staged implementation checks. Human review gate was skipped (solo mode). Proceeding under your sole judgment.
