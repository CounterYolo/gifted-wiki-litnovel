import { excBoon, xbLine, xbNum } from "./attributes.js";
import { descPH, detail } from "./details-tab.js";
import { AA_TIERS, pathName, splitList, unParts, xpBonusPct } from "./engine.js";
import { $, esc, sgn } from "./helpers.js";
import { curCut, hist, rowCh, srcTxt } from "./history.js";
import { causeRow, markInfo, prog, reEsc2, series, seriesTable } from "./popups.js";
import { LASTS, fill, renderDrawers } from "./render.js";
import { app } from "./state.js";
// AAs and boons (SPEC 7): AAs earned, evolved and slotted (author counting rules), AA tiers, the AA popup; boons, their bonuses and popup.
// when an AA was earned (and how) and, if slotted, when it was last slotted
// an AA that is a 2nd+ evolution of an already-evolved AA counts as newly earned on its own row
export function aaIsSecondEvo(name,cut){ const used=new Set(); let res=false;
  app.LOGROWS.slice(0,cut).forEach(r=>String(r.aa||"").split(/;\s*/).forEach(a=>{ const m=a.match(/^(.+?)\s*\((?:evolved version of|evolved from)\s+(.+?)\)/i); if(!m) return;
    const from=m[2].split(/\s*(?:,|\/|\band\b)\s*/i).map(x=>x.trim().toLowerCase()).filter(Boolean);
    if(m[1].trim()===name&&from.every(f=>used.has(f))) res=true; from.forEach(f=>used.add(f)); })); return res; }
