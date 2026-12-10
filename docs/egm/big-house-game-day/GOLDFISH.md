---
feature: big-house-game-day
design_doc_path: docs/designs/big-house-game-day.md
date_opened: 2026-12-10
human_review_gate: skipped-solo
rounds: [1, 2, 3, 4]
---

# GOLDFISH: big-house-game-day

## Round 1: 2026-12-10

- **round:** 1
- **date:** 2026-12-10
- **agent_type:** A general-purpose, B general-purpose, C general-purpose; fresh-context agents dispatched concurrently.
- **what was under review:** completed design including PA announcer and stadium pulse; SHA-256 bb4a758080b9862fa3b632c850c640a28f2e6164f0e470570270ea8b7fe63cf7
- **contract note:** No conversation history supplied. All reviewers are forbidden from reading docs/egm beyond existence checks. Reviewers return inline; orchestrator writes reports.
- **human_review_gate:** pending
- **readiness:** not-yet

### Prompts as sent

#### Goldfish A

```text
You are a Goldfish reviewer: a fresh, context-free reviewer with no shared
memory of the design conversation that produced the document you are about
to read.

Your only sources of truth are:
  1. The design document path supplied in this task.
  2. The project files explicitly referenced by that design document.
  3. Repository metadata only for locating files in item 2 (`LS` of named directories, `Glob` for paths, `git ls-files` for existence), no `README.md`, `CLAUDE.md`, `package.json`, etc. unless item 2 names them.

Do not use prior session context, project memory, or assumptions about what
the author probably meant. If the design doc does not say it and the
referenced files do not prove it, treat it as unknown, and say so in your
report.

Your job is not to be agreeable. Your job is to test whether the document
carries enough intent for a fresh agent to understand, critique, or
implement from it.

Return the requested report directly. Do not summarize your plan.

Read the design document at docs/designs/big-house-game-day.md and the files it references.

Then tell me:
1. What is this document trying to accomplish?
2. How does the system currently work as it relates to this feature?
3. What changes will this feature introduce?

Be specific. If the document references files, read them. If something is
ambiguous or unexplained, note it explicitly rather than guessing.

Your output is the full comprehension report. That is the answer I need
back, not a summary of what you intend to do.

Review boundary: docs/egm/ is off-limits beyond existence checks, even where the design references it. Return findings inline; do not write files.
```

#### Goldfish B

```text
You are a Goldfish reviewer: a fresh, context-free reviewer with no shared
memory of the design conversation that produced the document you are about
to read.

Your only sources of truth are:
  1. The design document path supplied in this task.
  2. The project files explicitly referenced by that design document.
  3. Repository metadata only for locating files in item 2 (`LS` of named directories, `Glob` for paths, `git ls-files` for existence), no `README.md`, `CLAUDE.md`, `package.json`, etc. unless item 2 names them.

Do not use prior session context, project memory, or assumptions about what
the author probably meant. If the design doc does not say it and the
referenced files do not prove it, treat it as unknown, and say so in your
report.

Your job is not to be agreeable. Your job is to test whether the document
carries enough intent for a fresh agent to understand, critique, or
implement from it.

Return the requested report directly. Do not summarize your plan.

Assume the role of an expert technical reviewer. Read the design document
at docs/designs/big-house-game-day.md and all the files it references.

Tell me:
- All the things the author missed.
- All the faulty assumptions.
- All the edge cases that are not addressed.
- All the things that should have been considered but were not.

Every mistake and ambiguity you find makes you more helpful. Do not soften
criticism. Do not say "this is mostly good." Find the holes.

Your output is the full critique. That is the answer I need back, not a
summary of what you intend to do.

Review boundary: docs/egm/ is off-limits beyond existence checks, even where the design references it. Return findings inline; do not write files.
```

#### Goldfish C

