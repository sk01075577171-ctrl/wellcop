/**
 * WELLCOP LAB · AI 두뇌 프록시 (Cloudflare Worker 템플릿)
 * ---------------------------------------------------------------------------
 * 목적: 브라우저에 API 키를 두지 않고, 정적 페이지(WELLCOP LAB)의 대화를
 *       서버 측 키로 중계한다. 이 파일에는 어떤 키도 들어 있지 않다.
 *
 * 배포 방법 (5분)
 *   1) https://dash.cloudflare.com → Workers & Pages → Create → Worker
 *   2) 이 파일 내용을 그대로 붙여 넣고 Deploy
 *   3) Settings → Variables and Secrets 에서 시크릿 추가
 *        OPENAI_API_KEY     = (OpenAI 키)      ← OpenAI를 쓸 때
 *        GEMINI_API_KEY     = (Google AI 키)   ← Gemini를 쓸 때
 *        ALLOWED_ORIGIN     = https://<계정>.github.io   ← 배포 도메인(쉼표로 여러 개)
 *        REQUIRE_TOKEN      = (선택) 간단한 호출 토큰. 넣으면 요청 헤더 x-lab-token 값과 같아야 통과
 *   4) 배포된 주소(https://<이름>.<계정>.workers.dev)를
 *      WELLCOP LAB → ⚙️ AI 두뇌 → ② Cloudflare Worker 에 붙여 넣는다.
 *
 * 요청: POST { messages: [{role, content}, ...] }
 * 응답: { reply: "..." }
 *
 * 보안 원칙
 *   - 키는 Worker 시크릿에만 둔다. 저장소·localStorage·브라우저에는 남기지 않는다.
 *   - CORS는 ALLOWED_ORIGIN 에 적은 도메인만 허용한다(비우면 모두 허용하므로 배포 시 반드시 설정).
 *   - 프롬프트에 민감정보를 넣지 않는다. 이 현황판은 처음부터 민감정보 없이 구성되어 있다.
 */

const DEFAULT_MODEL_OPENAI = 'gpt-4o-mini';
const DEFAULT_MODEL_GEMINI = 'gemini-2.0-flash';

function corsHeaders(origin, allowed) {
  const list = String(allowed || '').split(',').map((s) => s.trim()).filter(Boolean);
  const allow = list.length === 0 ? '*' : (list.indexOf(origin) !== -1 ? origin : list[0]);
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, x-lab-token',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin'
  };
}

function json(body, status, headers) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, headers || {})
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const headers = corsHeaders(origin, env.ALLOWED_ORIGIN);

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST') return json({ error: 'POST only' }, 405, headers);

    if (env.REQUIRE_TOKEN) {
      if (request.headers.get('x-lab-token') !== env.REQUIRE_TOKEN) {
        return json({ error: 'unauthorized' }, 401, headers);
      }
    }

    let payload;
    try {
      payload = await request.json();
    } catch (e) {
      return json({ error: 'invalid json' }, 400, headers);
    }

    const messages = Array.isArray(payload && payload.messages) ? payload.messages.slice(-12) : null;
    if (!messages || !messages.length) return json({ error: 'messages required' }, 400, headers);

    /* 프롬프트 길이 제한(남용 방지) */
    const totalChars = messages.reduce((n, m) => n + String(m.content || '').length, 0);
    if (totalChars > 12000) return json({ error: 'prompt too long' }, 413, headers);

    try {
      if (env.OPENAI_API_KEY) {
        const r = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + env.OPENAI_API_KEY
          },
          body: JSON.stringify({
            model: env.OPENAI_MODEL || DEFAULT_MODEL_OPENAI,
            messages,
            temperature: 0.4,
            max_tokens: 700
          })
        });
        const j = await r.json();
        if (!r.ok) return json({ error: 'openai ' + r.status, detail: j }, 502, headers);
        const reply = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
        return json({ reply: reply || '' }, 200, headers);
      }

      if (env.GEMINI_API_KEY) {
        const sys = messages[0] && messages[0].role === 'system' ? messages[0].content : '';
        const contents = messages
          .filter((m) => m.role !== 'system')
          .map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: String(m.content || '') }] }));
        const model = env.GEMINI_MODEL || DEFAULT_MODEL_GEMINI;
        const r = await fetch(
          'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) +
            ':generateContent?key=' + encodeURIComponent(env.GEMINI_API_KEY),
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: sys ? { parts: [{ text: sys }] } : undefined,
              contents,
              generationConfig: { temperature: 0.4, maxOutputTokens: 700 }
            })
          }
        );
        const j = await r.json();
        if (!r.ok) return json({ error: 'gemini ' + r.status, detail: j }, 502, headers);
        const c = j.candidates && j.candidates[0];
        const reply = c && c.content && c.content.parts ? c.content.parts.map((p) => p.text || '').join('') : '';
        return json({ reply }, 200, headers);
      }

      return json({ error: 'no provider key configured' }, 500, headers);
    } catch (e) {
      return json({ error: 'upstream failed', detail: String(e && e.message || e) }, 502, headers);
    }
  }
};
