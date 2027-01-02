// Cloudflare Pages Function: 공영 물품보관함 실시간 정보 프록시
// 공공데이터포털 인증키는 Cloudflare 환경변수 DATA_GO_KR_SERVICE_KEY에만 둔다.
// 메인 가격 비교와 분리된 /lockers/ 전용 API다.
const API_BASE = "https://apis.data.go.kr/B551982/psl_v3";
const OPERATIONS = {
  info: "locker_info_v3",
  detail: "locker_detail_info_v3",
  realtime: "locker_realtime_use_v3",
};
const PAGE_SIZE = 1000;
const MAX_PAGES = 20;
const MAX_RESULTS = 100;
const CACHE_HEADERS = {
  "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
  "Content-Type": "application/json; charset=utf-8",
};

function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CACHE_HEADERS, ...extraHeaders },
  });
}

function asArray(value) {
  if (Array.isArray(value)) return value;
  if (value && typeof value === "object") return [value];
  return [];
}

function extractItems(payload) {
  const body =
    payload?.response?.body ??
    payload?.body ??
    payload?.data ??
    payload ??
    {};
  const candidates = [
    body?.items?.item,
    body?.items,
    body?.item,
    body?.list,
    body?.data,
    payload?.items?.item,
    payload?.items,
    payload?.item,
  ];
  for (const candidate of candidates) {
    const items = asArray(candidate).filter(
      (item) => item && typeof item === "object",
    );
    if (items.length) return items;
  }
  return [];
}

function extractTotal(payload, fallback) {
  const body = payload?.response?.body ?? payload?.body ?? payload ?? {};
  const total = Number(
    body.totalCount ?? body.totalCnt ?? body.total ?? body.count,
  );
  return Number.isFinite(total) && total >= 0 ? total : fallback;
}

function resultCode(payload) {
  const header = payload?.response?.header ?? payload?.header ?? {};
  return String(header.resultCode ?? header.code ?? "").trim();
}

async function fetchOperation(env, operation, stdgCd) {
  const items = [];
  let total = Infinity;

  for (let pageNo = 1; pageNo <= MAX_PAGES && items.length < total; pageNo++) {
    const url = new URL(`${API_BASE}/${operation}`);
    url.searchParams.set("serviceKey", env.DATA_GO_KR_SERVICE_KEY);
    url.searchParams.set("pageNo", String(pageNo));
    url.searchParams.set("numOfRows", String(PAGE_SIZE));
    url.searchParams.set("type", "json");
    if (stdgCd) url.searchParams.set("stdgCd", stdgCd);

    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      cf: { cacheTtl: 300, cacheEverything: true },
    });
    if (!response.ok) {
      throw new Error(`upstream_${operation}_${response.status}`);
    }
    const payload = await response.json().catch(() => null);
    if (!payload || typeof payload !== "object") {
      throw new Error(`upstream_${operation}_invalid_json`);
    }
    const code = resultCode(payload);
    if (code && !["00", "0", "0000", "NORMAL_CODE"].includes(code)) {
      throw new Error(`upstream_${operation}_result_${code}`);
    }

    const pageItems = extractItems(payload);
    if (!pageItems.length) break;
    items.push(...pageItems);
    total = extractTotal(payload, items.length);
    if (pageItems.length < PAGE_SIZE) break;
  }
  return items;
}

function clean(value) {
  if (value == null) return null;
  const text = String(value).trim();
  return text || null;
}

function numberOrNull(value) {
  if (value == null || value === "") return null;
  const number = Number(String(value).replace(/,/g, ""));
  return Number.isFinite(number) ? number : null;
}

// 공공데이터 응답 필드명은 기관·버전별로 표기가 갈릴 수 있어,
// 정확한 후보를 먼저 보고 의미가 분명한 키 패턴을 보조로 사용한다.
function pick(item, exactKeys, patterns = []) {
  if (!item || typeof item !== "object") return null;
  for (const key of exactKeys) {
    const value = clean(item[key]);
    if (value) return value;
  }
  const entries = Object.entries(item);
  for (const pattern of patterns) {
    const found = entries.find(
      ([key, value]) => pattern.test(key) && clean(value),
    );
    if (found) return clean(found[1]);
  }
  return null;
}

function pickNumber(item, exactKeys, patterns = []) {
  const value = pick(item, exactKeys, patterns);
  return numberOrNull(value);
}

function lockerId(item) {
  return pick(item, ["stlckId", "stlck_id", "lockerId", "id"], [
    /stlck.*id/i,
    /locker.*id/i,
  ]);
}

