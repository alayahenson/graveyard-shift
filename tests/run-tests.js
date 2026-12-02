'use strict';
/* Graveyard Shift: logic tests. Node built-in assert only.
   Run: node tests/run-tests.js */
const assert = require('assert');
const L = require('../js/logic.js');

const H = 3600 * 1000;
let passed = 0;
function t(name, fn) { fn(); passed++; console.log('ok -', name); }

t('clampSessions clamps to 1..8, floors, and maps NaN to 1', () => {
  assert.strictEqual(L.clampSessions(0), 1);
  assert.strictEqual(L.clampSessions(-5), 1);
  assert.strictEqual(L.clampSessions(99), 8);
  assert.strictEqual(L.clampSessions(3), 3);
  assert.strictEqual(L.clampSessions('x'), 1);
  assert.strictEqual(L.clampSessions(undefined), 1);
  assert.strictEqual(L.clampSessions(2.9), 2);
  assert.strictEqual(L.clampSessions('5'), 5);
});

t('createSoul rejects blank titles and builds a fresh soul', () => {
  assert.strictEqual(L.createSoul('   ', 2, 1000), null);
  assert.strictEqual(L.createSoul(null, 2, 1000), null);
  const s = L.createSoul(' Write report ', 20, 1000);
  assert.strictEqual(s.title, 'Write report');
  assert.strictEqual(s.estimatedSessions, 8);
  assert.strictEqual(s.completedSessions, 0);
  assert.strictEqual(s.done, false);
  assert.strictEqual(s.createdAt, 1000);
  assert.strictEqual(s.lastProgressAt, 1000);
  assert.ok(/^soul-1000-\d{4}$/.test(s.id), 'id format: ' + s.id);
});

t('hauntingLevel: one level per 12h, capped at 3, done souls are 0', () => {
  const s = L.createSoul('x', 2, 0);
  assert.strictEqual(L.hauntingLevel(s, 0), 0);
  assert.strictEqual(L.hauntingLevel(s, 12 * H - 1), 0);
  assert.strictEqual(L.hauntingLevel(s, 12 * H), 1);
  assert.strictEqual(L.hauntingLevel(s, 24 * H), 2);
  assert.strictEqual(L.hauntingLevel(s, 36 * H), 3);
  assert.strictEqual(L.hauntingLevel(s, 999 * H), 3);
  assert.strictEqual(L.hauntingLevel(Object.assign({}, s, { done: true }), 999 * H), 0);
});

t('property 1: hauntingLevel in [0,3] and non-decreasing as now grows', () => {
  for (let start = 0; start < 50; start++) {
    const s = L.createSoul('p', 3, start * H + start * 977);
    let prev = 0;
    for (let step = 0; step < 100; step++) {
      const lv = L.hauntingLevel(s, s.lastProgressAt + step * 1.3 * H);
      assert.ok(lv >= 0 && lv <= 3, 'level in [0,3]');
      assert.ok(lv >= prev, 'level non-decreasing');
      prev = lv;
    }
  }
});

t('recordSession updates soul, totals, log; rests the soul', () => {
  let st = L.emptyState();
  const s = L.createSoul('Essay', 2, 0);
  st.souls.push(s); st.selectedSoulId = s.id;
  st = L.recordSession(st, s.id, 25, 1000);
  assert.strictEqual(st.souls[0].completedSessions, 1);
  assert.strictEqual(st.souls[0].lastProgressAt, 1000);
  assert.strictEqual(st.souls[0].done, false);
  assert.strictEqual(st.totalSessions, 1);
  assert.strictEqual(st.totalFocusMinutes, 25);
  assert.strictEqual(st.restedCount, 0);
  assert.strictEqual(st.log.length, 1);
  st = L.recordSession(st, s.id, 25, 2000);
  assert.strictEqual(st.souls[0].done, true);
  assert.strictEqual(st.restedCount, 1);
  assert.strictEqual(st.totalFocusMinutes, 50);
  assert.strictEqual(st.log.length, 2);
  assert.ok(st.log[0].text.includes('laid to rest'));
});

