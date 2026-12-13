/* ============================================================================
   WELLCOP LAB · 🏛️ 협회 설립실 (assoc-room.js)  v2.3.3
   부울경 스마트안전돌봄협회(BSCA) 4일 출범 진행판.
   ----------------------------------------------------------------------------
   담는 것: 명칭·출범 방식·단계, 사업 축(관제·출동·설치 + 교육 + 표준화),
            교육 과정 카드, 오늘 결정 3가지, 4일 로드맵 체크, 출범 서식 8종 체크
   담지 않는 것: 발기인·회원 실명, 연락처, 계좌, 사업자번호, 주소
   체크 상태는 이 브라우저(localStorage)에만 저장됩니다.
   ========================================================================== */
(function () {
  'use strict';

  var KEY = 'wellcop.assoc.v1';

  /* 창립총회 = D-Day. 오늘 날짜로 D-4 … D-DAY 를 다시 계산합니다. */
  var FOUNDING = '2026-12-17';

  var ROADMAP = [
    {
      key: 'd4', tag: 'D-4', date: '12/13 (일)', title: '오늘 · 시작',
      tasks: [
        { id: 'd4-name', t: '명칭·규약 확정 (부울경 스마트안전돌봄협회 · BSCA)' },
        { id: 'd4-founders', t: '발기인 5인 후보 정리 (동명대 동창사·협력사)' },
        { id: 'd4-decide', t: '대표님 3대 결정 — 발기인 5명 · 총회 방식 · 회비' },
        { id: 'd4-axis', t: '사업 축 확정 — 관제·출동·설치 + 교육 + 표준화' },
        { id: 'd4-edu', t: '첫 교육 과정 방향 — 요양보호사 「스마트 안전돌봄 실무」' }
      ]
    },
    {
      key: 'd3', tag: 'D-3', date: '12/14 (월)', title: '발기인 모으기',
      tasks: [
        { id: 'd3-call', t: '발기인 5~7명께 전화 — 협회 취지 설명·동의' },
        { id: 'd3-consent', t: '발기인 동의서 받기 (서명·스캔 또는 모바일 PDF)' },
        { id: 'd3-roster', t: '발기인 명부 작성 (성명·소속·직위·서명)' },
        { id: 'd3-meeting', t: '창립총회 일시·장소 확정 (12/17 14:00 김해)' },
        { id: 'd3-targets', t: '회원 모집 대상 20곳 정리' }
      ]
    },
    {
      key: 'd2', tag: 'D-2', date: '12/15 (화)', title: '소집 통지',
      tasks: [
        { id: 'd2-notice', t: '창립총회 소집 통지문 발송 (위임장 2부 포함)' },
        { id: 'd2-receive', t: '통지 도달 확인 — 회신·참석 여부 취합' },
        { id: 'd2-venue', t: '장소(또는 화상 링크)·진행 순서 확정' }
      ]
    },
    {
      key: 'd1', tag: 'D-1', date: '12/16 (수)', title: '점검·리허설',
      tasks: [
        { id: 'd1-forms', t: '서식 8종 최종 점검 (빈칸·날인·쪽번호)' },
        { id: 'd1-rehearse', t: '20분 리허설 — 진행 순서·투표 방식' },
        { id: 'd1-attend', t: '참석자 명부·위임장 취합' },
        { id: 'd1-press', t: '출범 공표 문안·사진 촬영 담당 지정' }
      ]
    },
    {
      key: 'dday', tag: 'D-DAY', date: '12/17 (목) 14:00', title: '창립총회·출범',
      dday: true,
      tasks: [
        { id: 'dday-open', t: '창립총회 개최 (14:00~15:00)' },
        { id: 'dday-rules', t: '규약 의결 — 재적 2/3 이상 찬성' },
        { id: 'dday-officers', t: '임원 선출 — 회장·부회장·이사·감사' },
        { id: 'dday-plan', t: '사업계획·회비 승인' },
        { id: 'dday-publish', t: '출범 공표 (보도자료·SNS·지역 언론)' },
        { id: 'dday-cert', t: '고유번호증 신청 준비 (주사무소 관할 세무서)' }
      ]
    }
  ];

  var FORMS = [
    { id: 'f1', n: '1', name: '규약(정관) 완성본', desc: '명칭·목적·사업·회원·임원·총회·회계·해산 — 제1~37조', when: '총회 의결 · 2~6쪽' },
    { id: 'f2', n: '2', name: '발기인 명부', desc: '발기인 성명·소속·직위·서명', when: 'D-3 · 7쪽' },
    { id: 'f3', n: '3', name: '발기인 동의서', desc: '발기인 1인당 1장', when: 'D-3 · 8쪽' },
    { id: 'f4', n: '4', name: '창립총회 소집 통지문', desc: '통지문 + 위임장 2부', when: 'D-2 · 9~10쪽' },
    { id: 'f5', n: '5', name: '창립총회 안건·의사록', desc: '안건표·의사록·참석자 명부', when: 'D-1 ~ D-Day · 11~12쪽' },
    { id: 'f6', n: '6', name: '회원 가입신청서', desc: '회원 모집 서식·개인정보 동의·이사회 승인란', when: '출범 직후 · 13쪽' },
    { id: 'f7', n: '7', name: '회비 규정', desc: '회비 등급·납부·감면·환불 (가입비 30만·연회비 30만 초안)', when: '총회 승인 · 14쪽' },
    { id: 'f8', n: '8', name: '4일 실행 체크리스트', desc: '일자별 할 일·담당·산출물·준비물', when: '오늘부터 · 15쪽' }
  ];

  var state = load();

  function load() {
    var base = { tasks: {}, forms: {} };
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return base;
      var p = JSON.parse(raw) || {};
      return { tasks: p.tasks || {}, forms: p.forms || {} };
    } catch (e) { return base; }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function startOfToday() {
    var n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  }

  function ddayOf(iso) {
    var p = String(iso).split('-');
    if (p.length !== 3) return null;
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    if (isNaN(d.getTime())) return null;
    return Math.round((d.getTime() - startOfToday().getTime()) / 86400000);
  }

  function ddayText(d) {
    if (d === null) return 'D-?';
    if (d === 0) return 'D-DAY';
    return d > 0 ? 'D-' + d : 'D+' + Math.abs(d);
  }

  /* 로드맵 각 날짜의 D-표시 — 창립총회 날짜에서 역산 */
  function dayDday(key) {
    var base = ddayOf(FOUNDING);
    if (base === null) return null;
    var offset = { d4: 4, d3: 3, d2: 2, d1: 1, dday: 0 }[key];
    return base >= 0 ? base - offset : base - offset;
  }

  function isToday(key) {
    var d = ddayOf(FOUNDING);
    if (d === null) return false;
    var offset = { d4: 4, d3: 3, d2: 2, d1: 1, dday: 0 }[key];
    return d === offset;
  }

  function isPast(key) {
    var d = ddayOf(FOUNDING);
    if (d === null) return false;
    var offset = { d4: 4, d3: 3, d2: 2, d1: 1, dday: 0 }[key];
    return d < offset;
  }

  function allTaskIds() {
    var out = [];
    roadmapSafe().forEach(function (day) {
      day.tasks.forEach(function (t) { out.push(t.id); });
    });
    return out;
  }

  function roadmapSafe() { return ROADMAP || []; }

  function doneTasks() {
    return allTaskIds().filter(function (id) { return !!state.tasks[id]; }).length;
  }

  function formDone() {
    return FORMS.filter(function (f) { return !!state.forms[f.id]; }).length;
  }

  /* ---------------------------------------------------------------- 칩 */
  function renderChips() {
    var d = ddayOf(FOUNDING);
    var dd = $('as-dday');
    if (dd) dd.innerHTML = d === null ? '출범일 <b>확인 필요</b>' :
      (d > 0 ? '창립총회까지 <b>' + ddayText(d) + '</b>' : (d === 0 ? '<b>오늘 창립총회</b>' : '출범 <b>D+' + Math.abs(d) + '</b>'));

    var total = allTaskIds().length;
    var prog = $('as-progress');
    if (prog) prog.innerHTML = '준비 <b>' + doneTasks() + '/' + total + '</b>';

    var chip = $('hdr-assoc');
    if (chip) {
      var label = d === null ? '–' : (d > 0 ? ddayText(d) : (d === 0 ? 'D-DAY' : 'D+' + Math.abs(d)));
      chip.className = 'chip' + (d !== null && d >= 0 && d <= 3 ? ' live' : '');
      chip.innerHTML = '🏛️ 협회 <b>' + label + '</b>';
    }
  }

  /* ---------------------------------------------------------------- 로드맵 */
  function renderRoadmap() {
    var box = $('as-road');
    if (!box) return;
    box.innerHTML = ROADMAP.map(function (day) {
      var done = day.tasks.filter(function (t) { return !!state.tasks[t.id]; }).length;
      var pct = day.tasks.length ? Math.round((done / day.tasks.length) * 100) : 0;
      var cls = 'as-day' + (isToday(day.key) ? ' is-today' : '') + (isPast(day.key) ? ' is-past' : '') + (day.dday ? ' dday' : '');
      return '<div class="' + cls + '" data-day="' + esc(day.key) + '">' +
        '<div class="as-day-head"><span class="as-day-tag">' + esc(day.tag) + '</span>' +
          '<span class="as-day-date">' + esc(day.date) + '</span></div>' +
        '<div class="as-day-title">' + esc(day.title) + '</div>' +
        '<ul class="as-day-tasks">' + day.tasks.map(function (t) {
          var on = !!state.tasks[t.id];
          return '<li><label>' +
            '<input type="checkbox" data-as-task="' + esc(t.id) + '"' + (on ? ' checked' : '') + ' />' +
            '<span class="as-tick" aria-hidden="true">✓</span>' +
            '<span class="as-t">' + esc(t.t) + '</span></label></li>';
        }).join('') + '</ul>' +
        '<div class="as-day-foot"><span>' + done + '/' + day.tasks.length + '</span>' +
          '<span class="as-bar" role="img" aria-label="' + done + '/' + day.tasks.length + ' 완료"><i style="width:' + pct + '%"></i></span></div>' +
        '</div>';
    }).join('');
  }

  /* ---------------------------------------------------------------- 서식 8종 */
  function renderForms() {
    var box = $('as-forms');
    if (!box) return;
    box.innerHTML = FORMS.map(function (f) {
      var on = !!state.forms[f.id];
      return '<div class="as-form">' +
        '<label>' +
          '<input type="checkbox" data-as-form="' + esc(f.id) + '"' + (on ? ' checked' : '') + ' />' +
          '<span class="as-tick" aria-hidden="true">✓</span>' +
          '<span class="as-form-body"><b><em>' + esc(f.n) + '.</em>' + esc(f.name) + '</b>' +
            '<span>' + esc(f.desc) + '</span></span>' +
        '</label>' +
        '<span class="as-form-when">' + esc(f.when) + '</span>' +
        '</div>';
    }).join('');
    var chip = $('as-form-count');
    if (chip) chip.innerHTML = '준비 <b>' + formDone() + '/8</b>';
  }

  function renderAll() {
    renderChips();
    renderRoadmap();
    renderForms();
  }

  /* ---------------------------------------------------------------- 이벤트 */
  function bind() {
    document.addEventListener('change', function (e) {
      var t = e.target;
      if (!t || !t.matches) return;
      if (t.matches('[data-as-task]')) {
        var id = t.getAttribute('data-as-task');
        if (t.checked) state.tasks[id] = true; else delete state.tasks[id];
        save();
        renderAll();
        syncBand();
        document.dispatchEvent(new CustomEvent('wellcop:assoc'));
      } else if (t.matches('[data-as-form]')) {
        var fid = t.getAttribute('data-as-form');
        if (t.checked) state.forms[fid] = true; else delete state.forms[fid];
        save();
        renderForms();
        renderChips();
        syncBand();
        document.dispatchEvent(new CustomEvent('wellcop:assoc'));
      }
    });

    var jump = $('jump-assoc');
    if (jump) jump.addEventListener('click', function () {
      var sec = $('assoc');
      if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    var reset = $('as-reset');
    if (reset) reset.addEventListener('click', function () {
      if (!window.confirm('이 브라우저에 저장한 로드맵·서식 체크를 모두 지울까요?')) return;
      try { localStorage.removeItem(KEY); } catch (e) {}
      state = load();
      renderAll();
      syncBand();
    });
  }

  window.WELLCOP = window.WELLCOP || {};
  window.WELLCOP.assoc = {
    dday: function () { return ddayOf(FOUNDING); },
    progress: function () { return { done: doneTasks(), total: allTaskIds().length, forms: formDone() }; },
    roadmap: function () { return ROADMAP; },
    forms: function () { return FORMS; },
    openRoom: function () {
      var sec = $('assoc');
      if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      renderAll();
    }
  };

  /* 홈 요약 띠(ops-band)의 협회 칸 — submit-room.js 가 그립니다. */
  function syncBand() {
    if (window.WELLCOP && window.WELLCOP.submit && window.WELLCOP.submit.renderBand) {
      window.WELLCOP.submit.renderBand();
    }
  }

  function init() {
    if (!$('assoc')) return;
    bind();
    renderAll();
    syncBand();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
