// Cloudflare Pages Function: 공영 물품보관함 실시간 정보 프록시
// 공공데이터포털 인증키는 Cloudflare 환경변수 DATA_GO_KR_SERVICE_KEY에만 둔다.
// 메인 가격 비교와 분리된 /lockers/ 전용 API다.
const API_BASE = "https://apis.data.go.kr/B551982/psl_v3";
const OPERATIONS = {
  info: "locker_info_v3",
  detail: "locker_detail_info_v3",
  realtime: "locker_realtime_use_v3",
};
const PAGE_SIZE = 100;
const MAX_PAGES = 4;
const MAX_RESULTS = 100;
const FETCH_TIMEOUT_MS = 3500;
const SEOUL_STD_G_CD = "1100000000";
// 서울 주요 역 -> 자치구 법정동 코드(stdgCd). 검색어가 서울 역이면 해당 구만 조회한다.
const SEOUL_STATION_GU = {
  "서울역":"1114000000","시청":"1114000000","명동":"1114000000","을지로":"1114000000","충무로":"1114000000","동대문":"1114000000","신당":"1114000000","약수":"1114000000",
  "홍대입구":"1144000000","홍대":"1144000000","합정":"1144000000","상수":"1144000000","망원":"1144000000","공덕":"1144000000","마포":"1144000000","애오개":"1144000000","서강대":"1144000000","월드컵경기장":"1144000000","디지털미디어시티":"1144000000",
  "강남":"1168000000","삼성":"1168000000","선릉":"1168000000","역삼":"1168000000","압구정":"1168000000","청담":"1168000000","수서":"1168000000","양재":"1168000000","매봉":"1168000000","도곡":"1168000000","대치":"1168000000","학여울":"1168000000","대청":"1168000000","일원":"1168000000","개포동":"1168000000","구룡":"1168000000",
  "잠실":"1171000000","석촌":"1171000000","송파":"1171000000","가락시장":"1171000000","문정":"1171000000","장지":"1171000000","복정":"1171000000","몽촌토성":"1171000000","잠실새내":"1171000000","종합운동장":"1171000000","삼전":"1171000000","석촌고분":"1171000000","송파나루":"1171000000","한성백제":"1171000000","올림픽공원":"1171000000","방이":"1171000000","오금":"1171000000","개롱":"1171000000","거여":"1171000000","마천":"1171000000",
  "김포공항":"1150000000","송정":"1150000000","마곡":"1150000000","발산":"1150000000","우장산":"1150000000","화곡":"1150000000","까치산":"1150000000","신방화":"1150000000","마곡나루":"1150000000","양천향교":"1150000000","가양":"1150000000","증미":"1150000000","등촌":"1150000000","염창":"1150000000","신목동":"1150000000","선유도":"1150000000",
  "고속터미널":"1165000000","교대":"1165000000","서초":"1165000000","방배":"1165000000","내방":"1165000000","남부터미널":"1165000000","양재시민의숲":"1165000000","청계산입구":"1165000000","신논현":"1165000000","논현":"1165000000","잠원":"1165000000","신사":"1165000000","고속터미널역":"1165000000",
  "용산":"1117000000","이태원":"1117000000","한강진":"1117000000","녹사평":"1117000000","삼각지":"1117000000","숙대입구":"1117000000","남영":"1117000000","효창공원앞":"1117000000","신용산":"1117000000","이촌":"1117000000","서빙고":"1117000000","한남":"1117000000","버티고개":"1117000000",
  "경복궁":"1111000000","광화문":"1111000000","안국":"1111000000","종각":"1111000000","종로3가":"1111000000","종로5가":"1111000000","혜화":"1111000000","한성대입구":"1111000000","성신여대입구":"1111000000","동묘앞":"1111000000","창신":"1111000000","보문":"1111000000","독립문":"1111000000","서대문":"1111000000",
  "성수":"1120000000","왕십리":"1120000000","상왕십리":"1120000000","행당":"1120000000","마장":"1120000000","금호":"1120000000","옥수":"1120000000","뚝섬":"1120000000","한양대":"1120000000","신답":"1120000000","용답":"1120000000","신설동":"1120000000","제기동":"1120000000","청량리":"1123000000","회기":"1123000000","외대앞":"1123000000","신이문":"1123000000","용두":"1123000000","답십리":"1123000000","장한평":"1123000000","군자":"1121500000","건대입구":"1121500000","구의":"1121500000","강변":"1121500000","아차산":"1121500000","광나루":"1121500000","천호":"1174000000","강동":"1174000000","길동":"1174000000","굽은다리":"1174000000","명일":"1174000000","고덕":"1174000000","상일동":"1174000000","암사":"1174000000","둔촌동":"1174000000","둔촌오륜":"1174000000","중앙보훈병원":"1174000000",
  "영등포":"1156000000","여의도":"1156000000","여의나루":"1156000000","당산":"1156000000","영등포구청":"1156000000","문래":"1156000000","신길":"1156000000","대방":"1159000000","노량진":"1159000000","동작":"1159000000","이수":"1159000000","사당":"1159000000","남성":"1159000000","숭실대입구":"1159000000","상도":"1159000000","장승배기":"1159000000","신대방삼거리":"1159000000","보라매":"1159000000","신풍":"1156000000","대림":"1156000000","구로디지털단지":"1153000000","신도림":"1153000000","구로":"1153000000","개봉":"1153000000","오류동":"1153000000","천왕":"1153000000","온수":"1153000000","남구로":"1153000000","가산디지털단지":"1154500000","독산":"1154500000","금천구청":"1154500000","석수":"1154500000","관악":"1162000000","서울대입구":"1162000000","낙성대":"1162000000","봉천":"1162000000","신림":"1162000000","신대방":"1162000000","구로디지털":"1153000000",
  "신촌":"1141000000","이대":"1141000000","아현":"1141000000","충정로":"1141000000","홍제":"1141000000","무악재":"1141000000","독립문역":"1111000000","연희":"1141000000","가좌":"1141000000","증산":"1138000000","디지털미디어":"1144000000","새절":"1138000000","응암":"1138000000","역촌":"1138000000","불광":"1138000000","녹번":"1138000000","연신내":"1138000000","구파발":"1138000000","지축":"1138000000","삼송":"1138000000","원흥":"1138000000","수색":"1144000000",
  "노원":"1135000000","상계":"1135000000","중계":"1135000000","하계":"1135000000","공릉":"1135000000","태릉입구":"1135000000","화랑대":"1135000000","봉화산":"1126000000","먹골":"1126000000","중화":"1126000000","상봉":"1126000000","면목":"1126000000","사가정":"1126000000","용마산":"1126000000","중곡":"1126000000","석계":"1135000000","광운대":"1135000000","월계":"1135000000","녹천":"1132000000","창동":"1132000000","방학":"1132000000","도봉":"1132000000","도봉산":"1132000000","망월사":"1132000000","회룡":"1132000000","의정부":"1132000000","쌍문":"1132000000","수유":"1130500000","미아":"1130500000","미아사거리":"1130500000","길음":"1129000000","성신여대":"1129000000","보문역":"1129000000","안암":"1129000000","고려대":"1129000000","월곡":"1129000000","상월곡":"1129000000","돌곶이":"1129000000","정릉":"1129000000","북한산보국문":"1129000000","솔샘":"1130500000","삼양":"1130500000","삼양사거리":"1130500000","솔밭공원":"1130500000","4.19민주묘지":"1130500000","가오리":"1130500000","화계":"1130500000","신설동역":"1123000000"
};
function resolveStdgCd(query, explicit) {
  if (explicit) return explicit;
  const q = String(query || "").replace(/\s+/g, "").replace(/역$/, "");
  if (!q) return SEOUL_STD_G_CD;
  for (const [station, code] of Object.entries(SEOUL_STATION_GU)) {
    if (q.includes(station) || station.includes(q)) return code;
  }
  if (q.includes("서울")) return SEOUL_STD_G_CD;
  return ""; // 서울 외 검색어는 전국 조회하되 페이지 상한으로 제한
}
const CACHE_HEADERS = {
  "Cache-Control": "public, max-age=60, s-maxage=120, stale-while-revalidate=600",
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
  const body = payload?.response?.body ?? payload?.body ?? payload?.data ?? payload ?? {};
  const candidates = [
    body?.items?.item, body?.items, body?.item, body?.list, body?.data,
    body?.result?.items?.item, body?.result?.items, body?.result?.list, body?.result?.rows,
    body?.rows, body?.records, body?.content, body?.result,
    payload?.items?.item, payload?.items, payload?.item, payload?.list,
    payload?.data?.items?.item, payload?.data?.items, payload?.data?.list,
    payload?.result?.items?.item, payload?.result?.items, payload?.result?.list,
    payload?.response?.body?.items?.item, payload?.response?.body?.items,
  ];
  for (const candidate of candidates) {
    const items = asArray(candidate).filter((item) => item && typeof item === "object" && !Array.isArray(item));
    // 단일 객체 후보가 header/body 같은 래퍼면 건너뛴다.
    if (items.length && !(items.length === 1 && (items[0].header || items[0].body || items[0].items || items[0].rows || items[0].list || items[0].data || items[0].result))) return items;
  }
  // 구조가 예상과 다르면 객체 배열을 재귀 탐색한다. 보관함 필드가 있는 배열을 우선한다.
  const found = [];
  const visit = (value, depth) => {
    if (!value || typeof value !== "object" || depth > 6) return;
    if (Array.isArray(value)) {
      const objects = value.filter((item) => item && typeof item === "object" && !Array.isArray(item));
      if (objects.length) found.push(objects);
      for (const item of value) visit(item, depth + 1);
      return;
    }
    for (const child of Object.values(value)) visit(child, depth + 1);
  };
  visit(payload, 0);
  const lockerLike = found.find((items) =>
    items.some((item) => Object.keys(item).some((key) => /stlck|locker|보관함|instl|plcNm|totDt/i.test(key))),
  );
  if (lockerLike) return lockerLike;
  return found.sort((a, b) => b.length - a.length)[0] || [];
}

