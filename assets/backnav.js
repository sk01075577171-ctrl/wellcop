/* ============================================================================
   WELLCOP LAB · backnav.js  (v2.2.1)
   ----------------------------------------------------------------------------
   안드로이드·모바일 브라우저와 홈 화면 앱(PWA)에서 '뒤로가기'를 눌렀을 때
   보던 화면이 통째로 닫히거나 빠져나가던 문제를 고칩니다.

   동작 방식
   · 상세 창·모달·3D 방 정보(HUD)가 열리면 히스토리에 표시 한 칸을 쌓습니다.
   · 뒤로가기(popstate)가 오면 페이지를 나가지 않고, 열려 있는 창 가운데
     '맨 위 하나'만 닫습니다. 한 번에 하나씩이므로 중첩 창도 안전합니다.
   · X 버튼·배경 클릭·ESC 로 직접 닫은 경우에는 쌓아 둔 칸을 한 칸 되돌려
     히스토리가 어긋나지 않게 맞춥니다(무한 루프 방지 장치 포함).
   · 같은 창이 두 번 쌓이지 않습니다.

   적용 대상 (따로 손대지 않아도 자동으로 잡힙니다)
   · 화면을 덮는 모든 창: .modal 이 붙은 요소 (프로젝트 상세·앱 설치·
     AI 두뇌 설정·법인 갱신 상세/새 항목·입찰 상세/새 공고 등)
   · 3D 미니월드 방 정보 패널: #world-hud
   · 앞으로 새로 만드는 창도 .modal 클래스를 쓰면 그대로 적용됩니다.

   닫기 버튼 추가용 표식: [data-wc-close] 를 단 버튼을 누르면 그 창이 닫힙니다.
   ============================================================================ */