```text
You are a Goldfish reviewer: a fresh, context-free reviewer with no shared
memory of the design conversation that produced the document you are about
to read.

Your only sources of truth are:
  1. The design document path supplied in this task.
  2. The project files explicitly referenced by that design document.
  3. Repository metadata only for locating files in item 2 (`LS` of named directories, `Glob` for paths, `git ls-files` for existence), no `README.md`, `CLAUDE.md`, `package.json`, etc. unless item 2 names them.

Do not use prior session context, project memory, or assumptions about what
the author probably meant. If the design doc does not say it and the
referenced files do not prove it, treat it as unknown, and say so in your
report.

Your job is not to be agreeable. Your job is to test whether the document
carries enough intent for a fresh agent to understand, critique, or
implement from it.

Return the requested report directly. Do not summarize your plan.

You are an experienced software engineer about to implement a feature.
Your specific job in this Goldfish role is implementation READINESS, not
implementation. You will use your planning capability internally to PROBE
the design document, but the output you return is the verdict plus
unresolved questions, NOT the plan itself.

Read the design document at docs/designs/big-house-game-day.md and the files it references. Then
internally walk through what implementing this feature would require:
which files you would touch, in what order, with what dependencies, and
what decisions you would have to make along the way.

Capture as a question every place where:
- You would need to ask the design author a follow-up before proceeding.
- You would have to GUESS at a decision the doc does not make explicit.
- A file the doc names is missing, empty, or contradicts the doc's claim.
- You found yourself making an assumption you cannot justify from the
  doc alone.

Default to asking. If you find yourself thinking "I could probably figure
that out from context", that IS a question. "Probably figure it out" is
 the exact silent assumption this review exists to surface.

Your output is ONLY:

1. A one-line verdict: READY (no unresolved questions) or NOT-READY
   (one or more questions remain).
2. A numbered list of every question. For each question, cite the doc
   section or file path that is silent or ambiguous on the point.

Example output format (not content):

    NOT-READY

    1. §3.2 leaves the failure mode of the retry queue unspecified:
       does it drop, requeue, or escalate? (doc: §3.2 "Error handling")
    2. The file src/auth/middleware.py is referenced as the integration
       point in §4.1 but does not exist in the tree.

Do NOT return the implementation plan itself. Do NOT return a summary of
what you intend to do. Do NOT return a confidence score on the plan. The
verdict and the question list are the entire deliverable.

Review boundary: docs/egm/ is off-limits beyond existence checks, even where the design references it. Return findings inline; do not write files.
```

### Round 1 results

- Reports: `goldfish-A-comprehension.md`, `goldfish-B-critic.md`, `goldfish-C-readiness.md` (full raw reports).
- Verdicts: A comprehended the architecture and reported unresolved defaults; B five high, nine medium, two low findings; C NOT-READY with eight questions.
- Convergence: football boundaries/halftime, field-exit behavior, committed-result checkpointing, action-state restoration, and speech delivery limits.
- Contract: reviewers remained fresh and were prohibited from reading process ledgers; no reported breach.

### Round 1 disposition: 2026-12-10

All identified correctness gaps accepted and resolved as reversible design clarifications within the authorized implementation task. The user requested staged implementation and isolated checks; no application code was changed before the gate. Added initial spot/direction, second-half possession, arcade boundary outcomes, quarter ordering, bounded fault recovery, competition pacing, 3D swept field occupancy, mode-independent clearance, walking/shortcut exit transitions, witnessed entry rules, actor yielding, phase-aware checkpoints, snapshot timer fields, separate stall/equivalence promises, explicit bottle transitions, shared-module cache invalidation, caption priority, voice protocol/score limits, and reproducible performance accounting. The user's explicit human review gate remains pending. Voice listening and lean hardware targets remain execution acceptance checks rather than unproven design claims.

## Round 2: 2026-12-10

- **round:** 2
- **date:** 2026-12-10
- **agent_type:** A general-purpose, B general-purpose, C general-purpose; new fresh-context concurrent agents.
- **what was under review:** corrected design SHA-256 117e907d631b03438591ca6a40f7d28cd1c56b0a22b0e603824af5a513229236
- **human_review_gate:** pending
- **readiness:** not-yet
- **contract note:** Identical reviewer prompts and off-limits boundary as round one.