function extractTotal(payload, fallback) {
  const bodies = [payload?.response?.body, payload?.body, payload?.data, payload?.result, payload].filter(Boolean);
  for (const body of bodies) {
    const total = Number(body.totalCount ?? body.totalCnt ?? body.total ?? body.count ?? body.totCnt ?? body.totalElements);
    if (Number.isFinite(total) && total >= 0) return total;
  }
  return fallback;
}

function resultCode(payload) {
  const header = payload?.response?.header ?? payload?.header ?? {};
  return String(header.resultCode ?? header.code ?? "").trim();
}
function resultMsg(payload) {
  const header = payload?.response?.header ?? payload?.header ?? {};
  return String(header.resultMsg ?? header.resultMessage ?? header.message ?? "").trim() || null;
}

// 키 값은 절대 포함하지 않고 upstream 상태/결과코드만 담는다.
class UpstreamError extends Error {
  constructor(operation, status, code, kind, msg) {
    super(`upstream_${operation}_${kind || status || code || "error"}`);
    this.operation = operation;
    this.status = status || null;
    this.resultCode = code || null;
    this.resultMsg = msg || null;
    this.kind = kind || null;
  }
  toJSON() {
    return { operation: this.operation, status: this.status, resultCode: this.resultCode, resultMsg: this.resultMsg, kind: this.kind };
  }
}

