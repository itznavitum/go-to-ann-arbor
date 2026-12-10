# IMPLEMENT: big-house-game-day

feature: big-house-game-day
design_doc_path: docs/designs/big-house-game-day.md
goldfish_path: docs/egm/big-house-game-day/GOLDFISH.md
goldfish_round_used: 4
human_review_gate: skipped-solo
start_date: 2026-12-10
status: complete
end_date: 2026-12-10
next_step: /mean-review

Build producers before consumers: pure geometry/rules with isolated tests, then visuals/crowd/audio, coordinator, and city/input integration. The user explicitly requested an expedited functional implementation after the design review; no further perfection-oriented loops.

## Files touched

| path | change | status |
|---|---|---|
| Web/js/stadium-space.js | Implemented modular responsibility | done |
| Web/js/football-plays.js | Implemented modular responsibility | done |
| Web/js/football-sim.js | Implemented modular responsibility | done |
| Web/js/stadium-actors.js | Implemented modular responsibility | done |
| Web/js/stadium-crowd.js | Implemented modular responsibility | done |
| Web/js/stadium-event.js | Implemented modular responsibility | done |
| Web/js/stadium-ui.js | Implemented modular responsibility | done |
| Web/js/stadium-audio.js | Implemented modular responsibility | done |
| Web/js/main.js | Implemented modular responsibility | done |
| Web/js/landmarks.js | Implemented modular responsibility | done |
| Web/js/controllers.js | Implemented modular responsibility | done |
| Web/js/gamepad-controls.js | Implemented modular responsibility | done |
| Web/js/audio-system.js | Implemented modular responsibility | done |
| Web/js/wanted.js | Implemented modular responsibility | done |
| Web/js/traffic.js | Implemented modular responsibility | done |
| Web/index.html | Implemented modular responsibility | done |
| Web/css/style.css | Implemented modular responsibility | done |
| tests/football-sim.test.mjs | Implemented modular responsibility | done |
| tests/stadium-space.test.mjs | Implemented modular responsibility | done |
| tests/stadium-event.test.mjs | Implemented modular responsibility | done |
| tests/stadium-wanted.test.mjs | Implemented modular responsibility | done |
| Web/assets/audio/chant-you-suck.wav | Locally generated multivoice crowd source | done |
| Web/assets/audio/chant-go-blue.wav | Locally generated multivoice crowd source | done |
| Web/assets/audio/chant-lets-go-blue.wav | Locally generated multivoice crowd source | done |

## Drift

- date: 2026-12-10
- type: wrong-mechanism
- description: Bespoke formant synthesis and a human listening gate would block an expedited working version.
- proposed resolution: Use platform synthetic speech with local voice preference and bounded captions/queues, retaining shared Web Audio crowd mixing.
- resolved: doc edited in place at docs/designs/big-house-game-day.md, expedited disposition authorized by the user's direction.

## Verification

Pending staged implementation checks. Human review gate was skipped (solo mode). Proceeding under your sole judgment.

### Checkpoint 1–2: pure geometry and rules

- command: node --experimental-default-type=module --test tests/football-sim.test.mjs tests/stadium-space.test.mjs tests/stadium-event.test.mjs tests/stadium-wanted.test.mjs
- result: pass, 13 tests including 100 complete seeded games.
- Initial tests found a zero-clock overtime transition loop; fixed before renderer integration.
- Syntax checks on new/changed JavaScript and git diff --check passed.

### Resolved integration clarification

The existing stadium's enclosing polygon blocks teleport placement even on its empty turf. controllers.js now skips only that enclosing collider for walking candidates on the flat field (bowlSurface = FIELD_Y), retaining outer-wall/rim and separate structure checks. This implements the specified safe interior admission without disabling stadium collisions generally.

### Checkpoints 3–8: integration smoke

- Browser: localhost:8000/?tier=phone, in-app browser.
- result: pass for admission, populated stands, advancing clock/downs, action popover, Drink, Aim/throw, witnessed incident stars, live Rush pause, Return resumption, chant caption, and fictional stadium-only police citation. No captured browser console errors during these paths.
- Audio calls and procedural crowd adapter are wired; actual intelligibility/physical speaker output is not asserted by the browser automation.
- Practical refinements: initial camera faces the current line of scrimmage so athletes are visible in narrow viewports; first seed 23 demonstrates a 14–7 close game rather than a mostly scoreless initial seed. Match rules still enforce score legality for every seed.
- Remaining runtime work: reload latest camera/seed refinement, confirm visible athletes/scoreboards, and repeat focused tests after any fixes.

## Final functional verification

