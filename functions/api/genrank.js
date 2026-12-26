// Cloudflare Pages Function: GenRank API 프록시
// 키는 Cloudflare 환경변수 GENRANK_API_KEY에만 두고 브라우저에 노출하지 않는다.
//
// - 기본: ?category=storage|travel&language=ko|en|ja → 해당 카테고리 순위
// - 확장: ?view=insight → 순위(언어별)·질문 원문·인용 출처·히스토리·
//   브랜드 존재 확인·1위 브랜드 overview를 서버에서 병렬 호출해 한 JSON으로 집계.
//   부분 실패는 해당 부분만 null/빈 배열로 두고 전체는 200으로 응답한다.
const ALLOWED = {
  storage: "services-logistics-storage",
  travel: "services-travel-booking",
  places: "places-travel-attractions",
};
const API = "https://www.genrank.com/api/v2";
const BRAND_QUERIES = ["링크킵", "위홈킵", "Bounce", "KLuggage"];
const CACHE_HEADERS = {
  "Cache-Control": "s-maxage=21600, stale-while-revalidate=86400",
};

const asArray = (v) => (Array.isArray(v) ? v : []);
const numOrNull = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const strOrNull = (v) => (typeof v === "string" && v ? v : null);

// upstream 한 건 호출. 실패(네트워크·비정상 상태·JSON 파싱)하면 null.
async function upstream(env, path) {
  try {
    const res = await fetch(API + path, {
      headers: { Authorization: "Bearer " + env.GENRANK_API_KEY },
      redirect: "manual",
      cf: { cacheTtl: 21600, cacheEverything: true },
    });
    if (!res.ok) return null;
    const body = await res.json().catch(() => null);
    if (!body || typeof body !== "object") return null;
    return body.data && typeof body.data === "object" ? body.data : body;
  } catch (e) {
    return null;
  }
}

function trimRankings(data) {
  if (!data) return null;
  return {
    week_start: strOrNull(data.week_start),
    total: numOrNull(data.total),
    rankings: asArray(data.rankings)
      .slice(0, 10)
      .map((r) => ({
        id: r && r.id != null ? String(r.id) : null,
        rank: numOrNull(r && r.rank),
        name: strOrNull(r && r.name),
        score: numOrNull(r && r.score),
        previous_rank: numOrNull(r && r.previous_rank),
      }))
      .filter((r) => r.name),
  };
}

function trimQuestions(data) {
  if (!data) return null;
  return {
    week_start: strOrNull(data.week_start) || strOrNull(data.latest_week),
    total: numOrNull(data.total),
    items: asArray(data.questions)
      .slice(0, 10)
      .map((q) => {
        const signals =
          q && q.signals && typeof q.signals === "object" ? q.signals : {};
        const signalTotal = Object.values(signals).reduce(
          (sum, v) => sum + (typeof v === "number" && Number.isFinite(v) ? v : 0),
          0
        );
        return {
          text: strOrNull(q && q.text),
          intent: strOrNull(q && q.intent),
          signal_total: signalTotal > 0 ? signalTotal : null,
          weeks_measured: numOrNull(q && q.weeks_measured),
        };
      })
      .filter((q) => q.text),
  };
}

function trimCitations(data) {
  if (!data) return null;
  return {
    week_start: strOrNull(data.week_start),
    domains: asArray(data.domains)
      .slice(0, 8)
      .map((d) => ({
        domain: strOrNull(d && d.domain),
        type: strOrNull(d && d.type),
        responses:
          numOrNull(d && d.responses) != null
            ? d.responses
            : numOrNull(d && d.answers),
      }))
      .filter((d) => d.domain),
  };
}

function trimHistory(data) {
  if (!data) return null;
  const names = new Map();
  for (const e of asArray(data.entities)) {
    if (e && e.id != null && e.name) names.set(String(e.id), e.name);
  }
  const byWeek = new Map();
  for (const p of asArray(data.points)) {
    if (!p || !p.week_start || p.entity_id == null) continue;
    const name = names.get(String(p.entity_id));
    if (!name || typeof p.rank !== "number") continue;
    if (!byWeek.has(p.week_start)) byWeek.set(p.week_start, []);
    byWeek.get(p.week_start).push({ rank: p.rank, name });
  }
  const weeks = [...byWeek.entries()]
    .sort((a, b) => String(a[0]).localeCompare(String(b[0])))
    .map(([week_start, top]) => ({
      week_start,
      top: top.sort((a, b) => a.rank - b.rank).slice(0, 5),
    }))
    .filter((w) => w.top.length);
  return {
    week_start: weeks.length ? weeks[weeks.length - 1].week_start : null,
    weeks,
  };
}

