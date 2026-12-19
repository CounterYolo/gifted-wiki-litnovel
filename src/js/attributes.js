import { aaTierFromDetails, aaTierInfo } from "./aas.js";
import { isGiftedType, renderCmp } from "./compare.js";
import { descPH } from "./details-tab.js";
import { AA_TIERS, aaOrder, splitList, unParts, xpBonusPct } from "./engine.js";
import { $, esc, row, sgn } from "./helpers.js";
import { curCut, hist } from "./history.js";
import { render } from "./picker.js";
import { closeInfo, prog, series, seriesTable } from "./popups.js";
import { app } from "./state.js";
// Attributes (SPEC 2): basic attributes and slotted AAs on the sheet, the four stat modes, Realm Paragon, held Unallocated.
// one status snapshot after every row: HIST[k] = status after the first k rows
// ---- Path of Exceptionalism boon (author, ~Ch. 180) ----
// "A percentage of your Gifted Attribute applied to all your other Attributes": 20% for completing the path,
// 10% for 400 to 499 steps, 5% for 300 to 399, nothing below 300. It is earned when the path is completed, or when the
// class path is gained (whichever comes first); at the class path the share follows the steps reached by then.
// It is a share of the CURRENT Gifted (or Talented / a variant), rounded down, added to the basic attributes and every
// other AA. The sheet rows stay the base values; the tracker adds the boon. "Path of Exceptionalism" and any path whose
// name contains "Exceptionalism" (lesser variants) count.
export let STATMODE="full";
// Full: "210 (160 + 50)" -- the total, then base + boon in brackets after it (same style as Separated). Consolidated: 210. Separated: "160 (+50)".
// Full: the adjusted total in plain weight, then (value without the boon in bold + boon)
export const xbFull=(v,b)=>xbBox(`(<b class="xbb">${v}</b> + ${b.amt})`,'(<b class="xbb">999</b> + 999)').replace('<span class="xb">',`<span class="xb xbfull" title="Realm Paragon: ${b.pct}% of ${esc(b.gname)} ${b.gval}">`);
export function excBoon(cut){ const H=hist(); if(!H[cut]) return null;
  const locked=c=>!c||/^locked$/i.test(c);
  for(let k=1;k<=cut;k++){ const S=H[k], en=Object.keys(S.psteps||{}).find(n=>/Exceptionalism/i.test(n)); if(!en) continue;
    const done=S.completed.includes(en)&&!(S.closed||[]).includes(en), cls=!locked(S.class)&&locked(H[k-1].class);
    if(!done&&!cls) continue;
    const st=S.psteps[en]||0, pct=done?20:st>=400?10:st>=300?5:0;
    const D=H[cut], gi=(D.advanced.items.find(([n])=>isGiftedType(n))||Object.entries(D.aaVal||{}).find(([n])=>isGiftedType(n)&&(D.aaEarned||[]).includes(n)));
    const g=gi?+gi[1]:0;
    return {pct,k,path:en,steps:st,done,why:done?"completed the path":`class path gained at ${st} steps`,gname:gi?gi[0]:null,gval:g,amt:Math.floor(g*pct/100+1e-9)}; }
  return null; }
// the boon for one attribute (none for Gifted itself): {amt, html} for the current display mode
export function xbFor(name,xb){ if(!xb||!xb.amt||(xb.gname&&name===xb.gname)) return null; return xb; }
// a popup's headline number, the same way as on the sheet: with the boon added in, or shown apart
// with a Gifted boon: the full sum "160 + 50 (20% Gifted) = 210", in either mode
export const xbNum=(name,v,xb)=>{ const b=xbFor(name,xb); if(!b||v==null||!isFinite(+v)) return v;
  return `${v} + ${b.amt} <span class="xbeq">(${b.pct}% ${esc(b.gname)})</span> = ${+v+b.amt}`; };
