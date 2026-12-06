/* ============================================================================
   WELLCOP LAB · 법인 갱신 관리 (renewal-room.js)
   ----------------------------------------------------------------------------
   법인 자격·인증·계약 갱신 항목을 D-Day 로 관리합니다.
   담는 것: 항목명 · 만료일/마감일 · 현재 상태 · 반복 주기 · 필요 서류 체크리스트 · 관할/사이트
   담지 않는 것: 견적·계약 금액, 단가, 계좌번호, 개인 전화번호, 주민번호, 이메일, 계정
   (예외) 공공기관 대표번호는 담당자 확인용으로 표기할 수 있습니다. — 양산경찰서 생활안전과 055-392-0346
   이 파일은 공개 저장소에 그대로 배포됩니다. 값을 고칠 때도 같은 규칙을 지킵니다.
   ========================================================================== */
(function () {
  'use strict';

  var KEY = 'wellcop.renewal.v1';

  /* ---------------------------------------------------------------- 초기 데이터 */
  /* 2026-12-02 기준 확인된 사실만. 금액·연락처·계좌는 넣지 않습니다. */
  var SEED = [
    {
      id: 'kica-cert',
      title: '한국전자인증 법인 공동인증서',
      kind: '인증서',
      authority: '한국전자인증',
      due: '2026-12-07',
      status: '임박',
      note: '법인 공동인증서 — 12/07 마감. 갱신 결제와 발급 완료를 오늘 확인합니다.',
      checklist: ['갱신 결제/발급 완료 확인', '인증서 저장·백업 확인']
    },
    {
      id: 'kica-sw',
      title: '한국전자인증 소프트웨어 갱신',
      kind: '인증서',
      authority: '한국전자인증',
      due: '2026-12-07',
      status: '임박',
      note: '소프트웨어 갱신도 12/07 마감 — 공동인증서와 함께 결제·등록을 확인합니다.',
      checklist: ['갱신 대상·수량 확인', '결제·등록 완료 확인']
    },
    {
      id: 'dpc-security',
      title: '직접생산확인증명서 · 시설물경비서비스',
      kind: '직접생산확인',
      code: '9212159901',
      authority: 'SMPP 공공구매종합정보망',
      due: '2023-10-12',
      status: '만료',
      note: '기존 증명서 유효기간 만료 — SMPP에서 재신청 발급 이력을 다시 확인합니다.',
      checklist: [
        '2025년 재신청 발급 여부 SMPP 조회',
        '대표자(오은향) 사업자·등기·허가증 일치 확인',
        '시설경비업 허가 + 일반경비원 10명·경비지도사 1명 요건 확인',
        '교육장 임대차계약 갱신 확인'
      ]
    },
    {
      id: 'dpc-access',
      title: '직접생산확인증명서 · 출입통제시스템',
      kind: '직접생산확인',
      code: '4617161901',
      authority: 'SMPP 공공구매종합정보망',
      due: '2025-07-20',
      status: '만료',
      note: '2025-07-20 만료 — 신규 재발급 서류를 준비합니다.',
      checklist: [
        '대표자 일치 사업자등록증명·법인등기부등본',
        '4대보험 가입자 명부(신청일 7일 이내)',
        '검사설비 교정성적서(1년 이내)',
        '최근 1년 원부자재 구입 3건·전기요금 내역',
        '생산계획서(정보통신 경력수첩·KC인증·저작권등록증 보유)'
      ]
    },
    {
      id: 'dpc-isms',
      title: '직접생산확인증명서 · 정보시스템유지관리서비스',
      kind: '직접생산확인',
      code: '8111189901',
      authority: 'SMPP 공공구매종합정보망',
      due: '',
      status: '확인필요',
      note: '경남 관공서 정보통신설비 유지보수 공고가 거의 필수로 요구하는데 보유 기록이 없습니다. 2028년 물량(2027년 12월 공고)을 겨냥해 지금 취득 절차를 시작할지 결정합니다. 양산 웅상건은 8111229901 대체를 허용합니다.',
      checklist: [
        '공고문 필수 서류로 실제 요구 여부 확인',
        '취득 대상 품목·규격 확인',
        'SW사업자(1468)·정보통신공사업(0036) 등록과 함께 준비',
        '신청 일정·심사 기간 계산해 2027년 12월 전 취득'
      ]
    },
    {
      id: 'police-license',
      title: '경비업허가증 대표자 변경',
      kind: '허가',
      authority: '경찰민원24',
      due: '',
      status: '진행중',
      note: '수수료 승인과 변경 허가증 발급을 확인합니다. 시설경비·기계경비 허가 범위도 함께 봅니다.',
      checklist: [
        '수수료 승인 및 변경 허가증 발급 확인',
        '시설경비·기계경비 허가 범위 확인'
      ]
    },
    {
      id: 'edu-lease',
      title: '교육장 임대차계약',
      kind: '계약',
      authority: '임대인',
      site: '물금읍 증산역로 162, 304호',
      due: '2025-02-28',
      status: '만료',
      note: '기존 계약 만료 — 갱신 계약서와 최근 임차료 이체내역을 확인합니다.',
      checklist: [
        '갱신 임대차계약서 확보',
        '최근 3개월 임차료 이체내역(임대인 일치 확인)'
      ]
    },
    {
      id: 'registry-check',
      title: '소프트웨어사업자 / 정보통신공사업 / 소독업 신고 정기 점검',
      kind: '신고',
      authority: '신고 관할',
      due: '',
      status: '점검',
      note: '대표자·소재지 변경이 각 신고에 반영됐는지 정기 점검합니다.',
      checklist: ['대표자(오은향) 및 소재지 변경 반영 여부 확인']
    },
    {
      id: 'police-patrol',
      title: '경비원 순회지도점검 · 직무교육',
      kind: '정기 서류',
      cycle: '매월',
      cycleLabel: '매월 1회',
      authority: '양산경찰서 생활안전과',
      due: '',
      status: '점검',
      note: '매월 1회 순회지도점검과 직무교육을 실시하고 일지·서명부를 보관합니다.',
      checklist: [
        '경비원 순회지도점검 실시 및 일지 작성',
        '경비원 직무교육 실시 및 서명부 보관'
      ]
    },
    {
      id: 'police-quarterly',
      title: '경찰보고 (양산경찰서 생활안전계)',
      kind: '정기 서류',
      cycle: '3개월',
      cycleLabel: '3개월(분기) 1회',
      authority: '양산경찰서 생활안전과',
      phone: '055-392-0346',
      due: '',
      status: '점검',
      note: '분기마다 경찰보고 서류를 작성해 생활안전계로 보내고, 보낸 뒤 담당자에게 확인전화까지 넣습니다.',
      checklist: [
        '분기별 경찰보고 서류 작성',
        '양산경찰서 생활안전계 이메일 발송',
        '발송 후 담당자 확인전화 필수 (055-392-0346)'
      ]
    },
    {
      id: 'police-annual',
      title: '지방청 경찰보고 (경남경찰청)',
      kind: '정기 서류',
      cycle: '1년',
      cycleLabel: '연 1회',
      authority: '경남경찰청',
      due: '',
      status: '점검',
      note: '연 1회 경비업 운영 실적과 정기 서류를 취합해 지방청에 제출하고 접수 여부를 확인합니다.',
      checklist: [
        '연간 경비업 운영 실적 및 정기 서류 취합',
        '지방청 제출 및 접수 확인'
      ]
    }
  ];

  var STATUSES = ['진행중', '만료', '확인필요', '점검', '완료'];
  var STATUS_LABEL = {
    '진행중': '진행중', '만료': '만료', '완료': '완료',
    '확인필요': '확인 필요', '점검': '점검', '임박': '임박', '긴급': '긴급'
  };
  var BUCKET_RANK = { expired: 0, soon: 1, active: 2, normal: 3, done: 4 };
  var CYCLE_RANK = { '매월': 0, '3개월': 1, '1년': 2 };

  /* ---------------------------------------------------------------- 저장소 */
  var state = load();
  var filter = 'all';
  var query = '';
  var openId = null;

  function load() {
    var base = { status: {}, checks: {}, notes: {}, extras: [], deleted: [] };
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return base;
      var p = JSON.parse(raw) || {};
      return {
        status: p.status || {},
        checks: p.checks || {},
        notes: p.notes || {},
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
    if (d === null) return '기한 미정';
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
    if (!iso) return '기한 미정';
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
    var checks = src.checklist || [];
    var saved = state.checks[id];
    var list = checks.map(function (t, i) {
      if (typeof t === 'object') return { t: t.t, done: !!t.done };
      return { t: t, done: !!(saved && saved[i]) };
    });
    var status = state.status[id] || src.status || '진행중';
    var d = ddayOf(src.due);
    var item = {
      id: id, title: src.title, kind: src.kind || '', code: src.code || '',
      authority: src.authority || '', site: src.site || '',
      cycle: src.cycle || '', cycleLabel: src.cycleLabel || src.cycle || '',
      phone: src.phone || '',
      due: src.due || '', status: status, dday: d,
      note: state.notes[id] !== undefined ? state.notes[id] : (src.note || ''),
      checklist: list, isExtra: isExtra
    };
    item.doneCount = list.filter(function (c) { return c.done; }).length;
    item.bucket = bucketOf(item);
    return item;
  }

  function bucketOf(it) {
    if (it.status === '완료') return 'done';
    if (it.dday === null) {
      if (it.status === '만료') return 'expired';
      if (it.status === '진행중') return 'active';
      return 'normal';
    }
    if (it.dday < 0) return 'expired';
    if (it.dday <= 30) return 'soon';
    if (it.status === '진행중') return 'active';
    return 'normal';
  }

  function counts() {
    var c = { all: 0, expired: 0, soon: 0, active: 0, normal: 0, done: 0 };
    allItems().forEach(function (it) { c.all++; c[it.bucket]++; });
    return c;
  }

  function sortedItems() {
    return allItems().sort(function (a, b) {
      var r = BUCKET_RANK[a.bucket] - BUCKET_RANK[b.bucket];
      if (r !== 0) return r;
      var da = a.dday === null ? 99999 : a.dday;
      var db = b.dday === null ? 99999 : b.dday;
      if (da !== db) return da - db;
      var ca = a.cycle ? (CYCLE_RANK[a.cycle] + 1) : 0;
      var cb = b.cycle ? (CYCLE_RANK[b.cycle] + 1) : 0;
      if (ca !== cb) return ca - cb;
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
    if (filter === 'normal') return it.bucket === 'normal';
    return it.bucket === filter;
  }

  function byQuery(it) {
    if (!query) return true;
    var q = query.toLowerCase();
    var hay = [it.title, it.kind, it.authority, it.site, it.code, it.cycleLabel, it.note]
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

  function badgeClass(it) { return 'rn-badge st-' + (it.status === '확인필요' ? 'check' : it.status); }

  function badge(it) {
    return '<span class="' + badgeClass(it) + '">' + esc(STATUS_LABEL[it.status] || it.status) + '</span>';
  }

  function setBadge(el, it) {
    if (!el) return;
    el.className = badgeClass(it);
    el.textContent = STATUS_LABEL[it.status] || it.status;
  }

  function ddayChip(it) {
    return '<span class="rn-dday ' + ddayClass(it.dday) + '">' + ddayText(it.dday) + '</span>';
  }

  function cycleChip(it) {
    if (!it.cycleLabel) return '';
    return '<span class="rn-cycle" title="반복 주기 ' + esc(it.cycleLabel) + '">🔁 ' + esc(it.cycleLabel) + '</span>';
  }

  function progressBar(it) {
    var pct = it.checklist.length ? Math.round((it.doneCount / it.checklist.length) * 100) : 0;
    return '<div class="rn-bar" role="img" aria-label="체크리스트 ' + it.doneCount + '/' + it.checklist.length + '">' +
      '<i style="width:' + pct + '%"></i></div>';
  }

  /* ---------------------------------------------------------------- 요약 카드 */
  function renderSummary() {
    var box = $('rn-summary');
    if (!box) return;
    var c = counts();
    var cards = [
      { key: 'all', label: '전체 항목', value: c.all, note: '법인 갱신 항목', ico: '📚' },
      { key: 'expired', label: '만료·긴급', value: c.expired, note: '기한 지남', ico: '⛔' },
      { key: 'soon', label: '임박(30일 내)', value: c.soon, note: 'D-30 안쪽', ico: '⏰' },
      { key: 'active', label: '진행중', value: c.active, note: '서류 준비 중', ico: '🛠️' },
      { key: 'normal', label: '정상·점검', value: c.normal, note: '정기 점검 포함', ico: '✅' }
    ];
    box.innerHTML = cards.map(function (k) {
      return '<button class="rn-sum' + (filter === k.key ? ' is-active' : '') + '" type="button" data-rn-filter="' + k.key + '">' +
        '<span class="rn-sum-ico" aria-hidden="true">' + k.ico + '</span>' +
        '<span class="rn-sum-body"><b>' + k.value + '</b><span>' + k.label + '</span><small>' + k.note + '</small></span>' +
        '</button>';
    }).join('');
    var near = $('rn-nearest');
    if (near) {
      var c2 = counts();
      if (c2.expired > 0) near.innerHTML = '만료·긴급 <b>' + c2.expired + '건</b>';
      else {
        var soon = allItems().filter(function (it) { return it.dday !== null && it.dday >= 0 && it.status !== '완료'; })
          .sort(function (a, b) { return a.dday - b.dday; })[0];
        near.innerHTML = soon ? '가장 급한 마감 <b>' + ddayText(soon.dday) + '</b>' : '마감 <b>없음</b>';
      }
    }
    var tab = $('rn-tab-count');
    if (tab) tab.textContent = c.all + '건';
  }

  /* ---------------------------------------------------------------- 필터 탭 */
  function renderTabs() {
    var box = $('rn-tabs');
    if (!box) return;
    var c = counts();
    var tabs = [
      { key: 'all', label: '전체', n: c.all },
      { key: 'expired', label: '만료·긴급', n: c.expired },
      { key: 'soon', label: '임박', n: c.soon },
      { key: 'active', label: '진행중', n: c.active },
      { key: 'normal', label: '정상·점검', n: c.normal },
      { key: 'done', label: '완료', n: c.done }
    ];
    box.innerHTML = tabs.map(function (t) {
      return '<button class="rn-tab' + (filter === t.key ? ' is-active' : '') + '" type="button" role="tab"' +
        ' aria-selected="' + (filter === t.key) + '" data-rn-filter="' + t.key + '">' +
        esc(t.label) + ' <b>' + t.n + '</b></button>';
    }).join('');
  }

  /* ---------------------------------------------------------------- 목록 */
  function renderGrid() {
    var box = $('rn-grid');
    if (!box) return;
    var list = sortedItems().filter(byFilter).filter(byQuery);
    if (!list.length) {
      box.innerHTML = '<div class="rn-empty"><b>조건에 맞는 항목이 없습니다.</b>' +
        '<span>필터를 바꾸거나 <b>＋ 새 항목</b>으로 갱신 항목을 추가하세요.</span></div>';
      return;
    }
    box.innerHTML = list.map(function (it) {
      var pending = it.checklist.filter(function (c) { return !c.done; }).slice(0, 2);
      var meta = [];
      if (it.authority) meta.push('🏛 ' + esc(it.authority));
      if (it.kind) meta.push(esc(it.kind));
      if (it.code) meta.push('코드 ' + esc(it.code));
      if (it.site) meta.push('📍 ' + esc(it.site));
      return '<article class="rn-card" data-bucket="' + it.bucket + '" data-rn-open="' + esc(it.id) + '" tabindex="0" role="button" aria-label="' + esc(it.title) + ' 상세 열기">' +
        '<div class="rn-card-top">' + badge(it) + cycleChip(it) + ddayChip(it) + '</div>' +
        '<h3 class="rn-card-title">' + esc(it.title) + '</h3>' +
        '<p class="rn-card-meta">' + (meta.join(' · ') || '관할 미정') + '</p>' +
        '<div class="rn-card-due"><span>만료·마감</span><b>' + fmtDate(it.due) + '</b></div>' +
        progressBar(it) +
        '<div class="rn-card-foot">' +
          '<span class="rn-count">서류 <b>' + it.doneCount + '</b>/' + it.checklist.length + '</span>' +
          '<span class="rn-next">' + (pending.length ? '다음: ' + esc(pending[0].t) : (it.checklist.length ? '서류 준비 완료' : '서류 없음')) + '</span>' +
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
    var chip = $('hdr-renewal');
    if (!chip) return;
    var c = counts();
    if (c.expired > 0) chip.innerHTML = '⚖️ 갱신 <b>만료 ' + c.expired + '</b>';
    else {
      var soon = allItems().filter(function (it) { return it.dday !== null && it.dday >= 0 && it.status !== '완료'; })
        .sort(function (a, b) { return a.dday - b.dday; })[0];
      chip.innerHTML = '⚖️ 갱신 <b>' + (soon ? ddayText(soon.dday) : '정상') + '</b>';
    }
  }

  /* ---------------------------------------------------------------- 상세 모달 */
  function openDetail(id) {
    var it = findItem(id);
    if (!it) return;
    openId = id;
    var modal = $('renewal-modal');
    if (!modal) return;
    $('rn-modal-title').textContent = it.title;
    setBadge($('rn-modal-badge'), it);
    var metaBits = [];
    if (it.authority) metaBits.push('관할 · ' + it.authority);
    if (it.kind) metaBits.push(it.kind);
    if (it.code) metaBits.push('코드 ' + it.code);
    if (it.site) metaBits.push(it.site);
    if (it.cycleLabel) metaBits.push('주기 · ' + it.cycleLabel);
    if (it.phone) metaBits.push('☎ ' + it.phone);
    $('rn-modal-meta').textContent = metaBits.join(' · ') || '관할 미정';
    $('rn-modal-dday').innerHTML = '<span class="rn-dday ' + ddayClass(it.dday) + '">' + ddayText(it.dday) + '</span>' +
      '<span class="rn-modal-due">만료·마감 <b>' + fmtDate(it.due) + '</b></span>';
    $('rn-status-row').innerHTML = '<span class="rn-status-label">상태</span>' + STATUSES.map(function (s) {
      return '<button class="rn-status' + (it.status === s ? ' is-active' : '') + '" type="button" data-rn-status="' + s + '">' + STATUS_LABEL[s] + '</button>';
    }).join('');
    renderChecklist(it);
    $('rn-modal-memo').value = it.note || '';
    $('rn-modal-delete').style.display = it.isExtra || SEED.some(function (s) { return s.id === it.id; }) ? '' : 'none';
    modal.classList.add('show');
    modal.setAttribute('aria-hidden', 'false');
  }

  function renderChecklist(it) {
    var ul = $('rn-modal-checklist');
    if (!ul) return;
    if (!it.checklist.length) {
      ul.innerHTML = '<li class="rn-check-empty">등록된 서류가 없습니다.</li>';
    } else {
      ul.innerHTML = it.checklist.map(function (c, i) {
        return '<li class="rn-check' + (c.done ? ' done' : '') + '">' +
          '<label><input type="checkbox" data-rn-check="' + esc(it.id) + '" data-idx="' + i + '"' + (c.done ? ' checked' : '') + ' />' +
          '<span class="rn-check-box" aria-hidden="true"></span>' +
          '<span class="rn-check-text">' + esc(c.t) + '</span></label></li>';
      }).join('');
    }
    var pr = $('rn-modal-progress');
    if (pr) pr.textContent = it.doneCount + ' / ' + it.checklist.length + ' 완료';
  }

  function closeDetail() {
    var modal = $('renewal-modal');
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
    var arr = (state.checks[id] || []).slice();
    arr[idx] = !target.done;
    state.checks[id] = arr;
    save();
    var fresh = findItem(id);
    if (openId === id) {
      renderChecklist(fresh);
    }
    renderAll();
    if (fresh) {
      var card = document.querySelector('[data-rn-open="' + id + '"]');
      if (card) card.classList.add('rn-pulse');
    }
    var hud = $('hud-body');
    if (hud && hud.getAttribute('data-rn-hud') === '1') renderHud();
  }

  function setStatus(id, status) {
    state.status[id] = status;
    save();
    var it = findItem(id);
    if (openId === id && it) {
      setBadge($('rn-modal-badge'), it);
      var row = $('rn-status-row');
      if (row) row.querySelectorAll('[data-rn-status]').forEach(function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-rn-status') === status);
      });
    }
    renderAll();
  }

  function deleteItem(id) {
    var it = findItem(id);
    if (!it) return;
    var msg = '“' + it.title + '” 항목을 목록에서 지울까요?\n체크한 서류 기록도 함께 지워집니다.';
    if (!window.confirm(msg)) return;
    if (it.isExtra) {
      state.extras = state.extras.filter(function (x) { return x.id !== id; });
    } else if (state.deleted.indexOf(id) === -1) {
      state.deleted.push(id);
    }
    delete state.checks[id];
    delete state.status[id];
    delete state.notes[id];
    save();
    closeDetail();
    renderAll();
  }

  /* ---------------------------------------------------------------- 새 항목 */
  function openNew() {
    var modal = $('renewal-new-modal');
    if (!modal) return;
    $('rn-new-title').value = '';
    $('rn-new-authority').value = '';
    $('rn-new-due').value = '';
    $('rn-new-status').value = '진행중';
    $('rn-new-checklist').value = '';
    modal.classList.add('show');
    modal.setAttribute('aria-hidden', 'false');
    setTimeout(function () { $('rn-new-title').focus(); }, 30);
  }

  function closeNew() {
    var modal = $('renewal-new-modal');
    if (!modal) return;
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden', 'true');
  }

  function addItem() {
    var title = $('rn-new-title').value.trim();
    if (!title) { $('rn-new-title').focus(); return; }
    var lines = $('rn-new-checklist').value.split('\n')
      .map(function (s) { return s.replace(/^[\s\-•·\d\.\)]+/, '').trim(); })
      .filter(function (s) { return s.length > 0; });
    var id = 'x-' + Date.now().toString(36);
    state.extras.push({
      id: id,
      title: title,
      authority: $('rn-new-authority').value.trim(),
      due: $('rn-new-due').value,
      status: $('rn-new-status').value,
      kind: '직접 추가',
      checklist: lines
    });
    save();
    closeNew();
    renderAll();
    openDetail(id);
  }

  /* ---------------------------------------------------------------- 초기화 */
  function resetAll() {
    if (!window.confirm('이 브라우저에 저장한 체크·상태·메모를 모두 지우고 처음 데이터로 되돌릴까요?')) return;
    try { localStorage.removeItem(KEY); } catch (e) {}
    state = load();
    filter = 'all';
    query = '';
    var s = $('rn-search'); if (s) s.value = '';
    renderAll();
  }

  /* ---------------------------------------------------------------- 3D HUD */
  function hudHtml() {
    var c = counts();
    var list = sortedItems().filter(function (it) { return it.bucket !== 'done' && it.dday !== null; }).slice(0, 3);
    var cycles = sortedItems().filter(function (it) { return it.cycleLabel && it.bucket !== 'done'; });
    var html = '<h5>갱신 현황</h5>' +
      '<p class="rn-hud-sum"><span class="bad red">만료 ' + c.expired + '</span>' +
      '<span class="bad gold">임박 ' + c.soon + '</span>' +
      '<span class="bad blue">진행 ' + c.active + '</span>' +
      '<span class="bad green">정상 ' + c.normal + '</span></p>';
    if (cycles.length) {
      html += '<h5>정기 서류 · 경찰서 보고</h5><ul class="rn-hud-list rn-hud-cycle">' + cycles.map(function (it) {
        return '<li><span class="rn-hud-t">' + cycleChip(it) + ' ' + esc(it.title) + '</span>' +
          '<span class="rn-hud-p">' + it.doneCount + '/' + it.checklist.length + '</span></li>';
      }).join('') + '</ul>';
    }
    html += '<h5>가까운 마감</h5><ul class="rn-hud-list">' + list.map(function (it) {
      return '<li><span class="rn-hud-t">' + badge(it) + ' ' + esc(it.title) + '</span>' +
        '<span class="rn-dday ' + ddayClass(it.dday) + '">' + ddayText(it.dday) + '</span>' +
        '<span class="rn-hud-p">서류 ' + it.doneCount + '/' + it.checklist.length + '</span></li>';
    }).join('') + '</ul>';
    html += '<div class="hud-links"><a href="#renewal" data-goto="renewal">' +
      '<span aria-hidden="true">⚖️</span><span>법인 갱신 관리 전체 열기</span><span class="out" aria-hidden="true">↘</span></a></div>';
    return html;
  }

  function renderHud() {
    var hud = $('hud-body');
    if (!hud) return;
    hud.setAttribute('data-rn-hud', '1');
    hud.innerHTML = hudHtml();
  }

  /* ---------------------------------------------------------------- 이벤트 */
  function bind() {
    document.addEventListener('click', function (e) {
      var t = e.target;
      var f = t.closest ? t.closest('[data-rn-filter]') : null;
      if (f) {
        filter = f.getAttribute('data-rn-filter');
        renderAll();
        var sec = $('renewal');
        if (sec && window.matchMedia && window.matchMedia('(max-width: 640px)').matches) {
          var grid = $('rn-grid');
          if (grid) grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        return;
      }
      var g = t.closest ? t.closest('[data-goto]') : null;
      if (g) {
        e.preventDefault();
        var target = $(g.getAttribute('data-goto'));
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        var hud = $('world-hud');
        if (hud) hud.classList.remove('show');
        return;
      }
      var o = t.closest ? t.closest('[data-rn-open]') : null;
      if (o) { openDetail(o.getAttribute('data-rn-open')); return; }
      var st = t.closest ? t.closest('[data-rn-status]') : null;
      if (st && openId) { setStatus(openId, st.getAttribute('data-rn-status')); return; }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var card = e.target && e.target.closest ? e.target.closest('[data-rn-open]') : null;
      if (card && e.target.classList.contains('rn-card')) {
        e.preventDefault();
        openDetail(card.getAttribute('data-rn-open'));
      }
    });

    document.addEventListener('change', function (e) {
      var t = e.target;
      if (t && t.matches && t.matches('[data-rn-check]')) {
        toggleCheck(t.getAttribute('data-rn-check'), Number(t.getAttribute('data-idx')));
      }
    });

    var add = $('rn-add'); if (add) add.addEventListener('click', openNew);
    var jump = $('jump-renewal');
    if (jump) jump.addEventListener('click', function () {
      var sec = $('renewal');
      if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    var reset = $('rn-reset'); if (reset) reset.addEventListener('click', resetAll);
    var search = $('rn-search');
    if (search) search.addEventListener('input', function () {
      query = search.value.trim();
      renderGrid();
    });
    var close = $('rn-modal-close'); if (close) close.addEventListener('click', closeDetail);
    var saveBtn = $('rn-modal-save'); if (saveBtn) saveBtn.addEventListener('click', closeDetail);
    var del = $('rn-modal-delete');
    if (del) del.addEventListener('click', function () { if (openId) deleteItem(openId); });
    var memo = $('rn-modal-memo');
    if (memo) memo.addEventListener('input', function () {
      if (!openId) return;
      state.notes[openId] = memo.value;
      save();
    });
    var nClose = $('rn-new-close'); if (nClose) nClose.addEventListener('click', closeNew);
    var nCancel = $('rn-new-cancel'); if (nCancel) nCancel.addEventListener('click', closeNew);
    var nAdd = $('rn-new-add'); if (nAdd) nAdd.addEventListener('click', addItem);

    document.querySelectorAll('#renewal-modal, #renewal-new-modal').forEach(function (m) {
      m.addEventListener('click', function (e) {
        if (e.target === m) { m === $('renewal-modal') ? closeDetail() : closeNew(); }
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if ($('renewal-modal').classList.contains('show')) closeDetail();
        if ($('renewal-new-modal').classList.contains('show')) closeNew();
      }
    });
  }

  /* ---------------------------------------------------------------- 공개 API */
  window.WELLCOP = window.WELLCOP || {};
  window.WELLCOP.renewal = {
    items: allItems,
    counts: counts,
    hudHtml: hudHtml,
    renderHud: renderHud,
    openRoom: function () {
      var sec = $('renewal');
      if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      renderAll();
    },
    openItem: openDetail
  };

  function init() {
    if (!$('renewal')) return;
    bind();
    renderAll();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
