# Big House game day

Status: implementation authorized in expedited solo mode on 2026-12-10 after four review rounds.

Feature slug: `big-house-game-day`

Process ledger: `docs/egm/big-house-game-day/ELEPHANT.md`

Date: 2026-12-10

The user authorized completion of all sections together and confirmed both live-game and postgame field rushing, plus synthetic chant voices with captions. Remaining implementation choices below are proposed defaults. No application code has been changed for this feature.

## 1. Problem

Michigan Stadium already exists in the city, but visitors need a direct way to enter a lively game-day experience and watch Michigan play Ohio State from the sideline. A visible University of Michigan Block M button should take the visitor to a stadium filled with fans, sideline personnel, and teams playing an autonomous football game with a visible ball and meaningful plays, supported by a score-announcing stadium voice and a loud, reactive crowd pulse. The visitor is a spectator who can drink Fireball shooters, throw the bottles to provoke crowd reactions, join chants such as “You suck! You suck!”, and choose to rush the field. Stadium event staff who witness bottle throwing should raise the visitor’s wanted stars. The rivalry should stay competitive while Ohio State’s score never exceeds Michigan’s; multiplayer is outside the scope.

## 2. Technical Plan

### Experience and scope

Add a maize varsity Block M on a Michigan-blue toolbar button beside Teleport, named “Big House game day.” It switches player one to walking and teleports them onto Michigan's sideline facing midfield. Keep the existing Michigan Stadium exterior destination. Repeated button presses return to the sideline without resetting the score or creating another event.

The first successful Block M admission starts an autonomous Michigan–Ohio State game at 0–0 with Michigan possession on its own 25, attacking local +z. Before that admission, an ordinary visit leaves the existing empty stadium unchanged; normal field crossings are observed only once the event has been activated. The visitor watches, walks, jumps, and orbits the camera normally; there are no team controls or play-selection UI. Fill the stadium with fans and both sidelines with substitutes, coaches, officials, chain crew, and event staff. Use generic numbered athletes in recognizable uniforms, not real-player rosters. No online or new local multiplayer work is included. Existing split screen may see the same event through both cameras, but only player one owns the new actions.

Show a compact score strip and a game-day action popover containing Drink Fireball, Aim bottle, Chant, Rush the field, and Return to sideline. Return appears during field rushing. Drinking is cosmetic: a brief hand-to-mouth animation leaves an empty bottle, without movement impairment, camera blur, or changes to football. Throwing a full bottle is also allowed. Bottles provoke local crowd reactions, not injuries or knockdowns. There is no purchase flow or inventory economy.

### Components and ownership

```mermaid
flowchart TD
  UI[Block M and spectator actions] --> Event[Stadium event coordinator]
  Event --> Space[Shared field coordinates and placement]
  Event --> Sim[Autonomous football state]
  Sim --> Actors[Teams and football]
  Sim --> Boards[HUD and stadium boards]
  Sim --> Crowd[Fans and sidelines]
  Event --> Props[Bottles and staff witnesses]
  Props --> Crowd
  Props --> Wanted[Existing traffic-owned wanted system]
  Event --> Audio[Existing audio mixer and stadium voices]
  Event --> Rush[Field entry and celebration]
  Rush --> Sim
```

One event coordinator owns the match, actors, crowd, bottles, witness checks, action state, and lifecycle. `main.js` supplies scene, controller, cameras, terrain-ready heights, audio, and traffic callbacks. The coordinator never imports `main.js` or creates another renderer, frame loop, audio context, or wanted tracker. Football rules are deterministic and independent of Three.js, DOM, terrain, audio, and Lamp. Rendering consumes state and one-time events; it never awards points.

Initial admission has explicit preparing → ready → active states. After safe placement, show “Preparing Big House game day…” and disable Drink/Aim/Chant/Rush until turf/board alignment, all 22 athlete instances, a minimal occupied-bowl crowd layer, staff witnesses, and their shaders are ready. Football's clock remains stopped during preparation. Remaining detailed fans build incrementally after activation. Keep score/Return/departure available; a cancelled preparation releases partial resources and never starts a hidden match. Once synthetic phrase buffers are ready, enable Chant and PA speech; until then show “Voices preparing” with captions and do not queue old utterances. If voices fail, expose a retry notice and mark audio incomplete, without claiming captions satisfy the voice requirement. Test artificially slow builders and immediate action requests: commands stay disabled/no-op until their readiness conditions hold. Report first-entry preparation duration separately from the post-ready stall budget.

The existing stadium builder merges its meshes into static scenery. Keep dynamic athletes/fans in separate roots, outside static merging and static scene-culling transforms. For live stadium boards, detach the two front screen planes before the landmark merge, reattach afterward, and expose a stable board adapter from the landmark builder. The adapter owns one shared texture, updates only when displayed text changes, and restores GO BLUE when the event is inactive. The event borrows this adapter and never disposes retained landmark resources. Reapply the existing landmark distance/visibility rules to the detached screens after reattachment.

### Field alignment and safe admission

Use the generated `STADIUM.pitch` center and angle, distinct from the bowl center. Share dimensions with the actual builder: 48.8 m width, 91.4 m between goal lines, and 9.1 m end zones. Local x crosses the field; local z follows its length. Both transform directions must match the current builder rotation, `Math.PI / 2 - pitch.angle`. Rules use yards, converted through the existing painted field length, so line-to-gain marks stay aligned with the geometry.

Field elevation is `stadiumGround() + FIELD_Y` plus the turf offset. Existing walking uses `carSurface`, which ramps near the wall; do not assume every point beside the touchline is flat turf. Generate west-sideline candidates near midfield, beginning 3 m outside the touchline, and validate against real walking height, the inner wall, solid colliders, and a reserved 2 m actor-free area. Reject height more than 0.25 m above turf. Admission and Return must also place the walking footprint outside the field's 2 m resumption-clearance margin. Reject tighter candidates even if collision-valid; if none fit, keep play paused and report failed admission/Return. Try bounded alternatives along midfield before failing, and never silently substitute the exterior viewpoint.

Admission is transactional. Capture the prior location/mode, end golf/fishing/seating/swing/bus/riding states through existing APIs, select walking, and use normal controller teleport placement with an optional saved altitude. Validate the returned position: the controller currently returns its old position when no candidate fits. Only successful placement activates spectator actions. On failure restore the previous valid location/mode and show a retry notice; an explicitly stopped sports activity stays stopped. Clear movement, touch, gamepad, camera orbit transition, and map waypoint through the existing teleport wrapper. Add no broad stadium collision bypass.

### Autonomous football rules

This is a watchable arcade simulation with 11 athletes per side, a visible football, coherent downs/possession, and varied plays. Its cycle is huddle, lineup, snap, live play, whistle/result, and next formation. Players have roles and motion targets: blockers engage nearby defenders, receivers run routes, defenders cover/chase, and tackles require proximity to the carrier. Brief authored contact poses replace a full rigid-body simulation.

Support six offensive families: inside run, outside run, quarterback scramble, short slant, sideline out, and deep pass. Mirror formations with possession direction and vary sides/targets through a match-local seeded generator. Avoid choosing the previous family when another eligible one exists. Add fourth-down punts and field goals: inside the opponent's 35 attempt a field goal, otherwise punt. Kicks have visible ball flights. A successful field goal awards three; a miss gives the opponent possession at the spot or its own 20, whichever is farther from its defended goal. Punts have no returns; end-zone punts are touchbacks to the receiving 20.