- command: node --experimental-default-type=module --test tests/football-sim.test.mjs tests/stadium-space.test.mjs tests/stadium-event.test.mjs tests/stadium-wanted.test.mjs
- result: pass, 15 tests, including 100 complete seeded games, postgame rush without entry stars, and coordinator stall handling.
- command: node --experimental-default-type=module --check on all enumerated JavaScript modules; git diff --check
- result: pass.
- Browser result: pass for visible teams/ball/sidelines/crowd after explicit world-matrix update, initial admission facing scrimmage, clock and downs advancing, action menus, drink, bottle release, wanted stars/citation, chants/captions, live rush and Return. Browser captured no console errors.
- Preview: http://localhost:8000/?tier=phone (localhost-only server). Screenshot: /private/tmp/big-house-game-day.jpg.
- Screenshot revealed missing world matrices in the first visual integration; corrected in both dynamic visual roots and reverified visible athletes.
- Seed 23 pure simulation demonstrated Michigan 7–0, then 7–7, then 14–7; every tested seed obeyed no OSU lead.

## First-version limits

The user explicitly prioritized functional delivery. Speaker intelligibility and real phone/Xbox hardware performance were not verified; the browser check used the phone rendering tier on this computer. Crowd animation/football contact are procedural arcade presentation. Long-distance suspension hides resources but the first version retains them until reset/disposal rather than unloading/rebuilding GPU buffers after 30 seconds. Postgame rush is bounded and functional; automatic forced sideline return after extended celebration is deferred (the player can use Return). These are follow-up refinements, not claimed passes against the original ambitious performance/visual targets.

Implementation is ready for the separate user-invoked /mean-review. It has not been auto-run, per egm-implement instructions.

## Gameplay revision in progress (2026-12-10)

User requests field access without stopping football, faster games, screaming group chants, and every rendered fan rushing the field. The design is amended explicitly; these replace earlier interruption and small-cohort rules. Work: test continuous 3× gameplay first, then full-instance crowd movement, then layered locally generated chant audio and browser verification. Three WAV source assets are now enumerated in the design before creation.

### Gameplay revision implementation

- stadium-event.js: field occupancy no longer pauses/rewinds the simulation; match-only 3× time scaling; 15-second final celebration/restart even while on field; legacy paused snapshots migrate to continuous play. Explicit crowd rush persists until Return independently of the spectator walking out.
- stadium-space.js / stadium-crowd.js: cached aisle/descent/vault/field paths for every existing fan instance; both body/head matrices move, with no duplicate seated crowd. Uploads throttled to 12 Hz lean / 20 Hz full. Pure tests verify all 14,688 full-tier fan paths land inside the field.
- stadium-ui.js: shows 3× pace and continuous play rather than telling the spectator to clear the field.
- stadium-audio.js: three packaged local PCM phrases generated with built-in Samantha/Fred voices; 30 varied baked voices per clip, played as five stereo groups with reverberation and a stronger crowd roar. Chants no longer use a solo speech-synthesis narrator. PA score announcements remain separate and retain priority/mute behavior.
- New assets: Web/assets/audio/chant-you-suck.wav, chant-go-blue.wav, chant-lets-go-blue.wav (approximately 437 KB total). Generated speech was checked for nonzero PCM and normalized below clipping.
- command: node --experimental-default-type=module --test tests/football-sim.test.mjs tests/stadium-space.test.mjs tests/stadium-event.test.mjs tests/stadium-wanted.test.mjs
- result: pass, 19 tests. Added continuous field play, no-rewind Return, real-time controls with 3× match clock, migration of paused snapshots, all-fan landing geometry, and non-silent packaged chant clips.
- Syntax checks and git diff --check pass. Browser full-crowd/continuous-clock verification follows.

### Latest clarification: field goals, rush ending, and music

The user chose automatic field-goal plays only. Football modules now show the holder/kicker and an arc above the existing crossbar, emit an attempt call, and award three points only for a successful legal kick. No kick button was introduced.

Explicit Rush now ends the game at the actual score, sends everyone onto the field, and latches FINAL until Start new game. Ties stay ties; walking onto the field alone still lets football continue at 3×. Return changes location/crowd only, not the final score.

Added an original procedural brass/bass/drum game-day loop in stadium-audio.js, with a menu toggle routed through existing audio-system/main adapters. The You suck chorus is boosted above other chants, ducks music/ambience, and holds off PA speech until its completion.

Verification: all 23 Node tests pass, including automatic kick rendering/scoring, no illegal OSU field-goal lead, latched rush endings/tied outcomes, explicit new-game reset, and music preference restoration. Browser music/FINAL checks pending reload.

### Revision automated verification (2026-12-10)