// 브랜드 존재 판정: 이름 또는 alias가 검색어와 정확히 일치할 때만 found.
// (부분 일치로 위홈이 위홈킵으로 잡히는 오판을 막는다. 대소문자·앞뒤 공백만 무시)
function judgeBrand(query, data) {
  const target = query.trim().toLowerCase();
  for (const e of asArray(data && data.entities)) {
    if (!e) continue;
    const candidates = [e.name, ...asArray(e.aliases)];
    if (
      candidates.some(
        (c) => typeof c === "string" && c.trim().toLowerCase() === target
      )
    ) {
      return { query, found: true, name: strOrNull(e.name) || query };
    }
  }
  return { query, found: false, name: null };
}

function trimOverview(data, fallbackName) {
  if (!data) return null;
  const entity =
    data.entity && typeof data.entity === "object" ? data.entity : {};
  const summary =
    entity.score_summary && typeof entity.score_summary === "object"
      ? entity.score_summary
      : data.score_summary && typeof data.score_summary === "object"
        ? data.score_summary
        : {};
  const category =
    asArray(data.categories).find((c) => c && c.key === ALLOWED.storage) ||
    asArray(data.categories)[0] ||
    null;
  const trendEntry =
    asArray(data.trend).find(
      (t) => t && t.category && t.category.key === ALLOWED.storage
    ) ||
    asArray(data.trend)[0] ||
    null;
  const trend = asArray(trendEntry && trendEntry.points)
    .map((p) => ({
      week_start: strOrNull(p && p.week_start),
      rank: numOrNull(p && p.rank),
      total: numOrNull(p && p.total),
    }))
    .filter((p) => p.week_start && p.rank != null);
  return {
    week_start: trend.length ? trend[trend.length - 1].week_start : null,
    name: strOrNull(entity.name) || fallbackName || null,
    inclusion_rate_4w: numOrNull(summary.inclusion_rate_4w),
    mentions_4w: numOrNull(summary.mentions_4w),
    questions: numOrNull(summary.questions),
    rank: category ? numOrNull(category.rank) : null,
    total: category ? numOrNull(category.total) : null,
    trend,
  };
}

async function insight(env) {
  const storage = ALLOWED.storage;
  const travel = ALLOWED.travel;
  const places = ALLOWED.places;
  const [
    storageKo,
    storageEn,
    storageJa,
    travelKo,
    placesKo,
    placesEn,
    placesJa,
    questions,
    citations,
    history,
    ...brandResults
  ] = await Promise.all([
    upstream(env, `/categories/${storage}/rankings?language=ko&limit=10`),
    upstream(env, `/categories/${storage}/rankings?language=en&limit=10`),
    upstream(env, `/categories/${storage}/rankings?language=ja&limit=10`),
    upstream(env, `/categories/${travel}/rankings?language=ko&limit=10`),
    upstream(env, `/categories/${places}/rankings?language=ko&limit=10`),
    upstream(env, `/categories/${places}/rankings?language=en&limit=10`),
    upstream(env, `/categories/${places}/rankings?language=ja&limit=10`),
    upstream(env, `/categories/${storage}/questions?language=ko&limit=10`),
    upstream(env, `/categories/${storage}/citations?language=ko&limit=8&urls=0`),
    upstream(env, `/categories/${storage}/history?language=ko&weeks=8&top=5`),
    ...BRAND_QUERIES.map((q) =>
      upstream(
        env,
        `/entities/search?q=${encodeURIComponent(q)}&language=ko`
      )
    ),
  ]);

  const rankings = {
    storage: {
      ko: trimRankings(storageKo),
      en: trimRankings(storageEn),
      ja: trimRankings(storageJa),
    },
    travel: { ko: trimRankings(travelKo) },
    places: {
      ko: trimRankings(placesKo),
      en: trimRankings(placesEn),
      ja: trimRankings(placesJa),
    },
  };

  // 한국어 1위 브랜드 overview (id가 있을 때만)
  let leaderOverview = null;
  const koRankings =
    rankings.storage.ko && rankings.storage.ko.rankings.length
      ? rankings.storage.ko.rankings
      : [];
  const leader =
    koRankings.find((r) => r.rank === 1) || koRankings[0] || null;
  if (leader && leader.id) {
    const overview = await upstream(
      env,
      `/entities/${encodeURIComponent(leader.id)}/overview?language=ko`
    );
    leaderOverview = trimOverview(overview, leader.name);
  }

  return Response.json(
    {
      source: "GenRank.com",
      category_key: storage,
      travel_category_key: travel,
      places_category_key: places,
      rankings,
      questions: trimQuestions(questions),
      citations: trimCitations(citations),
      history: trimHistory(history),
      brands: BRAND_QUERIES.map((q, i) => judgeBrand(q, brandResults[i])),
      leader_overview: leaderOverview,
    },
    { headers: CACHE_HEADERS }
  );
}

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
  if (url.searchParams.get("view") === "insight") {
    return insight(env);
  }
  const upstreamRes = await fetch(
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
  const body = await upstreamRes.json().catch(() => ({}));
  if (!upstreamRes.ok)
    return Response.json(body, { status: upstreamRes.status });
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
    { headers: CACHE_HEADERS }
  );
}
