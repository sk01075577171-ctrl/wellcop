/* ============================================================================
   WELLCOP LAB · book-prompts.js  (v2.3.1)
   📚 책 한 권 그림 노트 AI 명령어 4개 (독서·과제용)
   - 유튜브 쇼츠 「요즘 AI · AI These Days」 고정 댓글(@AINOW인공지능실험실)에서
     옮긴 독서용 프롬프트 4개를 대시보드에서 바로 복사해 쓰게 한다.
   - 원문은 토씨 하나 바꾸지 않고 그대로 둔다(textContent 로만 그립니다).
   - 개인정보·연락처·계좌·사업자번호·견적 금액은 넣지 않는다.
   ========================================================================== */
(function () {
  'use strict';

  /* ---------------------------------------------------------------- 원문 (그대로) */
  var DOC = [
    '독서용 명령어 4개.',
    '답은 한국어로, 책에 실제로 있는 내용만 씁니다.',
    '원문 인용은 책에 적힌 문장 그대로 옮기고 몇 장인지 밝힙니다.',
    '',
    '/visualnote — 맨 위에 책 제목 + 한 문장 요약. 칸 6개: 그림 기호 1개 · 12자 안팎 제목 · 한 줄 설명 · 근거 원문 인용(장 번호).',
    '',
    '/mentalmodels — 핵심 아이디어 5~7개(이름 · 한 줄 설명 · 근거 인용) + 연결 6~10개 「A → B : 왜 이어지는지」.',
    '',
    '/chaptermap — 장마다 장 번호 · 원래 장 제목 · 한국어 제목 · 한 줄 요약 · 앞 장과 이어지는 고리. 마지막에 전체 흐름 3단계.',
    '',
    '/themes — 테마 4~6개(이름 · 한 줄 설명 · 나오는 장 · 근거 인용) + 이 테마들이 함께 말하는 더 깊은 뜻 한 줄.'
  ].join('\n');

  var SOURCE = {
    url: 'https://youtube.com/shorts/Y3yGF1xhYTg',
    label: '원본 쇼츠 · 요즘 AI (AI These Days)'
  };

  var USAGE = '책 파일(PDF·텍스트)을 ChatGPT나 Claude에 올리고, 아래 문서를 먼저 붙여 넣은 뒤 ' +
    '/visualnote, /mentalmodels, /chaptermap, /themes 중 명령어 하나만 치면 됩니다.';

  var CHECK = '출처 검증 · 『손자병법』 테스트 기준 인용 22/22 원문 그대로 · 장 번호 21/21 · 장 제목 13/13';

  /* 명령어 4개 — line 은 원문 그대로, tip 은 이 화면에서 덧붙인 쓰임 안내 */
  var CMDS = [
    {
      key: '/visualnote',
      name: '그림 노트',
      emoji: '🖼️',
      line: '/visualnote — 맨 위에 책 제목 + 한 문장 요약. 칸 6개: 그림 기호 1개 · 12자 안팎 제목 · 한 줄 설명 · 근거 원문 인용(장 번호).',
      tip: '책 한 권을 6칸 그림 노트 한 장으로 바꿉니다. 발표 자료·과제·독서 카드에 그대로 붙입니다.'
    },
    {
      key: '/mentalmodels',
      name: '멘탈 모델',
      emoji: '🧩',
      line: '/mentalmodels — 핵심 아이디어 5~7개(이름 · 한 줄 설명 · 근거 인용) + 연결 6~10개 「A → B : 왜 이어지는지」.',
      tip: '핵심 개념이 서로 어떻게 이어지는지까지 뽑습니다. 시험·면접 답변 정리에 좋습니다.'
    },
    {
      key: '/chaptermap',
      name: '장 지도',
      emoji: '🗺️',
      line: '/chaptermap — 장마다 장 번호 · 원래 장 제목 · 한국어 제목 · 한 줄 요약 · 앞 장과 이어지는 고리. 마지막에 전체 흐름 3단계.',
      tip: '장별 지도로 책의 뼈대를 잡습니다. 두꺼운 책을 빠르게 훑을 때 씁니다.'
    },
    {
      key: '/themes',
      name: '주제',
      emoji: '💡',
      line: '/themes — 테마 4~6개(이름 · 한 줄 설명 · 나오는 장 · 근거 인용) + 이 테마들이 함께 말하는 더 깊은 뜻 한 줄.',
      tip: '책을 관통하는 큰 주제를 뽑습니다. 서평·에세이·강의 도입에 씁니다.'
    }
  ];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function mount() {
    var host = document.getElementById('book-prompts');
    if (!host || host.getAttribute('data-ready') === '1') return;

    host.innerHTML =
      '<section class="bp-card" aria-labelledby="bp-title">' +
        '<div class="bp-head">' +
          '<div class="bp-head-main">' +
            '<h3 class="bp-title" id="bp-title"><span aria-hidden="true">📚</span> 책 한 권 그림 노트 AI 명령어 4개' +
              '<small>독서·과제용</small></h3>' +
            '<p class="bp-usage">' + esc(USAGE) + '</p>' +
          '</div>' +
          '<div class="bp-head-acts">' +
            '<button class="btn small primary bp-copy-all" type="button">📋 전체 명령어 문서 복사</button>' +
            '<a class="btn small ghost" href="' + esc(SOURCE.url) + '" target="_blank" rel="noopener noreferrer">▶ 원본 쇼츠 ↗</a>' +
          '</div>' +
        '</div>' +

        '<div class="bp-chips" role="group" aria-label="명령어 4개 — 눌러서 설명 보기">' +
          CMDS.map(function (c, i) {
            return '<button class="bp-chip" type="button" data-cmd="' + esc(c.key) + '" aria-pressed="false"' +
              ' aria-controls="bp-detail">' +
              '<span class="bp-chip-no" aria-hidden="true">' + (i + 1) + '</span>' +
              '<span class="bp-chip-key">' + esc(c.key) + '</span>' +
              '<span class="bp-chip-name">' + esc(c.emoji + ' ' + c.name) + '</span>' +
            '</button>';
          }).join('') +
        '</div>' +

        '<div class="bp-detail hidden" id="bp-detail" role="region" aria-live="polite"></div>' +

        '<div class="bp-doc-wrap">' +
          '<div class="bp-doc-head">' +
            '<span class="bp-doc-label">전체 명령어 문서</span>' +
            '<span class="bp-doc-hint">그대로 붙여 넣기</span>' +
          '</div>' +
          '<pre class="bp-doc" id="bp-doc" tabindex="0" aria-label="전체 명령어 문서 원문"></pre>' +
        '</div>' +

        '<div class="bp-fallback hidden" id="bp-fallback">' +
          '<p class="bp-fb-msg">자동 복사가 막혀 있습니다. 아래 상자를 눌러 전체 선택한 뒤 복사해 주세요.</p>' +
          '<textarea class="bp-fb-area" id="bp-fb-area" readonly rows="4" aria-label="복사할 텍스트"></textarea>' +
          '<button class="btn small ghost" type="button" id="bp-fb-close">닫기</button>' +
        '</div>' +

        '<div class="bp-foot">' +
          '<span class="bp-check">' + esc(CHECK) + '</span>' +
          '<a class="bp-src" href="' + esc(SOURCE.url) + '" target="_blank" rel="noopener noreferrer">' + esc(SOURCE.label) + ' ↗</a>' +
          '<span class="bp-status" id="bp-status" role="status" aria-live="polite"></span>' +
        '</div>' +
      '</section>';

    host.setAttribute('data-ready', '1');

    /* 원문은 textContent 로만 넣어 토씨 하나 바뀌지 않게 합니다. */
    var doc = document.getElementById('bp-doc');
    if (doc) doc.textContent = DOC;

    var statusEl = document.getElementById('bp-status');
    var statusTimer = null;
    function say(msg) {
      if (!statusEl) return;
      statusEl.textContent = msg;
      clearTimeout(statusTimer);
      statusTimer = setTimeout(function () { statusEl.textContent = ''; }, 2600);
    }

    var fallback = document.getElementById('bp-fallback');
    var fbArea = document.getElementById('bp-fb-area');
    function openFallback(text) {
      if (!fallback || !fbArea) return;
      fbArea.value = text;
      fallback.classList.remove('hidden');
      try {
        fbArea.focus();
        fbArea.select();
        fbArea.setSelectionRange(0, text.length);
      } catch (e) { /* 선택이 막히면 직접 눌러 선택 */ }
      say('자동 복사가 막혀 아래 상자에 담았습니다');
    }
    var fbClose = document.getElementById('bp-fb-close');
    if (fbClose) fbClose.addEventListener('click', function () {
      fallback.classList.add('hidden');
      if (fbArea) fbArea.value = '';
    });

    function legacyCopy(text) {
      var ok = false;
      var ta = document.createElement('textarea');
      try {
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '0';
        ta.style.left = '-9999px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, text.length);
        ok = document.execCommand && document.execCommand('copy');
      } catch (e) { ok = false; }
      if (ta.parentNode) ta.parentNode.removeChild(ta);
      return !!ok;
    }

    function copy(text, okMsg) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          say(okMsg);
        }).catch(function () {
          if (legacyCopy(text)) say(okMsg);
          else openFallback(text);
        });
      } else if (legacyCopy(text)) {
        say(okMsg);
      } else {
        openFallback(text);
      }
    }

    var copyAll = host.querySelector('.bp-copy-all');
    if (copyAll) copyAll.addEventListener('click', function () {
      copy(DOC, '전체 명령어 문서를 복사했습니다 ✓');
    });

    /* ---------------------------------------------------- 명령어 칩 → 설명 + 복사 */
    var detail = document.getElementById('bp-detail');
    var chips = Array.prototype.slice.call(host.querySelectorAll('.bp-chip'));
    var openKey = null;

    function closeDetail() {
      openKey = null;
      if (detail) {
        detail.classList.add('hidden');
        detail.innerHTML = '';
      }
      chips.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    }

    function openDetail(key) {
      var c = null;
      for (var i = 0; i < CMDS.length; i++) if (CMDS[i].key === key) c = CMDS[i];
      if (!c || !detail) return;
      openKey = key;
      chips.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-cmd') === key ? 'true' : 'false');
      });
      detail.innerHTML =
        '<div class="bp-d-head">' +
          '<code class="bp-d-key">' + esc(c.key) + '</code>' +
          '<b class="bp-d-name">' + esc(c.emoji + ' ' + c.name) + '</b>' +
          '<button class="bp-d-close" type="button" aria-label="설명 닫기">✕</button>' +
        '</div>' +
        '<p class="bp-d-line">' + esc(c.line) + '</p>' +
        '<p class="bp-d-tip"><span>쓰임</span> ' + esc(c.tip) + '</p>' +
        '<div class="bp-d-acts">' +
          '<button class="btn small primary" type="button" data-copy="cmd">📋 ' + esc(c.key) + ' 복사</button>' +
          '<button class="btn small ghost" type="button" data-copy="line">설명까지 복사</button>' +
        '</div>';
      detail.classList.remove('hidden');

      var closeBtn = detail.querySelector('.bp-d-close');
      if (closeBtn) closeBtn.addEventListener('click', closeDetail);
      detail.querySelectorAll('[data-copy]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (btn.getAttribute('data-copy') === 'cmd') copy(c.key, c.key + ' 를 복사했습니다 ✓');
          else copy(c.line, c.key + ' 설명까지 복사했습니다 ✓');
        });
      });
    }

    chips.forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-cmd');
        if (openKey === key) closeDetail();
        else openDetail(key);
      });
    });

    /* 첫 명령어는 접어 둔 채로, 화면에는 4개 칩과 원문 문서가 먼저 보입니다. */
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