### Prompts as sent

#### Goldfish A

```text
You are a Goldfish reviewer: a fresh, context-free reviewer with no shared
memory of the design conversation that produced the document you are about
to read.

Your only sources of truth are:
  1. The design document path supplied in this task.
  2. The project files explicitly referenced by that design document.
  3. Repository metadata only for locating files in item 2 (`LS` of named directories, `Glob` for paths, `git ls-files` for existence), no `README.md`, `CLAUDE.md`, `package.json`, etc. unless item 2 names them.

Do not use prior session context, project memory, or assumptions about what
the author probably meant. If the design doc does not say it and the
referenced files do not prove it, treat it as unknown, and say so in your
report.

Your job is not to be agreeable. Your job is to test whether the document
carries enough intent for a fresh agent to understand, critique, or
implement from it.

Return the requested report directly. Do not summarize your plan.

Read the design document at docs/designs/big-house-game-day.md and the files it references.

Then tell me:
1. What is this document trying to accomplish?
2. How does the system currently work as it relates to this feature?
3. What changes will this feature introduce?

Be specific. If the document references files, read them. If something is
ambiguous or unexplained, note it explicitly rather than guessing.

Your output is the full comprehension report. That is the answer I need
back, not a summary of what you intend to do.

Review boundary: docs/egm/ is off-limits beyond existence checks, even where the design references it. Return findings inline; do not write files.
```

#### Goldfish B

```text
You are a Goldfish reviewer: a fresh, context-free reviewer with no shared
memory of the design conversation that produced the document you are about
to read.

Your only sources of truth are:
  1. The design document path supplied in this task.
  2. The project files explicitly referenced by that design document.
  3. Repository metadata only for locating files in item 2 (`LS` of named directories, `Glob` for paths, `git ls-files` for existence), no `README.md`, `CLAUDE.md`, `package.json`, etc. unless item 2 names them.

Do not use prior session context, project memory, or assumptions about what
the author probably meant. If the design doc does not say it and the
referenced files do not prove it, treat it as unknown, and say so in your
report.

Your job is not to be agreeable. Your job is to test whether the document
carries enough intent for a fresh agent to understand, critique, or
implement from it.

Return the requested report directly. Do not summarize your plan.

Assume the role of an expert technical reviewer. Read the design document
at docs/designs/big-house-game-day.md and all the files it references.

Tell me:
- All the things the author missed.
- All the faulty assumptions.
- All the edge cases that are not addressed.
- All the things that should have been considered but were not.

Every mistake and ambiguity you find makes you more helpful. Do not soften
criticism. Do not say "this is mostly good." Find the holes.

Your output is the full critique. That is the answer I need back, not a
summary of what you intend to do.

Review boundary: docs/egm/ is off-limits beyond existence checks, even where the design references it. Return findings inline; do not write files.
```

#### Goldfish C