export function aaWhen(name,cut){ const chain=aaIsSecondEvo(name,cut)?[name]:aaLineage(name), H=hist(); let ek=null, as=null;
  for(let k=1;k<=cut&&!ek;k++) String(app.LOGROWS[k-1].aa||"").split(/;\s*/).forEach(a=>{ const n=a.replace(/\s*\(.*$/,"").trim(); if(!ek&&chain.includes(n)){ ek=k; as=n; } });
  let sk=null; for(let k=1;k<=cut;k++){ const on=H[k].advanced.items.some(i=>chain.includes(i[0])), was=H[k-1].advanced.items.some(i=>chain.includes(i[0])); if(on&&!was) sk=k; }
  const slotNow=H[cut].advanced.items.some(i=>i[0]===name);
  const how=ek?srcTxt(ek):""; const parts=[];
  if(ek) parts.push(`Earned Ch. ${rowCh(ek)}${as!==name?` as ${as}`:""}${how?`: ${how}`:""}`);
  if(slotNow&&sk) parts.push(`Slotted Ch. ${rowCh(sk)}`);
  return parts; }
// tier shown in AA Info: the Details tab first; otherwise from what earned it —
// a basic path at X = T1, an advanced path at V = T2, an elite path at III = T3; otherwise none shown
export function aaTierInfo(name,cut){ const d=aaTierFromDetails(name); if(d) return d;
  let src=null; for(let k=1;k<=cut&&!src;k++) if(String(app.LOGROWS[k-1].aa||"").split(/;\s*/).some(a=>a.replace(/\s*\(.*$/,"").trim()===name)) src=srcTxt(k);
  const m=String(src||"").match(/^(Path of .+?)\s+(?:[IVX]+\s+through\s+)?([IVX]+)$/); if(!m) return null;
  const t=(hist()[cut].ptypes||{})[m[1]]||(hist()[cut].ptypes||{})[m[1].replace(/^Path of /,"")];
  return t==="B"&&m[2]==="X"?1:t==="A"&&m[2]==="V"?2:t==="E"&&m[2]==="III"?3:null; }
// AA's earned (per the author): every AA in the Unlocked AA's column counts once, except an evolved version of
// an AA that hadn't evolved before (it replaces that AA, so it adds nothing new). A 2nd+ AA evolved from an AA that
// already evolved earlier (e.g. Sleight of Hand from Stealth after Invisible Presence) counts as a new AA too.
// the Unlocked AA's column can list several, split by ";" or "," (a comma inside brackets stays: "(evolved from A, B)")
export const splitAAs=v=>String(v||"").split(/\s*[;,]\s*(?![^()]*\))/);
export function aaEarnedList(cut){ const used=new Set(), out=[];
  app.LOGROWS.slice(0,cut).forEach((r,i)=>splitAAs(r.aa).forEach(a=>{ if(!a.trim()) return; const nm=a.replace(/\s*\(.*$/,"").trim();
    const m=a.match(/\((?:evolved version of|evolved from)\s+(.+?)\)/i); if(!m){ out.push({k:i+1,n:nm}); return; }
    const from=m[1].split(/\s*(?:,|\/|\band\b)\s*/i).map(x=>x.trim().toLowerCase()).filter(Boolean);
    if(from.every(f=>used.has(f))) out.push({k:i+1,n:nm,second:true}); from.forEach(f=>used.add(f)); }));
  return out; }
export function aaEarnedCount(cut){ return aaEarnedList(cut).length; }
// AA evolutions up to this point, from "X (evolved version of Y)" in the Unlocked AA's column; oldest first
export function aaEvolved(cut){ const out=[]; app.LOGROWS.slice(0,cut).forEach((r,i)=>splitAAs(r.aa).forEach(a=>{ const m=a.match(/^(.+?)\s*\((?:evolved version of|evolved from)\s+(.+?)\)/i); if(m) out.push({from:m[2].trim(),to:m[1].trim(),k:i+1}); })); return out; }
// the evolutions that count: only the first from each AA (the author's rule: a second evolution of the same AA, e.g. Stealth → Third Hand
// after Stealth → Invisible Presence, is not counted as an evolution; it still counts as a new AA earned)
export function aaEvolvedCounted(cut){ const seen=new Set(); return aaEvolved(cut).filter(e=>{ const f=e.from.toLowerCase(); if(seen.has(f)) return false; seen.add(f); return true; }); }
// boon bonus notes: "includes Child Warrior bonus (+1 Strength, +1 Stamina)"
export function boonBonuses(cut){ const out=[];
  app.LOGROWS.slice(0,cut).forEach((r,i)=>{ const re=/includes (Child Warrior|Child Aether Knight) bonus \(([^)]*)\)/gi; let m;
    while((m=re.exec(r.notes||""))){ const ut=(unParts((String(r.attr||"").match(/Unallocated \+\d+ \(([^)]+)\)/i)||[])[1],0)[0]||[])[0]||"target not stated";
      const items=m[2].split(/,\s*/).map(x=>x.match(/^\+?(\d+)\s+(.+)$/)).filter(Boolean).map(x=>{ const nm=x[2].trim(); return /^unallocated$/i.test(nm)?[nm,+x[1],ut]:[nm,+x[1]]; });
      out.push({k:i+1,ch:r.ch,boon:m[1],src:srcTxt(i+1),items}); } });
  return out; }
// Child Warrior / Child Aether Knight bonus on row k: [{boon,stat,n,target}]
export function boonAt(k){ const r=app.LOGROWS[k-1]; if(!r) return []; const out=[], re=/includes (Child Warrior|Child Aether Knight) bonus \(([^)]*)\)/gi; let m;
  const ut=(unParts((String(r.attr||"").match(/Unallocated \+\d+ \(([^)]+)\)/i)||[])[1],0)[0]||[])[0]||null;
  while((m=re.exec(r.notes||""))) m[2].split(/,\s*/).forEach(x=>{ const y=x.match(/^\+?(\d+)\s+(.+)$/); if(y) out.push({boon:m[1],stat:y[2].trim(),n:+y[1],target:/^unallocated$/i.test(y[2].trim())?ut:null}); });
  return out; }