Kick outcomes are seeded before their visible flight: field-goal success probability is clamp(0.95 − 0.012 × yards-to-opponent-goal, 0.35, 0.95). The successful arc crosses between the posts above the crossbar; a failed arc passes outside or below. A miss transfers at the original snap spot or receiving team's own 20, whichever is farther from its defended goal. Punt distance is uniform 32–48 yards from the snap spot, bounded by the end-zone touchback rule; no lateral return/outcome is simulated. These are explicit arcade models, not real-world statistics. In overtime, field goals and punts are disabled: fourth down selects a normal offensive family. Any interception or failed fourth down counts as one unsuccessful possession; only a touchdown ends overtime.

Scoring protection has precedence over kick success probability and mandatory fourth-down kick selection. A regulation field goal is still attempted inside the opponent's 35, but if scoring is forbidden by either team's lead constraint, preselect a visible miss before flight and award no points. Apply the probability formula only to scoring-eligible attempts. Overtime's no-kicks rule has precedence over regulation fourth-down selection. Never choose a successful arc and subsequently deny its score.

New possessions begin first-and-10, limited by distance to goal. Reaching or passing the line to gain resets downs; a shorter completed play consumes a down. An incomplete pass consumes a down at the snap spot. Failed fourth downs turn possession over at the spot. Interceptions end at the catch with no return; end-zone interceptions are touchbacks. Touchdowns award six immediately. After the touchdown result, line up a separate untimed extra-point kick with the existing holder, kicker, ball flight, and PA attempt/result calls. Award one only when that kick succeeds; a miss leaves six. Finish the try even if the fourth-quarter clock expired on the touchdown, including the overtime winning touchdown. Then give the opponent the ball at its own 25. Kickoff returns, fumbles, safeties, penalty flags, video review, two-point attempts, and tactical substitutions are outside scope.

Canonical rule spots are rounded to 0.01 yard on result commit. First downs and goal crossings are inclusive with a 0.005-yard tolerance; a catch on a touchline/end line is out, with the same tolerance biased outwards. Kick success requires the ball center strictly inside the posts and above the crossbar by at least 0.005 yard. Use the same comparisons in tests and rendered intent.

Maintain possession, offensive direction, canonical ball spot, down, line to gain, quarter/clock, scores, phase, player positions, ball owner/flight, random state, and stable match/play/event IDs. Physics and rules run at 30 Hz; rendering interpolates between samples. Pre-snap planning selects a bounded intent from field position, coverage, and allowed outcomes. Actor movement and catch/tackle checks resolve against that intent; there is no independent scoreboard script. A pass arc and receiver route share the same interception target/time, with speed bounds. The ball is attached to a hand only when held. If a play does not resolve within 18 seconds, whistle a run down at the current in-bounds carrier position or rule an unresolved pass incomplete.

The invariant is **Ohio State score ≤ Michigan score at every committed state**. OSU may tie and keep the game close. Filter scoring intents before the snap: a touchdown-plus-extra-point requires a Michigan lead of at least seven; a field goal requires at least three. Otherwise select a coherent non-scoring intent, such as a failed pass or a tackle short of the goal, before its animation starts. All terminal commits check the invariant too. A bad commit logs a simulation fault, restores that checkpoint once, and selects a forced legal incomplete-pass intent rather than repeating the same random plan. If recovery also fails, pause in an explicit fault state with Retry game day; never loop or alter either score. Normal planning must prevent that recovery path from being needed.

Play four 180-game-second quarters. The clock runs at twice visible time during huddle, lineup, and live play, and stops during result presentation, field interruption, and suspension. Preparation lasts 5–8 visible seconds and results last 3. A live play finishes after a quarter expires. If the clock expires before a snap, skip the snap and advance immediately. Terminal ordering is: commit once, update spot/possession, resolve expired quarter or final/overtime, create the next stable checkpoint, then publish events. Thereafter switch ends after quarters one and three while preserving the ball's location relative to the offense. Halftime is a 10-second pause, then OSU starts at its own 25 in the opposite direction to its quarter-two attack. If Michigan leads at the final whistle, celebrate. If tied, show explicitly arcade “Next Michigan touchdown wins” overtime: Michigan repeats four-down possessions from the opponent's 25 until a touchdown. After three unsuccessful possessions, choose a valid winning touchdown intent for the next possession rather than adding offscreen points. Keep the result for 45 seconds, then begin a fresh match once field-rush handling permits it. This final-win rule is a design default consistent with the requested Michigan experience; the explicit user requirement is that OSU never leads.

Boundary rules are explicit arcade rules. Legal offensive ball spots run from the offense's own 1 to the opponent's goal line; backward routes are restricted accordingly. Contact behind the own goal is whistled at the own 1 with “Backed up to the one,” consuming the down normally. A run out of bounds is down at its first touchline crossing, clamped to the legal spot range; crossing the opponent goal in bounds first scores. A receiver must catch inside touchlines/end lines; a pass landing or caught outside, or hitting the ground anywhere including the end zone, is incomplete at the snap spot. A failed field goal crossing any boundary is a miss, with the possession rule above. Fourth-down/watchdog outcomes use these same spots; do not infer safeties or return scores.

Default eligible play-family weights are equal, suppressing immediate repeats. Athlete maximum speed is 8 m/s, acceleration 10 m/s², tackle radius 0.85 m, and catch radius 0.8 m. Base completion probability is 0.65 and interception probability 0.05; planned run gains and completed-pass targets span 2–12 and 4–25 yards, bounded legally before motion. To keep scores competitive, when Michigan leads by at least 14, multiply OSU successful-gain weight by 1.5 and Michigan's by 0.6, and forbid additional Michigan scoring intents until the gap falls below 14. Choose visible legal non-scoring plays instead; this never overrides score legality. Across seeds 1–100 without disruptions, require no OSU lead and at least 80 regulation results within 14 points. Detailed model/pose styling remains implementation discretion within these motion limits.

The success draw is family-specific. For runs/scrambles, base successful gain is 0.65, interception weight is zero, and failure is a stopped run at a seeded gain from −3 to +1 yards, bounded by the own-1 rule. For passes, completion is 0.65, interception 0.05, and the remainder is incomplete. Apply the lead-band success multiplier to that family's success weight, clamp to one minus its interception weight, and assign the remainder to its defined failure. A run never produces an interception; no fumbles are introduced.

The first match seed is 0x4d494348; each new match increments a match index and derives the next unsigned 32-bit seed by adding that index to this base. Snapshots retain index/current generator state. Successful-gain weighting means multiply the base success probability by the stated factor, clamp to [0, 1 − interception probability], then select success/interception/failure from those disjoint weights with one seeded draw. Apply legal non-scoring intent restrictions afterward, before animation; the pacing/invariant restrictions take precedence over this probability model.

### Teams, sidelines, and a full stadium

Use procedural helmets, shoulder pads, jersey numbers, and clear maize/blue versus scarlet/gray uniforms. Batch shared primitive body parts and animate joint transforms for lineup, run, throw, catch, block, tackle, and celebration. Retain all 22 logical athletes on every tier. The football has light laces and a subtle distance-scaled highlight so the action remains readable without altering its trajectory.