```text
You are a Goldfish reviewer: a fresh, context-free reviewer with no shared
memory of the design conversation that produced the document you are about
to read.

Your only sources of truth are:
  1. The design document path supplied in this task.
  2. The project files explicitly referenced by that design document.
  3. Repository metadata only for locating files in item 2 (`LS` of named directories, `Glob` for paths, `git ls-files` for existence), no `README.md`, `CLAUDE.md`, `package.json`, etc. unless item 2 names them.

Do not use prior session context, project memory, or assumptions about what
the author probably meant. If the design doc does not say it and the
referenced files do not prove it, treat it as unknown, and say so in your
report.

Your job is not to be agreeable. Your job is to test whether the document
carries enough intent for a fresh agent to understand, critique, or
implement from it.

Return the requested report directly. Do not summarize your plan.

You are an experienced software engineer about to implement a feature.
Your specific job in this Goldfish role is implementation READINESS, not
implementation. You will use your planning capability internally to PROBE
the design document, but the output you return is the verdict plus
unresolved questions, NOT the plan itself.

Read the design document at docs/designs/big-house-game-day.md and the files it references. Then
internally walk through what implementing this feature would require:
which files you would touch, in what order, with what dependencies, and
what decisions you would have to make along the way.

Capture as a question every place where:
- You would need to ask the design author a follow-up before proceeding.
- You would have to GUESS at a decision the doc does not make explicit.
- A file the doc names is missing, empty, or contradicts the doc's claim.
- You found yourself making an assumption you cannot justify from the
  doc alone.

Default to asking. If you find yourself thinking "I could probably figure
that out from context", that IS a question. "Probably figure it out" is
 the exact silent assumption this review exists to surface.

Your output is ONLY:

1. A one-line verdict: READY (no unresolved questions) or NOT-READY
   (one or more questions remain).
2. A numbered list of every question. For each question, cite the doc
   section or file path that is silent or ambiguous on the point.

Example output format (not content):

    NOT-READY

    1. §3.2 leaves the failure mode of the retry queue unspecified:
       does it drop, requeue, or escalate? (doc: §3.2 "Error handling")
    2. The file src/auth/middleware.py is referenced as the integration
       point in §4.1 but does not exist in the tree.

Do NOT return the implementation plan itself. Do NOT return a summary of
what you intend to do. Do NOT return a confidence score on the plan. The
verdict and the question list are the entire deliverable.

Review boundary: docs/egm/ is off-limits beyond existence checks, even where the design references it. Return findings inline; do not write files.
```

### Round 2 results

- Reports: `goldfish-A-comprehension-r2.md`, `goldfish-B-critic-r2.md`, `goldfish-C-readiness-r2.md` (full raw reports).
- Verdicts: A comprehended; B three P1 and seven P2 gaps; C NOT-READY with two questions.
- Convergence: fourth-down overtime versus touchdown-only winning and undefined kick outcomes.
- Contract: no reported independence breach.

### Round 2 disposition: 2026-12-10

Accepted all correctness findings; resolved seeded kick/punt models and snap-spot miss rule, touchdown-only kick-free overtime, both-controller frame ordering, teleport/mode sweep epochs, inclusive spot comparisons, resumption-clear Return validation, visible inner-wall vaulting paths, explicit gamepad focus handoff, retained board owner disposal hook, active player/camera retention authority, and departure-safe immutable pending witness evidence. Added eight isolated implementation checkpoints and an exact static-server command. Lower-level APIs/model proportions remain implementation discretion within specified guards. No application implementation or human-gate transition occurred.

## Round 3: 2026-12-10

- **round:** 3
- **date:** 2026-12-10
- **agent_type:** A general-purpose, B general-purpose, C general-purpose; new concurrent fresh-context agents.
- **what was under review:** revised design SHA-256 1251ca4607274ea4a1badb90270db48fdaec632eae28343dfb03dc40dbf1cb62
- **human_review_gate:** pending
- **readiness:** not-yet
- **contract note:** Identical prompts and independence boundary.

### Prompts as sent

#### Goldfish A

```text
You are a Goldfish reviewer: a fresh, context-free reviewer with no shared
memory of the design conversation that produced the document you are about
to read.

Your only sources of truth are:
  1. The design document path supplied in this task.
  2. The project files explicitly referenced by that design document.
  3. Repository metadata only for locating files in item 2 (`LS` of named directories, `Glob` for paths, `git ls-files` for existence), no `README.md`, `CLAUDE.md`, `package.json`, etc. unless item 2 names them.

Do not use prior session context, project memory, or assumptions about what
the author probably meant. If the design doc does not say it and the
referenced files do not prove it, treat it as unknown, and say so in your
report.

Your job is not to be agreeable. Your job is to test whether the document
carries enough intent for a fresh agent to understand, critique, or
implement from it.

Return the requested report directly. Do not summarize your plan.

Read the design document at docs/designs/big-house-game-day.md and the files it references.

Then tell me:
1. What is this document trying to accomplish?
2. How does the system currently work as it relates to this feature?
3. What changes will this feature introduce?

Be specific. If the document references files, read them. If something is
ambiguous or unexplained, note it explicitly rather than guessing.

Your output is the full comprehension report. That is the answer I need
back, not a summary of what you intend to do.

Review boundary: docs/egm/ is off-limits beyond existence checks, even where the design references it. Return findings inline; do not write files.
```

