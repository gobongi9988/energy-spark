(function () {
  'use strict';

  var D = window.SIDONG;
  var KEY = 'sidong.v1';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function pickRandom(list, avoidId) {
    if (!list.length) return null;
    if (list.length === 1) return list[0];
    var pool = list.filter(function (x) { return x.id !== avoidId; });
    if (!pool.length) pool = list;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  // ── 저장 ────────────────────────────────
  var defaults = {
    mood: null,
    selectedId: null,
    lastFavId: null,
    lastCourseId: null,
    musicAdded: [],
    musicHidden: [],
    faveAdded: [],
    faveHidden: [],
    musicEdit: false,
    faveEdit: false,
    bodyFilter: 'all'
  };
  var state;
  try {
    state = Object.assign({}, defaults, JSON.parse(localStorage.getItem(KEY) || '{}'));
  } catch (e) { state = Object.assign({}, defaults); }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  // ── 소리 ────────────────────────────────
  var actx = null;
  function audio() {
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      return actx;
    } catch (e) { return null; }
  }
  document.addEventListener('pointerdown', function () { audio(); }, { passive: true });

  function tone(freq, delay, dur, vol) {
    var ctx = actx;
    if (!ctx) return;
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    o.connect(g); g.connect(ctx.destination);
    var t = ctx.currentTime + delay;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function chimeStart() {
    audio();
    tone(523.25, 0, 0.45, 0.07);
    tone(783.99, 0.08, 0.55, 0.05);
  }
  function chimeDone() {
    audio();
    tone(523.25, 0, 0.45, 0.06);
    tone(659.25, 0.13, 0.45, 0.06);
    tone(783.99, 0.26, 0.9, 0.07);
    if (navigator.vibrate) navigator.vibrate([30, 60, 40]);
  }

  // ── 완료 축하 (팡파레 + 콘페티 + 칭찬 카드) ──────────────
  function toneAt(freq, at, dur, vol, type) {
    var ctx = actx;
    if (!ctx) return;
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    o.connect(g); g.connect(ctx.destination);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.start(at); o.stop(at + dur + 0.05);
  }
  function fanfare() {
    audio();
    var ctx = actx;
    if (!ctx) return;
    var t = ctx.currentTime + 0.02;
    // 올라가는 아르페지오
    [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
      toneAt(f, t + i * 0.085, 0.5, 0.08, 'triangle');
    });
    // 받침음 + 마지막 화음
    toneAt(261.63, t + 0.2, 1.2, 0.05, 'sine');
    [1046.5, 1318.51, 1567.98].forEach(function (f) {
      toneAt(f, t + 0.4, 1.1, 0.05, 'sine');
    });
    // 반짝이는 마무리
    [2093, 2637, 3136, 2637].forEach(function (f, i) {
      toneAt(f, t + 0.52 + i * 0.07, 0.32, 0.022, 'sine');
    });
    if (navigator.vibrate) navigator.vibrate([18, 40, 18, 40, 70]);
  }

  var celEl = $('#celebrate'), celText = $('#celebrateText'), fx = $('#fx');
  var fxParts = [], fxCtx = null, fxRaf = 0, fxEnd = 0;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function sizeFx() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    fx.width = Math.floor(fx.clientWidth * dpr);
    fx.height = Math.floor(fx.clientHeight * dpr);
    fxCtx = fx.getContext('2d');
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function burst() {
    if (reduceMotion || !fxCtx) return;
    var w = fx.clientWidth, h = fx.clientHeight;
    var cols = ['#dd5f39', '#f0a35e', '#e8ce7a', '#7fb69a', '#e8a7b8', '#fff3e2'];
    fxParts = [];
    for (var i = 0; i < 140; i++) {
      var a = Math.random() * Math.PI * 2, sp = 2.5 + Math.random() * 8;
      fxParts.push({
        x: w / 2 + (Math.random() - 0.5) * 40, y: h * 0.44,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 3.2,
        w: 4 + Math.random() * 5, h: 6 + Math.random() * 8,
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.32,
        c: cols[Math.floor(Math.random() * cols.length)], life: 0
      });
    }
    fxEnd = Date.now() + 3200;
    if (!fxRaf) fxRaf = requestAnimationFrame(stepFx);
  }
  function stepFx() {
    if (!fxCtx) { fxRaf = 0; return; }
    var w = fx.clientWidth, h = fx.clientHeight, ctx = fxCtx;
    ctx.clearRect(0, 0, w, h);
    var alive = 0;
    for (var i = 0; i < fxParts.length; i++) {
      var p = fxParts[i];
      p.life++;
      p.vy += 0.17; p.vx *= 0.995;
      p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      if (p.y > h + 40) continue;
      alive++;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.max(0, 1 - p.life / 200);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (alive && Date.now() < fxEnd) fxRaf = requestAnimationFrame(stepFx);
    else { ctx.clearRect(0, 0, w, h); fxRaf = 0; }
  }
  function stopFx() {
    if (fxRaf) cancelAnimationFrame(fxRaf);
    fxRaf = 0;
    if (fxCtx) fxCtx.clearRect(0, 0, fx.clientWidth, fx.clientHeight);
  }
  function celebrate(msg) {
    fanfare();
    celText.textContent = msg || D.praise[Math.floor(Math.random() * D.praise.length)];
    celEl.hidden = false;
    sizeFx();
    celEl.classList.add('on');
    burst();
  }
  function closeCelebrate() {
    celEl.hidden = true;
    celEl.classList.remove('on');
    stopFx();
  }
  $('#celebrateClose').addEventListener('click', closeCelebrate);
  celEl.addEventListener('click', function (e) {
    if (!e.target.closest('.ccard')) closeCelebrate();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !celEl.hidden) closeCelebrate();
  });

  // ── 토스트 ──────────────────────────────
  var toastEl = $('#toast'), toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 1900);
  }

  // ── 탭 ──────────────────────────────────
  var currentTab = 'music';
  function goTab(name) {
    currentTab = name;
    $$('.screen').forEach(function (s) { s.classList.toggle('active', s.id === 'screen-' + name); });
    $$('.tab').forEach(function (t) { t.classList.toggle('on', t.dataset.tab === name); });
    // 음악 탭을 떠나면 플레이어는 미니 바만 남기고 접어 둠(재생은 계속)
    if (player.frame) {
      if (name === 'music') { if (!player.userCollapsed) setDockOpen(true, true); }
      else if (player.open) setDockOpen(false, true);
    }
    if (name === 'walk') {
      renderWalk();
      // 10분 넘게 안 열었으면 지금 기준으로 다시
      if (!WX.updatedAt || Date.now() - WX.updatedAt > 600000) refreshNow(false);
    }
    if (name === 'body') renderBody();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  $('#tabbar').addEventListener('click', function (e) {
    var b = e.target.closest('.tab');
    if (b) goTab(b.dataset.tab);
  });
  document.addEventListener('click', function (e) {
    var g = e.target.closest('[data-goto]');
    if (g) { goTab(g.dataset.goto); }
  });

  // ── 음악 ────────────────────────────────
  function library() {
    var hidden = {};
    state.musicHidden.forEach(function (id) { hidden[id] = 1; });
    var base = D.music.filter(function (m) { return !hidden[m.id]; }).map(function (m) {
      return Object.assign({}, m, { custom: false });
    });
    return base.concat(state.musicAdded.map(function (m) { return Object.assign({}, m, { custom: true }); }));
  }
  function moodLabel(key) {
    var m = D.moods.filter(function (x) { return x.key === key; })[0];
    return m ? m.label : '';
  }
  function spPage(item) { return 'https://open.spotify.com/' + item.type + '/' + item.sid; }
  function spLink(item) {
    if (item.sid) return spPage(item);
    return 'https://open.spotify.com/search/' + encodeURIComponent([item.title, item.artist].filter(Boolean).join(' '));
  }

  // ── 유튜브 플레이어 (하나만 두고 탭을 바꿔도 안 부숨) ──────────
  var player = { itemId: null, videoId: null, frame: null, open: false, playing: false, started: false, userCollapsed: false };
  var dockEl = $('#dock');

  function ytCmd(func, args) {
    if (!player.frame || !player.frame.contentWindow) return;
    player.frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: args || [] }), '*');
  }
  function paintPlayBtn() {
    var b = $('#dockPlay');
    if (!b) return;
    b.innerHTML = player.playing
      ? '<svg viewBox="0 0 24 24"><path d="M9 5.5v13M15 5.5v13"/></svg>'
      : '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>';
  }
  function setPlaying(on) {
    on = !!on;
    if (player.playing === on) return;
    player.playing = on;
    paintPlayBtn();
    renderMusic();
  }
  function setDockOpen(open, auto) {
    player.open = !!open;
    if (!auto) player.userCollapsed = !player.open;
    dockEl.classList.toggle('open', player.open);
    document.body.classList.toggle('dock-open', player.open);
    var ex = $('#dockExpand');
    if (ex) {
      ex.setAttribute('aria-label', player.open ? '영상 접기' : '영상 펼치기');
      ex.innerHTML = player.open
        ? '<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>'
        : '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>';
    }
  }
  function loadTrack(item, autoplay, open, force) {
    if (!item) return;
    if (!item.yt) { toast('이 곡은 앱에서 틀 수 있는 영상이 없음'); return; }
    dockEl.hidden = false;
    document.body.classList.add('has-dock');
    $('#dockTitle').textContent = item.title;
    $('#dockArtist').textContent = item.artist || '';
    if (player.videoId === item.yt && !force) {
      if (open !== false) setDockOpen(true);
      if (autoplay) { ytCmd('playVideo'); setPlaying(true); }
      renderMusic();
      return;
    }
    player.itemId = item.id;
    player.videoId = item.yt;
    player.playing = !!autoplay;
    player.started = !!autoplay;
    var box = $('#dockVideo');
    box.innerHTML = '';
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube.com/embed/' + item.yt +
      '?enablejsapi=1&playsinline=1&rel=0&modestbranding=1' + (autoplay ? '&autoplay=1' : '');
    f.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
    f.setAttribute('allowfullscreen', '');
    f.setAttribute('title', item.title + ' — ' + (item.artist || '') + ' (YouTube)');
    box.appendChild(f);
    player.frame = f;
    paintPlayBtn();
    if (open !== false) setDockOpen(true); else { player.open = false; player.userCollapsed = true; dockEl.classList.remove('open'); document.body.classList.remove('dock-open'); }
    renderMusic();
  }
  function closePlayer() {
    player.itemId = null; player.videoId = null; player.frame = null; player.playing = false; player.started = false;
    $('#dockVideo').innerHTML = '';
    dockEl.hidden = true;
    dockEl.classList.remove('open');
    document.body.classList.remove('has-dock', 'dock-open');
    player.open = false;
    player.userCollapsed = false;
    renderMusic();
  }
  // 곡을 고를 때: 들고 있는 음악이 없으면 플레이어를 미리 띄워 둠(재생은 버튼으로)
  function previewLoad(item) {
    if (!item || !item.yt) return;
    if (player.playing) return;
    loadTrack(item, false, true);
  }
  function togglePlay(item, open) {
    if (!item) return;
    if (!item.yt) { toast('이 곡은 앱에서 틀 수 있는 영상이 없음'); return; }
    if (player.itemId === item.id && player.frame) {
      if (player.playing) { ytCmd('pauseVideo'); setPlaying(false); }
      else if (player.started) { ytCmd('playVideo'); setPlaying(true); }
      else { loadTrack(item, true, open, true); }
      return;
    }
    loadTrack(item, true, open);
  }
  $('#dockPlay').addEventListener('click', function () {
    if (!player.frame) return;
    if (player.playing) { ytCmd('pauseVideo'); setPlaying(false); }
    else { ytCmd('playVideo'); setPlaying(true); }
  });
  $('#dockExpand').addEventListener('click', function () { setDockOpen(!player.open); });
  $('#dockClose').addEventListener('click', closePlayer);
  window.addEventListener('message', function (e) {
    if (typeof e.data !== 'string') return;
    var d;
    try { d = JSON.parse(e.data); } catch (err) { return; }
    if (!d || d.event !== 'infoDelivery' || !d.info) return;
    if (typeof d.info.playerState === 'number') setPlaying(d.info.playerState === 1);
  });
  function measureTabs() {
    var tb = $('#tabbar');
    if (tb) document.documentElement.style.setProperty('--tabh', tb.offsetHeight + 'px');
  }
  measureTabs();
  window.addEventListener('resize', measureTabs);

  function renderMoods() {
    var box = $('#moodChips');
    box.innerHTML = D.moods.map(function (m) {
      return '<button class="chip' + (state.mood === m.key ? ' on' : '') + '" data-mood="' + m.key + '">' + esc(m.label) + '</button>';
    }).join('');
  }
  $('#moodChips').addEventListener('click', function (e) {
    var b = e.target.closest('[data-mood]');
    if (!b) return;
    var key = b.dataset.mood;
    state.mood = key;
    var matches = library().filter(function (m) { return m.moods.indexOf(key) >= 0; });
    if (!matches.length) { state.selectedId = null; save(); renderMoods(); renderMusic(); return; }
    // 같은 기분 안에서 한 곡을 랜덤으로 골라 줌 (누를 때마다 바뀜)
    var pick = matches[Math.floor(Math.random() * matches.length)];
    state.selectedId = pick.id;
    save(); renderMoods(); renderMusic();
    previewLoad(pick);
  });

  function renderMusic() {
    var box = $('#musicResult');
    var all = library();
    var item = all.filter(function (m) { return m.id === state.selectedId; })[0];

    if (!item) {
      box.innerHTML = '<div class="card"><p class="note" style="margin:0">기분 하나 고르면 여기에 바로 뜸. 아래 내 목록에서 눌러도 됨.</p></div>';
      renderMusicList();
      return;
    }

    var matches = state.mood
      ? all.filter(function (m) { return m.moods.indexOf(state.mood) >= 0 && m.id !== item.id; })
      : [];
    var itemMoodKey = (state.mood && item.moods.indexOf(state.mood) >= 0) ? state.mood : item.moods[0];

    box.innerHTML =
      '<article class="card hero">' +
        '<div class="card-top">' +
          '<span class="tag accent">' + esc(moodLabel(itemMoodKey)) + '</span>' +
          (item.genre && item.genre !== '내가 추가' ? '<span class="tag">' + esc(item.genre) + '</span>' : '') +
          (item.reco ? '<span class="tag reco">추천</span>' : '') +
          (item.custom ? '<span class="tag">내가 추가</span>' : '') +
        '</div>' +
        '<h3>' + esc(item.title) + '</h3>' +
        (item.artist ? '<p class="artist">' + esc(item.artist) + '</p>' : '') +
        (item.note ? '<p class="note">' + esc(item.note) + '</p>' : '') +
        (item.yt
          ? '<button class="btn-primary" data-play="' + esc(item.id) + '">' +
              (player.itemId === item.id && player.started
                ? (player.playing
                    ? '<svg viewBox="0 0 24 24"><path d="M9 5.5v13M15 5.5v13"/></svg>잠깐 멈추기'
                    : '▶ 이어서 재생')
                : '▶ 유튜브로 듣기') + '</button>' +
            '<p class="playerhint">유튜브로 전곡 재생 · 다른 탭 가도 안 끊김</p>' +
            '<div class="applink"><a class="linkbtn tiny" href="' + spLink(item) + '" target="_blank" rel="noopener">스포티파이에서 열기</a></div>'
          : '<a class="btn-primary" href="' + spLink(item) + '" target="_blank" rel="noopener">' +
              '<span class="spotify-mark"><svg viewBox="0 0 24 24"><path d="M7 9.5c3.5-1 7.5-.7 10 .8"/><path d="M7.6 13c2.9-.8 6.2-.5 8.6.8"/><path d="M8.2 16.3c2.3-.6 4.8-.4 6.9.7"/></svg></span>' +
              '스포티파이에서 열기</a>') +
      '</article>' +
      (matches.length
        ? '<div class="alt-head">같은 기분 ' + matches.length + '곡 · 눌러서 바꾸기</div>' +
          '<div class="alt-row wrap">' + matches.map(function (m) {
            return '<button class="alt" data-pick="' + esc(m.id) + '">' + esc(m.title) + '</button>';
          }).join('') + '</div>'
        : '');

    renderMusicList();
  }

  $('#musicResult').addEventListener('click', function (e) {
    var p = e.target.closest('[data-play]');
    if (p) {
      var it = library().filter(function (m) { return m.id === p.dataset.play; })[0];
      if (it) togglePlay(it, true);
      return;
    }
    var b = e.target.closest('[data-pick]');
    if (b) { state.selectedId = b.dataset.pick; save(); renderMusic(); }
  });

  function renderMusicList() {
    var box = $('#musicList');
    var all = library();
    var input = $('#musicSearch');
    var q = input ? (input.value || '').trim().toLowerCase() : '';
    var shown = q
      ? all.filter(function (m) {
          return (m.title + ' ' + (m.artist || '') + ' ' + (m.genre || '')).toLowerCase().indexOf(q) >= 0;
        })
      : all;
    $('#musicEditBtn').textContent = state.musicEdit ? '완료' : '편집';
    $('#musicRestoreBtn').hidden = state.musicHidden.length === 0;
    var countBox = $('#musicCount');
    if (countBox) countBox.textContent = q ? (shown.length + '/' + all.length) : (all.length + '개');
    if (!all.length) {
      box.innerHTML = '<div class="empty">목록이 비었음. 하나 추가해.</div>';
      return;
    }
    if (!shown.length) {
      box.innerHTML = '<div class="empty">' + esc(q) + ' — 이걸로는 못 찾음.</div>';
      return;
    }
    box.innerHTML = shown.map(function (m) {
      var moods = m.moods.map(moodLabel).filter(Boolean).join(' · ');
      var meta = [m.artist, m.genre, moods].filter(Boolean).join(' · ');
      return '<button class="row" data-item="' + esc(m.id) + '">' +
        '<span class="row-main">' +
          '<span class="row-title">' + esc(m.title) + (m.reco ? '<span class="row-tag">추천</span>' : '') + '</span>' +
          '<span class="row-meta">' + esc(meta) + '</span>' +
        '</span>' +
        (state.musicEdit
          ? '<span class="row-del" data-del="' + esc(m.id) + '">−</span>'
          : '<span class="row-arrow">›</span>') +
      '</button>';
    }).join('');
  }
  var searchEl = $('#musicSearch');
  if (searchEl) searchEl.addEventListener('input', renderMusicList);
  $('#musicList').addEventListener('click', function (e) {
    var del = e.target.closest('[data-del]');
    if (del) {
      var id = del.dataset.del;
      var custom = state.musicAdded.some(function (m) { return m.id === id; });
      if (custom) {
        state.musicAdded = state.musicAdded.filter(function (m) { return m.id !== id; });
      } else if (state.musicHidden.indexOf(id) < 0) {
        state.musicHidden.push(id);
      }
      if (state.selectedId === id) state.selectedId = null;
      save(); renderMusic(); return;
    }
    var row = e.target.closest('[data-item]');
    if (row && !state.musicEdit) {
      var item = library().filter(function (m) { return m.id === row.dataset.item; })[0];
      if (!item) return;
      state.selectedId = item.id;
      state.mood = item.moods[0] || state.mood;
      save(); renderMoods(); renderMusic();
      previewLoad(item);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
  $('#musicEditBtn').addEventListener('click', function () {
    state.musicEdit = !state.musicEdit; save(); renderMusicList();
  });
  $('#musicRestoreBtn').addEventListener('click', function () {
    state.musicHidden = []; save(); renderMusic();
  });

  // ── 시트 공통 ───────────────────────────
  var backdrop = $('#backdrop');
  function openSheet(id) {
    backdrop.classList.add('on');
    $('#' + id).classList.add('on');
  }
  function closeSheets() {
    backdrop.classList.remove('on');
    $$('.sheet').forEach(function (s) { s.classList.remove('on'); });
  }
  backdrop.addEventListener('click', closeSheets);
  $$('[data-close]').forEach(function (b) { b.addEventListener('click', closeSheets); });

  // ── 음악 추가 ───────────────────────────
  var addMoods = [];
  function renderAddMoods() {
    $('#mMoodChips').innerHTML = D.moods.map(function (m) {
      return '<button class="chip' + (addMoods.indexOf(m.key) >= 0 ? ' on' : '') + '" data-am="' + m.key + '">' + esc(m.label) + '</button>';
    }).join('');
  }
  $('#mMoodChips').addEventListener('click', function (e) {
    var b = e.target.closest('[data-am]');
    if (!b) return;
    var k = b.dataset.am, i = addMoods.indexOf(k);
    if (i >= 0) addMoods.splice(i, 1); else addMoods.push(k);
    renderAddMoods();
  });
  $('#addMusicBtn').addEventListener('click', function () {
    $('#mLink').value = '';
    $('#mName').value = '';
    $('#mHint').textContent = '';
    $('#mHint').classList.remove('bad');
    addMoods = state.mood ? [state.mood] : ['none'];
    renderAddMoods();
    openSheet('sheetMusic');
  });

  function parseSpotify(str) {
    var s = String(str || '').trim();
    var m = s.match(/(?:open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|playlist|album)\/([A-Za-z0-9]{22}))/);
    if (m) return { type: m[1], sid: m[2] };
    m = s.match(/spotify:(track|playlist|album):([A-Za-z0-9]{22})/);
    if (m) return { type: m[1], sid: m[2] };
    return null;
  }
  function parseYoutube(str) {
    var s = String(str || '').trim();
    var m = s.match(/(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : null;
  }
  function fetchTitle(type, sid) {
    return fetch('https://open.spotify.com/oembed?url=' + encodeURIComponent('https://open.spotify.com/' + type + '/' + sid))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return j && j.title ? j.title : null; })
      .catch(function () { return null; });
  }

  $('#mSave').addEventListener('click', function () {
    var hint = $('#mHint');
    var ytId = parseYoutube($('#mLink').value);
    var parsed = ytId ? null : parseSpotify($('#mLink').value);
    if (!ytId && !parsed) {
      hint.textContent = '유튜브 링크(youtu.be/… 또는 watch?v=…)나 스포티파이 링크를 붙여넣어 줘.';
      hint.classList.add('bad');
      return;
    }
    if (!addMoods.length) {
      hint.textContent = '어떤 기분에 틀 건지 하나는 골라줘.';
      hint.classList.add('bad');
      return;
    }
    var typed = $('#mName').value.trim();
    hint.textContent = '확인 중…';
    hint.classList.remove('bad');
    var settled = false;
    var finish = function (title) {
      if (settled) return;
      settled = true;
      state.musicAdded.push({
        id: uid('u'),
        title: typed || title || (ytId ? '내가 추가한 곡' : (parsed.type === 'track' ? '내가 추가한 곡' : '내가 추가한 리스트')),
        yt: ytId || null,
        type: parsed ? parsed.type : 'track',
        sid: parsed ? parsed.sid : null,
        genre: '내가 추가',
        moods: addMoods.slice(),
        note: ''
      });
      state.selectedId = state.musicAdded[state.musicAdded.length - 1].id;
      save(); closeSheets(); renderMusic(); toast('추가했음');
    };
    if (typed || ytId || !parsed) { finish(null); return; }
    fetchTitle(parsed.type, parsed.sid).then(finish);
    setTimeout(function () { if (!settled) finish(null); }, 3500);
  });

  // ── 좋아하는 것 ─────────────────────────
  function favLibrary() {
    var hidden = {};
    state.faveHidden.forEach(function (id) { hidden[id] = 1; });
    var base = D.favorites.filter(function (f) { return !hidden[f.id]; }).map(function (f) {
      return Object.assign({}, f, { custom: false });
    });
    return base.concat(state.faveAdded.map(function (f) { return Object.assign({}, f, { custom: true }); }));
  }
  function favActionLabel(a) {
    if (!a) return '지금 하기';
    if (a.type === 'tab') {
      return { body: '몸풀기 열기', music: '음악 틀기' }[a.tab] || '열기';
    }
    if (a.type === 'move') return '이 동작 열기';
    if (a.type === 'song') return '이 곡 바로 틀기';
    return '바로 열기';
  }
  function favInApp(a) { return !!a && (a.type === 'tab' || a.type === 'move' || a.type === 'song'); }
  function runFavAction(a) {
    if (!a) return;
    if (a.type === 'tab') { goTab(a.tab); return; }
    if (a.type === 'move') {
      var mv = moveById(a.id);
      if (!mv) return;
      state.bodyFilter = mv.track;
      save();
      goTab('body');
      openMoveSheet(a.id);
      return;
    }
    if (a.type === 'song') {
      var it = library().filter(function (m) { return m.id === a.id; })[0];
      goTab('music');
      if (it) {
        state.selectedId = it.id; state.mood = it.moods[0] || state.mood;
        save(); renderMoods(); renderMusic(); togglePlay(it, true);
      }
    }
  }
  function renderFav() {
    var box = $('#favResult');
    var item = favLibrary().filter(function (f) { return f.id === state.lastFavId; })[0];
    if (!item) {
      box.innerHTML = '<div class="card"><p class="note" style="margin:0">아래 버튼 누르면 하나 나옴.</p></div>';
    } else {
      box.innerHTML =
        '<article class="card hero">' +
          '<div class="card-top">' +
            (item.meta ? '<span class="tag accent">' + esc(item.meta) + '</span>' : '') +
            '<span class="tag">오늘의 하나</span>' +
            (item.custom ? '<span class="tag">내가 추가</span>' : '') +
          '</div>' +
          '<h3>' + esc(item.title) + '</h3>' +
          '<div class="favbtns">' +
            (favInApp(item.action)
              ? '<button class="btn-primary accent" id="favGo">' + esc(favActionLabel(item.action)) + '</button>'
              : '<a class="btn-primary accent" id="favGo" href="' + esc(item.action && item.action.url || '#') + '" target="_blank" rel="noopener">' + esc(favActionLabel(item.action)) + '</a>') +
            '<button class="btn-outline slim" id="favDone">했음</button>' +
          '</div>' +
        '</article>';
      var go = $('#favGo');
      if (favInApp(item.action)) {
        go.addEventListener('click', function () { runFavAction(item.action); });
      }
      $('#favDone').addEventListener('click', function () { celebrate(); });
    }
    renderFavList();
  }
  $('#favRoll').addEventListener('click', function () {
    var pool = favLibrary();
    if (!pool.length) { toast('목록이 비었음'); return; }
    var item = pickRandom(pool, state.lastFavId);
    state.lastFavId = item.id;
    save(); renderFav();
  });
  function renderFavList() {
    var box = $('#favList'), all = favLibrary();
    $('#favEditBtn').textContent = state.faveEdit ? '완료' : '편집';
    $('#favRestoreBtn').hidden = state.faveHidden.length === 0;
    if (!all.length) { box.innerHTML = '<div class="empty">목록이 비었음. 하나 추가해.</div>'; return; }
    box.innerHTML = all.map(function (f) {
      return '<button class="row" data-fav="' + esc(f.id) + '">' +
        '<span class="row-main">' +
          '<span class="row-title">' + esc(f.title) + '</span>' +
          '<span class="row-meta">' + [esc(f.meta || ''), (favInApp(f.action) ? '앱 안에서' : '링크')].filter(Boolean).join(' · ') + '</span>' +
        '</span>' +
        (state.faveEdit
          ? '<span class="row-del" data-fdel="' + esc(f.id) + '">−</span>'
          : '<span class="row-arrow">›</span>') +
      '</button>';
    }).join('');
  }
  $('#favList').addEventListener('click', function (e) {
    var del = e.target.closest('[data-fdel]');
    if (del) {
      var id = del.dataset.fdel;
      if (state.faveAdded.some(function (f) { return f.id === id; })) {
        state.faveAdded = state.faveAdded.filter(function (f) { return f.id !== id; });
      } else if (state.faveHidden.indexOf(id) < 0) {
        state.faveHidden.push(id);
      }
      if (state.lastFavId === id) state.lastFavId = null;
      save(); renderFav(); return;
    }
    var row = e.target.closest('[data-fav]');
    if (row && !state.faveEdit) {
      var item = favLibrary().filter(function (f) { return f.id === row.dataset.fav; })[0];
      if (!item) return;
      state.lastFavId = item.id; save(); renderFav();
    }
  });
  $('#favEditBtn').addEventListener('click', function () {
    state.faveEdit = !state.faveEdit; save(); renderFavList();
  });
  $('#favRestoreBtn').addEventListener('click', function () {
    state.faveHidden = []; save(); renderFav();
  });

  // ── 항목 추가 ───────────────────────────
  function syncFavUrl() {
    var v = $('#fAction').value;
    $('#fUrlWrap').style.display = v === 'link' ? '' : 'none';
  }
  $('#fAction').addEventListener('change', syncFavUrl);
  $('#addFavBtn').addEventListener('click', function () {
    $('#fName').value = ''; $('#fMeta').value = ''; $('#fUrl').value = '';
    $('#fAction').value = 'link'; syncFavUrl();
    $('#fHint').textContent = ''; $('#fHint').classList.remove('bad');
    openSheet('sheetFav');
  });
  $('#fSave').addEventListener('click', function () {
    var hint = $('#fHint');
    var name = $('#fName').value.trim();
    var act = $('#fAction').value;
    var url = $('#fUrl').value.trim();
    if (!name) { hint.textContent = '뭘 할 건지 적어줘.'; hint.classList.add('bad'); return; }
    if (act === 'link' && !/^https?:\/\//i.test(url)) {
      hint.textContent = 'https:// 로 시작하는 링크를 넣어줘.';
      hint.classList.add('bad'); return;
    }
    state.faveAdded.push({
      id: uid('uf'),
      title: name,
      meta: $('#fMeta').value.trim(),
      action: act === 'link' ? { type: 'link', url: url } : { type: 'tab', tab: act }
    });
    save(); closeSheets(); renderFav(); toast('추가했음');
  });

  // ── 몸풀기 ──────────────────────────────
  // 그리드에는 딱 그림 + 동작 이름만. 누르면 아래 시트에서 위치·방법·횟수·효과를 다 보여 줌.
  // 시간·타이머 없음 — 시트에서 '했음'만 누르면 바로 완료 축하.
  var body = { openId: null };

  function allMoves() {
    return (D.stretch || []).map(function (m) {
      return Object.assign({ track: (m.type === '지압' || m.type === '페이스요가') ? 'face' : 'stretch' }, m);
    }).concat((D.simple || []).map(function (m) { return Object.assign({ track: 'simple' }, m); }));
  }
  function moveById(id) {
    return allMoves().filter(function (m) { return m.id === id; })[0] || null;
  }
  function routineById(id) {
    return (D.routines || []).filter(function (r) { return r.id === id; })[0] || null;
  }
  function moveIcon(id) { return 'assets/moves/' + id + '.png'; }

  function bodyRandomPool() {
    var f = state.bodyFilter || 'all';
    return allMoves().filter(function (m) {
      if (f === 'all') return true;
      return m.track === f;
    });
  }

  function moveTile(m) {
    return '<button class="mtile" data-move="' + esc(m.id) + '">' +
      '<span class="mtile-art"><img src="' + moveIcon(m.id) + '" alt="" width="340" height="340" loading="lazy" decoding="async"></span>' +
      '<span class="mtile-name">' + esc(m.name) + '</span>' +
    '</button>';
  }

  function renderBody() {
    var f = state.bodyFilter || 'all';
    $$('#bodySeg button').forEach(function (b) { b.classList.toggle('on', b.dataset.f === f); });

    var rBox = $('#routineBox');
    if (!rBox) return;
    if (f === 'simple' || !(D.routines || []).length) {
      rBox.innerHTML = '';
    } else {
      rBox.innerHTML = '<div class="msec"><span>이어서 하는 코스</span></div>' +
        D.routines.map(routineCard).join('');
    }

    var groups = [
      { k: 'stretch', label: '요가·스트레칭' },
      { k: 'face', label: '지압·페이스' },
      { k: 'simple', label: '간단한 거' }
    ];
    var list = allMoves();
    var html = '';
    groups.forEach(function (g) {
      if (f !== 'all' && f !== g.k) return;
      var items = list.filter(function (m) { return m.track === g.k; });
      if (!items.length) return;
      html += '<div class="msec"><span>' + g.label + '</span><span class="count">' + items.length + '</span></div>' +
        '<div class="mgrid">' + items.map(moveTile).join('') + '</div>';
    });
    $('#moveGrid').innerHTML = html;
  }

  // 코스: 시간 없이 이름 + 몇 개 동작인지 + 동작 칩(누르면 그 동작 시트)
  function routineCard(r) {
    var steps = r.steps.map(function (id) {
      var m = moveById(id);
      return m ? '<button class="rstep" data-rmove="' + esc(id) + '">' + esc(m.name) + '</button>' : '';
    }).join('');
    return '<article class="rcard" id="rt-' + esc(r.id) + '">' +
      '<div class="rcard-head">' +
        '<div class="rcard-main">' +
          '<div class="rcard-name">' + esc(r.name) + '</div>' +
          '<div class="rcard-meta">' + r.steps.length + '개 동작</div>' +
        '</div>' +
        '<button class="rcard-btn" data-rdone="' + esc(r.id) + '">했음</button>' +
      '</div>' +
      '<div class="rcard-steps">' + steps + '</div>' +
    '</article>';
  }

  // ── 동작 상세 시트 ──────────────────────
  function faceDiagram() {
    return '<g class="fg">' +
      '<ellipse cx="110" cy="102" rx="56" ry="84"/>' +
      '<path d="M110 20c-16 0-30 6-40 18"/><path d="M110 20c16 0 30 6 40 18"/>' +
      '<path d="M77 94c7-6 16-6 21-1"/><path d="M122 93c5-5 14-5 21 1"/>' +
      '<path d="M84 112c4-4 9-4 12 0-4 4-8 4-12 0z"/><path d="M124 112c4-4 9-4 12 0-4 4-8 4-12 0z"/>' +
      '<path d="M110 116v30"/><path d="M102 150c4 5 12 5 16 0"/>' +
      '<path d="M97 170c9-4 17-4 26 0"/><path d="M97 173c9 6 17 6 26 0"/>' +
      '<path d="M54 100c-7 5-7 20 0 25"/><path d="M166 100c7 5 7 20 0 25"/>' +
    '</g>';
  }
  // 뒤에서 본 머리: 백회(정수리)·태양(옆 관자)·풍지(뒷목)·견정(어깨)
  function headDiagram() {
    return '<g class="fg">' +
      '<path d="M110 16c31 0 54 25 54 58 0 32-23 58-54 58s-54-26-54-58c0-33 23-58 54-58z"/>' +
      '<path d="M56 66c-7 5-7 18 0 23"/><path d="M164 66c7 5 7 18 0 23"/>' +
      '<path d="M90 130v32"/><path d="M130 130v32"/>' +
      '<path d="M90 160c-20 7-34 17-42 30"/><path d="M130 160c20 7 34 17 42 30"/>' +
    '</g>';
  }
  function moveDiagram(m) {
    if (!m.diagram) return '';
    var marks = '', paired = false;
    (m.steps || []).forEach(function (st, i) {
      if (typeof st === 'string') return;
      var pts = st.map || [];
      if (pts.length > 1) paired = true;
      if (!pts.length) return;
      var xy = pts[0];  // 대칭 혈은 한쪽만 찍어 글자가 겹치지 않게
      var bx = xy[0] < 104 ? xy[0] - 17 : (xy[0] > 116 ? xy[0] + 17 : xy[0]);
      var by = xy[0] < 104 || xy[0] > 116 ? xy[1] - 7 : xy[1] - 19;
      marks += '<g class="mark">' +
        '<line x1="' + xy[0] + '" y1="' + xy[1] + '" x2="' + bx + '" y2="' + by + '"/>' +
        '<circle class="dot" cx="' + xy[0] + '" cy="' + xy[1] + '" r="3.2"/>' +
        '<circle class="badge" cx="' + bx + '" cy="' + by + '" r="7.6"/>' +
        '<text x="' + bx + '" y="' + (by + 3) + '">' + (i + 1) + '</text></g>';
    });
    return '<div class="diagram">' +
      '<svg viewBox="0 0 220 200" role="img" aria-label="' + esc(m.name) + ' 지압점 위치 도해">' +
      (m.diagram === 'head' ? headDiagram() : faceDiagram()) + marks +
      '</svg>' +
      (paired ? '<p class="diagram-note">대칭인 혈은 한쪽만 표시했어요. 반대쪽도 똑같이 짚으면 됩니다.</p>' : '') +
      '</div>';
  }

  function renderMoveSheet() {
    var m = moveById(body.openId);
    if (!m) return;
    $('#mvTitle').textContent = m.name;

    var steps = (m.steps || []).map(function (st, i) {
      if (typeof st === 'string') return '<li><span class="mvn">' + (i + 1) + '</span><span class="mvstep">' + esc(st) + '</span></li>';
      return '<li><span class="mvn">' + (i + 1) + '</span><span class="mvstep">' +
        '<b>' + esc(st.n) + '</b>' +
        '<span class="mvat">' + esc(st.at) + '</span>' +
        '<span class="mvdo">' + esc(st.do) + '</span>' +
      '</span></li>';
    }).join('');

    $('#mvBody').innerHTML =
      '<div class="mvhead">' +
        '<span class="mvic"><img src="' + moveIcon(m.id) + '" alt="" width="340" height="340"></span>' +
        '<div class="mvmeta">' +
          '<span class="tag accent">' + esc(m.type || '간단') + '</span>' +
          (m.reps ? '<span class="tag">' + esc(m.reps) + '</span>' : '') +
        '</div>' +
      '</div>' +
      '<p class="mv-good"><b>좋은 데</b>' + esc(m.good) + '</p>' +
      '<p class="mv-tip">' + esc(m.tip) + '</p>' +
      moveDiagram(m) +
      (steps ? '<div class="mvsteps-label">이렇게</div><ol class="mvsteps">' + steps + '</ol>' : '') +
      '<div class="mv-run">' +
        '<button class="btn-primary accent go" data-mdone="1">했음</button>' +
      '</div>';
  }

  function openMoveSheet(id) {
    var m = moveById(id);
    if (!m) return;
    body.openId = id;
    renderMoveSheet();
    openSheet('sheetMove');
    var sc = $('#sheetMove');
    if (sc) sc.scrollTop = 0;
  }

  function finishMove() {
    closeSheets();
    celebrate();
  }

  $('#bodyRandom').addEventListener('click', function () {
    var pool = bodyRandomPool();
    if (!pool.length) return;
    var m = pickRandom(pool, body.openId);
    if (!m) return;
    openMoveSheet(m.id);
  });

  $('#bodySeg').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-f]');
    if (!b) return;
    state.bodyFilter = b.dataset.f;
    save(); renderBody();
  });

  function bodyClick(e) {
    var mv = e.target.closest('[data-move]');
    if (mv) { openMoveSheet(mv.dataset.move); return; }
    var rm = e.target.closest('[data-rmove]');
    if (rm) { openMoveSheet(rm.dataset.rmove); return; }
    var rd = e.target.closest('[data-rdone]');
    if (rd) { celebrate(); return; }
  }
  $('#moveGrid').addEventListener('click', bodyClick);
  $('#routineBox').addEventListener('click', bodyClick);

  $('#sheetMove').addEventListener('click', function (e) {
    if (e.target.closest('[data-mvclose]')) { closeSheets(); return; }
    if (e.target.closest('[data-mdone]')) { finishMove(); return; }
  });

  // ── 산책 ────────────────────────────────
  // 2026-12-02 12:11 상계동 실측값. 실시간 호출이 실패하면 이 값으로 보여 준다.
  var WX = {
    lat: 37.6542,
    lon: 127.0568,
    fallback: { temp: 10, tmax: 13, tmin: 2, code: 3, precip: 54, wind: 4,
                pm10: 41, pm25: 19, at: '2026-12-02 11:00', live: false },
    now: null,
    hours: [],
    updatedAt: 0
  };
  // 앞으로 8시간 시간대별 강수 — 현재 시각 시간대부터
  function wxTakeHours(j) {
    if (!j || !j.hourly || !j.hourly.time || !j.hourly.time.length) return [];
    var times = j.hourly.time;
    var mm = j.hourly.precipitation || [];
    var pp = j.hourly.precipitation_probability || [];
    var wc = j.hourly.weathercode || [];
    var key = (j.current && j.current.time) ? j.current.time.slice(0, 13) : '';
    var start = 0;
    if (key) {
      for (var i = 0; i < times.length; i++) {
        if (times[i].slice(0, 13) >= key) { start = i; break; }
      }
    }
    var out = [];
    for (var k = start; k < times.length && out.length < 8; k++) {
      out.push({
        t: times[k],
        h: parseInt(times[k].slice(11, 13), 10),
        day: times[k].slice(0, 10),
        mm: mm[k] == null ? 0 : Math.max(0, mm[k]),
        p: pp[k] == null ? 0 : pp[k],
        code: wc[k] == null ? 0 : wc[k]
      });
    }
    return out;
  }
  function wxWet(h) {
    return h.mm >= 0.1 || wxIsRain(h.code) || wxIsSnow(h.code);
  }
  function wxClock(h, day0, plusHour) {
    var hr = plusHour ? (h.h + 1) % 24 : h.h;
    var crosses = plusHour && h.h === 23;
    var dayOff = (h.day === day0 ? 0 : 1) + (crosses ? 1 : 0);
    var pre = dayOff === 1 ? '내일 ' : dayOff >= 2 ? '모레 ' : '';
    return pre + hr + '시';
  }
  function wxSummary(hours) {
    if (!hours || !hours.length) return null;
    var day0 = hours[0].day;
    var first = -1;
    for (var i = 0; i < hours.length; i++) { if (wxWet(hours[i])) { first = i; break; } }
    if (first < 0) {
      var mp = 0;
      for (var q = 0; q < hours.length; q++) { if (hours[q].p > mp) mp = hours[q].p; }
      return { kind: 'calm', text: '앞으로 ' + hours.length + '시간 비 소식 없음' + (mp >= 50 ? ' (확률 최대 ' + mp + '%)' : '') };
    }
    var snow = hours[first].mm > 0.1 && wxIsSnow(hours[first].code);
    var label = snow ? '눈' : '비';
    var last = first;
    for (var j = first; j < hours.length; j++) { if (wxWet(hours[j])) last = j; }
    var max = 0;
    for (var m = first; m <= last; m++) { if (hours[m].mm > max) max = hours[m].mm; }
    var startTxt = wxClock(hours[first], day0);
    var endTxt = wxClock(hours[last], day0, true);
    var text = first === 0
      ? '지금 ' + label + ' 와 · ' + endTxt + '까지'
      : startTxt + '부터 ' + label + ' · ' + endTxt + '까지';
    if (max >= 0.1) text += ' (한때 ' + max.toFixed(1) + 'mm)';
    return { kind: snow ? 'snow' : 'rain', text: text, label: label, at: startTxt, max: max };
  }
  function wxHourStrip(hours) {
    if (!hours || !hours.length) return '';
    return '<div class="wx-hour">' + hours.map(function (h, i) {
      var cls = 'hx';
      if (i === 0) cls += ' now';
      if (h.mm >= 0.1 && wxIsSnow(h.code)) cls += ' snow';
      else if (h.mm >= 3) cls += ' heavy';
      else if (h.mm >= 0.1 || wxIsRain(h.code)) cls += ' rain';
      else if (h.p >= 50) cls += ' maybe';
      var mmTxt = h.mm >= 0.1 ? (h.mm >= 10 ? String(Math.round(h.mm)) : h.mm.toFixed(1)) : '–';
      var t = i === 0 ? '지금' : h.h + '시';
      return '<span class="' + cls + '" title="' + esc(t + ' 강수 ' + h.mm.toFixed(1) + 'mm · ' + h.p + '%') + '">' +
        '<span class="hx-h">' + esc(t) + '</span>' +
        '<span class="hx-v">' + esc(mmTxt) + '</span>' +
        '<span class="hx-p">' + h.p + '%</span>' +
        '</span>';
    }).join('') + '</div>';
  }
  function wxLabel(code) {
    if (code === 0) return '맑음';
    if (code === 1) return '대체로 맑음';
    if (code === 2) return '구름 조금';
    if (code === 3) return '흐림';
    if (code === 45 || code === 48) return '안개';
    if (code >= 51 && code <= 57) return '이슬비';
    if (code >= 61 && code <= 67) return '비';
    if (code >= 71 && code <= 77) return '눈';
    if (code >= 80 && code <= 82) return '소나기';
    if (code === 85 || code === 86) return '소낙눈';
    if (code >= 95) return '천둥·번개';
    return '흐림';
  }
  function wxIsRain(code) {
    return (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95;
  }
  function wxIsSnow(code) {
    return (code >= 71 && code <= 77) || code === 85 || code === 86;
  }
  function wxIcon(code) {
    var c = wxIsSnow(code) ? 'snow' : wxIsRain(code) ? 'rain' : code <= 1 ? 'sun' : 'cloud';
    if (c === 'sun') {
      return '<svg class="wx-ic" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="7.5"/><g><path d="M20 4v4.5M20 31.5V36M4 20h4.5M31.5 20H36M8.7 8.7l3.2 3.2M28.1 28.1l3.2 3.2M31.3 8.7l-3.2 3.2M11.9 28.1l-3.2 3.2"/></g></svg>';
    }
    if (c === 'cloud') {
      return '<svg class="wx-ic" viewBox="0 0 40 40" aria-hidden="true"><path d="M12.5 29h16a6.5 6.5 0 0 0 .6-13 9 9 0 0 0-17.2-1.7A7 7 0 0 0 12.5 29z"/></svg>';
    }
    if (c === 'rain') {
      return '<svg class="wx-ic" viewBox="0 0 40 40" aria-hidden="true"><path d="M12.5 24h16a6.5 6.5 0 0 0 .6-13 9 9 0 0 0-17.2-1.7A7 7 0 0 0 12.5 24z"/><path d="M14 28.5l-2 5M21 28.5l-2 5M28 28.5l-2 5"/></svg>';
    }
    return '<svg class="wx-ic" viewBox="0 0 40 40" aria-hidden="true"><path d="M12.5 25h16a6.5 6.5 0 0 0 .6-13 9 9 0 0 0-17.2-1.7A7 7 0 0 0 12.5 25z"/><g class="fl"><path d="M14 30v2M20 31v2M26 30v2M11 34v1M23 35v1M31 34v1"/></g></svg>';
  }
  function pmGrade(v, kind) {
    if (v == null || isNaN(v)) return null;
    if (kind === 'pm25') return v <= 15 ? '좋음' : v <= 35 ? '보통' : v <= 75 ? '나쁨' : '매우 나쁨';
    return v <= 30 ? '좋음' : v <= 80 ? '보통' : v <= 150 ? '나쁨' : '매우 나쁨';
  }
  function wxAir(w) {
    var a = pmGrade(w.pm25, 'pm25'), b = pmGrade(w.pm10, 'pm10');
    var order = { '좋음': 0, '보통': 1, '나쁨': 2, '매우 나쁨': 3 };
    if (!a && !b) return null;
    var g = !a ? b : !b ? a : (order[a] >= order[b] ? a : b);
    return g;
  }
  function wxMood(w) {
    var h = new Date().getHours();
    var rain = wxIsRain(w.code) || w.precip >= 60;
    var snow = wxIsSnow(w.code);
    var clear = !rain && !snow && w.code <= 1;
    var dust = (w.pm10 != null && w.pm10 >= 81) || (w.pm25 != null && w.pm25 >= 36);
    var cold = w.tmin <= 3 || w.temp <= 5;
    var night = h >= 17 || h < 7;
    return { rain: rain, snow: snow, clear: clear, dust: dust, cold: cold, night: night,
             cloudy: !(rain || snow || clear) };
  }
  function wxTip(m, w) {
    if (m.snow) return '눈 소식. 계단·오르막은 빼고 평지나 실내 코스로.';
    if (m.rain) {
      var s = wxSummary(WX.hours);
      return (s && s.kind !== 'calm' ? s.at + '부터 비. 그 전에 돌거나 우산 챙겨.' : '비 올 확률 ' + w.precip + '%. 우산 챙기고 실내나 짧은 마실로.');
    }
    var air = wxAir(w);
    if (m.dust) return '미세먼지 ' + air + '. 야외 코스는 접고 실내 코스로.';
    if (m.cold) return '찬바람 부는 ' + Math.round(w.temp) + '도. 목도리 챙기고 숲이거나 실내 위주로.';
    if (m.clear) return '맑음. 탁 트인 코스가 제일 좋은 날. 해 질 무렵이 딱.';
    return '흐림 ' + Math.round(w.temp) + '도. 짧게 한 바퀴 돌기 좋음.';
  }
  function courseScore(c, m) {
    var weight = { rain: 5, snow: 6, dust: 5, clear: 3, cold: 2, night: 2, cloudy: 1 };
    var s = 0;
    (c.fit || []).forEach(function (k) { if (m[k]) s += weight[k] || 1; });
    (c.noGo || []).forEach(function (k) { if (m[k]) s -= 9; });
    return s;
  }
  function sortedCourses() {
    var m = wxMood(WX.now || WX.fallback);
    return D.courses.map(function (c, i) {
      return { course: c, score: courseScore(c, m), order: i };
    }).sort(function (a, b) {
      return b.score - a.score || a.order - b.order;
    });
  }
  function naverSearch(name) {
    return 'https://map.naver.com/p/search/' + encodeURIComponent(name);
  }
  // 핫플 주요 메뉴·가격 — 한눈에 박히게 짧은 칩으로
  function hotMenu(h) {
    if (!h.menu || !h.menu.length) {
      return h.menuNote ? '<p class="hmenu-none">' + esc(h.menuNote) + '</p>' : '';
    }
    return '<div class="hmenu">' +
      '<span class="hmenu-t">' + esc(h.menuLabel || '주요 메뉴') + '</span>' +
      '<div class="hmenu-grid">' +
        h.menu.map(function (m) {
          return '<span class="hm"><b>' + esc(m.n) + '</b><i>' + esc(m.p) + '</i></span>';
        }).join('') +
      '</div>' +
      (h.menuNote ? '<p class="hmenu-none">' + esc(h.menuNote) + '</p>' : '') +
    '</div>';
  }

  function renderWeather() {
    var box = $('#weatherCard');
    if (!box) return;
    var w = WX.now || WX.fallback;
    var m = wxMood(w);
    var air = wxAir(w);
    var airCls = air === '좋음' ? 'good' : air === '나쁨' ? 'bad' : air === '매우 나쁨' ? 'bad' : 'mid';
    var sum = WX.hours.length ? wxSummary(WX.hours) : null;
    box.innerHTML =
      '<article class="card wx">' +
        '<div class="wx-top">' +
          '<div class="wx-left">' + wxIcon(w.code) +
            '<div><div class="wx-temp">' + Math.round(w.temp) + '<span>°</span></div>' +
            '<div class="wx-cond">' + esc(wxLabel(w.code)) + '</div></div>' +
          '</div>' +
          '<div class="wx-right">' +
            '<span>최고 <b>' + Math.round(w.tmax) + '°</b></span>' +
            '<span>최저 <b>' + Math.round(w.tmin) + '°</b></span>' +
          '</div>' +
        '</div>' +
        '<div class="wx-rows">' +
          '<span><b>강수</b> ' + w.precip + '%</span>' +
          '<span><b>바람</b> ' + Math.round(w.wind) + 'km/h</span>' +
          (air ? '<span class="wx-air"><i class="airdot ' + airCls + '"></i> 미세먼지 ' + esc(air) + '</span>' : '') +
        '</div>' +
        (sum
          ? '<div class="wx-when ' + sum.kind + '"><i></i><span>' + esc(sum.text) + '</span></div>' + wxHourStrip(WX.hours)
          : '<div class="wx-when calm"><i></i><span>시간대별 예보를 못 불러왔어. 위 ↻를 눌러 다시.</span></div>') +
        '<p class="wx-tip">' + esc(wxTip(m, w)) + '</p>' +
        '<p class="wx-src">' + (w.live
          ? '<a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>'
          : '<a href="https://developer.apple.com/weatherkit/data-source-attribution/" target="_blank" rel="noopener">&#xF8FF; Weather</a>') +
          ' · <a href="https://www.airkorea.or.kr/" target="_blank" rel="noopener">AirKorea</a>' +
          ' · ' + (w.live ? '지금' : esc(w.at) + ' 기준') +
        '</p>' +
      '</article>';
  }

  // 코스 8곳 — 2열 타일로 한눈에. 타일을 누르면 상세 시트가 열린다.
  function courseReco(c) {
    var m = wxMood(WX.now || WX.fallback);
    return courseScore(c, m) > 0;
  }
  function renderCourses() {
    var box = $('#courseList');
    if (!box) return;
    var list = sortedCourses();
    var count = $('#courseCount');
    if (count) count.textContent = list.length + '곳';
    box.innerHTML = list.map(function (x, idx) {
      var c = x.course;
      var reco = idx < 3 && x.score > 0;
      var picked = state.lastCourseId === c.id;
      var wtText = c.wtag || (c.tags && c.tags[0]) || '';
      var wtag = wtText ? '<span class="tag wt">' + esc(wtText) + '</span>' : '';
      return '<button type="button" class="ct' + (reco ? ' hero' : '') + (picked ? ' picked' : '') + '"' +
        ' data-course="' + esc(c.id) + '" id="course-' + esc(c.id) + '">' +
        '<span class="ct-top">' + wtag + (reco ? '<span class="tag reco">오늘 추천</span>' : '') + '</span>' +
        '<span class="ct-name">' + esc(c.title) + '</span>' +
        '<span class="ct-meta"><b>' + esc(c.dist || c.distance) + '</b>' +
          (c.feat ? ' <i>·</i> ' + esc(c.feat) : '') + '</span>' +
      '</button>';
    }).join('');
  }

  // 코스 상세 시트 — 경유지·준비 팁·가보기
  function renderCourseSheet(id) {
    var c = null;
    (D.courses || []).forEach(function (x) { if (x.id === id) c = x; });
    if (!c) return;
    var reco = courseReco(c);
    $('#csTitle').textContent = c.title;
    $('#csBody').innerHTML =
      '<div class="cs-tags">' +
        (reco ? '<span class="tag reco">오늘 추천</span>' : '') +
        (c.tags || []).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') +
      '</div>' +
      '<p class="cs-meta">' + esc(c.distance) + '</p>' +
      '<p class="cs-note">' + esc(c.note) + '</p>' +
      '<div class="cs-label">가는 곳 <b>' + c.stops.length + '</b></div>' +
      '<div class="stops">' +
        c.stops.map(function (s, i) {
          return '<div class="stop">' +
            '<div class="stop-name">' + (i + 1) + '. ' + esc(s.name) + '</div>' +
            '<div class="stop-sub">' + esc(s.sub) + '</div>' +
            '<div class="mapbtns"><a class="mapbtn" href="' + naverSearch(s.query) + '" target="_blank" rel="noopener">가보기</a></div>' +
          '</div>';
        }).join('') +
      '</div>' +
      '<button class="btn-outline cs-close" data-csclose>닫기</button>';
    openSheet('sheetCourse');
    var sc = $('#sheetCourse');
    if (sc) sc.scrollTop = 0;
  }

  // 인스타·동네에서 뜨는 가볼 곳·카페·식당 — 코스와 별개로 늘 보여 줌
  var HOT_KINDS = [ { k: 'all', t: '전체' }, { k: 'shop', t: '가볼 곳' }, { k: 'cafe', t: '카페' }, { k: 'food', t: '식당' } ];
  var hotFilter = 'all';
  function renderHot() {
    var box = $('#hotList');
    if (!box) return;
    var list = D.hotplaces || [];
    if (!list.length) { box.innerHTML = ''; return; }
    var counts = { all: list.length, shop: 0, cafe: 0, food: 0 };
    list.forEach(function (h) { if (counts[h.kind] != null) counts[h.kind]++; });
    if (hotFilter !== 'all' && !counts[hotFilter]) hotFilter = 'all';
    var shown = list.filter(function (h) { return hotFilter === 'all' || h.kind === hotFilter; });
    box.innerHTML =
      '<div class="section-head"><h2>인스타에서 핫한 데</h2><span class="count">가볼 곳·카페·식당 ' + list.length + '곳</span></div>' +
      '<div class="hfilter">' +
        HOT_KINDS.map(function (x) {
          return '<button type="button" class="hf' + (hotFilter === x.k ? ' on' : '') + '" data-kind="' + x.k + '">' +
            esc(x.t) + ' <b>' + counts[x.k] + '</b></button>';
        }).join('') +
      '</div>' +
      shown.map(function (h) {
        return '<article class="card hot" data-kind="' + esc(h.kind || '') + '">' +
          (function () {
            var imgs = (h.imgs && h.imgs.length) ? h.imgs : (h.img ? [h.img] : []);
            if (!imgs.length) return '';
            if (imgs.length === 1) {
              return '<span class="hot-photo"><img src="' + esc(imgs[0]) + '" alt="' + esc(h.name) + ' 사진" loading="lazy" decoding="async" onerror="this.closest(\'.hot-photo\').style.display=\'none\'"></span>';
            }
            return '<div class="hgal">' +
              '<div class="hgal-track">' +
                imgs.map(function (src, i) {
                  return '<img src="' + esc(src) + '" alt="' + esc(h.name) + ' 사진 ' + (i + 1) + '" loading="lazy" decoding="async">';
                }).join('') +
              '</div>' +
              '<span class="hgal-n">1/' + imgs.length + '</span>' +
            '</div>';
          })() +
          '<div class="card-top">' +
            '<span class="tag kind ' + esc(h.kind || '') + '">' + esc(hotKindLabel(h.kind)) + '</span>' +
            '<span class="tag">' + esc(h.cat) + '</span>' +
          '</div>' +
          '<h3>' + esc(h.name) + '</h3>' +
          '<p class="hot-addr">' + esc(h.addr) + '</p>' +
          '<p class="hot-note">' + esc(h.note) + '</p>' +
          hotMenu(h) +
          (h.hours ? '<p class="hot-hours">' + esc(h.hours) + '</p>' : '') +
          '<div class="mapbtns"><a class="mapbtn" href="' + naverSearch(h.query) + '" target="_blank" rel="noopener">가보기</a></div>' +
        '</article>';
      }).join('');
    Array.prototype.forEach.call(box.querySelectorAll('.hf'), function (b) {
      b.addEventListener('click', function () {
        hotFilter = b.getAttribute('data-kind') || 'all';
        renderHot();
      });
    });
    // 사진 갤러리 — 쓱 넘기면 1/3 배지가 따라 움직임
    Array.prototype.forEach.call(box.querySelectorAll('.hgal'), function (g) {
      var track = g.querySelector('.hgal-track');
      var badge = g.querySelector('.hgal-n');
      if (!track || !badge) return;
      track.addEventListener('scroll', function () {
        var n = track.children.length;
        var i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth)) + 1;
        i = Math.min(Math.max(i, 1), n);
        var t = i + '/' + n;
        if (badge.textContent !== t) badge.textContent = t;
      }, { passive: true });
    });
  }
  function hotKindLabel(k) {
    for (var i = 0; i < HOT_KINDS.length; i++) { if (HOT_KINDS[i].k === k) return HOT_KINDS[i].t; }
    return '가볼 곳';
  }

  function renderWalk() {
    var sub = $('#walkSub');
    if (sub) sub.textContent = '오늘 날씨 보고, 지금 걸을 만한 코스만 위로 올림.';
    renderWeather();
    renderCourses();
    renderHot();
  }

  function loadWeather(force, done) {
    var base = 'https://api.open-meteo.com/v1/forecast?latitude=' + WX.lat + '&longitude=' + WX.lon +
      '&current=temperature_2m,weather_code,wind_speed_10m' +
      '&hourly=precipitation,precipitation_probability,weathercode' +
      '&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
      '&timezone=Asia%2FSeoul&forecast_days=2' +
      (force ? '&_=' + Date.now() : '');
    function doneWx(j) {
      try {
        var cur = j.current, d = j.daily;
        var near = wxTakeHours(j).slice(0, 8);
        var nearMax = 0;
        for (var n = 0; n < near.length; n++) { if (near[n].p > nearMax) nearMax = near[n].p; }
        WX.now = {
          temp: Math.round(cur.temperature_2m),
          tmax: Math.round(d.temperature_2m_max[0]),
          tmin: Math.round(d.temperature_2m_min[0]),
          code: cur.weather_code,
          precip: near.length ? nearMax : (d.precipitation_probability_max[0] == null ? 0 : d.precipitation_probability_max[0]),
          wind: cur.wind_speed_10m,
          pm10: null, pm25: null, at: '', live: true
        };
        WX.hours = near;
        WX.updatedAt = Date.now();
        renderWeather();
        renderCourses();
        loadAir(force);
        if (done) done(true);
      } catch (e) { if (done) done(false); }
    }
    try {
      var ctrl = window.AbortController ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 8000) : null;
      var opts = { cache: 'no-store' };
      if (ctrl) opts.signal = ctrl.signal;
      fetch(base, opts).then(function (r) {
        return r.json();
      }).then(function (j) {
        if (timer) clearTimeout(timer);
        if (j && j.current) doneWx(j);
        else if (done) done(false);
      }).catch(function () { if (timer) clearTimeout(timer); if (done) done(false); });
    } catch (e) { if (done) done(false); }
  }
  function loadAir(force) {
    var url = 'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=' + WX.lat + '&longitude=' + WX.lon +
      '&current=pm10,pm2_5&timezone=Asia%2FSeoul' +
      (force ? '&_=' + Date.now() : '');
    try {
      fetch(url, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
        if (!WX.now || !j || !j.current) return;
        if (j.current.pm10 != null) WX.now.pm10 = j.current.pm10;
        if (j.current.pm2_5 != null) WX.now.pm25 = j.current.pm2_5;
        renderWeather();
        renderCourses();
      }).catch(function () {});
    } catch (e) {}
  }

  // ── 새로고침 — 지금 시각 기준으로 날씨·강수 다시 ────
  var rfBtn = $('#refreshBtn');
  var rfBusy = false;
  function rfSpin(on) {
    if (!rfBtn) return;
    rfBtn.classList.toggle('spin', !!on);
    rfBtn.disabled = !!on;
  }
  function refreshNow(manual) {
    if (rfBusy) return;
    rfBusy = true;
    rfSpin(true);
    var t0 = Date.now();
    loadWeather(true, function (ok) {
      var wait = Math.max(0, 520 - (Date.now() - t0));
      setTimeout(function () {
        rfBusy = false;
        rfSpin(false);
        if (!manual) return;
        toast(ok ? '지금 기준으로 다시 불러왔어' : '날씨를 못 불러왔어 · 잠시 뒤 ↻ 다시');
        checkBuild(true);
      }, wait);
    });
  }
  if (rfBtn) rfBtn.addEventListener('click', function () { refreshNow(true); });

  // 홈 화면 아이콘이 엉뚱한 예전 판을 여는 경우 — 새 판이 있으면 캐시를 건너뛰고 다시 연다
  function checkBuild(manual) {
    try {
      fetch('index.html?cb=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.text(); })
        .then(function (t) {
          var m = /<meta\s+name="build"\s+content="([^"]+)"/i.exec(t);
          var cur = document.querySelector('meta[name="build"]');
          if (!m || !cur) return;
          var fresh = m[1];
          if (!fresh || fresh === cur.getAttribute('content')) return;
          var tried = 0;
          try { tried = parseInt(sessionStorage.getItem('sidong.buildfix') || '0', 10) || 0; } catch (e) {}
          if (tried >= 2) return;
          try { sessionStorage.setItem('sidong.buildfix', String(tried + 1)); } catch (e) {}
          if (manual) toast('새 판이 있어서 다시 열어');
          setTimeout(function () {
            location.replace(location.pathname + '?b=' + encodeURIComponent(fresh));
          }, manual ? 600 : 0);
        }).catch(function () {});
    } catch (e) {}
  }
  $('#walkRoll').addEventListener('click', function () {
    var list = sortedCourses();
    var pool = list.filter(function (x) { return x.score > 0; });
    if (!pool.length) pool = list;
    var pick = pickRandom(pool.map(function (x) { return x.course; }), state.lastCourseId);
    if (!pick) return;
    state.lastCourseId = pick.id;
    save();
    renderCourses();
    renderCourseSheet(pick.id);
  });

  // 타일 누르면 상세 시트
  var courseBox = $('#courseList');
  if (courseBox) {
    courseBox.addEventListener('click', function (e) {
      var b = e.target.closest('[data-course]');
      if (!b) return;
      renderCourseSheet(b.getAttribute('data-course'));
    });
  }
  var sheetCourse = $('#sheetCourse');
  if (sheetCourse) {
    sheetCourse.addEventListener('click', function (e) {
      if (e.target.closest('[data-csclose]')) closeSheets();
    });
  }

  // ── 시작 ────────────────────────────────
  renderMoods();
  renderMusic();
  renderFav();
  renderBody();
  renderWalk();
  loadWeather();
  setTimeout(function () { checkBuild(false); }, 1500);
})();
