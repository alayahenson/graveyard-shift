'use strict';
/* Graveyard Shift — DOM wiring. All domain rules live in js/logic.js. */
(function () {
  var L = window.GraveyardLogic;
  var KEY = 'graveyard-shift-v1';

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return L.emptyState();
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.souls) || !Array.isArray(parsed.log)) {
        return L.emptyState();
      }
      return Object.assign(L.emptyState(), parsed);
    } catch (e) {
      console.warn('Graveyard Shift: corrupt saved state, starting clean.', e);
      return L.emptyState();
    }
  }

  var state = load();
  var demoLitBonus = 0; // transient room lighting from demo séances (never persisted)

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode */ }
  }

  // ---------- timer ----------
  var timer = {
    mode: 'focus',          // focus | break | demo
    durationSec: 25 * 60,
    endsAt: null,           // absolute timestamp while running
    remainingSec: 25 * 60,  // frozen value while paused/idle
    running: false,
    intervalId: null
  };

  var $ = function (id) { return document.getElementById(id); };
  var clockEl = $('clock');

  function setDurationFromUI() {
    if (timer.mode === 'demo') { timer.durationSec = 10; }
    else if (timer.mode === 'break') { timer.durationSec = 5 * 60; }
    else {
      var custom = parseInt($('customMinutes').value, 10);
      timer.durationSec = (isFinite(custom) && custom >= 1 && custom <= 180)
        ? custom * 60 : 25 * 60;
    }
    timer.remainingSec = timer.durationSec;
    renderClock();
  }

  function renderClock() {
    clockEl.textContent = L.formatClock(Math.ceil(timer.remainingSec));
  }

  function tick() {
    timer.remainingSec = Math.max(0, (timer.endsAt - Date.now()) / 1000);
    renderClock();
    if (timer.remainingSec <= 0) completeSession();
  }

  function startTimer() {
    if (timer.running) return;
    timer.endsAt = Date.now() + timer.remainingSec * 1000;
    timer.running = true;
    timer.intervalId = setInterval(tick, 250);
  }

  function stopTimer() {
    timer.running = false;
    if (timer.intervalId) clearInterval(timer.intervalId);
    timer.intervalId = null;
    timer.endsAt = null;
  }

  function completeSession() {
    var mode = timer.mode;
    stopTimer();
    chime();
    if (mode === 'demo') {
      demoLitBonus = (demoLitBonus + 1) % (L.ROOM_COUNT + 1);
      state.log.unshift({ at: Date.now(), text: '[demo] A 10-second séance crackles through the manor.' });
      if (state.log.length > 30) state.log.length = 30;
      // NOTE: persisted stats/souls deliberately untouched by demo mode.
    } else if (mode === 'focus') {
      var minutes = Math.round(timer.durationSec / 60);
      state = L.recordSession(state, state.selectedSoulId, minutes, Date.now());
      save();
    } else {
      state.log.unshift({ at: Date.now(), text: 'Haunt break over. The candles gutter.' });
      save();
    }
    timer.remainingSec = timer.durationSec;
    render();
  }

  // ---------- chime (WebAudio, no audio files) ----------
  var soundOn = false;
  var audioCtx = null;
  function chime() {
    if (!soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      var notes = [523.25, 783.99];
      notes.forEach(function (freq, i) {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.12, audioCtx.currentTime + i * 0.18);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + i * 0.18 + 0.5);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(audioCtx.currentTime + i * 0.18);
        osc.stop(audioCtx.currentTime + i * 0.18 + 0.55);
      });
    } catch (e) { /* audio unavailable */ }
  }

  // ---------- rendering ----------
  function manorSVG(lit) {
    var rooms = '';
    for (var i = 0; i < L.ROOM_COUNT; i++) {
      var on = i < lit;
      rooms += '<g class="room ' + (on ? 'lit' : 'dark') + '" transform="translate(' + (18 + i * 64) + ',38)">' +
        '<rect class="room-body" x="0" y="0" width="52" height="64" rx="4"/>' +
        '<path class="window" d="M16 44 v-18 a10 10 0 0 1 20 0 v18 z"/>' +
        (on ? '' : '<ellipse class="room-ghost" cx="26" cy="30" rx="6" ry="8"/>') +
        '</g>';
    }
    return '<svg viewBox="0 0 420 130" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<path class="roof" d="M6 40 L210 4 L414 40 L398 40 L210 12 L22 40 Z"/>' +
      '<rect class="base" x="10" y="100" width="400" height="8"/>' +
      '<circle class="moon" cx="392" cy="16" r="10"/>' +
      rooms + '</svg>';
  }

  function ghostHTML(level) {
    return '<span class="ghost lvl' + level + '" aria-hidden="true">' +
      '<span class="ghost-eyes"><i></i><i></i></span>' +
      '<span class="ghost-mouth"></span></span>';
  }

  function render() {
    var now = Date.now();
    // manor
    var lit = L.litRooms(state.totalSessions + demoLitBonus);
    $('manor').innerHTML = manorSVG(lit);
    var restored = L.isManorRestored(state.totalSessions) && demoLitBonus === 0;
    $('restoredBanner').classList.toggle('hidden', !restored);
    $('manorCaption').textContent = lit === 0
      ? 'The manor is dark. Complete a séance to light the first room.'
      : lit + ' of ' + L.ROOM_COUNT + ' rooms are lit. The manor remembers every séance.';
    // fog from worst open soul
    var maxLevel = 0;
    state.souls.forEach(function (s) {
      maxLevel = Math.max(maxLevel, L.hauntingLevel(s, now));
    });
    var fog = 0.08 + maxLevel * 0.12;
    $('fogA').style.opacity = fog;
    $('fogB').style.opacity = fog * 0.7;
    document.body.classList.toggle('blood', maxLevel >= 3);
    // bound soul line
    var bound = state.souls.filter(function (s) { return s.id === state.selectedSoulId; })[0];
    $('boundSoul').textContent = bound
      ? 'Bound soul: "' + bound.title + '" (' + bound.completedSessions + '/' + bound.estimatedSessions + ' séances)'
      : 'No soul bound. Select one below — or run an unbound séance.';
    // stats
    $('statsLine').textContent = 'Séances: ' + state.totalSessions +
      ' · Focus: ' + state.totalFocusMinutes + ' min · Souls rested: ' + state.restedCount;
    // souls list
    var list = $('soulList');
    list.innerHTML = '';
    $('emptyHint').style.display = state.souls.length ? 'none' : 'block';
    state.souls.forEach(function (s) {
      var level = L.hauntingLevel(s, now);
      var li = document.createElement('li');
      li.className = 'soul' + (s.done ? ' done' : '') +
        (s.id === state.selectedSoulId ? ' selected' : '') + ' haunt' + level;
      li.innerHTML = ghostHTML(level) +
        '<span class="soul-main"><strong></strong>' +
        '<small>' + (s.done ? 'Laid to rest. 🕊️'
          : s.completedSessions + '/' + s.estimatedSessions + ' séances · ' + L.pleaForLevel(level).trim()) +
        '</small></span>' +
        '<span class="soul-actions"></span>';
      li.querySelector('strong').textContent = s.title;
      var actions = li.querySelector('.soul-actions');
      if (!s.done) {
        var bind = document.createElement('button');
        bind.textContent = s.id === state.selectedSoulId ? 'Bound' : 'Bind';
        bind.disabled = s.id === state.selectedSoulId;
        bind.addEventListener('click', function () {
          state.selectedSoulId = s.id; save(); render();
        });
        actions.appendChild(bind);
      }
      var del = document.createElement('button');
      del.textContent = 'Banish';
      del.addEventListener('click', function () {
        state.souls = state.souls.filter(function (x) { return x.id !== s.id; });
        if (state.selectedSoulId === s.id) state.selectedSoulId = null;
        save(); render();
      });
      actions.appendChild(del);
      list.appendChild(li);
    });
    // log
    var logList = $('logList');
    logList.innerHTML = '';
    $('logEmpty').style.display = state.log.length ? 'none' : 'block';
    state.log.slice(0, 10).forEach(function (entry) {
      var li = document.createElement('li');
      var time = new Date(entry.at).toLocaleTimeString();
      li.textContent = time + ' — ' + entry.text;
      logList.appendChild(li);
    });
    renderClock();
  }

  // ---------- wiring ----------
  document.querySelectorAll('.mode-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.mode-btn').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      stopTimer();
      timer.mode = btn.getAttribute('data-mode');
      setDurationFromUI();
    });
  });
  $('customMinutes').addEventListener('change', function () {
    if (timer.mode === 'focus' && !timer.running) setDurationFromUI();
  });
  $('startBtn').addEventListener('click', startTimer);
  $('pauseBtn').addEventListener('click', function () {
    if (timer.running) { stopTimer(); }
  });
  $('resetBtn').addEventListener('click', function () {
    stopTimer(); timer.remainingSec = timer.durationSec; renderClock();
  });
  $('demoBtn').addEventListener('click', function () {
    stopTimer();
    timer.mode = 'demo';
    timer.durationSec = 10;
    timer.remainingSec = 10;
    renderClock();
    startTimer();
  });
  $('soundToggle').addEventListener('click', function () {
    soundOn = !soundOn;
    this.textContent = soundOn ? '🔔 Chime on' : '🔕 Chime off';
    this.setAttribute('aria-pressed', String(soundOn));
  });
  $('addForm').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var soul = L.createSoul($('newTitle').value, $('newSessions').value, Date.now());
    if (!soul) return;
    state.souls.push(soul);
    if (!state.selectedSoulId) state.selectedSoulId = soul.id;
    $('newTitle').value = '';
    save(); render();
  });

  setDurationFromUI();
  render();
})();
