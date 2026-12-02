'use strict';
/* Graveyard Shift — pure domain logic. No DOM, no timers, no storage.
   UMD: browser global `GraveyardLogic`, Node `module.exports`. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.GraveyardLogic = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  var ROOM_COUNT = 6;
  var HAUNT_BLOCK_MS = 12 * 3600 * 1000; // one haunting level per 12h of neglect

  function clampSessions(n) {
    n = Math.floor(Number(n));
    if (!isFinite(n) || isNaN(n)) return 1;
    if (n < 1) return 1;
    if (n > 8) return 8;
    return n;
  }

  function createSoul(title, estimatedSessions, now) {
    title = String(title == null ? '' : title).trim();
    if (!title) return null;
    var id = 'soul-' + now + '-' + Math.floor(Math.random() * 9000 + 1000);
    return {
      id: id,
      title: title,
      estimatedSessions: clampSessions(estimatedSessions),
      completedSessions: 0,
      createdAt: now,
      lastProgressAt: now,
      done: false
    };
  }

  function hauntingLevel(soul, now) {
    if (!soul || soul.done) return 0;
    var elapsed = now - soul.lastProgressAt;
    if (elapsed <= 0) return 0;
    var level = Math.floor(elapsed / HAUNT_BLOCK_MS);
    if (level > 3) level = 3;
    return level;
  }

  function pleaForLevel(level) {
    switch (level) {
      case 1: return 'stirs in its grave…';
      case 2: return ' rattles its chains. It has been waiting.';
      case 3: return 'HOWLS. This soul has been abandoned.';
      default: return 'sleeps peacefully… for now.';
    }
  }

  function recordSession(state, soulId, focusMinutes, now) {
    // Deep-enough copy: new state object, new souls array, new soul objects.
    var next = {
      souls: state.souls.map(function (s) {
        return Object.assign({}, s);
      }),
      selectedSoulId: state.selectedSoulId,
      totalFocusMinutes: state.totalFocusMinutes,
      restedCount: state.restedCount,
      totalSessions: state.totalSessions,
      log: state.log.slice()
    };
    var soul = null;
    for (var i = 0; i < next.souls.length; i++) {
      if (next.souls[i].id === soulId) { soul = next.souls[i]; break; }
    }
    next.totalSessions += 1;
    next.totalFocusMinutes += focusMinutes;
    if (!soul || soul.done) {
      next.log.unshift({ at: now, text: 'An unbound séance drifts through the manor.' });
    } else {
      soul.completedSessions += 1;
      soul.lastProgressAt = now;
      if (soul.completedSessions >= soul.estimatedSessions && !soul.done) {
        soul.done = true;
        next.restedCount += 1;
        next.log.unshift({ at: now, text: 'Soul laid to rest: "' + soul.title + '"' });
      } else {
        next.log.unshift({
          at: now,
          text: 'Séance complete for "' + soul.title + '" (' +
            soul.completedSessions + '/' + soul.estimatedSessions + ')'
        });
      }
    }
    if (next.log.length > 30) next.log.length = 30;
    return next;
  }

  function litRooms(totalSessions) {
    if (!totalSessions || totalSessions <= 0) return 0;
    var r = totalSessions % ROOM_COUNT;
    return r === 0 ? ROOM_COUNT : r;
  }

  function isManorRestored(totalSessions) {
    return totalSessions > 0 && totalSessions % ROOM_COUNT === 0;
  }

  function formatClock(totalSeconds) {
    totalSeconds = Math.max(0, Math.floor(totalSeconds));
    var m = Math.floor(totalSeconds / 60);
    var s = totalSeconds % 60;
    return (m < 10 ? '0' + m : '' + m) + ':' + (s < 10 ? '0' + s : '' + s);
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
