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

// 관광 명소 한국 필터: 엔터티 지역 정보가 있으면 그걸로, 없으면 확인된 한국 명소 이름으로 판정.
const KOREA_REGION_RE = /(south\s*korea|republic of korea|korea|한국|대한민국|韓国|韩国|seoul|busan|jeju|incheon|daegu|daejeon|gwangju|ulsan|gyeonggi|gangwon|chungcheong|jeolla|gyeongsang|서울|부산|제주|인천|대구|대전|광주|울산|경기|강원|충청|전라|경상|ソウル|釜山|済州|仁川)/i;
const KOREAN_ATTRACTIONS = [
  "N서울타워","남산타워","국립중앙박물관","서울숲","경복궁","창덕궁","덕수궁","창경궁","종묘","북촌한옥마을","인사동","명동","홍대","성수동","강남","이태원","롯데월드타워","롯데월드","63빌딩","한강","청계천","광화문","남대문시장","동대문","코엑스","별마당도서관","해운대","광안리","감천문화마을","자갈치시장","태종대","용두산공원","부산타워","성산일출봉","한라산","우도","섭지코지","만장굴","천지연폭포","정방폭포","협재해수욕장","불국사","석굴암","첨성대","전주한옥마을","남이섬","설악산","경포대","수원화성","인천 차이나타운","에버랜드","한국민속촌","판문점","임진각","보성녹차밭","순천만","오동도","죽녹원","하회마을","해인사","아침고요수목원","쁘띠프랑스","강화도","을왕리","파라다이스시티","경주","제주","부산","서울",
  "N Seoul Tower","National Museum of Korea","Seoul Forest","Gyeongbokgung","Changdeokgung","Deoksugung","Changgyeonggung","Jongmyo","Bukchon Hanok Village","Insadong","Myeongdong","Hongdae","Seongsu","Gangnam","Itaewon","Lotte World Tower","Lotte World","Han River","Cheonggyecheon","Gwanghwamun","Namdaemun Market","Dongdaemun","COEX","Starfield Library","Haeundae","Gwangalli","Gamcheon Culture Village","Jagalchi Market","Taejongdae","Yongdusan Park","Busan Tower","Seongsan Ilchulbong","Hallasan","Udo Island","Seopjikoji","Manjanggul","Cheonjiyeon Falls","Jeongbang Falls","Hyeopjae Beach","Bulguksa","Seokguram","Cheomseongdae","Jeonju Hanok Village","Nami Island","Seoraksan","Gyeongpodae","Suwon Hwaseong","Incheon Chinatown","Everland","Korean Folk Village","Panmunjom","Imjingak","Boseong Green Tea","Suncheon Bay","Odongdo","Juknokwon","Hahoe Village","Haeinsa","Garden of Morning Calm","Petite France","Ganghwado","Eurwangni","Paradise City","Gyeongju","Jeju","Busan","Seoul","Korea",
  "Nソウルタワー","ソウルタワー","国立中央博物館","ソウル森","景福宮","昌徳宮","徳寿宮","昌慶宮","宗廟","北村韓屋村","仁寺洞","明洞","弘大","聖水","江南","梨泰院","ロッテワールドタワー","ロッテワールド","漢江","清渓川","光化門","南大門市場","東大門","海雲台","広安里","甘川文化村","チャガルチ市場","太宗台","釜山タワー","城山日出峰","漢拏山","牛島","万丈窟","天地淵瀑布","正房瀑布","仏国寺","石窟庵","瞻星台","全州韓屋村","南怡島","雪岳山","水原華城","エバーランド","韓国民族村","板門店","宝城緑茶","順天湾","河回村","海印寺","慶州","済州","釜山","ソウル","韓国",
  "Gyeongbokgung Palace","Changdeokgung Palace","Namsan Tower","Namsan Seoul Tower","Bukchon","Hanok Village","Haeundae Beach","Gwangalli Beach","Jeju Island","Seongsan","Hallasan National Park","DMZ","Korean Demilitarized Zone","Starfield COEX","COEX Mall","Dongdaemun Design Plaza","DDP","Gwangjang Market","Myeongdong Cathedral","Jogyesa","Bongeunsa","War Memorial of Korea","National Museum","Lotte Tower","Seoul Sky","Hangang","Hanok","韓屋","南山タワー","北村","広蔵市場","曹渓寺","奉恩寺","戦争記念館","ロッテタワー","済州島","海雲台海水浴場"
];
const normName = (v) => String(v || "").toLowerCase().replace(/[\s·・\-_()（）]/g, "");
function regionTextOf(r) {
  const parts = [];
  const walk = (v, depth) => {
    if (depth > 2 || v == null) return;
    if (typeof v === "string") { parts.push(v); return; }
    if (typeof v === "object") {
      for (const k of ["region","country","country_code","location","area","address","city","province","name","code"]) {
        if (k in v) walk(v[k], depth + 1);
      }
    }
  };
  for (const k of ["region","country","country_code","location","area","address","city","province"]) {
    if (r && k in r) walk(r[k], 0);
  }
  return parts.join(" ");
}
// slug 판정: en/ja 인덱스는 이름 표기가 달라도 slug는 로마자 기준이라
// 한국 명소 slug 조각으로 잡는다. (예: gyeongbokgung-palace, n-seoul-tower)
const KOREAN_SLUGS = [
  "seoul","busan","jeju","incheon","gyeongju","gyeongbokgung","changdeokgung",
  "deoksugung","changgyeonggung","bukchon","insadong","myeongdong","hongdae",
  "gangnam","itaewon","haeundae","gwangalli","gamcheon","jagalchi","taejongdae",
  "seongsan","hallasan","udo","bulguksa","seokguram","cheomseongdae","jeonju",
  "nami-island","seoraksan","suwon","everland","panmunjom","dmz","korea","korean",
  "han-river","cheonggyecheon","gwanghwamun","namdaemun","dongdaemun","lotte-world",
  "namsan","starfield","coex","jongmyo","hallyu","k-pop","kpop",
];
function isKoreanAttraction(r) {
  const region = regionTextOf(r);
  if (region && KOREA_REGION_RE.test(region)) return true;
  const slug = String((r && r.slug) || "").toLowerCase();
  if (slug && KOREAN_SLUGS.some((k) => slug.includes(k))) return true;
  const name = normName(r && r.name);
  if (!name) return false;
  // 지역 정보가 명시됐는데 한국이 아니면 이름 목록으로 뒤집지 않는다.
  // 단, 대륙·권역 같은 모호한 값이면 이름 판정으로 넘어간다.
  if (region && !/(asia|아시아|アジア|east asia|동아시아)/i.test(region)) return false;
  return KOREAN_ATTRACTIONS.some((k) => name.includes(normName(k)));
}
function trimPlaces(data) {
  if (!data) return null;
  const all = asArray(data.rankings).filter((r) => r && r.name);
  return {
    week_start: strOrNull(data.week_start),
    total: numOrNull(data.total),
    filtered_from: all.length,
    rankings: all
      .filter(isKoreanAttraction)
      .slice(0, 5)
      .map((r, i) => ({
        id: r.id != null ? String(r.id) : null,
        rank: i + 1,
        original_rank: numOrNull(r.rank),
        name: strOrNull(r.name),
        score: numOrNull(r.score),
        previous_rank: numOrNull(r.previous_rank),
      })),
  };
}

