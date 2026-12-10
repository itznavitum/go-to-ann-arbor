1. **What the document is trying to accomplish**

The document specifies an interactive spectator experience inside the existing Michigan Stadium. A new maize Block M shortcut admits player one onto Michigan’s sideline, starts one shared autonomous Michigan–Ohio State football game, and exposes drinking, bottle throwing, chanting, field rushing, and returning to the sideline.

The intended experience combines three systems:

- A coherent football simulation with 22 athletes, visible ball movement, downs, possession, clock, scoring, kicks, and a repeatable match lifecycle.
- A populated stadium with responsive fans, sideline personnel, live boards, synthetic chants, score announcements, and coordinated crowd sound and motion.
- Spectator misconduct integrated with existing wanted stars: stadium staff must actually witness bottle throws or unauthorized live-game field entry.

The central scoring requirement is that Ohio State never leads at any committed state. The proposed match rules additionally produce an eventual Michigan victory, using explicitly arcade overtime when necessary. That eventual-win behavior is identified as a design default; the never-OSU-lead requirement is presented as the user’s explicit requirement.

This is a completed design draft awaiting validation, not implementation approval. The document states that no application code has been changed for it.

2. **How the current system works in relation to the feature**

The existing stadium is scenery, not an operating game-day event.

In `Web/js/landmarks.js`, `buildBigHouse` constructs the bowl, 72 seating rows, aisles, field, towers, boards, and colliders. The bowl uses its own center, while the painted field uses `STADIUM.pitch`. The field’s actual rotation is `Math.PI / 2 - P.angle`; its dimensions are 48.8 m wide, 91.4 m between goal lines, with 9.1 m end zones. Its base height is `stadiumGround() + FIELD_Y + 0.03`.

The two front board screens already share a texture and material, but display static “GO BLUE.” `buildLandmarks` merges static meshes and currently returns only `{ group, colliders }`. There is no exposed dynamic board adapter. Distance-culling metadata is applied after merging.

The stadium’s broad polygon collider represents the enclosing venue and replacement survey geometry. Separate board and leg colliders include vertical bounds. Consequently, treating the entire enclosing polygon as an interior occluding solid would incorrectly block staff visibility checks.

In `Web/js/controllers.js`, walking inside the stadium uses `carSurface`, rather than simply standing at a constant turf elevation. This confirms the design’s concern about admission points near the sloping wall. `teleportActiveTo` already accepts optional saved altitude, resets input and movement state, and performs normal placement search. When placement fails, it leaves the entity at its prior location and returns that location; the caller therefore cannot treat a return value alone as proof of successful admission.

In `Web/js/main.js`, the current `teleportTo` wrapper clears the prior arrival, ends the champion flyover, teleports the active entity, resets touch/gamepad/camera state, selects the chase camera, and clears the map waypoint. It does not currently implement a stadium admission transaction or pass saved altitude through this wrapper. The HTML already provides an ordinary Michigan Stadium teleport destination.

Main also owns integration with controllers, camera, map, traffic, audio, sports, retained city resources, and the frame lifecycle. Landmarks are retained through `live.keep` and treated as static scenery. App hot-reload snapshots use version 2 and include player entities, camera, time, map, split screen, golf, fishing, and train state. They currently contain no stadium-event field.

In `Web/js/gamepad-controls.js`, the toolbar and open popovers already support controller focus, navigation, selection, and dismissal. Existing button handling includes map, menu, travel, camera, horn, and get-in controls. Reset tracks held buttons and suppresses them until released. A stadium aim context must fit into those existing priorities.

`Web/js/audio-system.js` already owns an audio context, shared mixer, compressor, master gain, spatial emitters, enable/mute behavior, and lifecycle cleanup. The design intends to add stadium sound through that system rather than creating another context.

`Web/js/traffic.js` owns `createWanted()`, its clock, police witnessing, dispatch, pursuit, citations, and reset. Its internal offence path normally derives witnessing from offence kind and nearby police. Existing crashes/pedestrian incidents can also set leaving-scene markers. It does not yet expose the proposed explicit stadium-witness reporter.