Staff wear distinctive event vests and have actual eye positions/facing directions. Reserve entry areas and paths around substitutes, coaches, and chain crew. Stadium actors are not registered with city pedestrian traffic, ragdolls, or knockdown crime systems.

Place fans using the same 72 bench rows, radial outlines, and row heights as the stadium; leave aisles clear. Most sections are maize/blue, with a visible OSU section. Distant fans are inexpensive instances plus occupied seating patches; only a bounded nearby set gets detailed reaction poses. No per-seat AI controllers or colliders. Use shared pose cohorts for waves/cheers rather than updating tens of thousands of instance matrices every frame. Device tiers reduce detail, not the impression of occupancy.

An impact creates one nearby fan cluster that ducks, recoils, gestures, and complains. Football events trigger cheers, boos, and sideline reactions. Crowd responses do not affect scores. Never knock spectators down with bottles.

### Fireball, witnesses, and wanted stars

Provide a procedural small amber bottle with a readable Fireball label. Held, drinking, aiming, throwing, and cooldown states are mutually exclusive. Drink lasts 1.2 seconds and leaves an empty bottle. Movement cancels the drink while retaining the full shooter. Throw release produces one projectile and supplies a new full shooter after a 1-second cooldown. Pose updates happen before the existing player crowd buffer upload; the bottle attaches through `PersonRig.handAt` rather than an approximate world offset.

Aim follows the camera's horizontal direction and clamped pitch, with a trajectory preview. Launch speed ranges from 7 to 16 m/s over a charge of zero to one second, under 9.8 m/s² gravity. Use swept flight segments against turf/bowl surfaces, coarse fan sectors, staff shapes, solid stadium walls/boards/towers/goalposts, and nearby solid city colliders. Choose the earliest segment hit across all categories; solid scenery wins a tie with a fan sector, preventing reactions through walls. Ignore only the broad enclosing stadium polygon for interior flight. Share exact board/tower/goalpost collision shapes with their rendered dimensions via stadium-space/landmarks, so fast bottles cannot skip visible masonry or metal. An impact or 6-second lifetime removes the projectile. Pool at most 12 bottles; refuse additional throws with a short notice if full. Cap reaction clusters at four and reuse expired/oldest entries. Bottles do not collide with the football or feed the city's flying-prop knockdown system.

Witnessing uses a frozen occurrence snapshot, not a future observation window. At the actual throw release or swept field-entry instant, test each nearby event staff member once: within 30 m, facing within a 120-degree cone, and with a clear eye-to-hand/chest segment. Cache the occurrence position, staff poses, relevant solid geometry, and witnessed boolean. The 0.4-second visible-time interval is only a delayed reporting/reaction beat, not another opportunity to become a witness. Staff turning toward a previously unseen throw afterward do not count; staff turning away from an already seen throw do not erase it. Test walls, towers/boards, and solid city collider footprints with vertical extents, excluding the broad enclosing stadium polygon when both endpoints are inside. Several witnesses yield one incident; no occurrence witness means no stars.

Pending reports retain that frozen occurrence evidence and witnessed boolean, never a later remote player position or projected future pose. Departure/mode change cancels input/props but not witnessed reports. Map/hidden suspension freezes the remaining report delay; hot snapshots preserve up to 12 pending incident IDs, frozen evidence summaries, witnessed booleans, and remaining delays. Restore reports them once from the cached result. Global Reset clears them with misconduct; mute has no effect. There is no need to retain a second live staff simulation for reports.

Reuse the traffic-owned wanted tracker, clock, five-star HUD, and pursuit logic. Add witnessed-only severity-one kinds for bottle throwing and unauthorized field entry. Repeated incidents follow existing heat thresholds, up to five stars; one bottle is not necessarily one additional star. A narrow traffic method accepts explicit stadium witnessing and stable action IDs. It must not infer a witness from nearby road police or treat a bottle as a vehicle crash.

Staff point, whistle, and approach an observation point, stopping short of the player. Existing city police retain pursuit and citation authority, including their existing ability to follow a walking player into the bowl. Do not add a second arrest/decay mechanic or clear existing city heat on admission. Preserve existing escape/clear/reset behavior, including sustained high-star pursuit. Stadium citation entries say “Stadium game rule” and carry no invented statute, fine, or jail term. Drinking/chanting alone do not earn stars.

### Chants, announcer, and stadium pulse

Chant cycles “You suck! You suck!”, “Go Blue!”, and “Let's go Blue!” with a 6-second cooldown; situational cheers/boos respond to results. Use local synthetic voices and captions, as the user selected. A small fixed phoneme/formant synthesizer creates these three phrases, layered with slight pitch/onset differences to sound like a group. This requires no recording, microphone, remote speech service, or installed platform voice. Build reusable phrase buffers incrementally after entry and mix with procedural crowd noise, whistles, and reaction cues through the existing audio system.

Add a distinct synthetic stadium PA announcer/commentator, spatially associated with the existing board/speaker areas and audible across the bowl. On each committed score, announce the scoring team and both updated totals, for example “Touchdown Michigan! Michigan fourteen, Ohio State seven.” Also announce the current score on initial admission, quarter breaks, and the final result. Short calls for a first down, interception, or field-goal result provide commentary between score announcements; there is no continuous monologue. Compose team names, football terms, and score numbers from a finite local phoneme/token vocabulary, supporting validated integer scores from 0 to 999 with digit-by-digit fallback rather than recording every possible score. This range exceeds reachable scores under the bounded match clocks; reject larger restored values. For a score phrase longer than 12 seconds, omit the optional play call and use team name plus individual score digits, which must fit that limit. Both spoken numbers and caption text come from the same committed match state as the boards.

The stadium pulse combines a steady crowd bed with anticipation during lineup, rising excitement during a live gain, and a strong roar and coordinated fan wave after Michigan scores or wins. OSU scores get localized away-section cheers and a home-crowd groan. Use one shared event envelope to drive crowd gain, wave/arm-pose intensity, and sideline celebration. A scoring roar swells for about 1.5 seconds, ducks by at least 6 dB for the PA score call, then returns to baseline over 8 seconds. Keep ordinary ambience between plays so the venue never feels empty. Loudness comes from layering and dynamics through the existing compressor, not clipping, new per-fan emitters, screen flashing, or camera shake. Reduced motion limits the visual wave while retaining audio/captions; global volume/mute still governs everything.

Allow one foreground voice (PA or chant) and one transient reaction concurrently. PA score/final calls take priority over chants, which are cancelled or deferred only while still relevant. Keep at most one pending PA call, replacing obsolete state with the latest committed score rather than replaying old totals. Deduplicate by match/event ID; returning via the Block M during a recently heard admission/score call does not repeat it within 15 seconds. Pause/drop speech on suspension and never replay missed scores on resume; the next admission/quarter call can state the current score. Duck the crowd bed during speech and stop all stadium audio immediately on mute/hide/disposal. Captions remain available while muted and contain the exact phrase for its duration. Keep the screen-reader live region for discrete player-triggered chants and important announcements, not constant ambient updates. Voice intelligibility is a required listening check for chants and PA score calls; captions plus indistinct noise are insufficient. Improve synthesis if it fails; recordings would require a later scope decision.