t('recordSession does not mutate its input', () => {
  const st = L.emptyState();
  const s = L.createSoul('Keep', 3, 0);
  st.souls.push(s);
  const before = JSON.stringify(st);
  const out = L.recordSession(st, s.id, 25, 5000);
  assert.strictEqual(JSON.stringify(st), before);
  assert.notStrictEqual(out, st);
  assert.notStrictEqual(out.souls[0], st.souls[0]);
});

t('recordSession with unknown/null soul counts an unbound séance only', () => {
  for (const id of ['nope', null]) {
    const st = L.recordSession(L.emptyState(), id, 25, 0);
    assert.strictEqual(st.totalSessions, 1);
    assert.strictEqual(st.totalFocusMinutes, 25);
    assert.strictEqual(st.souls.length, 0);
    assert.ok(st.log[0].text.includes('unbound'));
  }
});

t('recordSession caps the log at 30, newest first', () => {
  let st = L.emptyState();
  for (let i = 0; i < 40; i++) st = L.recordSession(st, null, 1, i);
  assert.strictEqual(st.log.length, 30);
  assert.strictEqual(st.log[0].at, 39);
});

t('property 2: k calls add exactly 1 each; done flips once at e; rested at most once', () => {
  for (let e = 1; e <= 8; e++) {
    let st = L.emptyState();
    const s = L.createSoul('p', e, 0);
    st.souls.push(s);
    for (let k = 1; k <= e + 3; k++) {
      const prev = st;
      st = L.recordSession(st, s.id, 25, k * 10);
      const soul = st.souls[0];
      if (k <= e) {
        assert.strictEqual(soul.completedSessions, k);
        assert.strictEqual(soul.done, k === e);
        assert.strictEqual(st.restedCount - prev.restedCount, k === e ? 1 : 0);
      } else {
        // soul already at rest: further sessions are unbound
        assert.strictEqual(soul.completedSessions, e);
        assert.strictEqual(st.restedCount, 1);
      }
    }
    assert.strictEqual(st.restedCount, 1);
  }
});

t('property 3: litRooms periodic with period 6; litRooms(6k) = 6', () => {
  assert.strictEqual(L.litRooms(0), 0);
  assert.strictEqual(L.litRooms(1), 1);
  assert.strictEqual(L.litRooms(5), 5);
  assert.strictEqual(L.litRooms(7), 1);
  for (let n = 1; n < 200; n++) {
    assert.strictEqual(L.litRooms(n), L.litRooms(n + 6));
    assert.ok(L.litRooms(n) >= 1 && L.litRooms(n) <= 6);
  }
  for (let k = 1; k < 50; k++) assert.strictEqual(L.litRooms(6 * k), 6);
});

t('isManorRestored only for positive multiples of 6', () => {
  assert.strictEqual(L.isManorRestored(0), false);
  assert.strictEqual(L.isManorRestored(5), false);
  assert.strictEqual(L.isManorRestored(6), true);
  assert.strictEqual(L.isManorRestored(7), false);
  assert.strictEqual(L.isManorRestored(12), true);
});

t('formatClock renders MM:SS using total minutes', () => {
  assert.strictEqual(L.formatClock(0), '00:00');
  assert.strictEqual(L.formatClock(5), '00:05');
  assert.strictEqual(L.formatClock(65), '01:05');
  assert.strictEqual(L.formatClock(1500), '25:00');
  assert.strictEqual(L.formatClock(5400), '90:00');
  assert.strictEqual(L.formatClock(-3), '00:00');
});

t('property 4: formatClock round-trips for s >= 0', () => {
  for (let s = 0; s < 20000; s += 37) {
    const parts = L.formatClock(s).split(':');
    assert.strictEqual(Number(parts[0]) * 60 + Number(parts[1]), s);
  }
});

t('pleaForLevel returns a distinct non-empty line per level 0..3', () => {
  const lines = [0, 1, 2, 3].map(L.pleaForLevel);
  assert.ok(lines.every(function (l) { return typeof l === 'string' && l.length > 0; }));
  assert.strictEqual(new Set(lines).size, 4);
});

console.log('\nAll ' + passed + ' tests passed.');
