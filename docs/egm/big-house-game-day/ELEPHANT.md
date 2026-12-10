# ELEPHANT: big-house-game-day

feature: big-house-game-day
design_doc_path: docs/designs/big-house-game-day.md
date_opened: 2026-12-10
current_step: 6
last_update: 2026-12-10
human_review_gate: pending
next_step: /goldfish docs/designs/big-house-game-day.md

## Requested outcome

A visible University of Michigan Block M quick-teleport button takes the player to Michigan Stadium. An autonomous Michigan versus Ohio State football game populates the field, stands, and sidelines while the user watches. The spectator can drink/throw Fireball shooters, provoke crowd reactions, chant, and rush the field. Staff witnessing a throw raise wanted stars. OSU must never lead, though ties and close games are allowed. The user does not control either team or require multiplayer. This session is design only.

## Context loaded

- `README.md`: Static web game with no browser build step; Lamp supplies additional native capabilities and original credits must be retained.
- `PEANUTS.md`: README bootstrap has only reached the Hermes compatibility leaf; no approved hierarchy covers this feature, so relevant source was inspected directly.
- `Web/index.html` (toolbar and teleport menu): Existing toolbar and Michigan Stadium teleport menu item provide UI integration points.
- `Web/js/city-config.js` (stadium references): Existing stadium destination is a west-side exterior viewpoint at (-175, 1450), facing the bowl.
- `Web/js/landmarks.js` (stadium construction): Builds the surveyed bowl, 72 bench rows, marked turf, end zones, midfield Block M, towers, and static GO BLUE video boards. Field transform derives from STADIUM.pitch; its floor is stadiumGround plus FIELD_Y. Crowd and game actors need a dynamic lifecycle separate from merged static scenery.
- `Web/js/stadium-shape.js`: Shared bowl, stands, and car surfaces derive from surveyed radial outlines; FIELD_Y is 15 metres below surrounding ground.
- `Web/js/main.js` (teleport handler and integration references): Teleport resets inputs and camera and clears map waypoint. Existing destination flags can force travel modes. Split screen and scene parts are integrated here.
- `Web/js/split-screen.js` (second-player setup): Two local players share the city and have separate controllers and cameras; player two uses a gamepad. Online rooms are not established by the inspected code.
- `Web/js/diag-m.js`: Existing procedural Block M outline offers a visual reference for a code-native toolbar icon.
- `Web/js/device-tier.js` (tier definitions): Phone and Xbox have strict memory and drawing budgets; split screen draws the city twice. A packed crowd cannot be treated as thousands of full pedestrian simulations.
- `Web/js/golf-play.js` (intro and integration imports): Existing local sports activity includes ball simulation and controller poses, but does not establish football simulation or online synchronization.
- `Web/js/controllers.js` (teleport, placement, person construction, rig upload, and ground-height excerpts): Failed teleport can return the old location; walking uses carSurface inside the bowl. PersonRig.perch and handAt can support short spectator gestures before crowd pose upload, without editing the pedestrian model.
- `Web/js/wanted.js`: Existing tracker supports one to five stars, witnessed offences, deduplication, and shared HUD. Citation formatting needs fictional stadium entries without invented statutes/fines; retain existing heat and clearing semantics.
- `Web/js/traffic.js` (offence, pursuit, and returned API excerpts): Traffic owns the wanted clock/tracker, exposes offence but currently infers police witnessing, and can pursue an on-foot player in the bowl. Add a narrow explicit stadium-witness reporter; no second wanted or arrest system.
- `Web/js/merge-static.js`: Plain screen meshes can be merged away; detach the dynamic board fronts around merging and return a landmark-owned adapter.
- `Web/js/pedestrians.js` (PersonCrowd, handAt, and perch excerpts): Pose-buffer upload follows rig posing; existing hand and custom pose support can be reused. Full crowd simulation per seat is inappropriate.
- `Web/js/gamepad-controls.js` (menu focus, reset, and gameplay input excerpts): Existing popover navigation reaches real buttons; a consumed RT/B aiming callback must run after map/menu paths, before normal gameplay actions.
- `Web/js/touch-controls.js` (construction and pointer excerpts): Existing joystick/actions use pointer ownership; keep game-day touch actions separate and prevent gestures from crossing into movement/camera input.
- `Web/js/audio-system.js` (context, mute, lifecycle, and cue excerpts): Existing shared context/mixer and gesture unlock must own stadium voices; mute/hidden/dispose cannot leave a second voice system running.
- `Web/js/audio-synthesis.js` (buffer preparation excerpts): Existing procedural-audio pattern supports incremental generation away from frame-critical work.
- `Web/js/scene-culling.js` (static geometry handling excerpts): Dynamic event roots must not be submitted to static chunk/proxy preparation.
- `Web/js/stadium-geodata.js` (header and exported shape): Generated surveyed data includes bowl radii and pitch; consume it, do not hand-edit it.
- `Web/css/style.css` (path identified): Existing sole stylesheet is the integration destination for responsive game-day HUD styling.