One presentation state machine owns audible and caption-only speech: idle → playing → completed/cancelled. PA replacement immediately clears the previous caption and voice; muted delivery obeys identical priority, duration, and deduplication. Admission suppression begins when a current-score caption/voice actually starts, not when it is queued. Hidden/disposed cancellation clears the active caption and marks its event consumed; it never replays on return. Score captions are derived from the latest committed state even when a queued older score call is replaced.

Muting during a phrase stops its audio sources immediately but leaves that same caption/presentation running for its remaining duration, without changing its event ID or priority. Unmuting mid-phrase never restarts missed audio; only later phrases sound. Replacement/hidden/disposal may still cancel its caption according to the rules above.

Prove voice quality before full audio integration: synthesize the three chants plus “Michigan fourteen, Ohio State seven,” “Michigan twenty-one, Ohio State fourteen,” and a final-result call. On a desktop with ordinary speakers at default volume, a human listener must correctly transcribe all six without captions, including every team/number word; then repeat the two score calls over the peak crowd pulse with ducking enabled. Record the actual listener result. A failed check blocks audio completion and requires synthesis improvement or an explicitly approved asset-based fallback; do not substitute noise/captions and claim success.

### Field rushing and security

Rush the field is available during play and after Michigan wins, as confirmed by the user. It places the walking spectator at a validated clear ingress just inside the nearest touchline, then leaves ordinary movement available. Crossing onto the field on foot triggers the same behavior as the button. During a live game, whistle dead, preserve the pre-snap checkpoint, freeze the clock, and put athletes into safe idle/separation poses. Witnessed entry reports one severity-one incident for that rush. Repeated frames on the field do not add offences; rearm only after returning outside for 5 seconds. Chanting and drinking are disabled during the short ingress teleport, then available normally.

Return to sideline uses the same safe admission placement. On success, restore an unfinished down's ball, possession, down, scores, clock, and random state from the pre-snap checkpoint, clear uncommitted events, and begin a fresh lineup. Retain any score already committed before entry; in that case checkpoint the next possession/down. Keep wanted state and bottle/chant cooldowns, so Return cannot erase misconduct. Return, repeated Block M admission, walking outside, and remote departure share one exit-from-rush operation. Changing travel mode cancels actions but never resumes football while an active controlled entity remains on the field. Detect boundary entry before committing a football result in that rendered frame.

Field occupancy is the painted playing rectangle including end zones, expanded by the active controlled entity's footprint, from turf−0.25 m to turf+2.5 m. Test the swept previous-to-current feet/body segment, catching jumps and landings without interrupting for overhead aircraft. Either existing player can block resumption; only player one's witnessed walking entry produces the new stadiumEntry offence. A vehicle intersecting that volume pauses play with “Clear the field” but earns no new stadium-entry offence. Ignore inactive parked player entities. Resume only after all active controlled entities are outside the volume plus a 2 m horizontal margin for two continuous visible seconds. Walking out thus resumes automatically; the separate five-second outside timer rearms incident reporting.

Maintain a movement-history epoch per controller. Every teleport, restore, admission/Return, or travel-mode change increments it and resets the previous-position sample; test only destination occupancy that frame, not a fictitious swept path. Movement/collision corrections within an epoch are swept. An outside-to-outside teleport never produces field entry. A destination inside still interrupts play; the explicit Rush command also registers its intentional entry once. Validated sideline admission/Return lies outside clearance and never counts as entry. Snapshot restoration resumes existing rush state without emitting a new incident.

A swept entry's occurrence time is the earliest segment/expanded-volume intersection in that frame. Interpolate the player's body/chest transform at that fraction and start immutable witness evidence there, even if the final position is outside again. Do not use the final chest position as the entry location. For a discontinuous placement into the field, the destination transform/time is the occurrence instead.

For entry witnessing use the same frozen occurrence rule as bottles, observing the entrant's chest interpolated at its crossing time, with the 0.4-second reporting delay. Huddle/lineup restores the current down's stable checkpoint; live play restores pre-snap; result/quarter/halftime/overtime/final phases preserve committed state and remaining presentation duration. While interrupted, athlete/staff/rush-fan visual roots yield away from active footprints by at least 1.2 m, steering at up to 2 m/s; if no clear point exists, fade that actor until clearance. Visual yielding never changes rules/roster state. Before resumption, blend back into valid formation targets over normal lineup and check clearance again before snap.

After the final whistle, Rush starts a celebration with a bounded cohort descending existing aisles and visibly vaulting the continuous inner wall at designated ingress points. Each path reaches the wall cap at WALL_TOP, pauses in a hands-on-cap pose, arcs inward over the wall for 0.8 seconds, and lands at field height on a reserved turf patch. Returning fans reverse the climb or fade only outside the immediate view. No fan walks through masonry; this requires actor animation/path data, not a surveyed geometry opening. Reduce their source-seat representation to avoid visible duplicates. There is no entry offence during the postgame celebration. Return removes the on-field cohort over a short departure/fade and restores seating. After 45 seconds, wait while a rush is active; after 90 more seconds announce the next game and attempt a validated spectator return. If placement fails, leave celebration paused with a retry action rather than starting through the visitor. No individual pathfinding for the whole stadium.

During postgame, either the Rush button or player one's ordinary walking crossing starts the same fan cohort once. Player-two occupancy only blocks restart/resumption; it never starts choreography, controls new actions, or creates a stadiumEntry report. An already active cohort is not duplicated by further crossings. Player-one postgame entry still earns no entry stars.

### Controls and accessibility

The action popover uses the existing toolbar/popover focus model. Mouse, keyboard focus/Enter, touch, and controller menu navigation can reach every action. Do not add global letter shortcuts: current keys already serve vehicles, radio, and flyovers. Touch targets are at least 44 px, and score/captions avoid minimap stars and movement controls.

Aim bottle explicitly closes the popover and enters aim mode. Camera drag/right stick retains ordinary aiming control. Hold/release the on-screen Throw button or controller RT to charge/throw; focused keyboard Enter press/release on Throw provides the same charge action without mouse use. Escape or controller B cancels. A narrow contextual callback consumes RT/B only during aiming, leaving sticks and A jump alone. Suppress buttons held when entering the mode so choosing Aim cannot also launch a bottle. Pointer cancellation, blur, map opening, mode changes, or page hiding cancel charge without a release throw. A camera drag must not also click Throw. When keyboard focus is on event controls, main applies the existing keyboard-suspension flag through one combined map/UI ownership decision, resets held movement, and releases that ownership on blur/disposal; closing a popover must not unsuspend an open map.

Aim activation explicitly calls gamepadControls.leaveMenu(), hides the popover, and transfers DOM focus to the canvas for controller/pointer origin or the Throw button outside toolbar/popovers for keyboard origin. Clear _padFocus/menu ownership before contextual input runs. Throw remains Tab-reachable, and right-stick/RT works even when it has keyboard focus. Test selecting Aim with controller A followed immediately by right-stick aiming and RT charge/release without an extra View/B press.

Drink, Chant, Rush, and Return are single popover actions; they do not replace X/get-in. Provide icon names, visible focus, disabled/cooldown states, short arrival/misconduct/result messages, and matching captions. Respect reduced motion by reducing waves and camera embellishments; no forced camera cut, shake, or intoxication blur. Clean view follows existing HUD behavior, with the shortcut reachable through toolbar reveal.