`Web/js/wanted.js` currently contains driving-related offence kinds and real legal descriptions. It accumulates heat, applies star thresholds, forgets quiet unseen records, escalates fleeing, and formats citations with maximum penalties and a driving warning. Stadium-specific fictional-rule formatting does not exist yet.

`Web/index.html` and `Web/css/style.css` provide the existing toolbar/popover, responsive HUD, clean-view behavior, and wanted stars above the minimap. The proposed score strip, captions, Block M admission button, spectator actions, and aim controls need to join that layout.

3. **What the feature will introduce**

The implementation is divided into eight new modules:

- `stadium-space.js`: shared field/seating transforms, admission candidates, stadium occluders, and pure witness geometry.
- `football-plays.js`: offensive families, formations, routes, kicks, selection weights, and bounded fallbacks.
- `football-sim.js`: deterministic rules, fixed-step state, IDs, checkpoints, snapshots, and one-time events.
- `stadium-actors.js`: teams, staff, officials, football, poses, and staff eye/facing information.
- `stadium-crowd.js`: occupied seating, batched fans, reactions, waves, and a bounded field-rush cohort.
- `stadium-event.js`: the single coordinator for admission, simulation, actions, bottles, witnessing, interruption, presentation, and lifecycle.
- `stadium-ui.js`: buttons, popover, aim controls, score, captions, focus, and cancellation.
- `stadium-audio.js`: local chant/PA synthesis, crowd sound, prioritization, spatialization, and ducking.

The football simulation begins only after successful Block M admission, at 0–0 with Michigan possessing its own 25. It runs at 30 Hz with interpolated rendering. It supports six offensive families, fourth-down field goals or punts, first downs, interceptions without returns, and automatic extra points. Four 180-game-second quarters run at twice visible time during preparation and live play. Rules and rendering share one committed state; rendering cannot award points.

OSU scoring legality is checked before animation and again at commit. An invalid commit restores a checkpoint once and substitutes a legal fallback; repeated failure pauses explicitly. A lead-sensitive weighting scheme is intended to keep matches competitive.

Admission becomes transactional: terminate incompatible activities, switch to walking, attempt validated sideline placement, verify the returned position, and activate actions only on success. Failure restores the prior valid location/mode, while deliberately stopped sports remain stopped.

Bottles are cosmetic projectiles with charge, preview, swept collision, bounded pooling, crowd reactions, and no knockdowns. Witnesses must satisfy range, facing, and occlusion tests. Stable action IDs ensure multiple witnesses or repeated frames do not produce duplicate incidents. Traffic receives explicit witnessed stadium incidents while retaining ownership of stars and pursuit.

Live field entry interrupts football before that frame can commit a result. Unfinished plays restore their pre-snap state; completed scores and turnovers remain committed. Either player’s active entity can block resumption, although only player one’s witnessed walking entry produces the new entry offence. Postgame rushing adds a bounded fan celebration without an entry offence.

Scoreboards, HUD, captions, PA speech, crowd sound, waves, and sideline reactions consume committed event state. Voice presentation has explicit priority, replacement, deduplication, caption timing, and suspension behavior. Synthetic speech must pass a human transcription check; captions alone cannot satisfy audio completion.

Lifecycle additions include bounded hot-reload state, exact-once restoration, distance hysteresis, map/hidden suspension, incremental rebuilding, GPU release after extended absence, and idempotent cleanup. Full reload does not preserve matches. The document defines tier budgets and four new test files, plus runtime and hardware acceptance checks.

**Ambiguities or limits of comprehension**

- Field-goal success probability and punt-distance selection are not specified. Visible kick flights and terminal rules are specified, but fresh implementers must choose those outcome models.
- “OSU successful-gain weight” and Michigan’s corresponding weight do not have a precise selection formula. The document supplies multipliers and an acceptance target, leaving their application to implementation.
- The exact module API signatures and snapshot schema remain to be designed within the stated ownership and validation constraints.
- The “existing static-server workflow” is referenced without a command or named source establishing it.
- New modules and tests are described as future work, so their proposed behavior cannot be verified against existing implementations.
- I did not inspect `docs/egm/`, consistent with the review boundary; process approval and ledger contents therefore remain unverified.