// 일반 인증키는 원문(+/= 포함)과 URL 인코딩본(%2B 등) 두 형태로 복사될 수 있다.
function keyForms(rawKey) {
  const key = String(rawKey || "").trim();
  let decoded = key;
  try { decoded = decodeURIComponent(key); } catch (e) { /* 원문 유지 */ }
  const forms = [decoded];
  if (key !== decoded) forms.push(key);
  return forms;
}

function buildUrl(operation, serviceKey, pageNo, stdgCd, rawKey) {
  const params = new URLSearchParams({
    pageNo: String(pageNo),
    numOfRows: String(PAGE_SIZE),
    type: "json",
  });
  if (stdgCd) params.set("stdgCd", stdgCd);
  const keyPart = rawKey ? serviceKey : encodeURIComponent(serviceKey);
  return `${API_BASE}/${operation}?serviceKey=${keyPart}&${params.toString()}`;
}

async function fetchPage(env, operation, stdgCd, pageNo) {
  const forms = keyForms(env.DATA_GO_KR_SERVICE_KEY);
  let lastError = null;
  for (let i = 0; i < forms.length; i++) {
    const url = buildUrl(operation, forms[i], pageNo, stdgCd, i > 0);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    let response;
    try {
      response = await fetch(url, {
        headers: { Accept: "application/json" },
        signal: controller.signal,
        cf: { cacheTtl: operation.includes("realtime") ? 60 : 3600, cacheEverything: true },
      });
    } catch (e) {
      clearTimeout(timer);
      lastError = new UpstreamError(operation, null, null, e && e.name === "AbortError" ? "timeout" : "network");
      continue;
    }
    clearTimeout(timer);
    const text = await response.text().catch(() => "");
    let payload = null;
    try { payload = JSON.parse(text); } catch (e) { /* XML 오류 응답 가능 */ }
    const xmlCode = (text.match(/<resultCode>([^<]+)<\/resultCode>/) || [])[1] || "";
    const xmlMsg = (text.match(/<resultMsg>([^<]+)<\/resultMsg>/) || [])[1] || "";
    const code = payload ? resultCode(payload) : String(xmlCode).trim();
    const msg = payload ? resultMsg(payload) : (String(xmlMsg).trim() || null);
    const okCode = !code || ["00", "0", "0000", "K0", "NORMAL_CODE"].includes(code) || /NORMAL_SERVICE|정상/.test(msg || "");
    if (response.ok && payload && okCode) return payload;
    lastError = new UpstreamError(
      operation, response.status, code || null,
      !payload ? "invalid_json" : (!okCode ? "result_code" : "http_status"),
      msg,
    );
    const authLike = [401, 403].includes(response.status) || ["30", "31", "32", "33"].includes(code);
    if (!authLike) break;
  }
  throw lastError || new UpstreamError(operation, null, null, "unknown");
}

