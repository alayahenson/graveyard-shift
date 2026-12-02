# Tasks — Graveyard Shift

Implementation plan. Each task is sized to be one Kiro agent session.
Check off in order; do not start the UI polish (task 5) before the logic
tests pass (task 2).

- [ ] 1. Scaffold the repo
  - Create `index.html`, `css/style.css`, `js/logic.js`, `js/app.js`,
    `tests/run-tests.js`, `LICENSE` (MIT), `README.md`.
  - `.gitignore` must NOT exclude `.kiro/`.
  - _Requirements: all (structure)_

- [ ] 2. Implement `js/logic.js` and make tests pass
  - Implement clampSessions, createSoul, hauntingLevel, recordSession,
    litRooms, isManorRestored, formatClock, pleaForLevel exactly as
    specified in design.md.
  - Write tests for each function plus the four correctness properties.
  - Done when `node tests/run-tests.js` exits 0.
  - _Requirements: 1.1–1.4, 3.1, 4.1, 4.3_

- [ ] 3. Timer engine in `js/app.js`
  - Absolute-deadline countdown (endsAt), 250 ms tick, focus/break presets,
    custom minutes input (1–180), start/pause/reset.
  - On focus completion call recordSession and re-render; on break
    completion record nothing.
  - _Requirements: 2.1–2.4_

- [ ] 4. Souls UI + persistence
  - Add/select/complete/delete rendering; selected soul highlight; done
    souls shown as "resting" and unselectable.
  - localStorage load/save under `graveyard-shift-v1` with corrupt-data
    fallback; stats header (sessions, focus minutes, rested count).
  - _Requirements: 1.1–1.4, 6.1–6.2_

- [ ] 5. Manor, ghosts, fog (the costume)
  - Inline SVG manor with 6 rooms driven by litRooms(totalSessions);
    "Manor Restored" celebration banner when isManorRestored.
  - Per-soul CSS ghost with level modifier classes; fog opacity from max
    open-soul haunting level; level-3 red accent.
  - Reduced-motion media query disables flicker/float/shake.
  - _Requirements: 3.1–3.2, 4.2, 7.2_

- [ ] 6. Demo mode + chime
  - 10-second demo séance button: runs the loop against a demo soul,
    lights a room transiently, appends a `[demo]` log line, persists
    nothing.
  - WebAudio two-note chime on completion, muted by default, toggle in
    header.
  - _Requirements: 5.1–5.2, 7.1_

- [ ] 7. Final verification
  - `node tests/run-tests.js` green; open the page, run the manual smoke
    script from design.md; confirm reload persistence.
  - Confirm README run instructions work from a clean checkout.
  - _Requirements: all_
