## 1. What the document is trying to accomplish

Turn the existing Michigan Stadium landmark into an interactive spectator experience: enter directly from a Block M toolbar button, watch an autonomous Michigan–Ohio State football game, hear intelligible synthetic chants and score announcements, drink/throw Fireball bottles, provoke crowd reactions, and rush the field during play or after a Michigan win.

The central football constraint is explicit: **Ohio State must never lead at any committed simulation state.** The proposal also ensures an eventual Michigan win, using explicitly arcade overtime if regulation ends tied.

This is a complete proposed design, awaiting validation and implementation authorization. It does not claim the feature exists or its acceptance tests pass.

## 2. How the relevant system currently works

The referenced existing code supports the design’s integration points:

- **Stadium geometry:** `Web/js/landmarks.js` builds the bowl, 72 seating rows, aisles, field, towers, and video boards. The field uses `STADIUM.pitch`, whose center differs from the bowl center, rotated by `Math.PI / 2 - pitch.angle`. Its dimensions are 48.8 m across, 91.4 m between goal lines, and 9.1 m end zones. Turf sits at `stadiumGround() + FIELD_Y + 0.03`.
- **Static boards:** Both front boards use a shared canvas texture displaying GO BLUE. `buildLandmarks` merges static geometry and returns only `{ group, colliders }`; it exposes no live board adapter.
- **Admission and movement:** `Web/js/controllers.js` already provides travel modes, walking, collision-aware teleport placement, and optional saved altitude. Teleport placement can fail without moving the entity, so a returned location alone does not establish successful stadium admission. Mode switching also modifies riding and seated states.
- **Player rendering:** Walking and other player poses feed `PersonCrowd` through `PersonRig`. Existing golf, fishing, seating, swing, swimming, and fallen poses already compete for that rendering slot. The proposed spectator gestures must integrate before the crowd buffer upload.
- **Main lifecycle:** `Web/js/main.js` constructs retained city landmarks, traffic, controllers, audio, touch/gamepad controls, map, and activities. Its teleport wrapper resets touch/gamepad state, resets camera state, selects chase view, and clears the map waypoint. Application snapshots currently use version 2 and include entities, camera, map, split screen, golf, and fishing; there is no stadium-event snapshot.
- **Wanted system:** `Web/js/traffic.js` owns the wanted tracker and clock. Its internal offence path can accept explicit witnessing, but its public offence wrapper does not expose that choice. Otherwise, witnessing can be inferred from nearby road police or active pursuit. Vehicle crashes also set leaving-scene state.
- **Wanted behavior:** `Web/js/wanted.js` accumulates severity into heat thresholds, caps stars at five, increases heat during pursuit, supports quiet periods/reset, and formats citations using real driving laws and numeric penalties. Stadium rules require additions to that formatting.
- **Audio:** `Web/js/audio-system.js` owns the shared audio context, mixer, compressor, spatial audio, global sound state, visibility interruption, and disposal. Stadium sound should extend that system.
- **Controls/UI:** `Web/js/gamepad-controls.js` already prioritizes toolbar navigation, typing/focus guards, map controls, and disabled input before normal movement and actions. It suppresses held buttons across resets/connections. `Web/index.html` and `Web/css/style.css` already provide toolbar/popover controls, an exterior Michigan Stadium destination, responsive layouts, clean view, and wanted-star placement.

The newly proposed event, football simulation, actor/crowd/UI/audio modules and feature tests are not present among the tracked matching paths inspected.

## 3. What changes the feature introduces

### A shared event and deterministic football simulation

One coordinator will own match lifecycle, actors, crowd, bottles, actions, witnessing, field rushing, and event consumption. `main.js` injects dependencies; the coordinator creates no second renderer, frame loop, audio context, or wanted tracker.

Pure modules separate stadium coordinates, authored plays, and football rules from rendering/browser dependencies. The simulation runs at 30 Hz with seeded randomness, immutable render views, stable IDs, and one-time events.

