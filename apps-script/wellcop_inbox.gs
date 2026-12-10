/* ============================================================================
   WELLCOP LAB · 지시함 ↔ Google Sheets (WELLCOP_봇_업무지시함)
   ----------------------------------------------------------------------------
   [붙여 넣는 곳]
   1. 스프레드시트「WELLCOP_봇_업무지시함」을 엽니다.
   2. 메뉴 확장 프로그램 → Apps Script 를 누릅니다. (시트에 붙은 스크립트라
      시트 ID 를 코드에 넣지 않아도 됩니다 — getActiveSpreadsheet 로 잡습니다)
   3. 기본 코드(Code.gs)를 모두 지우고 이 파일 내용을 그대로 붙여 넣고 저장합니다.
   4. 오른쪽 위 배포 → 새 배포 → 유형 '웹 앱'
        · 설명: WELLCOP LAB 지시함
        · 다음 사용자로 실행: 나
        · 액세스 권한: 모든 사용자
      → 배포 → 나온 웹 앱 URL(https://script.google.com/macros/s/…/exec)을 복사합니다.
   5. WELLCOP LAB 화면 ⚙️ AI 두뇌 설정 →「피클 연동 Apps Script 웹앱 URL」에 붙여 넣고 저장.
   ----------------------------------------------------------------------------
   [시트 열 구성 — A열부터]
     A id | B created_at | C source | D bot_name | E task | F status | G result | H updated_at
   시트 이름(탭)이 '업무지시함' 이 아니면 아래 SHEET_NAME 만 고치세요.
   머리글 줄이 없으면 첫 요청 때 자동으로 만들어 줍니다.
   ----------------------------------------------------------------------------
   [동작]
     GET  ?action=ping            → { ok:true, service:'wellcop-inbox' }
     GET  (그 밖/파라미터 없음)      → { ok:true, items:[…] }  (최근 항목부터)
          &limit=50               → 가져올 최대 건수(기본 100, 최대 500)
          &status=대기중           → 그 상태만
     POST { action:'add', id, created_at, source, bot_name, task }
                                  → 행을 맨 아래에 추가, { ok:true, id, row }
                                    (같은 id 가 이미 있으면 새로 넣지 않고 그 행을 돌려줍니다)
     POST { action:'update', id, status, result }
                                  → 그 id 행의 상태·결과만 고칩니다. (피클이 처리 결과를 적을 때)
   금액·계좌·연락처 같은 민감정보는 이 시트에 넣지 않습니다.
   ========================================================================== */

var SHEET_NAME = '업무지시함';
var HEADERS = ['id', 'created_at', 'source', 'bot_name', 'task', 'status', 'result', 'updated_at'];

/* ---------------------------------------------------------------- 시트 잡기 */
function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('시트에 붙은 스크립트가 아닙니다. WELLCOP_봇_업무지시함에서 확장 프로그램 → Apps Script 로 열어 주세요.');
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  ensureHeader_(sh);
  return sh;
}

function ensureHeader_(sh) {
  var first = sh.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  var empty = true;
  for (var i = 0; i < first.length; i++) if (String(first[i]).trim() !== '') { empty = false; break; }
  if (empty) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange(1, 1, sh.getMaxRows(), 1).setNumberFormat('@');
    sh.getRange(1, 2, sh.getMaxRows(), 2).setNumberFormat('@');
    sh.getRange(1, 8, sh.getMaxRows(), 8).setNumberFormat('@');
  }
}

/* ---------------------------------------------------------------- 출력 */
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o))
    .setMimeType(ContentService.MimeType.JSON);
}

function text_(v) {
  if (v === null || v === undefined) return '';
  if (Object.prototype.toString.call(v) === '[object Date]') {
    return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd\'T\'HH:mm:ss');
  }
  return String(v);
}

