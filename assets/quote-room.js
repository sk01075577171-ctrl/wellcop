/* ============================================================================
   WELLCOP LAB · 웰캅견적실 (quote-room.js)
   - 견적 입력 → 공식 웰캅견적서 HTML(A4) 실시간 렌더
   - 도면 업로드 + 세스코 스타일 장비 마커 배치(클릭·드래그·자동·되돌리기)
   - 설치 평면도 PNG 생성(A4 300dpi급) · 인쇄/PDF · 드라이브 저장(Apps Script)
   외부 라이브러리 없음. 저장은 이 브라우저(localStorage)에만.
   ========================================================================== */
(function () {
  'use strict';

  var U = window.WELLCOP && window.WELLCOP.util;
  var store = window.WELLCOP && window.WELLCOP.store;
  if (!U || !store) { console.warn('[WELLCOP] 견적실: util/store 를 먼저 불러와야 합니다.'); return; }
  var el = U.el;

  /* ------------------------------------------------------------------ 상수 */
  var C = {
    name: '(주) 웰캅',
    ceo: '오은향',
    biz: '621-81-93358',
    addr: '경남 양산시 물금읍 증산역로 162, 플러스타워 304호',
    tel: '1661-4112',
    hp: '010-7557-7171',
    fax: '055-384-4112',
    mail: 'well4112@naver.com',
    uptae: '서비스',
    jong: '경비업',
    bank: '국민은행 / 666637-04-004226 / ㈜웰캅',
    logo: './assets/wellcop-logo.png',
    seal: './assets/wellcop-seal.png',
    sample: './assets/sample-plan.png',
    folder: '피클/03_업무·자료'
  };

  var TYPES = {
    extRat: { label: '외부 쥐트랩', short: '외부', color: '#C92924', shape: 'square', prefix: 'E', unit: '개소' },
    inRat: { label: '실내 쥐트랩', short: '실내', color: '#1C5CAD', shape: 'square', prefix: '', unit: '개 구역' },
    fly: { label: '실내 포충기', short: '포충기', color: '#ED9E0D', shape: 'circle', prefix: '', unit: '대' },
    roach: { label: '바퀴 트랩', short: '바퀴', color: '#1A8C4D', shape: 'circle', prefix: '', unit: '개' }
  };
  var ORDER = ['extRat', 'inRat', 'fly', 'roach'];

  var PRESETS = {
    sanitize: { name: '정기 방역소독', spec: '실내·외 소독 / 월 1회 / 전 구역', qty: 1, unit: '월', price: 0, oneTime: false },
    ulv: { name: '초미립자 분무(ULV)', spec: '연무 소독 / 월 1회', qty: 1, unit: '월', price: 0, oneTime: false },
    extRat: { name: '외부 쥐트랩 관리', spec: '건물 외곽·출입구 / 월 2회 점검·미끼 교체', qty: 8, unit: '개소', price: 4000, oneTime: false, plan: 'extRat' },
    inRat: { name: '실내 쥐트랩 관리', spec: '실내 구역 / 월 2회 점검', qty: 9, unit: '개소', price: 4000, oneTime: false, plan: 'inRat' },
    fly: { name: '실내 포충기 관리', spec: '출입구·판매장 / 월 1회 점검·접착판 교체', qty: 6, unit: '대', price: 6000, oneTime: false, plan: 'fly' },
    roach: { name: '바퀴 트랩 관리', spec: '조리·창고·화장실 / 월 1회 회수·교체', qty: 20, unit: '개', price: 2800, oneTime: false, plan: 'roach' },
    setup: { name: '초기 시설비', spec: '장비 설치 및 초기 방제 (1회)', qty: 1, unit: '식', price: 500000, oneTime: true }
  };

  /* 상북 예시 도면 마커 좌표(px) — base_plan 2860×2580 기준, 정규화해서 사용 */
  var PXW = 2860, PXH = 2580;
  var SAMPLE_PX = {
    extRat: [[210, 80], [1010, 72], [1888, 292], [2015, 810], [2705, 2335], [1650, 2390], [755, 2360], [80, 620]],
    inRat: [[818, 800], [1235, 390], [1540, 384], [815, 1140], [900, 1640], [1372, 1548], [1080, 1420], [1690, 1660], [2210, 2180]],
    fly: [[435, 1975], [700, 1915], [452, 1150], [620, 1370], [2047, 1543], [762, 216]],
    roach: [[430, 1350], [540, 1340], [700, 1470], [860, 1520], [430, 1650],
      [560, 1200], [370, 1062], [680, 1222], [1250, 1180], [1560, 1180],
      [1000, 1040], [1320, 1670], [1530, 1670], [1600, 1450], [1760, 1520],
      [2200, 1630], [1370, 410], [1760, 370], [700, 1110], [1040, 856]]
  };

  var EXAMPLE = {
    form: {
      client: '상북 양산 로컬 푸드 통합 센터',
      task: '상북 양산 로컬 푸드 통합 센터 방역소독 용역',
      site: '경상남도 양산시 상북면 석계리 477-41',
      scale: '1층 전 구역 (판매장·카페테리아·조리장·저온저장고·창고)',
      start: '2026-12-02',
      months: '36',
      monthsCustom: 24,
      vat: 'incl',
      monthly: 280000,
      fee: 500000,
      provide: '건물 실내·외 방역소독(초미립자 분무) 월 1회, 쥐트랩(외부 8개소·실내 9개 구역) 및 바퀴 트랩 20개 관리, 포충기 6대 점검·관리, 소독증명서 교부 및 작업보고',
      note: '작업 3일 전 일정 통보, 소독 후 소독증명서 제출, 사용 약제 적합성 준수, 담당자 요청 시 추가 방역 수행. 설치 위치는 첨부「방역 설치 평면도」 기준'
    },
    items: [
      { name: '정기 방역소독', spec: '실내·외 소독 / 초미립자 분무(ULV) / 월 1회', qty: 1, unit: '월', price: 120000, oneTime: false },
      { name: '외부 쥐트랩 관리', spec: '건물 외곽·출입구 / 월 2회 점검·미끼 교체', qty: 8, unit: '개소', price: 4000, oneTime: false, plan: 'extRat' },
      { name: '실내 쥐트랩 관리', spec: '실내 9개 구역 / 월 2회 점검', qty: 9, unit: '개소', price: 4000, oneTime: false, plan: 'inRat' },
      { name: '실내 포충기 관리', spec: '출입구·판매장·조리장 / 월 1회 점검·접착판 교체', qty: 6, unit: '대', price: 6000, oneTime: false, plan: 'fly' },
      { name: '바퀴 트랩 관리', spec: '조리·세척·창고·화장실 / 월 1회 회수·교체', qty: 20, unit: '개', price: 2800, oneTime: false, plan: 'roach' },
      { name: '초기 시설비', spec: '장비 설치 및 초기 방제 (1회)', qty: 1, unit: '식', price: 500000, oneTime: true }
    ],
    plan: 'sample'
  };

  /* ------------------------------------------------------------------ 상태 */
  function blankForm() {
    return {
      client: '', task: '', site: '', scale: '',
      start: U.fmtDate(new Date()),
      months: '12', monthsCustom: 24, vat: 'incl',
      monthly: 0, fee: 0,
      provide: '', note: ''
    };
  }
  function blankItems() {
    return [
      { name: '정기 방역소독', spec: '실내·외 소독 / 월 1회', qty: 1, unit: '월', price: 0, oneTime: false },
      { name: '초기 시설비', spec: '장비 설치 및 초기 방제 (1회)', qty: 1, unit: '식', price: 0, oneTime: true }
    ];
  }

  var state = {
    form: blankForm(),
    items: blankItems(),
    markers: [],
    plan: { src: '', name: '', w: 0, h: 0, img: null },
    tool: 'extRat',
    selected: -1,
    tab: 'quote',
    hist: []
  };

  var saved = store.get('quote', null);
  if (saved && saved.form) {
    state.form = Object.assign(blankForm(), saved.form);
    state.items = Array.isArray(saved.items) ? saved.items : blankItems();
    state.markers = Array.isArray(saved.markers) ? saved.markers : [];
    state.tab = saved.tab === 'plan' ? 'plan' : 'quote';
    if (saved.plan && saved.plan.src) state.plan.src = saved.plan.src;
    if (saved.plan && saved.plan.name) state.plan.name = saved.plan.name;
  }
  var gasUrl = store.get('quoteGasUrl', '');

  /* ------------------------------------------------------------------ 유틸 */
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function num(v) { var n = Number(String(v == null ? '' : v).replace(/[^0-9.\-]/g, '')); return isFinite(n) ? n : 0; }
  function fmt(n) { return Math.round(n).toLocaleString('ko-KR'); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()); }
  function compactYmd(d) { return String(d.getFullYear()).slice(2) + pad2(d.getMonth() + 1) + pad2(d.getDate()); }

  var DIG = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
  var SMALL = ['', '십', '백', '천'];
  var BIG = ['', '만', '억', '조'];
  function korAmt(n) {
    n = Math.round(n);
    if (!n) return '영원정';
    var s = String(n), groups = [];
    while (s.length) { groups.push(s.slice(-4)); s = s.slice(0, -4); }
    var out = '';
    for (var gi = groups.length - 1; gi >= 0; gi--) {
      var g = groups[gi], part = '';
      for (var i = 0; i < g.length; i++) {
        var d = +g[i];
        if (!d) continue;
        part += DIG[d] + SMALL[g.length - 1 - i];
      }
      if (part) out += part + BIG[gi];
    }
    return out + '원정';
  }

  function months() {
    var f = state.form;
    var m = f.months === 'custom' ? Math.round(num(f.monthsCustom)) : Math.round(num(f.months));
    return Math.max(1, Math.min(120, m || 12));
  }
  function contractLabel(m) {
    var y = m / 12;
    if (m === 12) return '1년 (12개월)';
    if (m === 36) return '3년 (36개월)';
    if (y === Math.floor(y)) return y + '년 (' + m + '개월)';
    return m + '개월';
  }
  function endDate(startStr, m) {
    var d = startStr ? new Date(startStr + 'T00:00:00') : null;
    if (!d || isNaN(d.getTime())) return '';
    d.setMonth(d.getMonth() + m);
    d.setDate(d.getDate() - 1);
    return d;
  }
  function issueDate() {
    var t = new Date();
    return ymd(t);
  }

  function countByType() {
    var c = { extRat: 0, inRat: 0, fly: 0, roach: 0 };
    state.markers.forEach(function (m) { if (c[m.type] != null) c[m.type] += 1; });
    return c;
  }
  function totalMarkers() { return state.markers.length; }

  /* ------------------------------------------------------------------ 계산 */
  function compute() {
    var f = state.form, m = months();
    var monthlySum = 0, oneSum = 0;
    state.items.forEach(function (it) {
      var v = num(it.qty) * num(it.price);
      if (it.oneTime) oneSum += v; else monthlySum += v;
    });
    var monthly = Math.max(0, num(f.monthly));
    var fee = Math.max(0, num(f.fee));
    var base = monthly * m + fee;
    var supply, vat, total;
    if (f.vat === 'incl') {
      total = base;
      supply = Math.round(base / 1.1);
      vat = total - supply;
    } else {
      supply = base;
      vat = Math.round(supply * 0.1);
      total = supply + vat;
    }
    var start = f.start ? new Date(f.start + 'T00:00:00') : null;
    var end = endDate(f.start, m);
    return {
      form: f, months: m, monthlySum: monthlySum, oneSum: oneSum,
      monthly: monthly, fee: fee, base: base,
      supply: supply, vat: vat, total: total,
      start: start && !isNaN(start.getTime()) ? start : null, end: end,
      issue: new Date()
    };
  }

  /* ------------------------------------------------------------------ 저장 */
  var saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var copy = {
        form: state.form, items: state.items, markers: state.markers, tab: state.tab,
        plan: { src: state.plan.src, name: state.plan.name }
      };
      if (!store.set('quote', copy)) {
        // 도면 dataURL 이 커서 저장이 안 되면 도면은 빼고 저장
        copy.plan = { src: state.plan.src && state.plan.src.indexOf('data:') === 0 ? '' : state.plan.src, name: state.plan.name };
        store.set('quote', copy);
      }
    }, 260);
  }

  /* ------------------------------------------------------------------ 폼 */
  function bindForm() {
    var f = state.form;
    var map = {
      'q-client': 'client', 'q-task': 'task', 'q-site': 'site', 'q-scale': 'scale',
      'q-start': 'start', 'q-vat': 'vat', 'q-monthly': 'monthly', 'q-fee': 'fee',
      'q-provide': 'provide', 'q-note': 'note'
    };
    Object.keys(map).forEach(function (id) {
      var node = el(id);
      if (!node) return;
      var key = map[id];
      node.value = f[key] == null ? '' : f[key];
      node.addEventListener('input', function () {
        f[key] = node.type === 'number' ? num(node.value) : node.value;
        update(false);
      });
      node.addEventListener('change', function () {
        f[key] = node.type === 'number' ? num(node.value) : node.value;
        update(true);
      });
    });
    var ms = el('q-months'), mc = el('q-months-custom');
    ms.value = f.months;
    mc.value = f.monthsCustom;
    ms.addEventListener('change', function () {
      f.months = ms.value;
      el('q-months-custom-wrap').classList.toggle('hidden', ms.value !== 'custom');
      update(true);
    });
    mc.addEventListener('input', function () { f.monthsCustom = num(mc.value); update(false); });
    mc.addEventListener('change', function () { f.monthsCustom = num(mc.value); update(true); });
    el('q-months-custom-wrap').classList.toggle('hidden', f.months !== 'custom');
  }

  function setForm(vals) {
    Object.keys(vals).forEach(function (k) { state.form[k] = vals[k]; });
    var map = {
      'q-client': 'client', 'q-task': 'task', 'q-site': 'site', 'q-scale': 'scale',
      'q-start': 'start', 'q-vat': 'vat', 'q-monthly': 'monthly', 'q-fee': 'fee',
      'q-provide': 'provide', 'q-note': 'note'
    };
    Object.keys(map).forEach(function (id) {
      var node = el(id); if (node) node.value = state.form[map[id]] == null ? '' : state.form[map[id]];
    });
    el('q-months').value = state.form.months;
    el('q-months-custom').value = state.form.monthsCustom;
    el('q-months-custom-wrap').classList.toggle('hidden', state.form.months !== 'custom');
  }

  /* ------------------------------------------------------------------ 품목 */
  function renderItems() {
    var tb = el('q-items');
    if (!tb) return;
    tb.innerHTML = state.items.map(function (it, i) {
      var mAmt = it.oneTime ? 0 : num(it.qty) * num(it.price);
      return '<tr data-row="' + i + '">' +
        '<td><input type="text" data-i="' + i + '" data-k="name" value="' + esc(it.name) + '" aria-label="품명" /></td>' +
        '<td><input type="text" data-i="' + i + '" data-k="spec" value="' + esc(it.spec) + '" aria-label="규격" /></td>' +
        '<td><input type="number" class="num" data-i="' + i + '" data-k="qty" value="' + num(it.qty) + '" min="0" step="1" aria-label="수량" /></td>' +
        '<td><select data-i="' + i + '" data-k="unit" aria-label="단위">' +
        ['월', '회', '개소', '개', '대', '식', '구역'].map(function (u) {
          return '<option value="' + u + '"' + (it.unit === u ? ' selected' : '') + '>' + u + '</option>';
        }).join('') + '</select></td>' +
        '<td><input type="number" class="num" data-i="' + i + '" data-k="price" value="' + num(it.price) + '" min="0" step="1000" aria-label="월 단가" /></td>' +
        '<td class="calc" data-calc-m="' + i + '">' + (it.oneTime ? '—' : fmt(mAmt)) + '</td>' +
        '<td class="calc" data-calc-p="' + i + '">' + (it.oneTime ? '—' : fmt(mAmt * months())) + '</td>' +
        '<td class="one"><input type="checkbox" data-i="' + i + '" data-k="oneTime"' + (it.oneTime ? ' checked' : '') + ' aria-label="1회성" /></td>' +
        '<td><button class="del" type="button" data-del="' + i + '" aria-label="이 품목 삭제">✕</button></td>' +
        '</tr>';
    }).join('');

    tb.querySelectorAll('[data-k]').forEach(function (node) {
      node.addEventListener('input', function () {
        var i = +node.getAttribute('data-i'), k = node.getAttribute('data-k');
        var it = state.items[i]; if (!it) return;
        if (k === 'oneTime') it[k] = node.checked;
        else if (k === 'qty' || k === 'price') it[k] = num(node.value);
        else it[k] = node.value;
        refreshRowCalc(i);
        update(false);
      });
      node.addEventListener('change', function () {
        var i = +node.getAttribute('data-i'), k = node.getAttribute('data-k');
        var it = state.items[i]; if (!it) return;
        if (k === 'oneTime') it[k] = node.checked;
        update(true);
        renderItems();
      });
    });
    tb.querySelectorAll('[data-del]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.items.splice(+btn.getAttribute('data-del'), 1);
        renderItems(); update(true);
      });
    });
  }

  function refreshRowCalc(i) {
    var it = state.items[i]; if (!it) return;
    var m = it.oneTime ? '—' : fmt(num(it.qty) * num(it.price));
    var p = it.oneTime ? '—' : fmt(num(it.qty) * num(it.price) * months());
    var a = el('q-items').querySelector('[data-calc-m="' + i + '"]');
    var b = el('q-items').querySelector('[data-calc-p="' + i + '"]');
    if (a) a.textContent = m;
    if (b) b.textContent = p;
  }

  function addItem(key) {
    if (key === 'custom' || !PRESETS[key]) {
      state.items.push({ name: '', spec: '', qty: 1, unit: '월', price: 0, oneTime: false });
    } else {
      var p = PRESETS[key];
      state.items.push({ name: p.name, spec: p.spec, qty: p.qty, unit: p.unit, price: p.price, oneTime: !!p.oneTime, plan: p.plan });
    }
    renderItems(); update(true);
  }

  /* ------------------------------------------------------------------ 도면 */
  function planFit(w, h, boxW, boxH) {
    var k = Math.min(boxW / w, boxH / h);
    return { w: w * k, h: h * k, x: (boxW - w * k) / 2, y: (boxH - h * k) / 2 };
  }

  var editor = { cw: 0, ch: 0, rect: null, drag: -1, moved: 0 };

  function layoutEditor() {
    var c = el('q-plan-canvas'), stage = el('q-plan-stage');
    if (!c || !stage) return;
    var cw = stage.clientWidth || 640;
    var ch;
    if (state.plan.img && state.plan.w) {
      ch = cw * (state.plan.h / state.plan.w) + 16;
    } else {
      ch = Math.max(260, Math.min(380, Math.round(cw * 0.5)));
    }
    ch = Math.max(240, Math.min(ch, Math.round(cw * 1.1)));
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(cw * dpr);
    c.height = Math.round(ch * dpr);
    c.style.width = '100%';
    c.style.height = ch + 'px';
    editor.cw = cw; editor.ch = ch;
    var ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawEditor(ctx);
  }

  function markerRadius() {
    return Math.max(7, Math.min(15, editor.cw * 0.018));
  }

  function drawEditor(ctx) {
    var cw = editor.cw, ch = editor.ch;
    ctx.clearRect(0, 0, cw, ch);
    if (state.plan.img) {
      var fit = planFit(state.plan.w, state.plan.h, cw - 16, ch - 16);
      fit.x += 8; fit.y += 8;
      editor.rect = fit;
      ctx.fillStyle = '#fff';
      ctx.fillRect(fit.x, fit.y, fit.w, fit.h);
      ctx.drawImage(state.plan.img, fit.x, fit.y, fit.w, fit.h);
    } else {
      editor.rect = null;
      ctx.fillStyle = '#f7f6f2';
      ctx.fillRect(0, 0, cw, ch);
    }
    drawMarkers(ctx, editor.rect, 1);
  }

  function drawMarkers(ctx, rect, k) {
    if (!rect) return;
    var r = markerRadius() * k;
    var fs = Math.max(7, r * 1.02);
    ctx.save();
    ctx.font = '700 ' + fs + 'px system-ui, "Malgun Gothic", "맑은 고딕", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var counters = { extRat: 0, inRat: 0, fly: 0, roach: 0 };
    state.markers.forEach(function (mk, idx) {
      counters[mk.type] = (counters[mk.type] || 0) + 1;
      var t = TYPES[mk.type]; if (!t) return;
      var x = rect.x + mk.x * rect.w, y = rect.y + mk.y * rect.h;
      var label = t.prefix ? t.prefix + counters[mk.type] : (mk.type === 'roach' ? '' : String(counters[mk.type]));
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.35)';
      ctx.shadowBlur = 4 * k;
      ctx.fillStyle = 'rgba(255,255,255,.96)';
      if (t.shape === 'square') {
        roundRect(ctx, x - r - 1.6 * k, y - r - 1.6 * k, (r + 1.6 * k) * 2, (r + 1.6 * k) * 2, 2.4 * k);
        ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(x, y, r + 1.6 * k, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = t.color;
      if (t.shape === 'square') {
        roundRect(ctx, x - r, y - r, r * 2, r * 2, 2 * k);
        ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(x, y, r * 0.86, 0, Math.PI * 2); ctx.fill();
      }
      if (label) {
        ctx.save();
        ctx.fillStyle = '#fff';
        ctx.font = '700 ' + fs + 'px system-ui, "Malgun Gothic", "맑은 고딕", sans-serif';
        ctx.fillText(label, x, y + fs * 0.04);
        ctx.restore();
      }
      if (idx === state.selected && k >= 1) {
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x, y, r + 5, 0, Math.PI * 2); ctx.stroke();
      }
    });
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function pushHistory() {
    state.hist.push(JSON.stringify(state.markers));
    if (state.hist.length > 60) state.hist.shift();
  }

  function hitMarker(px, py) {
    var rect = editor.rect; if (!rect) return -1;
    var r = markerRadius() + 7;
    for (var i = state.markers.length - 1; i >= 0; i--) {
      var m = state.markers[i];
      var x = rect.x + m.x * rect.w, y = rect.y + m.y * rect.h;
      if (Math.hypot(px - x, py - y) <= r) return i;
    }
    return -1;
  }

  function pointerPos(e) {
    var c = el('q-plan-canvas');
    var box = c.getBoundingClientRect();
    var scaleX = editor.cw / (box.width || 1);
    var scaleY = editor.ch / (box.height || 1);
    return { x: (e.clientX - box.left) * scaleX, y: (e.clientY - box.top) * scaleY };
  }

  function toNorm(px, py) {
    var rect = editor.rect; if (!rect) return null;
    return {
      x: Math.min(1, Math.max(0, (px - rect.x) / rect.w)),
      y: Math.min(1, Math.max(0, (py - rect.y) / rect.h))
    };
  }

  function bindEditor() {
    var c = el('q-plan-canvas');
    if (!c) return;
    var dragging = false;
    c.addEventListener('pointerdown', function (e) {
      if (!editor.rect) return;
      e.preventDefault();
      var p = pointerPos(e);
      var hit = hitMarker(p.x, p.y);
      editor.moved = 0;
      if (state.tool === 'erase') {
        if (hit >= 0) {
          pushHistory();
          state.markers.splice(hit, 1);
          state.selected = -1;
          afterMarkerChange();
        }
        return;
      }
      if (hit >= 0) {
        editor.drag = hit; dragging = true; state.selected = hit;
        try { c.setPointerCapture(e.pointerId); } catch (err) { }
        drawEditor(c.getContext('2d'));
        return;
      }
      var n = toNorm(p.x, p.y);
      if (!n) return;
      pushHistory();
      state.markers.push({ type: state.tool, x: n.x, y: n.y });
      state.selected = state.markers.length - 1;
      afterMarkerChange();
    });
    c.addEventListener('pointermove', function (e) {
      if (!dragging || editor.drag < 0) return;
      e.preventDefault();
      var p = pointerPos(e);
      var n = toNorm(p.x, p.y);
      if (!n) return;
      var mk = state.markers[editor.drag];
      if (!mk) return;
      editor.moved += Math.abs(n.x - mk.x) + Math.abs(n.y - mk.y);
      mk.x = n.x; mk.y = n.y;
      drawEditor(c.getContext('2d'));
    });
    function endDrag(e) {
      if (!dragging) { return; }
      dragging = false;
      editor.drag = -1;
      afterMarkerChange();
    }
    c.addEventListener('pointerup', endDrag);
    c.addEventListener('pointercancel', endDrag);
    c.addEventListener('pointerleave', function () { if (dragging) { dragging = false; editor.drag = -1; afterMarkerChange(); } });
  }

  function afterMarkerChange() {
    updateCounts();
    drawEditor(el('q-plan-canvas').getContext('2d'));
    update(false);
  }

  function updateCounts() {
    var c = countByType();
    Object.keys(c).forEach(function (k) {
      var n = document.querySelector('[data-cnt="' + k + '"]');
      if (n) n.textContent = c[k];
    });
    var tot = totalMarkers();
    var chip = el('q-plan-total');
    if (chip) chip.textContent = tot;
  }

  function autoPlace() {
    if (!state.plan.img) { flash('먼저 도면을 올려 주세요.'); return; }
    pushHistory();
    var want = {
      extRat: Math.max(0, Math.min(60, Math.round(num(el('q-auto-ext').value)))),
      inRat: Math.max(0, Math.min(60, Math.round(num(el('q-auto-in').value)))),
      fly: Math.max(0, Math.min(60, Math.round(num(el('q-auto-fly').value)))),
      roach: Math.max(0, Math.min(99, Math.round(num(el('q-auto-roach').value))))
    };
    state.markers = state.markers.filter(function (m) { return want[m.type] == null; });
    Object.keys(want).forEach(function (type) {
      var n = want[type];
      if (!n) return;
      if (type === 'extRat') {
        /* 외곽을 따라 고르게 */
        for (var i = 0; i < n; i++) {
          var t = (i + 0.5) / n;
          var per = t * 4, side = Math.floor(per), f = per - side;
          var x, y;
          if (!state.plan.img) break;
          var ar = state.plan.w / state.plan.h;
          var inset = 0.045;
          if (side === 0) { x = inset + f * (1 - inset * 2); y = inset; }
          else if (side === 1) { x = 1 - inset; y = inset + f * (1 - inset * 2); }
          else if (side === 2) { x = 1 - inset - f * (1 - inset * 2); y = 1 - inset; }
          else { x = inset; y = 1 - inset - f * (1 - inset * 2); }
          state.markers.push({ type: type, x: x, y: y });
        }
      } else {
        var cols = Math.ceil(Math.sqrt(n * (state.plan.w / state.plan.h)));
        cols = Math.max(1, Math.min(n, cols));
        var rows = Math.ceil(n / cols);
        for (var j = 0; j < n; j++) {
          var cx = (j % cols), cy = Math.floor(j / cols);
          state.markers.push({
            type: type,
            x: 0.12 + ((cx + 0.5) / cols) * 0.76,
            y: 0.12 + ((cy + 0.5) / rows) * 0.76
          });
        }
      }
    });
    state.selected = -1;
    afterMarkerChange();
    flash('수량대로 배치했습니다. 마커를 끌어서 위치를 다듬으세요.');
  }

  function clearMarkers() {
    if (!state.markers.length) return;
    pushHistory();
    state.markers = [];
    state.selected = -1;
    afterMarkerChange();
  }

  function undoMarkers() {
    if (!state.hist.length) { flash('되돌릴 작업이 없습니다.'); return; }
    try {
      state.markers = JSON.parse(state.hist.pop());
      state.selected = -1;
      afterMarkerChange();
    } catch (e) { }
  }

  function loadPlanImage(src, name) {
    var img = new Image();
    img.onload = function () {
      state.plan = { src: src, name: name || '', w: img.naturalWidth, h: img.naturalHeight, img: img };
      el('q-plan-empty').style.display = 'none';
      layoutEditor();
      update(true);
      flash('도면을 올렸습니다. 장비를 골라 도면 위를 눌러 주세요.');
    };
    img.onerror = function () {
      el('q-plan-empty').style.display = 'grid';
      flash('도면 이미지를 열지 못했습니다. PNG·JPG 파일로 다시 올려 주세요.');
    };
    img.src = src;
  }

  function readFile(file) {
    if (!file) return;
    var isPdf = /pdf$/i.test(file.type) || /\.pdf$/i.test(file.name);
    if (isPdf) {
      flash('PDF는 브라우저에서 그림으로 바로 바꿀 수 없습니다. PDF를 화면에 띄워 캡처(PNG)하거나, 인절미에게 “이 도면 PDF를 PNG로 바꿔 줘”라고 하시면 바로 올릴 수 있습니다.');
      return;
    }
    if (!/^image\//.test(file.type)) {
      flash('PNG·JPG 이미지 파일만 올릴 수 있습니다.');
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      /* 큰 사진은 1,600px 로 줄여 저장 용량을 아낍니다 */
      var img = new Image();
      img.onload = function () {
        var maxW = 1600;
        if (img.naturalWidth <= maxW) { loadPlanImage(String(reader.result), file.name); return; }
        var k = maxW / img.naturalWidth;
        var cnv = document.createElement('canvas');
        cnv.width = maxW; cnv.height = Math.round(img.naturalHeight * k);
        cnv.getContext('2d').drawImage(img, 0, 0, cnv.width, cnv.height);
        try { loadPlanImage(cnv.toDataURL('image/jpeg', 0.86), file.name); }
        catch (e) { loadPlanImage(String(reader.result), file.name); }
      };
      img.onerror = function () { flash('이미지를 읽지 못했습니다.'); };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  /* ------------------------------------------------------------------ 평면도 시트 */
  var sheetCache = null;
  function markerLabel(mk, order) {
    var t = TYPES[mk.type];
    if (!t) return '';
    if (mk.type === 'roach') return '';
    return t.prefix ? t.prefix + order : String(order);
  }

  function drawSheet(scale) {
    var W = 794, H = 1123; /* A4 96dpi */
    var cnv = document.createElement('canvas');
    cnv.width = Math.round(W * scale);
    cnv.height = Math.round(H * scale);
    var g = cnv.getContext('2d');
    g.scale(scale, scale);
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    var m = compute(), counts = countByType(), total = totalMarkers();
    var left = 34, right = W - 34;

    /* 머리 */
    var logo = state.logoImg;
    if (logo && logo.complete && logo.naturalWidth) g.drawImage(logo, left, 26, 104, 104 * (86 / 302));
    g.fillStyle = '#1E293B';
    g.font = '700 19px "Malgun Gothic","맑은 고딕",system-ui,sans-serif';
    g.fillText('(주)웰캅 방역소독 설치 평면도', left + 118, 50);
    g.fillStyle = '#555';
    g.font = '10px "Malgun Gothic","맑은 고딕",system-ui,sans-serif';
    var sub = (m.form.client || '고객사') + (m.form.site ? '   |   ' + m.form.site : '');
    g.fillText(clip(g, sub, right - (left + 118) - 150), left + 118, 68);
    g.fillStyle = '#444'; g.textAlign = 'right'; g.font = '9px system-ui,sans-serif';
    g.fillText('발행일  ' + issueDate(), right, 36);
    g.fillText('도면번호  WC-PM-' + compactYmd(new Date()), right, 51);
    g.fillText('축척  1 : 200  (A4)', right, 66);
    g.textAlign = 'left';

    g.fillStyle = '#F26B21'; g.fillRect(left, 84, right - left, 3.4);
    g.fillStyle = '#1E293B'; g.fillRect(left, 87.4, right - left, 1.5);

    /* 도면 영역 */
    var boxX = left, boxY = 96, boxW = right - left, boxH = 700;
    if (state.plan.img) {
      var fit = planFit(state.plan.w, state.plan.h, boxW - 2, boxH);
      var dx = boxX + fit.x, dy = boxY + fit.y, dw = fit.w, dh = fit.h;
      g.fillStyle = '#fff'; g.fillRect(dx, dy, dw, dh);
      g.drawImage(state.plan.img, dx, dy, dw, dh);
      g.strokeStyle = '#d5d5d5'; g.lineWidth = 0.8;
      g.strokeRect(dx - 0.5, dy - 0.5, dw + 1, dh + 1);
      /* 마커 */
      var r = 10; /* mm 환산 약 5.3mm */
      var counters = { extRat: 0, inRat: 0, fly: 0, roach: 0 };
      g.textAlign = 'center'; g.textBaseline = 'middle';
      state.markers.forEach(function (mk) {
        counters[mk.type] = (counters[mk.type] || 0) + 1;
        var t = TYPES[mk.type]; if (!t) return;
        var x = dx + mk.x * dw, y = dy + mk.y * dh;
        g.save();
        g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 3;
        g.fillStyle = '#fff';
        g.beginPath(); g.arc(x, y, r + 2, 0, Math.PI * 2); g.fill();
        g.restore();
        g.fillStyle = t.color;
        if (t.shape === 'square') {
          roundRect(g, x - r, y - r, r * 2, r * 2, 2.2); g.fill();
        } else {
          g.beginPath(); g.arc(x, y, r * 0.9, 0, Math.PI * 2); g.fill();
        }
        var label = markerLabel(mk, counters[mk.type]);
        if (label) {
          g.fillStyle = '#fff';
          g.font = '700 ' + (mk.type === 'extRat' ? 9.5 : 8.6) + 'px system-ui,"Malgun Gothic",sans-serif';
          g.fillText(label, x, y + 0.4);
        }
      });
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      /* 축척 막대 */
      var sbW = 150, sbY = dy + dh + 14;
      g.strokeStyle = '#333'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(dx + 4, sbY); g.lineTo(dx + 4 + sbW, sbY); g.stroke();
      [0, 0.5, 1].forEach(function (f) {
        g.beginPath(); g.moveTo(dx + 4 + sbW * f, sbY - 3); g.lineTo(dx + 4 + sbW * f, sbY + 3); g.stroke();
      });
      g.fillStyle = '#333'; g.font = '8px system-ui,sans-serif';
      g.fillText('0', dx + 1, sbY + 13);
      g.textAlign = 'center'; g.fillText('10m', dx + 4 + sbW / 2, sbY + 13);
      g.fillText('20m', dx + 4 + sbW, sbY + 13);
      g.textAlign = 'right'; g.fillText('(1:200)', dx + dw, sbY + 13);
      g.textAlign = 'left';
    } else {
      g.strokeStyle = '#ddd'; g.setLineDash([5, 4]); g.strokeRect(boxX, boxY, boxW, boxH); g.setLineDash([]);
      g.fillStyle = '#999'; g.font = '12px "Malgun Gothic",sans-serif';
      g.textAlign = 'center'; g.fillText('도면을 올리면 이 자리에 설치 위치가 표시됩니다.', boxX + boxW / 2, boxY + boxH / 2);
      g.textAlign = 'left';
    }

    /* 범례 · 관리 기준 */
    var ly = boxY + boxH + 26;
    g.fillStyle = '#1E293B'; g.fillRect(boxX, ly, 330, 26);
    g.fillStyle = '#fff'; g.font = '700 11px "Malgun Gothic",sans-serif';
    g.fillText('범 례  및  설 치  수 량', boxX + 10, ly + 17);

    var rows = [
      { t: 'extRat', n: counts.extRat, unit: '개소' },
      { t: 'inRat', n: counts.inRat, unit: '개 구역' },
      { t: 'fly', n: counts.fly, unit: '대' },
      { t: 'roach', n: counts.roach, unit: '개' }
    ];
    var ry = ly + 26;
    rows.forEach(function (row) {
      var meta = TYPES[row.t];
      g.fillStyle = meta.color;
      if (meta.shape === 'square') { roundRect(g, boxX + 10, ry + 5, 13, 13, 2); g.fill(); }
      else { g.beginPath(); g.arc(boxX + 16.5, ry + 11.5, 6.5, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#111'; g.font = '10.5px "Malgun Gothic",sans-serif';
      g.fillText(meta.label + (row.t === 'extRat' ? ' (구서 스테이션)' : ''), boxX + 30, ry + 15);
      g.textAlign = 'right';
      g.font = '700 10.5px "Malgun Gothic",sans-serif';
      g.fillText(row.n + ' ' + row.unit, boxX + 322, ry + 15);
      g.textAlign = 'left';
      g.strokeStyle = '#e2e2e2'; g.beginPath(); g.moveTo(boxX, ry + 27); g.lineTo(boxX + 330, ry + 27); g.stroke();
      ry += 30;
    });
    g.fillStyle = '#FDEEE3'; g.fillRect(boxX, ry, 330, 26);
    g.fillStyle = '#111'; g.font = '700 11px "Malgun Gothic",sans-serif';
    g.fillText('합   계', boxX + 10, ry + 17);
    g.textAlign = 'right'; g.fillText(total + ' 개소', boxX + 322, ry + 17);
    g.textAlign = 'left';

    /* 오른쪽: 실내 구역 · 관리 기준 */
    var rx = boxX + 348, rw = right - rx;
    g.fillStyle = '#f4f6f8'; g.fillRect(rx, ly, rw, 26);
    g.fillStyle = '#1E293B'; g.font = '700 11px "Malgun Gothic",sans-serif';
    g.fillText('실내 쥐트랩  ' + counts.inRat + '개 구역 · 관리 기준', rx + 10, ly + 17);

    var lines = [
      '· 정기방역  실내·외 소독(ULV) 월 1회 이상',
      '· 외부 쥐트랩  월 2회 점검·미끼 교체',
      '· 실내 쥐트랩  월 2회 점검·기록',
      '· 포충기  월 1회 점검·접착판 교체',
      '· 바퀴 트랩  월 1회 회수·교체',
      '· 결과보고  소독증명서·모니터링 보고'
    ];
    var by = ly + 46;
    g.fillStyle = '#222'; g.font = '9.6px "Malgun Gothic",sans-serif';
    lines.forEach(function (ln) { g.fillText(ln, rx + 10, by); by += 17; });

    by += 6;
    g.fillStyle = '#1E293B'; g.font = '700 10.5px "Malgun Gothic",sans-serif';
    g.fillText('비   고', rx + 10, by);
    by += 15;
    g.fillStyle = '#333'; g.font = '9px "Malgun Gothic",sans-serif';
    [
      '수량은 견적 기준이며 현장 실측·요청에 따라 조정됩니다.',
      '포충기는 벽면 상부(바닥 1.8m 내외)에 설치합니다.',
      '트랩은 통행에 지장이 없는 벽면에 고정합니다.',
      '자세한 내용은 1쪽 견적서를 참고하십시오.'
    ].forEach(function (ln) { g.fillText(ln, rx + 10, by); by += 13; });

    /* 꼬리 */
    g.strokeStyle = '#1E293B'; g.lineWidth = 1; g.beginPath();
    g.moveTo(left, H - 58); g.lineTo(right, H - 58); g.stroke();
    g.fillStyle = '#444'; g.font = '8.6px "Malgun Gothic",sans-serif';
    g.fillText('(주)웰캅   대표이사 ' + C.ceo + '   사업자등록번호 ' + C.biz + '   ' + C.addr + '   T. ' + C.tel, left, H - 40);
    g.textAlign = 'right';
    g.fillStyle = '#777'; g.font = '8.2px "Malgun Gothic",sans-serif';
    g.fillText('본 도면은 방역소독 용역 견적서(2쪽)의 첨부자료입니다.' + (m.form.client ? '   ' + m.form.client : ''), right, H - 24);
    g.textAlign = 'left';
    return cnv;
  }

  function clip(g, text, maxW) {
    if (g.measureText(text).width <= maxW) return text;
    var t = text;
    while (t.length > 4 && g.measureText(t + '…').width > maxW) t = t.slice(0, -1);
    return t + '…';
  }

  function sheetDataURL() {
    var cnv = drawSheet(3);
    try { return cnv.toDataURL('image/png'); } catch (e) { return ''; }
  }

  /* ------------------------------------------------------------------ 1쪽 견적서 */
  function quotePageHTML(m) {
    var f = m.form;
    var vatIncl = f.vat === 'incl';
    var vatWord = vatIncl ? '부가세 포함' : '부가세 별도';
    var client = f.client || '고객사';
    var task = f.task || (client + ' 방역소독 용역');
    var periodText;
    if (m.start) periodText = ymd(m.start) + ' ~ ' + ymd(m.end) + '  (' + m.months + '개월)';
    else periodText = m.months + '개월  (계약 개시일로부터)';
    var yearWord = (m.months % 12 === 0 ? (m.months / 12) + '년' : m.months + '개월');

    var rows = state.items.map(function (it) {
      var mAmt = num(it.qty) * num(it.price);
      return '<tr>' +
        '<td class="name">' + esc(it.name || '—') + '</td>' +
        '<td class="spec">' + esc(it.spec || '') + '</td>' +
        '<td class="c">' + (num(it.qty) ? fmt(num(it.qty)) : '—') + '</td>' +
        '<td class="c">' + esc(it.unit || '') + '</td>' +
        '<td class="r">' + (num(it.price) ? fmt(num(it.price)) : '—') + '</td>' +
        '<td class="r">' + (it.oneTime ? '—' : fmt(mAmt)) + '</td>' +
        '<td class="r">' + (it.oneTime ? '—' : fmt(mAmt * m.months)) + '</td>' +
        '</tr>';
    }).join('');

    var autoProvide = state.items.filter(function (it) { return it.name && !it.oneTime; })
      .map(function (it) { return it.name + (it.spec ? '(' + it.spec.split('/')[0].trim() + ')' : ''); }).join(', ');
    var provide = f.provide || autoProvide;
    var note = f.note || '작업 일정은 3일 전에 통보하며, 소독 후 소독증명서를 제출합니다.';

    var sumRows = [
      ['월 용역금액 (' + vatWord + ')', fmt(m.monthly) + ' 원', ''],
      ['초기 시설비 (1회, ' + vatWord + ')', fmt(m.fee) + ' 원', ''],
      ['공급가액 (부가세 제외, ' + m.months + '개월 기준)', fmt(m.supply) + ' 원', ''],
      ['부가가치세 (10%)', fmt(m.vat) + ' 원', '']
    ].map(function (r) {
      return '<tr class="muted"><td class="lbl">' + esc(r[0]) + '</td><td class="val">' + esc(r[1]) + '</td></tr>';
    }).join('');

    return '<div class="qp-body">' +
      '<div class="qp-head">' +
      '<div class="qp-logo"><img src="' + C.logo + '" alt="wellcop" /></div>' +
      '<div class="qp-title-wrap"><h1 class="qp-title">견 적 서</h1>' +
      '<div class="qp-sub">( 방역소독 · 월 용역료 견적서 )</div></div>' +
      '<div class="qp-meta"><div>발행일 : ' + ymd(m.issue) + '</div>' +
      '<div>견적유효기간 : 발행일로부터 30일</div>' +
      '<div>문서번호 : WC-QT-' + compactYmd(m.issue) + '</div></div>' +
      '</div>' +
      '<hr class="qp-rule" /><hr class="qp-rule2" />' +

      '<table class="qp-parties"><colgroup><col style="width:17mm"/><col/></colgroup>' +
      '<tr><th>수 신</th><td>' + esc(client) + ' &nbsp;귀중</td></tr>' +
      '<tr><th>발 신</th><td>' + C.name + ' &nbsp;&nbsp;대표이사 ' + C.ceo + ' &nbsp;&nbsp;사업자등록번호 ' + C.biz + '</td></tr>' +
      '</table>' +

      '<p class="qp-lead">1. &nbsp;귀 기관의 무궁한 발전을 기원합니다.</p>' +
      '<p class="qp-lead">2. &nbsp;귀 기관의 「' + esc(task) + '」에 대하여 아래와 같이 견적합니다.</p>' +
      '<p class="qp-unit">* ' + vatWord + ' 금액임 &nbsp;&nbsp;(단위 : 원)</p>' +

      '<table class="qp-info"><colgroup><col style="width:24mm"/><col/></colgroup>' +
      '<tr><th>과 업 명</th><td>' + esc(task) + '</td></tr>' +
      (f.site ? '<tr><th>현 장</th><td>' + esc(f.site) + '</td></tr>' : '') +
      (f.scale ? '<tr><th>규 모</th><td>' + esc(f.scale) + '</td></tr>' : '') +
      '<tr><th>계약기간</th><td>' + esc(periodText) + '</td></tr>' +
      '</table>' +

      '<table class="qp-items"><colgroup><col style="width:22%"/><col style="width:35%"/><col style="width:7%"/><col style="width:7%"/><col style="width:10%"/><col style="width:9.5%"/><col style="width:9.5%"/></colgroup>' +
      '<thead><tr><th>품 명</th><th>규격 및 수행기준</th><th>수량</th><th>단위</th><th>월 단가</th><th>월 금액</th><th>' + (m.months === 12 ? '연간 금액' : m.months + '개월 금액') + '</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table>' +

      '<table class="qp-sum"><colgroup><col style="width:62%"/><col/></colgroup>' +
      sumRows +
      '<tr class="total"><td class="lbl">' + yearWord + ' 총 견적금액 (' + vatWord + ')</td><td class="val">' + fmt(m.total) + ' 원</td></tr>' +
      '<tr class="grand"><td class="lbl">금액(한글)</td><td class="val">' + korAmt(m.total) + ' &nbsp;( ₩ ' + fmt(m.total) + ' )</td></tr>' +
      '</table>' +

      '<div class="qp-offer"><h4>제 공 업 무 / 보 상 내 용</h4>' +
      '<p>제공업무 : ' + esc(provide) + '</p>' +
      '<p>손해배상 : 회사의 과실로 고객에게 손해가 발생한 경우 영업배상책임보험에 의거 배상합니다. &nbsp;<span class="mark">☞ 대인배상 이억원 / ☞ 대물배상 삼억원</span></p>' +
      '<p>특기사항 : ' + esc(note) + '</p>' +
      '<p>납부정보 : ' + esc(C.bank) + '</p>' +
      '</div>' +

      '<table class="qp-supplier">' +
      '<colgroup><col style="width:8mm"/><col style="width:26mm"/><col/><col style="width:14mm"/><col style="width:34mm"/><col style="width:19mm"/><col style="width:34mm"/></colgroup>' +
      '<tr><td class="vert" rowspan="4">공급자</td>' +
      '<th>사업자등록번호</th><td>' + C.biz + '</td><th>상 호</th><td>' + C.name + '</td><th>대표이사</th>' +
      '<td class="seal"><span class="seal-name">' + C.ceo + '</span><span class="seal-mark">(인)</span><img src="' + C.seal + '" alt="법인 직인" /></td></tr>' +
      '<tr><th>본점소재지</th><td colspan="5">' + C.addr + '</td></tr>' +
      '<tr><th>전화번호</th><td colspan="2">' + C.tel + ' &nbsp; H. ' + C.hp + ' &nbsp; FAX. ' + C.fax + '</td>' +
      '<th>E-MAIL</th><td colspan="2">' + C.mail + '</td></tr>' +
      '<tr><th>업 태</th><td>' + C.uptae + '</td><th>종 목</th><td colspan="3">' + C.jong + '</td></tr>' +
      '</table>' +

      '<div class="qp-slogan">책임과 신뢰를 중심으로 고객님의 삶의 안전을 책임집니다.</div>' +
      '<div class="qp-foot"><span>' + C.name + '</span><span>' + C.addr + '</span><span>T. ' + C.tel + '</span></div>' +
      '</div>';
  }

  /* ------------------------------------------------------------------ 렌더 */
  var lastSheet = '', sheetSig = '', docTimer = null;
  function scheduleDoc() {
    clearTimeout(docTimer);
    docTimer = setTimeout(renderDoc, 110);
  }
  function sheetSignature() {
    return JSON.stringify([
      state.plan.name, state.plan.w, state.plan.h, months(), state.form.client, state.form.site,
      state.markers.map(function (m) { return m.type + m.x.toFixed(4) + m.y.toFixed(4); }).join('|')
    ]);
  }
  function renderDoc() {
    var m = compute();
    var doc = el('q-doc');
    if (!doc) return;
    var page2;
    var sig = sheetSignature();
    var url = (sig === sheetSig && lastSheet) ? lastSheet : sheetDataURL();
    if (url) { lastSheet = url; sheetSig = sig; }
    if (url) {
      lastSheet = url;
      page2 = '<div class="quote-page plan" data-page="plan"><img src="' + url + '" alt="방역소독 설치 평면도" /></div>';
    } else {
      page2 = '<div class="quote-page plan" data-page="plan"><div class="qp-plan-note"><b>설치 평면도</b>도면을 올리고 장비를 배치하면 이 자리에 평면도가 만들어집니다.</div></div>';
    }
    doc.className = 'quote-doc ' + (state.tab === 'plan' ? 'view-plan' : 'view-quote');
    doc.innerHTML = '<div class="quote-page' + (state.items.length > 7 ? ' dense' : '') + '" data-page="quote">' + quotePageHTML(m) + '</div>' + page2;
    el('q-doc-no').textContent = '문서번호 WC-QT-' + compactYmd(m.issue);
    fitQuotePage();
    fitPreview();
  }

  /* 1쪽 내용이 A4 높이를 넘으면 글자 크기를 줄이지 않고 통째로 살짝 축소해 한 장에 담습니다. */
  function fitQuotePage() {
    var page = document.querySelector('#q-doc .quote-page[data-page="quote"]');
    if (!page) return;
    var body = page.querySelector('.qp-body');
    if (!body) return;
    body.style.transform = '';
    body.style.width = '';
    var wasHidden = page.style.display === 'none' || window.getComputedStyle(page).display === 'none';
    if (wasHidden) page.style.display = 'block';
    var cs = window.getComputedStyle(page);
    var avail = page.clientHeight - parseFloat(cs.paddingTop || 0) - parseFloat(cs.paddingBottom || 0);
    /* 인쇄할 때 글자 메트릭이 조금 달라지므로 12mm 안전 여백을 두고 맞춥니다. */
    avail -= 12 * (96 / 25.4);
    var need = body.scrollHeight;
    if (!avail || !need) return;
    if (need > avail + 2) {
      var k = Math.max(0.72, avail / need);
      body.style.transformOrigin = 'top left';
      body.style.transform = 'scale(' + k.toFixed(4) + ')';
      body.style.width = (100 / k).toFixed(2) + '%';
    }
    if (wasHidden) page.style.display = '';
  }

  function fitPreview() {
    var stage = el('q-stage'), doc = el('q-doc');
    if (!stage || !doc) return;
    var w = stage.clientWidth - 24;
    var s = Math.max(0.24, Math.min(1, w / 793.7));
    doc.style.zoom = s;
    doc.style.setProperty('--qs', s);
  }

  function updateDocChip() {
    var m = compute();
    var chip = el('q-total-chip');
    if (chip) chip.innerHTML = '총액 <b>' + fmt(m.total) + '원</b>';
  }

  function updateCountsPill() { updateCounts(); }

  function update(full) {
    var m = compute();
    updateDocChip();
    el('q-contract-pill').textContent = contractLabel(m.months);
    el('q-vat-pill').textContent = m.form.vat === 'incl' ? '포함' : '별도';
    el('q-monthly-hint').textContent = '품목 月 합계 ' + fmt(m.monthlySum) + '원';
    el('q-fee-hint').textContent = '1회성 품목 합계 ' + fmt(m.oneSum) + '원';
    var warn = el('q-form-warn');
    var msgs = [];
    if (m.monthly && Math.abs(m.monthly - m.monthlySum) > 1) {
      msgs.push('월 사용료(' + fmt(m.monthly) + '원)와 품목 월 합계(' + fmt(m.monthlySum) + '원)가 다릅니다. 그대로 두면 입력한 월 사용료로 계산합니다.');
    }
    if (!m.form.client) msgs.push('상호를 넣으면 견적서 받는 곳이 채워집니다.');
    if (!state.plan.img) msgs.push('도면을 올리면 2쪽 설치 평면도가 함께 만들어집니다.');
    warn.textContent = msgs.join(' ');
    if (full) {
      renderItems();
      scheduleDoc();
      save();
    } else {
      scheduleDoc();
      save();
    }
  }

  function flash(msg) {
    var st = el('q-save-state');
    if (!st) return;
    st.className = 'q-save-state warn';
    st.textContent = msg;
    clearTimeout(flash._t);
    flash._t = setTimeout(function () { if (st.textContent === msg) { st.textContent = ''; st.className = 'q-save-state'; } }, 9000);
  }

  /* ------------------------------------------------------------------ 예시 */
  function loadExample() {
    state.form = Object.assign(blankForm(), EXAMPLE.form);
    state.items = EXAMPLE.items.map(function (x) { return Object.assign({}, x); });
    state.markers = [];
    ORDER.forEach(function (type) {
      SAMPLE_PX[type].forEach(function (p) {
        state.markers.push({ type: type, x: p[0] / PXW, y: p[1] / PXH });
      });
    });
    state.hist = [];
    state.selected = -1;
    setForm(state.form);
    renderItems();
    if (state.plan.img && state.plan.src === C.sample) {
      state.plan.name = '상북 도면';
      layoutEditor();
    } else {
      loadPlanImage(C.sample, '상북 로컬푸드 도면');
    }
    el('q-auto-ext').value = 8;
    el('q-auto-in').value = 9;
    el('q-auto-fly').value = 6;
    el('q-auto-roach').value = 20;
    update(true);
    flash('상북 로컬푸드 예시를 불러왔습니다. 3년 계약·부가세 포함·43개소입니다.');
  }

  function newQuote() {
    state.form = blankForm();
    state.items = blankItems();
    state.markers = [];
    state.hist = [];
    state.selected = -1;
    setForm(state.form);
    renderItems();
    afterMarkerChange();
    update(true);
    flash('새 견적으로 비웠습니다. (도면은 그대로 둡니다)');
  }

  /* ------------------------------------------------------------------ 인쇄 */
  function printDoc() {
    try { fitQuotePage(); } catch (e) { }
    var style = document.createElement('style');
    style.id = 'q-print-style';
    /* @page 는 @media 안에 중첩하면 무시되므로 최상위 규칙으로 넣습니다. (인쇄에만 적용) */
    style.textContent = '@page{size:A4 portrait;margin:0}';
    document.head.appendChild(style);
    document.body.classList.add('quote-print');
    var done = function () {
      document.body.classList.remove('quote-print');
      var s = document.getElementById('q-print-style');
      if (s && s.parentNode) s.parentNode.removeChild(s);
      window.removeEventListener('afterprint', done);
    };
    window.addEventListener('afterprint', done);
    setTimeout(function () { window.print(); }, 80);
    setTimeout(done, 90000);
  }

  /* ------------------------------------------------------------------ 내려받기 */
  function download(name, data, mime) {
    var a = document.createElement('a');
    a.href = data;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { a.remove(); }, 400);
  }

  function safeName(s) {
    return String(s || '견적').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
  }
  function baseName() {
    var m = compute();
    return '웰캅_' + safeName(m.form.client || '견적') + '_방역소독_견적서_' + compactYmd(new Date());
  }

  function downloadPng() {
    var url = sheetDataURL();
    if (!url) { flash('평면도를 만들지 못했습니다.'); return; }
    download(baseName() + '_설치평면도.png', url, 'image/png');
  }

  function downloadJson() {
    var m = compute();
    var data = {
      kind: 'wellcop-quote', version: '1.3.0', savedAt: new Date().toISOString(),
      form: m.form, months: m.months,
      items: state.items,
      totals: { monthly: m.monthly, fee: m.fee, supply: m.supply, vat: m.vat, total: m.total, vatMode: m.form.vat },
      plan: { name: state.plan.name, counts: countByType(), total: totalMarkers(), markers: state.markers },
      company: { name: C.name, ceo: C.ceo, biz: C.biz }
    };
    download(baseName() + '.json', 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(data, null, 2)), 'application/json');
  }

  /* ------------------------------------------------------------------ 드라이브 */
  function gas() {
    var input = el('q-gas-url');
    return (gasUrl || (input && input.value) || '').trim();
  }

  function toDataURL(url) {
    return fetch(url, { cache: 'force-cache' }).then(function (r) { return r.blob(); }).then(function (b) {
      return new Promise(function (res, rej) {
        var fr = new FileReader();
        fr.onload = function () { res(String(fr.result)); };
        fr.onerror = rej;
        fr.readAsDataURL(b);
      });
    });
  }

  function standaloneHTML(page1, page2, css) {
    return '<!doctype html><html lang="ko"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>' + esc(baseName()) + '</title><style>' +
      'body{margin:0;background:#f4f2ec;font-family:"Malgun Gothic","맑은 고딕","Apple SD Gothic Neo",system-ui,sans-serif}' +
      '@page{size:A4 portrait;margin:0}' +
      '@media print{body{background:#fff}.quote-page{box-shadow:none;margin:0;page-break-after:always}}' +
      css + '</style></head><body>' +
      '<div class="quote-doc" style="zoom:1">' + page1 + page2 + '</div>' +
      '<p style="text-align:center;font-size:11px;color:#777;padding:10px 0 24px">WELLCOP LAB 웰캅견적실에서 만든 견적서입니다. 브라우저 인쇄(Ctrl+P) → ‘PDF로 저장’으로 제출용 PDF를 만들 수 있습니다.</p>' +
      '</body></html>';
  }

  function sendToDrive() {
    var url = gas();
    var st = el('q-save-state');
    if (!url) {
      st.className = 'q-save-state warn';
      st.textContent = '먼저 아래 ‘경로 1’을 펼쳐 Apps Script 주소를 넣고 [주소 저장]을 눌러 주세요.';
      var d = document.querySelector('.q-drive details');
      if (d) d.open = true;
      return;
    }
    st.className = 'q-save-state';
    st.textContent = '만드는 중… (평면도 PNG · 견적서 HTML · 데이터)';
    var m = compute();
    Promise.all([
      toDataURL(C.logo).catch(function () { return ''; }),
      toDataURL(C.seal).catch(function () { return ''; }),
      fetch('./assets/quote-room.css').then(function (r) { return r.text(); }).catch(function () { return ''; })
    ]).then(function (res) {
      var logoURL = res[0], sealURL = res[1], css = res[2];
      var page1 = quotePageHTML(m).replace(C.logo, logoURL || C.logo).replace(C.seal, sealURL || C.seal);
      var sheet = lastSheet || sheetDataURL();
      var page2 = '<div class="quote-page plan" data-page="plan"><img style="width:100%;display:block" src="' + sheet + '" alt="설치 평면도"></div>';
      var html = standaloneHTML('<div class="quote-page" data-page="quote">' + page1 + '</div>', page2, css);
      var nm = baseName();
      var jobs = [
        { name: nm + '.html', mime: 'text/html;charset=utf-8', text: html },
        { name: nm + '_설치평면도.png', base64: sheet.split(',')[1] || '', mime: 'image/png' }
      ];
      var summary = JSON.stringify({
        kind: 'wellcop-quote', company: C.name, ceo: C.ceo, biz: C.biz,
        client: m.form.client, task: m.form.task, site: m.form.site, scale: m.form.scale,
        months: m.months, vat: m.form.vat, monthly: m.monthly, fee: m.fee,
        supply: m.supply, vatAmount: m.vat, total: m.total, totalKor: korAmt(m.total),
        items: state.items, plan: { counts: countByType(), total: totalMarkers(), markers: state.markers }
      }, null, 1);
      jobs.push({ name: nm + '.json', mime: 'application/json', text: summary });

      return jobs.reduce(function (chain, job) {
        return chain.then(function (acc) {
          var payload = {
            folder: C.folder, name: job.name, mime: job.mime,
            data: job.text != null ? b64utf8(job.text) : job.base64
          };
          return fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(payload),
            redirect: 'follow'
          }).then(function (r) { return r.text(); }).then(function (txt) {
            var ok = false;
            try { ok = !!JSON.parse(txt).ok; } catch (e) { ok = /"ok"\s*:\s*true/.test(txt); }
            acc.push({ name: job.name, ok: ok, raw: txt.slice(0, 180) });
            return acc;
          }).catch(function (err) {
            /* Apps Script 는 응답 헤더를 읽지 못하는 경우가 있어, 한 번 더 보내고 '확인 불가'로 남깁니다. */
            return fetch(url, {
              method: 'POST', mode: 'no-cors',
              headers: { 'Content-Type': 'text/plain;charset=utf-8' },
              body: JSON.stringify(payload)
            }).then(function () {
              acc.push({ name: job.name, ok: 'unverified', raw: '응답 확인 불가' });
              return acc;
            }).catch(function () {
              acc.push({ name: job.name, ok: false, raw: String(err && err.message || err) });
              return acc;
            });
          });
        });
      }, Promise.resolve([]));
    }).then(function (results) {
      var ok = results.filter(function (r) { return r.ok === true; });
      var unv = results.filter(function (r) { return r.ok === 'unverified'; });
      if (ok.length === results.length) {
        st.className = 'q-save-state ok';
        st.innerHTML = '✅ 드라이브 <b>' + C.folder + '</b>에 저장했습니다.<br/>' +
          results.map(function (r) { return '· ' + esc(r.name); }).join('<br/>');
      } else if (!ok.length && unv.length === results.length) {
        st.className = 'q-save-state';
        st.innerHTML = '📤 요청을 보냈습니다. 브라우저가 Apps Script 응답을 읽지 못해 저장 여부는 확인하지 못했습니다.<br/>' +
          '드라이브 <b>' + C.folder + '</b> 폴더를 열어 ' + results.length + '개 파일이 보이는지 확인해 주세요.';
      } else if (!ok.length && !unv.length) {
        st.className = 'q-save-state warn';
        st.innerHTML = '⚠️ 저장을 확인하지 못했습니다. Apps Script 배포 설정(액세스: 모든 사용자)과 주소를 확인해 주세요.<br/>' +
          '<span style="opacity:.7">' + esc(results[0] ? results[0].raw : '') + '</span>';
      } else {
        st.className = 'q-save-state warn';
        st.innerHTML = ok.length + '/' + results.length + '개 저장 확인' + (unv.length ? ' (' + unv.length + '개 확인 불가)' : '') + '.<br/>' +
          results.map(function (r) {
            return (r.ok === true ? '✅ ' : (r.ok === 'unverified' ? '📤 ' : '⚠️ ')) + esc(r.name) +
              (r.ok === true ? '' : (r.ok === 'unverified' ? '' : ' — ' + esc(r.raw)));
          }).join('<br/>');
      }
    }).catch(function (err) {
      st.className = 'q-save-state warn';
      st.textContent = '전송 실패: ' + (err && err.message ? err.message : err);
    });
  }

  function b64utf8(str) {
    return btoa(unescape(encodeURIComponent(str)));
  }

  /* ------------------------------------------------------------------ 인절미 */
  function briefText() {
    var m = compute(), c = countByType();
    var lines = [];
    lines.push('[웰캅견적실] 견적서 Drive 저장 요청');
    lines.push('상호: ' + (m.form.client || '(미입력)'));
    lines.push('과업명: ' + (m.form.task || (m.form.client ? m.form.client + ' 방역소독 용역' : '(미입력)')));
    if (m.form.site) lines.push('현장: ' + m.form.site);
    if (m.form.scale) lines.push('규모: ' + m.form.scale);
    lines.push('계약기간: ' + m.months + '개월' + (m.start ? ' (' + ymd(m.start) + '~' + ymd(m.end) + ')' : ''));
    lines.push('금액: 월 ' + fmt(m.monthly) + '원 · 초기 ' + fmt(m.fee) + '원 · 총 ' + fmt(m.total) + '원 (' + (m.form.vat === 'incl' ? '부가세 포함' : '부가세 별도') + ')');
    lines.push('품목: ' + state.items.map(function (it) {
      return it.name + ' ' + num(it.qty) + it.unit + (num(it.price) ? '×' + fmt(num(it.price)) : '');
    }).join(' / '));
    lines.push('도면: 외부 ' + c.extRat + ' · 실내 ' + c.inRat + ' · 포충기 ' + c.fly + ' · 바퀴 ' + c.roach + ' (총 ' + totalMarkers() + '개소)' + (state.plan.name ? ' — ' + state.plan.name : ''));
    lines.push('요청: 이 내용으로 공식 웰캅견적서(XLSX·PDF)를 만들어 구글 드라이브 피클/03_업무·자료에 저장하고 링크를 알려 주세요. 도면 배치 좌표는 아래 JSON에 있습니다.');
    lines.push('');
    lines.push(JSON.stringify({
      kind: 'wellcop-quote', client: m.form.client, task: m.form.task, site: m.form.site,
      months: m.months, vat: m.form.vat, monthly: m.monthly, fee: m.fee,
      supply: m.supply, vatAmount: m.vat, total: m.total,
      items: state.items, plan: { counts: c, total: totalMarkers(), markers: state.markers }
    }));
    return lines.join('\n');
  }

  function copyBrief() {
    var text = briefText();
    var done = function () {
      var st = el('q-save-state');
      st.className = 'q-save-state ok';
      st.innerHTML = '📋 요약을 복사했습니다. 인절미 앱 대화창에 붙여넣으면 견적서를 만들어 드라이브에 저장해 드립니다.';
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text, done); });
    } else fallbackCopy(text, done);
  }

  function fallbackCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { flash('복사에 실패했습니다. 직접 선택해 주세요.'); }
    setTimeout(function () { ta.remove(); }, 300);
  }

  function toInbox() {
    var m = compute();
    var items = store.get('inbox', []);
    items.unshift({
      target: '드라이브·피클봇',
      text: '웰캅견적서 저장 — ' + (m.form.client || '고객사') + ' · ' + fmt(m.total) + '원 · ' + m.months + '개월 (견적실에서 보냄)',
      date: U.fmtDate(new Date()),
      state: '대기중'
    });
    store.set('inbox', items.slice(0, 40));
    var st = el('q-save-state');
    st.className = 'q-save-state ok';
    st.innerHTML = '📥 지시함(아래 06 비서에게 지시)에 담았습니다. 화면을 새로 고치면 목록에 보입니다.';
  }

  /* ------------------------------------------------------------------ 연결 */
  function initTabs() {
    var q = el('q-tab-quote'), p = el('q-tab-plan');
    function set(tab) {
      state.tab = tab;
      if (q) q.setAttribute('aria-selected', String(tab === 'quote'));
      if (p) p.setAttribute('aria-selected', String(tab === 'plan'));
      setTimeout(fitQuotePage, 0);
      var doc = el('q-doc');
      if (doc) doc.className = 'quote-doc ' + (tab === 'plan' ? 'view-plan' : 'view-quote');
      el('q-preview-note').textContent = tab === 'plan' ? '2쪽 · 설치 평면도 (A4)' : '1쪽 · 공식 견적서 (A4)';
      save();
    }
    if (q) q.addEventListener('click', function () { set('quote'); });
    if (p) p.addEventListener('click', function () { set('plan'); });
    set(state.tab);
  }

  function initPalette() {
    document.querySelectorAll('#q-plan-palette [data-tool]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.tool = b.getAttribute('data-tool');
        document.querySelectorAll('#q-plan-palette [data-tool]').forEach(function (x) {
          x.setAttribute('aria-pressed', String(x === b));
        });
        var c = el('q-plan-canvas');
        if (c) c.style.cursor = state.tool === 'erase' ? 'not-allowed' : 'crosshair';
      });
    });
  }

  function initPlan() {
    var file = el('q-plan-file');
    el('q-plan-upload').addEventListener('click', function () { file.click(); });
    document.querySelectorAll('[data-plan-pick]').forEach(function (b) { b.addEventListener('click', function () { file.click(); }); });
    el('q-plan-sample').addEventListener('click', function () { loadPlanImage(C.sample, '상북 로컬푸드 도면'); });
    document.querySelectorAll('[data-plan-sample]').forEach(function (b) {
      b.addEventListener('click', function () { loadPlanImage(C.sample, '상북 로컬푸드 도면'); });
    });
    file.addEventListener('change', function () { readFile(file.files && file.files[0]); file.value = ''; });
    el('q-plan-undo').addEventListener('click', undoMarkers);
    el('q-plan-clear').addEventListener('click', clearMarkers);
    el('q-plan-auto').addEventListener('click', autoPlace);

    var stage = el('q-plan-stage');
    ['dragenter', 'dragover'].forEach(function (ev) {
      stage.addEventListener(ev, function (e) { e.preventDefault(); stage.style.borderColor = 'var(--gold)'; });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      stage.addEventListener(ev, function (e) { e.preventDefault(); stage.style.borderColor = ''; });
    });
    stage.addEventListener('drop', function (e) {
      var dt = e.dataTransfer;
      if (dt && dt.files && dt.files[0]) readFile(dt.files[0]);
    });

    window.addEventListener('resize', function () {
      clearTimeout(initPlan._t);
      initPlan._t = setTimeout(function () { layoutEditor(); fitPreview(); }, 150);
    });
    bindEditor();
    layoutEditor();
  }

  function initDrive() {
    var input = el('q-gas-url');
    if (input) input.value = gasUrl || '';
    el('q-gas-save').addEventListener('click', function () {
      gasUrl = (input.value || '').trim();
      store.set('quoteGasUrl', gasUrl);
      flash(gasUrl ? 'Apps Script 주소를 저장했습니다.' : '주소를 비웠습니다.');
    });
    el('q-gas-copy').addEventListener('click', function () {
      fallbackCopy(APPS_SCRIPT, function () { flash('설치용 코드를 복사했습니다. script.google.com 새 프로젝트에 붙여넣으세요.'); });
    });
    el('q-gas-test').addEventListener('click', function () {
      var url = gas();
      var st = el('q-save-state');
      if (!url) { flash('먼저 Apps Script 주소를 넣어 주세요.'); return; }
      st.className = 'q-save-state';
      st.textContent = '연결 확인 중…';
      fetch(url, { method: 'GET', redirect: 'follow' }).then(function (r) { return r.text(); }).then(function (t) {
        st.className = /ok/.test(t) ? 'q-save-state ok' : 'q-save-state warn';
        st.textContent = /ok/.test(t) ? '연결됐습니다. 이제 [드라이브로 보내기]를 누르면 저장됩니다.' : '응답이 예상과 다릅니다: ' + t.slice(0, 120);
      }).catch(function (e) {
        st.className = 'q-save-state warn';
        st.textContent = '연결하지 못했습니다: ' + (e && e.message ? e.message : e) + ' — 배포 액세스를 ‘모든 사용자’로 했는지 확인해 주세요.';
      });
    });
    el('q-gas-send').addEventListener('click', sendToDrive);
    el('q-brief').addEventListener('click', copyBrief);
    el('q-inbox').addEventListener('click', toInbox);
    var code = el('q-gas-code');
    if (code) code.value = APPS_SCRIPT;
  }

  var APPS_SCRIPT = [
    '/** 웰캅견적실 → 내 구글 드라이브 저장 */',
    'function doPost(e) {',
    '  try {',
    '    var p = JSON.parse(e.postData.contents);',
    '    var folder = getFolder_(p.folder || "피클/03_업무·자료");',
    '    var blob = Utilities.newBlob(Utilities.base64Decode(p.data), p.mime || "application/octet-stream", p.name || "wellcop");',
    '    var file = folder.createFile(blob);',
    '    return json_({ ok: true, id: file.getId(), url: file.getUrl(), name: file.getName() });',
    '  } catch (err) {',
    '    return json_({ ok: false, error: String(err) });',
    '  }',
    '}',
    '',
    'function doGet() { return json_({ ok: true, service: "wellcop-quote-saver" }); }',
    '',
    'function getFolder_(path) {',
    '  var parts = String(path).split("/");',
    '  var it = DriveApp.getRootFolder();',
    '  for (var i = 0; i < parts.length; i++) {',
    '    if (!parts[i]) continue;',
    '    var found = it.getFoldersByName(parts[i]);',
    '    it = found.hasNext() ? found.next() : it.createFolder(parts[i]);',
    '  }',
    '  return it;',
    '}',
    '',
    'function json_(o) {',
    '  return ContentService.createTextOutput(JSON.stringify(o))',
    '    .setMimeType(ContentService.MimeType.JSON);',
    '}'
  ].join('\n');

  function initMisc() {
    el('q-sample').addEventListener('click', loadExample);
    el('q-new').addEventListener('click', newQuote);
    el('q-add-preset').addEventListener('change', function (e) {
      addItem(e.target.value);
      e.target.value = '';
    });
    el('q-items-autosum').addEventListener('click', function () {
      var m = compute();
      state.form.monthly = m.monthlySum;
      state.form.fee = m.oneSum;
      setForm(state.form);
      update(true);
      flash('품목 합계를 월 사용료·초기 시설비에 넣었습니다.');
    });
    el('q-items-sync').addEventListener('click', function () {
      var c = countByType(), n = 0;
      state.items.forEach(function (it) {
        if (it.plan && c[it.plan] != null) { it.qty = c[it.plan]; n += 1; }
      });
      if (!n) { flash('도면 수량과 연결된 품목이 없습니다. 품목 추가에서 쥐트랩·포충기를 넣어 보세요.'); return; }
      var m = compute();
      state.form.monthly = m.monthlySum;
      state.form.fee = m.oneSum;
      setForm(state.form);
      update(true);
      flash('도면 마커 수량을 품목에 반영하고 합계를 다시 계산했습니다.');
    });
    el('q-print').addEventListener('click', printDoc);
    el('q-png').addEventListener('click', downloadPng);
    el('q-download-json').addEventListener('click', downloadJson);
    var jq = el('jump-quote');
    if (jq) jq.addEventListener('click', function () {
      var s = el('quote'); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  /* ------------------------------------------------------------------ 시작 */
  function boot() {
    if (!el('quote')) return;
    state.logoImg = new Image();
    state.logoImg.onload = function () { sheetSig = ''; scheduleDoc(); };
    state.logoImg.src = C.logo;
    bindForm();
    initTabs();
    initPalette();
    initPlan();
    initDrive();
    initMisc();
    renderItems();
    updateCounts();
    if (state.plan.src) {
      loadPlanImage(state.plan.src, state.plan.name);
    } else {
      el('q-plan-empty').style.display = 'grid';
      layoutEditor();
    }
    update(true);
    setTimeout(fitPreview, 60);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
