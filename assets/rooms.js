/* ============================================================================
   WELLCOP LAB · rooms.js
   1) 🗓️ 매일 오전 9:00 전체 회의 및 브리핑 (발표자: 피클)
   2) 🧠 GPT 프로젝트 — ChatGPT에서 운영 중인 업무 프로젝트 영역별 정리
   3) 🎯 2027 만다라트 — 9×9 81칸, 직접 고쳐 localStorage 에 저장
   외부 라이브러리·CDN 없음. 민감정보(금액·계좌·연락처)는 넣지 않습니다.
   ========================================================================== */
(function () {
  'use strict';

  var D = window.WELLCOP && window.WELLCOP.data;
  if (!D) { console.error('[WELLCOP] data.js 를 먼저 불러와야 합니다.'); return; }

  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function store() { return window.WELLCOP.store; }

  /* ====================================================================== 09:00 브리핑 */
  var B = D.briefing || { items: [], actions: [] };

  function renderBriefing() {
    /* 예전 화면이 캐시된 상태(index 는 새것, data 는 옛것)에서 깨진 글자가 보이지 않게
       데이터가 없으면 이 섹션만 감춥니다. */
    if (!D.briefing) {
      var sec = el('briefing');
      if (sec) sec.hidden = true;
      return;
    }
    var now = new Date();
    var minutes = now.getHours() * 60 + now.getMinutes();
    var nine = 9 * 60;
    var started = minutes >= nine;
    var chip = el('brief-next');
    if (chip) {
      chip.textContent = started ? '다음 09:00 · 내일' : '오늘 09:00 까지 ' + Math.max(0, nine - minutes) + '분';
    }
    var clock = el('brief-clock');
    if (clock) clock.setAttribute('aria-label', B.title + ' — 발표자 ' + B.presenter);

    var state = el('brief-state');
    if (state) {
      state.textContent = started
        ? '오늘 09:00 브리핑 · 다음 브리핑은 내일 09:00'
        : '오늘 09:00 전체 회의가 시작됩니다';
      state.className = 'bc-state' + (started ? '' : ' wait');
    }

    var acts = el('brief-actions');
    if (acts) {
      acts.innerHTML = '<li><b>오늘 결정할 3건</b></li>' +
        (B.actions || []).map(function (a, i) {
          return '<li>' + (i + 1) + '. ' + esc(a) + '</li>';
        }).join('');
    }

    var cards = el('brief-cards');
    if (cards) {
      cards.innerHTML = (B.items || []).map(function (it) {
        return '<article class="brief-card">' +
          '<div class="bc-head"><span class="bc-emoji" aria-hidden="true">' + esc(it.emoji) + '</span>' +
          '<span class="bc-title">' + esc(it.title) + '</span>' +
          '<button class="chip" type="button" data-go="' + esc(it.go) + '">' + esc(it.goLabel) + ' ↗</button></div>' +
          '<div class="bc-headline">' + esc(it.headline) + '</div>' +
          '<ul class="bc-points">' + (it.points || []).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' +
          '</article>';
      }).join('');

      cards.querySelectorAll('[data-go]').forEach(function (b) {
        b.addEventListener('click', function () {
          var t = document.getElementById(b.getAttribute('data-go'));
          if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      });
    }

    var board = el('brief-board');
    if (board) {
      board.innerHTML =
        '<div class="bb-head"><span class="bb-emoji" aria-hidden="true">🗓️</span>' +
        '<span class="bb-title">' + esc(B.title) + '</span>' +
        '<span class="bb-round">' + esc(B.round) + ' · 발표자 ' + esc(B.presenter) + ' (' + esc(B.presenterRole) + ')</span></div>' +
        '<p class="bc-headline" style="margin:0 0 12px">' + esc(B.headline) + '</p>' +
        (B.items || []).map(function (it) {
          return '<div class="bb-item"><h4>' + esc(it.emoji + ' ' + it.title) + '</h4>' +
            '<ul>' + (it.points || []).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></div>';
        }).join('') +
        '<div class="bb-actions"><h4>오늘 액션 아이템</h4><ol>' +
        (B.actions || []).map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ol></div>' +
        '<p class="brief-note" style="margin:10px 0 0">※ 금액·계좌·연락처는 이 화면에 넣지 않습니다.</p>';
    }
  }

  function initBriefing() {
    renderBriefing();
    var open = el('brief-open');
    if (open) open.addEventListener('click', function () {
      var board = el('brief-board');
      if (!board) return;
      var hide = !board.classList.contains('hidden');
      board.classList.toggle('hidden', hide);
      open.textContent = hide ? '📋 오늘 브리핑 보드 열기' : '✕ 오늘 브리핑 보드 접기';
      if (!hide) board.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    var room = el('brief-room');
    if (room) room.addEventListener('click', function () {
      if (window.WELLCOP && window.WELLCOP.world && window.WELLCOP.world.focusZone) {
        window.WELLCOP.world.focusZone('brief');
        var w = el('world');
        if (w) w.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        var w2 = el('world');
        if (w2) w2.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });

    var meet = el('brief-meet');
    if (meet) meet.addEventListener('click', function () {
      var btn = el('meeting-btn');
      if (btn) btn.click();
    });
  }

  /* ====================================================================== GPT 프로젝트 */
  function renderGpt() {
    var G = D.gptProjects;
    var grid = el('gpt-grid');
    if (!G) {
      var sec = el('gpt');
      if (sec) sec.hidden = true;
      return;
    }
    if (!grid) return;
    grid.innerHTML = G.groups.map(function (gp) {
      return '<article class="gpt-card" aria-labelledby="gpt-' + esc(gp.id) + '">' +
        '<div class="gpt-head"><span aria-hidden="true">' + esc(gp.emoji) + '</span>' +
        '<h3 id="gpt-' + esc(gp.id) + '">' + esc(gp.title) + '</h3>' +
        '<span class="gpt-count">' + gp.items.length + '</span></div>' +
        '<div class="gpt-chips">' + gp.items.map(function (name) {
          return '<button class="gpt-chip" type="button" data-name="' + esc(name) + '" title="눌러서 프로젝트 이름 복사">' + esc(name) + '</button>';
        }).join('') + '</div></article>';
    }).join('');

    var total = el('gpt-total');
    if (total) {
      var n = G.groups.reduce(function (a, g) { return a + g.items.length; }, 0);
      total.textContent = G.groups.length + '개 영역 · ' + n + '개 프로젝트';
    }

    grid.querySelectorAll('[data-name]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var name = btn.getAttribute('data-name');
        var done = function () {
          btn.classList.add('copied');
          var old = btn.textContent;
          btn.textContent = '복사됨 ✓';
          setTimeout(function () { btn.textContent = old; btn.classList.remove('copied'); }, 1200);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(name).then(done).catch(function () { fallbackCopy(name, done); });
        } else {
          fallbackCopy(name, done);
        }
      });
    });
  }

  function fallbackCopy(text, done) {
    try {
      var t = document.createElement('textarea');
      t.value = text;
      t.setAttribute('readonly', '');
      t.style.position = 'fixed';
      t.style.opacity = '0';
      document.body.appendChild(t);
      t.select();
      document.execCommand('copy');
      document.body.removeChild(t);
      done();
    } catch (e) { /* 복사가 막힌 환경에서는 이름을 그대로 읽을 수 있습니다 */ }
  }

  /* ====================================================================== 만다라트 */
  var M = D.mandala;
  /* 3×3 블록에서 가장자리 8칸 위치 (읽기 순서) */
  var RING = [[0, 0], [0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1], [2, 2]];

  function defaultState() {
    var goals = {};
    (M.goals || []).forEach(function (g) {
      goals[g.id] = g.cells.slice(0, 8);
      while (goals[g.id].length < 8) goals[g.id].push('');
    });
    return { center: M.center, goals: goals };
  }

  function loadState() {
    var base = defaultState();
    var saved = store() ? store().get('mandala', null) : null;
    if (!saved || typeof saved !== 'object') return base;
    if (saved.center) base.center = String(saved.center).slice(0, 40);
    (M.goals || []).forEach(function (g) {
      var arr = saved.goals && saved.goals[g.id];
      if (Array.isArray(arr)) {
        for (var i = 0; i < 8; i++) base.goals[g.id][i] = arr[i] == null ? '' : String(arr[i]).slice(0, 60);
      }
    });
    return base;
  }

  var state = null;

  function itemCount() {
    var n = 0;
    (M.goals || []).forEach(function (g) {
      (state.goals[g.id] || []).forEach(function (s) {
        n += String(s || '').split('\n').filter(function (x) { return x.trim(); }).length;
      });
    });
    return n;
  }

  function updateProgress() {
    var n = itemCount();
    var total = (M.goals || []).length * 8 || 64;
    var b = el('man-count');
    if (b) b.textContent = n + ' / ' + total;
    var fill = el('man-fill');
    if (fill) fill.style.width = Math.min(100, Math.round(n / total * 100)) + '%';
    var note = el('man-rate');
    if (note) note.textContent = '(' + Math.round(n / total * 100) + '%)';
  }

  function cellHtml(goalId, idx, text, cls) {
    return '<div class="m-cell ' + cls + (text ? '' : ' empty') + '"' +
      ' contenteditable="true" role="textbox" aria-multiline="true"' +
      ' data-goal="' + esc(goalId) + '" data-idx="' + idx + '">' + esc(text) + '</div>';
  }

  function blockEdge(r, c) {
    return (c === 2 ? ' blk-r' : '') + (r === 2 ? ' blk-b' : '');
  }

  function renderMandala() {
    var grid = el('man-grid');
    if (!grid || !M) return;
    var goals = M.goals || [];
    var rows = [];
    /* 9×9: 바깥 8블록 = 핵심 목표별 세부 8칸, 가운데 블록 = 최종 목표 + 8대 목표 */
    for (var br = 0; br < 3; br++) {
      for (var r = 0; r < 3; r++) {
        var line = '';
        for (var bc = 0; bc < 3; bc++) {
          var blockIndex = br * 3 + bc;
          var isCenterBlock = (br === 1 && bc === 1);
          for (var c = 0; c < 3; c++) {
            var inRingRow = r !== 1, inRingCol = c !== 1;
            if (isCenterBlock && r === 1 && c === 1) {
              line += '<div class="m-cell center' + blockEdge(r, c) + '" contenteditable="true" role="textbox" data-center="1">' +
                esc(state.center).replace(/\n/g, '<br/>') + '</div>';
              continue;
            }
            if (isCenterBlock) {
              var gi = RING.findIndex(function (p) { return p[0] === r && p[1] === c; });
              var g = goals[gi] || { emoji: '', title: '' };
              line += '<div class="m-cell goal' + blockEdge(r, c) + '" data-goalcell="' + esc(g.id || '') + '" role="note">' +
                esc((g.emoji ? g.emoji + ' ' : '') + (g.title || '')) + '</div>';
              continue;
            }
            var goalIdx = blockIndex < 4 ? blockIndex : blockIndex - 1;
            var goal = goals[goalIdx];
            if (!goal) { line += '<div class="m-cell empty' + blockEdge(r, c) + '"></div>'; continue; }
            if (r === 1 && c === 1) {
              line += '<div class="m-cell goal' + blockEdge(r, c) + '" data-goalcell="' + esc(goal.id) + '" role="note">' +
                esc((goal.emoji ? goal.emoji + ' ' : '') + goal.title) + '</div>';
              continue;
            }
            var subIdx = RING.findIndex(function (p) { return p[0] === r && p[1] === c; });
            line += cellHtml(goal.id, subIdx, state.goals[goal.id][subIdx] || '', (blockIndex % 2 ? 'block-odd' : '') + blockEdge(r, c));
            if (inRingRow && inRingCol) { /* noop */ }
          }
        }
        rows.push(line);
      }
    }
    grid.innerHTML = rows.join('');

    grid.querySelectorAll('[data-goal]').forEach(function (cell) {
      cell.addEventListener('input', function () {
        var gid = cell.getAttribute('data-goal');
        var idx = Number(cell.getAttribute('data-idx'));
        state.goals[gid][idx] = cell.innerText.replace(/\u00a0/g, ' ').trim();
        cell.classList.toggle('empty', !state.goals[gid][idx]);
        save();
      });
      cell.addEventListener('blur', function () {
        cell.innerHTML = esc(state.goals[cell.getAttribute('data-goal')][Number(cell.getAttribute('data-idx'))]).replace(/\n/g, '<br/>');
        updateProgress();
      });
      cell.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); cell.blur(); }
      });
    });
    var center = grid.querySelector('[data-center]');
    if (center) {
      center.addEventListener('input', function () {
        state.center = center.innerText.replace(/\u00a0/g, ' ').trim().slice(0, 40);
        save();
      });
      center.addEventListener('blur', function () {
        center.innerHTML = esc(state.center).replace(/\n/g, '<br/>');
      });
    }
    updateProgress();
  }

  var saveTimer = null;
  function save() {
    if (!store()) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      store().set('mandala', state);
      var s = el('man-saved');
      if (s) {
        s.textContent = '저장됨 · ' + new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
      }
      updateProgress();
    }, 350);
  }

  function initMandala() {
    if (!M) {
      var sec = el('mandala');
      if (sec) sec.hidden = true;
      return;
    }
    state = loadState();
    renderMandala();
    var reset = el('man-reset');
    if (reset) reset.addEventListener('click', function () {
      if (!window.confirm('만다라트를 처음 내용으로 되돌릴까요? 지금 고친 칸은 사라집니다.')) return;
      state = defaultState();
      if (store()) store().set('mandala', state);
      renderMandala();
      var s = el('man-saved');
      if (s) s.textContent = '처음 내용으로 되돌렸습니다';
    });
  }

  function init() {
    initBriefing();
    renderGpt();
    initMandala();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
