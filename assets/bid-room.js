/* ============================================================================
   WELLCOP LAB · 🎯 입찰 참여 사업 관리 (bid-room.js)
   ----------------------------------------------------------------------------
   입찰 참여 사업을 한 방에서: 공고명 · 발주처 · 공종 · 마감/개찰일(D-Day) · 상태
   · 투찰 전 필수 확인 체크리스트 · 미르입찰 바로가기.
   담는 것: 공고명, 발주처·원도급, 공종, 지역, 투찰일, 마감·개찰일, 상태, 메모, 체크리스트
   담지 않는 것: 투찰·견적 금액, 기초금액, 예정가격, 계좌번호, 연락처, 이메일, 계정
   이 파일은 공개 저장소에 그대로 배포됩니다. 값을 고칠 때도 같은 규칙을 지킵니다.
   ========================================================================== */
(function () {
  'use strict';

  var KEY = 'wellcop.bid.v1';
  var MIRBID = 'https://www.mirbid.co.kr/';

  /* ---------------------------------------------------------------- 초기 데이터 */
  /* 2026-12-02 기준 확인된 사실만. 금액·연락처·계좌는 넣지 않습니다.
     마감·개찰일은 공고문으로 확인한 뒤 카드에서 직접 넣습니다(넣으면 D-Day 자동). */
  var SEED = [
    /* 2026-12-06 미르입찰·나라장터 점검에서 확인한 추적 6건 + 참고 1건.
       12-05·12-06자 변경·취소 공고에 이 6건이 없어 모두 등록공고 상태를 유지합니다.
       투찰·견적 금액, 기초·추정가격, 계좌, 개인 연락처는 넣지 않습니다. */
    {
      id: 'b-woosang',
      title: '2027년도 정보통신시스템 유지보수용역',
      org: '양산시 웅상출장소',
      trade: '정보통신설비 유지보수',
      region: '경남 양산',
      kind: '공공(용역·수의계약)',
      submitted: '',
      due: '2026-12-09',
      status: '투찰준비',
      note: 'R26BK01876903 · 12-09 10:00 마감. 자격등록이 12-08 18:00에 끝나 가장 급합니다. 8111189901을 요구하지만 8111229901 대체를 허용하는 공고라 원문으로 다시 확인합니다.',
      done: [0, 1, 2],
      checklist: [
        '공고문 원문으로 직접생산확인 요구·대체 허용 확인',
        '정보통신공사업(0036)·소프트웨어사업자(1468) 등록 상태 확인',
        '과업지시서에 법정 반기 점검·성능점검 문구가 없는 점 메모',
        '나라장터 자격등록 12-08 18:00 전 완료',
        '투찰서 제출'
      ]
    },
    {
      id: 'b-hamyang-ict',
      title: '2027년 함양군 정보통신장비 통합 유지보수 용역',
      org: '경남 함양군',
      trade: '정보통신설비 유지보수',
      region: '경남 함양',
      kind: '공공(용역)',
      submitted: '',
      due: '2026-12-08',
      status: '검토중',
      note: 'R26BK01875232 · 12-08 10:01 마감(개찰 11:01), 자격등록 12-07 18:00. 제한경쟁·공동수급 불허. 0036+1468 동시 요구라 SW사업자 등록 여부가 관문입니다.',
      done: [0, 1],
      checklist: [
        '공고문 원문으로 업종 동시등록 요건 확인',
        '소프트웨어사업자(1468) 등록 여부 확인',
        '낙찰하한율·적격심사 배점 확인',
        '자격등록 12-07 18:00 전 완료',
        '투찰서 제출'
      ]
    },
    {
      id: 'b-sacheon',
      title: '2027년 정보통신시설장비 통합유지보수 용역',
      org: '경남 사천시',
      trade: '정보통신설비 유지보수',
      region: '경남 사천',
      kind: '공공(용역)',
      submitted: '',
      due: '2026-12-09',
      status: '검토중',
      note: 'R26BK01870407 · 12-09 10:00 마감, 자격등록 12-08 18:00. 제한경쟁 · 0036+1468 요구.',
      done: [0],
      checklist: [
        '공고문 원문으로 업종 동시등록 요건 확인',
        '소프트웨어사업자(1468) 등록 여부 확인',
        '자격등록 12-08 18:00 전 완료',
        '투찰서 제출'
      ]
    },
    {
      id: 'b-hamyang-net',
      title: '한방 웰니스관광 거점화 조성사업 통신공사(긴급)',
      org: '경남 함양군',
      trade: '통신공사',
      region: '경남 함양',
      kind: '공공(공사)',
      submitted: '',
      due: '2026-12-10',
      status: '투찰준비',
      note: 'R26BK01878998 · 12-10 10:00 마감, 개찰 12-10 11:00, 자격등록 12-09 18:00. 0036 단독·실적제한 없음·공동수급 불허라 웰캅 자격 그대로 참가할 수 있습니다. 남은 확인은 낙찰하한율·적격심사 배점입니다.',
      done: [0, 1, 2],
      checklist: [
        '공고문 원문으로 자격요건·낙찰하한율 확인',
        '설계내역서·현장 조건 확인',
        '자격등록 12-09 18:00 전 완료',
        '투찰서 제출 (12-08 10:00 ~ 12-10 10:00)'
      ]
    },
    {
      id: 'b-gaya',
      title: '2027~2028년 김해가야테마파크 경비관리용역',
      org: '(재)김해문화관광재단',
      trade: '시설경비',
      region: '경남 김해',
      kind: '공공(용역)',
      submitted: '',
      due: '2026-12-14',
      status: '검토중',
      note: 'R26BK01880548 · 12-14 10:00 마감. 지역제한 경남 · 시설경비업무(1164) 등록 필요 · 실적제한 없음. 2년 용역이라 상주 인력 운용이 관건입니다.',
      done: [0],
      checklist: [
        '시설경비업무(1164) 등록 상태 확인',
        '2년 상주 인력 운용 가능성 검토',
        '낙찰하한율(87.745%)·적격심사 확인',
        '투찰서 제출'
      ]
    },
    {
      id: 'b-dongnae',
      title: '동래구 생활복합센터 건립 전문공사(정보통신)',
      org: '부산 동래구',
      trade: '정보통신공사',
      region: '부산 동래',
      kind: '공공(공사)',
      submitted: '',
      due: '2026-12-14',
      status: '검토중',
      note: 'R26BK01881743 · 12-14 10:00 마감. 공동수급 예 · 부산 지역제한. 공도급으로 참여할 수 있는지가 관문입니다.',
      done: [0],
      checklist: [
        '부산 지역제한·공동수급 조건 확인',
        '공동도급 파트너 후보 검토',
        '설계내역서·현장 조건 확인',
        '투찰서 제출'
      ]
    },
    {
      id: 'b-gyeongnam-ref',
      title: '2027년 경상남도 통합방위상황실 정보통신시스템 유지보수 용역',
      org: '경상남도',
      trade: '정보통신설비 유지보수',
      region: '경남',
      kind: '참고(수의계약)',
      submitted: '',
      due: '2026-12-08',
      status: '검토중',
      note: 'R26BK01872950 · 12-08 개찰, 수의계약(소액 견적). 추정가격·세부 자격요건은 아직 확인하지 못했습니다 — 상세 공고문을 열어 봐야 합니다.',
      done: [],
      checklist: [
        '상세 공고문으로 자격요건·추정가격 확인',
        '견적 제출 방식·마감 시각 확인',
        '참가 여부 판단'
      ]
    },
    {
      id: 'b-jinju',
      title: '진주시 노후정수장 정비사업 통신설비공사',
      org: '진주시',
      trade: '통신설비공사',
      region: '경남 진주',
      kind: '공공',
      submitted: '',
      due: '',
      status: '시공중',
      note: '계약 후 시공 단계 — 자재 승인·검측·준공 서류를 챙깁니다. 12-07 08:00 외부 통신인입 검측 일정이 있습니다.',
      done: [0],
      checklist: [
        '착공계·현장 착수 확인',
        '자재 승인·검수 확인',
        '시공 일지·검측 요청',
        '준공·검사 서류 제출'
      ]
    },
    {
      id: 'b-supae',
      title: '2027년 양산시설관리공단 숲애서 위생설비 방역소독용역',
      org: '양산시설관리공단',
      trade: '소독방역',
      region: '경남 양산',
      kind: '공공(용역)',
      submitted: '',
      due: '',
      status: '제출완료',
      note: '견적·제출 완료 — 결과 회신 대기. 공고문 마감일을 확인해 마감·개찰일에 넣어 둡니다.',
      done: [0, 1, 2],
      checklist: [
        '과업지시서·대상 시설 확인',
        '소독업 신고·방역 장비·약제 확인',
        '산출내역서·견적서 작성',
        '제출 완료·접수 확인'
      ]
    }
  ];

  var STATUSES = ['검토중', '투찰준비', '투찰완료', '개찰대기', '낙찰', '유찰', '시공중', '제출완료'];
  var READY = { '검토중': 1, '투찰준비': 1 };
  var FINAL = { '낙찰': 1, '유찰': 1, '시공중': 1 };
  var RANK = { '검토중': 0, '투찰준비': 1, '투찰완료': 2, '개찰대기': 3, '제출완료': 4, '시공중': 5, '낙찰': 6, '유찰': 7 };
  var BUCKET_RANK = { soon: 0, ready: 1, submitted: 2, opening: 3, etc: 4, won: 5, lost: 6 };

  /* ---------------------------------------------------------------- 저장소 */
  var state = load();
  var filter = 'all';
  var query = '';
  var openId = null;

  function load() {
    var base = { status: {}, checks: {}, notes: {}, due: {}, extras: [], deleted: [] };
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return base;
      var p = JSON.parse(raw) || {};
      return {
        status: p.status || {},
        checks: p.checks || {},
        notes: p.notes || {},
        due: p.due || {},
        extras: Array.isArray(p.extras) ? p.extras : [],
        deleted: Array.isArray(p.deleted) ? p.deleted : []
      };
    } catch (e) { return base; }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 사생활 보호 모드 등 */ }
  }

  /* ---------------------------------------------------------------- 날짜 */
  function startOfToday() {
    var n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  }

  function ddayOf(iso) {
    if (!iso) return null;
    var p = String(iso).split('-');
    if (p.length !== 3) return null;
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    if (isNaN(d.getTime())) return null;
    return Math.round((d.getTime() - startOfToday().getTime()) / 86400000);
  }

  function ddayText(d) {
    if (d === null) return '일정 미정';
    if (d === 0) return 'D-DAY';
    return d > 0 ? 'D-' + d : 'D+' + Math.abs(d);
  }

  function ddayClass(d) {
    if (d === null) return 'none';
    if (d < 0) return 'over';
    if (d <= 7) return 'urgent';
    if (d <= 30) return 'soon';
    return 'ok';
  }

  function fmtDate(iso) {
    if (!iso) return '미정';
    var p = String(iso).split('-');
    if (p.length !== 3) return iso;
    return p[0] + '.' + p[1] + '.' + p[2];
  }

  /* ---------------------------------------------------------------- 항목 */
  function allItems() {
    var out = [];
    SEED.forEach(function (s) {
      if (state.deleted.indexOf(s.id) !== -1) return;
      out.push(makeItem(s, false));
    });
    state.extras.forEach(function (x) { out.push(makeItem(x, true)); });
    return out;
  }

  function makeItem(src, isExtra) {
    var id = src.id;
    var saved = state.checks[id];
    var list = (src.checklist || []).map(function (t, i) {
      if (typeof t === 'object') return { t: t.t, done: !!t.done };
      var seedDone = !!(src.done && src.done.indexOf(i) !== -1);
      return { t: t, done: saved ? !!saved[i] : seedDone };
    });
    var status = state.status[id] || src.status || '검토중';
    var due = state.due[id] !== undefined ? state.due[id] : (src.due || '');
    var d = ddayOf(due);
    var item = {
      id: id, title: src.title, org: src.org || '', trade: src.trade || '',
      region: src.region || '', kind: src.kind || '',
      submitted: src.submitted || '', due: due, status: status, dday: d,
      note: state.notes[id] !== undefined ? state.notes[id] : (src.note || ''),
      checklist: list, isExtra: isExtra
    };
    item.doneCount = list.filter(function (c) { return c.done; }).length;
    item.bucket = bucketOf(item);
    return item;
  }

  function bucketOf(it) {
    if (it.status === '낙찰') return 'won';
    if (it.status === '유찰') return 'lost';
    if (READY[it.status]) return 'ready';
    if (it.status === '투찰완료') return 'submitted';
    if (it.status === '시공중' || it.status === '제출완료') return 'etc';
    return 'opening';
  }

  /* 마감·개찰일이 7일 안쪽으로 다가온 진행 중 사업 (단계와 상관없이) */
  function isSoon(it) {
    if (FINAL[it.status] || it.status === '낙찰' || it.status === '유찰') return false;
    return it.dday !== null && it.dday >= 0 && it.dday <= 7;
  }

  function counts() {
    var c = { all: 0, ready: 0, soon: 0, submitted: 0, opening: 0, won: 0, lost: 0, etc: 0 };
    allItems().forEach(function (it) {
      c.all++;
      c[it.bucket]++;
      if (isSoon(it)) c.soon++;
    });
    c.readyAll = c.ready;
    return c;
  }

  function sortedItems() {
    return allItems().sort(function (a, b) {
      var sa = isSoon(a) ? 0 : 1, sb = isSoon(b) ? 0 : 1;
      if (sa !== sb) return sa - sb;
      var r = BUCKET_RANK[a.bucket] - BUCKET_RANK[b.bucket];
      if (r !== 0) return r;
      var ra = RANK[a.status] === undefined ? 9 : RANK[a.status];
      var rb = RANK[b.status] === undefined ? 9 : RANK[b.status];
      if (ra !== rb) return ra - rb;
      var da = a.dday === null ? 99999 : a.dday;
      var db = b.dday === null ? 99999 : b.dday;
      if (da !== db) return da - db;
      return a.title.localeCompare(b.title, 'ko');
    });
  }

  function findItem(id) {
    var list = allItems();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function byFilter(it) {
    if (filter === 'all') return true;
    if (filter === 'ready') return !!READY[it.status];
    if (filter === 'soon') return isSoon(it);
    if (filter === 'result') return it.bucket === 'won' || it.bucket === 'lost';
    return it.bucket === filter;
  }

  function byQuery(it) {
    if (!query) return true;
    var q = query.toLowerCase();
    var hay = [it.title, it.org, it.trade, it.region, it.kind, it.status, it.note]
      .concat(it.checklist.map(function (c) { return c.t; })).join(' ').toLowerCase();
    return hay.indexOf(q) !== -1;
  }

  /* ---------------------------------------------------------------- DOM 유틸 */
  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function badge(it) {
    return '<span class="bd-badge st-' + esc(it.status) + '">' + esc(it.status) + '</span>';
  }

  function setBadge(el, it) {
    if (!el) return;
    el.className = 'bd-badge st-' + it.status;
    el.textContent = it.status;
  }

  function ddayChip(it) {
    return '<span class="bd-dday ' + ddayClass(it.dday) + '">' + ddayText(it.dday) + '</span>';
  }

  function progressBar(it) {
    var pct = it.checklist.length ? Math.round((it.doneCount / it.checklist.length) * 100) : 0;
    return '<div class="bd-bar" role="img" aria-label="확인 항목 ' + it.doneCount + '/' + it.checklist.length + '">' +
      '<i style="width:' + pct + '%"></i></div>';
  }

  /* ---------------------------------------------------------------- 요약 카드 */
  function renderSummary() {
    var box = $('bd-summary');
    if (!box) return;
    var c = counts();
    var cards = [
      { key: 'all', label: '전체 사업', value: c.all, note: '입찰 참여 목록', ico: '🎯' },
      { key: 'ready', label: '검토중', value: c.readyAll, note: '검토·투찰 준비', ico: '📝' },
      { key: 'soon', label: '투찰 마감 임박', value: c.soon, note: '마감·개찰 D-7', ico: '⏰' },
      { key: 'submitted', label: '투찰 완료', value: c.submitted, note: '제출 마침', ico: '📮' },
      { key: 'opening', label: '개찰 대기', value: c.opening, note: '결과 기다림', ico: '🔔' }
    ];
    box.innerHTML = cards.map(function (k) {
      return '<button class="bd-sum' + (filter === k.key ? ' is-active' : '') + '" type="button" data-bd-filter="' + k.key + '">' +
        '<span class="bd-sum-ico" aria-hidden="true">' + k.ico + '</span>' +
        '<span class="bd-sum-body"><b>' + k.value + '</b><span>' + k.label + '</span><small>' + k.note + '</small></span>' +
        '</button>';
    }).join('');
    var near = $('bd-nearest');
    if (near) {
      var next = allItems().filter(function (it) {
        return it.dday !== null && it.dday >= 0 && !FINAL[it.status] && it.status !== '낙찰' && it.status !== '유찰';
      }).sort(function (a, b) { return a.dday - b.dday; })[0];
      near.innerHTML = next
        ? '가장 급한 일정 <b>' + ddayText(next.dday) + '</b> · ' + esc(shortTitle(next.title))
        : '가장 급한 일정 <b>미정</b>';
    }
    var cnt = $('bd-count');
    if (cnt) cnt.textContent = c.all + '건';
  }

  function shortTitle(t) {
    return t.length > 18 ? t.slice(0, 18) + '…' : t;
  }

  /* ---------------------------------------------------------------- 필터 탭 */
  function renderTabs() {
    var box = $('bd-tabs');
    if (!box) return;
    var c = counts();
    var tabs = [
      { key: 'all', label: '전체', n: c.all },
      { key: 'ready', label: '검토·준비', n: c.readyAll },
      { key: 'soon', label: '마감 임박', n: c.soon },
      { key: 'submitted', label: '투찰완료', n: c.submitted },
      { key: 'opening', label: '개찰대기', n: c.opening },
      { key: 'etc', label: '시공·제출', n: c.etc },
      { key: 'result', label: '결과', n: c.won + c.lost }
    ];
    box.innerHTML = tabs.map(function (t) {
      return '<button class="bd-tab' + (filter === t.key ? ' is-active' : '') + '" type="button" role="tab"' +
        ' aria-selected="' + (filter === t.key) + '" data-bd-filter="' + t.key + '">' +
        esc(t.label) + ' <b>' + t.n + '</b></button>';
    }).join('');
  }

  /* ---------------------------------------------------------------- 목록 */
  function renderGrid() {
    var box = $('bd-grid');
    if (!box) return;
    var list = sortedItems().filter(byFilter).filter(byQuery);
    if (!list.length) {
      box.innerHTML = '<div class="bd-empty"><b>조건에 맞는 입찰 사업이 없습니다.</b>' +
        '<span>필터를 바꾸거나 <b>＋ 새 공고</b>로 참여 사업을 추가하세요.</span></div>';
      return;
    }
    box.innerHTML = list.map(function (it) {
      var pending = it.checklist.filter(function (c) { return !c.done; }).slice(0, 2);
      var meta = [];
      if (it.org) meta.push('🏛 ' + esc(it.org));
      if (it.trade) meta.push(esc(it.trade));
      if (it.region) meta.push('📍 ' + esc(it.region));
      var dates = [];
      if (it.submitted) dates.push('<span>투찰 <b>' + fmtDate(it.submitted) + '</b></span>');
      dates.push('<span' + (it.due ? '' : ' class="none"') + '>마감·개찰 <b>' + fmtDate(it.due) + '</b></span>');
      return '<article class="bd-card" data-bucket="' + it.bucket + '" data-bd-open="' + esc(it.id) + '" tabindex="0" role="button" aria-label="' + esc(it.title) + ' 상세 열기">' +
        '<div class="bd-card-top">' + badge(it) + ddayChip(it) + '</div>' +
        '<h3 class="bd-card-title">' + esc(it.title) + '</h3>' +
        '<p class="bd-card-meta">' + (meta.join(' · ') || '발주처·공종 확인 필요') + '</p>' +
        '<div class="bd-card-dates">' + dates.join('') + '</div>' +
        progressBar(it) +
        '<div class="bd-card-foot">' +
          '<span class="bd-count">확인 <b>' + it.doneCount + '</b>/' + it.checklist.length + '</span>' +
          '<span class="bd-next">' + (pending.length ? '다음: ' + esc(pending[0].t) : (it.checklist.length ? '확인 완료' : '확인 항목 없음')) + '</span>' +
        '</div>' +
        '</article>';
    }).join('');
  }

  function renderAll() {
    renderSummary();
    renderTabs();
    renderGrid();
    renderHeaderChip();
  }

  function renderHeaderChip() {
    var chip = $('hdr-bid');
    if (!chip) return;
    var c = counts();
    if (c.soon > 0) chip.innerHTML = '🎯 입찰 <b>임박 ' + c.soon + '</b>';
    else chip.innerHTML = '🎯 입찰 <b>개찰 ' + c.opening + '</b>';
  }

  /* ---------------------------------------------------------------- 상세 모달 */
  function openDetail(id) {
    var it = findItem(id);
    if (!it) return;
    openId = id;
    var modal = $('bidroom-modal');
    if (!modal) return;
    $('bd-modal-title').textContent = it.title;
    setBadge($('bd-modal-badge'), it);
    var metaBits = [];
    if (it.org) metaBits.push('발주처 · ' + it.org);
    if (it.trade) metaBits.push(it.trade);
    if (it.region) metaBits.push(it.region);
    if (it.kind) metaBits.push(it.kind);
    if (it.submitted) metaBits.push('투찰일 ' + fmtDate(it.submitted));
    $('bd-modal-meta').textContent = metaBits.join(' · ') || '발주처·공종 확인 필요';
    $('bd-modal-dday').innerHTML = '<span class="bd-dday ' + ddayClass(it.dday) + '">' + ddayText(it.dday) + '</span>' +
      '<span class="bd-modal-due">마감·개찰 <b>' + fmtDate(it.due) + '</b></span>' +
      '<span class="bd-dueform"><label for="bd-modal-date">일정 변경</label>' +
      '<input type="date" id="bd-modal-date" value="' + esc(it.due) + '" />' +
      '<button type="button" id="bd-modal-date-save">저장</button></span>';
    $('bd-status-row').innerHTML = '<span class="bd-status-label">상태</span>' + STATUSES.map(function (s) {
      return '<button class="bd-status' + (it.status === s ? ' is-active' : '') + '" type="button" data-bd-status="' + s + '">' + s + '</button>';
    }).join('');
    renderChecklist(it);
    $('bd-modal-memo').value = it.note || '';
    $('bd-modal-delete').style.display = it.isExtra || SEED.some(function (s) { return s.id === it.id; }) ? '' : 'none';
    modal.classList.add('show');
    modal.setAttribute('aria-hidden', 'false');
  }

  function renderChecklist(it) {
    var ul = $('bd-modal-checklist');
    if (!ul) return;
    if (!it.checklist.length) {
      ul.innerHTML = '<li class="bd-check-empty">등록된 확인 항목이 없습니다.</li>';
    } else {
      ul.innerHTML = it.checklist.map(function (c, i) {
        return '<li class="bd-check' + (c.done ? ' done' : '') + '">' +
          '<label><input type="checkbox" data-bd-check="' + esc(it.id) + '" data-idx="' + i + '"' + (c.done ? ' checked' : '') + ' />' +
          '<span class="bd-check-box" aria-hidden="true"></span>' +
          '<span class="bd-check-text">' + esc(c.t) + '</span></label></li>';
      }).join('');
    }
    var pr = $('bd-modal-progress');
    if (pr) pr.textContent = it.doneCount + ' / ' + it.checklist.length + ' 완료';
  }

  function closeDetail() {
    var modal = $('bidroom-modal');
    if (!modal) return;
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden', 'true');
    openId = null;
  }

  function toggleCheck(id, idx) {
    var it = findItem(id);
    if (!it) return;
    var target = it.checklist[idx];
    if (!target) return;
    var arr = [];
    for (var i = 0; i < it.checklist.length; i++) arr[i] = it.checklist[i].done;
    arr[idx] = !target.done;
    state.checks[id] = arr;
    save();
    var fresh = findItem(id);
    if (openId === id) renderChecklist(fresh);
    renderAll();
    if (fresh) {
      var card = document.querySelector('[data-bd-open="' + id + '"]');
      if (card) card.classList.add('bd-pulse');
    }
    var hud = $('hud-body');
    if (hud && hud.getAttribute('data-bd-hud') === '1') renderHud();
  }

  function setStatus(id, status) {
    state.status[id] = status;
    save();
    var it = findItem(id);
    if (openId === id && it) {
      setBadge($('bd-modal-badge'), it);
      var row = $('bd-status-row');
      if (row) row.querySelectorAll('[data-bd-status]').forEach(function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-bd-status') === status);
      });
      /* 상태에 맞춰 D-Day 표시도 새로 그립니다 */
      var dd = $('bd-modal-dday');
      if (dd) {
        var chip = dd.querySelector('.bd-dday');
        if (chip) { chip.className = 'bd-dday ' + ddayClass(it.dday); chip.textContent = ddayText(it.dday); }
      }
    }
    renderAll();
    var hud = $('hud-body');
    if (hud && hud.getAttribute('data-bd-hud') === '1') renderHud();
  }

  function setDue(id, value) {
    state.due[id] = value || '';
    save();
    var it = findItem(id);
    if (!it) return;
    renderAll();
    if (openId === id) {
      var dd = $('bd-modal-dday');
      if (dd) {
        var chip = dd.querySelector('.bd-dday');
        if (chip) { chip.className = 'bd-dday ' + ddayClass(it.dday); chip.textContent = ddayText(it.dday); }
        var due = dd.querySelector('.bd-modal-due b');
        if (due) due.textContent = fmtDate(it.due);
      }
    }
    var hud = $('hud-body');
    if (hud && hud.getAttribute('data-bd-hud') === '1') renderHud();
  }

  function deleteItem(id) {
    var it = findItem(id);
    if (!it) return;
    var msg = '“' + it.title + '” 사업을 목록에서 지울까요?\n확인 항목·상태·메모 기록도 함께 지워집니다.';
    if (!window.confirm(msg)) return;
    if (it.isExtra) {
      state.extras = state.extras.filter(function (x) { return x.id !== id; });
    } else if (state.deleted.indexOf(id) === -1) {
      state.deleted.push(id);
    }
    delete state.checks[id];
    delete state.status[id];
    delete state.notes[id];
    delete state.due[id];
    save();
    closeDetail();
    renderAll();
  }

  /* ---------------------------------------------------------------- 새 공고 */
  function openNew() {
    var modal = $('bidroom-new-modal');
    if (!modal) return;
    $('bd-new-title').value = '';
    $('bd-new-org').value = '';
    $('bd-new-trade').value = '통신공사';
    $('bd-new-region').value = '';
    $('bd-new-submitted').value = '';
    $('bd-new-due').value = '';
    $('bd-new-status').value = '검토중';
    $('bd-new-checklist').value = '기초금액·사정률 분석\n정보통신공사업 면허·직접생산확인 유효 확인\n공동도급·하도급 협정 확인\n입찰보증금 납부 확인\n나라장터 투찰서 제출';
    modal.classList.add('show');
    modal.setAttribute('aria-hidden', 'false');
    setTimeout(function () { $('bd-new-title').focus(); }, 30);
  }

  function closeNew() {
    var modal = $('bidroom-new-modal');
    if (!modal) return;
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden', 'true');
  }

  function addItem() {
    var title = $('bd-new-title').value.trim();
    if (!title) { $('bd-new-title').focus(); return; }
    var lines = $('bd-new-checklist').value.split('\n')
      .map(function (s) { return s.replace(/^[\s\-•·\d\.\)]+/, '').trim(); })
      .filter(function (s) { return s.length > 0; });
    var id = 'x-' + Date.now().toString(36);
    state.extras.push({
      id: id,
      title: title,
      org: $('bd-new-org').value.trim(),
      trade: $('bd-new-trade').value,
      region: $('bd-new-region').value.trim(),
      kind: '직접 추가',
      submitted: $('bd-new-submitted').value,
      due: $('bd-new-due').value,
      status: $('bd-new-status').value,
      checklist: lines
    });
    save();
    closeNew();
    renderAll();
    openDetail(id);
  }

  /* ---------------------------------------------------------------- 초기화 */
  function resetAll() {
    if (!window.confirm('이 브라우저에 저장한 상태·확인 항목·메모·일정을 모두 지우고 처음 데이터로 되돌릴까요?')) return;
    try { localStorage.removeItem(KEY); } catch (e) {}
    state = load();
    filter = 'all';
    query = '';
    var s = $('bd-search'); if (s) s.value = '';
    renderAll();
  }

  /* ---------------------------------------------------------------- 3D HUD */
  function hudHtml() {
    var c = counts();
    var list = sortedItems().filter(function (it) { return it.bucket !== 'won' && it.bucket !== 'lost'; }).slice(0, 4);
    var html = '<h5>입찰 현황</h5>' +
      '<p class="bd-hud-sum"><span class="bad gold">검토·준비 ' + c.readyAll + '</span>' +
      '<span class="bad red">마감 임박 ' + c.soon + '</span>' +
      '<span class="bad green">투찰 완료 ' + c.submitted + '</span>' +
      '<span class="bad blue">개찰 대기 ' + c.opening + '</span></p>';
    html += '<h5>진행 중 사업</h5><ul class="bd-hud-list">' + list.map(function (it) {
      return '<li><span class="bd-hud-t">' + badge(it) + ' ' + esc(it.title) + '</span>' +
        '<span class="bd-dday ' + ddayClass(it.dday) + '">' + ddayText(it.dday) + '</span>' +
        '<span class="bd-hud-p">확인 ' + it.doneCount + '/' + it.checklist.length + '</span></li>';
    }).join('') + '</ul>';
    html += '<div class="hud-links"><a href="#bidroom" data-goto="bidroom">' +
      '<span aria-hidden="true">🎯</span><span>입찰 참여 사업 관리 전체 열기</span><span class="out" aria-hidden="true">↘</span></a>' +
      '<a href="' + MIRBID + '" target="_blank" rel="noopener noreferrer" title="미르입찰 — 새 탭에서 열기">' +
      '<span aria-hidden="true">🔗</span><span>미르입찰 공고 보기</span><span class="out" aria-hidden="true">↗</span></a></div>';
    return html;
  }

  function renderHud() {
    var hud = $('hud-body');
    if (!hud) return;
    hud.setAttribute('data-bd-hud', '1');
    hud.innerHTML = hudHtml();
  }

  /* ---------------------------------------------------------------- 이벤트 */
  function bind() {
    document.addEventListener('click', function (e) {
      var t = e.target;
      var f = t.closest ? t.closest('[data-bd-filter]') : null;
      if (f) {
        filter = f.getAttribute('data-bd-filter');
        renderAll();
        if (window.matchMedia && window.matchMedia('(max-width: 640px)').matches) {
          var grid = $('bd-grid');
          if (grid) grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        return;
      }
      var o = t.closest ? t.closest('[data-bd-open]') : null;
      if (o) { openDetail(o.getAttribute('data-bd-open')); return; }
      var st = t.closest ? t.closest('[data-bd-status]') : null;
      if (st && openId) { setStatus(openId, st.getAttribute('data-bd-status')); return; }
      if (t.id === 'bd-modal-date-save') { if (openId) setDue(openId, $('bd-modal-date').value); return; }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var card = e.target && e.target.closest ? e.target.closest('[data-bd-open]') : null;
      if (card && e.target.classList.contains('bd-card')) {
        e.preventDefault();
        openDetail(card.getAttribute('data-bd-open'));
      }
    });

    document.addEventListener('change', function (e) {
      var t = e.target;
      if (t && t.matches && t.matches('[data-bd-check]')) {
        toggleCheck(t.getAttribute('data-bd-check'), Number(t.getAttribute('data-idx')));
        return;
      }
      /* 마감·개찰일은 고르는 즉시 저장합니다(‘저장하고 닫기’로 닫아도 남습니다) */
      if (t && t.id === 'bd-modal-date' && openId) setDue(openId, t.value);
    });

    var add = $('bd-add'); if (add) add.addEventListener('click', openNew);
    var jump = $('jump-bid');
    if (jump) jump.addEventListener('click', function () {
      var sec = $('bidroom');
      if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    var reset = $('bd-reset'); if (reset) reset.addEventListener('click', resetAll);
    var search = $('bd-search');
    if (search) search.addEventListener('input', function () {
      query = search.value.trim();
      renderGrid();
    });
    var close = $('bd-modal-close'); if (close) close.addEventListener('click', closeDetail);
    var saveBtn = $('bd-modal-save');
    if (saveBtn) saveBtn.addEventListener('click', function () {
      var d = $('bd-modal-date');
      if (openId && d) setDue(openId, d.value);
      closeDetail();
    });
    var del = $('bd-modal-delete');
    if (del) del.addEventListener('click', function () { if (openId) deleteItem(openId); });
    var memo = $('bd-modal-memo');
    if (memo) memo.addEventListener('input', function () {
      if (!openId) return;
      state.notes[openId] = memo.value;
      save();
    });
    var nClose = $('bd-new-close'); if (nClose) nClose.addEventListener('click', closeNew);
    var nCancel = $('bd-new-cancel'); if (nCancel) nCancel.addEventListener('click', closeNew);
    var nAdd = $('bd-new-add'); if (nAdd) nAdd.addEventListener('click', addItem);

    document.querySelectorAll('#bidroom-modal, #bidroom-new-modal').forEach(function (m) {
      m.addEventListener('click', function (e) {
        if (e.target === m) { m === $('bidroom-modal') ? closeDetail() : closeNew(); }
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if ($('bidroom-modal') && $('bidroom-modal').classList.contains('show')) closeDetail();
        if ($('bidroom-new-modal') && $('bidroom-new-modal').classList.contains('show')) closeNew();
      }
    });
  }

  /* ---------------------------------------------------------------- 공개 API */
  window.WELLCOP = window.WELLCOP || {};
  window.WELLCOP.bid = {
    items: allItems,
    counts: counts,
    hudHtml: hudHtml,
    renderHud: renderHud,
    openRoom: function () {
      var sec = $('bidroom');
      if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      renderAll();
    },
    openItem: openDetail
  };

  function init() {
    if (!$('bidroom')) return;
    bind();
    renderAll();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