// the boon after the value; the box is exactly as wide as "(+999)" in the page's font (a hidden copy sets the width)
export const xbBox=(t,w)=>`<span class="xb"><span class="xbw" aria-hidden="true">${w||"(+999)"}</span><span class="xbt">${t}</span></span>`;
// the empty space a row without the boon (Gifted) keeps, as wide as the others' brackets
// Full, a value with no boon (Gifted): shown bold where the other rows' unadjusted value sits, in the same bracket box
export const xbFullPlain=v=>xbBox(`<span class="xbh">(</span><b class="xbb">${esc(v)}</b>`,'(<b class="xbb">999</b> + 999)');
export const xbPad=()=>STATMODE==="full"?xbBox("",'(<b class="xbb">999</b> + 999)'):STATMODE==="official"?xbBox("","(9999)"):xbBox("");
// Official (as the status sheets show it): the value without the boon, then the value with it in brackets: 161 (211)
export const xbOff=(v,b)=>xbBox(`(${+v+b.amt})`,"(9999)").replace('<span class="xb">',`<span class="xb" title="With Realm Paragon: ${b.pct}% of ${esc(b.gname)} ${b.gval}">`);
export const xbHTML=xb=>xbBox(`(+${xb.amt})`).replace('<span class="xb">',`<span class="xb" title="Realm Paragon: ${xb.pct}% of ${esc(xb.gname)} ${xb.gval}">`);
export function xbLine(name,base,xb){ const b=xbFor(name,xb); if(!b) return "";
  return `<dt>Realm Paragon</dt><dd>+${b.amt}: ${b.pct}% of ${esc(b.gname)} ${b.gval} (rounded down)</dd>`; }
export function infoBasic(name,cut){ const H=hist(), get=D=>{ const x=D.basic.find(b=>b[0]===name); return x?x[1]:null; };
  const rows=series(get,cut,[name]), now=get(H[cut]);
  const boon={}; let fromPaths=0, other=0;
  rows.forEach(g=>g.srcs.forEach(([s,d,bp])=>{ const bt=(bp||[]).reduce((a,[b,n])=>{ boon[b]=(boon[b]||0)+n; return a+n; },0);
    if(/^Path of /.test(s)) fromPaths+=d-bt; else other+=d-bt; }));
  const fromBoons=Object.entries(boon), boonTot=fromBoons.reduce((a,[,n])=>a+n,0);
  const parts=[fromPaths?`${sgn(fromPaths)} from paths`:"",boonTot?`${sgn(boonTot)} from boons (${fromBoons.map(([b,n])=>`${esc(b)} ${sgn(n)}`).join(", ")})`:"",other?`${sgn(other)} other`:""].filter(Boolean);
  return `<div class="ifhead"><b>${esc(name)}</b><span class="num">${xbNum(name,now,excBoon(cut))}</span></div>
    ${descPH("Basic Attribute",name)}
    <dl class="ifdl"><dt>Gained so far</dt><dd>${parts.length?parts.join(", "):"nothing yet"}</dd>${xbLine(name,now,excBoon(cut))}</dl>
    ${prog(seriesTable(rows))}`; }
// where each held "Unallocated +N (not yet allocated)" went: each "Allocated +N (X +a, …)" row takes held points that add up to N
// (one held entry of exactly N first, otherwise several that add up to N, otherwise oldest first); {heldRow: {ch, to:[targets]}}
export function heldFates(cut){ const held=[], out={};
  for(let k=1;k<=cut;k++){ const r=app.LOGROWS[k-1];
    splitList(r.attr).forEach(x=>{ const m=x.match(/^(.+?)\s*\+\s*(\d+)\s*(?:\((.+?)\))?$/); if(!m) return; const n=m[1].trim(), v=+m[2], tgt=(m[3]||"").trim();
      if(/^unallocated$/i.test(n)&&/not yet allocated|unallocated for now|held/i.test(tgt)) held.push({k,n:v});
      else if(/^allocated$/i.test(n)){ const to=unParts(tgt,v).map(([t])=>t);
        let pick=held.filter(h=>h.n===v).slice(-1);
        if(!pick.length){ const H2=held; outer: for(let i=0;i<H2.length;i++) for(let j=i+1;j<H2.length;j++){ if(H2[i].n+H2[j].n===v){ pick=[H2[i],H2[j]]; break outer; } for(let q=j+1;q<H2.length;q++) if(H2[i].n+H2[j].n+H2[q].n===v){ pick=[H2[i],H2[j],H2[q]]; break outer; } } }
        if(!pick.length){ let left=v; pick=[]; for(const h of held){ if(left<=0) break; pick.push(h); left-=h.n; } }
        pick.forEach(h=>{ out[h.k]={ch:r.ch,to}; held.splice(held.indexOf(h),1); }); } }); }
  return out; }