- Final first-game seed: 5. Pure simulation demonstrates Michigan touchdown (7–0), automatic Ohio State field-goal attempt/good (7–3), and a Michigan win. No manual kick control exists, per the user's selection.
- Successful kick flight is visibly above the existing 3.05 m crossbar; holder/kicker positions and kicking leg are generated from the same play state. Tests cover the three-point award and an OSU kick denied when it would take the lead.
- Field rush FINAL preserves the actual current scores. Tied games remain tied on HUD, speech, and boards; a final board no longer unconditionally claims a Michigan win. Automatic restart is disabled for a rush ending, and Start new game is explicit.
- Final command: node --experimental-default-type=module --test tests/football-sim.test.mjs tests/stadium-space.test.mjs tests/stadium-event.test.mjs tests/stadium-wanted.test.mjs
- result: pass, 24 tests. The initial 100-seed invariant test still passes after the automatic-kick presentation changes.
- Syntax checks on all affected JS modules and git diff --check pass.

## Revision browser verification complete (2026-12-10)

- Result: pass. Visible browser verified 3× gameplay, the complete rendered crowd leaving the stands, and ordinary field entry without stopping football. The latest explicit Rush action was then verified to latch FINAL at the existing 7–0 score, with Start new game enabled and no automatic restart.
- Music toggle was verified On → Off → On. The You suck crowd chorus was triggered successfully with no captured stadium audio warnings/errors; physical listening quality is not claimed by automation.
- Final preview screenshot: /private/tmp/big-house-celebration.jpg. Local preview remains http://localhost:8000/?tier=phone.
- Final automated result: 24 passing tests, including 100 complete seeded matches without an OSU lead, all 14,688 full-tier rush paths reaching the field, packaged non-silent chant PCM, automatic kick/scoring, field-rush game endings/ties, and music-state persistence.
- Final syntax and whitespace checks pass. Hardware-specific performance and live speaker quality remain unmeasured; this revision does not block working delivery on those polish checks.

## Home-fan rush, complete departure, and touchdown try revision (2026-12-10)

- football-sim.js: touchdown commits six and checkpoints that score. A separate untimed extra-point lineup/kick uses the existing holder, kicking leg, and ball flight. Success earns one; a miss earns zero and emits an audible kick-result call. Tries finish after an expired regulation clock and after overtime touchdowns. A rush before the try preserves six. The initial seed's drive sequence still includes the automatic field goal.
- stadium-event.js: leaving player one's physical stadium footprint ends the match silently, releases actors/crowd, resets boards, clears props/pending incidents/captions/input, and stops all stadium sound. Re-entry needs Block M and starts fresh. Generation checks dispose late preparation/restore results instead of activating an abandoned visit. Map/hidden states cannot bypass exit cleanup.
- stadium-space.js / main.js: exit follows the actual radial outer bowl with a 20 m apron; camera orbit and second-player proximity cannot retain the match.
- stadium-crowd.js / stadium-space.js / stadium-ui.js: only Michigan fans rush. Away fans keep their original seat matrices. Full-tier path test checks all 13,248 home fans land on the field and all 1,440 OSU fans remain seated.
- stadium-audio.js: all stadium Web Audio paths share one hard-mutable output, so departure also cuts reverb tails and scheduled music. Existing stop cancels PA, voices, and pending asynchronous chants. City audio stays independent.
- Verification: 31 automated tests pass, including 100 complete seeded matches without an OSU lead, six-to-seven scoring and snapshot restore, misses, expired-clock tries, rush at six, actual footprint exits, hidden/map exits, late visual completion, and immediate shared audio output muting with late chant cancellation. Syntax and git diff --check pass.
- Browser: confirmed six on HUD during the extra-point attempt and seven afterward. Confirmed FINAL Michigan-only crowd rush, then Main Street departure hides the game HUD, actions, and captions. No captured browser console errors. Audio graph cancellation is covered by isolated tests; live speaker quality is not claimed.
- Preview evidence: /private/tmp/big-house-extra-point.jpg and /private/tmp/big-house-michigan-rush.jpg; departure capture /private/tmp/big-house-departure.jpg. Preview remains http://localhost:8000/?tier=phone.

## Game-day music removal (2026-12-10)

- Removed the procedural brass/drum music generator, action-menu toggle, coordinator preference/snapshot field, and music arguments through the audio adapters. Old snapshot preferences are ignored. Crowd ambience, chants, pulse, and PA remain.
- Removed the obsolete music-toggle test and updated audio lifecycle calls to the reduced API.
- Verification: all 30 remaining automated tests pass; affected JS syntax checks and git diff --check pass. No game-day music generator or toggle references remain in application code.