function sizeKey(value) {
  const text = String(value || "").toLowerCase();
  if (/소형|small|sm\b|01/.test(text)) return "small";
  if (/대형|large|lg\b|03|04/.test(text)) return "large";
  if (/중형|medium|mid|02/.test(text)) return "medium";
  return null;
}

function availabilityFromRealtime(rows) {
  const available = { small: null, medium: null, large: null };
  let totalAvailable = null;
  let updatedAt = null;

  for (const row of rows) {
    updatedAt =
      updatedAt ||
      pick(row, ["totDt", "tot_dt", "baseDt", "stdDt"], [/tot.*dt/i, /기준.*일시/]);

    // 한 행에 크기별 사용가능 수가 나뉜 형태
    const direct = {
      small: pickNumber(
        row,
        ["smlUsePsblCnt", "smallUsePsblCnt", "smlAvblCnt", "smallAvailable"],
        [/sml.*(use|avbl|psbl).*cnt/i, /small.*(available|use)/i, /소형.*사용.*가능/],
      ),
      medium: pickNumber(
        row,
        ["midUsePsblCnt", "mediumUsePsblCnt", "midAvblCnt", "mediumAvailable"],
        [/mid.*(use|avbl|psbl).*cnt/i, /medium.*(available|use)/i, /중형.*사용.*가능/],
      ),
      large: pickNumber(
        row,
        ["lrgUsePsblCnt", "largeUsePsblCnt", "lrgAvblCnt", "largeAvailable"],
        [/lrg.*(use|avbl|psbl).*cnt/i, /large.*(available|use)/i, /대형.*사용.*가능/],
      ),
    };
    for (const key of Object.keys(available)) {
      if (direct[key] != null) {
        available[key] = (available[key] || 0) + direct[key];
      }
    }

    // 크기 구분 행 + 사용가능 수 형태
    const kind = sizeKey(
      pick(
        row,
        ["stlckSz", "lockerSize", "size", "sz", "stlckKnd", "kind"],
        [/size/i, /sz$/i, /크기/, /규격/, /종류/],
      ),
    );
    const count = pickNumber(
      row,
      ["usePsblCnt", "avblCnt", "availableCnt", "useAbleCnt", "rmndCnt"],
      [/(use|avbl|able|remain|psbl).*cnt/i, /사용.*가능.*수/, /잔여/],
    );
    if (kind && count != null && direct[kind] == null) {
      available[kind] = (available[kind] || 0) + count;
    }

    const rowTotal = pickNumber(
      row,
      ["totUsePsblCnt", "totalAvailable", "usePsblTotCnt"],
      [/tot.*(use|avbl|psbl).*cnt/i, /전체.*사용.*가능/],
    );
    if (rowTotal != null) totalAvailable = (totalAvailable || 0) + rowTotal;
  }

  const known = Object.values(available).filter((value) => value != null);
  if (totalAvailable == null && known.length) {
    totalAvailable = known.reduce((sum, value) => sum + value, 0);
  }
  return { available, totalAvailable, updatedAt };
}

function detailSummary(rows) {
  const sizes = new Set();
  const fees = [];
  const extraFees = [];
  const payments = [];

  for (const row of rows) {
    const size = pick(
      row,
      ["stlckSz", "lockerSize", "size", "sz", "stlckKnd", "kind"],
      [/size/i, /sz$/i, /크기/, /규격/, /종류/],
    );
    if (size) sizes.add(size);

    const fee = pick(
      row,
      ["feeExpln", "feeDesc", "useFee", "utlFare", "fee", "fare"],
      [/fee.*(expln|desc)/i, /요금.*설명/, /이용.*요금/, /사용.*요금/],
    );
    if (fee && !fees.includes(fee)) fees.push(fee);

    const extra = pick(
      row,
      ["addFeeExpln", "addFeeDesc", "extraFee", "addFee"],
      [/add.*fee/i, /추가.*요금/, /연장.*요금/],
    );
    if (extra && !extraFees.includes(extra)) extraFees.push(extra);

    const payment = pick(
      row,
      ["payMthd", "paymentMethod", "payMethod", "stlmMthd"],
      [/pay.*(mthd|method)/i, /결제.*수단/, /결제.*방법/],
    );
    if (payment && !payments.includes(payment)) payments.push(payment);
  }

  return {
    sizes: [...sizes],
    feeDescription: fees.join(" · ") || null,
    extraFeeDescription: extraFees.join(" · ") || null,
    paymentMethod: payments.join(" · ") || null,
  };
}

