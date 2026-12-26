// Cloudflare Pages Function: GenRank API 프록시
// 키는 Cloudflare 환경변수 GENRANK_API_KEY에만 두고 브라우저에 노출하지 않는다.
const ALLOWED = {
  storage: "services-logistics-storage",
  travel: "services-travel-booking",
};

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const category = ALLOWED[url.searchParams.get("category")]
    ? url.searchParams.get("category")
    : "storage";
  const language = ["ko", "en", "ja"].includes(url.searchParams.get("language"))
    ? url.searchParams.get("language")
    : "ko";
  if (!env.GENRANK_API_KEY) {
    return Response.json(
      { error: "GENRANK_API_KEY is not configured" },
      { status: 503 }
    );
  }
  const upstream = await fetch(
    "https://www.genrank.com/api/v2/categories/" +
      ALLOWED[category] +
      "/rankings?language=" +
      language +
      "&limit=10",
    {
      headers: { Authorization: "Bearer " + env.GENRANK_API_KEY },
      redirect: "manual",
      cf: { cacheTtl: 21600, cacheEverything: true },
    }
  );
  const body = await upstream.json().catch(() => ({}));
  if (!upstream.ok) return Response.json(body, { status: upstream.status });
  const data = body.data || body;
  return Response.json(
    {
      source: "GenRank.com",
      category: data.category || null,
      week_start: data.week_start || null,
      total: data.total || null,
      rankings: (data.rankings || []).slice(0, 10).map((r) => ({
        rank: r.rank,
        name: r.name,
        score: r.score,
        previous_rank: r.previous_rank,
      })),
    },
    { headers: { "Cache-Control": "s-maxage=21600, stale-while-revalidate=86400" } }
  );
}