(function () {
  'use strict';

  if (window.WELLCOP && window.WELLCOP.back) return;

  var PAGE_STATE_KEY = 'wcLayer';

  var stack = [];   /* 지금 열려 있는 레이어 — 마지막 항목이 화면 맨 위 */
  var owned = 0;    /* 우리가 밀어 둔 히스토리 칸 수(아직 되돌리지 않은 것) */
  var debt = 0;     /* 직접 닫기로 생긴 '되돌릴 칸' — history.back() 응답 대기 */

  /* ---------------------------------------------------------------- 기본 도우미 */
  function isLayer(el) {
    if (!el || el.nodeType !== 1 || !el.classList) return false;
    return el.classList.contains('modal') || el.id === 'world-hud';
  }

  /* .show 가 붙었더라도 실제로 그려져 있어야 '열린 것'으로 봅니다
     (display:none·hidden 클래스로 숨은 경우를 걸러 냅니다). */
  function isOpen(el) {
    if (!el.classList.contains('show')) return false;
    if (el.classList.contains('hidden')) return false;
    return el.getClientRects().length > 0;
  }

  function currentState() {
    var st = history.state, copy = {}, k;
    if (st && typeof st === 'object') {
      for (k in st) {
        if (Object.prototype.hasOwnProperty.call(st, k)) copy[k] = st[k];
      }
    }
    return copy;
  }

  function emit(name, detail) {
    try {
      document.dispatchEvent(new CustomEvent(name, { detail: detail }));
    } catch (e) { /* 구형 브라우저 */ }
  }

  /* ---------------------------------------------------------------- 히스토리 */
  /* 지금 페이지 위에 '표시 한 칸'을 쌓습니다. URL 은 그대로 둡니다. */
  function pushEntry() {
    try {
      history.pushState({ wcLayer: stack.length }, '', location.href);
      owned += 1;
    } catch (e) {
      /* 히스토리를 못 쓰는 환경(아주 오래된 브라우저)에서는 그냥 동작합니다. */
    }
  }

  /* 직접 닫았을 때: 쌓아 둔 칸을 한 칸 되돌립니다.
     (실제로 칸이 줄어드는 시점은 popstate 가 도착할 때입니다) */
  function backOut() {
    if (owned <= 0) return;
    debt += 1;
    try {
      history.back();
    } catch (e) {
      debt -= 1;
    }
  }

  /* 처음 화면(기본 칸)에 표시를 남겨, 뒤로가기 이벤트와 우리 칸을 구분합니다. */
  function markBase() {
    try {
      var st = currentState();
      if (typeof st[PAGE_STATE_KEY] !== 'number') {
        st[PAGE_STATE_KEY] = 0;
        history.replaceState(st, '', location.href);
      }
    } catch (e) { /* 무시 */ }
  }

  /* ---------------------------------------------------------------- 열기 / 닫기 */
  function openLayer(el) {
    if (stack.indexOf(el) >= 0) return;   /* 이미 쌓인 창은 중복으로 쌓지 않습니다 */
    stack.push(el);
    pushEntry();
    emit('wc:layeropen', { el: el, depth: stack.length });
  }

  function hideLayer(el, byHistory) {
    el.classList.remove('show');
    if (el.hasAttribute('aria-hidden')) el.setAttribute('aria-hidden', 'true');
    emit('wc:layerclosed', { el: el, byHistory: !!byHistory });
  }

  /* DOM 상태와 우리 스택을 맞춥니다. */
  function sync(el) {
    if (!isLayer(el)) return;

    var open = isOpen(el);
    var idx = stack.indexOf(el);

    if (open) {
      if (idx < 0) openLayer(el);
      return;
    }

    if (idx < 0) return;
    stack.splice(idx, 1);
    /* 창이 하나 닫혔으니 쌓아 둔 히스토리도 한 칸 정리합니다.
       칸은 '개수'로만 맞추면 되므로 위·아래 창 구분 없이 한 칸이면 됩니다. */
    backOut();
  }

  function scan(node) {
    if (!node || node.nodeType !== 1) return;
    sync(node);
    if (node === document.body || node === document.documentElement) return;
    if (!node.querySelectorAll) return;
    var inner = node.querySelectorAll('.modal, #world-hud');
    for (var i = 0; i < inner.length; i++) sync(inner[i]);
  }

  /* ---------------------------------------------------------------- 뒤로가기 */
  window.addEventListener('popstate', function () {
    var ourBack = debt > 0;
    if (owned > 0) owned -= 1;

    /* 방금 우리가 부른 history.back() 의 응답이면 그대로 삼킵니다. */
    if (ourBack) {
      debt -= 1;
      return;
    }

    /* 열린 창이 없으면 브라우저 기본 동작(페이지 이동)에 맡깁니다. */
    if (!stack.length) return;

    var el = stack.pop();
    if (isOpen(el)) hideLayer(el, true);
  });

  /* ---------------------------------------------------------------- 관찰자 */
  var observer = new MutationObserver(function (records) {
    var i, j, r, n;
    for (i = 0; i < records.length; i++) {
      r = records[i];
      if (r.type === 'attributes') {
        if (r.target && r.target.nodeType === 1) scan(r.target);
      } else if (r.type === 'childList') {
        for (j = 0; j < r.addedNodes.length; j++) {
          n = r.addedNodes[j];
          if (n && n.nodeType === 1) scan(n);
        }
      }
    }
  });

  function start() {
    markBase();
    try {
      observer.observe(document.body, {
        attributes: true,
        attributeFilter: ['class'],
        subtree: true,
        childList: true
      });
    } catch (e) { /* MutationObserver 가 없는 환경 */ }

    /* 열려 있는 채로 페이지가 뜨는 경우(다른 스크립트가 먼저 연 창)를 한 번 맞춥니다. */
    scan(document.body);
  }

  /* [data-wc-close] 버튼 — 그 창을 닫습니다. */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var btn = t.closest('[data-wc-close]');
    if (!btn) return;
    var layer = btn.closest('.modal, #world-hud');
    if (!layer) return;
    e.preventDefault();
    hideLayer(layer, false);
  });

  /* ---------------------------------------------------------------- 공개 API */
  window.WELLCOP = window.WELLCOP || {};
  window.WELLCOP.back = {
    version: '2.2.1',
    open: openLayer,
    close: function (el) { if (isLayer(el)) hideLayer(el, false); },
    closeTop: function () {
      if (!stack.length) return false;
      hideLayer(stack[stack.length - 1], false);
      return true;
    },
    layers: function () { return stack.slice(); },
    depth: function () { return stack.length; }
  };

  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
})();