/* ---------------------------------------------------------------- GET (읽기) */
function doGet(e) {
  try {
    var p = (e && e.parameter) || {};
    if (p.action === 'ping') return json_({ ok: true, service: 'wellcop-inbox', sheet: SHEET_NAME });

    var sh = sheet_();
    var last = sh.getLastRow();
    var limit = Math.min(Math.max(Number(p.limit) || 100, 1), 500);
    if (last < 2) return json_({ ok: true, sheet: SHEET_NAME, count: 0, items: [] });

    var values = sh.getRange(2, 1, last - 1, HEADERS.length).getValues();
    var want = String(p.status || '').trim();
    var items = [];
    for (var i = values.length - 1; i >= 0; i--) {   /* 최근 행부터 */
      var r = values[i];
      if (String(r[0]).trim() === '') continue;
      var it = {
        id: text_(r[0]),
        created_at: text_(r[1]),
        source: text_(r[2]),
        bot_name: text_(r[3]),
        task: text_(r[4]),
        status: text_(r[5]) || '대기중',
        result: text_(r[6]),
        updated_at: text_(r[7]),
        row: i + 2
      };
      if (want && it.status !== want) continue;
      items.push(it);
      if (items.length >= limit) break;
    }
    return json_({ ok: true, sheet: SHEET_NAME, count: items.length, items: items });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

/* ---------------------------------------------------------------- POST (쓰기) */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var body = (e && e.postData && e.postData.contents) || '';
    var p = {};
    try { p = JSON.parse(body); } catch (err) { p = e && e.parameter ? e.parameter : {}; }
    if (!p || typeof p !== 'object') throw new Error('본문(JSON)을 읽지 못했습니다');
    if (p.action === 'update') return updateRow_(p);
    if (!p.task) throw new Error('task(지시 내용)가 비어 있습니다');

    var sh = sheet_();
    var id = String(p.id || '').trim() || Utilities.getUuid();
    var created = text_(p.created_at) || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd\'T\'HH:mm:ss');

    /* 같은 id 가 이미 있으면 중복으로 넣지 않습니다 (전송 재시도 안전) */
    var found = findRow_(sh, id);
    if (found) return json_({ ok: true, id: id, row: found, duplicate: true });

    var row = sh.getLastRow() + 1;
    sh.getRange(row, 1, 1, HEADERS.length)
      .setNumberFormat('@')
      .setValues([[id, created, text_(p.source) || 'WELLCOP_LAB', text_(p.bot_name), text_(p.task), '대기중', '', created]]);
    return json_({ ok: true, id: id, row: row });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    try { lock.releaseLock(); } catch (e2) { /* 없으면 무시 */ }
  }
}

/* 피클(또는 사람)이 처리 결과를 적을 때: { action:'update', id, status, result } */
function updateRow_(p) {
  var sh = sheet_();
  var id = String(p.id || '').trim();
  if (!id) throw new Error('id 가 비어 있습니다');
  var row = findRow_(sh, id);
  if (!row) throw new Error('id 를 찾지 못했습니다: ' + id);
  var now = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd\'T\'HH:mm:ss');
  var status = String(p.status || '').trim();
  if (status) sh.getRange(row, 6).setValue(status);
  if (p.result !== undefined && p.result !== null) sh.getRange(row, 7).setValue(String(p.result));
  sh.getRange(row, 8).setNumberFormat('@').setValue(now);
  return json_({ ok: true, id: id, row: row, status: status || undefined });
}

/* id 로 행 번호 찾기 (없으면 0) */
function findRow_(sh, id) {
  var last = sh.getLastRow();
  if (last < 2) return 0;
  var ids = sh.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]).trim() === id) return i + 2;
  }
  return 0;
}

/* ---------------------------------------------------------------- 손으로 한 번 실행 */
/* Apps Script 편집기에서 이 함수를 한 번 실행하면 머리글 줄과 서식을 맞춰 둡니다. */
function 초기설정() {
  var sh = sheet_();
  SpreadsheetApp.getActiveSpreadsheet().toast('준비 완료 — 시트「' + sh.getName() + '」 머리글을 확인하세요.', 'WELLCOP LAB', 5);
}
