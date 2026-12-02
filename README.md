# Graveyard Shift 🪦

**A haunted-manor focus timer.** Your unfinished tasks are restless souls.
Run focus sessions ("séances") to lay them to rest and light up the manor,
room by room. Neglect a task and its haunting level rises — the ghost changes,
the fog thickens, and at level 3 the whole manor turns blood red.

Built for **Kiroween 2026 — Costume Contest**. The spooky interface is the
feature: every haunting element encodes real state (haunting = neglect,
lit rooms = completed sessions, fog = your most neglected open task).

## Run it

No build, no dependencies, no server, no account.

```bash
# option A: just open the file
open index.html            # macOS
xdg-open index.html        # Linux

# option B: local static server
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Try the full loop in 10 seconds

1. Click **⚡ Run 10-second demo séance** — watch a room light up and a
   `[demo]` line appear in the Séance Log. Demo mode never touches your
   real tasks or stats.
2. Summon a soul (task) with an estimated number of sessions.
3. Bind it, run a séance (25 min preset, or set custom minutes — try 1 min
   for a quick real test), and watch its progress and the manor change.
4. Reload the page: everything persists in `localStorage`.

## Tests

```bash
node tests/run-tests.js
```

Pure-logic tests (Node's built-in `assert`, no framework) cover the
haunting-level curve, session recording, manor lighting and clock
formatting, including property-style checks over generated inputs.

## How it was built with Kiro

This project was developed spec-first with Kiro:

- **Specs** — `.kiro/specs/graveyard-shift/` holds `requirements.md`
  (user stories + EARS-style acceptance criteria), `design.md`
  (architecture, exact function contracts, correctness properties) and
  `tasks.md` (the ordered implementation plan the build followed).
- **Steering** — `.kiro/steering/` holds `product.md` (theme must be
  functional, scope discipline), `tech.md` (zero-dependency rule,
  pure-logic separation, absolute-deadline timers) and `structure.md`
  (repo layout rules).
- **Hooks** — `.kiro/hooks/verify-on-save.kiro.hook` documents the
  save-time verification workflow: any change under `js/` triggers a run
  of the logic test suite before work continues.
- **Property-based thinking** — the four correctness properties in
  `design.md` (haunting monotonicity, rest-exactly-once, lighting
  periodicity, clock round-trip) are exercised by generated-input tests.

The domain logic (`js/logic.js`) is a single UMD module shared verbatim
between the browser app and the Node test suite, so what is tested is
exactly what ships.

## Layout

```
index.html · css/style.css · js/logic.js (pure logic) · js/app.js (DOM)
tests/run-tests.js · .kiro/ (specs, steering, hooks) · LICENSE (MIT)
```

## License

MIT — see `LICENSE`.
