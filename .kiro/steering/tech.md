# Tech steering — Graveyard Shift

- Vanilla HTML/CSS/JS only. No frameworks, no bundler, no npm packages,
  no webfonts, no external assets of any kind (the page must work offline
  from `file://`).
- Domain logic lives ONLY in `js/logic.js` as a UMD module: pure functions,
  no DOM, no Date.now() inside (time is always passed in as `now`), no
  mutation of inputs in recordSession. `js/app.js` is the only file allowed
  to touch DOM, timers, localStorage and WebAudio.
- Countdowns must be computed from an absolute end timestamp, never by
  decrementing a counter per tick.
- Persistence key: `graveyard-shift-v1`. Any stored-shape change must bump
  the key version and keep the corrupt-data fallback.
- Tests use Node's built-in `assert` only, run via
  `node tests/run-tests.js`, and must pass before any UI work is merged.
- Accessibility: real `<button>`s, visible focus outlines, and a
  `prefers-reduced-motion` block that disables flicker/float/shake.
- Code style: `'use strict'`, const/let (no var), small named functions,
  comments only where behaviour is surprising.
