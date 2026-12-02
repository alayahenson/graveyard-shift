'use strict';
/* Graveyard Shift — logic tests. Node built-in assert only.
   Run: node tests/run-tests.js */
const assert = require('assert');
const L = require('../js/logic.js');

const H = 3600 * 1000;
let passed = 0;
function t(name, fn) { fn(); passed++; console.log('ok -', name); }

t('clampSessions clamps to 1..8 and survives NaN', () => {
  assert.strictEqual(L.clampSessions(0), 1);
  assert.strictEqual(L.clampSessions(99), 8);
  assert.strictEqual(L.clampSessions(3), 3);
  assert.strictEqual(L.clampSessions('x'), 1);
  assert.strictEqual(L.clampSessions(2.9), 2);
});

t('createSoul rejects blank titles, builds a fresh soul otherwise', () => {
  assert.strictEqual(L.createSoul('   ', 2, 1000), null);
  const s = L.createSoul(' Write report ', 2, 1000);
  assert.strictEqual(s.title, 'Write report');
  assert.strictEqual(s.completedSessions, 0);
  assert.strictEqual(s.done, false);
  assert.strictEqual(s.lastProgressAt, 1000);
});

t('hauntingLevel rises one level per 12h, caps at 3, done souls stay 0', () => {
  const s = L.createSoul('x', 2, 0);
  assert.strictEqual(L.hauntingLevel(s, 0), 0);
  assert.strictEqual(L.hauntingLevel(s, 11 * H), 0);
  assert.strictEqual(L.hauntingLevel(s, 12 * H), 1);
  assert.strictEqual(L.hauntingLevel(s, 25 * H), 2);
  assert.strictEqual(L.hauntingLevel(s, 999 * H), 3);
  const d = Object.assign({}, s, { done: true });
  assert.strictEqual(L.hauntingLevel(d, 999 * H), 0);
});

t('hauntingLevel is non-decreasing over time (property, generated inputs)', () => {
  for (let start = 0; start < 50; start++) {
    const s = L.createSoul('p', 3, start * H);
    let prev = 0;
    for (let step = 0; step < 100; step += 7) {
      const lv = L.hauntingLevel(s, start * H + step * H);
      assert.ok(lv >= 0 && lv <= 3, 'level in [0,3]');
      assert.ok(lv >= prev, 'level non-decreasing');
      prev = lv;
    }
  }
});

t('recordSession counts progress, rests the soul exactly once, never mutates input', () => {
  let st = L.emptyState();
  const s = L.createSoul('Essay', 2, 0);
  st.souls.push(s); st.selectedSoulId = s.id;
  st = L.recordSession(st, s.id, 25, 1000);
  assert.strictEqual(st.souls[0].completedSessions, 1);
  assert.strictEqual(st.souls[0].done, false);
  assert.strictEqual(st.totalSessions, 1);
  assert.strictEqual(st.totalFocusMinutes, 25);
  st = L.recordSession(st, s.id, 25, 2000);
  assert.strictEqual(st.souls[0].done, true);
  assert.strictEqual(st.restedCount, 1);
  st = L.recordSession(st, s.id, 25, 3000); // done soul: unbound path
  assert.strictEqual(st.restedCount, 1, 'restedCount rises at most once per soul');
  assert.strictEqual(st.totalSessions, 3);
});

t('recordSession does not mutate the input state (property)', () => {
  const st = L.emptyState();
  const s = L.createSoul('Keep', 3, 0);
  st.souls.push(s);
  const before = JSON.stringify(st);
  L.recordSession(st, s.id, 25, 5000);
  assert.strictEqual(JSON.stringify(st), before);
});

t('recordSession with unknown soul counts an unbound séance only', () => {
  const st = L.recordSession(L.emptyState(), 'nope', 25, 0);
  assert.strictEqual(st.totalSessions, 1);
  assert.strictEqual(st.souls.length, 0);
  assert.ok(st.log[0].text.includes('unbound'));
});

t('litRooms is periodic with period 6; multiples of 6 show all lit', () => {
  assert.strictEqual(L.litRooms(0), 0);
  assert.strictEqual(L.litRooms(1), 1);
  assert.strictEqual(L.litRooms(5), 5);
  assert.strictEqual(L.litRooms(6), 6);
  assert.strictEqual(L.litRooms(7), 1);
  assert.strictEqual(L.litRooms(12), 6);
  assert.strictEqual(L.isManorRestored(6), true);
  assert.strictEqual(L.isManorRestored(7), false);
  assert.strictEqual(L.isManorRestored(0), false);
});

t('formatClock renders MM:SS and round-trips (property)', () => {
  assert.strictEqual(L.formatClock(0), '00:00');
  assert.strictEqual(L.formatClock(65), '01:05');
  assert.strictEqual(L.formatClock(1500), '25:00');
  assert.strictEqual(L.formatClock(5400), '90:00');
  for (let s = 0; s < 10000; s += 137) {
    const parts = L.formatClock(s).split(':');
    assert.strictEqual(Number(parts[0]) * 60 + Number(parts[1]), s);
  }
});

t('pleaForLevel returns a distinct line per level', () => {
  const lines = new Set([0, 1, 2, 3].map(L.pleaForLevel));
  assert.strictEqual(lines.size, 4);
});

console.log('\nAll ' + passed + ' tests passed.');