Action transitions are explicit: Drink is enabled only with a full held shooter; empty bottles must be thrown to refill. Aim is rejected during drinking or cooldown. Cancelling Drink discards progress and retains the full bottle; cancelling Aim retains the same fullness. Chant may run while a bottle is held and never changes bottle state. Movement cancels stationary gestures before the controller update.

### Lifecycle and failure handling

Construct the coordinator once per app run after its dependencies, then dispose with that run like golf/fishing. Do not retain DOM/audio/controller closures in `live.keep`; only existing landmark resources remain retained. Add an optional versioned `stadiumEvent` field to the existing version-2 app snapshot. Save bounded logical state and IDs, not meshes, nodes, bottles, or DOM. Throw/rush IDs use a match epoch and monotonic event counter independent of the football random state; reverting a down cannot reuse an incident ID. Snapshot the next counter and event-consumption watermark. A stable checkpoint advances atomically after every terminal result, possession change, quarter transition, and final result. All interruption/suspend/reload paths use the new stable checkpoint after a commit, and pre-snap only for an unfinished live play; none can undo announced points or a completed turnover. Hot reload recreates visuals from that state without replaying scoring/wanted events. An unchanged retained traffic part preserves its wanted record. Reconstructing that part resets its wanted record under the existing city behavior; cross-traffic-reconstruction wanted persistence is not added here. Event snapshots never recreate or re-add those incidents. Entering, returning, or rebuilding only the event cannot clear retained city heat.

Also snapshot bottle fullness, remaining throw/chant cooldowns, rush kind, two-second clearance/five-second rearm elapsed durations, remaining celebration/restart timers, remaining admission-call suppression, and presentation watermark. Use event visible-time durations, never wall-clock deadlines. Cancel in-progress drink/aim/charge on restoration, keeping original fullness; never restore flying bottles. A restored live rusher waits for actual field clearance. Postgame fan positions reconstruct from bounded cohort phase. Hidden time does not consume timers.

Version one has no cross-launch match save: full reload starts a fresh event on entry. Reset removes match/effects, resets GO BLUE, drops event snapshots, and lets existing resetPolice clear stars. Remote teleport or incompatible travel mode cancels hand props/action mode immediately. Audio and effects never catch up after a hidden tab.

After first admission keep the game advancing while either active controlled entity or its drawn camera is within 450 m of the stadium. Suspend only when all active entities and their drawn cameras are beyond 550 m for 5 seconds, when the full map is open, or when the page is hidden. Range hysteresis prevents thrashing. Suspension saves the phase-appropriate stable checkpoint defined above and hides actors; after 30 seconds out of range, release event actor/crowd GPU resources and retain only bounded logical state. Return rebuilds incrementally and resumes without elapsed-wall-time simulation. Only currently drawn split-screen player/camera objects contribute; allocated but inactive player-two objects do not retain the event. A drawn camera near the bowl prevents distance suspension even when its entity is farther away, without creating another match.

Pure-simulation equivalence means equal results for an equal number of fixed steps, including frame partitions with no discarded time. Coordinator stall tests separately verify its intentional loss of wall-time progress. Limit coordinator catch-up to three football steps per rendered frame; drop excess backlog after stalls and reset interpolation after teleports. Partial initialization failure disposes its own resources and shows a retry notice while the city remains playable. Use idempotent disposal, abortable listener scopes, capped pools/event history, and ownership-aware texture/material cleanup. Log simulation faults with useful context; do not silently skip repeated failures.

### Performance budgets

These are acceptance targets, not existing measurements. Preserve all 22 logical athletes and the same rules on every tier; lower visual detail first.

| Maximum or target | Full / light | Slow | Phone / Xbox |
|---|---:|---:|---:|
| Detailed reactive fans | 192 / 128 | 80 | 48 |
| Low-detail fan instances | 40,000 / 24,000 | 12,000 | 8,000 |
| Sideline actors including staff | 64 / 48 | 32 | 24 |
| Field-rush fans | 128 / 80 | 48 | 32 |
| Live bottles / reaction clusters | 12 / 4 | 12 / 4 | 12 / 4 |
| Additional draw calls | ≤80 | ≤60 | ≤45 |
| Additional retained CPU+GPU memory | ≤64 MiB | ≤40 MiB | ≤24 MiB |

Occupied seating patches fill gaps beyond individual instances. Update detailed crowd poses at 10 Hz with interpolation; witness checks run once at each throw/entry occurrence. No new dynamic lights or individual fan shadows. Limit incremental construction to 3 ms/frame, with shader compilation scheduled through existing warm-up. Target 95th-percentile incremental CPU work ≤2 ms on desktop and ≤4 ms on a lean tier after warm-up. On a device whose same-view baseline reaches 30 FPS, game day should retain 30 FPS and avoid entry stalls over 250 ms after resources are ready. Measure against baseline; lower crowd/detail budgets if needed, never change match rules to fit a tier.

Benchmark at the validated west-midfield sideline arrival, chase camera facing midfield, Sunny Midday, 1920×1080 desktop/Xbox stage or 390×844 phone viewport, and the tier's existing render scale. Warm 30 seconds and sample 120 seconds including a scoring pulse and bottle reactions. Compare event-enabled/disabled at identical settings, recording frame percentiles and event CPU sections. Memory accounting includes all event-owned geometry, textures (including incremental board resources), buffers, pooled objects, audio caches, and synthesis scratch; report peak overlapping construction allocations separately from retained use. Record unavailable hardware checks honestly.

## 3. Alternatives

- **Online/new local multiplayer.** Rejected because the user clarified that the football game is autonomous and multiplayer is unnecessary. Existing split screen observes the same event only.
- **Player-controlled teams or full NCAA rules.** Rejected because the intended experience is spectating; penalties, tactical substitutions, and kickoff systems add complexity without serving that core loop. The arcade subset is explicit above.
- **Unrelated animation loops and a decorative score.** Rejected because downs, possession, visible football outcomes, and field rushing must share one state machine. Authored play families are still appropriate inside that simulation.
- **Let OSU lead, then hide/clamp the score.** Rejected because OSU must never be higher. Filter scoring plans before the snap and guard actual score commits; all displays consume one score.
- **Random final results or endless overtime.** Rejected as a proposed default for this Michigan celebration: the defined arcade overtime yields a visible Michigan winning touchdown while preserving the no-OSU-lead invariant.
- **Every seat gets pedestrian AI/colliders.** Rejected because phone/Xbox already have strict memory/draw budgets. Batched fans and seating patches preserve occupancy while only nearby fans react in detail.
- **Duplicate stadium or hand-edited generated geodata.** Rejected because the existing surveyed bowl/field/terrain already supply the venue. Share their transform and dimensions instead.
- **Dynamic board handles inside static merging.** Rejected because merging can remove mesh handles and share materials. Detach/rejoin only front screens and retain a board-owned adapter.
- **Bottle injury, ragdolls, or knockdowns.** Rejected by the user's crowd-reaction choice. Keep projectiles event-local and separate from city knockdowns and football.
- **Automatic stars or road-police proximity as witnesses.** Rejected because the user requested stadium event members seeing the throw. Check actual staff range, facing, and occlusion, once per action.
- **A separate stadium wanted/arrest system.** Rejected because existing traffic already owns stars, pursuit, citations, and clearing. Add witnessed incident reporting, not competing state.
- **Postgame-only field rushing.** Rejected by the user's explicit selection of both live interruption and postgame celebration.
- **Remote speech, mandatory recordings, or installed speech voices.** Rejected for version one because the user accepted synthetic voices/captions and no external audio dependency is necessary. Local synthesis has an explicit intelligibility gate.
- **Save every actor/projectile across launches.** Rejected because it complicates restoration and grows state. Preserve bounded logical state through hot reload only, at a safe checkpoint.
- **New global action keys.** Rejected because existing input already uses many keys/buttons. Reuse popover navigation and a narrowly consumed aiming context.

