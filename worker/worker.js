// Cloudflare Worker for the Gifted tracker (SPEC section 11).
// Reads the tracker's Google Sheet privately (through its own Google address), checks the latest Royal Road chapter
// every hour, and sends each reader only the rows they may see. Patreon sign-in comes later (plan chunk G).
//
// Set up in Cloudflare (once):
//   - secret GOOGLE_SA_KEY: the whole downloaded Google key file (JSON)
//   - KV namespace binding TRACKER_KV
//   - cron trigger "0 * * * *" (hourly Royal Road check)
//   - optional text variable RR_OVERRIDE: a chapter number to use instead of the Royal Road feed

const SHEET_ID = "1gzd7jRoDzpaww3hXswxCaZoNXeBKsRHsLPJjdZnG6I0";
const TABS = { Bastian: "A:K", Kalin: "A:K", Vana: "A:K", Details: "A:E" };
const CHAR_TABS = ["Bastian", "Kalin", "Vana"];
const RR_FEED = "https://www.royalroad.com/fiction/syndication/181303";
const ALLOWED_ORIGINS = ["https://counteryolo.github.io"];
const REUSE_MS = 30 * 1000;   // a sheet read is reused for 30 seconds (SPEC 11.4)

// ---------- Google: sign in as the service account, read all tabs in one request ----------
let googleToken = null;   // { token, until }
const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64urlText = s => b64url(new TextEncoder().encode(s));

export async function googleAccessToken(env, fetchFn = fetch, now = Date.now()){
  if (googleToken && googleToken.until > now + 60000) return googleToken.token;
  const key = JSON.parse(env.GOOGLE_SA_KEY);
  const iat = Math.floor(now / 1000);
  const head = b64urlText(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64urlText(JSON.stringify({ iss: key.client_email, scope: "https://www.googleapis.com/auth/spreadsheets.readonly",
    aud: "https://oauth2.googleapis.com/token", iat, exp: iat + 3600 }));
  const der = Uint8Array.from(atob(key.private_key.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "")), c => c.charCodeAt(0));
  const pk = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", pk, new TextEncoder().encode(head + "." + claim));
  const res = await fetchFn("https://oauth2.googleapis.com/token", { method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: "grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=" + head + "." + claim + "." + b64url(sig) });
  if (!res.ok) throw new Error("Google sign-in failed: " + res.status);
  const j = await res.json();
  googleToken = { token: j.access_token, until: now + (j.expires_in || 3600) * 1000 };
  return googleToken.token;
}

export async function readSheet(env, fetchFn = fetch){
  const token = await googleAccessToken(env, fetchFn);
  const q = Object.entries(TABS).map(([t, r]) => "ranges=" + encodeURIComponent(`'${t}'!${r}`)).join("&");
  const res = await fetchFn(`https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values:batchGet?${q}&valueRenderOption=FORMATTED_VALUE`,
    { headers: { authorization: "Bearer " + token } });
  if (!res.ok) throw new Error("Sheet read failed: " + res.status);
  const j = await res.json(), tabs = {};
  Object.keys(TABS).forEach((t, i) => { tabs[t] = (j.valueRanges[i] && j.valueRanges[i].values) || []; });
  return tabs;
}

// the sheet, reused for 30 seconds; the last good copy (kept in KV) if Google fails
let sheetCopy = null;   // { at, tabs }
export async function getSheet(env, fetchFn = fetch, now = Date.now()){
  if (sheetCopy && now - sheetCopy.at < REUSE_MS) return { ...sheetCopy, stale: false };
  try {
    const tabs = await readSheet(env, fetchFn);
    sheetCopy = { at: now, tabs };
    const text = JSON.stringify(tabs);
    const prev = await env.TRACKER_KV.get("sheet-hash");
    const hash = await sha256(text);
    if (prev !== hash){ await env.TRACKER_KV.put("sheet-last", JSON.stringify(sheetCopy)); await env.TRACKER_KV.put("sheet-hash", hash); }   // only when it changed (KV allows few writes a day)
    return { ...sheetCopy, stale: false };
  } catch (e){
    const last = sheetCopy || JSON.parse((await env.TRACKER_KV.get("sheet-last")) || "null");
    if (!last) throw e;
    return { ...last, stale: true, error: String(e.message || e) };
  }
}
async function sha256(text){ return b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))); }

// ---------- Royal Road: the highest chapter number in the feed's item titles (SPEC 11.5) ----------
export function chapterFromFeed(xml){
  let best = null;
  for (const m of xml.matchAll(/<item\b[\s\S]*?<title>([\s\S]*?)<\/title>/gi)){
    const t = m[1].replace(/<!\[CDATA\[|\]\]>/g, ""), c = t.match(/chapter\s+(\d+)/i);
    if (c && (best === null || +c[1] > best)) best = +c[1];
  }
  return best;
}
export async function checkRoyalRoad(env, fetchFn = fetch, now = Date.now()){
  const prev = JSON.parse((await env.TRACKER_KV.get("rr")) || "null");
  try {
    const res = await fetchFn(RR_FEED, { headers: { "user-agent": "Gifted tracker (fan site) chapter check" } });
    if (!res.ok) throw new Error("feed " + res.status);
    const n = chapterFromFeed(await res.text());
    if (n == null) throw new Error("no chapter number in the feed");
    await env.TRACKER_KV.put("rr", JSON.stringify({ n, checkedAt: now, ok: true }));
    return n;
  } catch (e){
    // keep the last known number (SPEC 11.5)
    await env.TRACKER_KV.put("rr", JSON.stringify({ n: prev ? prev.n : null, checkedAt: now, ok: false, error: String(e.message || e) }));
    return prev ? prev.n : null;
  }
}
export async function royalRoadChapter(env){
  if (env.RR_OVERRIDE && /^\d+$/.test(String(env.RR_OVERRIDE).trim())) return { n: +env.RR_OVERRIDE, source: "set by hand" };
  let rr = JSON.parse((await env.TRACKER_KV.get("rr")) || "null");
  if (!rr){ await checkRoyalRoad(env); rr = JSON.parse((await env.TRACKER_KV.get("rr")) || "null"); }   // first run, before the hourly check
  return { n: rr ? rr.n : null, source: "Royal Road feed", checkedAt: rr && rr.checkedAt, ok: rr && rr.ok, error: rr && rr.error };
}

