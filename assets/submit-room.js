/* ============================================================================
   WELLCOP LAB · 📤 제출 서류 (submit-room.js)  v2.3.3
   ----------------------------------------------------------------------------
   '우리가 기관·지자체·조합에 내는 서류'만 모은 표시입니다.
   갱신 업무(🔄)와 섞지 않습니다 — 같은 항목이 양쪽에 겹쳐 보이지 않게 나눕니다.
     · 갱신 업무 = 기한이 돌아오면 다시 받아야 하는 자격·허가·인증·계약
     · 제출 서류 = 위원 지원·협회 설립·기관 정기 제출처럼 '밖으로 내는 서류'
   담는 것: 서류명 · 제출처 · 마감·발표일 · 상태 · 남은 준비물 · 체크리스트
   담지 않는 것: 금액, 계좌, 개인 연락처, 이메일, 사업자번호, 실명
   이 파일은 공개 저장소에 그대로 배포됩니다.
   ========================================================================== */
(function () {
  'use strict';

  var KEY = 'wellcop.submit.v1';

  /* 2026-12-13 기준 확인된 사실만. 상태는 확인된 데까지만 올립니다. */
  var SEED = [
    {
      id: 'ys-sdg-committee',
      title: '양산시 지속가능발전위원회 위원 지원',
      to: '양산시청 기획예산담당관',
      due: '2026-12-15',
      dueNote: '12-15 선정자 발표',
      status: '결과 대기',
      next: '12-15 발표 확인 — 개별 통지와 시 공고를 함께 봅니다',
      note: '공고 제2026-3309호 · 12-02 지원서와 증빙 13건을 메일로 접수 완료 · 발표 12-15 · 임기 2년(1회 연임).',
      checklist: [
        { t: '지원서·개인정보 동의서 작성·날인', done: true },
        { t: '증빙 13건 정리해 메일 접수', done: true },
        '12-15 선정자 발표 확인(개별 통지·공고)',
        '선정되면 위촉 서류 제출'
      ]
    },
    {
      id: 'gn-committee',
      title: '경남 지역 위원·평가위원 모집 지원',
      to: '경남 시군 (함안군·통영시·거제시·밀양시·사천시·창원시)',
      due: '2026-12-14',
      dueNote: '가장 급한 마감 12-14 함안군',
      status: '검토 중',
      next: '함안군 소하천관리위 12-14 마감 — 지원할 곳 한두 곳 고르기',
      note: '경남 27건 모집 중 마감 임박 8건입니다. 12-14 함안군 소하천관리위원회, 12-15 통영시 고향사랑 답례품 선정위원, 12-16 거제시 지방세심의위원회, 12-17 거제시 기부심사·밀양 공공산후조리원·사천 자원회수센터·창원공예오픈스튜디오, 12-18 창원시 덕동물재생센터 수질TMS 유지보수 평가위원. 목록: wiwon.zipgap.co.kr/region/경남/ · wnara.kr/region/gyeongnam/',
      checklist: [
        '후보 목록에서 지원할 위원회 고르기',
        '신청서·이력 증빙 준비',
        '기한 내 접수(메일·방문)',
        '접수 확인'
      ]
    },
    {
      id: 'association-setup',
      title: '부울경 스마트안전돌봄협회 설립 서류',
      to: '발기인·창립총회 (임의단체 · 별도 신고 없음)',
      go: 'assoc',
      goLabel: '🏛️ 협회 설립실 열기',
      due: '2026-12-17',
      dueNote: '4일 내 출범 목표',
      status: '준비 중',
      next: '규약·발기인 명부·창립총회 의사록·가입신청서 초안 완성',
      note: '임의단체 협회라 규약·발기인 명부·창립총회 의사록·가입신청서가 출범 서류의 전부입니다. 정관에 국제 교류·해외 진출 조항을 넣고, 쌓이면 경남도에 사단법인 허가를 냅니다.',
      checklist: [
        '발기인 6인 동의·명부 작성',
        '규약(정관) 초안 — 국제 교류·해외 진출 조항 포함',
        '창립총회 의사록',
        '가입신청서',
        '회비 통장·회원명부',
        '역할 분리 규정(웰캅 이익단체로 보이지 않게)'
      ]
    },
    {
      id: 'yssisul-monthly',
      title: '양산시설관리공단 정기 제출 서류',
      to: '양산시설관리공단',
      due: '2026-12-15',
      dueNote: '매달 15일 마감',
      status: '준비 중',
      next: '12-15 마감분 작성·제출 · 11-15분 완료 여부도 확인',
      note: '매달 15일이 마감입니다. 11-15 마감분은 완료 여부가 확인되지 않았습니다.',
      checklist: [
        '이번 달 서류 작성',
        '제출·접수 확인',
        '11-15분 완료 여부 확인'
      ]
    }
  ];

  var STATUSES = ['준비 중', '제출 완료', '결과 대기', '검토 중', '미제출'];
  var STATUS_CLASS = {
    '준비 중': 'st-진행중',
    '제출 완료': 'st-완료',
    '결과 대기': 'st-check',
    '검토 중': 'st-점검',
    '미제출': 'st-만료'
  };
  var BUCKET_RANK = { '미제출': 0, '준비 중': 1, '결과 대기': 2, '검토 중': 3, '제출 완료': 4 };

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
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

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

  /* D-30 이내 빨강 · D-60 이내 노랑 */
  function ddayClass(d) {
    if (d === null) return 'none';
    if (d < 0) return 'over';
    if (d <= 30) return 'urgent';
    if (d <= 60) return 'warn';
    return 'ok';
  }

  function fmtDate(iso) {
    if (!iso) return '기한 미정';
    var p = String(iso).split('-');
    if (p.length !== 3) return iso;
    return p[0] + '.' + p[1] + '.' + p[2];
  }

  function makeItem(src, isExtra) {
    var id = src.id;
    var checks = src.checklist || [];
    var saved = state.checks[id];
    var list = checks.map(function (t, i) {
      if (typeof t === 'object') return { t: t.t, done: t.done === undefined ? !!(saved && saved[i]) : !!t.done };
      return { t: t, done: !!(saved && saved[i]) };
    });
    var item = {
      id: id, title: src.title, to: src.to || '', due: src.due || '',
      dueNote: src.dueNote || '', status: state.status[id] || src.status || '준비 중',
      dday: ddayOf(src.due),
      next: src.next || '',
      go: src.go || '', goLabel: src.goLabel || '',
      note: state.notes[id] !== undefined ? state.notes[id] : (src.note || ''),
      checklist: list, isExtra: isExtra
    };
    item.doneCount = list.filter(function (c) { return c.done; }).length;
    return item;
  }

  function allItems() {
    var out = [];
    SEED.forEach(function (s) {
      if (state.deleted.indexOf(s.id) !== -1) return;
      out.push(makeItem(s, false));
    });
    state.extras.forEach(function (x) { out.push(makeItem(x, true)); });
    return out;
  }

  function counts() {
    var c = { all: 0, '준비 중': 0, '제출 완료': 0, '결과 대기': 0, '검토 중': 0, '미제출': 0 };
    allItems().forEach(function (it) { c.all++; if (c[it.status] !== undefined) c[it.status]++; });
    return c;
  }

  function sortedItems() {
    return allItems().sort(function (a, b) {
      var r = (BUCKET_RANK[a.status] === undefined ? 9 : BUCKET_RANK[a.status]) -
              (BUCKET_RANK[b.status] === undefined ? 9 : BUCKET_RANK[b.status]);
      if (r !== 0) return r;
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

  function badge(it) {
    return '<span class="rn-badge ' + (STATUS_CLASS[it.status] || 'st-점검') + '">' + esc(it.status) + '</span>';
  }

  function ddayChip(it) {
    return '<span class="rn-dday ' + ddayClass(it.dday) + '">' + ddayText(it.dday) + '</span>';
  }

  function progressBar(it) {
    var pct = it.checklist.length ? Math.round((it.doneCount / it.checklist.length) * 100) : 0;
    return '<div class="rn-bar" role="img" aria-label="준비 ' + it.doneCount + '/' + it.checklist.length + '">' +
      '<i style="width:' + pct + '%"></i></div>';
  }

  /* ---------------------------------------------------------------- 요약·탭 */
  function renderSummary() {
    var box = $('sb-summary');
    if (!box) return;
    var c = counts();
    var cards = [
      { key: 'all', label: '전체 제출 서류', value: c.all, note: '밖으로 내는 서류', ico: '📤' },
      { key: '결과 대기', label: '결과 대기', value: c['결과 대기'], note: '발표·회신 기다림', ico: '⏳' },
      { key: '준비 중', label: '준비 중', value: c['준비 중'], note: '서류 작성 중', ico: '🛠️' },
      { key: '검토 중', label: '검토 중', value: c['검토 중'], note: '낼지 고르는 중', ico: '🔎' },
      { key: '미제출', label: '미제출', value: c['미제출'], note: '아직 안 냄', ico: '❗' },
      { key: '제출 완료', label: '제출 완료', value: c['제출 완료'], note: '접수 끝', ico: '✅' }
    ];
    box.innerHTML = cards.map(function (k) {
      return '<button class="rn-sum' + (filter === k.key ? ' is-active' : '') + '" type="button" data-sb-filter="' + k.key + '">' +
        '<span class="rn-sum-ico" aria-hidden="true">' + k.ico + '</span>' +
        '<span class="rn-sum-body"><b>' + k.value + '</b><span>' + k.label + '</span><small>' + k.note + '</small></span>' +
        '</button>';
    }).join('');
    var near = $('sb-nearest');
    if (near) {
      var urgent = allItems().filter(function (it) {
        return it.dday !== null && it.dday >= 0 && it.status !== '제출 완료';
      }).sort(function (a, b) { return a.dday - b.dday; })[0];
      near.innerHTML = urgent ? '가장 급한 기한 <b>' + ddayText(urgent.dday) + '</b>' : '기한 <b>없음</b>';
    }
    var tab = $('sb-count');
    if (tab) tab.textContent = c.all + '건';
  }

  function renderTabs() {
    var box = $('sb-tabs');
    if (!box) return;
    var c = counts();
    var tabs = [
      { key: 'all', label: '전체', n: c.all },
      { key: '결과 대기', label: '결과 대기', n: c['결과 대기'] },
      { key: '준비 중', label: '준비 중', n: c['준비 중'] },
      { key: '검토 중', label: '검토 중', n: c['검토 중'] },
      { key: '미제출', label: '미제출', n: c['미제출'] },
      { key: '제출 완료', label: '제출 완료', n: c['제출 완료'] }
    ];
    box.innerHTML = tabs.map(function (t) {
      return '<button class="rn-tab' + (filter === t.key ? ' is-active' : '') + '" type="button" role="tab"' +
        ' aria-selected="' + (filter === t.key) + '" data-sb-filter="' + esc(t.key) + '">' +
        esc(t.label) + ' <b>' + t.n + '</b></button>';
    }).join('');
  }

  function renderGrid() {
    var box = $('sb-grid');
    if (!box) return;
    var list = sortedItems().filter(function (it) {
      if (filter !== 'all' && it.status !== filter) return false;
      if (!query) return true;
      var q = query.toLowerCase();
      var hay = [it.title, it.to, it.dueNote, it.next, it.note]
        .concat(it.checklist.map(function (c) { return c.t; })).join(' ').toLowerCase();
      return hay.indexOf(q) !== -1;
    });
    if (!list.length) {
      box.innerHTML = '<div class="rn-empty"><b>조건에 맞는 제출 서류가 없습니다.</b>' +
        '<span>필터를 바꾸거나 <b>＋ 새 서류</b>로 추가하세요.</span></div>';
      return;
    }
    box.innerHTML = list.map(function (it) {
      var pending = it.checklist.filter(function (c) { return !c.done; }).slice(0, 1);
      return '<article class="rn-card" data-bucket="' + esc(it.status) + '" data-sb-open="' + esc(it.id) + '" tabindex="0" role="button" aria-label="' + esc(it.title) + ' 상세 열기">' +
        '<div class="rn-card-top">' + badge(it) + ddayChip(it) + '</div>' +
        '<h3 class="rn-card-title">' + esc(it.title) + '</h3>' +
        '<p class="rn-card-meta">🏛 ' + esc(it.to || '제출처 확인 필요') + '</p>' +
        '<div class="rn-card-due"><span>마감·발표</span><b>' + (it.due ? fmtDate(it.due) : '기한 미정') + '</b>' +
          (it.dueNote ? '<span class="sb-duenote">' + esc(it.dueNote) + '</span>' : '') + '</div>' +
        '<p class="sb-next">' + (it.next ? '남은 준비물 · ' + esc(it.next) : (pending.length ? '다음: ' + esc(pending[0].t) : '준비물 없음')) + '</p>' +
        progressBar(it) +
        '<div class="rn-card-foot">' +
          '<span class="rn-count">준비 <b>' + it.doneCount + '</b>/' + it.checklist.length + '</span>' +
          (it.go ? '<button class="sb-go" type="button" data-goto="' + esc(it.go) + '">' + esc(it.goLabel || '자세히') + ' ↗</button>' :
            '<span class="rn-next">' + esc(it.status) + '</span>') +
        '</div>' +
        '</article>';
    }).join('');
  }

  function renderHeaderChip() {
    var chip = $('hdr-submit');
    if (!chip) return;
    var c = counts();
    var urgent = allItems().filter(function (it) {
      return it.dday !== null && it.dday >= 0 && it.dday <= 30 && it.status !== '제출 완료';
    }).length;
    chip.innerHTML = '📤 제출 <b>' + (urgent ? 'D-30 ' + urgent + '건' : c.all + '건') + '</b>';
  }

  function renderAll() {
    renderSummary();
    renderTabs();
    renderGrid();
    renderHeaderChip();
    renderBand();
  }

  /* ---------------------------------------------------------------- 홈 요약 띠 */
  /* 홈 화면에서 갱신 업무와 제출 서류를 한눈에 — 두 영역이 따로 있다는 것을 바로 보이게. */
  function renderBand() {
    var band = $('ops-band');
    if (!band) return;
    var rn = (window.WELLCOP && window.WELLCOP.renewal) ? window.WELLCOP.renewal : null;
    var rnItems = rn ? rn.items() : [];
    var rnCount = rn ? rn.counts() : null;
    var rnList = rnItems.filter(function (it) { return it.status !== '완료' && it.dday !== null && it.dday <= 90; })
      .sort(function (a, b) {
        var aUp = a.dday >= 0 ? 0 : 1;
        var bUp = b.dday >= 0 ? 0 : 1;
        if (aUp !== bUp) return aUp - bUp;
        return aUp === 0 ? a.dday - b.dday : b.dday - a.dday;
      }).slice(0, 3);

    var sbItems = sortedItems();
    var sbList = sbItems.slice(0, 3);

    /* 🏛️ 협회 설립실 요약 — assoc-room.js 가 있으면 세 번째 칸으로 붙입니다. */
    var as = (window.WELLCOP && window.WELLCOP.assoc) ? window.WELLCOP.assoc : null;
    var asCol = '';
    if (as) {
      var ap = as.progress();
      var ad = as.dday();
      var adLabel = ad === null ? 'D-?' : (ad > 0 ? 'D-' + ad : (ad === 0 ? 'D-DAY' : 'D+' + Math.abs(ad)));
      var pkgN = (as.packageAxes ? as.packageAxes().length : 7);
      asCol =
        '<div class="ops-col ops-assoc">' +
          '<div class="ops-head"><b>🏛️ 협회 설립</b>' +
            '<span class="ops-badges"><span class="ops-b gold">발기인 ' + ap.founders + '인</span>' +
            '<span class="ops-b blue">동의서 ' + ap.consent + '/' + ap.founders + '</span>' +
            '<span class="ops-b">v2.3.6</span></span>' +
            '<button class="ops-go" type="button" data-goto="assoc">전체 열기 ↘</button></div>' +
          '<ul class="ops-list">' +
            '<li><span class="rn-dday ' + (ad !== null && ad <= 3 ? 'urgent' : 'ok') + '">' + adLabel + '</span>' +
              '<span class="ops-t">창립총회 12/17(목) 14:00~16:00</span>' +
              '<span class="ops-s">김해 · 발기인 6인</span></li>' +
            '<li><span class="rn-dday ok">준비</span>' +
              '<span class="ops-t">4일 로드맵 ' + ap.done + '/' + ap.total + '</span>' +
              '<span class="ops-s">체크 저장</span></li>' +
            '<li><span class="rn-dday ok">교육</span>' +
              '<span class="ops-t">스마트 안전돌봄 실무과정 16시간</span>' +
              '<span class="ops-s">설계안 완료 · 결정 대기</span></li>' +
            '<li><span class="rn-dday ok">상품</span>' +
              '<span class="ops-t">회원 서비스 표준 패키지 ' + pkgN + '개 축</span>' +
              '<span class="ops-s">웰캅 상품군 · 회원사 동등 등재</span></li>' +
          '</ul>' +
        '</div>';
    }

    band.innerHTML =
      '<div class="ops-col">' +
        '<div class="ops-head"><b>🔄 갱신 업무</b>' +
          (rnCount ? '<span class="ops-badges"><span class="ops-b red">만료 ' + rnCount.expired + '</span>' +
          '<span class="ops-b red2">D-30 ' + rnCount.urgent + '</span><span class="ops-b yellow">D-60 ' + rnCount.soon + '</span></span>' : '') +
          '<button class="ops-go" type="button" data-goto="renewal">전체 열기 ↘</button></div>' +
        '<ul class="ops-list">' + (rnList.length ? rnList.map(function (it) {
          return '<li><span class="rn-dday ' + ddayClass(it.dday) + '">' + (it.dday < 0 ? '만료' : ddayText(it.dday)) + '</span>' +
            '<span class="ops-t">' + esc(it.title) + '</span>' +
            '<span class="ops-s">' + esc(it.cycleLabel ? it.cycleLabel + ' · ' : '') + (it.due ? fmtDate(it.due) : '기한 확인 필요') + '</span></li>';
        }).join('') : '<li class="ops-empty">기한이 잡힌 갱신 업무가 없습니다.</li>') + '</ul>' +
      '</div>' +
      '<div class="ops-col">' +
        '<div class="ops-head"><b>📤 제출 서류</b>' +
          '<span class="ops-badges"><span class="ops-b gold">결과 대기 ' + counts()['결과 대기'] + '</span>' +
          '<span class="ops-b blue">준비 중 ' + counts()['준비 중'] + '</span></span>' +
          '<button class="ops-go" type="button" data-goto="submit">전체 열기 ↘</button></div>' +
        '<ul class="ops-list">' + (sbList.length ? sbList.map(function (it) {
          return '<li><span class="rn-dday ' + ddayClass(it.dday) + '">' + ddayText(it.dday) + '</span>' +
            '<span class="ops-t">' + esc(it.title) + '</span>' +
            '<span class="ops-s">' + esc(it.to) + ' · ' + esc(it.status) + '</span></li>';
        }).join('') : '<li class="ops-empty">등록된 제출 서류가 없습니다.</li>') + '</ul>' +
      '</div>' + asCol;
  }

  /* ---------------------------------------------------------------- 상세 */
  function openDetail(id) {
    var it = findItem(id);
    if (!it) return;
    openId = id;
    var modal = $('submit-modal');
    if (!modal) return;
    $('sb-modal-title').textContent = it.title;
    var b = $('sb-modal-badge');
    b.className = 'rn-badge ' + (STATUS_CLASS[it.status] || 'st-점검');
    b.textContent = it.status;
    var meta = [it.to ? '제출처 · ' + it.to : '', it.dueNote || ''].filter(Boolean).join(' · ');
    $('sb-modal-meta').textContent = meta || '제출처 확인 필요';
    $('sb-modal-dday').innerHTML = '<span class="rn-dday ' + ddayClass(it.dday) + '">' + ddayText(it.dday) + '</span>' +
      '<span class="rn-modal-due">마감·발표 <b>' + (it.due ? fmtDate(it.due) : '기한 미정') + '</b></span>';
    $('sb-status-row').innerHTML = '<span class="rn-status-label">상태</span>' + STATUSES.map(function (s) {
      return '<button class="rn-status' + (it.status === s ? ' is-active' : '') + '" type="button" data-sb-status="' + s + '">' + s + '</button>';
    }).join('');
    var goRow = $('sb-go-row');
    if (goRow) {
      goRow.innerHTML = it.go
        ? '<button class="sb-go" type="button" data-goto="' + esc(it.go) + '">' + esc(it.goLabel || '자세히') + ' ↗</button>' +
          '<span class="sb-go-note">4일 로드맵·서식 8종·교육 과정은 협회 설립실에서 봅니다</span>'
        : '';
    }
    renderChecklist(it);
    $('sb-modal-memo').value = it.note || '';
    modal.classList.add('show');
    modal.setAttribute('aria-hidden', 'false');
  }

  function renderChecklist(it) {
    var ul = $('sb-modal-checklist');
    if (!ul) return;
    ul.innerHTML = it.checklist.length ? it.checklist.map(function (c, i) {
      return '<li class="rn-check' + (c.done ? ' done' : '') + '">' +
        '<label><input type="checkbox" data-sb-check="' + esc(it.id) + '" data-idx="' + i + '"' + (c.done ? ' checked' : '') + ' />' +
        '<span class="rn-check-box" aria-hidden="true"></span>' +
        '<span class="rn-check-text">' + esc(c.t) + '</span></label></li>';
    }).join('') : '<li class="rn-check-empty">등록된 준비물이 없습니다.</li>';
    var pr = $('sb-modal-progress');
    if (pr) pr.textContent = it.doneCount + ' / ' + it.checklist.length + ' 완료';
  }

  function closeDetail() {
    var modal = $('submit-modal');
    if (!modal) return;
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden', 'true');
    openId = null;
  }

  function toggleCheck(id, idx) {
    var it = findItem(id);
    if (!it || !it.checklist[idx]) return;
    var arr = (state.checks[id] || []).slice();
    arr[idx] = !it.checklist[idx].done;
    state.checks[id] = arr;
    save();
    if (openId === id) renderChecklist(findItem(id));
    renderAll();
  }

  function setStatus(id, status) {
    state.status[id] = status;
    save();
    var it = findItem(id);
    if (openId === id && it) {
      var b = $('sb-modal-badge');
      b.className = 'rn-badge ' + (STATUS_CLASS[status] || 'st-점검');
      b.textContent = status;
      var row = $('sb-status-row');
      if (row) row.querySelectorAll('[data-sb-status]').forEach(function (x) {
        x.classList.toggle('is-active', x.getAttribute('data-sb-status') === status);
      });
    }
    renderAll();
  }

  function deleteItem(id) {
    var it = findItem(id);
    if (!it) return;
    if (!window.confirm('“' + it.title + '” 항목을 목록에서 지울까요?')) return;
    if (it.isExtra) state.extras = state.extras.filter(function (x) { return x.id !== id; });
    else if (state.deleted.indexOf(id) === -1) state.deleted.push(id);
    delete state.checks[id];
    delete state.status[id];
    delete state.notes[id];
    save();
    closeDetail();
    renderAll();
  }

  function openNew() {
    var modal = $('submit-new-modal');
    if (!modal) return;
    ['sb-new-title', 'sb-new-to', 'sb-new-due', 'sb-new-next', 'sb-new-checklist'].forEach(function (k) {
      var el = $(k); if (el) el.value = '';
    });
    $('sb-new-status').value = '준비 중';
    modal.classList.add('show');
    modal.setAttribute('aria-hidden', 'false');
    setTimeout(function () { var t = $('sb-new-title'); if (t) t.focus(); }, 30);
  }

  function closeNew() {
    var modal = $('submit-new-modal');
    if (!modal) return;
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden', 'true');
  }

  function addItem() {
    var title = $('sb-new-title').value.trim();
    if (!title) { $('sb-new-title').focus(); return; }
    var lines = $('sb-new-checklist').value.split('\n')
      .map(function (s) { return s.replace(/^[\s\-•·\d\.\)]+/, '').trim(); })
      .filter(function (s) { return s.length > 0; });
    var id = 'x-' + Date.now().toString(36);
    state.extras.push({
      id: id,
      title: title,
      to: $('sb-new-to').value.trim(),
      due: $('sb-new-due').value,
      status: $('sb-new-status').value,
      next: $('sb-new-next').value.trim(),
      checklist: lines
    });
    save();
    closeNew();
    renderAll();
    openDetail(id);
  }

  function resetAll() {
    if (!window.confirm('이 브라우저에 저장한 상태·체크·메모를 지우고 처음 데이터로 되돌릴까요?')) return;
    try { localStorage.removeItem(KEY); } catch (e) {}
    state = load();
    filter = 'all';
    query = '';
    var s = $('sb-search'); if (s) s.value = '';
    renderAll();
  }

  function bind() {
    document.addEventListener('click', function (e) {
      var t = e.target;
      var f = t.closest ? t.closest('[data-sb-filter]') : null;
      if (f) { filter = f.getAttribute('data-sb-filter'); renderAll(); return; }
      var g = t.closest ? t.closest('[data-goto]') : null;
      if (g) {
        e.preventDefault();
        var target = $(g.getAttribute('data-goto'));
        var hud = $('world-hud');
        if (hud) hud.classList.remove('show');
        /* 상세 창 안의 이동 버튼이면 창을 닫고 그 자리로 갑니다 (v2.3.3) */
        var host = g.closest ? g.closest('.modal') : null;
        if (host && host.id === 'submit-modal') closeDetail();
        else if (host && host.id === 'submit-new-modal') closeNew();
        if (target) {
          if (host) setTimeout(function () { target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
          else target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        return;
      }
      var o = t.closest ? t.closest('[data-sb-open]') : null;
      if (o) { openDetail(o.getAttribute('data-sb-open')); return; }
      var st = t.closest ? t.closest('[data-sb-status]') : null;
      if (st && openId) { setStatus(openId, st.getAttribute('data-sb-status')); return; }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var card = e.target && e.target.closest ? e.target.closest('[data-sb-open]') : null;
      if (card && e.target.classList.contains('rn-card')) {
        e.preventDefault();
        openDetail(card.getAttribute('data-sb-open'));
      }
    });

    document.addEventListener('change', function (e) {
      var t = e.target;
      if (t && t.matches && t.matches('[data-sb-check]')) {
        toggleCheck(t.getAttribute('data-sb-check'), Number(t.getAttribute('data-idx')));
      }
    });

    var add = $('sb-add'); if (add) add.addEventListener('click', openNew);
    var reset = $('sb-reset'); if (reset) reset.addEventListener('click', resetAll);
    var jump = $('jump-submit');
    if (jump) jump.addEventListener('click', function () {
      var sec = $('submit');
      if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    var search = $('sb-search');
    if (search) search.addEventListener('input', function () { query = search.value.trim(); renderGrid(); });

    var c1 = $('sb-modal-close'); if (c1) c1.addEventListener('click', closeDetail);
    var s1 = $('sb-modal-save'); if (s1) s1.addEventListener('click', closeDetail);
    var d1 = $('sb-modal-delete');
    if (d1) d1.addEventListener('click', function () { if (openId) deleteItem(openId); });
    var m1 = $('sb-modal-memo');
    if (m1) m1.addEventListener('input', function () {
      if (!openId) return;
      state.notes[openId] = m1.value;
      save();
    });
    var c2 = $('sb-new-close'); if (c2) c2.addEventListener('click', closeNew);
    var c3 = $('sb-new-cancel'); if (c3) c3.addEventListener('click', closeNew);
    var a2 = $('sb-new-add'); if (a2) a2.addEventListener('click', addItem);

    document.querySelectorAll('#submit-modal, #submit-new-modal').forEach(function (m) {
      m.addEventListener('click', function (e) {
        if (e.target === m) { m === $('submit-modal') ? closeDetail() : closeNew(); }
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        var a = $('submit-modal'), b = $('submit-new-modal');
        if (a && a.classList.contains('show')) closeDetail();
        if (b && b.classList.contains('show')) closeNew();
      }
    });

    /* 갱신 업무 쪽에서 체크·상태가 바뀌면 홈 요약 띠도 다시 그립니다. */
    document.addEventListener('wellcop:renewal', function () { renderBand(); });
  }

  window.WELLCOP = window.WELLCOP || {};
  window.WELLCOP.submit = {
    items: allItems,
    counts: counts,
    renderBand: renderBand,
    openRoom: function () {
      var sec = $('submit');
      if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      renderAll();
    },
    openItem: openDetail
  };

  function init() {
    if (!$('submit')) return;
    bind();
    renderAll();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