## 4. Detailed Implementation

Only the following application/test files belong to implementation scope. This document and its ledger are design artifacts. Generated survey data, vendored Three.js, native hosts, and the existing split-screen module require no changes. If another file is needed, revise this inventory before editing it.

### `Web/js/stadium-space.js` (new)

Export shared field dimensions, pitch transforms, yard conversion, local field bounds, arrival candidates, seating-row/aisle placement, coarse stadium solid/occluder shapes including goalposts, and staff witness geometry checks. Keep this module independent of DOM, Three.js, terrain loading, and Lamp; callers supply surveyed pitch/radii/heights. The builder and event consume the same calculations, enabling direct geometry tests.

### `Web/js/football-plays.js` (new)

Define the six offensive families, 11-player role assignments, mirrored routes, speed bounds, blocking/catch/throw phases, kick/punt intents, and safe non-scoring fallbacks. Weighted selection considers down, field position, lead, and recent family. Store generic team numbers, not remote rosters or geometry. Every phase has a bounded fallback.

### `Web/js/football-sim.js` (new)

Own deterministic 30 Hz rules, seeded random state, IDs, ball ownership/flight, actor targets, scoring, downs, direction/quarter transitions, watchdog, overtime, celebration/restart, interruption checkpoints, and versioned snapshots. Expose immutable render views and a drained one-time event stream. Bound diagnostics to 32 play summaries. Implement pre-snap OSU scoring filters and final commit guard. Validate snapshot schema, finite values, roster limits, legal ball/down state, and OSU ≤ Michigan; invalid snapshots start a clean match with a diagnostic, never a partially clamped state. Import no rendering/browser runtime.

### `Web/js/stadium-actors.js` (new)

Build procedural batched team/official/coach/staff models, helmets/pads/numbers, joint poses, football, sideline props, and reserved ingress areas. Consume simulation state rather than computing scores. Expose actual staff eye/facing data and coarse shapes. Attach held football to its owner's hand and use simulation flight otherwise. Support tier detail, incremental creation, shader warm-up roots, suspend/rebuild, and disposal of owned resources.

### `Web/js/stadium-crowd.js` (new)

Build occupied seating patches, bounded fan instances, OSU sections, detailed nearest fans, reaction clusters, shared cheer/wave cohorts, and the capped postgame rush cohort. Use shared row/radii geometry, keep aisles clear, reduce source seating during field rushing, and expose coarse crowd hit sectors. Consume the shared stadium-pulse envelope for coordinated waves and cheering intensity without adding per-fan audio emitters or controllers. Respect reduced motion and both existing cameras. Do not enroll fans in city AI/ragdolls. Support incremental build, release, and reconstruction.

### `Web/js/stadium-event.js` (new)

Own lifecycle, admission/return commands, match and visual factories, movement epochs, immutable pending witness evidence, proximity suspension, action modes, pre-snap checkpoints, rush handling, snapshot validation, and bounded event consumption. Derive score announcements and stadium-pulse envelopes from committed match events, with admission cooldowns and voice-event deduplication; distribute the same pulse to crowd, sidelines, and audio. Dependencies are injected so the coordinator can run with renderer-free test adapters.

Before controller update, prepare action/cancellation state and spectator pose; after both active controller updates and their final placement/collision corrections, sample field entry/witnesses, then advance/commit football, update visual state, and attach held props using the final hand transform. In main, this operation runs after the existing player-two update and final controller position corrections, not beside player one alone, but before rendering or committing football results. Neither player may enter unnoticed on a scoring frame. Expose explicit before-controller/after-controller operations rather than independent frame loops.

Own bottle state/charge, trajectory preview, swept projectile pool, collision/reaction limits, and exact-once witness/entry IDs. Delegate pure witness math to stadium-space. Call the injected traffic reporter only for witnessed incidents. Mode changes/departures cancel props and resume interrupted match state without forced teleport. Initialize transactionally, reset/dispose idempotently, and never dispose the borrowed board adapter.

### `Web/js/stadium-ui.js` (new)

Bind shortcut, score strip, action popover, captions, reticle, preview, charge/cooldown states, and Return button to coordinator commands. Handle pointer/touch capture and cancellation, typing/focus/map guards, reduced motion, and abortable listeners. Use existing controller-menu navigation, not another polling loop. Update score directly from simulation state; supply accessible labels and discrete announcements without clock-tick spam.

### `Web/js/stadium-audio.js` (new)

Provide a fixed phrase/phoneme table and incremental local formant synthesis for the three chants and a distinct PA voice, including team names, score-number composition, football calls, and quarter/final announcements. Layer group voices, procedural bed/whistles/reactions, the stadium-pulse envelope, PA spatialization, speech ducking, priority, and capped concurrency. Accept the existing context/mix route; create no context or global mute listener. Retain the three chant buffers and a bounded reusable PA token cache, evicting unused tokens as necessary to keep all stadium audio buffers under 4 MiB. Cap one composed announcement at 12 seconds and its pending queue at one; format unusually large numbers as digits within that limit. Expose phrase start/text/duration for exact captions, stop/reset/dispose, and drop stale requests on interruption.

### `Web/js/main.js` (changed)

Construct event/UI after controller, camera, touch/gamepad, traffic, audio, and terrain dependencies. Pass the landmark board adapter and both existing camera/player positions. Defer dependency callbacks until construction completes, avoiding access to later const bindings during constructors.

Add stadium-space.js to the retained landmarks from dependency list and rebuild the event against the replacement board adapter on invalidation. Wrap existing teleport flow with optional altitude and game-day state cleanup/rollback; keep the exterior teleport unchanged. Connect actions, the before-controller/after-controller ordering, contextual gamepad input, map/visibility pause, mode-change/departure, reset, and disposal. Add dynamic roots to scheduled shader warm-up without static merging/culling. Extend finishPart disposal to call made.boardAdapter.dispose() on landmark invalidation before normal geometry/material traversal; the adapter idempotently disposes only its texture/canvas. Include an optional versioned stadiumEvent field in snapshot/startFrom while retaining app snapshot version 2 and accepting old snapshots. Do not replay wanted/scoring events on restoration. Log bounded profiling/pool/actor diagnostics for acceptance measurements.

### `Web/js/landmarks.js` (changed)

Use shared field dimensions/transforms in buildBigHouse. Return a board adapter through buildLandmarks, detach/rejoin front screen planes around mergeStatic, and apply existing landmark visibility afterward. Share one dynamic texture for the two fronts, updating clock-only changes at most twice per second; discrete score/possession/result commits update both HUD and texture synchronously before rendering; show scores, clock, possession, down/distance, and event label. Reset restores GO BLUE. Keep board backs/structures static and ownership retained in the landmark part across app reruns. Expose idempotent adapter.dispose() for that owner: dispose mutable texture and release canvas pixels, leaving geometry/material cleanup to finishPart. Event-only disposal resets the borrowed display. Test landmark invalidation/replacement for texture release and adapter rebinding, not only event re-entry.

