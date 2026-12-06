/* ============================================================================
   WELLCOP LAB · rodix-room.js
   🧹 RODIX 150 사업실 (v1.9.0)
   - 서면 1번가 효율 비교 (10명×3시간=30인시 vs 3명×1시간=3인시)
   - 글루통 vs RODIX 150 차별화 (528만 원 VAT 포함 · 73kg · 나라장터 26483570)
   - 유튜브 1편 촬영 콘티 체크리스트(localStorage 저장) · 2027 Q1~Q4 로드맵
   외부 라이브러리·CDN 없음. 계좌·개인 연락처·직원 실명은 넣지 않습니다.
   ========================================================================== */
(function () {
  'use strict';

  var D = window.WELLCOP && window.WELLCOP.data;
  var R = D && D.rodix;
  var STORE_KEY = 'rodix.checklist';

  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function store() { return window.WELLCOP && window.WELLCOP.store; }

  function renderHero() {
    var box = el('rx-hero');
    if (!box || !R) return;
    box.innerHTML =
      '<div class="rx-hero-main">' +
        '<span class="rx-badge">' + esc(R.badge) + '</span>' +
        '<h3>' + esc(R.headline) + '</h3>' +
        '<p>' + esc(R.lead) + '</p>' +
      '</div>' +
      '<div class="rx-hero-nums">' +
        '<div class="rx-num"><b>' + esc(R.price) + '</b><span>' + esc(R.priceNote) + '</span></div>' +
        '<div class="rx-num"><b>73kg</b><span>보행식 · 150L</span></div>' +
        '<div class="rx-num"><b>' + esc(R.marketNo) + '</b><span>나라장터 물품식별번호</span></div>' +
        '<a class="rx-tel" href="tel:16614112"><span aria-hidden="true">📞</span><b>' + esc(R.tel) + '</b><small>현장 시연 신청</small></a>' +
      '</div>';
  }

  function renderCompare() {
    var box = el('rx-compare');
    if (!box || !R) return;
    var s = R.scenario;
    var b = s.before, a = s.after;
    box.innerHTML =
      '<div class="rx-card-head"><span aria-hidden="true">📊</span><h3>서면 1번가 효율 비교</h3>' +
        '<span class="rx-chip">' + esc(s.place) + '</span></div>' +
      '<div class="rx-versus">' +
        '<div class="rx-side before">' +
          '<div class="rx-side-label">' + esc(b.label) + '</div>' +
          '<div class="rx-side-calc"><b>' + esc(b.people) + '</b> × <b>' + esc(b.hours) + '</b></div>' +
          '<div class="rx-manhours">' + esc(b.manHours) + '</div>' +
          '<ul>' + b.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' +
        '</div>' +
        '<div class="rx-vs" aria-hidden="true">VS</div>' +
        '<div class="rx-side after">' +
          '<div class="rx-side-label">' + esc(a.label) + '</div>' +
          '<div class="rx-side-calc"><b>' + esc(a.people) + '</b> × <b>' + esc(a.hours) + '</b></div>' +
          '<div class="rx-manhours">' + esc(a.manHours) + '</div>' +
          '<ul>' + a.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' +
        '</div>' +
      '</div>' +
      '<div class="rx-bars" role="img" aria-label="작업량 30인시에서 3인시로 10분의 1">' +
        '<div class="rx-bar-row"><span>기존</span><div class="rx-bar"><i class="before" style="width:100%"></i></div><b>30인시</b></div>' +
        '<div class="rx-bar-row"><span>RODIX</span><div class="rx-bar"><i class="after" style="width:10%"></i></div><b>3인시</b></div>' +
      '</div>' +
      '<div class="rx-saving">' +
        '<div><b>' + esc(s.saving.time) + '</b><span>작업 시간</span></div>' +
        '<div><b>' + esc(s.saving.people) + '</b><span>투입 인원</span></div>' +
        '<div class="hot"><b>' + esc(s.saving.manHours) + '</b><span>실제 노동량(인시)</span></div>' +
      '</div>' +
      '<p class="rx-cost">1회 405,000원 절감 · 주 1회 연 2,106만 원 · <b>장비 528만 원 ' + esc(R.cost.payback) + ' 회수</b>' +
        '<br/><span>' + esc(R.cost.note) + '</span></p>';
  }

  function renderDiff() {
    var box = el('rx-diff');
    if (!box || !R) return;
    var rows = R.compare.map(function (c) {
      return '<tr><th scope="row">' + esc(c.k) + '</th>' +
        '<td class="g">' + esc(c.glutton) + '</td>' +
        '<td class="r">' + esc(c.rodix) + '</td></tr>';
    }).join('');
    box.innerHTML =
      '<div class="rx-card-head"><span aria-hidden="true">⚖️</span><h3>글루통 vs RODIX 150</h3>' +
        '<span class="rx-chip">수입 1대 값 = 6대 이상</span></div>' +
      '<table class="rx-table"><thead><tr><th scope="col">구분</th><th scope="col">유럽 수입 글루통</th><th scope="col">RODIX 150</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table>' +
      '<p class="rx-note">' + esc(R.compareNote) + '</p>' +
      '<div class="rx-specs">' + R.specs.map(function (sp) {
        return '<span class="rx-spec"><b>' + esc(sp.v) + '</b>' + esc(sp.k) + '</span>';
      }).join('') + '</div>';
  }

  function loadChecks() {
    var saved = store() ? store().get(STORE_KEY, null) : null;
    var out = [];
    var n = (R && R.youtube.checklist.length) || 0;
    for (var i = 0; i < n; i++) out.push(!!(saved && saved[i]));
    return out;
  }

  var checks = [];

  function updateProgress() {
    var chip = el('rx-progress');
    if (!chip) return;
    var done = checks.filter(Boolean).length;
    chip.innerHTML = '콘티 체크 <b>' + done + '/' + checks.length + '</b>';
  }

  function renderConti() {
    var box = el('rx-conti');
    if (!box || !R) return;
    var Y = R.youtube;
    checks = loadChecks();

    var scenes = Y.scenes.map(function (sc) {
      return '<li><span class="rx-scene-time">' + esc(sc.time) + '</span>' +
        '<div><b>' + esc(sc.title) + '</b><p>' + esc(sc.line) + '</p>' +
        '<small>' + esc(sc.point) + '</small></div></li>';
    }).join('');

    var shorts = Y.shorts.map(function (s) {
      return '<span class="rx-short"><b>' + esc(s.name) + '</b> ' + esc(s.length) + ' · ' + esc(s.hook) + '</span>';
    }).join('');

    box.innerHTML =
      '<div class="rx-card-head"><span aria-hidden="true">🎬</span><h3>유튜브 1편 촬영 콘티</h3>' +
        '<span class="rx-chip">' + esc(Y.format) + '</span></div>' +
      '<p class="rx-title">' + esc(Y.title) + '</p>' +
      '<p class="rx-meta">' + esc(Y.tone) + ' · ' + esc(Y.place) + '</p>' +
      '<ol class="rx-scenes">' + scenes + '</ol>' +
      '<div class="rx-shorts">' + shorts + '</div>';
  }

  function renderChecklist() {
    var box = el('rx-checkcard');
    if (!box || !R) return;
    var Y = R.youtube;
    var list = Y.checklist.map(function (text, i) {
      return '<li><label><input type="checkbox" data-check="' + i + '"' + (checks[i] ? ' checked' : '') + ' />' +
        '<span>' + esc(text) + '</span></label></li>';
    }).join('');

    box.innerHTML =
      '<div class="rx-card-head"><span aria-hidden="true">✅</span><h3>촬영·편집 체크리스트</h3>' +
        '<span class="rx-chip">누르면 브라우저에 저장</span></div>' +
      '<ul class="rx-check" id="rx-check">' + list + '</ul>';

    box.querySelectorAll('[data-check]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        var i = Number(cb.getAttribute('data-check'));
        checks[i] = cb.checked;
        if (store()) store().set(STORE_KEY, checks);
        updateProgress();
      });
    });
    updateProgress();
  }

  function renderRoad() {
    var box = el('rx-road');
    if (!box || !R) return;
    box.innerHTML =
      '<div class="rx-card-head"><span aria-hidden="true">🗓️</span><h3>2027년 Q1~Q4 로드맵</h3>' +
        '<span class="rx-chip">사전예약 → 관공서 → 예산</span></div>' +
      '<div class="rx-quarters">' + R.roadmap.map(function (q) {
        return '<article class="rx-q"><header><b>' + esc(q.q) + '</b><span>' + esc(q.period) + '</span></header>' +
          '<h4>' + esc(q.goal) + '</h4>' +
          '<p>' + esc(q.content) + '</p>' +
          '<small>' + esc(q.action) + '</small></article>';
      }).join('') + '</div>' +
      '<h4 class="rx-sub">목표 지표 (안)</h4>' +
      '<div class="rx-kpi">' + R.kpi.map(function (k) {
        return '<span><b>' + esc(k.v) + '</b>' + esc(k.k) + '</span>';
      }).join('') + '</div>' +
      '<p class="rx-note">목표치는 1분기 실적을 보고 조정합니다. 문서: ' + esc(R.doc) + '</p>';
  }

  /* 사전예약 현황 — 2027년 3월 출시 전 무료 접수 */
  function renderReserve() {
    var box = el('rx-reserve');
    if (!box || !R || !R.reservation) return;
    var v = R.reservation;
    var rows = (R.channels || []).map(function (c) {
      return '<li><b>' + esc(c.name) + '</b><span class="rx-rev-state">' + esc(c.state) + '</span><small>' + esc(c.detail) + '</small></li>';
    }).join('');
    box.innerHTML =
      '<div class="rx-card-head"><span aria-hidden="true">🔔</span><h3>사전예약 현황</h3>' +
        '<span class="rx-chip">' + esc(R.badge) + '</span></div>' +
      '<div class="rx-rev-grid">' +
        '<div><b>무료 접수</b><span>예약금 없음 · 출시 전 순서대로 연락</span></div>' +
        '<div><b>' + esc((R.sales && R.sales.target) || '월 30대') + '</b><span>판매 목표</span></div>' +
        '<div><b>' + esc((R.sales && R.sales.market) || '') + '</b><span>시장 4분면</span></div>' +
      '</div>' +
      '<p><b>혜택</b> ' + esc(v.benefit) + '</p>' +
      '<p><b>접수 경로</b> ' + esc(v.form) + ' · ' + esc(v.alert) + '</p>' +
      '<p><b>판매 주체</b> ' + esc(R.seller || '') + '</p>' +
      '<h4 class="rx-sub">채널 배포 현황</h4><ul class="rx-rev-list">' + rows + '</ul>' +
      '<div class="rx-rev-links">' +
        '<a class="btn small" href="' + esc(v.page) + '" target="_blank" rel="noopener noreferrer">🧹 소개 페이지 ↗</a>' +
        '<a class="btn small" href="' + esc(v.app) + '" target="_blank" rel="noopener noreferrer">📝 사전예약 앱 ↗</a>' +
        '<a class="btn small ghost" href="' + esc(v.admin) + '" target="_blank" rel="noopener noreferrer">📊 관리자(접수 집계) ↗</a>' +
      '</div>' +
      '<p class="rx-note">접수는 구글 폼 → 응답 시트 「로딕스 150 사전예약」에 쌓이고, 신규 접수는 앱 채팅으로 알림이 옵니다. 이 화면에는 원가·계좌·사업자번호를 넣지 않습니다.</p>';
  }

  function init() {
    if (!R) {
      var sec = el('rodix');
      if (sec) sec.hidden = true;
      return;
    }
    renderHero();
    renderReserve();
    renderCompare();
    renderDiff();
    renderConti();
    renderChecklist();
    renderRoad();

    var jump = el('jump-rodix');
    if (jump) jump.addEventListener('click', function () {
      var sec = el('rodix');
      if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    var world = el('rx-world');
    if (world) world.addEventListener('click', function () {
      if (window.WELLCOP && window.WELLCOP.world && window.WELLCOP.world.focusZone) {
        window.WELLCOP.world.focusZone('rodix');
      }
      var w = el('world');
      if (w) w.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    var reset = el('rx-reset');
    if (reset) reset.addEventListener('click', function () {
      checks = checks.map(function () { return false; });
      if (store()) store().set(STORE_KEY, checks);
      renderChecklist();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
