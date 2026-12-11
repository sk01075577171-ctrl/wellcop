/* ============================================================================
   WELLCOP LAB · cyworld.js
   - 싸이월드 미니홈피 프레임: TODAY IS / TODAY·TOTAL 카운터 / 미니 프로필 /
     Web Audio 합성 BGM / 미니룸 핫스팟 / 일촌평 방명록
   - 현황판 렌더링: KPI 5개, 프로젝트 카드(필터·검색·상태), 이번 주 타임라인,
     자동화 파이프라인, 프로젝트 상세
   - 12월 크리스마스 눈(canvas) — prefers-reduced-motion이면 그리지 않음
   외부 라이브러리·CDN 없음.
   ========================================================================== */
(function () {
  'use strict';

  var D = window.WELLCOP && window.WELLCOP.data;
  if (!D) { console.error('[WELLCOP] data.js 를 먼저 불러와야 합니다.'); return; }

  /* ------------------------------------------------------------------ util */
  var util = {
    el: function (id) { return document.getElementById(id); },
    esc: function (s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    },
    pad: function (n) { return (n < 10 ? '0' : '') + n; },
    fmtDate: function (d) { return d.getFullYear() + '-' + util.pad(d.getMonth() + 1) + '-' + util.pad(d.getDate()); },
    won: function (n) { return Number(n || 0).toLocaleString('ko-KR'); },
    /* 월요일 시작 주의 월요일 00:00 */
    weekStart: function (base) {
      var d = base ? new Date(base) : new Date();
      d.setHours(0, 0, 0, 0);
      var dow = (d.getDay() + 6) % 7; /* 0=월 */
      d.setDate(d.getDate() - dow);
      return d;
    },
    dayName: ['월', '화', '수', '목', '금', '토', '일'],
    /* 다음 실행 시각 계산 */
    nextRun: function (schedule, from) {
      if (!schedule || schedule.kind === 'always') return null;
      var now = from ? new Date(from) : new Date();
      if (schedule.kind === 'daily') {
        var t = new Date(now.getTime());
        t.setHours(schedule.hour || 0, schedule.minute || 0, 0, 0);
        if (t <= now) t.setDate(t.getDate() + 1);
        return t;
      }
      if (schedule.kind === 'weekly') {
        /* weekday: 1=월 … 7=일 */
        var w = new Date(now.getTime());
        w.setHours(schedule.hour || 0, schedule.minute || 0, 0, 0);
        var target = schedule.weekday || 1;
        var cur = w.getDay() === 0 ? 7 : w.getDay();
        var diff = (target - cur + 7) % 7;
        if (diff === 0 && w <= now) diff = 7;
        w.setDate(w.getDate() + diff);
        return w;
      }
      if (schedule.kind === 'interval') {
        var step = (schedule.hours || 6) * 3600 * 1000;
        return new Date(Math.ceil(now.getTime() / step) * step);
      }
      return null;
    },
    relLabel: function (date) {
      if (!date) return '상시';
      var now = new Date();
      var diff = Math.round((date - now) / 60000);
      var hm = util.pad(date.getHours()) + ':' + util.pad(date.getMinutes());
      var dayDiff = Math.round((new Date(date.getFullYear(), date.getMonth(), date.getDate()) -
        new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
      if (dayDiff === 0) return hm;
      if (dayDiff === 1) return '내일 ' + hm;
      if (dayDiff === -1) return '어제 ' + hm;
      return (date.getMonth() + 1) + '/' + date.getDate() + ' ' + hm;
    },
    dday: function (dateStr) {
      var target = new Date(dateStr + 'T00:00:00');
      var today = new Date(); today.setHours(0, 0, 0, 0);
      var diff = Math.round((target - today) / 86400000);
      return diff;
    }
  };
  window.WELLCOP = window.WELLCOP || {};
  window.WELLCOP.util = util;

  var store = {
    get: function (key, fallback) {
      try {
        var raw = localStorage.getItem('wellcop.' + key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) { return fallback; }
    },
    set: function (key, value) {
      try { localStorage.setItem('wellcop.' + key, JSON.stringify(value)); return true; }
      catch (e) { return false; }
    }
  };
  window.WELLCOP.store = store;

  /* ------------------------------------------------------------------ 카운터 */
  function initCounters() {
    var state = store.get('visits', null);
    var todayKey = util.fmtDate(new Date());
    if (!state) state = { total: 128, today: 0, date: todayKey };
    if (state.date !== todayKey) { state.date = todayKey; state.today = 0; }
    state.today += 1;
    state.total += 1;
    store.set('visits', state);

    var t = util.el('today-counter'), tot = util.el('total-counter');
    if (t) t.textContent = util.pad(state.today);
    if (tot) tot.textContent = String(state.total);

    var d = new Date();
    var ti = util.el('today-is');
    if (ti) ti.textContent = (d.getMonth() + 1) + '.' + util.pad(d.getDate()) + ' ' +
      ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][d.getDay()];

    /* 12월이면 크리스마스 에디션 */
    document.body.classList.toggle('is-christmas', d.getMonth() === 11);
    document.body.classList.toggle('is-january', d.getMonth() === 0);
  }

  /* ------------------------------------------------------------------ 눈 */
  function initSnow() {
    var canvas = util.el('snow-canvas');
    if (!canvas) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { canvas.style.display = 'none'; return; }
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var flakes = [];
    var w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var running = true;

    function resize() {
      w = document.documentElement.clientWidth || window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var target = Math.min(90, Math.max(28, Math.round(w / 16)));
      flakes.length = 0;
      for (var i = 0; i < target; i++) {
        flakes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 0.7 + Math.random() * 2.2,
          vy: 0.18 + Math.random() * 0.55,
          vx: -0.18 + Math.random() * 0.36,
          a: 0.25 + Math.random() * 0.5,
          p: Math.random() * Math.PI * 2
        });
      }
    }

    function frame() {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.p += 0.008;
        f.x += f.vx + Math.sin(f.p) * 0.35;
        f.y += f.vy;
        if (f.y > h + 4) { f.y = -6; f.x = Math.random() * w; }
        if (f.x < -6) f.x = w + 6; else if (f.x > w + 6) f.x = -6;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(246,239,225,' + f.a.toFixed(3) + ')';
        ctx.fill();
      }
      requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener('resize', function () {
      clearTimeout(resize._t);
      resize._t = setTimeout(resize, 180);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { running = false; }
      else if (!running) { running = true; requestAnimationFrame(frame); }
    });
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------ BGM (Web Audio 합성) */
  function initBgm() {
    var wrap = util.el('bgm'), btn = util.el('bgm-btn'), stateEl = util.el('bgm-state');
    var vol = util.el('bgm-volume');
    if (!wrap || !btn) return;

    var ctx = null, master = null, timer = null, playing = false, beat = 0;
    var AudioCtx = window.AudioContext || window.webkitAudioContext;

    /* Am7 – Fmaj7 – Cmaj7 – G6 를 아주 느리게 도는 앰비언트 */
    var chords = [
      [220.00, 261.63, 329.63, 392.00],
      [174.61, 220.00, 261.63, 349.23],
      [130.81, 196.00, 246.94, 329.63],
      [196.00, 246.94, 293.66, 392.00]
    ];
    var melody = [523.25, 587.33, 659.25, 783.99, 880.00, 783.99, 659.25, 587.33];

    function ensure() {
      if (!AudioCtx) return false;
      if (!ctx) {
        ctx = new AudioCtx();
        master = ctx.createGain();
        master.gain.value = 0.0001;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }

    function pad(chord, when, dur) {
      chord.forEach(function (freq, i) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.value = freq;
        osc.detune.value = (i - 1.5) * 4;
        gain.gain.setValueAtTime(0.0001, when);
        gain.gain.exponentialRampToValueAtTime(0.055 / (i + 1.2), when + dur * 0.32);
        gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
        osc.connect(gain); gain.connect(master);
        osc.start(when); osc.stop(when + dur + 0.05);
      });
    }

    function bell(freq, when) {
      if (beat % 2 !== 1) return;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(0.05, when + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + 1.6);
      osc.connect(gain); gain.connect(master);
      osc.start(when); osc.stop(when + 1.7);
    }

    function schedule() {
      if (!ctx || !playing) return;
      var now = ctx.currentTime + 0.05;
      var dur = 5.6;
      pad(chords[beat % chords.length], now, dur);
      bell(melody[beat % melody.length], now + 0.6);
      bell(melody[(beat + 3) % melody.length] / 2, now + 2.4);
      beat += 1;
    }

    function setVolume() {
      if (!master || !ctx) return;
      var v = Number(vol && vol.value || 38) / 100;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(Math.max(0.0001, v * 0.55), ctx.currentTime, 0.3);
    }

    function start() {
      if (!ensure()) {
        stateEl.textContent = '미지원';
        btn.disabled = true;
        return;
      }
      playing = true;
      wrap.classList.add('playing');
      btn.textContent = '■ 정지';
      btn.setAttribute('aria-pressed', 'true');
      stateEl.textContent = 'ON';
      setVolume();
      schedule();
      timer = setInterval(schedule, 5600);
    }

    function stop() {
      playing = false;
      wrap.classList.remove('playing');
      btn.textContent = '▶ 재생';
      btn.setAttribute('aria-pressed', 'false');
      stateEl.textContent = 'OFF';
      if (timer) { clearInterval(timer); timer = null; }
      if (master && ctx) master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.25);
    }

    btn.addEventListener('click', function () { if (playing) stop(); else start(); });
    if (vol) vol.addEventListener('input', setVolume);
  }

  /* ------------------------------------------------------------------ 방명록 */
  function renderGuestbook() {
    var list = util.el('guestbook-list');
    if (!list) return;
    var extra = store.get('guestbook', []);
    var all = extra.concat(D.guestbook);
    list.innerHTML = all.slice(0, 5).map(function (g) {
      return '<div class="gb-item"><div class="gb-meta">' +
        '<span class="gb-name">' + util.esc(g.name) + '</span>' +
        '<span>' + util.esc(g.date || '') + '</span>' +
        (g.mood ? '<span>' + util.esc(g.mood) + '</span>' : '') +
        '</div><div class="gb-text">' + util.esc(g.text) + '</div></div>';
    }).join('');
  }

  function initGuestbook() {
    var form = util.el('guestbook-form');
    renderGuestbook();
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = (util.el('gb-name').value || '').trim();
      var text = (util.el('gb-text').value || '').trim();
      if (!text) { util.el('gb-text').focus(); return; }
      var extra = store.get('guestbook', []);
      var d = new Date();
      extra.unshift({
        name: name || '익명', mark: '', text: text.slice(0, 90), mood: '✍️',
        date: util.fmtDate(d)
      });
      store.set('guestbook', extra.slice(0, 20));
      util.el('gb-text').value = '';
      renderGuestbook();
    });
  }

  /* ------------------------------------------------------------------ KPI */
  function counts() {
    var c = { 진행중: 0, 대기: 0, 예정: 0, 완료: 0, total: D.projects.length };
    D.projects.forEach(function (p) { c[p.status] = (c[p.status] || 0) + 1; });
    return c;
  }

  function renderKpi() {
    var grid = util.el('kpi-grid');
    if (!grid) return;
    var c = counts();
    var week = D.week.items.length;
    var autoLive = D.automations.filter(function (a) { return a.status === '가동'; }).length;
    var cards = [
      { label: '진행 중 프로젝트', value: c['진행중'], note: '전체 ' + c.total + '건 중', cls: '' },
      { label: '이번 주 일정', value: week, note: '반복 루틴 포함', cls: 'gold' },
      { label: '가동 중 자동화', value: autoLive, note: '전체 ' + D.automations.length + '개 파이프라인', cls: '' },
      { label: '대기·심사', value: c['대기'], note: '결과·회신 기다리는 중', cls: 'accent' },
      { label: '완료', value: c['완료'], note: '최근 30일 마감 기준', cls: '' }
    ];
    grid.innerHTML = cards.map(function (k) {
      return '<div class="kpi ' + k.cls + '">' +
        '<div class="k-label">' + k.label + '</div>' +
        '<div class="k-value">' + k.value + '<small>건</small></div>' +
        '<div class="k-note">' + k.note + '</div></div>';
    }).join('');
  }

  /* ------------------------------------------------------------------ 프로젝트 */
  var filter = { cat: 'all', status: 'all', q: '' };

  function catById(id) {
    for (var i = 0; i < D.categories.length; i++) if (D.categories[i].id === id) return D.categories[i];
    return { name: id, short: id, color: '#d9b26a', emoji: '•' };
  }

  function renderFilterTabs() {
    var tabs = util.el('filter-tabs');
    if (!tabs) return;
    var c = counts();
    var html = '<button class="tab" role="tab" data-cat="all" aria-selected="' + (filter.cat === 'all') + '">전체<span class="count">' + c.total + '</span></button>';
    D.categories.forEach(function (cat) {
      var n = D.projects.filter(function (p) { return p.cat === cat.id; }).length;
      html += '<button class="tab" role="tab" data-cat="' + cat.id + '" aria-selected="' + (filter.cat === cat.id) + '">' +
        cat.emoji + ' ' + cat.short + '<span class="count">' + n + '</span></button>';
    });
    tabs.innerHTML = html;
    tabs.querySelectorAll('.tab').forEach(function (b) {
      b.addEventListener('click', function () {
        filter.cat = b.getAttribute('data-cat');
        renderFilterTabs(); renderProjects();
      });
    });
  }

  function renderStatusFilter() {
    var box = util.el('status-filter');
    if (!box) return;
    var list = ['all', '진행중', '대기', '예정', '완료'];
    box.innerHTML = list.map(function (s) {
      return '<button class="sf" type="button" data-status="' + s + '" aria-pressed="' + (filter.status === s) + '">' +
        (s === 'all' ? '상태 전체' : s) + '</button>';
    }).join('');
    box.querySelectorAll('.sf').forEach(function (b) {
      b.addEventListener('click', function () {
        filter.status = b.getAttribute('data-status');
        renderStatusFilter(); renderProjects();
      });
    });
  }

  function filtered() {
    var q = filter.q.trim().toLowerCase();
    return D.projects.filter(function (p) {
      if (filter.cat !== 'all' && p.cat !== filter.cat) return false;
      if (filter.status !== 'all' && p.status !== filter.status) return false;
      if (!q) return true;
      var hay = [p.title, p.client, p.summary, (p.tags || []).join(' '), p.owner].join(' ').toLowerCase();
      return hay.indexOf(q) !== -1;
    });
  }

  function projectCard(p) {
    var cat = catById(p.cat);
    var dday = p.due && /^\d{4}-\d{2}-\d{2}$/.test(p.due) ? util.dday(p.due) : null;
    var dueLabel = p.due === '상시' || !p.due ? '상시' :
      (dday === null ? p.due : (dday >= 0 ? 'D-' + dday : 'D+' + Math.abs(dday)) + ' · ' + p.due.slice(5).replace('-', '/'));
    var people = (p.people || []).map(function (w) { return '<span class="who">' + util.esc(w) + '</span>'; }).join('');
    var tags = (p.tags || []).map(function (t) { return '<span class="tag">#' + util.esc(t) + '</span>'; }).join(' ');
    return '<button class="p-card" type="button" data-project="' + util.esc(p.id) + '" aria-label="' + util.esc(p.title) + ' 상세 보기">' +
      '<div class="p-top"><span class="p-cat" style="color:' + cat.color + '">' + cat.emoji + ' ' + util.esc(cat.short) + '</span>' +
      '<span class="badge ' + util.esc(p.status) + '">' + util.esc(p.status) + '</span></div>' +
      '<h3 class="p-title">' + util.esc(p.title) + '</h3>' +
      '<div class="p-client">' + util.esc(p.client) + '</div>' +
      '<p class="p-summary">' + util.esc(p.summary) + '</p>' +
      '<div class="p-progress" role="img" aria-label="진행률 ' + p.progress + '%"><i style="width:' + p.progress + '%"></i></div>' +
      '<div class="p-meta"><span>' + p.progress + '% · ' + util.esc(p.owner) + '</span><span>' + util.esc(dueLabel) + '</span></div>' +
      '<div class="p-people">' + people + '</div>' +
      '<div class="p-next"><b>다음</b>' + util.esc(p.next) + '</div>' +
      '<div class="p-tags">' + tags + '</div>' +
      '</button>';
  }

  /* ------------------------------------------------------------ 공무 · 폐기물 처리 순서 */
  function renderFieldProc() {
    var box = util.el('field-proc');
    if (!box || !D.fieldProc) return;
    var g = D.fieldProc;
    var labels = { done: '완료', check: '확인 필요', todo: '예정' };
    var steps = (g.steps || []).map(function (s) {
      var st = s.state || 'todo';
      return '<li class="proc-step ' + util.esc(st) + '">' +
        '<span class="proc-no">' + util.esc(String(s.no)) + '단계</span>' +
        '<b class="proc-t">' + util.esc(s.title) + '</b>' +
        '<span class="proc-d">' + util.esc(s.desc) + '</span>' +
        '<span class="proc-state">' + (labels[st] || '예정') + '</span>' +
        '</li>';
    }).join('');
    box.innerHTML =
      '<details class="proc-guide" open>' +
        '<summary>' +
          '<span class="pg-emoji" aria-hidden="true">♻️</span>' +
          '<span class="pg-title">' + util.esc(g.title) + '</span>' +
          '<span class="pg-chip">공무 업무</span>' +
          '<span class="pg-hint" aria-hidden="true">▾</span>' +
        '</summary>' +
        '<div class="proc-body">' +
          '<p class="proc-lead">' + util.esc(g.sub || '') + '</p>' +
          '<ol class="proc-steps">' + steps + '</ol>' +
          (g.note ? '<p class="proc-note">' + util.esc(g.note) + '</p>' : '') +
        '</div>' +
      '</details>';
  }

  function renderProjects() {
    var grid = util.el('project-grid');
    if (!grid) return;
    var list = filtered();
    grid.innerHTML = list.length ? list.map(projectCard).join('') :
      '<div class="empty">조건에 맞는 프로젝트가 없습니다. 필터를 풀어 보세요.</div>';
    var cnt = util.el('project-count');
    if (cnt) cnt.textContent = list.length + ' / ' + D.projects.length + '건';
    grid.querySelectorAll('.p-card').forEach(function (b) {
      b.addEventListener('click', function () { openDetail(b.getAttribute('data-project')); });
    });
  }

  function initSearch() {
    var input = util.el('project-search');
    if (!input) return;
    var t;
    input.addEventListener('input', function () {
      clearTimeout(t);
      t = setTimeout(function () { filter.q = input.value; renderProjects(); }, 140);
    });
  }

  /* ------------------------------------------------------------ 2027 전략 카드 (공용) */
  /* 결과물 보기·프로젝트 상세 모달에서 함께 쓰는 카드 조각.
     다크 에메랄드 바탕 + 골드 테두리로 다른 화면과 톤을 맞춥니다. */
  function wgSection(cls, head, inner) {
    return '<section class="wg-sec ' + cls + '"><h4 class="wg-sec-h">' + head + '</h4>' + inner + '</section>';
  }

  function wgProposal(pr) {
    if (!pr) return '';
    return wgSection('wg-proposal', '💡 구체적 제안 &amp; 방향성',
      '<p class="wg-title">' + util.esc(pr.title || '') + '</p>' +
      (pr.direction ? '<p>' + util.esc(pr.direction) + '</p>' : '') +
      ((pr.actions && pr.actions.length) ? '<ol class="wg-acts">' +
        pr.actions.map(function (a) { return '<li>' + util.esc(a) + '</li>'; }).join('') + '</ol>' : ''));
  }

  function wgTrend(tr) {
    if (!tr) return '';
    return wgSection('wg-trend', '📈 시장 트렌드 반영',
      '<p class="wg-title">' + util.esc(tr.title || '') + '</p>' +
      ((tr.points && tr.points.length) ? '<ul class="wg-pts">' +
        tr.points.map(function (p) { return '<li>' + util.esc(p) + '</li>'; }).join('') + '</ul>' : ''));
  }

  function wgMoney(m) {
    if (!m) return '';
    var out = '<p class="wg-title">' + util.esc(m.modelName || '') +
      (m.isBusiness ? ' <span class="wg-chip">사업</span>' : ' <span class="wg-tag">간접</span>') + '</p>';
    if (m.packages && m.packages.length) {
      out += '<div class="wg-pkg">' + m.packages.map(function (pk) {
        return '<div><b>' + util.esc(pk.name || '') + '</b>' +
          '<span>' + util.esc(pk.price || '') + '</span>' +
          (pk.desc ? '<small>' + util.esc(pk.desc) + '</small>' : '') + '</div>';
      }).join('') + '</div>';
    }
    if (m.pricing) out += '<p style="margin-top:7px">' + util.esc(m.pricing) + '</p>';
    if (m.target2027) out += '<div class="wg-target">2027 목표 · ' + util.esc(m.target2027) + '</div>';
    return wgSection('wg-money', '💰 수익화 기획', out);
  }

  /* 🤖 버튼 → 09 비서에게 지시 입력창을 채우고 그 자리로 이동합니다. */
  function instructBot(owner, title, modal) {
    var input = util.el('chat-input');
    var target = util.el('inbox-target');
    if (input) {
      input.value = '[' + (owner || '다온') + '] ' + title + ' — 이 기획대로 실행 계획을 세우고 첫 액션부터 진행해 줘.';
    }
    if (target) {
      for (var i = 0; i < target.options.length; i++) {
        if (target.options[i].value === owner) { target.value = owner; break; }
      }
    }
    if (modal) modal.classList.remove('show');
    var chat = util.el('assistant');
    if (chat) chat.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (input) setTimeout(function () {
      try { input.focus(); input.setSelectionRange(input.value.length, input.value.length); } catch (e) {}
    }, 380);
  }

  function ctaButton(label, owner, title, modal) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn primary wg-cta';
    b.textContent = label;
    b.addEventListener('click', function () { instructBot(owner, title, modal); });
    return b;
  }

  /* ------------------------------------------------------------------ 상세 */
  function openDetail(id) {
    var p = null;
    D.projects.forEach(function (x) { if (x.id === id) p = x; });
    if (!p) return;
    var modal = util.el('detail-modal');
    var cat = catById(p.cat);
    util.el('detail-title').textContent = p.title;
    util.el('detail-sub').textContent = cat.emoji + ' ' + cat.name + ' · ' + p.client + ' · ' + p.status + ' · ' + p.progress + '%';
    var tasks = (p.tasks || []).map(function (t) {
      return '<li>' + (t.done ? '✅ ' : '⬜ ') + util.esc(t.t) + '</li>';
    }).join('');
    var people = (p.people || []).join(' · ');
    var body = util.el('detail-body');
    body.innerHTML =
      '<p>' + util.esc(p.summary) + '</p>' +
      '<h5>체크리스트</h5><ul>' + tasks + '</ul>' +
      '<h5>다음 할 일</h5><p>' + util.esc(p.next) + '</p>' +
      '<h5>담당</h5><p>' + util.esc(people || '-') + '</p>' +
      '<h5>기간</h5><p>' + util.esc(p.due || '-') + ' · 최근 업데이트 ' + util.esc(p.updated || '-') + '</p>' +
      '<h5>태그</h5><p>' + util.esc((p.tags || []).join(' · ')) + '</p>' +
      wgProposal(p.proposal) + wgMoney(p.monetization);
    if (p.proposal || p.monetization) {
      body.appendChild(ctaButton('🤖 이 사업 기획으로 봇에게 지시하기', '다온',
        (p.proposal && p.proposal.title) || p.title, modal));
    }
    modal.classList.add('show');
    var close = util.el('detail-close');
    close.focus();
  }

  function initModals() {
    var detail = util.el('detail-modal');
    if (detail) {
      util.el('detail-close').addEventListener('click', function () { detail.classList.remove('show'); });
      detail.addEventListener('click', function (e) { if (e.target === detail) detail.classList.remove('show'); });
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal.show').forEach(function (m) { m.classList.remove('show'); });
      }
    });
  }

  /* ------------------------------------------------------------------ 이번 주 */
  function renderWeek() {
    var grid = util.el('week-grid');
    if (!grid) return;
    var start = util.weekStart(new Date());
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var html = '';
    for (var i = 0; i < 7; i++) {
      var d = new Date(start.getTime()); d.setDate(start.getDate() + i);
      var isToday = d.getTime() === today.getTime();
      var items = D.week.items.filter(function (x) { return x.dow === i; })
        .sort(function (a, b) { return a.time.localeCompare(b.time); });
      html += '<div class="day' + (isToday ? ' today' : '') + '">' +
        '<div class="day-head"><span>' + util.dayName[i] + '</span><b>' + (d.getMonth() + 1) + '/' + d.getDate() + '</b></div>' +
        (items.length ? items.map(function (it) {
          return '<div class="ev cat-' + util.esc(it.cat) + '"><time>' + util.esc(it.time) + '</time>' + util.esc(it.title) +
            '<span class="tag"> · ' + util.esc(it.tag) + '</span></div>';
        }).join('') : '<div class="ev" style="border-color:transparent;color:rgba(246,239,225,.3)">비어 있음</div>') +
        '</div>';
    }
    grid.innerHTML = html;

    var end = new Date(start.getTime()); end.setDate(start.getDate() + 6);
    var range = util.el('week-range');
    if (range) range.textContent = (start.getMonth() + 1) + '/' + start.getDate() + ' – ' + (end.getMonth() + 1) + '/' + end.getDate();

    /* 마감 */
    var dl = util.el('deadline-list');
    if (dl) {
      var rows = D.week.deadlines.map(function (x) {
        return { x: x, d: util.dday(x.date) };
      }).filter(function (o) { return o.d >= -1; }).sort(function (a, b) { return a.d - b.d; }).slice(0, 5);
      dl.innerHTML = rows.length ? rows.map(function (o) {
        return '<div class="deadline' + (o.d <= 3 ? ' soon' : '') + '">' +
          '<div class="d-day">' + (o.d === 0 ? 'D-DAY' : (o.d > 0 ? 'D-' + o.d : 'D+' + Math.abs(o.d))) +
          '<small>' + o.x.date.slice(5).replace('-', '/') + '</small></div>' +
          '<div class="d-title">' + util.esc(o.x.title) + '</div></div>';
      }).join('') : '<div class="section-desc">예정된 마감이 없습니다.</div>';
    }
  }

  /* ------------------------------------------------------------------ 자동화 */
  function renderAutomations() {
    var grid = util.el('automation-grid');
    if (!grid) return;
    grid.innerHTML = D.automations.map(function (a) {
      var next = util.nextRun(a.schedule);
      var outputs = (a.outputs || []).slice(0, 3).map(function (o) {
        return '<li><b>' + util.esc(o.label) + '</b><span>' + util.esc(o.detail) + '</span></li>';
      }).join('');
      return '<article class="auto">' +
        '<div class="auto-head"><div class="auto-emoji" aria-hidden="true">' + a.emoji + '</div>' +
        '<div><div class="auto-name">' + util.esc(a.name) + '</div>' +
        '<div class="auto-sched">' + util.esc(a.schedule.label) + ' · 다음 ' + util.esc(util.relLabel(next)) + '</div></div>' +
        '<span class="auto-state ' + util.esc(a.status) + '">' + util.esc(a.status) + '</span></div>' +
        '<p class="auto-desc">' + util.esc(a.desc) + '</p>' +
        '<div class="auto-metric">' + util.esc(a.metric) + '</div>' +
        '<ul class="auto-outputs">' + outputs + '</ul>' +
        '<button class="btn small auto-result" type="button" data-result="' + util.esc(a.id) + '">결과물 보기</button>' +
        '</article>';
    }).join('');

    grid.querySelectorAll('[data-result]').forEach(function (b) {
      b.addEventListener('click', function () { openResult(b.getAttribute('data-result')); });
    });

    var live = util.el('auto-live');
    if (live) live.textContent = D.automations.filter(function (a) { return a.status === '가동'; }).length;
  }

  function openResult(id) {
    var a = null;
    D.automations.forEach(function (x) { if (x.id === id) a = x; });
    if (!a) return;
    var modal = util.el('detail-modal');
    util.el('detail-title').textContent = a.emoji + ' ' + a.name;
    util.el('detail-sub').textContent = a.schedule.label + ' · 담당 ' + a.owner + ' · ' + a.status;

    var outs = (a.outputs || []).map(function (o) {
      return '<li><span class="wg-chip">' + util.esc(o.label) + '</span><span>' + util.esc(o.detail) + '</span></li>';
    }).join('');
    var meta = '<p class="wg-meta">결과물 위치 · ' + util.esc(a.link || '-') +
      ' · 다음 실행 ' + util.esc(util.relLabel(util.nextRun(a.schedule))) + '</p>';

    var body = util.el('detail-body');
    body.innerHTML =
      '<p>' + util.esc(a.desc) + '</p>' +
      wgSection('wg-out-sec', '🗂 최근 성과 · 산출물',
        '<ul class="wg-out">' + outs + '</ul>' + meta) +
      wgProposal(a.proposal) + wgTrend(a.trend) + wgMoney(a.monetization);

    var planTitle = (a.proposal && a.proposal.title) || a.name;
    body.appendChild(ctaButton('🤖 이 기획으로 봇에게 지시하기', a.owner, planTitle, modal));

    modal.classList.add('show');
  }

  /* ------------------------------------------------------------------ 오늘의 한 줄 + 헤더 */
  function renderToday() {
    var list = util.el('today-list');
    var today = new Date();
    var dow = (today.getDay() + 6) % 7;
    var items = D.week.items.filter(function (x) { return x.dow === dow; })
      .sort(function (a, b) { return a.time.localeCompare(b.time); });
    var pending = D.projects.filter(function (p) { return p.status === '진행중'; })
      .sort(function (a, b) { return b.progress - a.progress; }).slice(0, 2);

    if (list) {
      var html = items.slice(0, 4).map(function (it) {
        return '<li><time>' + util.esc(it.time) + '</time><span>' + util.esc(it.title) + '</span></li>';
      }).join('');
      html += pending.map(function (p) {
        return '<li><time>다음</time><span>' + util.esc(p.next) + '</span></li>';
      }).join('');
      list.innerHTML = html || '<li><time>—</time><span>오늘은 비어 있습니다. 한 걸음 쉬어 가세요.</span></li>';
    }

    var hdrToday = util.el('hdr-today');
    if (hdrToday) hdrToday.innerHTML = '오늘 <b>' + items.length + '건</b>';
    var hdrNext = util.el('hdr-next');
    if (hdrNext) hdrNext.textContent = '자동화 ' + D.automations.filter(function (a) { return a.status === '가동'; }).length + '개 가동';

    var soon = D.week.deadlines.map(function (x) { return util.dday(x.date); }).filter(function (d) { return d >= 0; });
    var min = soon.length ? Math.min.apply(null, soon) : null;
    var hdrD = util.el('hdr-dday');
    if (hdrD) hdrD.innerHTML = '마감 <b>' + (min === null ? '—' : (min === 0 ? 'D-DAY' : 'D-' + min)) + '</b>';

    var pf = util.el('p-followers');
    if (pf && D.profile.followers) pf.textContent = util.won(D.profile.followers.now);
    var pp = util.el('p-progress');
    if (pp) pp.textContent = counts()['진행중'] + '';

    var pm = util.el('print-meta');
    if (pm) pm.textContent = '출력 ' + util.fmtDate(new Date()) + ' · ' + D.meta.subtitle;
    var fb = util.el('footer-built');
    if (fb) fb.textContent = D.meta.title + ' v' + D.meta.version + ' · ' + D.meta.season + ' · 데이터 기준 ' + D.meta.updated;
  }

  /* ------------------------------------------------------------------ 대표실 빠른 링크 */
  /* 프로필 카드에 D.links 의 바로가기를 그린다. 새 탭으로 연다.
     미니룸 안에는 같은 링크를 다시 그리지 않는다 — 화면에 공사일정이 두 개로 보이지 않게
     바로가기는 프로필 카드 한 곳만 쓴다. */
  function renderLinks() {
    var links = D.links || [];
    if (!links.length) return;

    var box = util.el('profile-links');
    if (box) {
      box.innerHTML = links.map(function (l) {
        return '<a class="link-btn" href="' + util.esc(l.url) + '" target="_blank" rel="noopener noreferrer"' +
          ' title="' + util.esc(l.label) + ' — 새 탭에서 열기">' +
          '<span class="ico" aria-hidden="true">' + util.esc(l.emoji) + '</span>' +
          '<span class="txt">' + util.esc(l.label) +
          (l.desc ? '<small>' + util.esc(l.desc) + '</small>' : '') + '</span>' +
          '<span class="out" aria-hidden="true">↗</span></a>';
      }).join('');
    }
  }

  /* ------------------------------------------------------------------ 핫스팟/인쇄 */
  function initHotspots() {
    document.querySelectorAll('.hotspot').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-target');
        var target = util.el(id);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
    var pb = util.el('print-btn');
    if (pb) pb.addEventListener('click', function () { window.print(); });
    var jw = util.el('jump-world');
    if (jw) jw.addEventListener('click', function () {
      var w = util.el('world'); if (w) w.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    [['jump-gpt', 'gpt'], ['jump-mandala', 'mandala']].forEach(function (pair) {
      var b = util.el(pair[0]);
      if (b) b.addEventListener('click', function () {
        var t = util.el(pair[1]);
        if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  /* ------------------------------------------------------------------ init */
  function init() {
    initCounters();
    initSnow();
    initBgm();
    initGuestbook();
    renderKpi();
    renderFilterTabs();
    renderStatusFilter();
    initSearch();
    renderFieldProc();
    renderProjects();
    renderWeek();
    renderAutomations();
    renderToday();
    renderLinks();
    initHotspots();
    initModals();
    window.WELLCOP.render = {
      kpi: renderKpi, projects: renderProjects, week: renderWeek,
      automations: renderAutomations, detail: openDetail, counts: counts
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