// how much of a change to <names> on row k came from a boon: [[boon,n]]
export const boonPart=(k,names)=>boonAt(k).filter(b=>names.includes(b.stat)||(b.target&&names.includes(b.target))).map(b=>[b.boon,b.n]);
export const splitNote=(d,parts)=>parts.length?"includes "+parts.map(([b,n])=>`${b} ${sgn(n)}`).join(", "):"";
// AA tiers (see How the numbers work)
export function aaTierFromDetails(n){ const d=typeof detail==="function"&&detail("Advanced Attribute",n), m=d&&String(d.grade).match(/^T(\d+)/i); return m?+m[1]:null; }
export const aaPct=(n,v)=>{ if(!/^(talented|gifted)$/i.test(String(n).trim())) return null; const t=AA_TIERS[String(n).toLowerCase()]||aaTierFromDetails(n); return t&&isFinite(+v)?xpBonusPct(t,+v):null; };
export function aaLineage(name){ const back={}; app.LOGROWS.forEach(r=>String(r.aa||"").split(/;\s*/).forEach(a=>{ const m=a.match(/^(.+?)\s*\((?:evolved version of|evolved from)\s+(.+?)\)/i); if(m) back[m[1].trim()]=m[2].trim(); }));
  const chain=[name]; while(back[chain[0]]) chain.unshift(back[chain[0]]); return chain; }
export function infoAA(name,cut){ const H=hist(), chain=aaIsSecondEvo(name,cut)?[name]:aaLineage(name), D=H[cut];   // a 2nd evolution of the same AA (Third Hand) is its own AA
  // an AA's current entry (slotted or not): the latest name in its lineage he has
  const ent=S=>{ for(let i=chain.length-1;i>=0;i--) if(S.aaVal&&S.aaVal[chain[i]]!=null&&(S.aaEarned||[]).includes(chain[i])) return [chain[i],S.aaVal[chain[i]]]; return null; };
  const cur=ent(D); if(!cur) return '<p class="muted">Not unlocked yet.</p>';
  const curName=cur[0], ci=chain.indexOf(curName), shown=chain.slice(0,ci+1);
  const slottedNow=D.advanced.items.some(x=>x[0]===curName);
  // an AA only has a rating once it has been slotted
  const everSlotted=H.slice(0,cut+1).some(S=>S.advanced.items.some(x=>chain.includes(x[0])));
  const get=S=>{ const x=ent(S); return x&&shown.includes(x[0])?x[1]:null; };
  let firstK=null, evo=[]; for(let k=1;k<=cut;k++){ const a=ent(H[k-1]), b=ent(H[k]);
    if(b&&!a&&firstK==null) firstK=k; if(a&&b&&a[0]!==b[0]) evo.push({k,from:a,to:b}); }
  const capK=app.LOGROWS.slice(0,cut).findIndex(r=>new RegExp(esc(curName)+" has reached maximum capacity","i").test(r.notes||""));
  // when it (or the AA it evolved from) last went into an AA slot, if it is slotted now
  let slotK=null; if(slottedNow) for(let k=1;k<=cut;k++){ const on=H[k].advanced.items.some(i=>chain.includes(i[0])), was=H[k-1].advanced.items.some(i=>chain.includes(i[0])); if(on&&!was) slotK=k; }
  const slotAs=slotK?(H[slotK].advanced.items.find(i=>chain.includes(i[0]))||[curName])[0]:null;
  const slotHTML=slotK?`<dt>Slotted</dt><dd>Ch. ${rowCh(slotK)}${slotAs!==curName?` as ${esc(slotAs)}`:""}</dd>`:"";
  const tierTxt=n=>{ const t=AA_TIERS[n.toLowerCase()]||aaTierFromDetails(n); return t?`T${t}`:"tier unknown"; };
  return `<div class="ifhead"><b>${esc(curName)}</b> <span class="aatag">${tierTxt(curName)} AA</span>${slottedNow?`<span class="num">${xbNum(curName,+cur[1],excBoon(cut))}</span>`:""}</div>
${descPH("Advanced Attribute",curName)}
    <dl class="ifdl">
      <dt>Unlocked</dt><dd>Ch. ${rowCh(firstK)} as ${esc(chain[0])} (${tierTxt(chain[0])}): ${esc(srcTxt(causeRow(firstK,new RegExp(reEsc2(chain[0]),"i"))))}</dd>
      ${slotK&&(!evo.length||slotK<=evo[0].k)?slotHTML:""}
      ${evo.map(e=>`<dt>Evolved</dt><dd>Ch. ${rowCh(e.k)}: ${esc(e.from[0])} (${tierTxt(e.from[0])}) → ${esc(e.to[0])} (${tierTxt(e.to[0])}): ${esc(srcTxt(causeRow(e.k,new RegExp(reEsc2(e.to[0]),"i"))))}</dd>`).join("")}
      ${slotK&&evo.length&&slotK>evo[0].k?slotHTML:""}
      ${slottedNow?xbLine(curName,+cur[1],excBoon(cut)):""}
      ${/^gifted$/i.test(curName)?`<dt>Cap</dt><dd>250 until the Basic Class Path is completed</dd>`:capK>=0?`<dt>Cap</dt><dd>${cur[1]} (reached in Ch. ${app.LOGROWS[capK].ch})</dd>`:""}
    </dl>${prog(seriesTable(series(get,cut,shown,everSlotted?100:null)))}`; }
