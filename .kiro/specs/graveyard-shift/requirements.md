# Requirements — Graveyard Shift

## Introduction
Graveyard Shift is a single-page, dependency-free web app that turns a focus
timer into a haunted manor ritual. Unfinished tasks are "restless souls".
Completing focus sessions ("séances") lays souls to rest and lights up the
manor room by room. Letting tasks rot raises their "haunting level", which
visibly degrades the manor (fog, colour, ghost behaviour) until the user
focuses again. Built for Kiroween 2026, Costume Contest category: the spooky
interface is not decoration — every haunting element encodes real state.

## Glossary
- **Soul**: a task. Fields: id, title, estimatedSessions (1–8),
  completedSessions, createdAt, done.
- **Séance**: one focus session bound to the currently selected soul.
- **Manor**: the visual progress map with ROOM_COUNT = 6 rooms.
- **Haunting Level**: integer 0–3 derived from a soul's age and neglect.
- **Demo séance**: a 10-second session bound to a built-in demo soul that
  never writes to persisted user data.

## Requirements

### Requirement 1: Soul management
**User story:** As a user, I want to add, select, complete and delete tasks,
so that my work list lives inside the manor.
#### Acceptance criteria
1. WHEN the user submits a non-empty title THEN a soul is created with
   estimatedSessions clamped to 1–8 and completedSessions = 0.
2. WHEN the user clicks a soul THEN it becomes the selected soul and the
   timer binds to it.
3. WHEN completedSessions reaches estimatedSessions THEN the soul is marked
   done ("laid to rest") and can no longer be selected for a séance.
4. WHEN the user deletes a soul THEN it is removed from state and storage.

### Requirement 2: Focus timer
**User story:** As a user, I want a focus/break timer bound to my selected
soul, so that finished sessions count toward that task.
#### Acceptance criteria
1. The timer SHALL offer 25 min focus / 5 min break presets and a custom
   duration between 1 and 180 minutes.
2. WHEN a focus session completes THEN the selected soul gains exactly one
   completedSession, one manor room lights up, and a log entry is appended.
3. WHEN a break session completes THEN no soul progress is recorded.
4. Pause and reset SHALL never record progress.

### Requirement 3: Manor lighting
**User story:** As a user, I want to see the manor light up as I work, so
that progress is visible at a glance.
#### Acceptance criteria
1. Lit rooms = total completed focus sessions mod 6, except that a positive
   multiple of 6 shows all 6 lit and the "Manor Restored" celebration state.
2. The manor SHALL be drawn with inline SVG/CSS only — no image assets.

### Requirement 4: Haunting system
**User story:** As a user, I want neglected tasks to visibly haunt the
manor, so that procrastination has a felt cost.
#### Acceptance criteria
1. Haunting level is a pure function: level = number of 12-hour age blocks
   since the soul's last progress, clamped to 0–3; done souls are always 0.
2. Level ≥1 SHALL change the soul's ghost face and plea text; level ≥2 SHALL
   increase fog opacity; level 3 SHALL shift the accent colour to blood red.
3. WHEN a soul gains a completed session THEN its last-progress timestamp
   resets and its level recomputes (normally back to 0).

### Requirement 5: Demo mode
**User story:** As a judge, I want to see the full loop in seconds, so that
I can verify the app works without waiting 25 minutes.
#### Acceptance criteria
1. A "Run 10-second demo séance" button SHALL run a 10 s session against a
   built-in demo soul and demonstrate completion, room lighting and the log.
2. Demo mode SHALL NOT mutate persisted user souls or statistics.

### Requirement 6: Persistence and stats
**User story:** As a user, I want my souls and progress to survive reloads.
#### Acceptance criteria
1. Souls, log, total focus minutes and rested-soul count SHALL persist in
   localStorage under the key `graveyard-shift-v1`.
2. Corrupt or missing stored data SHALL fall back to a clean empty state.

### Requirement 7: Sound and motion safety
**User story:** As a user, I want optional sound and reduced motion support.
#### Acceptance criteria
1. The completion chime SHALL be generated with WebAudio (no audio files),
   be muted by default, and be toggleable.
2. WHEN `prefers-reduced-motion` is set THEN shake/flicker animations SHALL
   be disabled via media query.