// Consolidated stats: the Exceptionalism boon is added into each value. Separated stats: base value, boon shown beside it.
export function setStatMode(m){ STATMODE=m; try{ localStorage.setItem("statMode",m); }catch(e){}
  document.querySelectorAll("#statMode button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.s===m?"true":"false"));
  if(app.LOGROWS.length){ closeInfo(); render(+$("point").value); if(!$("cmp").hidden) renderCmp(); } }

// Basic Attributes and Advanced Attributes on the status sheet (SPEC 2.2, 2.3, 2.6), the Unallocated box, and the How-the-numbers-work lines Realm Paragon replaces
export function renderAttributes(D){
  // with the boon shown apart, rows without it (Gifted) keep the same space so all the values line up
  const XB=excBoon(curCut()), pad=XB&&XB.amt&&STATMODE!=="consolidated"?xbPad():"",
    sv=(k,v)=>{ const b=xbFor(k,XB); if(!b||v==null||!isFinite(+v)) return STATMODE==="full"&&XB&&XB.amt&&v!=null&&v!==""?["",xbFullPlain(v),""]:[v,v==null||v===""?"":pad,""];
      return STATMODE==="separated"?[v,xbHTML(b),""]:STATMODE==="official"?[v,xbOff(v,b),""]:STATMODE==="full"?[+v+b.amt,xbFull(v,b),""]:[+v+b.amt,"",""]; };
  // Unallocated stats earned but not placed yet: shown by the title until a later chapter says where they went
  // "How the numbers work": the Completionist / Exceptionalism lines only until Realm Paragon is gained (the boon's own description covers it after)
  { const rp=(D.boons||[]).includes("Realm Paragon"); document.querySelectorAll("[data-howpre]").forEach(x=>x.hidden=rp); }
  { const u=$("unHeld"); if(u){ u.hidden=!D.unHeld; u.innerHTML=D.unHeld?`<span class="hasinfo" data-info="stat|unheld" tabindex="0" role="button" aria-expanded="false">${D.unHeld} unallocated</span>`:""; } }
  $("basic").innerHTML=D.basic.map(([k,v])=>{ const [a,x,pr]=sv(k,v); return row(k,a,null,x,pr); }).join("");
  $("advCount").textContent=`${D.advanced.items.length}/${D.advanced.slots??"?"}`;
  // Bonus XP, whole percent, rounded down: Gifted = rating ÷ 2.5 (100 → 40%, 233 → 93%);
  // Talented is half as effective = rating ÷ 5 (100 → 20%, 150 → 30%)
  // AA tiers: T1 base +10%, each tier doubles (T2 +20%, T3 +40%...), scaled by rating / 100, rounded down.
  // Talented T2 and Gifted T3 are known; any other AA's tier comes from the Details tab ("T1", "T2"…).
  const advItems=aaOrder(D.advanced.items, n=>AA_TIERS[String(n).trim().toLowerCase()]||aaTierFromDetails(n)||aaTierInfo(n,curCut())||0);
  $("advanced").innerHTML=advItems.length?advItems.map(([k,v0])=>{ const [v,xh,xp]=sv(k,v0), r=row(k,v,null,xh,xp), key=String(k).trim().toLowerCase(), t=AA_TIERS[key]||aaTierFromDetails(k);
    if(!t) return r;
    const r2=r.replace('</span></span><span class="v">',`</span><span class="aatier">T${t} AA</span></span><span class="v">`);
    if(v0===""||v0==null||!isFinite(+v0)) return r2;   // the row's own value (in Full, Gifted's shown value sits in the bracket box)
    // only Talented and Gifted have known percentages; other AA's show none until the story clarifies
    if(key!=="talented"&&key!=="gifted") return r2;
    const pct=xpBonusPct(t,+v0);
    const gx=`<span class="gxp">(+${pct}%)</span>`;
    // Full, Gifted in the bracket box: the note sits just before the value, with the usual gap
    if(r2.includes('<span class="xbh">(</span><b class="xbb">')) return r2.replace('<span class="xbh">(</span><b class="xbb">',`<span class="xbh">(</span><b class="xbb"><span class="gxw">${gx}</span>`);
    return r2.replace('<span class="v">',`<span class="v">${gx}`); }).join(""):'<div class="row empty">Empty</div>';
}

// start-up: run by main.js once every part is loaded, in the original order (was part of details.js start-up)
export function init(){
  try{ const v=localStorage.getItem("statMode"); if(v==="consolidated"||v==="separated"||v==="official") STATMODE=v; }catch(e){}
  document.querySelectorAll("#statMode button").forEach(b=>b.addEventListener("click",()=>setStatMode(b.dataset.s)));
  document.querySelectorAll("#statMode button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.s===STATMODE?"true":"false"));
}