async function fetchOperation(env, operation, stdgCd) {
  const first = await fetchPage(env, operation, stdgCd, 1);
  const firstItems = extractItems(first);
  const total = extractTotal(first, firstItems.length);
  const pages = Math.min(MAX_PAGES, Math.ceil(total / PAGE_SIZE));
  if (pages <= 1 || firstItems.length < PAGE_SIZE) return firstItems;
  const rest = await Promise.allSettled(
    Array.from({ length: pages - 1 }, (_, i) => fetchPage(env, operation, stdgCd, i + 2)),
  );
  const items = [...firstItems];
  for (const r of rest) if (r.status === "fulfilled") items.push(...extractItems(r.value));
  return items;
}

// stdgCd 형식이 시도/자치구 중 어느 쪽인지 기관마다 달라, 코드 조회가 비거나 실패하면 코드 없이 재조회한다.
async function fetchOperationSafe(env, operation, stdgCd) {
  if (!stdgCd) return fetchOperation(env, operation, "");
  try {
    const items = await fetchOperation(env, operation, stdgCd);
    if (items.length) return items;
  } catch (e) {
    try { return await fetchOperation(env, operation, ""); }
    catch (e2) { throw e2 instanceof UpstreamError ? e2 : e; }
  }
  return fetchOperation(env, operation, "");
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

function pick(item, exactKeys, patterns = []) {
  if (!item || typeof item !== "object") return null;
  for (const key of exactKeys) {
    const value = clean(item[key]);
    if (value) return value;
  }
  const entries = Object.entries(item);
  for (const pattern of patterns) {
    const found = entries.find(([key, value]) => pattern.test(key) && clean(value));
    if (found) return clean(found[1]);
  }
  return null;
}

function pickNumber(item, exactKeys, patterns = []) {
  return numberOrNull(pick(item, exactKeys, patterns));
}

function lockerId(item) {
  return pick(
    item,
    ["stlckId", "stlck_id", "stlckNo", "stlckCd", "lockerId", "lockerNo", "fcltyId", "fcltyNo", "instlId", "plcId", "id"],
    [/stlck.*(id|no|cd)$/i, /locker.*(id|no|cd)$/i, /fclty.*(id|no)$/i],
  );
}

function lockerName(item) {
  return pick(item, ["stlckNm", "lockerName", "stlckName", "fcltyNm", "name"], [/stlck.*nm/i, /locker.*name/i, /보관함명/]);
}

function sizeKey(value) {
  const text = String(value || "").trim().toLowerCase();
  if (/^(s|sm|01|1|소|소형)$/.test(text) || /소형|small/.test(text)) return "small";
  if (/^(l|lg|xl|03|04|3|4|대|대형)$/.test(text) || /대형|large|extra.?large/.test(text)) return "large";
  if (/^(m|md|02|2|중|중형)$/.test(text) || /중형|medium|middle/.test(text)) return "medium";
  return null;
}

const SIZE_FIELD_KEYS = [
  "stlckSz", "stlckSzCd", "stlckSzNm", "lockerSize", "size", "sz", "szCd", "szNm",
  "sizeCd", "sizeNm", "stlckKnd", "stlckKndCd", "kndCd", "kind", "stlckType", "typeCd",
];
const SIZE_FIELD_PATTERNS = [/sz(cd|nm)?$/i, /size(cd|nm)?$/i, /knd(cd|nm)?$/i, /크기/, /규격/, /종류/];

function availabilityFromRealtime(rows) {
  const available = { small: null, medium: null, large: null };
  let totalAvailable = null;
  let updatedAt = null;
  for (const row of rows) {
    updatedAt = updatedAt || pick(row, ["totDt", "tot_dt", "baseDt", "stdDt"], [/tot.*dt/i, /기준.*일시/]);
    const direct = {
      small: pickNumber(
        row,
        ["usePsbltySmlszStlckCnt", "smlUsePsblCnt", "smallUsePsblCnt", "smlAvblCnt", "smallAvailable", "sUsePsblCnt", "usePsblSmlCnt", "smlPsblCnt", "smlRmndCnt", "smlEmptyCnt", "smlVacCnt", "smlSzUsePsblCnt", "smlStlckUsePsblCnt"],
        [/(sml|small).*(use|avbl|psbl|able|remain|empty|vac)/i, /(use|avbl|psbl|able|remain|empty|vac).*(sml|small)/i, /소형.*(사용.*가능|잔여|빈)/],
      ),
      medium: pickNumber(
        row,
        ["usePsbltyMdmszStlckCnt", "midUsePsblCnt", "mediumUsePsblCnt", "midAvblCnt", "mediumAvailable", "mUsePsblCnt", "usePsblMidCnt", "midPsblCnt", "mdmUsePsblCnt", "midRmndCnt", "midEmptyCnt", "midVacCnt", "midSzUsePsblCnt", "midStlckUsePsblCnt"],
        [/(mid|mdm|medium).*(use|avbl|psbl|able|remain|empty|vac)/i, /(use|avbl|psbl|able|remain|empty|vac).*(mid|mdm|medium)/i, /중형.*(사용.*가능|잔여|빈)/],
      ),
      large: pickNumber(
        row,
        ["usePsbltyLrgszStlckCnt", "lrgUsePsblCnt", "largeUsePsblCnt", "lrgAvblCnt", "largeAvailable", "lUsePsblCnt", "usePsblLrgCnt", "lrgPsblCnt", "lrgRmndCnt", "lrgEmptyCnt", "lrgVacCnt", "lrgSzUsePsblCnt", "lrgStlckUsePsblCnt"],
        [/(lrg|large|big).*(use|avbl|psbl|able|remain|empty|vac)/i, /(use|avbl|psbl|able|remain|empty|vac).*(lrg|large|big)/i, /대형.*(사용.*가능|잔여|빈)/],
      ),
    };
    for (const key of Object.keys(available)) {
      if (direct[key] != null) available[key] = (available[key] || 0) + direct[key];
    }
    const kind = sizeKey(pick(row, SIZE_FIELD_KEYS, SIZE_FIELD_PATTERNS));
    const count = pickNumber(
      row,
      ["usePsblCnt", "avblCnt", "availableCnt", "useAbleCnt", "rmndCnt", "psblCnt", "ableCnt", "emptyCnt", "vacCnt", "leftCnt", "restCnt"],
      [/(use|avbl|able|remain|psbl|empty|vac).*cnt/i, /사용.*가능.*수/, /잔여/, /빈.*칸/],
    );
    if (kind && count != null && direct[kind] == null) available[kind] = (available[kind] || 0) + count;
    const rowTotal = pickNumber(
      row,
      ["totUsePsblCnt", "totalAvailable", "usePsblTotCnt", "totPsblCnt", "psblTotCnt", "allUsePsblCnt", "totAvblCnt", "totRmndCnt"],
      [/(tot|all|sum).*(use|avbl|psbl|able|remain|empty)/i, /(use|avbl|psbl|able|remain|empty).*(tot|all|sum)/i, /전체.*사용.*가능/],
    );
    if (rowTotal != null) totalAvailable = (totalAvailable || 0) + rowTotal;
  }
  const known = Object.values(available).filter((value) => value != null);
  if (totalAvailable == null && known.length) totalAvailable = known.reduce((sum, value) => sum + value, 0);
  return { available, totalAvailable, updatedAt };
}

function detailSummary(rows) {
  const sizes = new Set();
  const fees = [];
  const extraFees = [];
  const payments = [];
  const useMethods = [];
  const restricted = [];
  const dimensions = [];
  const pushUnique = (list, value) => { if (value && !list.includes(value)) list.push(value); };
  for (const row of rows) {
    // 실제 detail 필드: stlckKndNm(종류), utztnCrgExpln(이용요금 설명),
    // addCrgExpln/addCrgUnitHr(추가요금 설명/단위시간), stlmMnsNm(결제수단명),
    // useMthdExpln(이용방법 설명), kpngLmtCmdtyExpln(보관제한물품 설명),
    // stlckWdthLenExpln/stlckHgtExpln/stlckDpthExpln(너비/높이/깊이 설명)
    const size = pick(row, ["stlckKndNm", ...SIZE_FIELD_KEYS], SIZE_FIELD_PATTERNS);
    if (size) sizes.add(size);
    pushUnique(fees, pick(row, ["utztnCrgExpln", "feeExpln", "feeDesc", "useFee", "utlFare", "fee", "fare", "useAmt", "feeAmt", "fareAmt", "bscFee", "basicFee", "useFeeAmt", "chrge", "chrgAmt", "amt", "price", "prc"],
      [/fee.*(expln|desc)/i, /^(use|bsc|basic|std)?(fee|fare|amt|chrge|chrg)/i, /요금.*설명/, /이용.*요금/, /사용.*요금/]));
    const extra = pick(row, ["addCrgExpln", "addFeeExpln", "addFeeDesc", "extraFee", "addFee", "addAmt", "adtnAmt", "adtnFee", "extraAmt", "ovrFee", "excdFee", "addChrge"],
      [/(add|adtn|extra|ovr|excd).*(fee|amt|fare|chrge|chrg)/i, /추가.*요금/, /연장.*요금/, /초과.*요금/]);
    const extraUnit = formatDurationUnit(row.addCrgUnitHr);
    const extraText = extra ? normalizeEmbeddedTimes(extra) : null;
    pushUnique(extraFees, extraText ? (extraUnit && !extraText.includes(extraUnit) && !/(시간|분)당/.test(extraText) ? `${extraText} (${extraUnit} 단위)` : extraText) : null);
    pushUnique(payments, pick(row, ["stlmMnsNm", "payMthd", "paymentMethod", "payMethod", "stlmMthd", "payMthdNm", "stlmMthdNm", "payCd", "stlmCd", "payType", "stlmType"],
      [/(pay|stlm).*(mthd|mns|method|cd|nm|type)/i, /결제.*수단/, /결제.*방법/]));
    pushUnique(useMethods, clean(row.useMthdExpln));
    pushUnique(restricted, clean(row.kpngLmtCmdtyExpln));
    const dim = [clean(row.stlckWdthLenExpln), clean(row.stlckHgtExpln), clean(row.stlckDpthExpln)].filter(Boolean).join(" × ");
    pushUnique(dimensions, dim || null);
  }
  return {
    sizes: [...sizes],
    feeDescription: fees.join(" · ") || null,
    extraFeeDescription: extraFees.join(" · ") || null,
    paymentMethod: payments.join(" · ") || null,
    useMethod: useMethods.join(" · ") || null,
    restrictedItems: restricted.join(" · ") || null,
    dimensions: dimensions.join(" · ") || null,
  };
}

function formatTime(value) {
  const text = clean(value);
  if (!text) return null;
  // 공공데이터 운영시간은 050000(HHMMSS)·0500(HHMM)·05:00 등 형식이 섞여 온다.
  const colon = text.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (colon) return `${colon[1].padStart(2, "0")}:${colon[2]}`;
  const digits = text.replace(/[^0-9]/g, "");
  if (/^\d{3,4}$/.test(digits)) {
    const padded = digits.padStart(4, "0");
    return `${padded.slice(0, 2)}:${padded.slice(2)}`;
  }
  if (/^\d{5,6}$/.test(digits)) {
    const padded = digits.padStart(6, "0");
    return `${padded.slice(0, 2)}:${padded.slice(2, 4)}`;
  }
  return text;
}

// addCrgUnitHr 같은 단위시간(010000=1시간, 003000=30분)을 사람이 읽는 길이로 바꾼다.
function formatDurationUnit(value) {
  const text = clean(value);
  if (!text) return null;
  const digits = text.replace(/[^0-9]/g, "");
  if (/^\d{5,6}$/.test(digits) && digits === text) {
    const padded = digits.padStart(6, "0");
    const hours = Number(padded.slice(0, 2));
    const minutes = Number(padded.slice(2, 4));
    if (hours && minutes) return `${hours}시간 ${minutes}분`;
    if (hours) return `${hours}시간`;
    if (minutes) return `${minutes}분`;
    return null;
  }
  if (/^\d+$/.test(text)) return `${Number(text)}시간`;
  return text;
}

// 설명 문구 안에 박힌 (010000)·050000 같은 원본 시간 표기를 정리한다.
function normalizeEmbeddedTimes(text) {
  return text
    .replace(/\((\d{5,6})\)/g, (match, digits) => {
      const unit = formatDurationUnit(digits);
      return unit ? `(${unit})` : match;
    })
    .replace(/(?<![0-9])(\d{2})(\d{2})(\d{2})(?![0-9])/g, "$1:$2");
}

function timeRange(begin, end) {
  const b = formatTime(begin);
  const e = formatTime(end);
  if (b && e) return `${b}–${e}`;
  return b || e || null;
}

function normalizeInfo(item, realtimeRows, detailRows) {
  // 실제 info 필드: stlckRprsPstnNm(대표위치명), stlckDtlPstnNm(상세위치명),
  // fcltRoadNmAddr/fcltLotnoAddr(시설 도로명/지번 주소), lat/lot(위도/경도),
  // stlckCnt(보관함 수), wkdy/sat/lhldyOperBgngTm·EndTm(평일/토/공휴일 운영시간),
  // freeUtztnHr(무료이용시간), mngInstNm(관리기관명), custCntrTelno(고객센터 전화)
  const name = pick(item, ["stlckRprsPstnNm"]) || lockerName(item);
  const placeName = pick(item, ["instlPlcNm", "plcNm", "placeName", "locNm", "stnNm", "stationName"], [/instl.*plc.*nm/i, /place.*name/i, /설치.*장소/, /위치명/, /역명/]);
  const address = pick(item, ["fcltRoadNmAddr", "fcltLotnoAddr", "roadNmAddr", "rnAddr", "addr", "address", "lotnoAddr", "jibunAddr"], [/road.*addr/i, /rn.*addr/i, /도로명.*주소/, /주소/]);
  const detailLocation = pick(item, ["stlckDtlPstnNm", "dtlLoc", "detailLocation", "instlLoc", "locExpln"], [/dtl.*(loc|pstn)/i, /상세.*위치/, /설치.*위치/]);
  const latitude = pickNumber(item, ["lat", "latitude", "ycrd", "yCrdnt"], [/^lat/i, /latitude/i, /위도/]);
  const longitude = pickNumber(item, ["lot", "lng", "lon", "longitude", "xcrd", "xCrdnt"], [/^lot$/i, /^lng$/i, /^lon/i, /longitude/i, /경도/]);
  const operatingHours = {
    weekday: timeRange(item.wkdyOperBgngTm, item.wkdyOperEndTm),
    saturday: timeRange(item.satOperBgngTm, item.satOperEndTm),
    holiday: timeRange(item.lhldyOperBgngTm, item.lhldyOperEndTm),
  };
  const hoursParts = [
    operatingHours.weekday ? `평일 ${operatingHours.weekday}` : null,
    operatingHours.saturday && operatingHours.saturday !== operatingHours.weekday ? `토 ${operatingHours.saturday}` : null,
    operatingHours.holiday && operatingHours.holiday !== operatingHours.weekday ? `공휴일 ${operatingHours.holiday}` : null,
  ].filter(Boolean);
  const fallbackHours = pick(item, ["operHr", "oprtHr", "useHr", "operatingHours", "hours"], [/oper.*hr/i, /oprt.*hr/i, /운영.*시간/, /이용.*시간/]);
  const hours = hoursParts.join(" · ") || (fallbackHours ? normalizeEmbeddedTimes(fallbackHours) : null);
  const totalCount = pickNumber(item, ["stlckCnt", "totCnt", "totalCount", "lockerCount"], [/tot.*cnt/i, /total.*count/i, /전체.*수/, /총.*수량/]);
  const realtime = availabilityFromRealtime(realtimeRows);
  const detail = detailSummary(detailRows);
  return {
    id: lockerId(item), name, placeName, address, detailLocation,
    latitude, longitude, hours, operatingHours,
    freeUseHours: clean(item.freeUtztnHr),
    managingInstitution: clean(item.mngInstNm),
    customerCenterTel: clean(item.custCntrTelno),
    totalCount,
    available: realtime.available, totalAvailable: realtime.totalAvailable,
    updatedAt: realtime.updatedAt, ...detail,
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

// ID 조인이 비면 보관함명으로 한 번 더 조인한다(오퍼레이션마다 ID 필드명이 다를 수 있다).
function groupByName(items) {
  const grouped = new Map();
  for (const item of items) {
    const name = lockerName(item);
    if (!name) continue;
    const key = name.replace(/\s+/g, "").toLowerCase();
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(item);
  }
  return grouped;
}

function rowsFor(item, byId, byName) {
  const id = lockerId(item);
  const byIdRows = id ? byId.get(id) : null;
  if (byIdRows && byIdRows.length) return byIdRows;
  const name = lockerName(item);
  if (!name) return [];
  return byName.get(name.replace(/\s+/g, "").toLowerCase()) || [];
}

function matchesQuery(locker, query) {
  if (!query) return true;
  const haystack = [locker.name, locker.placeName, locker.address, locker.detailLocation]
    .filter(Boolean).join(" ").toLowerCase().replace(/\s+/g, "");
  const needle = query.toLowerCase().replace(/\s+/g, "");
  return haystack.includes(needle);
}

export async function onRequestGet({ request, env }) {
  if (!env.DATA_GO_KR_SERVICE_KEY) {
    return json(
      {
        error: "DATA_GO_KR_SERVICE_KEY_NOT_CONFIGURED",
        message: "공공데이터포털 인증키가 아직 설정되지 않았어요. Cloudflare 환경변수 DATA_GO_KR_SERVICE_KEY를 설정하면 실시간 빈칸을 불러올 수 있어요.",
        items: [],
      },
      503,
      { "Cache-Control": "no-store" },
    );
  }

  const url = new URL(request.url);
  const query = clean(url.searchParams.get("q")) || "";
  const stdgCd = resolveStdgCd(query, clean(url.searchParams.get("stdgCd")) || "");

  const settled = await Promise.allSettled([
    fetchOperationSafe(env, OPERATIONS.info, stdgCd),
    fetchOperationSafe(env, OPERATIONS.detail, stdgCd),
    fetchOperationSafe(env, OPERATIONS.realtime, stdgCd),
  ]);
  const names = [OPERATIONS.info, OPERATIONS.detail, OPERATIONS.realtime];
  const warnings = [];
  const [infoItems, detailItems, realtimeItems] = settled.map((result, i) => {
    if (result.status === "fulfilled") return result.value;
    const e = result.reason;
    warnings.push(e instanceof UpstreamError ? e.toJSON() : { operation: names[i], status: null, resultCode: null, resultMsg: null, kind: "unknown" });
    return [];
  });

  if (warnings.length === settled.length) {
    return json(
      {
        error: "LOCKER_API_UNAVAILABLE",
        message: "공공데이터 보관함 정보를 지금 불러오지 못했어요. 잠시 뒤 다시 검색해 주세요.",
        upstream: warnings,
        items: [],
      },
      502,
      { "Cache-Control": "no-store" },
    );
  }

  const detailById = groupById(detailItems);
  const realtimeById = groupById(realtimeItems);
  const detailByName = groupByName(detailItems);
  const realtimeByName = groupByName(realtimeItems);
  const baseItems = infoItems.length
    ? infoItems
    : [...new Map([...realtimeItems, ...detailItems].map((item) => [lockerId(item), item])).values()]
        .filter((item) => lockerId(item));
  const joined = baseItems.map((item) => ({
    item,
    realtimeRows: rowsFor(item, realtimeById, realtimeByName),
    detailRows: rowsFor(item, detailById, detailByName),
  }));
  const lockers = joined
    .map(({ item, realtimeRows, detailRows }) => normalizeInfo(item, realtimeRows, detailRows))
    .filter((locker) => matchesQuery(locker, query))
    .sort((a, b) => String(a.placeName || a.name || "").localeCompare(String(b.placeName || b.name || ""), "ko"));

  const body = {
    source: "공공데이터포털 공영 물품보관함 현황 실시간 정보",
    query,
    total: lockers.length,
    items: lockers.slice(0, MAX_RESULTS),
    truncated: lockers.length > MAX_RESULTS,
    partial: warnings.length > 0,
    warnings,
  };
  return json(body);
}