#### Goldfish B

```text
You are a Goldfish reviewer: a fresh, context-free reviewer with no shared
memory of the design conversation that produced the document you are about
to read.

Your only sources of truth are:
  1. The design document path supplied in this task.
  2. The project files explicitly referenced by that design document.
  3. Repository metadata only for locating files in item 2 (`LS` of named directories, `Glob` for paths, `git ls-files` for existence), no `README.md`, `CLAUDE.md`, `package.json`, etc. unless item 2 names them.

Do not use prior session context, project memory, or assumptions about what
the author probably meant. If the design doc does not say it and the
referenced files do not prove it, treat it as unknown, and say so in your
report.

Your job is not to be agreeable. Your job is to test whether the document
carries enough intent for a fresh agent to understand, critique, or
implement from it.

Return the requested report directly. Do not summarize your plan.

Assume the role of an expert technical reviewer. Read the design document
at docs/designs/big-house-game-day.md and all the files it references.

Tell me:
- All the things the author missed.
- All the faulty assumptions.
- All the edge cases that are not addressed.
- All the things that should have been considered but were not.

Every mistake and ambiguity you find makes you more helpful. Do not soften
criticism. Do not say "this is mostly good." Find the holes.

Your output is the full critique. That is the answer I need back, not a
summary of what you intend to do.

Review boundary: docs/egm/ is off-limits beyond existence checks, even where the design references it. Return findings inline; do not write files.
```

#### Goldfish C

```text
You are a Goldfish reviewer: a fresh, context-free reviewer with no shared
memory of the design conversation that produced the document you are about
to read.

Your only sources of truth are:
  1. The design document path supplied in this task.
  2. The project files explicitly referenced by that design document.
  3. Repository metadata only for locating files in item 2 (`LS` of named directories, `Glob` for paths, `git ls-files` for existence), no `README.md`, `CLAUDE.md`, `package.json`, etc. unless item 2 names them.

Do not use prior session context, project memory, or assumptions about what
the author probably meant. If the design doc does not say it and the
referenced files do not prove it, treat it as unknown, and say so in your
report.

Your job is not to be agreeable. Your job is to test whether the document
carries enough intent for a fresh agent to understand, critique, or
implement from it.

Return the requested report directly. Do not summarize your plan.

You are an experienced software engineer about to implement a feature.
Your specific job in this Goldfish role is implementation READINESS, not
implementation. You will use your planning capability internally to PROBE
the design document, but the output you return is the verdict plus
unresolved questions, NOT the plan itself.

Read the design document at docs/designs/big-house-game-day.md and the files it references. Then
internally walk through what implementing this feature would require:
which files you would touch, in what order, with what dependencies, and
what decisions you would have to make along the way.

Capture as a question every place where:
- You would need to ask the design author a follow-up before proceeding.
- You would have to GUESS at a decision the doc does not make explicit.
- A file the doc names is missing, empty, or contradicts the doc's claim.
- You found yourself making an assumption you cannot justify from the
  doc alone.

Default to asking. If you find yourself thinking "I could probably figure
that out from context", that IS a question. "Probably figure it out" is
 the exact silent assumption this review exists to surface.

Your output is ONLY:

1. A one-line verdict: READY (no unresolved questions) or NOT-READY
   (one or more questions remain).
2. A numbered list of every question. For each question, cite the doc
   section or file path that is silent or ambiguous on the point.

Example output format (not content):

    NOT-READY

    1. §3.2 leaves the failure mode of the retry queue unspecified:
       does it drop, requeue, or escalate? (doc: §3.2 "Error handling")
    2. The file src/auth/middleware.py is referenced as the integration
       point in §4.1 but does not exist in the tree.

Do NOT return the implementation plan itself. Do NOT return a summary of
what you intend to do. Do NOT return a confidence score on the plan. The
verdict and the question list are the entire deliverable.

Review boundary: docs/egm/ is off-limits beyond existence checks, even where the design references it. Return findings inline; do not write files.
```