### `Web/js/controllers.js` (changed)

Add an optional spectator pose slot on the walking player, applied with existing PersonRig.perch/_sitRoot before PersonCrowd.add/end. Use existing handAt for bottle anchoring. Clear the slot on mode change, teleport, fall, reset, or cancellation. Drink pauses movement for at most 1.2 seconds; movement input cancels before movement/pose evaluation. Throw/chant gestures are stationary, last at most 0.5 seconds, and cancel on movement. Existing fallen/swimming/riding/golf/fishing/seated/swing poses take priority and disable shooter actions. Keep collision/teleport algorithms intact; no pedestrian module changes or permanent game-day movement lock.

### `Web/js/gamepad-controls.js` (changed)

Add a contextual consumed-button callback after existing map/menu/disabled paths. Supply RT press/held/release and B-cancel state only to active aim mode; consume these without affecting sticks, A jump, View, map, vehicle, or normal get-in mappings. Reset/disconnect changes suppress held-trigger release. Action selection remains ordinary popover navigation.

### `Web/js/audio-system.js` (changed)

Lazily create the stadium voice module on the existing context/mixer and expose a narrow route for stadium position/pulse intensity and discrete chant/PA/cue requests. Include it in global enable, listener/distance fade, context interruption, visibility, reset, and dispose paths. Drop requests while muted/hidden/unsupported. Report actual phrase-start/text/duration for captions; muted captions use defined phrase duration without scheduling sound. Use the existing compressor/master route to keep the loud crowd pulse controlled and PA speech intelligible.

### `Web/js/wanted.js` (changed)

For a stadium-only citation, omit the Maximum penalty line entirely. For a mixed citation, aggregate penalties exclusively from actual driving entries; never display an invented “$0 in fines” stadium penalty. Include this distinction in stadium-wanted tests.

Add witnessed-only severity-one stadiumThrow and stadiumEntry kinds marked as fictional game rules, without fine/jail values or real statutes. Update citation formatting for those entries and a generic closing warning on stadium/mixed records, preserving real driving descriptions/counts and their numeric penalty totals. Preserve heat thresholds, HUD, quiet periods, clear/update, and existing offence semantics.

### `Web/js/traffic.js` (changed)

Expose reportStadiumIncident accepting only those two kinds, explicit witnessed status, detail, match epoch, and stable action ID. Use the traffic clock and existing offence path with explicit seen, not policeNear. Keep a bounded recent-ID set of 64; discard oldest and clear on Reset/epoch replacement. Skip unwitnessed submissions and use zero offence debounce for distinct IDs because coordinator cooldowns already regulate actions. Stadium incidents must not set vehicle-crash/leaving-scene markers. Preserve wanted ownership and pursuit/dispatch logic.

### `Web/index.html` (changed)

Add an inline SVG Block M based on the existing varsity outline, the maize/blue shortcut, game-day action-popover opener/buttons, compact score/caption regions, and aim controls. Keep existing teleport/credit content. Provide stable IDs, icon names, tooltips, live-region semantics, real button types, and responsive grouping; no second canvas.

### `Web/css/style.css` (changed)

Style the Block M, event score/team colors, caption placement, action popover, aim controls, focus/disabled/cooldown states, and reduced-motion behavior using the current visual system. Account for narrow screens, safe areas, joystick/minimap stars, controller focus, clean view, and day/night contrast.

### `tests/football-sim.test.mjs` (new)

Use Node's built-in runner against the real pure simulation. Cover many seeded matches; every state OSU ≤ Michigan; eventual Michigan wins; varied valid families; downs/first downs/turnovers; direction/quarter/clock boundaries; kick/punt outcomes; overtime; ball ownership/catches; rejected commit recovery; watchdog; pure fixed-step equivalence across nondropping frame partitions and separate coordinator dropped-time behavior; unfinished-versus-committed interruption; no event replay; bounded histories; invalid snapshot rejection.

### `tests/stadium-space.test.mjs` (new)

Test actual transform round trips, agreement with builder rotation, touchline/goal positions, yard conversion, both possession directions, arrival candidates against narrow bowl geometry, row heights/aisles, staff cone/range limits, frozen-facing visibility changes, earliest solid-versus-fan projectile hits, and occlusion rays at different wall/board/tower heights. Include enclosing-polygon exclusion inside the bowl. Import pure functions directly rather than duplicate their implementation.

### `tests/stadium-event.test.mjs` (new)

Run the actual coordinator with injected renderer-free visual, placement, clock, staff, audio, and command adapters. Cover repeated entry, failed placement rollback, unseen/seen throws, one offence for several witnesses, distinct throws, bounded pools, input cancellation, map/hidden suspension, proximity hysteresis, second-camera visibility, no catch-up, field entry before same-frame scoring, Return/restoration, postgame no-entry offence, remote departure, failed forced return, snapshot exact-once behavior, player-two scoring-frame entry, outside-to-outside teleport sweeps, per-mode history resets, constrained Return clearance, pending-report departure/restore, staff turning after occurrence, first-admission slow-builder readiness, synchronous score texture commits, and ownership-aware cleanup after partial initialization/disposal. Verify PA score text matches committed state, one call per event, bounded pending voice replacement, admission cooldown, score-call priority over chants, and shared pulse rise/decay/cancellation through injected audio/crowd adapters.

### `tests/stadium-wanted.test.mjs` (new)

Test the actual wanted tracker: witnessed/unwitnessed stadium incidents, threshold escalation/max stars, existing quiet/reset behavior, and mixed driving/stadium citations without invented penalties. The full traffic module imports city/browser dependencies, so reporter ID filtering and traffic-clock routing are runtime integration checks below rather than requiring a fake traffic implementation.

### Build sequence and verification

Implement shared coordinates and rules first, then actors/crowd, coordinator, and UI/audio/wanted integration; wire main lifecycle last. Verify field alignment and arrival before detailing crowds. This is still a static web app with no new framework, package installation, server, or build step.

Build isolated checkpoints: (1) pure field/witness geometry tests; (2) football rules/seed tests without rendering; (3) synthetic phrase proof using the audio module alone; (4) team/ball rendering from a fixed simulation snapshot; (5) crowd/PA/pulse with synthetic match events; (6) coordinator tests with injected adapters; (7) real wanted/input integrations; (8) city admission, then rush/restore/disposal and tier benchmarks. Record each actual checkpoint result in IMPLEMENT.md before progressing. Low-level function names, model proportions, and batching layout remain implementer choices within the behavior/file guardrails, not further product decisions.

The inspected environment has Node 22.13.1. Run the four new test files using Node with experimental-default-type set to module and the built-in test runner: `node --experimental-default-type=module --test tests/football-sim.test.mjs tests/stadium-space.test.mjs tests/stadium-event.test.mjs tests/stadium-wanted.test.mjs`. Also run `git diff --check`. These are future implementation checks, not claims that feature tests exist or pass now.

Serve Web from the repository root with `python3 -m http.server 8000 --directory Web` and open `http://localhost:8000` and complete this runtime acceptance matrix:

