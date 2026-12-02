# Structure steering — Graveyard Shift

```
.
├── index.html            # single page, loads css/style.css, js/logic.js, js/app.js
├── css/
│   └── style.css         # all styling incl. manor, ghosts, fog, reduced motion
├── js/
│   ├── logic.js          # pure domain logic (UMD) — the test surface
│   └── app.js            # DOM wiring, timer loop, persistence, chime
├── tests/
│   └── run-tests.js      # Node assert tests for logic.js
├── .kiro/
│   ├── specs/graveyard-shift/{requirements,design,tasks}.md
│   ├── steering/{product,tech,structure}.md
│   └── hooks/verify-on-save.kiro.hook
├── LICENSE               # MIT — must stay detectable by GitHub
└── README.md             # run instructions + how Kiro was used
```

Rules:
- NEVER add `.kiro/` to `.gitignore` — Devpost rules make that a
  disqualification risk.
- No new top-level folders without updating this file.
- Assets: none. All visuals are inline SVG/CSS by design.
