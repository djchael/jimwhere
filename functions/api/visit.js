// Cloudflare Pages Function: 접속 국가 반환 + 국가 단위 집계
// IP 원본은 읽지도 저장하지도 않는다. request.cf.country(국가 코드)만 쓴다.
//
// - GET  /api/visit            → {country, suggestedLang, statsEnabled} (기록 안 함)
// - POST /api/visit {lang,page} → 집계 기록(KV 바인딩 STATS가 있을 때만) + 같은 응답
//
// 언어 규칙: KR→ko, JP→ja, CN/TW/HK/MO/SG→zh, 그 외→en.
// 저장된 사용자 언어 선택이 있으면 클라이언트가 이 제안을 무시한다.
const LANG_BY_COUNTRY = { KR: "ko", JP: "ja", CN: "zh", TW: "zh", HK: "zh", MO: "zh", SG: "zh" };
const ALLOWED_LANGS = new Set(["ko", "en", "ja", "zh"]);

function suggestedLang(country) {
  if (!country) return null;
  return LANG_BY_COUNTRY[country] || "en";
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function countryOf(request) {
  const c = request.cf && request.cf.country;
  return typeof c === "string" && /^[A-Z]{2}$/.test(c) ? c : null;
}

// 한국 날짜(YYYY-MM-DD)로 집계한다.
function kstDate() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
}

async function increment(kv, key) {
  const cur = parseInt((await kv.get(key)) || "0", 10);
  await kv.put(key, String((Number.isFinite(cur) ? cur : 0) + 1));
}

export async function onRequestGet({ request, env }) {
  const country = countryOf(request);
  return json({ country, suggestedLang: suggestedLang(country), statsEnabled: !!env.STATS });
}

export async function onRequestPost({ request, env }) {
  const country = countryOf(request);
  let recorded = false;
  if (env.STATS) {
    let body = {};
    try { body = await request.json(); } catch (e) { body = {}; }
    const lang = ALLOWED_LANGS.has(body.lang) ? body.lang : "en";
    let page = typeof body.page === "string" ? body.page : "/";
    if (!/^\/[A-Za-z0-9\-._~/]*$/.test(page) || page.length > 80) page = "/";
    const day = kstDate();
    const c = country || "XX";
    // 국가·언어·페이지·날짜 단위 집계만. 개인 식별자 없음.
    await Promise.all([
      increment(env.STATS, "total"),
      increment(env.STATS, `d:${day}`),
      increment(env.STATS, `c:${c}`),
      increment(env.STATS, `l:${lang}`),
      increment(env.STATS, `p:${page}`),
      increment(env.STATS, `d:${day}:c:${c}`),
    ]);
    recorded = true;
  }
  return json({ country, suggestedLang: suggestedLang(country), statsEnabled: !!env.STATS, recorded });
}