// extra lines for boons that act on something: Favoured Completionist names the dormant path whose steps it keeps; Realm Paragon its current bonus
export function boonExtra(name,cut){
  if(/^favoured completionist$/i.test(name)){ let pn=null; for(let k=1;k<=cut;k++) splitList(app.LOGROWS[k-1].status).forEach(x=>{ const m=String(x).match(/^unslotted\s*\(steps kept\):?\s*(.+)$/i), p=m&&pathName(m[1].trim()); if(p) pn=p.name; });
    return pn?`<dt>Path</dt><dd>Path of ${esc(pn)}</dd>`:""; }
  if(/^realm paragon$/i.test(name)){ const b=excBoon(cut); return b&&b.amt?`<dt>Current bonus</dt><dd>+${b.amt}: ${b.pct}% of ${esc(b.gname)} ${b.gval} (rounded down)</dd>`:""; }
  return ""; }
export function infoBoon(name,cut){ const H=hist(), line=["Child Warrior","Child Aether Knight"], inLine=line.includes(name);
  const ev=[]; for(let k=1;k<=cut;k++){ const a=new Set(H[k-1].boons), b=H[k].boons; b.filter(x=>!a.has(x)).forEach(x=>ev.push({k,boon:x,note:app.LOGROWS[k-1].notes||""})); }
  const mine=ev.filter(e=>inLine?line.includes(e.boon):e.boon===name);
  const bb=boonBonuses(cut).filter(b=>inLine?line.includes(b.boon):b.boon===name);
  const tot={}; bb.forEach(b=>b.items.forEach(([s,n,t])=>{ const key=/unallocated/i.test(s)&&t?t:s;   /* unallocated bonus points count toward the attribute they went to */ tot[key]=(tot[key]||0)+n; }));
  const all=Object.values(tot).reduce((a,b)=>a+b,0);
  return `<div class="ifhead"><b>${esc(name)}</b></div>${descPH("Boon",name)}
    <dl class="ifdl">${mine.map(e=>`<dt>${e.k===mine[0].k?"Gained":"Upgraded"}</dt><dd>Ch. ${rowCh(e.k)}: <b>${esc(e.boon)}</b> (${esc(srcTxt(e.k))})</dd>`).join("")}${boonExtra(name,cut)}</dl>
    ${bb.length?`<p><b>Bonus stats so far: ${all}</b>. ${Object.entries(tot).map(([s,n])=>`${esc(s)} ${sgn(n)}`).join(", ")}</p>
    ${prog(`<table class="iftab"><thead><tr><th>Ch.</th><th>Boon</th><th>Path tier</th><th>Bonus</th></tr></thead><tbody>${bb.map(b=>
      `<tr><td>${b.ch}</td><td>${esc(b.boon.replace("Child ",""))}</td><td>${esc(b.src)}</td><td>${b.items.map(([s,n,t])=>`${sgn(n)} ${esc(s)}${t?` (${esc(t)})`:""}`).join(", ")}</td></tr>`).join("")}</tbody></table>`)}`:inLine?'<p class="muted">No bonus stats yet.</p>':""}`; }