## Interview decisions

- 2026-12-10: User explicitly requested elephant design planning. No application code will be written in this session.
- 2026-12-10: Feature slug chosen from the named Big House game-day experience: `big-house-game-day`.
- 2026-12-10: Requested features above are requirements; football depth, prop effects, and spectator interaction consequences initially remained unresolved. Friend participation was resolved below.
- 2026-12-10: Initial proposal, not approved: reuse the existing stadium, add an on-foot sideline arrival, run one shared football simulation, and use detailed nearby actors with inexpensive distant crowd representation.
- 2026-12-10: Resolved by user: the football game runs autonomously, the user only watches, and multiplayer is not needed. No networking or new multiplayer work belongs in this design. NPC companions are not assumed to be a requirement.
- 2026-12-10: Clarify whether football means a continuous watchable arcade game or a full rules simulation. Recommend a watchable arcade game with real possession, downs, scoring, and varied live plays; no fixed repeating animation.
- 2026-12-10: Revised proposal, awaiting feedback: a visible maize Block M button enters game day on foot at a sideline viewing position; 11 autonomous athletes per team perform varied runs and passes, catches, tackles, and touchdowns, with possession, downs, distance, score, and a game clock. A match ends and a fresh match follows. This is a spectator simulation, with no team controls or play selection.
- 2026-12-10: Proposed atmosphere: animated bench players, coaches, officials, and packed maize/blue stands with an Ohio State section; batched distant fans and detailed nearby actors respect device budgets. Existing stadium boards display the same game state as the field.
- 2026-12-10: Proposed spectator loop: walk/look around, drink a shooter, aim and throw its bottle; capped projectile lifetime and local crowd reactions prevent unbounded object growth. Whether crowd reactions are cosmetic or include knockdowns is still open. Bottle throws should not corrupt football state or interrupt its play resolution.
- 2026-12-10: User resolved bottle impact behavior: crowd reactions. Do not add crowd knockdowns for thrown bottles.
- 2026-12-10: User requested wanted stars when stadium event staff witness a Fireball throw. Proposed witness rule: staff/security within a bounded distance and facing the visible throw, with occlusion checks; one report per throw regardless of witness count. Unseen throws do not earn stadium stars. Reuse the wanted HUD rather than introduce a competing star meter.
- 2026-12-10: User requested chants including "You suck! You suck!" and a Rush the field option. Proposed presentation: player-triggered chant button plus situational crowd responses, captions, mute support, and cooldowns. Recorded/generated chant audio source and actual input bindings remain to be settled in Technical Plan; no external media or services assumed.
- 2026-12-10: User requires Ohio State never to lead, though close scores are allowed. Proposed invariant: OSU score <= Michigan score for every resolved scoring event, displayed scoreboard, and restored game state. Restrict possible scoring outcomes before committing a play; do not let the board conceal a lead that happened on the field. Ties are allowed; propose a Michigan victory at the final whistle. Full rules simulation is not established as a requirement.
- 2026-12-10: Field-rush proposal awaiting approval: Rush the field is available during play and after the final whistle. Entering during live play suspends the current play, staff react, and witnesses can raise stars; returning to the sideline resets the unfinished play without awarding points or advancing its down. After Michigan wins, the same action triggers a crowd celebration instead. Use a bounded crowd subset rather than simulating the entire stadium moving onto the turf.
- 2026-12-10: Planned lifecycle: first game-day entry starts the event; repeated button clicks return the spectator to the sideline without duplicating actors or resetting the score. Background-tab time must not cause unbounded catch-up. Exact distance-based pause/disposal behavior remains for Technical Plan.
- 2026-12-10: User explicitly requested comprehensive completion and invited needed questions. This overrides the skill's per-section drafting pauses for this run; all four sections are drafted together. It does not constitute approval of the finished document or waive Goldfish/human implementation gates.
- 2026-12-10: User confirmed both live-game disruption/security attention and postgame celebratory field rushing.
- 2026-12-10: User confirmed synthetic chant voices with captions. Draft specifies fixed locally synthesized phrases, existing audio context, mute/visibility behavior, and an audible intelligibility acceptance check.
- 2026-12-10: Draft resolves open details: arcade football subset with six offensive families plus punts/kicks, 30 Hz deterministic simulation, score invariant, Michigan-win overtime default, safe sideline placement, witnessed-only fictional incidents, shared city pursuit, bounded crowd/effects, and lifecycle/resource ownership.
- 2026-12-10: Remaining risks are implementation checks rather than unanswered scope questions: synthetic voice quality, lean-device crowd budgets, and arrival clearance. Final draft includes quantitative targets, four meaningful test files, and a runtime acceptance matrix. No feature code or feature tests were created/executed.

