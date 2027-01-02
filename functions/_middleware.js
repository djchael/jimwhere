// 언어별 SEO: ?lang=en|zh|ja|ko (ch·cn=中文, jp=日本語, kr=한국어) 주소로 열면
// 첫 HTML부터 html lang·title·description·OG locale·canonical이 그 언어로 나간다.
// hreflang이 가리키는 주소와 실제 내용이 일치해야 외국 구글에서 그 언어로 보인다.
const META = {
  ko: { locale: "ko_KR",
    title: "한국 짐보관 최저가 검색 | Luggage Storage Search Index",
    desc: "한국 짐보관 최저가를 확인한 업체 중 수수료 포함 총액 기준으로 비교하세요. 서울부터 부산·제주·경주 등 27개 지역 실제 매장 위치와 요금을 지도에서 확인하고, 한국 여행 짐보관·짐배송 업체를 한 번에 고르세요.",
    ogDesc: "한국 짐보관 최저가와 실제 매장 위치를 확인한 업체 중 수수료 포함 총액 기준으로 비교하세요." },
  en: { locale: "en_US",
    title: "Luggage Storage Search Index | Cheapest luggage storage search in Korea",
    desc: "Cheapest luggage storage search in Korea. Compare real store prices and locations in Hongdae, Myeongdong, Busan, Jeju and 27 areas, fees included.",
    ogDesc: "Luggage storage in Korea, compared by real price and location, fees included." },
  ja: { locale: "ja_JP",
    title: "Luggage Storage Search Index | 韓国どこでも最安の荷物預かり検索",
    desc: "韓国どこでも最安の荷物預かり検索。ホンデ・ミョンドン・釜山・済州など27地域の実店舗価格と位置を、手数料込み総額で比較できます。",
    ogDesc: "韓国 荷物預かり・配送を実店舗の価格と位置で比較。" },
  zh: { locale: "zh_CN",
    title: "Luggage Storage Search Index | 韩国各地最低价行李寄存搜索",
    desc: "韩国各地最低价行李寄存搜索。弘大·明洞·釜山·济州等27个地区真实门店价格与位置，含手续费总价比较。",
    ogDesc: "韩国行李寄存·配送，按真实门店价格与位置比较。" },
};
const ALIAS = { ko: "ko", kr: "ko", en: "en", ja: "ja", jp: "ja", zh: "zh", ch: "zh", cn: "zh" };

export async function onRequest(context) {
  const url = new URL(context.request.url);
  // API 응답은 언어 미들웨어가 건드리지 않는다.
  if (url.pathname.startsWith("/api/")) return context.next();
  const raw = (url.searchParams.get("lang") || "").toLowerCase();
  const code = ALIAS[raw] || ALIAS[raw.slice(0, 2)] || null;
  const res = await context.next();
  if (!code || context.request.method !== "GET") return res;
  const type = res.headers.get("content-type") || "";
  if (!type.includes("text/html")) return res;

  const m = META[code];
  const canonical = url.origin + url.pathname + "?lang=" + code;
  const isHome = url.pathname === "/" || url.pathname === "/index.html";
  const setContent = (value) => ({
    element(el) { el.setAttribute("content", value); },
  });

  let rw = new HTMLRewriter()
    .on("html", { element(el) { el.setAttribute("lang", code); } })
    .on('link[rel="canonical"]', { element(el) { el.setAttribute("href", canonical); } })
    .on('meta[property="og:url"]', setContent(canonical))
    .on('meta[property="og:locale"]', setContent(m.locale))
    // 지역 페이지 CTA·홈 링크가 언어를 잃지 않게 lang을 이어 붙인다
    .on('a[href^="/?region="]', {
      element(el) { el.setAttribute("href", el.getAttribute("href") + "&lang=" + code); },
    })
    .on('a[href="/"]', {
      element(el) { el.setAttribute("href", "/?lang=" + code); },
    });

  // 메인만 title·description을 언어별로 교체한다.
  // 지역·비교 페이지는 지역명이 든 제목이 더 정확해 그대로 둔다.
  if (isHome) {
    rw = rw
      .on("title", { element(el) { el.setInnerContent(m.title); } })
      .on('meta[name="description"]', setContent(m.desc))
      .on('meta[property="og:title"]', setContent(m.title))
      .on('meta[name="twitter:title"]', setContent(m.title))
      .on('meta[property="og:description"]', setContent(m.ogDesc))
      .on('meta[name="twitter:description"]', setContent(m.ogDesc));
  }
  return rw.transform(res);
}