// the AA Info drawer (SPEC 7.3): tabs Slotted, Evolved, Available under one Earned / Slotted-or-Evolved header
export let AATAB="available";
export function renderAAInfo(S){
  const slotted=new Set(S.advanced.items.map(i=>i[0]));
  // Slotted: in an AA slot now; Evolved: AA's that turned into another one; Available: earned but not slotted
  const evo=aaEvolvedCounted(curCut());
  const cutA=curCut(), when=n=>aaWhen(n,cutA), tg=n=>{ const t=aaTierInfo(n,cutA); return t?`<span class="aatier">T${t}</span>`:""; }, tt=n=>{ const t=aaTierInfo(n,cutA); return t?`: <i class="aat">T${t}</i>`:""; };
  const ag={slotted:S.advanced.items.map(i=>({n:i[0],key:i[0],line:when(i[0])})),evolved:evo.map(e=>({n:e.from,key:e.to,firstK:(()=>{ for(let k=1;k<=cutA;k++) if(String(app.LOGROWS[k-1].aa||"").split(/;\s*/).some(a=>a.replace(/\s*\(.*$/,"").trim()===e.from)) return k; return null; })(),sub:`Ch. ${rowCh(e.k)}${srcTxt(e.k)?": "+srcTxt(e.k):""}`,to:e.to})),available:S.aaEarned.filter(n=>!slotted.has(n)).map(n=>({n,key:n,line:when(n)}))};
  const atabs=$("aaTabs"); if(atabs) atabs.hidden=!S.aaEarned.length;
  // unique AA's obtained: every AA in the Unlocked AA's column counts once, except one marked as an evolved version
  // of others (it replaces them, so it adds nothing new; several merging into one still count as their originals)
  const uniq=aaEarnedCount(cutA);
  const ue=$("aaUniq"); if(ue) ue.textContent=S.aaEarned.length?`(${uniq})`:"";
  document.querySelectorAll("#aaTabs button").forEach(b=>{ b.querySelector("i").textContent=ag[b.dataset.t].length; b.setAttribute("aria-pressed",b.dataset.t===AATAB?"true":"false"); });
  // two chapter columns under a header, like Skill Seeds: Earned, then Slotted / Evolved (Available leaves the 2nd empty)
  const chOf=t=>((String(t||"").match(/Ch\. (\d+)/)||[])[1]||"");
  const aaRow=x=>{ if(AATAB==="evolved") return {n:x.to,key:x.key,a:x.firstK?rowCh(x.firstK):"",b:chOf(x.sub)};
    const a=chOf(x.line&&x.line[0]); return {n:x.n,key:x.key,a,b:AATAB==="slotted"?(chOf(x.line&&x.line[1])||a):""}; };
  fill("aaList","aaCount",ag[AATAB],x=>{ const r=aaRow(x); return `<li><span data-aa="${esc(r.key)}">${esc(r.n)}${tg(r.n)}</span><span class="sub seedchs"><span>${r.a?`Ch. ${r.a}`:""}</span><span>${r.b?`Ch. ${r.b}`:""}</span></span></li>`; });
  if(ag[AATAB].length) $("aaList").insertAdjacentHTML("afterbegin",`<li class="seedhead"><span></span><span class="seedchs"><span>Earned</span><span>${AATAB==="slotted"?"Slotted":AATAB==="evolved"?"Evolved":""}</span></span></li>`);
}

// start-up: run by main.js once every part is loaded, in the original order (was part of render.js start-up)
export function init(){
  (function(){ try{ const v=localStorage.getItem("aaTab"); if(["slotted","evolved","available"].includes(v)) AATAB=v; }catch(e){} })();
  document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("#aaTabs button"); if(!b) return;
    e.preventDefault(); const dd=b.closest("details"); if(dd&&!dd.open) dd.open=true; AATAB=b.dataset.t; try{ localStorage.setItem("aaTab",AATAB); }catch(e){} if(LASTS){ renderDrawers(LASTS); markInfo(); } });
}
