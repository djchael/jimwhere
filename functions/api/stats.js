// Cloudflare Pages Function: 접속 통계 집계 조회
// KV 바인딩 STATS에 쌓인 국가·언어·페이지·날짜 단위 집계만 반환한다.
// IP·개인 식별자는 저장된 적이 없다.
function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

async function collect(kv, prefix) {
  const out = [];
  let cursor;
  do {
    const res = await kv.list({ prefix, cursor });
    for (const k of res.keys) {
      const v = parseInt((await kv.get(k.name)) || "0", 10);
      out.push({ key: k.name.slice(prefix.length), count: Number.isFinite(v) ? v : 0 });
    }
    cursor = res.list_complete ? undefined : res.cursor;
  } while (cursor);
  return out.sort((a, b) => b.count - a.count);
}

export async function onRequestGet({ env }) {
  if (!env.STATS) {
    return json({ statsEnabled: false, total: 0, byCountry: [], byLang: [], byPage: [], byDay: [] });
  }
  const [totalRaw, byCountry, byLang, byPage, dayAll] = await Promise.all([
    env.STATS.get("total"),
    collect(env.STATS, "c:"),
    collect(env.STATS, "l:"),
    collect(env.STATS, "p:"),
    collect(env.STATS, "d:"),
  ]);
  // d:YYYY-MM-DD 만 일별 합계로, d:YYYY-MM-DD:c:XX 는 제외한다.
  const byDay = dayAll
    .filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(r.key))
    .sort((a, b) => (a.key < b.key ? 1 : -1))
    .slice(0, 31);
  const total = parseInt(totalRaw || "0", 10);
  return json({
    statsEnabled: true,
    total: Number.isFinite(total) ? total : 0,
    byCountry,
    byLang,
    byPage: byPage.slice(0, 30),
    byDay,
  });
}
