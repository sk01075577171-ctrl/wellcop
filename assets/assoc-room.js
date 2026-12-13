/* ============================================================================
   WELLCOP LAB · 🏛️ 협회 설립실 (assoc-room.js)  v2.3.6
   부울경 스마트안전돌봄협회(BSCA) 4일 출범 진행판.
   ----------------------------------------------------------------------------
   담는 것: 명칭·출범 방식·단계, 핵심 운영 원칙, 발기인 6인 구성안과 동의서·참석 체크,
            임원·감사 구성, 회신 요청 문구(복사), 사업 축,
            회원 서비스·표준 패키지 7개 축(웰캅 상품군 · 회원사 동등 참여 · 등재 기준),
            교육 과정 카드, 출범 확정·남은 결정, 4일 로드맵 체크, 출범 서식 8종 체크
   담지 않는 것: 발기인·회원의 연락처·생년월일·주민등록번호·계좌·상세 주소
                 (성명·소속·제안 역할만 표기 — 동의서 원본과 드라이브 명부에서 관리)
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
        { id: 'd4-founders', t: '발기인 6인 구성안 확정 (박재필·이주식·하병록·성주원·박종민·하재민)' },
        { id: 'd4-role', t: '임원 구성안 — 회장 1·부회장 2·사무총장 1·이사 2, 감사는 별도 선임' },
        { id: 'd4-decide', t: '남은 결정 2건 — 총회 방식(대면/화상) · 회비 기준' },
        { id: 'd4-axis', t: '사업 축 확정 — 관제·출동·설치 + 교육 + 표준화' },
        { id: 'd4-edu', t: '첫 교육 과정 방향 — 요양보호사 「스마트 안전돌봄 실무」' }
      ]
    },
    {
      key: 'd3', tag: 'D-3', date: '12/14 (월)', title: '발기인 동의서 수령',
      tasks: [
        { id: 'd3-call', t: '발기인 5인께 회신 요청 문구 발송 (이주식·하병록·성주원·박종민·하재민)' },
        { id: 'd3-consent-pjp', t: '동의서 수령 — 박재필 (대표 발기인 본인 서명)' },
        { id: 'd3-consent-ljs', t: '동의서 수령 — 이주식 · 부회장' },
        { id: 'd3-consent-hbr', t: '동의서 수령 — 하병록 · 부회장' },
        { id: 'd3-consent-sju', t: '동의서 수령 — 성주원 · 사무총장' },
        { id: 'd3-consent-pjm', t: '동의서 수령 — 박종민 · 이사(IT)' },
        { id: 'd3-consent-hjm', t: '동의서 수령 — 하재민 · 이사(현장)' },
        { id: 'd3-roster', t: '발기인 명부 작성 (성명·소속·직위·서명)' },
        { id: 'd3-audit', t: '감사 후보 1명 확보 (이사 겸임 대신 별도 선임)' },
        { id: 'd3-meeting', t: '창립총회 안건·일시·장소 확정 (12/17 14:00~16:00 김해)' },
        { id: 'd3-targets', t: '회원 모집 대상 20곳 정리' },
        { id: 'd3-package', t: '회원 서비스 표준 패키지 1장 — 7개 축·동등 등재 원칙을 모집 안내에 붙이기' }
      ]
    },
    {
      key: 'd2', tag: 'D-2', date: '12/15 (화)', title: '소집 통지',
      tasks: [
        { id: 'd2-notice', t: '창립총회 소집 통지문 발송 (위임장 2부 포함)' },
        { id: 'd2-receive', t: '발기인 6인 참석·위임 회신 취합' },
        { id: 'd2-venue', t: '장소(또는 화상 링크)·진행 순서 확정' }
      ]
    },
    {
      key: 'd1', tag: 'D-1', date: '12/16 (수)', title: '점검·리허설',
      tasks: [
        { id: 'd1-forms', t: '서식 8종 최종 점검 (빈칸·날인·쪽번호)' },
        { id: 'd1-rehearse', t: '20분 리허설 — 진행 순서·투표 방식' },
        { id: 'd1-attend', t: '참석자 명부·위임장 취합 (6인 기준)' },
        { id: 'd1-press', t: '출범 공표 문안·사진 촬영 담당 지정' }
      ]
    },
    {
      key: 'dday', tag: 'D-DAY', date: '12/17 (목) 14:00', title: '창립총회·출범',
      dday: true,
      tasks: [
        { id: 'dday-open', t: '창립총회 개최 (14:00~16:00)' },
        { id: 'dday-rules', t: '규약 의결 — 재적 2/3 이상 찬성' },
        { id: 'dday-officers', t: '임원 선출 — 회장·부회장 2·사무총장·이사 2 (+ 감사)' },
        { id: 'dday-plan', t: '사업계획·회비 승인' },
        { id: 'dday-publish', t: '출범 공표 (보도자료·SNS·지역 언론)' },
        { id: 'dday-cert', t: '고유번호증 신청 준비 (주사무소 관할 세무서)' }
      ]
    }
  ];

  /* 발기인 6인 구성안 — 2026-12-13 대표님 확정.
     성명·소속·제안 역할만 담습니다(연락처·생년월일·주민등록번호·계좌는 담지 않음). */
  var FOUNDERS = [
    { id: 'pjp', name: '박재필', role: '회장', roleFull: '회장 (대표 발기인)',
      history: '웰캅 창업주 · 대표', field: '협회 총괄 · 대외 대표',
      region: '양산·김해', regionOk: true },
    { id: 'ljs', name: '이주식', role: '부회장', roleFull: '부회장 (자영업·매장 운영)',
      history: '희마쯔 창업 (본점 외 1호점) · 자영업·학원 경영', field: '회원사 사업 지원 · 매장 운영 노하우',
      region: '확인 필요', regionOk: false },
    { id: 'hbr', name: '하병록', role: '부회장', roleFull: '부회장 (교육·심사)',
      history: '전 도매찜 대표 · 모두의창업 심사위원 · 현 AI 강사', field: 'AI 교육 · 창업 심사·멘토링',
      region: '확인 필요', regionOk: false },
    { id: 'sju', name: '성주원', role: '사무총장', roleFull: '사무총장 (기획·분석)',
      history: '기획분석가 · 대기업 웹·앱 프로젝트 성공 사례 다수', field: '총회·서류 실무 총괄',
      region: '확인 필요', regionOk: false },
    { id: 'pjm', name: '박종민', role: '이사', roleFull: '이사 (IT)',
      history: '전 코카콜라 전산개발자 역임 · 현 모두의창업 2차 합격', field: '전산·시스템·스마트기기',
      region: '확인 필요', regionOk: false },
    { id: 'hjm', name: '하재민', role: '이사', roleFull: '이사 (현장)',
      history: '토목 업무 · 에어컨케어 자영업 · 초긍정 마인드', field: '현장 시설·케어 · 안전 점검',
      region: '확인 필요', regionOk: false }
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

  /* 회원 서비스 · 표준 패키지 7개 축 — 본문 카드는 index.html 이 그리고, 여기서는 개수·이름만 씀니다. */
  var PACKAGE_AXES = [
    '실버케어', '무인경비', 'CCTV·영상관제', '정보통신설비 유지보수',
    '소독방역', '인테리어 안전 리모델링', '상권·로컬 행사 기획·대행'
  ];

  var state = load();

  function load() {
    var base = { tasks: {}, forms: {}, consent: {}, attend: {}, proxy: {} };
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return base;
      var p = JSON.parse(raw) || {};
      return {
        tasks: p.tasks || {}, forms: p.forms || {},
        consent: p.consent || {}, attend: p.attend || {}, proxy: p.proxy || {}
      };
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

  /* 발기인 집계 — 동의서·참석·위임 */
  function consentDone() {
    return FOUNDERS.filter(function (f) { return !!state.consent[f.id]; }).length;
  }
  function attendDone() {
    return FOUNDERS.filter(function (f) { return !!state.attend[f.id]; }).length;
  }
  function proxyDone() {
    return FOUNDERS.filter(function (f) { return !!state.proxy[f.id]; }).length;
  }
  function regionTodo() {
    return FOUNDERS.filter(function (f) { return !f.regionOk; }).length;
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

  /* ---------------------------------------------------------------- 발기인 6인 */
  function renderFounders() {
    var body = $('as-fnd-body');
    if (!body) return;
    body.innerHTML = FOUNDERS.map(function (f) {
      var c = !!state.consent[f.id];
      var a = !!state.attend[f.id];
      var x = !!state.proxy[f.id];
      return '<tr data-fid="' + esc(f.id) + '">' +
        '<td class="as-fnd-who"><b>' + esc(f.name) + '<em>' + esc(f.role) + '</em></b>' +
          '<span>' + esc(f.roleFull) + '</span></td>' +
        '<td>' + esc(f.history) + '</td>' +
        '<td>' + esc(f.field) + '</td>' +
        '<td><span class="as-fnd-reg' + (f.regionOk ? ' ok' : '') + '">' + esc(f.region) + '</span></td>' +
        '<td><label class="as-fnd-pick"><input type="checkbox" data-as-consent="' + esc(f.id) + '"' + (c ? ' checked' : '') + ' />' +
          '<span class="as-tick" aria-hidden="true">✓</span><span>수령</span></label></td>' +
        '<td class="as-fnd-att">' +
          '<label class="as-fnd-pick"><input type="checkbox" data-as-attend="' + esc(f.id) + '"' + (a ? ' checked' : '') + ' />' +
            '<span class="as-tick" aria-hidden="true">✓</span><span>참석</span></label>' +
          '<label class="as-fnd-pick"><input type="checkbox" data-as-proxy="' + esc(f.id) + '"' + (x ? ' checked' : '') + ' />' +
            '<span class="as-tick" aria-hidden="true">✓</span><span>위임</span></label>' +
        '</td>' +
        '</tr>';
    }).join('');

    var chip = $('as-fnd-count');
    if (chip) chip.innerHTML = '동의서 <b>' + consentDone() + '/' + FOUNDERS.length + '</b>';

    var sum = $('as-fnd-sum');
    if (sum) {
      sum.innerHTML = '동의서 <b>' + consentDone() + '/' + FOUNDERS.length + '</b> · ' +
        '참석 <b>' + attendDone() + '</b> · 위임 <b>' + proxyDone() + '</b> · ' +
        '지역 확인 필요 <b>' + regionTodo() + '명</b> — 지역은 부울경(부산·울산·경남) 안배를 보기 위한 칸입니다. ' +
        '연락처·생년월일·주민등록번호·계좌는 넣지 않고 동의서 원본과 드라이브 명부에만 둡니다.';
    }
  }

  /* ---------------------------------------------------------------- 회신 요청 문구 */
  var RECIPIENTS = FOUNDERS.filter(function (f) { return f.id !== 'pjp'; });
  var copyIdx = 0;

  function letterFor(f) {
    return [
      f.name + ' 님, 안녕하세요. 웰캅 박재필입니다.',
      '',
      '12월 17일(목) 오후 2시, 김해 사무실에서 「부울경 스마트안전돌봄협회」 창립총회를 엽니다.',
      '어르신 응급호출·관제·출동과 방문돌봄을 하는 회원사들이 모여 표준과 교육을 함께 만들고,',
      '지자체가 믿고 맡길 수 있는 협회를 세우려 합니다.',
      '',
      '발기인 6인 구성안에서 ' + f.name + ' 님은 ' + f.roleFull + ' 자리로 「' + f.field + '」 역할을 맡아 주시기를 바랐습니다.',
      '',
      '· 창립총회: 12/17(목) 14:00~16:00, 김해 사무실',
      '· 발기인 동의서: 서명해서 사진이나 PDF로 보내주시면 됩니다 (1인 1장)',
      '· 참석이 어려우시면 위임장으로 대신할 수 있습니다',
      '',
      '부울경 지역 안배도 함께 보고 있어서, 활동 가능하신 지역을 알려주시면 참고하겠습니다.',
      '회신 기다리겠습니다. 감사합니다.',
      '',
      '(주)웰캅 대표 박재필'
    ].join('\n');
  }

  function renderCopyTabs() {
    var box = $('as-copy-tabs');
    if (!box) return;
    box.innerHTML = RECIPIENTS.map(function (f, i) {
      return '<button type="button" data-copy-idx="' + i + '" aria-pressed="' + (i === copyIdx ? 'true' : 'false') + '">' +
        esc(f.name) + ' 님</button>';
    }).join('');
  }

  function renderLetter() {
    var ta = $('as-copy-text');
    if (!ta) return;
    var f = RECIPIENTS[copyIdx] || RECIPIENTS[0];
    if (!f) return;
    ta.value = letterFor(f);
    var tabs = $('as-copy-tabs');
    if (tabs) {
      Array.prototype.forEach.call(tabs.querySelectorAll('[data-copy-idx]'), function (b) {
        b.setAttribute('aria-pressed', Number(b.getAttribute('data-copy-idx')) === copyIdx ? 'true' : 'false');
      });
    }
    setCopyState('복사가 막히면 문구를 길게 눌러 선택해 복사하세요.', '');
  }

  function setCopyState(text, cls) {
    var st = $('as-copy-state');
    if (!st) return;
    st.textContent = text;
    st.className = 'as-copy-state' + (cls ? ' ' + cls : '');
  }

  function legacyCopy() {
    var ta = $('as-copy-text');
    if (!ta) return false;
    var ok = false;
    try {
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      ok = document.execCommand('copy');
    } catch (e) { ok = false; }
    return ok;
  }

  function copyLetter() {
    var ta = $('as-copy-text');
    if (!ta) return;
    var text = ta.value;
    var ok = function () { setCopyState('복사했습니다 — 문자·카톡에 붙여 넣으세요.', 'ok'); };
    var fail = function () {
      try { ta.focus(); ta.select(); ta.setSelectionRange(0, ta.value.length); } catch (e) {}
      setCopyState('브라우저가 복사를 막았습니다 — 위 문구를 길게 눌러 선택한 뒤 복사해 주세요.', 'warn');
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(ok).catch(function () {
          if (legacyCopy()) ok(); else fail();
        });
        return;
      }
    } catch (e) { /* 아래 폴백으로 */ }
    if (legacyCopy()) ok(); else fail();
  }

  function renderAll() {
    renderChips();
    renderFounders();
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
      } else if (t.matches('[data-as-consent]')) {
        var cid = t.getAttribute('data-as-consent');
        if (t.checked) state.consent[cid] = true; else delete state.consent[cid];
        save();
        renderFounders();
        syncBand();
        document.dispatchEvent(new CustomEvent('wellcop:assoc'));
      } else if (t.matches('[data-as-attend]')) {
        var aid = t.getAttribute('data-as-attend');
        if (t.checked) { state.attend[aid] = true; delete state.proxy[aid]; }
        else delete state.attend[aid];
        save();
        renderFounders();
        syncBand();
      } else if (t.matches('[data-as-proxy]')) {
        var xid = t.getAttribute('data-as-proxy');
        if (t.checked) { state.proxy[xid] = true; delete state.attend[xid]; }
        else delete state.proxy[xid];
        save();
        renderFounders();
        syncBand();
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

    var copyBtn = $('as-copy-btn');
    if (copyBtn) copyBtn.addEventListener('click', copyLetter);

    var tabs = $('as-copy-tabs');
    if (tabs) tabs.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-copy-idx]') : null;
      if (!b) return;
      copyIdx = Number(b.getAttribute('data-copy-idx')) || 0;
      renderLetter();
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
    progress: function () {
      return {
        done: doneTasks(), total: allTaskIds().length, forms: formDone(),
        consent: consentDone(), founders: FOUNDERS.length,
        attend: attendDone(), proxy: proxyDone(), regionTodo: regionTodo()
      };
    },
    roadmap: function () { return ROADMAP; },
    packageAxes: function () { return PACKAGE_AXES.slice(); },
    forms: function () { return FORMS; },
    founders: function () { return FOUNDERS; },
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
    renderCopyTabs();
    renderAll();
    renderLetter();
    syncBand();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
