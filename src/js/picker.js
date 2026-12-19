import { markInfo } from "./details.js";
import { computeStatus } from "./engine.js";
import { $, esc, fmtAge, isNum } from "./helpers.js";
import { LOGMODE, SNAPCACHE, ageGroups, chapterSummaryHTML, entryHTML, setLogMode } from "./log.js";
import { alignCols, fitPaths, renderDrawers, renderStats } from "./render.js";
import { MERGE } from "./settings.js";
import { app } from "./state.js";
import { setView } from "./views.js";
// ---------------- picker points ----------------
// Picker: chapter 1 has its in-chapter status screens; every later chapter is one entry, "Ch. N (age)",
// with " status" added when a status screen was shown that chapter.
export const CH1_LABELS=["Ch. 1 (0 mo. gest)","Ch. 1 (4 mo. gest)","Ch. 1 (7 mo. gest)","Ch. 1 (newborn)"];
export function buildPoints(){
  const P=[], rows=app.LOGROWS;
  const lastIdx={}; rows.forEach((r,i)=>{ lastIdx[r.ch]=i; });
  const span=ch=>MERGE.find(s=>ch>=s[0]&&ch<=s[1]);
  // a row holding a later chapter's screen numbers ("Status screen (chapter 65)" on a ch60 row) doesn't make its own chapter a "status" chapter
  const isScreen=r=>{ const m=(r.status||"").match(/(?:^|;)\s*status screen(?:\s*\(chapter (\d+)\))?/i); return !!m&&(!m[1]||+m[1]===r.ch); };
  const ageTxt=cut=>{ let a=null; rows.slice(0,cut).forEach(r=>{ if(isNum(r.age)) a=r.age; });
    return fmtAge(a).replace(/^Age /,"").replace(/^Newborn$/,"newborn").replace(/^Unborn · (\d+) months? before birth$/,"unborn"); };
  // chapter 1: start, each status screen inside the chapter, end of chapter
  if(lastIdx[1]!=null){
    const c1=app.CHAR.gest?[0]:[]; if(app.CHAR.gest) rows.forEach((r,i)=>{ if(r.ch===1&&isScreen(r)&&i!==lastIdx[1]) c1.push(i+1); }); c1.push(lastIdx[1]+1);
    c1.forEach((cut,k)=>P.push({cut,ch:1,last:1,end:k===c1.length-1,label:k===c1.length-1?CH1_LABELS[3]:(CH1_LABELS[k]||`Ch. 1 (${ageTxt(cut)})`)}));
  }
  const chs=Object.keys(lastIdx).map(Number).filter(c=>c!==1).sort((a,b)=>a-b);
  chs.forEach(ch=>{ const s=span(ch);
    if(s&&ch!==Math.max(...chs.filter(c=>c>=s[0]&&c<=s[1]))) return;
    const from=s?s[0]:ch, inCh=rows.filter(r=>r.ch>=from&&r.ch<=ch);
    const cut=lastIdx[ch]+1, ag=ageTxt(cut);
    P.push({cut,ch:from,last:ch,end:true,label:`Ch. ${from!==ch?from+"–"+ch:ch}${ag?` (${ag})`:""}${inCh.some(isScreen)?" status":""}`}); });
  return P.sort((a,b)=>a.cut-b.cut);
}
export const sel=$("point");
export function render(i){
  const P=app.POINTS[i]; if(!P) return; sel.value=i;
  const S=computeStatus(app.LOGROWS,P.cut); app.CUR_PT=S.ptypes;
  $("notice").hidden=true; $("since").hidden=true; $("stats").hidden=false;
  renderStats(S); renderDrawers(S); fitPaths(); layoutSbars(); markInfo();
  $("logLead").textContent=`Everything up to this point, newest first. Later entries are hidden to avoid spoilers.`;
  const upto=app.LOGROWS.slice(0,P.cut);
  const chs=[...new Set(upto.map(e=>e.ch))].sort((x,y)=>y-x);
  const summary=LOGMODE==="summary";
  if(LOGMODE==="age"){ const AG=ageGroups(upto);
    // an age band runs from its first chapter with entries up to the chapter before the next band starts
    AG.forEach((g,i)=>{ g.c0=upto[g.first].ch; g.c1=i<AG.length-1?upto[AG[i+1].first].ch-1:upto[g.last-1].ch; });
    $("history").innerHTML=AG.reverse().map(g=>{
      const es=upto.slice(g.first,g.last), chs=[...new Set(es.map(e=>e.ch))], c0=g.c0, c1=g.c1, chTxt=c0!==c1?`Ch. ${c0}–${c1}`:`Ch. ${c0}`, nCh=c1-c0+1;
      return `<details class="agegrp"><summary><span class="ch">${esc(g.label)} <span class="chage">(${chTxt})</span></span><span class="age">${nCh} chapter${nCh>1?"s":""} (${chs.length} with entries) · ${es.length} entr${es.length>1?"ies":"y"}</span></summary>
      ${chapterSummaryHTML(g.first,g.last,es)}</details>`; }).join(""); return; }
  $("history").innerHTML=chs.map((x,k)=>{
    const es=upto.filter(e=>e.ch===x);
    const agl=[...new Set(es.filter(e=>isNum(e.age)).map(e=>fmtAge(e.age)))], ages=agl.length>1?agl[0]+" → "+agl[agl.length-1]:(agl[0]||"");
    let body;
    if(summary){ const first=upto.findIndex(e=>e.ch===x), last=first+es.length; body=chapterSummaryHTML(first,last,es); }
    else body=`<ul class="entries">${es.map(entryHTML).join("")}</ul>`;
    return `<details><summary><span class="ch">Chapter ${x}${ages?` <span class="chage">(${esc(ages)})</span>`:""}</span><span class="age">${es.length} entr${es.length>1?"ies":"y"}</span></summary>
      ${body}</details>`}).join("");
}
// Deep link: page.html#ch-120 = Ch. 120 (the status at its end); a chapter inside a merged entry (#ch-8 in Ch. 7–9) opens that entry
export function fromHash(){
  const m=location.hash.match(/^#ch-(\d+)$/);
  if(!m) return app.POINTS.length-1;
  const t=+m[1]; let best=0;
  app.POINTS.forEach((p,i)=>{ if(p.end&&p.ch<=t) best=i; });   // the last chapter entry that starts at or before t
  return best;
}
export function start(rows){
  app.LOGROWS=rows; SNAPCACHE.clear(); app.POINTS=buildPoints();
  sel.innerHTML=app.POINTS.map((p,i)=>`<option value="${i}">${esc(p.label)}</option>`).reverse().join("");
  render(fromHash());
}
// Segmented path bars, laid out in whole pixels for the bar's actual width.
// Tiers big enough to see keep their true share of the path (IX|X at 50% on basic paths, IV|V at 50% on advanced).
// The tiny early tiers share the space before the first true divider that leaves room for them,
// each at least SEG_MIN px and growing steadily toward the next tier, never shrinking.
export const SEG_MIN=8, SEG_GAP=3;
export function layoutSbar(el){
  const W=el.clientWidth; if(!W) return;
  const th=el.dataset.th.split(",").map(Number), n=th.length-1, tot=th[n];
  const t=[]; for(let k=0;k<n;k++) t.push((th[k+1]-th[k])/tot*W);
  const posT=th.map(v=>v/tot*W);
  let w=null, B=n;
  for(let b=0;b<=n;b++){
    if(t.slice(b).some(x=>x<SEG_MIN)) continue;
    const P=b===n?W:posT[b]; if(P<b*SEG_MIN) continue;
    if(b===0){ w=[]; B=0; break; }
    const ex=t.slice(0,b).map(x=>x-t[0]), sx=ex.reduce((a,x)=>a+x,0);
    const s=sx>0?(P-b*SEG_MIN)/sx:0, ww=ex.map(x=>SEG_MIN+s*x);
    if(sx===0) ww.fill(P/b);
    if(b<n && ww[b-1]>t[b]) continue;
    w=ww; B=b; break;
  }
  if(!w){ w=new Array(n).fill(W/n); B=n; }
  // whole-pixel widths inside the ramp: floor, then hand the leftover pixels to the largest (last) tiers
  const edges=[0];
  if(B>0){ const P=Math.round(B===n?W:posT[B]), fl=w.map(Math.floor); let r=P-fl.reduce((a,x)=>a+x,0);
    for(let k=B-1;k>=0&&r>0;k--,r--) fl[k]++; for(let k=0;k<B;k++) edges.push(edges[k]+fl[k]); }
  for(let k=B+1;k<=n;k++) edges.push(k===n?W:Math.round(posT[k]));
  [...el.children].forEach((seg,k)=>{ seg.style.left=edges[k]+"px"; seg.style.width=(edges[k+1]-edges[k]-(k<n-1?SEG_GAP:0))+"px"; });
}
export const sbarRO=typeof ResizeObserver!=="undefined"?new ResizeObserver(es=>es.forEach(e=>layoutSbar(e.target))):null;
export function layoutSbars(){ document.querySelectorAll(".sbar[data-th]").forEach(el=>{ layoutSbar(el); if(sbarRO) sbarRO.observe(el); }); }

// "BMC" checkbox by Body Features: show the Aether Core's capacity in Base Minor Cores (remembered per browser)
// show / hide each section of the third column (all shown by default; remembered per browser)

// "Castable" checkbox by Affinity (remembered per browser; off by default)

// "BWA" checkbox by Affinity: each affinity's Base Weak Affinity value (remembered per browser; on before if "Castable & BWA" was on)

// "XP" checkbox by Advanced Attributes: show Gifted's bonus XP % (remembered per browser)

// Bar style for Active Paths (default "classic"): "full" (whole path, tier separators), "tier" (current tier only), "classic" (toward the next tier's total).
// Works with either a <select id="barMode"> or checkboxes with name="barMode"; remembered per browser.

// start-up: run by main.js once every part is loaded, in the original order
export function init(){
  window.addEventListener("resize",layoutSbars);
  document.querySelectorAll("#drawerShow input[data-d]").forEach(cb=>{ const d=cb.dataset.d, dr=document.querySelector(`details.drawer[data-d=${d}]`); if(!dr) return;
    const key="showD_"+d; let on=true; try{ const v=localStorage.getItem(key); on=v!=="0"; }catch(e){} cb.checked=on;
    const apply=()=>{ dr.hidden=!cb.checked; try{ localStorage.setItem(key,cb.checked?"1":"0"); }catch(e){} };
    cb.addEventListener("change",apply); apply(); });
  (function(){ const cb=$("showBmc"); if(!cb) return; let on=false; try{ on=localStorage.getItem("showBmc")==="1"; }catch(e){}
    const apply=()=>{ $("body").classList.toggle("nobmc",!cb.checked); try{ localStorage.setItem("showBmc",cb.checked?"1":"0"); }catch(e){} };
    cb.checked=on; apply(); cb.addEventListener("change",apply); })();
  (function(){ const cb=$("showCast"); if(!cb) return; let on=false; try{ on=localStorage.getItem("showCast")==="1"; }catch(e){}
    const apply=()=>{ $("affinity").classList.toggle("castable",cb.checked); try{ localStorage.setItem("showCast",cb.checked?"1":"0"); }catch(e){} alignCols(); };
    cb.checked=on; apply(); cb.addEventListener("change",apply); })();
  (function(){ const cb=$("showBwa"); if(!cb) return; let on=false; try{ const v=localStorage.getItem("showBwa"); on=v!=null?v==="1":localStorage.getItem("showCast")==="1"; }catch(e){}
    const apply=()=>{ $("affinity").classList.toggle("bwa",cb.checked); try{ localStorage.setItem("showBwa",cb.checked?"1":"0"); }catch(e){} alignCols(); };
    cb.checked=on; apply(); cb.addEventListener("change",apply); })();
  (function(){ const cb=$("showXp"); if(!cb) return; let on=false; try{ on=localStorage.getItem("showXp")==="1"; }catch(e){}
    const apply=()=>{ $("advanced").classList.toggle("noxp",!cb.checked); try{ localStorage.setItem("showXp",cb.checked?"1":"0"); }catch(e){} };
    cb.checked=on; apply(); cb.addEventListener("change",apply); })();
  (function(){ const MODES=["full","tier","classic"]; let mode="classic";
    try{ const v=localStorage.getItem("barMode"); if(MODES.includes(v)) mode=v; else if(localStorage.getItem("classicBars")==="1") mode="classic"; }catch(e){}
    const sel=$("barMode"), boxes=[...document.querySelectorAll('input[name="barMode"]')];
    const apply=m=>{ mode=m; const el=$("paths"); MODES.forEach(x=>el.classList.toggle("bars-"+x,x===m));
      if(sel) sel.value=m; boxes.forEach(b=>b.checked=b.value===m);
      try{ localStorage.setItem("barMode",m); }catch(e){} layoutSbars(); };
    if(sel) sel.addEventListener("change",()=>apply(sel.value));
    boxes.forEach(b=>b.addEventListener("change",()=>apply(b.checked?b.value:mode)));
    apply(mode); })();
  document.querySelectorAll("#logMode button").forEach(b=>{ b.setAttribute("aria-pressed",b.dataset.m===LOGMODE?"true":"false"); b.addEventListener("click",()=>setLogMode(b.dataset.m)); });
  sel.addEventListener("change",()=>{const i=+sel.value, p=app.POINTS[i];
    if(p.end){ try{history.replaceState(null,"","#ch-"+(p.last??p.ch))}catch(e){} }
    render(i)});
  window.addEventListener("hashchange",()=>{ if(typeof setView==="function") setView(); if(!/^#compare$/.test(location.hash)) render(fromHash()); });
}