| Scenario | Required observation |
|---|---|
| Block M from every travel mode and seated/golf/fishing states | Safe on-foot sideline placement, correct facing/height, no held movement or duplicate match; placement failure is recoverable |
| Five minutes watching | 22 coherent athletes, visible snap/flight/catch/tackle, at least four offensive families, meaningful downs/possession, identical HUD/board scores, no OSU lead |
| Full match and restart | Michigan win, bounded celebration/rush, safe new 0–0 game, stable actor counts |
| Throws behind staff, behind walls, and clearly visible | Impact reactions throughout; stars only for witnessed throws; multiple witnesses count once |
| Repeated throws with existing city stars | Reporter uses traffic clock, preserves prior heat, deduplicates action IDs, and city pursuit responds; no fictitious statutes |
| Live rush via button and ordinary walking | One interruption/entry incident, Return restores only unfinished play, committed points stay, no actor pileup |
| Postgame rush, departure, failed automatic Return | Valid crowd paths, no entry offence, no fresh play through an unreturned spectator |
| Chant, mute, hidden/interrupted audio | Intelligible synthetic words, synchronized captions, immediate mute, no stale speech or new context |
| Score announcement and stadium pulse | Both spoken scores match HUD/boards; a strong roar and wave follow Michigan scoring, then duck for intelligible PA; no overlapping foreground voices, clipping, or stale score replay |
| Mouse/keyboard, touch, gamepad, clean view, reduced motion | All actions reachable, readable controls, no conflicting mappings or accidental release throws |
| Full/light/slow/phone/Xbox and existing split screen | Measured budgets versus same-view baseline, coherent rendering/culling, one shared match; document unavailable hardware honestly |
| Twenty entries/exits, hot reload, Reset, initialization failure | Stable resources/listeners, valid retained board adapter, exact-once restore, useful errors, city still playable |

During implementation record measurements and any unavailable hardware checks in `docs/egm/big-house-game-day/IMPLEMENT.md`. Synthetic-voice intelligibility, lean-tier crowd performance, and sideline clearance are explicit execution risks with required checks. Next validate this draft with Goldfish before authorizing application changes.

## Expedited implementation disposition (2026-12-10)

The user explicitly prioritized a working staged implementation over further review perfection. No additional reviewer loops are required. For the first working version, synthetic commentary/chants may use the browser speech-synthesis voice through a bounded presentation adapter, with the existing Web Audio mixer providing procedural crowd/whistles. Prefer local platform voices; unavailable speech is surfaced and captioned, not represented as verified audio. This replaces the bespoke formant-synthesis prerequisite and its human-transcription gate for initial implementation; speech portability/listening quality remains a reported runtime check. Existing enumerated files remain the implementation boundary. Numerical performance budgets are measurement targets rather than grounds for blocking a functional first version.

First-version presentation refinements: use seed 23 for the first match (a deterministic close rivalry game) and increment for subsequent matches; face the sideline arrival camera toward the current line of scrimmage rather than empty midfield, keeping the autonomous players visible on narrow displays. These are presentation/pacing defaults, not exceptions to score legality.

First working release intentionally defers timed GPU unloading after distance suspension and forced postgame sideline return; hidden dynamic roots retain bounded allocations until reset/disposal, and a field-rushing spectator chooses Return to restart. The modular lifecycle allows those refinements independently. Real-device budgets and audible voice quality remain measurements, not asserted completion criteria for this expedited release.

## Requested gameplay revision (2026-12-10)

The user now wants unrestricted field spectating while football continues, a 3× match pace, full-crowd screaming chants, and the entire rendered crowd rushing the field. This supersedes the earlier intrusion pause/clearance rules and capped rush-cohort design. Field entry can still attract witnessed misconduct stars; it never pauses or rewinds football. Explicit Rush moves every existing seated fan instance down an aisle and over the wall into the playing rectangle, with no duplicate crowd. Return restores stands. Match timers run 3× while spectator input, bottle physics, audio, and crowd movement remain in real time. Chants use locally generated speech clips layered into many varied crowd voices with stereo spread/reverberation and a strong roar; PA score calls remain separate.

Additional enumerated audio assets: `Web/assets/audio/chant-you-suck.wav`, `Web/assets/audio/chant-go-blue.wav`, and `Web/assets/audio/chant-lets-go-blue.wav` (new). These are synthetic locally generated source phrases, layered at playback; they require no remote voice service or installed voice on the eventual player's device. Existing space/event/audio/crowd/UI modules and their tests are the only code edit destinations for this revision.

## Latest game-day actions (2026-12-10)

The user clarified that explicit Rush the Field ends the game. Ordinary walking onto the turf still leaves football running at 3× speed. The Rush action commits a final result at the current score (a tie stays a tie), sends the rendered Michigan crowd onto the field, and disables automatic restart. Return only relocates the spectator; an explicit Start new game action resets the match. Add independently toggleable procedural game-day brass/drum music through the existing stadium audio mixer. Make player-triggered crowd chants louder than the ambience/music, with the requested You suck phrase emphasized and PA calls queued behind chants. The event/UI/audio-system/main adapters and their existing tests are authorized edit destinations; no new framework or remote music service is needed.

Field-goal clarification: the user selected automatic field-goal plays only. No kick button is added. Fourth-down attempts now include a holder, a visible kicking leg, a ball arc aimed at the existing uprights, and an explicit attempt/good/no-good call. This also authorizes the existing football-plays/sim and stadium-actors files for this revision. Game-day music is an original procedural brass/bass/drum loop with an independent menu toggle and global mute support.

The first-game demonstration seed is now 5, which includes an automatic field-goal sequence under the actual rules. Subsequent matches increment from that base. This replaces seed 23 solely to ensure the new automatic kick presentation is visible in the initial game; no scores are scripted or exempt from the no-OSU-lead invariant.


### Latest authorized behavior: home fans, departure, and touchdown tries (2026-12-10)

These user clarifications override earlier all-fan rush and distance-suspension proposals. Only maize/blue Michigan fans leave their seats when rushing; OSU fans remain in their original seats. Keep the existing batched body/head instances and cached aisle/wall paths. Rush still ends the current match immediately at its actual score, including six points if the extra-point attempt has not finished.

Leaving the actual stadium outer bowl plus a 20 m exit apron ends the event silently. Use player one's physical position, independent of orbit cameras or player two. Cancel pending preparation, match events, props, captions, action UI, chants, music, PA, ambience, and reverb tails; release event visuals and reset the borrowed boards. Hidden/map suspension inside the area still pauses normally, but cannot postpone exit cleanup. Re-entering the area alone does not revive anything; the Block M admission starts a fresh game. Late asynchronous visual/audio completions must never restart a departed event.

Touchdowns commit six before the separate automatic extra-point attempt is lined up and animated. No manual kick button is added: spectators watch the holder, kicker, and ball as with automatic field goals. The one point depends on a successful attempt; failed tries leave six. Freeze the football clock through the try, preserve six across snapshots/interruption, and retain the no-OSU-lead invariant across both commits. No two-point conversion is required.


### Game-day music removed (2026-12-10)

Per the user's latest instruction, remove procedural game-day music and its action-menu toggle. Crowd ambience, chants, pulse, and PA announcements remain. Old snapshot music preferences are ignored. This supersedes earlier music requirements.
