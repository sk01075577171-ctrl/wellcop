/* ============================================================================
   WELLCOP LAB · bots-voice.js
   - 미니봇 10종: 담당 방·주기·다음 실행·상태 카드, 지시 연결
   - 📢 회의 소집: 12인(대표·인절미 + 봇 10종) 순서 브리핑
   - 음성: Web Speech API ko-KR 입력/출력 (미지원·차단 시 안내 + 텍스트 유지)
   - 지시함: 대기중/전달완료, GitHub Issue 등록, 피클 전달용 복사
   - ⚙️ AI 두뇌: ① 내장 ② Cloudflare Worker ③ Gemini/OpenAI 키(localStorage 전용)
   외부 라이브러리·CDN 없음.
   ========================================================================== */
(function () {
  'use strict';

  var D = window.WELLCOP && window.WELLCOP.data;
  var U = (window.WELLCOP && window.WELLCOP.util);
  if (!D || !U) { console.error('[WELLCOP] data.js / cyworld.js 를 먼저 불러와야 합니다.'); return; }

  var el = U.el, esc = U.esc;
  var store = window.WELLCOP.store;

  var settings = store.get('settings', {
    mode: 'builtin', worker: '', provider: 'gemini', model: '', key: '', repo: 'sk01075577171-ctrl/wellcop'
  });
  if (!settings.mode) settings.mode = 'builtin';

  var speakEnabled = store.get('speakEnabled', true);
  var voice = { rec: null, listening: false, supported: false, note: '' };

  /* ====================================================================== 봇 */
  function nextLabel(bot) {
    var next = U.nextRun(bot.schedule);
    if (!next) return '상시';
    return U.relLabel(next);
  }

  function renderBots() {
    var grid = el('bot-grid');
    if (!grid) return;
    var zones = {};
    D.zones.forEach(function (z) { zones[z.id] = z; });

    grid.innerHTML = D.bots.map(function (b) {
      var z = zones[b.zone] || { name: b.zone, emoji: '•' };
      return '<button class="bot" type="button" data-bot="' + esc(b.id) + '" aria-label="' + esc(b.name) + ' 상태 보기">' +
        '<div class="bot-head"><div class="bot-face' + (b.avatar ? ' has-photo' : '') + '" aria-hidden="true">' +
        (b.avatar ? '<img src="' + esc(b.avatar) + '" alt="" width="30" height="30" loading="lazy" decoding="async" />' : b.emoji) + '</div>' +
        '<div><div class="bot-name">' + esc(b.name) + '</div>' +
        '<div class="bot-zone">' + z.emoji + ' ' + esc(z.name) + '</div></div></div>' +
        '<div class="bot-sched">' + esc(b.schedule.label) + '</div>' +
        '<div class="bot-next">다음 · ' + esc(nextLabel(b)) + '</div>' +
        '<div class="bot-task"><span class="dot2" aria-hidden="true"></span>' + esc(b.task) + '</div>' +
        '</button>';
    }).join('');

    grid.querySelectorAll('[data-bot]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-bot');
        grid.querySelectorAll('.bot').forEach(function (x) { x.classList.toggle('active', x === btn); });
        showBotCard(id);
      });
    });

    /* 봇 상세 패널 (한 번만 삽입) */
    var panel = el('bot-detail');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'bot-detail';
      panel.className = 'card';
      panel.style.marginTop = '12px';
      grid.parentNode.insertBefore(panel, grid.nextSibling);
    }
    panel.classList.add('hidden');
  }

  function showBotCard(id) {
    var b = null;
    D.bots.forEach(function (x) { if (x.id === id) b = x; });
    if (!b) return;
    var zone = null;
    D.zones.forEach(function (z) { if (z.id === b.zone) zone = z; });
    var panel = el('bot-detail');
    if (!panel) return;
    panel.classList.remove('hidden');
    panel.innerHTML =
      '<div class="auto-head" style="margin-bottom:8px"><div class="auto-emoji"' + (b.avatar ? ' style="overflow:hidden;border-radius:50%;border-color:var(--gold-dim)"' : '') + ' aria-hidden="true">' +
      (b.avatar ? '<img src="' + esc(b.avatar) + '" alt="" width="32" height="32" loading="lazy" decoding="async" />' : b.emoji) + '</div>' +
      '<div><div class="auto-name">' + esc(b.name) + ' · ' + esc(b.role) + '</div>' +
      '<div class="auto-sched">' + esc(zone ? zone.emoji + ' ' + zone.name : b.zone) + ' · ' + esc(b.schedule.label) + '</div></div>' +
      '<span class="auto-state ' + esc(b.status) + '" style="margin-left:auto;border:1px solid currentColor;border-radius:999px;padding:2px 8px;font-size:10.5px">' + esc(b.status) + '</span></div>' +
      '<p class="auto-desc" style="margin:0 0 6px">' + esc(b.desc) + '</p>' +
      '<div class="auto-metric">지금 하는 일 · ' + esc(b.task) + ' &nbsp;|&nbsp; 다음 실행 · ' + esc(nextLabel(b)) + '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">' +
      '<button class="btn small primary" type="button" id="bot-tell">💬 이 봇에게 지시</button>' +
      '<button class="btn small ghost" type="button" id="bot-focus">🌐 월드에서 보기</button>' +
      '</div>';

    el('bot-tell').addEventListener('click', function () {
      var input = el('chat-input');
      var target = el('inbox-target');
      if (input) {
        input.value = '[' + b.name + '] ';
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
      if (target) {
        target.value = b.name;
        target.focus();
      }
      var chat = el('assistant');
      if (chat) chat.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    el('bot-focus').addEventListener('click', function () {
      var w = el('world');
      if (w) w.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (window.WELLCOP.world && window.WELLCOP.world.focusZone) {
        window.WELLCOP.world.focusZone(b.zone);
      }
      dispatch('wellcop:focusbot', { bot: b.id });
    });
  }

  /* ====================================================================== 회의 */
  var meeting = { active: false, timer: null, index: 0, withVoice: false, log: [] };

  function meetingSpeakers() {
    var speakers = [
      { name: 'JP', mark: 'JP', line: '오늘 회의는 12월 마무리입니다. 마감 3건과 케어테크 다음 단계만 결정합니다.' },
      { name: '인절미', mark: '😊', line: '대표님, 오늘도 활짝 웃으며 시작할 준비 됐어요! 자동화는 5개 가동, 대기 3건입니다.' }
    ];
    D.bots.forEach(function (b) {
      speakers.push({
        name: b.name, mark: b.emoji,
        line: b.name + ' 보고드립니다. ' + b.desc + ' 현재 ' + b.task + ' 진행 중이고, 다음 실행은 ' + nextLabel(b) + '입니다.'
      });
    });
    return speakers;
  }

  function startMeeting() {
    if (meeting.active) return;
    meeting.active = true;
    meeting.index = 0;
    meeting.withVoice = !!speakEnabled;
    var panel = el('meeting-panel'), log = el('meeting-log');
    if (!panel || !log) return;
    panel.classList.remove('hidden');
    log.innerHTML = '';
    el('meeting-state').textContent = '진행 중';
    dispatch('wellcop:meeting', { active: true });
    meetingTick();
  }

  function meetingTick() {
    if (!meeting.active) return;
    var speakers = meetingSpeakers();
    if (meeting.index >= speakers.length) {
      finishMeeting();
      return;
    }
    var log = el('meeting-log');
    var s = speakers[meeting.index];
    log.querySelectorAll('li.now').forEach(function (li) { li.classList.remove('now'); });
    var li = document.createElement('li');
    li.className = 'now';
    li.innerHTML = '<span class="who2">' + esc(s.mark + ' ' + s.name) + '</span>' + esc(s.line);
    log.appendChild(li);
    log.scrollTop = log.scrollHeight;
    if (meeting.withVoice) speak(s.name + '. ' + s.line);
    meeting.index += 1;
    meeting.timer = setTimeout(meetingTick, meeting.withVoice ? 5200 : 2600);
  }

  function finishMeeting() {
    meeting.active = false;
    if (meeting.timer) { clearTimeout(meeting.timer); meeting.timer = null; }
    var state = el('meeting-state');
    if (state) state.textContent = '종료 · 액션 3건';
    var log = el('meeting-log');
    if (log) {
      var li = document.createElement('li');
      li.className = 'now';
      li.innerHTML = '<span class="who2">📌 액션 아이템</span>' +
        '① 12/07 인증 갱신 결제 ② 파크골프 비교견적 회신 ③ 감리 자재선정 018~020 송부';
      log.appendChild(li);
      log.scrollTop = log.scrollHeight;
    }
    dispatch('wellcop:meeting', { active: false });
  }

  function stopMeeting() {
    if (meeting.timer) { clearTimeout(meeting.timer); meeting.timer = null; }
    meeting.active = false;
    var state = el('meeting-state');
    if (state) state.textContent = '중단됨';
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    dispatch('wellcop:meeting', { active: false });
  }

  function initMeeting() {
    [el('meeting-btn'), el('meeting-btn-top')].forEach(function (b) {
      if (b) b.addEventListener('click', function () {
        startMeeting();
        var panel = el('meeting-panel');
        if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
    var stop = el('meeting-stop');
    if (stop) stop.addEventListener('click', stopMeeting);
    var sp = el('meeting-speak');
    if (sp) sp.addEventListener('click', function () {
      meeting.withVoice = !meeting.withVoice;
      sp.setAttribute('aria-pressed', String(meeting.withVoice));
      sp.textContent = meeting.withVoice ? '🔊 소리 켜짐' : '🔇 소리 꺼짐';
    });
    if (sp) sp.textContent = speakEnabled ? '🔊 소리 켜짐' : '🔇 소리 꺼짐';
  }

  function dispatch(name, detail) {
    try { window.dispatchEvent(new CustomEvent(name, { detail: detail })); } catch (e) {}
  }

  /* ====================================================================== 음성 */
  function speak(text) {
    if (!speakEnabled || !window.speechSynthesis) return;
    try {
      var clean = String(text).replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();
      if (!clean) return;
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(clean.slice(0, 220));
      u.lang = 'ko-KR';
      u.rate = 1.02;
      u.pitch = 1.0;
      var voices = window.speechSynthesis.getVoices() || [];
      for (var i = 0; i < voices.length; i++) {
        if (/ko(-|_)KR/i.test(voices[i].lang)) { u.voice = voices[i]; break; }
      }
      window.speechSynthesis.speak(u);
    } catch (e) { /* 음성 실패는 조용히 무시 — 텍스트는 유지 */ }
  }

  function initRecognition() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    var btn = el('mic-btn');
    var note = el('voice-note');
    if (!SR) {
      voice.supported = false;
      if (note) note.textContent = '이 브라우저는 음성 인식을 지원하지 않습니다. Chrome·Edge·Safari에서 사용하거나 아래에 글로 남겨 주세요.';
      if (btn) { btn.disabled = true; btn.title = '음성 인식 미지원'; }
      return;
    }
    voice.supported = true;
    var rec = new SR();
    rec.lang = 'ko-KR';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.continuous = false;
    voice.rec = rec;

    rec.onresult = function (e) {
      var text = e.results && e.results[0] && e.results[0][0] ? e.results[0][0].transcript : '';
      var input = el('chat-input');
      if (input && text) {
        input.value = text;
        sendChat(text);
      }
    };
    rec.onerror = function (e) {
      setListening(false);
      var note = el('voice-note');
      if (!note) return;
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        note.textContent = '마이크 권한이 차단되었습니다. 주소창 옆 자물쇠에서 마이크를 허용하거나, 아래에 글로 남겨 주세요.';
      } else if (e.error === 'no-speech') {
        note.textContent = '소리가 들리지 않았습니다. 다시 눌러 말씀해 주세요. (텍스트 입력은 그대로 됩니다)';
      } else {
        note.textContent = '음성 인식이 잠시 멈췄습니다(' + e.error + '). 글로 남기셔도 똑같이 처리됩니다.';
      }
    };
    rec.onend = function () { setListening(false); };

    if (btn) btn.addEventListener('click', function () {
      if (voice.listening) { try { rec.stop(); } catch (e) {} setListening(false); return; }
      try {
        rec.start();
        setListening(true);
        if (note) note.textContent = '듣고 있습니다… 말씀을 마치면 자동으로 전송됩니다.';
      } catch (e) {
        setListening(false);
        if (note) note.textContent = '마이크를 열 수 없습니다. 잠시 뒤 다시 시도해 주세요.';
      }
    });
  }

  function setListening(on) {
    voice.listening = on;
    var btn = el('mic-btn');
    if (btn) {
      btn.setAttribute('aria-pressed', String(on));
      btn.textContent = on ? '⏺' : '🎙️';
    }
  }

  function initSpeakToggle() {
    var btn = el('speak-toggle');
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(!!speakEnabled));
    btn.addEventListener('click', function () {
      speakEnabled = !speakEnabled;
      store.set('speakEnabled', speakEnabled);
      btn.setAttribute('aria-pressed', String(speakEnabled));
      btn.textContent = speakEnabled ? '🔊' : '🔇';
      var sp = el('meeting-speak');
      if (sp) sp.textContent = speakEnabled ? '🔊 소리 켜짐' : '🔇 소리 꺼짐';
      if (!speakEnabled && window.speechSynthesis) window.speechSynthesis.cancel();
    });
  }

  /* ====================================================================== 대화 */
  function appendMsg(kind, text, speaker) {
    var log = el('chat-log');
    if (!log) return;
    var div = document.createElement('div');
    div.className = 'msg ' + kind;
    if (speaker === undefined && kind === 'bot') {
      /* 화자 접두어 [이름] 이 있으면 라벨로 분리 */
      var m = /^\[([^\]]+)\]\s*/.exec(text);
      if (m) { speaker = m[1]; text = text.slice(m[0].length); }
      if (!speaker) speaker = '인절미';
    }
    var face = (kind === 'bot' && speaker && speaker.indexOf('인절미') >= 0)
      ? '<img class="speaker-face" src="./assets/secretary-avatar.png" alt="" width="17" height="17" loading="lazy" decoding="async" />'
      : '';
    div.innerHTML = (speaker ? '<span class="speaker">' + face + esc(speaker) + '</span>' : '') + esc(text);
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
  }

  function statusOverview() {
    var c = window.WELLCOP.render ? window.WELLCOP.render.counts() : { 진행중: 0, 대기: 0, 예정: 0, 완료: 0, total: 0 };
    return '진행 ' + c['진행중'] + ' · 대기 ' + c['대기'] + ' · 예정 ' + c['예정'] + ' · 완료 ' + c['완료'] + ' (전체 ' + c.total + '건)';
  }

  function todayItems() {
    var now = new Date();
    var dow = (now.getDay() + 6) % 7;
    return D.week.items.filter(function (x) { return x.dow === dow; })
      .sort(function (a, b) { return a.time.localeCompare(b.time); });
  }

  function soonDeadlines(n) {
    return D.week.deadlines.map(function (x) {
      return { x: x, d: U.dday(x.date) };
    }).filter(function (o) { return o.d >= 0; }).sort(function (a, b) { return a.d - b.d; }).slice(0, n || 3);
  }

  function builtinAnswer(q) {
    var t = String(q).toLowerCase();
    var lines = [];

    function has() {
      for (var i = 0; i < arguments.length; i++) if (t.indexOf(arguments[i]) !== -1) return true;
      return false;
    }

    if (has('안녕', '반가', '누구', '소개')) {
      return '[인절미]\n안녕하세요, 대표님! 😊 저는 대표님의 업무를 한 화면에서 챙기는 비서 인절미입니다. 현장·입찰·케어테크·자동화 현황을 보고, 오늘 할 일과 마감을 정리해 드립니다.\n[액션 아이템]\n아래 빠른 질문에서 "오늘 뭐부터 해야 해?"를 눌러 보세요.';
    }

    if (has('오늘', '지금', '뭐부터', '우선')) {
      var items = todayItems();
      lines.push('[인절미]\n오늘 일정은 ' + items.length + '건입니다.');
      items.slice(0, 4).forEach(function (it) { lines.push('· ' + it.time + ' ' + it.title); });
      var nexts = D.projects.filter(function (p) { return p.status === '진행중'; })
        .sort(function (a, b) { return b.progress - a.progress; }).slice(0, 3);
      lines.push('[인절미]\n지금 손대기 좋은 것은 이 셋입니다.');
      nexts.forEach(function (p) { lines.push('· ' + p.title + ' → ' + p.next); });
      lines.push('[액션 아이템]\n먼저 ' + (nexts[0] ? nexts[0].next : '가장 급한 마감 확인') + ' — 끝나면 알려 주세요. 지시함에 기록해 둘게요.');
      return lines.join('\n');
    }

    if (has('마감', '이번 주', '주간', '일정')) {
      var ds = soonDeadlines(4);
      lines.push('[인절미]\n이번 주 마감은 ' + ds.length + '건입니다.');
      ds.forEach(function (o) {
        lines.push('· ' + (o.d === 0 ? 'D-DAY' : 'D-' + o.d) + ' ' + o.x.title + ' (' + o.x.date.slice(5).replace('-', '/') + ')');
      });
      lines.push('[액션 아이템]\n가장 가까운 ' + (ds[0] ? ds[0].x.title : '마감') + '부터 처리하고, 나머지는 캘린더에 알림을 걸어 둘게요.');
      return lines.join('\n');
    }

    if (has('입찰', '투찰', '공고', '나라장터', '위원회')) {
      var bp = D.projects.filter(function (p) { return p.cat === 'bid'; });
      lines.push('[입찰·공고봇]\n입찰·공공 관련 ' + bp.length + '건을 추적 중입니다.');
      bp.forEach(function (p) { lines.push('· ' + p.title + ' — ' + p.status + (p.due && p.due !== '상시' ? ' (' + p.due + ')' : '')); });
      lines.push('[액션 아이템]\n12/07 인증 갱신 결제와 12/15 발표 확인을 캘린더에 고정해 두겠습니다.');
      return lines.join('\n');
    }

    if (has('현장', 'cctv', '감리', '정수장', '해지', '견적')) {
      var fp = D.projects.filter(function (p) { return p.cat === 'field' && p.status !== '완료'; });
      lines.push('[현장·캘린더봇]\n현장 진행 ' + fp.length + '건입니다.');
      fp.forEach(function (p) { lines.push('· ' + p.title + ' · ' + p.progress + '% · 다음: ' + p.next); });
      lines.push('[액션 아이템]\n감리 자재선정승인 018~020 송부와 파크골프 비교견적 회신이 이번 주 핵심입니다.');
      return lines.join('\n');
    }

    if (has('케어', 'gps', '치매', 'buttoncare', '고독사', '로딕스', '창업', '동명대')) {
      var cp = D.projects.filter(function (p) { return p.cat === 'care'; });
      lines.push('[케어테크R&D봇]\n케어테크·창업 트랙 ' + cp.length + '건입니다.');
      cp.forEach(function (p) { lines.push('· ' + p.title + ' — ' + p.status + ' · 다음: ' + p.next); });
      lines.push('[액션 아이템]\nButtonCare는 KC 인증 가능 공급사 3곳 확인이 다음 단계입니다. 리스트업 시작할까요?');
      return lines.join('\n');
    }

    if (has('자동화', '봇', '루틴', '스케줄')) {
      lines.push('[인절미]\n자동화 파이프라인 ' + D.automations.length + '개 중 ' +
        D.automations.filter(function (a) { return a.status === '가동'; }).length + '개가 가동 중입니다.');
      D.automations.forEach(function (a) {
        lines.push('· ' + a.emoji + ' ' + a.name + ' — ' + a.schedule.label + ' · ' + a.status);
      });
      lines.push('[액션 아이템]\n보안·인증 점검은 "점검" 상태입니다. 인증서 갱신(12/07)을 먼저 끝내면 가동으로 바꿀 수 있습니다.');
      return lines.join('\n');
    }

    if (has('sns', '인스타', '페이스북', '릴스', '콘텐츠', '팔로워')) {
      var sp = D.projects.filter(function (p) { return p.cat === 'ai'; });
      lines.push('[트렌드SNS봇]\nSNS 루틴은 매일 20:15 준비, 20:30 게시입니다. 현재 팔로워 ' +
        U.won(D.profile.followers.now) + '명 / 목표 ' + U.won(D.profile.followers.goal) + '명.');
      sp.forEach(function (p) { lines.push('· ' + p.title + ' — ' + p.progress + '%'); });
      lines.push('[액션 아이템]\n이번 주는 저장률이 높았던 주제 3개(겨울 루틴·연말 정리·주말 골프)로 실험해 보겠습니다.');
      return lines.join('\n');
    }

    if (has('요약', '전체', '상태', '현황', '정리')) {
      lines.push('[인절미]\n전체 현황입니다. ' + statusOverview());
      lines.push('[자동화]\n' + D.automations.filter(function (a) { return a.status === '가동'; }).length + '개 가동 · ' +
        D.automations.filter(function (a) { return a.status !== '가동'; }).length + '개 점검/대기');
      var ds = soonDeadlines(2);
      if (ds.length) lines.push('[마감]\n' + ds.map(function (o) { return (o.d === 0 ? 'D-DAY ' : 'D-' + o.d + ' ') + o.x.title; }).join(' / '));
      lines.push('[액션 아이템]\n오늘은 마감이 가까운 것부터, 내일은 케어테크 정리 — 이 순서를 추천합니다.');
      return lines.join('\n');
    }

    /* 기본 */
    lines.push('[인절미]\n"' + String(q).slice(0, 40) + '" — 대시보드 기준으로 답해 드릴게요.');
    lines.push(statusOverview());
    lines.push('[도움말]\n오늘 일정 · 이번 주 마감 · 입찰 · 현장 · 케어테크 · 자동화 · SNS 중 하나를 말씀하시면 더 자세히 정리합니다.');
    return lines.join('\n');
  }

  /* ---------------------------------------------------------------- 외부 두뇌 */
  function systemPrompt() {
    var zones = D.zones.map(function (z) { return z.name; }).join(', ');
    var bots = D.bots.map(function (b) { return b.name + '(' + b.schedule.label + ')'; }).join(', ');
    return [
      '너는 (주)웰캅 박재필 대표의 개인 AI 비서 "인절미"다.',
      '지금은 WELLCOP LAB 개인 현황판 안에서 대화하고 있다.',
      '방 9개: ' + zones + '.',
      '봇 10종: ' + bots + '.',
      '현황 요약: ' + statusOverview() + '.',
      '보안 규칙(절대): 전화번호·주소·계좌·이메일·계정 ID·비밀번호·직원 실명·고객사 실명을 말하지 않는다. 고객사는 "비공개 고객사 A" 처럼, 사람은 역할+이니셜로만 부른다.',
      '답변 형식: 각 단락을 [인절미] [트렌드SNS봇] [액션 아이템] 같은 화자 접두어로 시작한다. 3~6줄로 짧게, 실행 가능한 다음 행동을 마지막에 [액션 아이템]으로 준다.',
      '실제 발송·결제·전화는 하지 않는다. 필요하면 "인절미 앱에서 확인 후 진행"이라고 말한다.'
    ].join('\n');
  }

  function fetchWithTimeout(url, options, ms) {
    return new Promise(function (resolve, reject) {
      var ctrl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () {
        if (ctrl) ctrl.abort();
        reject(new Error('timeout'));
      }, ms || 18000);
      var opt = Object.assign({}, options || {});
      if (ctrl) opt.signal = ctrl.signal;
      fetch(url, opt).then(function (r) {
        clearTimeout(timer);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).then(resolve).catch(function (e) { clearTimeout(timer); reject(e); });
    });
  }

  function askCloud(messages) {
    if (settings.mode === 'worker') {
      if (!settings.worker) return Promise.reject(new Error('Worker URL이 없습니다'));
      return fetchWithTimeout(settings.worker, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: messages })
      }).then(function (j) {
        return j.reply || j.text || (j.choices && j.choices[0] && j.choices[0].message.content) || '';
      });
    }
    if (settings.mode === 'key') {
      if (!settings.key) return Promise.reject(new Error('API 키가 없습니다'));
      if (settings.provider === 'openai') {
        var model = settings.model || 'gpt-4o-mini';
        return fetchWithTimeout('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + settings.key },
          body: JSON.stringify({ model: model, messages: messages, temperature: 0.4, max_tokens: 600 })
        }).then(function (j) { return j.choices && j.choices[0] && j.choices[0].message.content; });
      }
      var gm = settings.model || 'gemini-2.0-flash';
      var body = {
        systemInstruction: { parts: [{ text: messages[0].content }] },
        contents: messages.slice(1).map(function (m) {
          return { role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] };
        }),
        generationConfig: { temperature: 0.4, maxOutputTokens: 700 }
      };
      return fetchWithTimeout('https://generativelanguage.googleapis.com/v1beta/models/' +
        encodeURIComponent(gm) + ':generateContent?key=' + encodeURIComponent(settings.key), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      }).then(function (j) {
        var c = j.candidates && j.candidates[0];
        return c && c.content && c.content.parts ? c.content.parts.map(function (p) { return p.text || ''; }).join('') : '';
      });
    }
    return Promise.reject(new Error('builtin'));
  }

  function brainLabel() {
    if (settings.mode === 'worker') return '두뇌 · Worker';
    if (settings.mode === 'key') return '두뇌 · ' + (settings.provider === 'openai' ? 'OpenAI' : 'Gemini');
    return '두뇌 · 기본 내장';
  }

  function updateBrainChip() {
    var chip = el('brain-chip');
    if (chip) chip.textContent = brainLabel();
    var note = el('chat-brain-note');
    if (note) note.textContent = settings.mode === 'builtin'
      ? '대시보드 데이터로 답합니다'
      : (settings.mode === 'worker' ? 'Worker 프록시로 답합니다' : '개인 키로 답합니다');
  }

  function sendChat(text) {
    var msg = String(text || '').trim();
    if (!msg) return;
    appendMsg('me', msg);
    var input = el('chat-input');
    if (input) input.value = '';

    if (settings.mode === 'builtin') {
      var answer = builtinAnswer(msg);
      appendMsg('bot', answer, '');
      speak(answer.split('\n')[0]);
      return;
    }

    appendMsg('sys', '생각 중…');
    var log = el('chat-log');
    var pending = log ? log.lastElementChild : null;
    var history = [
      { role: 'system', content: systemPrompt() },
      { role: 'user', content: msg }
    ];
    askCloud(history).then(function (reply) {
      if (pending && pending.parentNode) pending.parentNode.removeChild(pending);
      if (!reply) throw new Error('빈 응답');
      appendMsg('bot', reply, '');
      speak(reply.split('\n')[0]);
    }).catch(function (err) {
      if (pending && pending.parentNode) pending.parentNode.removeChild(pending);
      appendMsg('sys', '⚠️ ' + (err && err.message ? err.message : '연결 실패') + ' — 기본 두뇌로 답합니다.');
      var fallback = builtinAnswer(msg);
      appendMsg('bot', fallback, '');
    });
  }

  function initChat() {
    var form = el('chat-form');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      sendChat(el('chat-input').value);
    });

    var quick = el('quick-prompts');
    if (quick) {
      quick.innerHTML = D.prompts.map(function (p) {
        return '<button type="button">' + esc(p) + '</button>';
      }).join('');
      quick.querySelectorAll('button').forEach(function (b) {
        b.addEventListener('click', function () { sendChat(b.textContent); });
      });
    }

    appendMsg('bot', '[인절미]\n안녕하세요, 대표님! 😊 오늘도 기분 좋게 시작해요. ' + statusOverview() + ' 상태입니다.\n[액션 아이템]\n"오늘 뭐부터 해야 해?"라고 물으시면 바로 순서를 잡아 드릴게요.', '');

    var note = el('voice-note');
    if (note && !voice.supported) {
      note.textContent = '이 브라우저는 음성 인식을 지원하지 않습니다. 아래에 글로 남겨 주세요.';
    }
  }

  /* ====================================================================== 지시함 */
  function inboxItems() { return store.get('inbox', []); }

  function renderInbox() {
    var list = el('inbox-list');
    var cnt = el('inbox-count');
    if (!list) return;
    var items = inboxItems();
    if (cnt) cnt.textContent = '(' + items.filter(function (x) { return x.state === '대기중'; }).length + ' 대기)';
    if (!items.length) {
      list.innerHTML = '<li class="section-desc" style="font-size:11px;padding:6px 2px">아직 지시가 없습니다. 아래에 한 줄 남겨 보세요.</li>';
      return;
    }
    list.innerHTML = items.slice(0, 12).map(function (it, i) {
      return '<li class="inbox-item"><header><span>' + esc(it.target) + ' · ' + esc(it.date) + '</span>' +
        '<span class="st ' + esc(it.state) + '">' + esc(it.state) + '</span></header>' +
        '<div>' + esc(it.text) + '</div>' +
        '<div class="actions">' +
        '<button class="btn small" type="button" data-inbox-done="' + i + '">' + (it.state === '대기중' ? '전달완료' : '대기로') + '</button>' +
        '<button class="btn small ghost" type="button" data-inbox-issue="' + i + '">GitHub Issue</button>' +
        '<button class="btn small ghost" type="button" data-inbox-copy="' + i + '">피클 전달용 복사</button>' +
        '</div></li>';
    }).join('');

    list.querySelectorAll('[data-inbox-done]').forEach(function (b) {
      b.addEventListener('click', function () {
        var items2 = inboxItems();
        var i = Number(b.getAttribute('data-inbox-done'));
        if (!items2[i]) return;
        items2[i].state = items2[i].state === '대기중' ? '전달완료' : '대기중';
        store.set('inbox', items2);
        renderInbox();
      });
    });
    list.querySelectorAll('[data-inbox-issue]').forEach(function (b) {
      b.addEventListener('click', function () {
        var it = inboxItems()[Number(b.getAttribute('data-inbox-issue'))];
        if (!it) return;
        if (!settings.repo || settings.repo.indexOf('/') === -1) {
          alert('⚙️ AI 두뇌 설정에서 GitHub 저장소(owner/repo)를 먼저 지정해 주세요.');
          openSettings();
          return;
        }
        var title = '[WELLCOP LAB] ' + it.target + ' · ' + it.text.slice(0, 40);
        var body = '## 지시\n' + it.text + '\n\n- 담당: ' + it.target + '\n- 기록: ' + it.date +
          '\n- 출처: WELLCOP LAB 개인 현황판\n';
        var url = 'https://github.com/' + settings.repo + '/issues/new?title=' +
          encodeURIComponent(title) + '&body=' + encodeURIComponent(body) + '&labels=wellcop';
        window.open(url, '_blank', 'noopener');
      });
    });
    list.querySelectorAll('[data-inbox-copy]').forEach(function (b) {
      b.addEventListener('click', function () {
        var it = inboxItems()[Number(b.getAttribute('data-inbox-copy'))];
        if (!it) return;
        var text = '[WELLCOP LAB 지시] 담당 ' + it.target + ' · ' + it.date + '\n' + it.text;
        copyText(text, b);
      });
    });
  }

  function copyText(text, btn) {
    function done() {
      if (!btn) return;
      var old = btn.textContent;
      btn.textContent = '복사됨 ✓';
      setTimeout(function () { btn.textContent = old; }, 1600);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text, done); });
    } else fallbackCopy(text, done);
  }

  function fallbackCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { alert('복사에 실패했습니다. 내용을 직접 선택해 주세요.'); }
    document.body.removeChild(ta);
  }

  function initInbox() {
    var target = el('inbox-target');
    if (target) {
      target.innerHTML = '<option value="인절미">인절미</option>' +
        D.bots.map(function (b) { return '<option value="' + esc(b.name) + '">' + esc(b.name) + '</option>'; }).join('');
    }
    var form = el('inbox-form');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = el('inbox-input');
      var text = (input.value || '').trim();
      if (!text) { input.focus(); return; }
      var items = inboxItems();
      var d = new Date();
      items.unshift({
        target: target ? target.value : '인절미',
        text: text.slice(0, 120),
        state: '대기중',
        date: U.fmtDate(d) + ' ' + U.pad(d.getHours()) + ':' + U.pad(d.getMinutes())
      });
      store.set('inbox', items.slice(0, 40));
      input.value = '';
      renderInbox();
    });
    renderInbox();
  }

  /* ====================================================================== 설정 */
  function openSettings() {
    var modal = el('settings-modal');
    if (!modal) return;
    var radios = modal.querySelectorAll('input[name=brain]');
    radios.forEach(function (r) { r.checked = r.value === settings.mode; });
    el('worker-url').value = settings.worker || '';
    el('key-provider').value = settings.provider || 'gemini';
    el('key-model').value = settings.model || '';
    el('key-value').value = settings.key || '';
    el('gh-repo').value = settings.repo || '';
    syncMode();
    modal.classList.add('show');
  }

  function syncMode() {
    var mode = settings.mode;
    if (el('f-worker')) el('f-worker').classList.toggle('hidden', mode !== 'worker');
    if (el('f-key')) el('f-key').classList.toggle('hidden', mode !== 'key');
    if (el('f-model')) el('f-model').classList.toggle('hidden', mode !== 'key');
    if (el('f-keyvalue')) el('f-keyvalue').classList.toggle('hidden', mode !== 'key');
  }

  function initSettings() {
    var modal = el('settings-modal');
    var btn = el('settings-btn');
    if (btn) btn.addEventListener('click', openSettings);
    if (!modal) return;
    modal.querySelectorAll('input[name=brain]').forEach(function (r) {
      r.addEventListener('change', function () {
        if (r.checked) { settings.mode = r.value; syncMode(); }
      });
    });
    var closeOnBg = function (e) {
      if (e.target === modal) modal.classList.remove('show');
    };
    modal.addEventListener('click', closeOnBg);
    var save = el('settings-save');
    if (save) save.addEventListener('click', function () {
      settings.worker = (el('worker-url').value || '').trim();
      settings.provider = el('key-provider').value;
      settings.model = (el('key-model').value || '').trim();
      settings.key = (el('key-value').value || '').trim();
      settings.repo = (el('gh-repo').value || '').trim().replace(/^https?:\/\/github\.com\//, '').replace(/\/$/, '');
      store.set('settings', settings);
      updateBrainChip();
      modal.classList.remove('show');
    });
    var clear = el('settings-clear');
    if (clear) clear.addEventListener('click', function () {
      if (!confirm('이 브라우저에 저장한 AI 키·Worker URL·저장소 설정을 지웁니다. 계속할까요?')) return;
      settings = { mode: 'builtin', worker: '', provider: 'gemini', model: '', key: '', repo: 'sk01075577171-ctrl/wellcop' };
      store.set('settings', settings);
      updateBrainChip();
      modal.classList.remove('show');
    });
  }

  /* ====================================================================== init */
  function init() {
    renderBots();
    initMeeting();
    initSpeakToggle();
    initRecognition();
    initChat();
    initInbox();
    initSettings();
    updateBrainChip();

    /* 다음 실행 라벨 주기 갱신 */
    setInterval(function () {
      document.querySelectorAll('[data-bot]').forEach(function (btn) {
        var id = btn.getAttribute('data-bot');
        var b = null;
        D.bots.forEach(function (x) { if (x.id === id) b = x; });
        if (!b) return;
        var nextEl = btn.querySelector('.bot-next');
        if (nextEl) nextEl.textContent = '다음 · ' + nextLabel(b);
      });
    }, 60000);

    window.WELLCOP.bots = {
      list: D.bots, nextLabel: nextLabel,
      startMeeting: startMeeting, stopMeeting: stopMeeting,
      speaking: function () { return meeting.active; },
      speak: speak
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
