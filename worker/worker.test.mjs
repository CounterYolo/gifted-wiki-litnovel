import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generateKeyPairSync, webcrypto } from "node:crypto";
if (!globalThis.crypto) globalThis.crypto = webcrypto;
const W = await import(new URL("./worker.js", import.meta.url));
const tabs = JSON.parse(readFileSync(process.env.TABS_JSON || (console.log("set TABS_JSON to a sheet export (private; never commit it)"), process.exit(0)), "utf8"));
const kv = new Map(), env = { TRACKER_KV: { get: async k => kv.get(k) ?? null, put: async (k, v) => { kv.set(k, v); } } };
const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
env.GOOGLE_SA_KEY = JSON.stringify({ client_email: "tracker-reader@test", private_key: privateKey.export({ type: "pkcs8", format: "pem" }) });
let googleReads = 0, feed = `<rss><channel><title>Gifted</title><item><title>Chapter 150 - A</title></item><item><title><![CDATA[Chapter 152 - B]]></title></item><item><title>Chapter 151 - C</title></item></channel></rss>`;
const fakeFetch = async (url, opt) => {
  if (url.startsWith("https://oauth2.googleapis.com/token")){ assert.match(opt.body, /assertion=[\w-]+\.[\w-]+\.[\w-]+$/); return new Response(JSON.stringify({ access_token: "tok", expires_in: 3600 })); }
  if (url.startsWith("https://sheets.googleapis.com/")){ googleReads++; assert.equal(opt.headers.authorization, "Bearer tok");
    return new Response(JSON.stringify({ valueRanges: ["Bastian","Kalin","Vana","Details"].map(t => ({ values: tabs[t] })) })); }
  if (url.startsWith("https://www.royalroad.com/")) return new Response(feed);
  throw new Error("unexpected " + url);
};
// Royal Road
assert.equal(W.chapterFromFeed(feed), 152);
assert.equal(await W.checkRoyalRoad(env, fakeFetch), 152);
feed = "<rss>broken</rss>"; assert.equal(await W.checkRoyalRoad(env, fakeFetch), 152, "keeps the last number when the feed fails");
assert.equal(JSON.parse(kv.get("rr")).ok, false);
// sheet: one read, then reused for 30 s, then read again
const t0 = 1_000_000;
await W.getSheet(env, fakeFetch, t0); await W.getSheet(env, fakeFetch, t0 + 29_000); assert.equal(googleReads, 1, "reused within 30 s");
await W.getSheet(env, fakeFetch, t0 + 31_000); assert.equal(googleReads, 2, "read again after 30 s");
// Google failing: last copy, marked stale
const failing = async (u, o) => u.startsWith("https://sheets") ? new Response("no", { status: 429 }) : fakeFetch(u, o);
const st = await W.getSheet(env, failing, t0 + 70_000); assert.equal(st.stale, true); assert.ok(st.tabs.Bastian.length > 100);
// cutting at a chapter
for (const limit of [60, 150, 203]){
  const cut = W.cutSheet(tabs, limit), chCol = 0;
  for (const t of ["Bastian","Kalin","Vana"]){
    assert.ok(cut[t].slice(1).every(r => parseFloat(r[chCol]) <= limit), t + " rows past the limit");
    const want = tabs[t].slice(1).filter(r => /^\d/.test(r[0] || "") && parseFloat(r[0]) <= limit).length;
    assert.equal(cut[t].length - 1, want, t + " every allowed row kept");
  }
  const later = n => cut.Details.slice(1).some(r => r[1] === n);
  console.log(`limit ${limit}: Bastian ${cut.Bastian.length - 1} rows, Details ${cut.Details.length - 1} of ${tabs.Details.length - 1}; Spider Grip v2 ${later("Spider Grip v2")}, Hunting Wolf Style ${later("Hunting Wolf Style")}`);
}
const at150 = W.cutSheet(tabs, 150);
assert.equal(at150.Details.slice(1).some(r => r[1] === "Spider Grip v2"), false, "a Ch. 202 skill's description stays hidden at 150");
assert.equal(W.cutSheet(tabs, 203).Details.slice(1).some(r => r[1] === "Spider Grip v2"), true);
// requests: CORS only for the tracker's origin; status page
const req = (path, origin) => new Request("https://w.example" + path, { headers: origin ? { origin } : {} });
const r1 = await W.default.fetch(req("/data", "https://counteryolo.github.io"), env, {});
assert.equal(r1.headers.get("access-control-allow-origin"), "https://counteryolo.github.io");
const body = await r1.json(); assert.equal(body.access, "free"); assert.equal(body.lastChapter, 152);
assert.ok(body.tabs.Bastian.slice(1).every(r => parseFloat(r[0]) <= 152));
const r2 = await W.default.fetch(req("/data", "https://evil.example"), env, {}); assert.equal(r2.headers.get("access-control-allow-origin"), null);
console.log((await (await W.default.fetch(req("/"), env, {})).text()).trim());
env.RR_OVERRIDE = "140"; assert.equal((await (await W.default.fetch(req("/data", "https://counteryolo.github.io"), env, {})).json()).lastChapter, 140); delete env.RR_OVERRIDE;
console.log("all worker tests passed");
// combined affinities: Poison and Blood only once Water is gained (Ch. 203)
const hasAff = (limit, n) => W.cutSheet(tabs, limit).Details.slice(1).some(r => r[0] === "Affinity" && r[1] === n);
const waterCh = Math.min(...tabs.Bastian.slice(1).filter(r => /Water (\(\w+\) )?Affinity/i.test(r.join(" "))).map(r => parseFloat(r[0])));
console.log("Water affinity first in Ch.", waterCh, "| Poison at", waterCh - 1, hasAff(waterCh - 1, "Poison"), "at", waterCh, hasAff(waterCh, "Poison"), "| Blood at", waterCh, hasAff(waterCh, "Blood"), "| Dream at 150", hasAff(150, "Dream"));
assert.equal(hasAff(waterCh - 1, "Poison"), false); assert.equal(hasAff(waterCh, "Poison"), true);
console.log("combined affinity tests passed");