// ---------- cutting the data at a chapter (SPEC 11.6) ----------
const chapterNum = v => { const m = String(v ?? "").trim().match(/^\d+(?:\.\d+)?/); return m ? parseFloat(m[0]) : null; };
export function cutRows(table, limit){
  if (!table.length) return table;
  const head = table[0], chCol = head.findIndex(h => /^chapter/i.test(String(h || "").trim()));
  if (chCol < 0) return [head];
  return [head, ...table.slice(1).filter(r => { const c = chapterNum(r[chCol]); return c != null && c <= limit; })];
}
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function cutDetails(details, keptTables){
  if (!details.length) return details;
  const head = details[0], nameCol = head.findIndex(h => /^name/i.test(String(h || "").trim()));
  if (nameCol < 0) return [head];
  const text = keptTables.flatMap(t => t.slice(1)).map(r => r.join(" \n ")).join(" \n ").toLowerCase();
  return [head, ...details.slice(1).filter(r => {
    const n = String(r[nameCol] || "").trim(); if (!n) return false;
    const names = [n, n.replace(/^path of\s+/i, "")].filter(x => x.length >= 2);
    return names.some(x => new RegExp("(^|[^a-z0-9])" + esc(x.toLowerCase()) + "($|[^a-z0-9])").test(text));
  })];
}
// combined affinities (SPEC 6.3): reached without being named in the rows
const COMBO_AFF = { Dream: ["Shadow", "Life"], Kinetic: ["Wind", "Lightning"], Storm: ["Lightning", "Wind", "Water"], Poison: ["Shadow", "Water"], Blood: ["Life", "Water"] };
export function reachedAffinities(keptTables){
  const text = keptTables.flatMap(t => t.slice(1)).map(r => r.join(" \n ")).join(" \n ");
  const named = new Set([...text.matchAll(/\b([A-Z][a-z]+)\s*(?:\(\w+\)\s*)?Affinity\b/g)].map(m => m[1]));
  const out = new Set();
  for (const [c, parts] of Object.entries(COMBO_AFF)){
    if (parts.every(p => named.has(p))) out.add(c);
    if (named.has(c)) parts.forEach(p => out.add(p));
  }
  return out;
}
export function cutSheet(tabs, limit){
  const out = {};
  for (const t of CHAR_TABS) out[t] = cutRows(tabs[t] || [], limit);
  const kept = CHAR_TABS.map(t => out[t]);
  out.Details = cutDetails(tabs.Details || [], kept);
  // add the Affinity rows of combined affinities (and their parts) the rows reach without naming them
  const reach = reachedAffinities(kept), d = tabs.Details || [];
  if (d.length && reach.size){
    const head = d[0], cat = head.findIndex(h => /^category/i.test(String(h || "").trim())), nm = head.findIndex(h => /^name/i.test(String(h || "").trim()));
    const have = new Set(out.Details.slice(1).map(r => r[nm]));
    out.Details.push(...d.slice(1).filter(r => /^affinity$/i.test(String(r[cat] || "").trim()) && reach.has(String(r[nm] || "").trim()) && !have.has(r[nm])));
  }
  return out;
}

// ---------- who the reader is (Patreon comes in chunk G; until then everyone gets the Royal Road version) ----------
async function readerAccess(request, env){ return { level: "free" }; }

// ---------- requests ----------
function cors(request){
  const o = request.headers.get("origin");
  return o && ALLOWED_ORIGINS.includes(o) ? { "access-control-allow-origin": o, "vary": "origin" } : {};
}
const json = (obj, request, status = 200) => new Response(JSON.stringify(obj), { status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...cors(request) } });

export default {
  async fetch(request, env, ctx){
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers: { ...cors(request), "access-control-allow-headers": "authorization", "access-control-allow-methods": "GET" } });
    if (url.pathname === "/data"){
      const rr = await royalRoadChapter(env);
      if (rr.n == null) return json({ error: "The latest Royal Road chapter isn't known yet." }, request, 503);
      const access = await readerAccess(request, env);
      const limit = access.level === "patron" ? Infinity : rr.n;
      let sheet;
      try { sheet = await getSheet(env); } catch (e){ return json({ error: "The spreadsheet can't be read right now." }, request, 503); }
      return json({ access: access.level, royalRoadChapter: rr.n, lastChapter: limit === Infinity ? null : limit,
        readAt: new Date(sheet.at).toISOString(), stale: sheet.stale, tabs: cutSheet(sheet.tabs, limit) }, request);
    }
    if (url.pathname === "/"){
      const rr = await royalRoadChapter(env);
      const when = rr.checkedAt ? new Date(rr.checkedAt).toISOString() : "never";
      return new Response(`Gifted tracker data service\nLatest Royal Road chapter: ${rr.n ?? "not known yet"} (${rr.source}${rr.source === "Royal Road feed" ? ", checked " + when + (rr.ok === false ? ", last check failed: " + rr.error : "") : ""})\n`,
        { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
    }
    return new Response("Not found", { status: 404 });
  },
  async scheduled(event, env, ctx){ ctx.waitUntil(checkRoyalRoad(env)); },
};
