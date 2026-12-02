# Design — Graveyard Shift

## Overview
Static single-page app, zero build, zero dependencies. Three layers:

- `js/logic.js` — pure domain logic, UMD module (browser global
  `GraveyardLogic` + Node `module.exports`). No DOM, no timers, no storage.
  This is the unit-test surface.
- `js/app.js` — DOM wiring: rendering, countdown loop, persistence,
  WebAudio chime. All state transitions go through logic.js functions.
- `index.html` + `css/style.css` — structure and the haunted visual system.

## Data model
```js
state = {
  souls: [ { id, title, estimatedSessions, completedSessions,
             createdAt, lastProgressAt, done } ],
  selectedSoulId: string|null,
  totalFocusMinutes: number,
  restedCount: number,        // souls laid to rest, all time
  totalSessions: number,      // completed focus sessions, all time
  log: [ { at, text } ]       // newest first, capped at 30
}
```

## Core functions (logic.js) — implement exactly these signatures
- `clampSessions(n)` → integer clamped to 1–8 (NaN → 1).
- `createSoul(title, estimatedSessions, now)` → soul object or null for
  blank titles. id = `soul-<now>-<random 4>`.
- `hauntingLevel(soul, now)` → 0–3. 0 if done. Otherwise
  `min(3, floor((now - lastProgressAt) / (12 * 3600 * 1000)))`.
- `recordSession(state, soulId, focusMinutes, now)` → NEW state (do not
  mutate input): +1 completedSessions for the soul, lastProgressAt = now,
  done flag if estimate reached, totalSessions +1,
  totalFocusMinutes += focusMinutes, restedCount +1 iff newly done,
  log entry prepended. Unknown soulId → return state unchanged.
- `litRooms(totalSessions)` → 0–6. `totalSessions % 6`, except positive
  multiples of 6 → 6. 0 sessions → 0.
- `isManorRestored(totalSessions)` → totalSessions > 0 && totalSessions % 6 === 0.
- `formatClock(totalSeconds)` → `MM:SS` (minutes may exceed 59 → `125:00`
  style is wrong; cap display by using total minutes, e.g. 90 min → `90:00`).
- `pleaForLevel(level)` → ghost plea string per level 0–3.

## Correctness properties (property-based testing candidates)
1. For any soul and any `now >= lastProgressAt`, hauntingLevel ∈ [0,3] and
   is non-decreasing as `now` grows (until done).
2. recordSession applied k times to a soul with estimate e: completedSessions
   = min(k, …) grows by exactly 1 per call and done flips exactly when
   completedSessions first equals e; restedCount increases at most once
   per soul.
3. litRooms is periodic with period 6 and litRooms(6k) = 6 for k ≥ 1.
4. formatClock(s) round-trips: parse(MM)*60 + parse(SS) === s for s ≥ 0.

## Timer (app.js)
- `setInterval` 250 ms tick; remaining time computed from an absolute
  `endsAt` timestamp (never decrement a counter — tab throttling must not
  drift the clock).
- Modes: `focus`, `break`, `demo` (10 s, demo flag routes completion to the
  demo path that renders effects but calls recordSession on a throwaway
  deep copy used only for the manor/log preview… simpler: demo completion
  lights one room in a transient overlay counter and appends a log line
  prefixed `[demo]`, persisted state untouched).

## Visual design (the "costume")
- Palette: near-black indigo `#0b0b14` background, bone `#e8e3d3` text,
  candle amber `#ffb347` for lit/progress, spectral teal `#57e6c9` for
  ghosts, blood red `#ff4d5e` reserved for haunting level 3.
- Manor: inline SVG row of 6 rooms (arched windows). Unlit = dark with a
  faint ghost silhouette; lit = amber window glow + CSS flicker animation.
- Fog: two absolutely-positioned radial-gradient layers, opacity driven by
  the maximum haunting level among open souls (0 → 0.08, 3 → 0.45).
- Ghost per soul: emoji-free — a CSS ghost (rounded body + wavy hem) whose
  eyes/mouth change per haunting level via modifier classes.
- Typography: system serif display stack for headings
  (`Georgia, 'Times New Roman', serif`) — no webfonts (offline-safe).
- Reduced motion: `@media (prefers-reduced-motion: reduce)` kills flicker,
  float and shake animations.

## Error handling
- localStorage parse failure → clean state + console.warn.
- Timer completion while no soul selected → count the session in
  totalSessions/totalFocusMinutes only, log "unbound séance".

## Testing strategy
- `tests/run-tests.js` (Node, built-in `assert` only) covers every logic
  function including the four correctness properties above on generated
  inputs (simple loop-based generators, no test framework).
- Manual smoke: open `index.html`, add a soul, run demo séance, verify room
  lights + log line, reload, verify persistence.