Football includes 11 athletes per side, six offensive play families, coherent downs and possession, passes/interceptions, proximity tackles, punts, field goals, seven-point touchdowns, four short quarters, halftime, and bounded overtime. It excludes substantial full-football systems such as penalties, fumbles, safeties, kickoff returns, and tactical substitutions.

OSU scoring intentions are restricted before animation begins. A terminal scoring guard rejects an invalid commit and restores the down checkpoint rather than falsifying the scoreboard.

### Safe direct entry and shared displays

The new toolbar button switches player one to walking and attempts validated sideline placement. Admission is transactional, including rollback on failure. Re-entry preserves the existing match.

A score strip and both stadium boards consume the same committed simulation state. The front screen meshes must survive static merging through a retained landmark-owned adapter. Dynamic actors remain separate from static landmark merging/culling.

### Spectator actions and witnessed misconduct

The action popover introduces drinking, bottle aiming/throwing, chants, live/postgame rushing, and return to sideline.

Bottle behavior includes hand attachment, charge-based trajectory, swept collision checks, bounded projectile/reaction pools, and cosmetic crowd responses. Bottles cause no injuries and do not enter city knockdown systems.

Actual staff eye/facing data determines witnessing through range, cone, and occlusion checks. A narrow traffic reporter receives explicit witnessed incidents and stable IDs, preserving existing wanted ownership and heat. Stadium citations use fictional game-rule wording without invented legal penalties.

### Crowd, audio, and presentation

Procedural uniforms, numbered athletes, sideline personnel, batched fans, occupied seating patches, local reactions, and bounded rush cohorts populate the venue.

A local formant/phoneme synthesizer supplies three chants and a distinct PA announcer. Speech and captions derive from committed match events. Score announcements state both totals. A shared pulse coordinates crowd sound, fan waves, and sideline celebration, with speech priority, ducking, bounded queues/cache, mute/visibility handling, and explicit intelligibility checks.

### Field interruptions, restoration, and resource limits

Live field entry is detected before football results commit in the same frame. It freezes play and preserves a pre-snap checkpoint. Successful return restores unfinished play while retaining already committed scores and wanted state.

Postgame rushing is legal and delays restart. A failed automatic return leaves celebration paused with a retry action.

The event suspends for map/visibility or sustained distance conditions, considering both existing players. It releases visual resources after prolonged absence, resumes without wall-clock catch-up, and stores bounded logical hot-reload state. Reset restores GO BLUE and clears event state.

Four new Node test files and a broad runtime acceptance matrix cover rules, geometry, coordinator lifecycle, wanted behavior, rendering, controls, speech, performance, and repeated entry/disposal.

## Ambiguities or unproven details

- **Initial field position/direction:** First entry specifies Michigan possession at 0–0, but does not define the opening ball spot or initial defended end.
- **Halftime possession:** The document defines switching ends after quarters one and three, but does not explicitly say who receives possession to begin the third quarter.
- **Unsupported football outcomes:** Safeties are excluded, but the handling of a runner tackled in its own end zone is not specified.
- **Action transition:** Drinking leaves an empty bottle and throwing replenishes a full one, but selecting Drink while already holding an empty bottle has no defined result.
- **Suspension versus committed results:** Suspension saves a pre-snap checkpoint, but the exact restoration rule when suspension occurs during a committed result presentation is less explicit than the equivalent field-rush rule.
- **Boundary semantics:** “Crossing onto the field” needs an exact boundary definition, including whether end zones count and how airborne crossings are treated.
- **Audio ceiling:** Arbitrary integer score pronunciation, digit fallback, exact captions, and a 12-second announcement limit may conflict for unusually large valid scores; a concrete shortening rule is not supplied.
- **Implementation discretion:** Play weights, success probabilities, actor speed limits, staff distribution, and numerical model/pose details remain choices for implementation. The architecture explains where they belong, but does not specify their values.
- **Execution evidence:** Voice intelligibility, sideline clearance, crowd performance, and hardware budgets remain acceptance targets. The document correctly identifies them as risks rather than proven capabilities.

I did not inspect `docs/egm/`, per the review boundary.