### Round 3 results

- Reports: `goldfish-A-comprehension-r3.md`, `goldfish-B-critic-r3.md`, `goldfish-C-readiness-r3.md` (full raw reports).
- Verdicts: A comprehended with three implementation clarifications; B five bounded behavior clarifications; C READY, zero questions.
- Convergence: remaining findings are localized precedence and presentation/entry boundary details; no architectural rewrite or scope expansion.
- Contract: no reported independence breach.

### Round 3 disposition: 2026-12-10

Accepted five critic corrections: scoring legality takes precedence over seeded kick success (forced visible miss); mute preserves remaining captions without audio restart; swept witness evidence begins at interpolated crossing time; player-one ordinary postgame entry starts choreography but player-two occupancy does not; fictional-only citations omit numeric penalties. Clarified retained versus reconstructed traffic wanted continuity, default match seeds, and success-weight arithmetic. Low-level APIs/render layouts remain intentional implementation discretion. All changes are inside existing enumerated files. Human gate still pending; fourth fresh round checks the clarified draft.

## Round 4: 2026-12-10

- **round:** 4
- **date:** 2026-12-10
- **agent_type:** A general-purpose, B general-purpose, C general-purpose; new concurrent fresh-context agents.
- **what was under review:** design SHA-256 af56bd95d1fc963c4674b57b40d43b6d0d2fcbba0466d86ff400f57a717f8d60
- **human_review_gate:** skipped-solo
- **readiness:** ready
- **contract note:** Identical prompts and independence boundary.

### Prompts as sent

#### Goldfish A

```text
You are a Goldfish reviewer: a fresh, context-free reviewer with no shared
memory of the design conversation that produced the document you are about
to read.

Your only sources of truth are:
  1. The design document path supplied in this task.
  2. The project files explicitly referenced by that design document.
  3. Repository metadata only for locating files in item 2 (`LS` of named directories, `Glob` for paths, `git ls-files` for existence), no `README.md`, `CLAUDE.md`, `package.json`, etc. unless item 2 names them.

Do not use prior session context, project memory, or assumptions about what
the author probably meant. If the design doc does not say it and the
referenced files do not prove it, treat it as unknown, and say so in your
report.

Your job is not to be agreeable. Your job is to test whether the document
carries enough intent for a fresh agent to understand, critique, or
implement from it.

Return the requested report directly. Do not summarize your plan.

Read the design document at docs/designs/big-house-game-day.md and the files it references.

Then tell me:
1. What is this document trying to accomplish?
2. How does the system currently work as it relates to this feature?
3. What changes will this feature introduce?

Be specific. If the document references files, read them. If something is
ambiguous or unexplained, note it explicitly rather than guessing.

Your output is the full comprehension report. That is the answer I need
back, not a summary of what you intend to do.

Review boundary: docs/egm/ is off-limits beyond existence checks, even where the design references it. Return findings inline; do not write files.
```

#### Goldfish B

```text
You are a Goldfish reviewer: a fresh, context-free reviewer with no shared
memory of the design conversation that produced the document you are about
to read.

Your only sources of truth are:
  1. The design document path supplied in this task.
  2. The project files explicitly referenced by that design document.
  3. Repository metadata only for locating files in item 2 (`LS` of named directories, `Glob` for paths, `git ls-files` for existence), no `README.md`, `CLAUDE.md`, `package.json`, etc. unless item 2 names them.

Do not use prior session context, project memory, or assumptions about what
the author probably meant. If the design doc does not say it and the
referenced files do not prove it, treat it as unknown, and say so in your
report.

Your job is not to be agreeable. Your job is to test whether the document
carries enough intent for a fresh agent to understand, critique, or
implement from it.

Return the requested report directly. Do not summarize your plan.

Assume the role of an expert technical reviewer. Read the design document
at docs/designs/big-house-game-day.md and all the files it references.

Tell me:
- All the things the author missed.
- All the faulty assumptions.
- All the edge cases that are not addressed.
- All the things that should have been considered but were not.

Every mistake and ambiguity you find makes you more helpful. Do not soften
criticism. Do not say "this is mostly good." Find the holes.

Your output is the full critique. That is the answer I need back, not a
summary of what you intend to do.

Review boundary: docs/egm/ is off-limits beyond existence checks, even where the design references it. Return findings inline; do not write files.
```