## Section status

- 2026-12-10 addition: user requested a Big House announcer/commentator announcing scores and a loud stadium pulse. Updated Problem, audio architecture, crowd/coordinator/audio file responsibilities, event tests, and runtime acceptance checks. PA uses committed scores, local synthetic team/number vocabulary, captions, bounded priority/deduplication, and the existing mixer. A shared pulse drives crowd roar/waves with ducking for intelligible announcements. Implementation inventory remains 21 files; validation/human gates remain pending.

- Section 1 (Problem): complete draft 2026-12-10; requested spectator experience and score constraint captured.
- Section 2 (Technical Plan): complete draft 2026-12-10; user-confirmed field-rush and voice choices incorporated, remaining defaults explicit.
- Section 3 (Alternatives): complete draft 2026-12-10; 15 alternatives with concrete rejection reasons.
- Section 4 (Detailed Implementation): complete draft 2026-12-10; 21 enumerated application/test files, build order, and acceptance matrix.

Sections are not individually marked approved: the user authorized completing the draft, not automatic approval. Human review gate remains pending.

## Pre-handoff check

- Problem has five plain-language sentences naming the affected visitor and requested behavior.
- Every technical component maps to an enumerated implementation file.
- No Pending/TBD placeholders or unenumerated implementation catchalls remain.
- Alternatives state their reasons; user-confirmed choices are distinguished from proposed defaults.
- No application code was written. Only design artifacts were changed for this feature.
- Next step is Goldfish validation of the complete draft; no GOLDFISH.md approval or implementation readiness is fabricated.

## Goldfish round 1 response (2026-12-10)

The implementation request triggered the required gate check; no GOLDFISH.md existed, so no application code was started. Three fresh-context reviewers comprehended the feature but found real boundary/lifecycle gaps. Full reports and prompts are stored in GOLDFISH.md and its sibling report files. Corrected initial/halftime possession, terminal boundaries and clock ordering, bounded invalid-score recovery, score pacing, explicit field occupancy/exit/witnessing, actor yielding, safe checkpoint advancement, snapshot durations, action states, caption/voice protocol, cache invalidation, and benchmark definitions. These are bounded design corrections within the user's authorized staged implementation request. Round 2 uses new context-free reviewers with identical prompts. The human gate remains pending and cannot be set automatically by an agent.

## Goldfish round 2 response (2026-12-10)

Second review narrowed readiness questions to kick outcomes and overtime, while the critic caught multi-controller ordering, teleport sweep discontinuities, Return clearance, inner-wall traversal, controller focus handoff, board texture disposal, retention authority, and pending witness lifetime. The design now specifies these transitions and eight isolated build checkpoints. New round-three reviewers are evaluating the corrected design. All changes remain design/review artifacts; application coding awaits the required readiness and person-owned review gate.

## Goldfish round 3 response (2026-12-10)

The readiness reviewer returned READY. Accepted the critic's remaining precedence/presentation edge cases: forced visible kick misses when scoring is forbidden, mute preserving captions, witness origin at swept crossing time, player-one-only postgame choreography, and omission of numeric penalties for stadium-only records. Clarified seed generation and retained traffic's actual wanted lifetime. Round four independently verifies these localized edits. Implementation remains blocked by the person-owned pending human gate even if technical review is ready.
