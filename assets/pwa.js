/* ============================================================================
   WELLCOP LAB · PWA 설치 도우미
   - 서비스 워커 등록(오프라인 셸)과 새 버전 알림
   - '📲 앱 설치' 버튼: 설치 창(beforeinstallprompt) 지원 시 바로 띄우고,
     지원하지 않는 브라우저(삼성 인터넷·iOS Safari 등)는 기기별 안내를 보여 줍니다.
   ============================================================================ */
(function () {
  'use strict';

  var UA = navigator.userAgent || '';
  var isAndroid = /Android/i.test(UA);
  var isIOS = /iPad|iPhone|iPod/.test(UA) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isSamsung = /SamsungBrowser/i.test(UA);
  var isWhale = /Whale/i.test(UA);
  var isFirefox = /Firefox|FxiOS/i.test(UA);
  var isEdge = /Edg\//.test(UA);
  var isChrome = /Chrome\//.test(UA) && !isEdge && !isSamsung && !isWhale && !/OPR\//.test(UA);
  var isInApp = /KAKAOTALK|NAVER\(|Instagram|FBAN|FBAV|Line\/|DaumApps/i.test(UA);
  var isLocalFile = location.protocol === 'file:';
  var canUseSW = ('serviceWorker' in navigator) && /^https?:$/.test(location.protocol);

  var installBtn = document.getElementById('install-btn');
  var modal = document.getElementById('install-modal');
  var body = document.getElementById('install-body');
  var nowBtn = document.getElementById('install-now');
  var toast = document.getElementById('pwa-toast');
  var deferred = null;
  var lastFocus = null;
  var reloading = false;
  var toastTimer = null;

  function isStandalone() {
    try {
      return window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(display-mode: fullscreen)').matches ||
        window.navigator.standalone === true;
    } catch (e) { return window.navigator.standalone === true; }
  }

  function showToast(html, opts) {
    if (!toast) return;
    opts = opts || {};
    toast.innerHTML = html + '<button type="button" class="close" aria-label="닫기">×</button>';
    toast.classList.add('show');
    var close = toast.querySelector('.close');
    if (close) close.addEventListener('click', function () {
      toast.classList.remove('show');
      if (toastTimer) clearTimeout(toastTimer);
    });
    if (toastTimer) clearTimeout(toastTimer);
    if (opts.stay !== true) {
      toastTimer = setTimeout(function () { toast.classList.remove('show'); }, opts.ms || 6000);
    }
  }

  /* ------------------------------------------------------------ 안내 문구 */
  function stepsFor(platform) {
    if (platform === 'ios') {
      return {
        title: '아이폰 · Safari',
        steps: [
          '이 주소를 <b>Safari</b>로 엽니다. (아이폰은 Safari에서만 홈 화면에 추가됩니다)',
          '아래 가운데 <b>공유</b> 버튼(⬆️ 네모)을 누릅니다.',
          '목록을 내려 <b>홈 화면에 추가</b>를 누릅니다.',
          '오른쪽 위 <b>추가</b>를 누르면 <b>웰캅LAB</b> 아이콘이 생깁니다.'
        ],
        note: '카카오톡·네이버·인스타그램 같은 앱 안의 브라우저에서는 설치 메뉴가 없습니다. Safari로 열어 주세요.'
      };
    }
    if (platform === 'samsung') {
      return {
        title: '갤럭시 · 삼성 인터넷',
        steps: [
          '오른쪽 아래 <b>≡</b>(메뉴)를 누릅니다.',
          '<b>현재 페이지 추가</b> → <b>홈 화면에 추가</b>를 고릅니다.',
          '<b>추가</b>를 누르면 홈 화면에 <b>웰캅LAB</b> 아이콘이 생깁니다.',
          '아이콘을 누르면 주소창 없는 앱 화면으로 열립니다.'
        ],
        note: '메뉴에 <b>앱 설치</b>가 보이면 그쪽을 눌러도 됩니다. 둘 다 같은 결과입니다.'
      };
    }
    if (platform === 'android') {
      return {
        title: '안드로이드 · Chrome',
        steps: [
          '브라우저 오른쪽 위 <b>⋮</b>(메뉴)를 누릅니다.',
          '<b>앱 설치</b>(또는 <b>홈 화면에 추가</b>)를 고릅니다.',
          '이름이 <b>웰캅LAB</b>인지 확인하고 <b>설치</b>를 누릅니다.',
          '홈 화면에 생긴 아이콘을 누르면 주소창 없는 앱 화면으로 열립니다.'
        ],
        note: '삼성 인터넷은 아래 <b>≡</b> → <b>현재 페이지 추가</b> → <b>홈 화면에 추가</b> 순서입니다.'
      };
    }
    return {
      title: 'PC · Chrome / Edge',
      steps: [
        '주소창 오른쪽의 <b>설치 아이콘</b>(모니터에 ↓)을 누르거나, <b>⋮</b> → <b>저장 및 공유</b> → <b>앱 설치</b>를 고릅니다.',
        'Edge는 오른쪽 위 <b>⋯</b> → <b>앱</b> → <b>이 사이트를 앱으로 설치</b>입니다.',
        '<b>설치</b>를 누르면 바탕화면·시작 메뉴(작업표시줄)에 <b>WELLCOP LAB</b> 아이콘이 생깁니다.',
        '그 아이콘으로 열면 브라우저 창 없이 앱처럼 뜹니다.'
      ],
      note: '시크릿(비공개) 창에서는 설치 버튼이 보이지 않습니다. 일반 창에서 열어 주세요.'
    };
  }

  function platformOf() {
    if (isIOS) return 'ios';
    if (isAndroid) return isSamsung ? 'samsung' : 'android';
    return 'desktop';
  }

  function envLabel() {
    var os = isIOS ? '아이폰' : (isAndroid ? '안드로이드' : 'PC');
    var br = isSamsung ? '삼성 인터넷' : isWhale ? '웨일' : isEdge ? 'Edge' :
      isFirefox ? 'Firefox' : isChrome ? 'Chrome' : (isIOS ? 'Safari' : '브라우저');
    if (isInApp) br = '앱 내부 브라우저';
    return os + ' · ' + br;
  }

  function renderGuide(active) {
    if (!body) return;
    var order = isIOS ? ['ios', 'desktop', 'android']
      : isAndroid ? ['android', 'samsung', 'ios', 'desktop']
        : ['desktop', 'android', 'ios'];
    active = active || platformOf();
    if (order.indexOf(active) < 0) active = order[0];

    var tabs = order.map(function (key) {
      var label = key === 'ios' ? '아이폰' : key === 'samsung' ? '갤럭시(삼성)' :
        key === 'android' ? '안드로이드' : 'PC';
      return '<button type="button" role="tab" data-plat="' + key + '" aria-selected="' +
        (key === active ? 'true' : 'false') + '">' + label + '</button>';
    }).join('');

    var conf = stepsFor(active);
    var rows = conf.steps.map(function (s) { return '<li>' + s + '</li>'; }).join('');
    var warn = '';
    if (isInApp) {
      warn = '<div class="warn">지금은 <b>앱 안의 브라우저</b>로 열려 있습니다. ' +
        '오른쪽 위 <b>⋮</b> → <b>다른 브라우저로 열기</b>(Chrome·Safari)로 바꾼 뒤 설치해 주세요.</div>';
    } else if (isLocalFile) {
      warn = '<div class="warn">지금은 내 PC에 있는 <b>파일</b>로 열려 있어 설치가 되지 않습니다. ' +
        '인터넷 주소 <b>https://sk01075577171-ctrl.github.io/wellcop/</b> 로 열면 설치할 수 있습니다.</div>';
    }
    body.innerHTML = warn +
      '<div class="install-tabs" role="tablist">' + tabs + '</div>' +
      '<ol class="install-steps">' + rows + '</ol>' +
      '<p class="install-note">현재 환경: <b>' + envLabel() + '</b>' + (conf.note ? ' — ' + conf.note : '') + '</p>';

    body.querySelectorAll('[data-plat]').forEach(function (b) {
      b.addEventListener('click', function () { renderGuide(b.getAttribute('data-plat')); });
    });
  }

  function openModal(active) {
    if (!modal) return;
    lastFocus = document.activeElement;
    renderGuide(active);
    var cta = !!deferred && !isStandalone();
    if (nowBtn) nowBtn.classList.toggle('hidden', !cta);
    modal.classList.add('show');
    var first = nowBtn && cta ? nowBtn : modal.querySelector('#install-close');
    if (first) first.focus();
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.remove('show');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  /* ------------------------------------------------------------ 설치 창 띄우기 */
  function runPrompt() {
    if (!deferred) return false;
    var evt = deferred;
    deferred = null;
    if (installBtn) installBtn.classList.remove('is-ready');
    try { evt.prompt(); } catch (e) { return false; }
    evt.userChoice && evt.userChoice.then(function (choice) {
      if (choice && choice.outcome === 'accepted') {
        showToast('🎉 <b>웰캅LAB</b>을 설치했습니다. 홈 화면에서 열어 보세요.');
        closeModal();
      } else {
        // 설치 창을 닫았을 때는 안내 모달을 겹쳐 띄우지 않고, 짧은 안내만 남깁니다.
        showToast('설치를 취소했습니다. 브라우저 메뉴의 <b>앱 설치 · 홈 화면에 추가</b>로 언제든 설치할 수 있습니다.', { ms: 7000 });
      }
    }).catch(function () {});
    return true;
  }

  /* ------------------------------------------------------------ 버튼 */
  if (installBtn) {
    installBtn.addEventListener('click', function () {
      if (deferred && runPrompt()) return;
      openModal();
    });
  }
  if (nowBtn) nowBtn.addEventListener('click', function () {
    if (!runPrompt()) openModal();
  });
  if (modal) {
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    var closeBtn = document.getElementById('install-close');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modal && modal.classList.contains('show')) closeModal();
  });

  document.addEventListener('wcp:installable', function () {
    deferred = window.__wcpInstallPrompt || null;
    if (installBtn && deferred) installBtn.classList.add('is-ready');
  });

  document.addEventListener('wcp:installed', function () {
    deferred = null;
    if (installBtn) { installBtn.classList.remove('is-ready'); installBtn.classList.add('hidden'); }
    showToast('🎉 홈 화면·바탕화면에 <b>웰캅LAB</b> 아이콘이 생겼습니다.');
    closeModal();
  });

  if (deferred === null && window.__wcpInstallPrompt) deferred = window.__wcpInstallPrompt;

  // 이미 앱으로 열려 있으면 설치 버튼은 감춥니다.
  if (isStandalone() && installBtn) installBtn.classList.add('hidden');

  /* ------------------------------------------------------------ 서비스 워커 */
  /* 새 버전이 배포되면 자동으로 새 워커로 바꾸고 한 번만 새로고침합니다.
     - skipWaiting + clients.claim (sw.js) → controllerchange → 아래 safeReload
     - 무한 새로고침 방지: sessionStorage 에 시각·횟수를 남기고 15초 안, 탭당 3회까지만
     - GitHub Pages CDN 이 예전 문서를 주는 경우를 막기 위해 sw.js?v=버전 으로 등록하고
       updateViaCache: 'none', 화면 복귀·30분마다 업데이트 확인 */
  var hadController = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
  var RELOAD_GUARD = 'wellcop.reload.guard';
  var SW_URL = './sw.js?v=2.2.1';
  var swReg = null;
  var lastUpdateCheck = 0;

  function safeReload() {
    if (reloading) return;
    var now = Date.now(), st = { at: 0, n: 0 };
    try { st = JSON.parse(sessionStorage.getItem(RELOAD_GUARD) || 'null') || st; } catch (e) { st = st; }
    if (now - Number(st.at || 0) < 15000) return;   /* 방금 새로고침 → 반복 금지 */
    if (Number(st.n || 0) >= 3) return;             /* 탭당 최대 3회 */
    try { sessionStorage.setItem(RELOAD_GUARD, JSON.stringify({ at: now, n: Number(st.n || 0) + 1 })); } catch (e) { /* 저장 불가 환경은 이번 한 번만 */ }
    reloading = true;
    location.reload();
  }

  function applyUpdate(worker) {
    if (worker && worker.state !== 'redundant') {
      try { worker.postMessage({ type: 'SKIP_WAITING' }); } catch (e) { /* 무시 */ }
    }
    /* controllerchange 가 오지 않는 예외(이미 제어 중인 새 워커)도 1.8초 뒤 한 번 더 확인 */
    setTimeout(function () { if (!reloading) safeReload(); }, 1800);
  }

  function checkForUpdate(force) {
    if (!swReg) return;
    var now = Date.now();
    if (!force && now - lastUpdateCheck < 60000) return;
    lastUpdateCheck = now;
    swReg.update().catch(function () { /* 오프라인 등 */ });
  }

  if (canUseSW) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register(SW_URL, { scope: './', updateViaCache: 'none' }).then(function (reg) {
        swReg = reg;
        if (reg.waiting && navigator.serviceWorker.controller) applyUpdate(reg.waiting);
        reg.addEventListener('updatefound', function () {
          var sw = reg.installing;
          if (!sw) return;
          sw.addEventListener('statechange', function () {
            if (sw.state !== 'installed') return;
            if (navigator.serviceWorker.controller) applyUpdate(sw);
          });
        });
        setTimeout(function () { checkForUpdate(true); }, 2500);
      }).catch(function () {
        /* file:// 이거나 사생활 보호 모드에서는 등록되지 않습니다 — 화면은 그대로 동작합니다. */
      });

      navigator.serviceWorker.addEventListener('controllerchange', function () {
        /* 첫 설치 때는 이미 새 화면이므로, 이미 앱을 쓰던 중 업데이트됐을 때만 새로고침합니다. */
        if (!hadController) return;
        safeReload();
      });

      document.addEventListener('visibilitychange', function () {
        if (!document.hidden) checkForUpdate(false);
      });
      setInterval(function () { if (!document.hidden) checkForUpdate(false); }, 30 * 60 * 1000);
    });
  }

  function offerUpdate(worker) {
    if (!toast) return;
    toast.innerHTML = '새 버전이 준비되었습니다. <button type="button" id="pwa-reload">새로고침</button>' +
      '<button type="button" class="close" aria-label="닫기">×</button>';
    toast.classList.add('show');
    var rb = document.getElementById('pwa-reload');
    if (rb) rb.addEventListener('click', function () {
      worker.postMessage({ type: 'SKIP_WAITING' });
      setTimeout(function () { location.reload(); }, 300);
    });
    toast.querySelector('.close').addEventListener('click', function () {
      toast.classList.remove('show');
    });
  }
})();
