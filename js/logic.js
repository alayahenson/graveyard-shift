'use strict';
/* Graveyard Shift: pure domain logic. No DOM, no timers, no storage.
   UMD: browser global `GraveyardLogic`, Node `module.exports`. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.GraveyardLogic = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  const ROOM_COUNT = 6;
  const HAUNT_BLOCK_MS = 12 * 3600 * 1000; // one haunting level per 12h of neglect
  const LOG_CAP = 30;

  function clampSessions(n) {
    const v = Math.floor(Number(n));
    if (Number.isNaN(v)) return 1;
    return Math.min(8, Math.max(1, v));
  }

  function createSoul(title, estimatedSessions, now) {
    const clean = String(title == null ? '' : title).trim();
    if (!clean) return null;
    const rand = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
    return {
      id: 'soul-' + now + '-' + rand,
      title: clean,
      estimatedSessions: clampSessions(estimatedSessions),
      completedSessions: 0,
      createdAt: now,
      lastProgressAt: now,
      done: false
    };
  }

  function hauntingLevel(soul, now) {
    if (!soul || soul.done) return 0;
    const blocks = Math.floor((now - soul.lastProgressAt) / HAUNT_BLOCK_MS);
    return Math.min(3, Math.max(0, blocks));
  }

  function pleaForLevel(level) {
    switch (level) {
      case 1: return 'stirs in its grave…';
      case 2: return 'rattles its chains. It has been waiting.';
      case 3: return 'HOWLS. This soul has been abandoned.';
      default: return 'sleeps peacefully… for now.';
    }
  }

  function prependLog(log, entry) {
    return [entry].concat(log).slice(0, LOG_CAP);
  }

  // Returns a NEW state; the input is never mutated.
  // A soul id that matches no open soul is an "unbound séance": the app calls
  // this with selectedSoulId = null (design.md, Error handling), so the session
  // still counts toward totals and the manor, but no soul changes.
  function recordSession(state, soulId, focusMinutes, now) {
    const idx = state.souls.findIndex(function (s) { return s.id === soulId; });
    const target = idx === -1 ? null : state.souls[idx];
    const base = Object.assign({}, state, {
      totalSessions: state.totalSessions + 1,
      totalFocusMinutes: state.totalFocusMinutes + focusMinutes
    });

    if (!target || target.done) {
      return Object.assign(base, {
        souls: state.souls.slice(),
        log: prependLog(state.log, { at: now, text: 'An unbound séance drifts through the manor.' })
      });
    }

    const completed = target.completedSessions + 1;
    const nowDone = completed >= target.estimatedSessions;
    const updated = Object.assign({}, target, {
      completedSessions: completed,
      lastProgressAt: now,
      done: nowDone
    });
    const souls = state.souls.slice();
    souls[idx] = updated;
    const text = nowDone
      ? 'Soul laid to rest: "' + target.title + '"'
      : 'Séance complete for "' + target.title + '" (' + completed + '/' + target.estimatedSessions + ')';
    return Object.assign(base, {
      souls: souls,
      restedCount: state.restedCount + (nowDone ? 1 : 0),
      log: prependLog(state.log, { at: now, text: text })
    });
  }

  function litRooms(totalSessions) {
    if (!(totalSessions > 0)) return 0;
    return totalSessions % ROOM_COUNT || ROOM_COUNT;
  }

  function isManorRestored(totalSessions) {
    return totalSessions > 0 && totalSessions % ROOM_COUNT === 0;
  }

  // Minutes are not wrapped into hours: 90 min -> "90:00".
  function formatClock(totalSeconds) {
    const t = Math.max(0, Math.floor(totalSeconds));
    const mm = String(Math.floor(t / 60)).padStart(2, '0');
    const ss = String(t % 60).padStart(2, '0');
    return mm + ':' + ss;
  }

  function emptyState() {
    return {
      souls: [],
      selectedSoulId: null,
      totalFocusMinutes: 0,
      restedCount: 0,
      totalSessions: 0,
      log: []
    };
  }

  return {
    ROOM_COUNT: ROOM_COUNT,
    HAUNT_BLOCK_MS: HAUNT_BLOCK_MS,
    clampSessions: clampSessions,
    createSoul: createSoul,
    hauntingLevel: hauntingLevel,
    pleaForLevel: pleaForLevel,
    recordSession: recordSession,
    litRooms: litRooms,
    isManorRestored: isManorRestored,
    formatClock: formatClock,
    emptyState: emptyState
  };
});