// 관광 명소 전체 수집: limit=100 offset 페이징으로 전부 받아 한국 필터.
// 첫 페이지로 total을 확인하고 나머지는 병렬 호출. 부분 실패 시 받은 만큼만 쓴다.
// 응답은 6시간 캐시(CACHE_HEADERS + cf cacheTtl)라 호출 수는 캐시 주기당 언어별 페이지 수뿐이다.
async function fetchAllPlaces(env, language) {
  const page = (offset) =>
    upstream(
      env,
      `/categories/${ALLOWED.places}/rankings?language=${language}&limit=100&offset=${offset}`
    );
  const first = await page(0);
  if (!first) return null;
  const total = numOrNull(first.total);
  const firstRows = asArray(first.rankings);
  // total을 모르거나 첫 페이지로 다 받았으면 그대로.
  if (total == null || total <= firstRows.length) return first;
  const offsets = [];
  for (let o = 100; o < total && offsets.length < 19; o += 100) offsets.push(o);
  const rest = await Promise.all(offsets.map(page));
  const seen = new Set();
  const merged = [];
  for (const row of [...firstRows, ...rest.flatMap((p) => asArray(p && p.rankings))]) {
    if (!row || !row.name) continue;
    const key = row.id != null ? "id:" + row.id : "rank:" + row.rank + ":" + row.name;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(row);
  }
  merged.sort((a, b) => (numOrNull(a.rank) ?? 1e9) - (numOrNull(b.rank) ?? 1e9));
  return { ...first, rankings: merged };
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
    fetchAllPlaces(env, "ko"),
    fetchAllPlaces(env, "en"),
    fetchAllPlaces(env, "ja"),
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
      ko: trimPlaces(placesKo),
      en: trimPlaces(placesEn),
      ja: trimPlaces(placesJa),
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
    // 환경변수 이름·내부 구성을 응답에 드러내지 않는다.
    return Response.json({ error: "service unavailable" }, { status: 503 });
  }
  if (url.searchParams.get("view") === "insight") {
    return insight(env);
  }
  if (category === "places") {
    const all = await fetchAllPlaces(env, language);
    if (!all)
      return Response.json({ error: "upstream unavailable" }, { status: 502 });
    const trimmed = trimPlaces(all);
    return Response.json(
      {
        source: "GenRank.com",
        category: all.category || null,
        week_start: trimmed.week_start,
        total: trimmed.total,
        filtered_from: trimmed.filtered_from,
        rankings: trimmed.rankings,
      },
      { headers: CACHE_HEADERS }
    );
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
  // upstream 오류 본문을 그대로 반환하지 않는다(내부 정보·인증 관련 문구 노출 방지).
  if (!upstreamRes.ok)
    return Response.json({ error: "upstream unavailable" }, { status: 502 });
  const data = body.data || body;
  return Response.json(
    {
      source: "GenRank.com",
      category: data.category || null,
      week_start: data.week_start || null,
      total: data.total || null,
      rankings:
        category === "places"
          ? trimPlaces(data).rankings
          : (data.rankings || []).slice(0, 10).map((r) => ({
              rank: r.rank,
              name: r.name,
              score: r.score,
              previous_rank: r.previous_rank,
            })),
    },
    { headers: CACHE_HEADERS }
  );
}