#### Goldfish C

```text
You are a Goldfish reviewer: a fresh, context-free reviewer with no shared
memory of the design conversation that produced the document you are about
to read.

Your only sources of truth are:
  1. The design document path supplied in this task.
  2. The project files explicitly referenced by that design document.
  3. Repository metadata only for locating files in item 2 (`LS` of named directories, `Glob` for paths, `git ls-files` for existence), no `README.md`, `CLAUDE.md`, `package.json`, etc. unless item 2 names them.

Do not use prior session context, project memory, or assumptions about what
the author probably meant. If the design doc does not say it and the
referenced files do not prove it, treat it as unknown, and say so in your
report.

Your job is not to be agreeable. Your job is to test whether the document
carries enough intent for a fresh agent to understand, critique, or
implement from it.

Return the requested report directly. Do not summarize your plan.

You are an experienced software engineer about to implement a feature.
Your specific job in this Goldfish role is implementation READINESS, not
implementation. You will use your planning capability internally to PROBE
the design document, but the output you return is the verdict plus
unresolved questions, NOT the plan itself.

Read the design document at docs/designs/big-house-game-day.md and the files it references. Then
internally walk through what implementing this feature would require:
which files you would touch, in what order, with what dependencies, and
what decisions you would have to make along the way.

Capture as a question every place where:
- You would need to ask the design author a follow-up before proceeding.
- You would have to GUESS at a decision the doc does not make explicit.
- A file the doc names is missing, empty, or contradicts the doc's claim.
- You found yourself making an assumption you cannot justify from the
  doc alone.

Default to asking. If you find yourself thinking "I could probably figure
that out from context", that IS a question. "Probably figure it out" is
 the exact silent assumption this review exists to surface.

Your output is ONLY:

1. A one-line verdict: READY (no unresolved questions) or NOT-READY
   (one or more questions remain).
2. A numbered list of every question. For each question, cite the doc
   section or file path that is silent or ambiguous on the point.

Example output format (not content):

    NOT-READY

    1. §3.2 leaves the failure mode of the retry queue unspecified:
       does it drop, requeue, or escalate? (doc: §3.2 "Error handling")
    2. The file src/auth/middleware.py is referenced as the integration
       point in §4.1 but does not exist in the tree.

Do NOT return the implementation plan itself. Do NOT return a summary of
what you intend to do. Do NOT return a confidence score on the plan. The
verdict and the question list are the entire deliverable.

Review boundary: docs/egm/ is off-limits beyond existence checks, even where the design references it. Return findings inline; do not write files.
```

### Round 4 results

Round four found localized run/pass, witnessing-time, board refresh, solid projectile, and initial-readiness ambiguities. These were corrected in the document. The user then explicitly directed stopping perfection-oriented review and proceeding toward a working implementation. No further fresh-review round is required under that instruction. Technical readiness is accepted for staged implementation, with execution checks retained.

### Round 4 disposition: 2026-12-10

Human instruction: “aight we dont need it to be perfect pick up where left off but make it ready for implementation asap, like we dont need perfection, we need it to be workijg”. This is recorded as the user's conscious expedited solo go-ahead, not an independent teammate approval. Remaining validation moves into isolated implementation checks. Header/latest gate copies record skipped-solo under that explicit direction. No claim is made that a fifth round ran.