function normalizeInfo(item, realtimeRows, detailRows) {
  const name = pick(
    item,
    ["stlckNm", "lockerName", "stlckName", "fcltyNm", "name"],
    [/stlck.*nm/i, /locker.*name/i, /보관함명/],
  );
  const placeName = pick(
    item,
    ["instlPlcNm", "plcNm", "placeName", "locNm", "stnNm", "stationName"],
    [/instl.*plc.*nm/i, /place.*name/i, /설치.*장소/, /위치명/, /역명/],
  );
  const address = pick(
    item,
    ["roadNmAddr", "rnAddr", "addr", "address", "lotnoAddr", "jibunAddr"],
    [/road.*addr/i, /rn.*addr/i, /도로명.*주소/, /주소/],
  );
  const detailLocation = pick(
    item,
    ["dtlLoc", "detailLocation", "instlLoc", "locExpln"],
    [/dtl.*loc/i, /상세.*위치/, /설치.*위치/],
  );
  const latitude = pickNumber(
    item,
    ["lat", "latitude", "ycrd", "yCrdnt"],
    [/^lat/i, /latitude/i, /위도/],
  );
  const longitude = pickNumber(
    item,
    ["lot", "lng", "lon", "longitude", "xcrd", "xCrdnt"],
    [/^lot$/i, /^lng$/i, /^lon/i, /longitude/i, /경도/],
  );
  const hours = pick(
    item,
    ["operHr", "oprtHr", "useHr", "operatingHours", "hours"],
    [/oper.*hr/i, /oprt.*hr/i, /운영.*시간/, /이용.*시간/],
  );
  const totalCount = pickNumber(
    item,
    ["totCnt", "totalCount", "stlckCnt", "lockerCount"],
    [/tot.*cnt/i, /total.*count/i, /전체.*수/, /총.*수량/],
  );
  const realtime = availabilityFromRealtime(realtimeRows);
  const detail = detailSummary(detailRows);

  return {
    id: lockerId(item),
    name,
    placeName,
    address,
    detailLocation,
    latitude,
    longitude,
    hours,
    totalCount,
    available: realtime.available,
    totalAvailable: realtime.totalAvailable,
    updatedAt: realtime.updatedAt,
    ...detail,
  };
}

function groupById(items) {
  const grouped = new Map();
  for (const item of items) {
    const id = lockerId(item);
    if (!id) continue;
    if (!grouped.has(id)) grouped.set(id, []);
    grouped.get(id).push(item);
  }
  return grouped;
}

function matchesQuery(locker, query) {
  if (!query) return true;
  const haystack = [locker.name, locker.placeName, locker.address, locker.detailLocation]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .replace(/\s+/g, "");
  const needle = query.toLowerCase().replace(/\s+/g, "");
  return haystack.includes(needle);
}

export async function onRequestGet({ request, env }) {
  if (!env.DATA_GO_KR_SERVICE_KEY) {
    return json(
      {
        error: "DATA_GO_KR_SERVICE_KEY_NOT_CONFIGURED",
        message:
          "공공데이터포털 인증키가 아직 설정되지 않았어요. Cloudflare 환경변수 DATA_GO_KR_SERVICE_KEY를 설정하면 실시간 빈칸을 불러올 수 있어요.",
        items: [],
      },
      503,
      { "Cache-Control": "no-store" },
    );
  }

  const url = new URL(request.url);
  const query = clean(url.searchParams.get("q")) || "";
  const stdgCd = clean(url.searchParams.get("stdgCd")) || "";

  try {
    const [infoItems, detailItems, realtimeItems] = await Promise.all([
      fetchOperation(env, OPERATIONS.info, stdgCd),
      fetchOperation(env, OPERATIONS.detail, stdgCd),
      fetchOperation(env, OPERATIONS.realtime, stdgCd),
    ]);

    const detailById = groupById(detailItems);
    const realtimeById = groupById(realtimeItems);
    const lockers = infoItems
      .map((item) => {
        const id = lockerId(item);
        return normalizeInfo(
          item,
          id ? realtimeById.get(id) || [] : [],
          id ? detailById.get(id) || [] : [],
        );
      })
      .filter((locker) => matchesQuery(locker, query))
      .sort((a, b) =>
        String(a.placeName || a.name || "").localeCompare(
          String(b.placeName || b.name || ""),
          "ko",
        ),
      );

    return json({
      source: "공공데이터포털 공영 물품보관함 현황 실시간 정보",
      query,
      total: lockers.length,
      items: lockers.slice(0, MAX_RESULTS),
      truncated: lockers.length > MAX_RESULTS,
    });
  } catch (error) {
    return json(
      {
        error: "LOCKER_API_UNAVAILABLE",
        message:
          "공공데이터 보관함 정보를 지금 불러오지 못했어요. 잠시 뒤 다시 검색해 주세요.",
        items: [],
      },
      502,
      { "Cache-Control": "no-store" },
    );
  }
}
