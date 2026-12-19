import { app } from "./state.js";
import { COMBO_AFF } from "./settings.js";
import { EMBEDDED_DETAILS } from "../data/details.js";
import { $, CORE_TYPES, bmcOf, bwcOf, chip, esc, fmtAge, fmtBmc, row, tierOf } from "./helpers.js";
import { CHARS, RENAME_RE, REWARD_BASES, ROMANS, applyRow, cap, keptRow, newState, pathName, snapshot, splitList, splitVer, unParts, verStatus } from "./engine.js";
import { aaIsSecondEvo, affFor, bmaOf, castableAff, infoAdded, infoLost, infoRift, infoStatList, seedList, tagHTML } from "./render.js";
import { render, sel, start } from "./picker.js";
import { CMP, CMP_CUTS, inCtx, isGiftedType, renderCmp } from "./compare.js";
// ---------------- item details (Popup info / Dropdown info) ----------------
// Everything here is worked out from the Bastian tab rows up to the chosen chapter (no spoilers).
// Descriptions will come from a Details tab later; until then each panel shows a placeholder.
export let INFOMODE="dropdown", INFOFULL=true;

export const prog=html=>INFOFULL?html:"";   // the chapter-by-chapter tables, hidden when "Full breakdown" is off

// one status snapshot after every row: HIST[k] = status after the first k rows
// ---- Path of Exceptionalism boon (author, ~Ch. 180) ----
// "A percentage of your Gifted Attribute applied to all your other Attributes": 20% for completing the path,
// 10% for 400 to 499 steps, 5% for 300 to 399, nothing below 300. It is earned when the path is completed, or when the
// class path is gained (whichever comes first); at the class path the share follows the steps reached by then.
// It is a share of the CURRENT Gifted (or Talented / a variant), rounded down, added to the basic attributes and every
// other AA. The sheet rows stay the base values; the tracker adds the boon. "Path of Exceptionalism" and any path whose
// name contains "Exceptionalism" (lesser variants) count.
export let STATMODE="full";    // default: Full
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
export function hist(){ if(app.HIST&&app.HISTROWS===app.LOGROWS) return app.HIST;
  const S=newState(); app.HIST=[snapshot(S)]; app.LOGROWS.forEach(r=>{ applyRow(S,r); app.HIST.push(snapshot(S)); }); app.HISTROWS=app.LOGROWS; return app.HIST; }
export let CUT_OVERRIDE=null;   // set while building a comparison column's details panel
export const curCut=()=>{ if(CUT_OVERRIDE!=null) return CUT_OVERRIDE; const P=app.POINTS[+sel.value]; return P?P.cut:app.LOGROWS.length; };
export const rowCh=k=>app.LOGROWS[k-1]?.ch;
export const srcTxt=k=>{ const r=app.LOGROWS[k-1]; if(!r) return ""; const t=String(r.text||"").replace(/\s*\((\d+) tiers? earned\)/,""); return /status screen/i.test(r.status||"")&&!t?"status screen":t; };
export const isScreenRow=k=>/(^|;)\s*status screen/i.test(app.LOGROWS[k-1]?.status||"");
export const sgn=n=>(n>0?"+":"")+n.toLocaleString();
// Talented/Gifted bonus in force just before row k
export const bonusAt=k=>{ const B=hist()[k-1], g=B&&B.advanced.items.find(a=>/^(gifted|talented)$/i.test(a[0])); return g?{n:g[0],v:g[1],pct:aaPct(g[0],g[1])||0}:{n:null,v:null,pct:0}; };
export const fmt2=x=>+(+x).toFixed(2);
export const splitTxt=(base,b)=>{ const add=base*b.pct/100, tot=base+add, fl=Math.floor(tot+1e-9);
  return b.pct?`${base} base + ${fmt2(add)} (${esc(b.n)} ${b.v}, +${b.pct}%) = ${fmt2(tot)}${Math.abs(fl-tot)>1e-9?" → "+fl:""}`:`${base} base (no Talented/Gifted bonus yet)`; };
export const BASES=REWARD_BASES;   // one list of usual reward sizes for both the engine and the popups
export const inferBase=(N,pct)=>{ if(!pct) return null; for(const b of BASES) if(b<N&&Math.floor(b*(100+pct)/100+1e-9)===N) return b; return null; };
// an explicit "+N" reward split into the usual base and the Talented/Gifted part
export function rewardSplit(k,path,N){ const b=bonusAt(k);
  if(/Exceptionalism/i.test(path)) return {full:`reward +${N}`,short:""};
  const base=inferBase(N,b.pct);
  if(base!=null){ const add=fmt2(base*b.pct/100); return {full:`reward +${N} = ${splitTxt(base,b)}`,short:`${base} base + ${add} ${b.n}`}; }
  // the sheet's number is the base; Talented/Gifted adds on top of it
  if(b.pct){ const tot=Math.floor(N*(100+b.pct)/100+1e-9); return {full:`reward +${tot} = ${splitTxt(N,b)}`,short:`${N} base + ${tot-N} ${b.n} = ${tot}`,tot}; }
  return {full:`reward +${N} (no Talented/Gifted bonus yet)`,short:""}; }
// steps a "+N" reward really gave: N if it already includes the bonus (it splits into a usual base), else N plus the bonus
export function rewardSteps(k,path,N){ const b=bonusAt(k); if(/Exceptionalism/i.test(path)||!b.pct) return {n:N,bonus:0,bn:b.n};
  const base=inferBase(N,b.pct); if(base!=null) return {n:N,bonus:N-base,bn:b.n};
  const tot=Math.floor(N*(100+b.pct)/100+1e-9); return {n:tot,bonus:tot-N,bn:b.n}; }
// Details tab rows, looked up by Category + Name (+ grade for skills: "Minor / Stealth" -> Minor)
export let DETAILS=new Map();
export function loadDetails(table){ const head=(table[0]||[]).map(h=>String(h).trim().toLowerCase()), m=new Map();
  const ci=re=>head.findIndex(h=>re.test(h)), C=ci(/^category/), N=ci(/^name/), G=ci(/^grade/), D=ci(/^description/), O=ci(/^notes/);
  if(C<0||N<0) return; table.slice(1).forEach(r=>{ const cat=String(r[C]||"").trim().toLowerCase(), name=String(r[N]||"").trim().toLowerCase(); if(!cat||!name) return;
    const g=String(r[G]||"").split("/")[0].trim().toLowerCase(), v={desc:String(r[D]||"").trim(),notes:O>=0?String(r[O]||"").trim():"",grade:String(r[G]||"").trim()};
    m.set(cat+"|"+name+"|"+g,v); if(!m.has(cat+"|"+name)) m.set(cat+"|"+name,v); });
  DETAILS=m; }

// a spell's circle: from its rows, or else from the Details tab ("2 circle", "cantrip")
export const spellCircle=(name,c)=>{ if(c!=null) return c; const d=detail("Spell",name), g=String(d&&d.grade||"");
  const m=g.match(/(\d+)\s*(?:st|nd|rd|th)?\s*circle/i); return m?+m[1]:/cantrip/i.test(g)?0:null; };
export const detail=(cat,name,grade)=>{ const k=cat.toLowerCase()+"|"+String(name).toLowerCase(); return (grade&&DETAILS.get(k+"|"+String(grade).toLowerCase()))||DETAILS.get(k)||null; };
// the description line (italic) and the notes line under it
export const descPH=(cat,name,grade)=>{ const d=detail(cat,name,grade);
  // spells already show their affinity in brackets, so their "alignment: …" note is left out
  const notes=d?(cat==="Spell"?d.notes.replace(/(^|;\s*)alignment:[^;]*/i,"").replace(/^;\s*/,"").trim():d.notes):"";
  return `<p class="ifdesc">${d&&d.desc?`<i>${esc(d.desc)}</i>`:`<i>No description yet.</i>`}</p>${notes?`<p class="ifnotes">${esc(notes)}</p>`:""}`; };
// changes of one number over the rows, grouped by chapter: [{ch, delta, total, srcs:[...]}]
// the row that caused a change: when the change only shows up through a status line (column K) on row k,
// use the row in the same chapter whose own text, rewards or notes mention the item (nearest one, earlier first)
export const ownTxt=r=>[r.text,r.attr,r.other,r.notes,r.aa,r.paths].join(" | ");
export const reEsc2=x=>String(x).replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
// renamed paths ("Renamed: Path of A to Path of B" in Status Changes): the popup of B also covers the rows from when it was called A
export let PATH_AL=null, PATH_ALROWS=null, PATH_H={};
export function pathAliases(n){ if(PATH_ALROWS!==app.LOGROWS){ PATH_AL={}; PATH_H={}; PATH_ALROWS=app.LOGROWS;
    app.LOGROWS.forEach((r,i)=>splitList(r.status).forEach(x=>{ const m=x.match(RENAME_RE), a=m&&pathName(m[1].trim()), b=m&&pathName(m[2].trim());
      if(a&&b) PATH_AL[b.name]={k:i+1,old:[a.name,...((PATH_AL[a.name]||{}).old||[])]}; })); }
  return (PATH_AL[n]||{}).old||[]; }
export const pathRenameRow=n=>{ pathAliases(n); return (PATH_AL[n]||{}).k||null; };
export const pathRe=n=>"(?:"+[n,...pathAliases(n)].map(reEsc2).join("|")+")";
// the history with the old names shown under the new one (only for a renamed path's own popup)
export function pathHist(name){ const al=pathAliases(name), H=hist(); if(!al.length) return H; if(PATH_H[name]&&PATH_H[name].src===H) return PATH_H[name].h;
  const f=x=>al.includes(x)?name:x, ren=o=>{ if(!o) return o; const r={}; for(const k in o) r[f(k)]=o[k]; return r; };
  const h=H.map(D=>({...D,psteps:ren(D.psteps),ptiers:ren(D.ptiers),ptypes:ren(D.ptypes),paths:{...D.paths,items:D.paths.items.map(x=>[f(x[0]),...x.slice(1)])},dormant:D.dormant.map(f),available:D.available.map(f),completed:(D.completed||[]).map(f)}));
  PATH_H[name]={src:H,h}; return h; }
export function causeRow(k,re){ const r=app.LOGROWS[k-1]; if(!r||re.test(ownTxt(r))) return k; let best=null;
  app.LOGROWS.forEach((q,i)=>{ const j=i+1; if(j===k||q.ch!==r.ch||!re.test(ownTxt(q))) return;
    const dj=Math.abs(j-k), db=best==null?1e9:Math.abs(best-k); if(dj<db||(dj===db&&j<k)) best=j; });
  return best??k; }
// base: the value something starts at when gained (an AA starts at 100), so a rise in the same row it's gained in shows as a line
export function series(get,cut,names,base){ const H=hist(), out=[]; let prev=get(H[0]);
  for(let k=1;k<=cut;k++){ let v=get(H[k]); if(v!=null&&prev==null&&base!=null&&v!==base) prev=base;
    if(v==null||prev==null||v===prev){ if(v!=null) prev=v; continue; }
    const d=v-prev, ch=rowCh(k), s=isScreenRow(k)&&!/^Path of|Skill|Achievement/i.test(srcTxt(k))?"status screen":srcTxt(k);
    const bp=names?boonPart(k,names):[];
    // unallocated kept from earlier rows and put in here: one line per row it was earned in
    const held=heldParts(k); let rest=d, tot=prev;
    held.forEach(([src,n])=>{ tot+=n; rest-=n; out.push({ch,delta:n,total:tot,srcs:[[src+" (unallocated kept until Talented was taken)",n,[]]]}); });
    if(rest) out.push({ch,delta:rest,total:v,srcs:[[s,rest,bp]]});   // one line per source, even within a chapter
    prev=v; }
  return out; }
// rows whose unallocated was kept for Talented, put in at row k ("the N unallocated kept from earlier rows put into ...")
export function heldParts(k){ const r=app.LOGROWS[k-1]; if(!r||!/unallocated kept from earlier rows put into/i.test(r.notes||"")) return [];
  const out=[]; for(let j=k-1;j>=1;j--){ const q=app.LOGROWS[j-1], m=String(q.notes||"").match(/Unallocated (\d+) kept unspent for Talented/i);
    if(/unallocated kept from earlier rows put into/i.test(q.notes||"")) break;
    if(m) out.unshift([srcTxt(j),+m[1]]); }
  return out; }
export function seriesTable(rows,label){ if(!rows.length) return '<p class="muted">No changes yet.</p>';
  return `<table class="iftab"><thead><tr><th>Ch.</th><th>${label||"Change"}</th><th>Total</th><th>From</th></tr></thead><tbody>${rows.map(g=>
    `<tr><td>${g.ch}</td><td class="num">${sgn(g.delta)}</td><td class="num">${g.total.toLocaleString()}</td><td>${g.srcs.map(([s,d,bp])=>`${esc(s)}${bp&&bp.length?` <span class="muted">(${esc(splitNote(d,bp))})</span>`:""}`).join("; ")}</td></tr>`).join("")}</tbody></table>`; }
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
export const AA_TIERS={talented:2,gifted:3,aethersensing:1,"aether manipulation":1,"aether talented":1,"physically talented":1,"socially talented":1,"aether gifted":2,"physically gifted":2,"socially gifted":2};
export function aaTierFromDetails(n){ const d=typeof detail==="function"&&detail("Advanced Attribute",n), m=d&&String(d.grade).match(/^T(\d+)/i); return m?+m[1]:null; }
export const aaPct=(n,v)=>{ if(!/^(talented|gifted)$/i.test(String(n).trim())) return null; const t=AA_TIERS[String(n).toLowerCase()]||aaTierFromDetails(n); return t&&isFinite(+v)?Math.floor(10*2**(t-1)*(+v)/100+1e-9):null; };
export function aaLineage(name){ const back={}; app.LOGROWS.forEach(r=>String(r.aa||"").split(/;\s*/).forEach(a=>{ const m=a.match(/^(.+?)\s*\((?:evolved version of|evolved from)\s+(.+?)\)/i); if(m) back[m[1].trim()]=m[2].trim(); }));
  const chain=[name]; while(back[chain[0]]) chain.unshift(back[chain[0]]); return chain; }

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

// body changes: the row that names the feature; if only a status screen shows the new value, say so
export function bodySrc(k,name){ const re=new RegExp(reEsc2(name),"i");
  const c=causeRow(k,re);
  return re.test(ownTxt(app.LOGROWS[c-1]))?srcTxt(c):isScreenRow(c)?"natural growth through use (first shown on a status screen)":srcTxt(c); }
export function infoBody(name,cut){ const H=hist(), D=H[cut], cur=D.body.find(b=>b[0]===name); if(!cur) return '<p class="muted">Not gained yet.</p>';
  const start=H[0].body.find(b=>b[0]===name), unit=/core/i.test(name)?"BMC":/channel/i.test(name)?"BWC":null;
  const cap=(g,v)=>unit==="BMC"?bmcOf(g,v):unit==="BWC"?bwcOf(g,v):null;
  const steps=[]; let prev=start||null;
  for(let k=1;k<=cut;k++){ const b=H[k].body.find(x=>x[0]===name); if(!b) continue;
    // a value given after an unstated increase is credited to that increase
    if(!prev||b[1]!==prev[1]||b[2]!==prev[2]) steps.push({k,ch:rowCh(k),g:b[1],v:b[2],plus:b[3]===k,src:prev&&prev[3]&&!b[3]?`${srcTxt(prev[3])} (the Ch. ${rowCh(prev[3])} increase; amount shown on: ${srcTxt(k)})`:bodySrc(k,name)});
    else if(b[3]&&b[3]!==prev[3]) steps.push({k,ch:rowCh(k),g:b[1],v:b[2],plus:1,src:`${srcTxt(k)} (increased, amount not stated)`});
    prev=b; }
  // what they were born with (Ch. 0 rows) is the starting line, not a change from a default grade
  let born=null; while(steps.length&&String(app.LOGROWS[steps[0].k-1]?.ch)==="0") born=steps.shift();
  const startRow=born?`<tr><td>0</td><td>${esc(born.g)}</td><td class="num">${born.v??""}</td>${unit?`<td class="num">${born.v!=null?fmtBmc(cap(born.g,born.v)):""}</td>`:""}<td>${esc(born.src)}</td></tr>`
    :start?`<tr><td>start</td><td>${esc(start[1])}</td><td class="num">${start[2]}</td>${unit?`<td class="num">${fmtBmc(cap(start[1],start[2]))}</td>`:""}<td class="muted">starting value</td></tr>`:"";
  const fmtCap=(g,v)=>{ const c=cap(g,v); return c==null?"":` (${fmtBmc(c)} ${unit})`; };
  return `<div class="ifhead"><b>${esc(name)}</b> ${chip(cur[1])}<span class="num">${cur[2]??""}${cur[3]&&cur[2]!=null?"+":""}</span></div>
    ${descPH("Body Feature",name)}
    ${prog(`<table class="iftab"><thead><tr><th>Ch.</th><th>Grade</th><th>Rating</th>${unit?`<th>${unit}</th>`:""}<th>From</th></tr></thead><tbody>
    ${startRow}
    ${steps.map(s=>`<tr><td>${s.ch}</td><td>${esc(s.g)}</td><td class="num">${s.v??""}${s.plus?"+":""}</td>${unit?`<td class="num">${s.v!=null?fmtBmc(cap(s.g,s.v))+(s.plus?"+":""):""}</td>`:""}<td>${esc(s.src)}</td></tr>`).join("")}</tbody></table>`)}`; }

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

export const pathState=(S,n)=>S.paths.items.some(x=>x[0]===n)?"active":S.completed.includes(n)?"completed":S.dormant.includes(n)?"dormant":S.available.includes(n)?"available":null;
// where a step change for a path came from: its own tier row or reward, a status screen, or just a progress reading
export function stepFrom(k,name,d,from){ const H=pathHist(name), a=pathState(H[k-1],name), b=pathState(H[k],name);
  if(a==="active"&&(b==="dormant"||b==="available")&&!(d>0)) return b==="dormant"?"loss when made dormant":"loss when unslotted";
  const r=app.LOGROWS[k-1];
  // what earned the steps, from a note that chapter: "Path of X steps from: …"
  const re=new RegExp("Path of "+pathRe(name)+" steps from:\\s*([^;]+)","i");
  // the note on the rows of this step change first (several step changes in one chapter can have different causes), then anywhere that chapter
  for(let j=k;j>(from??k-1)&&j>=1&&app.LOGROWS[j-1].ch===r.ch;j--){ const m=String(app.LOGROWS[j-1].notes||"").match(re); if(m) return m[1].trim(); }   // only this chapter's rows: an older chapter's note is not this change's cause
  for(const q of app.LOGROWS) if(q.ch===r.ch){ const m=String(q.notes||"").match(re); if(m) return m[1].trim(); }
  return null; }
// the row that records a path's tier being earned ("Path of X III (1 tier earned)"); the tier may first show up on another row that chapter
export function tierRow(k,name,to){ const ch=app.LOGROWS[k-1].ch, re=new RegExp("^Path of "+pathRe(name)+" (?:[IVX]+ through )?"+ROMANS[to]+"(?=\\s|\\(|$)");
  let best=null; app.LOGROWS.forEach((q,i)=>{ if(q.ch===ch&&re.test(q.text||"")&&(best==null||Math.abs(i+1-k)<Math.abs(best-k))) best=i+1; }); return best??k; }
// every reward column of the sheet (E–H), in sheet order. Built from this one list so no column can be left out;
// a reward column added to the sheet later has to be added here (and to COLS in the engine) to show up.
export const REWARD_COLS=[
  ["paths",v=>"Unlocked: "+v],
  ["aa",v=>"Advanced Attribute unlocked: "+v.replace(/\(evolved version of /i,"(evolved from ")],
  ["attr",(v,r)=>splitAttr(v,r)],
  ["other",v=>v]];
// "Strength +3" with a Child Warrior +1 in the notes -> "Strength +3 (includes Child Warrior +1)";
// "Unallocated +3 (Aethersensing +2, Aether Manipulation +1)" -> "... (Aethersensing +2, Aether Manipulation +1; includes Child Aether Knight +1)"
export function splitAttr(v,r){ const k=app.LOGROWS.indexOf(r)+1, bb=boonAt(k), used=new Set();
  const txt=v.split(/,\s*(?![^()]*\))/).map(it=>{ const m=it.match(/^(.+?)\s*\+(\d+)(?:\s*\(([^)]+)\))?$/); if(!m) return it;
    const nm=m[1].trim(), parts=bb.filter((b,i)=>!used.has(i)&&(b.stat===nm||(/^unallocated$/i.test(nm)&&/^unallocated$/i.test(b.stat)))).map(b=>{ used.add(bb.indexOf(b)); return [b.boon,b.n]; });
    return parts.length?(m[3]?`${nm} +${m[2]} (${m[3]}; ${splitNote(+m[2],parts)})`:`${it} (${splitNote(+m[2],parts)})`):it; }).join(", ");
  const left=bb.filter((b,i)=>!used.has(i)); return txt+(left.length?` [note also lists ${left.map(b=>b.boon+" +"+b.n+" "+b.stat).join(", ")}, not in this row's increases]`:""); }
export function rewardText(r,oth,cut){ const t=REWARD_COLS.map(([key,fmt])=>{ const v=key==="other"&&oth!=null?oth:String(r[key]||"").trim(); return v?fmt(v,r):""; }).filter(Boolean).join("; ");
  // held Unallocated that a later row placed: say where it went (as of the chapter shown)
  const k=app.LOGROWS.indexOf(r)+1, f=k&&heldFates(cut??curCut())[k];
  return f?t.replace(/\(not yet allocated\)/i,`(allocated Ch. ${f.ch}: ${f.to.join(", ")})`):t; }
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
export function pathAchievements(name,cut){ const out=[], isDone=t=>/^Path of (.+?) (?:[IVX]+ through )?(X|V|III)(?=\s|\(|$)/.exec(t||"");
  for(let k=1;k<=cut;k++){ const r=app.LOGROWS[k-1]; if(!/^y/i.test(r.ach||"")||!/\bcomplete\b/i.test(r.text||"")||/placeholder|combined line/i.test(r.text||"")) continue;
    for(let j=k-1;j>=1&&app.LOGROWS[j-1].ch===r.ch;j--){ const m=isDone(app.LOGROWS[j-1].text); if(!m) continue;
      const pn=m[1].trim(), ty=(hist()[j].ptypes||{})[pn]||"", need=/basic/i.test(r.text)?"B":/advanced/i.test(r.text)?"A":/elite/i.test(r.text)?"E":null;
      const full=(ty[0]==="B"&&m[2]==="X")||(ty[0]==="A"&&m[2]==="V")||(ty[0]==="E"&&m[2]==="III"); if(!full) continue;
      if(need&&ty[0]!==need) continue;
      if(pn===name) out.push({k,text:r.text,rew:[r.paths&&("Unlocked: "+r.paths),r.other].filter(Boolean).join("; ")}); break; } }
  return out; }
// what unlocked a path: the row that lists it as a reward / unlock. A path that only appears in a status line has no known cause.
export function unlockSrc(k,name){ if(!app.LOGROWS[k-1]) return ""; const re=new RegExp("Path of "+pathRe(name)+"(?![\\w-])","i"), c=causeRow(k,re);
  return app.LOGROWS[c-1]&&re.test(ownTxt(app.LOGROWS[c-1]))?": "+esc(srcTxt(c)):""; }
export function infoAvailable(name,cut){ const H=pathHist(name); let k0=null; for(let k=1;k<=cut;k++) if(pathState(H[k],name)){ k0=k; break; }
  const ev=[]; for(let k=k0+1;k<=cut;k++){ const a=pathState(H[k-1],name), b=pathState(H[k],name); if(a!==b) ev.push(`<dt>${b==="active"?"Slotted":"Unslotted"}</dt><dd>Ch. ${rowCh(k)}${b==="available"?": before reaching tier I, so back to Available":""}</dd>`); }
  return `<div class="ifhead"><b>Path of ${esc(name)}</b> ${tagHTML(name)}</div>
    <dl class="ifdl"><dt>Unlocked</dt><dd>Ch. ${rowCh(k0)}${unlockSrc(k0,name)}</dd>${ev.join("")}</dl>`; }
export function infoPath(name,cut){ const H=pathHist(name), D=H[cut], get=S=>{ const v=(S.psteps||{})[name]; return v==null?null:v; };
  if(pathState(D,name)==="available") return infoAvailable(name,cut);
  const tiers=[]; for(let k=1;k<=cut;k++){ const a=(H[k-1].ptiers||{})[name]||0, b=(H[k].ptiers||{})[name]||0; if(b>a){ const kt=tierRow(k,name,b), r=app.LOGROWS[kt-1];
    const oth=String(r.other||"").split(/,\s*(?![^()]*\))/).filter(x=>{ const m=x.match(/^Path of (the Completionist|Exceptionalism) \+\d+/i); return !(m&&m[1].toLowerCase()!==name.toLowerCase()); }).join(", ")
      .replace(/Path of ([^,;+]+?) \+(\d+)/g,(m0,p,n)=>{ const sp=rewardSplit(kt,p.trim(),+n).short; return sp?`${m0} (${sp})`:m0; });
    tiers.push({k:kt,from:a,to:b,rew:rewardText(r,oth,cut)}); } }
  const firstK=(()=>{ for(let k=1;k<=cut;k++) if([...H[k].paths.items.map(x=>x[0]),...H[k].dormant,...H[k].available,...(H[k].completed||[])].includes(name)) return k; return null; })();   /* a path can be unlocked and completed in one row */
  // steps: where each increase came from (the sheet may record several completions' steps on one later row)
  const rows=[]; let prev=null, prevK=0;
  for(let k=1;k<=cut;k++){ const v=get(H[k]); if(v==null) continue;
    if(prev==null){ if(v>0) rows.push({k,d:v,total:v,from:prevK}); prev=v; prevK=k; continue; }
    if(v!==prev){ rows.push({k,d:v-prev,total:v,from:prevK}); prevK=k; } prev=v; }
  // steps gained all at once but recorded over several tier rows ("Path of X steps gained all at once" in that chapter's Notes): one line
  const onceRe=new RegExp("Path of "+pathRe(name)+" steps gained all at once","i"), once=k=>app.LOGROWS.some(q=>q.ch===app.LOGROWS[k-1].ch&&onceRe.test(String(q.notes||"")));
  for(let i=rows.length-1;i>0;i--){ const x=rows[i-1], y=rows[i];
    if(rowCh(x.k)!==rowCh(y.k)||!(x.d>0&&y.d>0)||!once(y.k)) continue;
    const sx=stepFrom(x.k,name,x.d,x.from), sy=stepFrom(y.k,name,y.d,y.from);
    if(sx&&sx===sy) rows.splice(i-1,2,{k:y.k,d:x.d+y.d,total:y.total,from:x.from}); }
  const reEsc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  // what a row adds to this path that the sheet can explain: an explicit "+N" reward, or (Completionist / Exceptionalism) a completed path.
  // Each part: n = steps, bonus = the Talented/Gifted part of n (0 if none), label = where it came from
  const calcRow=k=>{ const r=app.LOGROWS[k-1], B=H[k-1], out=[];
    const done=String(r.text||"").match(/^Path of (.+?) (?:[IVX]+ through )?(X|V|III)(?=\s|\(|$)/), pn=done&&done[1].trim(), pt=pn&&((B.ptypes||{})[pn]||(H[k].ptypes||{})[pn]);   // a path unlocked and completed on the same row: take its type from after the row
    const isDone=done&&pn!==name&&/Completionist|Exceptionalism/.test(name);
    const rew=String(r.other||"").match(new RegExp("Path of "+pathRe(name)+" \\+(\\d+)","i"));
    if(rew){ let rs=rewardSteps(k,name,+rew[1]); const dRow=((H[k].psteps||{})[name]??0)-((H[k-1].psteps||{})[name]??0);
      // the sheet's own total for this row only rose by the bare number: show that, and say the bonus isn't in it
      const fullMax={B:10000,A:1000,E:500}[String((H[k].ptypes||{})[name]||"B")[0]], capped=((H[k].psteps||{})[name]??0)>=fullMax;
      if(rs.n>dRow&&+rew[1]<=dRow&&!capped) rs={n:+rew[1],bonus:0,bn:rs.bn,nob:true};
      out.push({n:rs.n,bonus:rs.bonus,bn:rs.bn,nob:rs.nob,label:isDone?`Path of ${pn} ${done[2]} completed`:srcTxt(k),done:isDone}); return out; }
    const base=done&&pn!==name?(done[2]==="X"?10:done[2]==="V"&&/^A/.test(pt||"")?20:done[2]==="III"&&/^E/.test(pt||"")?40:null):null;
    if(base&&/Completionist/.test(name)){ const b=bonusAt(k), n=Math.floor(base*(100+b.pct)/100+1e-9); out.push({n,bonus:n-base,bn:b.n,label:`Path of ${pn} ${done[2]} completed`,done:true}); }
    if(base&&/Exceptionalism/.test(name)) out.push({n:base/2+(base===40?-5:0),bonus:0,label:`Path of ${pn} ${done[2]} completed`,done:true});
    return out; };
  // one steps-table row: where the steps came from, and the Talented/Gifted part
  // one steps change, split into its sources: [{src (html), n, bonus, bn, nob}] — each source gets its own line in the table
  const stepInfo=x=>{ const parts=[]; for(let k=Math.max(x.from+1,firstK||1);k<=x.k;k++) calcRow(k).forEach(c=>parts.push(c));
    const sum=parts.reduce((a,c)=>a+c.n,0), left=x.d-sum, items=[], dn=parts.filter(c=>c.done), other=parts.filter(c=>!c.done);
    if(dn.length){ const b=dn.filter(c=>c.bonus).pop()||{};
      items.push({src:esc(dn.length===1?dn[0].label:`${dn.length} paths completed (${dn.map(c=>c.label.replace(/^Path of (the )?/i,"").replace(/ completed$/,"")).join(", ")})`),n:dn.reduce((a,c)=>a+c.n,0),bonus:dn.reduce((a,c)=>a+c.bonus,0),bn:b.bn}); }
    other.forEach(c=>items.push({src:esc(c.label),n:c.n,bonus:c.bonus,bn:c.bn,nob:c.nob}));
    // Completionist / Exceptionalism: when the sheet's total is a little under the worked-out gain, go with the sheet (the bonus was smaller)
    if(left<0&&dn.length&&/Completionist|Exceptionalism/.test(name)){ const it=items[0], c=dn[dn.length-1]; const cut2=Math.min(-left,c.bonus);
      if(cut2===-left){ it.n+=left; it.bonus=Math.max(0,(it.bonus||0)+left); return items; } }
    const full={B:10000,A:1000,E:500}[String((H[x.k].ptypes||{})[name]||"B")[0]];
    // a reward that goes past the path's maximum just completes it: show the reward in full, no extra line
    if(left<0&&x.total===full&&parts.length) return items;
    if(left){ const o=parts.length&&left<0&&/Completionist|Exceptionalism/.test(name)?null:stepFrom(x.k,name,left,x.from);
      // a note can list several causes, split by " / ", each with an amount "(+100)"; one without an amount gets the rest
      const its=o&&left>0?o.split(/\s+\/\s+/).map(t=>{ const m=t.match(/^(.*?)\s*\(\+([\d,]+)\)$/); return m?{t:m[1],n:+m[2].replace(/,/g,"")}:{t,n:null}; }):null;
      if(its&&its.length>1){ const fixed=its.reduce((a,i)=>a+(i.n||0),0), rest=its.filter(i=>i.n==null);
        its.forEach(i=>{ if(i.n==null) i.n=rest.length===1?left-fixed:null; });
        its.forEach(i=>items.push({src:esc(i.t),n:i.n}));
        if(rest.length!==1&&fixed!==left) items.push({src:`<span class="warn">the listed amounts don't add up to ${sgn(left)}</span>`,n:null}); }
      else { const before=o&&/\s*\(before [^)]*\)$/i.test(o), txt=o&&o.replace(/\s*\(before [^)]*\)$/i,"");
        // "(before …)" at the end of a cause puts it ahead of the rewards in that chapter
        items[before?"unshift":"push"]({src:o?(/^loss when /.test(txt)?`<span class="muted">${esc(txt)}</span>`:esc(txt)):left<0?`<span class="warn">the sheet's total drops by ${-left} here</span>`:`<span class="muted">unspecified progression</span>`,n:left}); } }
    return items; };
  const t=(D.ptiers||{})[name]||0, cur=[name,ROMANS[t]||null,get(D)], st=pathState(D,name);
  const evs=[]; for(let k=1;k<=cut;k++){ const a=pathState(H[k-1],name), b=pathState(H[k],name); if(b&&a!==b&&b!=="available") evs.push({k,a,b}); }
  { let on=false; const keep=[]; evs.forEach(e=>{ if(e.b==="active") on=true; if(e.b==="dormant"&&!on) return; keep.push(e); }); evs.splice(0,evs.length,...keep); }
  // a slot change: the row about this path, else just where the sheet records the change
  // completing = reaching the last tier; slot changes are just when they happened
  const isClosed=k=>(H[k].closed||[]).includes(name);
  const evSrc=e=>{ if(e.b!=="completed"||isClosed(e.k)) return ""; const kt=tierRow(e.k,name,(H[e.k].ptiers||{})[name]); return `: reached tier ${ROMANS[(H[e.k].ptiers||{})[name]]}`+(kt!==e.k?` (final steps from ${srcTxt(e.k)})`:""); };
  let wasOn=false; const evTxt=e=>{ const t=e.b==="completed"?(isClosed(e.k)?"Closed: class gained before it was completed":"Completed"):e.b==="active"?(wasOn?"Made active again":"Made active"):"Made dormant"; if(e.b==="active") wasOn=true; return t; };
  return `<div class="ifhead"><b>Path of ${esc(name)}</b> ${tagHTML(name)}<span class="num">${cur[1]?`<span class="iftier">${cur[1]}</span>`:""}${(cur[2]??0).toLocaleString()}</span></div>
    ${/Completionist/.test(name)?`<p>Earns steps whenever another path is completed: <b>10</b> per basic, <b>20</b> per advanced, <b>40</b> per elite, plus the Talented/Gifted bonus at that moment, rounded down. Choose-a-path rewards spent on it also get the bonus. Rift &amp; dungeon paths give none. The brackets after the steps show how much of that number the bonus added.</p>`:""}
    <dl class="ifdl"><dt>Now</dt><dd>${st==="active"?"Active":st==="completed"?(isClosed(cut)?"Closed (class gained before it was completed)":"Completed"):st==="dormant"?"Dormant (not slotted)":"Available, not started"}${t?` at tier ${ROMANS[t]}`:""}</dd>
      <dt>Unlocked</dt><dd>Ch. ${rowCh(firstK)}${unlockSrc(firstK,name)}${pathAliases(name).length?` (as Path of ${esc(pathAliases(name)[pathAliases(name).length-1])})`:""}</dd>
      ${(k=>k&&k<=cut?`<dt>Renamed</dt><dd>Ch. ${rowCh(k)}: from Path of ${esc(pathAliases(name)[0])} (${esc(srcTxt(k))})</dd>`:"")(pathRenameRow(name))}
      ${evs.map(e=>`<dt>${evTxt(e)}</dt><dd>Ch. ${rowCh(e.k)}${esc(evSrc(e))}${e.b==="dormant"&&keptRow(e.k,name)?` (steps kept at ${((H[e.k].psteps||{})[name]??0).toLocaleString()})`:""}</dd>`).join("")}
</dl>
    ${tiers.length?`<table class="iftab"><thead><tr><th>Ch.</th><th>Tier</th><th>Rewards</th></tr></thead><tbody>${tiers.map(t=>`<tr><td>${rowCh(t.k)}</td><td class="nw">${t.from+1<t.to?ROMANS[t.from+1]+"–":""}${ROMANS[t.to]}</td><td>${esc(t.rew)||'<span class="muted">—</span>'}</td></tr>`).join("")}</tbody></table>`:""}
    ${prog(`<table class="iftab"><thead><tr><th>Ch.</th><th>Steps from</th><th>Steps</th><th>Total</th><th>Tier</th></tr></thead><tbody>${(()=>{ let tPrev=(H[rows[0]?.from??0]?.ptiers||{})[name]||0; return rows.map((x,i)=>{
      // a tier can be recorded a row or two after the steps that reached it: look up to the next steps change
      const end=i+1<rows.length?rows[i+1].k-1:cut, ta=tPrev, tb=Math.max(ta,(H[end].ptiers||{})[name]||0), its=stepInfo(x); tPrev=tb;
      // several sources in one chapter: one line each; the chapter, total and tier go on the last line
      let run=x.total-its.reduce((a,it)=>a+(it.n||0),0);   // each line shows the total after its own addition
      return its.map((it,j)=>{ const last=j===its.length-1; run+=it.n||0;
        return `<tr${j?' class="ifsub"':""}><td>${j?"":rowCh(x.k)}</td><td>${it.src}</td><td class="num stp"><span class="nw">${it.n==null?"":sgn(it.n)}</span>${it.bonus?` <span class="muted bon">(${esc(it.bn)} added ${it.bonus.toLocaleString()})</span>`:it.nob?` <span class="warn bon">(no ${esc(it.bn)} bonus in the sheet's total)</span>`:""}</td><td class="num">${it.n==null?"":(last?x.total:run).toLocaleString()}</td><td class="nw">${last&&tb>ta?"→ "+(tb-ta>1?ROMANS[ta+1]+"–":"")+ROMANS[tb]:""}</td></tr>`; }).join(""); }).join(""); })()}</tbody></table>`)}`; }

// skills: history of the skill, plus whatever evolved or merged into it ("merged from: A, B" in the Notes of the row it was gained on)
export function skillHistory(name,cut){ const H=hist(); let first=null, steps=[], prev=null, last=null;
  for(let k=1;k<=cut;k++){ const s=H[k].skills.items.find(x=>x[0]===name); const p=H[k-1].skills.items.find(x=>x[0]===name);
    if(s&&!p&&first==null) first=k; if(p&&!s){ last={k,lvl:p[2],g:p[1],ap:p[4],sl:p[5]}; }
    if(s&&(!prev||prev[1]!==s[1]||prev[5]!==s[5])) steps.push({k,g:s[1],sl:s[5]}); if(s) prev=s; }
  const gain=first?causeRow(first,new RegExp(reEsc2(name),"i")):null;
  return {first,gain,steps,last}; }
// what became of a skill that left the list at row k: evolved into, merged into, or removed
export function skillFate(name,k){ const H=hist(), before=new Set(H[k-1].skills.items.map(x=>x[0]));
  for(const x of H[k].skills.items){ if(before.has(x[0])) continue; const {evolved,merged}=skillParents(x[0],k);
    if(evolved===name) return `${/upgrad/i.test(srcTxt(skillHistory(x[0],k).gain))?"Upgraded":"Evolved"} into ${x[0]} in Ch. ${rowCh(k)}`;
    if(merged.includes(name)) return `Merged into ${x[0]} in Ch. ${rowCh(k)}`; }
  return `Removed in Ch. ${rowCh(k)}`; }
export function skillParents(name,cut){ const h=skillHistory(name,cut); if(!h.first) return {h,evolved:null,merged:[]};
  const r=app.LOGROWS[h.gain-1], m=String(r.notes||"").match(/merged from:\s*([^;]+)/i);
  let parents=m?m[1].split(/,\s*|\s+&\s+|\s+and\s+/).map(x=>x.trim()).filter(Boolean):[];
  if(!parents.length){ const H=hist(), a=new Set(H[h.first].skills.items.map(x=>x[0])); parents=H[h.first-1].skills.items.map(x=>x[0]).filter(x=>!a.has(x)); }
  // the parent named in the row text evolved into it; with no merge note, a single parent is an evolution too
  const evolved=parents.find(p=>new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"i").test(r.text||""))||(!m&&parents.length===1?parents[0]:null);
  return {h,evolved,merged:parents.filter(p=>p!==evolved)}; }
// for a skill gained by using a seed: the row that gave that seed (the nth use of a seed type matches the nth time it was gained)
export function seedSource(k){ const t=srcTxt(k), m=t.match(/^Skill Seed \((.+?)\) \((.+?)\) used/i);
  if(m){ const key=`skill seed (${m[1]}) (${m[2]})`.toLowerCase(); let uses=0, got=0;
    for(let j=1;j<k;j++) if(srcTxt(j).toLowerCase().startsWith(key+" used")) uses++;
    for(let j=1;j<k;j++) if(String(app.LOGROWS[j-1].other||"").toLowerCase().includes(key)){ if(got===uses) return {dt:"Seed acquired",dd:`Ch. ${rowCh(j)}: ${srcTxt(j)}`}; got++; }
    return {dt:"Seed acquired",dd:"not found in the sheet"}; }
  if(/^bought/i.test(t)) return {dt:"Acquired",dd:`Ch. ${rowCh(k)}: bought (not earned from a path)`};
  return null; }
export function gainTxt(k,evolved,merged){ const t=srcTxt(k);
  if(evolved&&/at end of path/i.test(t)) return `${evolved} evolved into it${merged.length?` (with ${merged.join(", ")} merged in)`:""}: skill advancement, not a path reward`;
  return t; }
export function skillBlock(name,cut,depth,lead){ const {h,evolved,merged}=skillParents(name,cut); if(!h.first) return "";
  const lvl=h.last?skillFate(name,h.last.k):"";
  // grade, slots and level: now for a current skill, last recorded for a former one
  const D=hist()[cut], cur=D.skills.items.find(x=>x[0]===name);
  const g=cur?cur[1]:h.last?h.last.g:(h.steps[h.steps.length-1]?.g||""), sl=cur?cur[5]:h.last?h.last.sl:null;
  const lv=cur?(cur[2]==null?null:cur[2]+(cur[4]?"+":"")):h.last?(h.last.ap&&h.last.lvl<=1?null:h.last.lvl+(h.last.ap?"+":"")):null;
  const kids=[evolved,...merged].filter(Boolean);
  return `<div class="ifskill${depth?" sub":""}"><div class="ifhead"><b>${esc(name)}</b> ${chip(g)}${sl?`<span class="ifsl">${sl} slot${sl>1?"s":""}</span>`:""}${cur?`<span class="iflv">${lv==null?"?":lv}/100</span>`:""}</div>
    ${lead||""}${(h.steps.map(s=>s.g).filter((g,i,a)=>a.indexOf(g)===i)).map(g=>descPH("Skill",name,g)).join("")}
    <dl class="ifdl">${(sd=>sd?`<dt>${sd.dt}</dt><dd>${esc(sd.dd)}</dd>`:"")(seedSource(h.gain))}<dt>Gained</dt><dd>Ch. ${rowCh(h.gain)}: ${esc(gainTxt(h.gain,evolved,merged))}</dd>
    ${h.steps.length>1?`<dt>Skill advancement</dt><dd>${h.steps.slice(1).map(s=>`Ch. ${rowCh(s.k)}: ${esc(s.g)}, ${s.sl} slot${s.sl>1?"s":""}`).join("; ")}</dd>`:""}
    ${evolved?`<dt>Evolved from</dt><dd>${esc(evolved)}</dd>`:""}${merged.length?`<dt>Merged in</dt><dd>${merged.map(esc).join(", ")}</dd>`:""}
    ${lvl?`<dt>Ended</dt><dd>${esc(lvl)}</dd>`:""}</dl>
    ${depth<2?kids.map(c=>skillBlock(c,cut,depth+1)).join(""):""}</div>`; }
export function infoSkill(name,cut){ const b=skillBlock(name,cut,0); return b||'<p class="muted">Not gained yet.</p>'; }

// achievements: i = position in the Achievements list (the sheet's rows marked Achievement? = Yes, in order)
// a skill seed: where it came from and what became of it
export function infoSeed(i,cut){ const x=seedList(cut)[+i]; if(!x) return '<p class="muted">Not gained yet.</p>';
  const m=x.res.match(/^(.*?)(?:,\s*)?(used|sold|given)\b(.*)$/i), kept=/physical object/i.test(x.res);
  return `<div class="ifhead"><b>${esc(x.type?`Skill Seed (${x.type})`:"Skill Seed")}</b> ${chip(x.grade)}</div>
    <dl class="ifdl"><dt>${x.how==="bought"?"Bought":"Gained"}</dt><dd>Ch. ${x.ch}${x.how==="bought"?"":`: ${esc(x.how)}`}</dd>
    ${kept?`<dt>Kept</dt><dd>as a physical object</dd>`:""}
    <dt>${x.state==="used"?"Used":x.state==="sold"?"Sold":x.state==="given"?"Given":"Now"}</dt><dd>${esc(x.state==="have"?"still has it":(m?(m[2]+m[3]).replace(/^(used|sold|given)\s*/i,"").replace(/^immediately:\s*/i,`immediately (Ch. ${x.ch}): `).replace(/^Ch\. (\d+):\s*/,"Ch. $1 → "):x.res))}</dd></dl>`; }
export function infoAch(i,cut){ i=+i; let n=-1, k=null; for(let j=1;j<=cut;j++) if(/^y/i.test(app.LOGROWS[j-1].ach||"")&&++n===i){ k=j; break; }
  if(k==null) return '<p class="muted">Not earned yet.</p>';
  const r=app.LOGROWS[k-1], H=hist();
  const oth=String(r.other||"").replace(/Path of ([^,;+]+?) \+(\d+)/g,(m0,p,n)=>{ const sp=rewardSplit(k,p.trim(),+n).short; return sp?`${m0} (${sp})`:m0; });
  const rew=rewardText(r,oth,cut);
  let by=null; for(const pn of Object.keys(H[cut].ptiers||{})) if(pathAchievements(pn,cut).some(a=>a.k===k)){ by=pn; break; }
  const age=r.age!=null?`: ${fmtAge(r.age).replace(/^Age /,"age ")}`:"";
  return `<div class="ifhead"><b>${esc(r.text)}</b></div>
    <dl class="ifdl"><dt>Earned</dt><dd>Ch. ${r.ch}${esc(age)}</dd>
    ${by?`<dt>Earned by</dt><dd>completing Path of ${esc(by)}</dd>`:""}
    <dt>Rewards</dt><dd>${rew?esc(rew):'<span class="muted">none recorded</span>'}</dd>
    ${r.notes?`<dt>Notes</dt><dd>${esc(r.notes)}</dd>`:""}</dl>`; }
// spell history from the status lines: when each was started, learned, lost
// spell circle: 0 is a cantrip
export const circ=c=>(c??"?")+"C";
// written out: 0 = cantrip, 1 = 1st circle, 2 = 2nd circle…
export const circWord=c=>c==null?"circle unknown":+c===0?"cantrip":`${c}${({1:"st",2:"nd",3:"rd"})[+c%100>10&&+c%100<14?0:+c%10]||"th"} circle`;
export function spellHist(cut){ const out={}, re=/^(learning|learned|relearning|relearned|lost)\s+spell:?\s*(.+?)(?:\s*\((\d+|\?)C-([\w ]+)\))?$/i;
  for(let k=1;k<=cut;k++) String(app.LOGROWS[k-1].status||"").split(/;\s*/).forEach(x=>{ const m=x.trim().match(re); if(!m) return;
    const [base,vv]=splitVer(m[2]), o=out[base]||(out[base]={ev:[],ver:0}); const st=verStatus(m[1],vv,o.now==="relearned"?"learned":o.now); if(!o[st]) o[st]=k; if(m[3]!=null&&m[3]!=="?") o.circle=+m[3]; if(m[4]) o.aff=m[4];
    const v=st==="learned"?(vv||1):st==="relearned"?(vv||(o.ver||1)+1):st==="learning"?(vv||1):st==="relearning"?(vv||(o.ver||1)+1):(o.ver||1);
    if(st==="learned"||st==="relearned") o.ver=v; if(st==="learning"||st==="relearning") o.next=v;
    o.ev.push({k,st,v}); o.now=st; });
  return out; }
export const spellSrc=(k,name)=>"";   // the sheet records spells only as status lines, so just the chapter
export function spellsOf(aff,cut){ const h=spellHist(cut), D=hist()[cut];
  return Object.entries(h).filter(([,o])=>o.aff===aff).map(([n,o])=>`${n}${o.ver>1?" v"+o.ver:""} (${o.circle??"?"}C${o.now==="lost"?", lost":o.now==="relearning"?`, learning v${o.next}`:o.learned?"":", in progress"})`); }
export function infoAff(name,cut){ const H=hist(), D=H[cut], cur=D.affinity.items.find(x=>x[0]===name); if(!cur) return '<p class="muted">Not gained yet.</p>';
  const at=S=>S.affinity.items.find(a=>a[0]===name)||null;
  const start=at(H[0]), steps=[]; let prev=start;
  for(let k=1;k<=cut;k++){ const x=at(H[k]); if(!x) continue;
    // a value given after an unstated increase is credited to that increase
    if(!prev||x[1]!==prev[1]||x[2]!==prev[2]) steps.push({k,ch:rowCh(k),g:x[1],v:x[2],plus:x[3]===k,src:prev&&prev[3]&&!x[3]?`${srcTxt(prev[3])} (the Ch. ${rowCh(prev[3])} increase; amount shown on: ${srcTxt(k)})`:(prev?"":"gained: ")+bodySrc(k,name)});
    else if(x[3]&&x[3]!==prev[3]) steps.push({k,ch:rowCh(k),g:x[1],v:x[2],plus:1,src:`${srcTxt(k)} (increased, amount not stated)`});
    prev=x; }
  return `<div class="ifhead"><b>${esc(name)}</b> ${chip(cur[1])} <span class="aatag">T1 affinity</span><span class="num">${cur[2]}${cur[3]?"+":""}</span></div>${descPH("Affinity",name)}
    ${prog(`<table class="iftab"><thead><tr><th>Ch.</th><th>Grade</th><th>Rating</th><th>From</th></tr></thead><tbody>
    ${start?`<tr><td>start</td><td>${esc(start[1])}</td><td class="num">${start[2]??""}</td><td class="muted">starting value</td></tr>`:""}
    ${steps.map(s=>`<tr><td>${s.ch}</td><td>${esc(s.g)}</td><td class="num">${s.v??""}${s.plus?"+":""}</td><td>${esc(s.src)}</td></tr>`).join("")}</tbody></table>`)}`; }
export function infoEquiv(name,cut){ const H=hist(), D=H[cut], ca=castableAff(D)[name]; if(!ca||!ca.via) return '<p class="muted">Not reachable yet.</p>';
  const parts=ca.via.map(v=>{ const x=D.affinity.items.find(a=>a[0]===v); return x?`${v} (${x[1]} ${x[2]}${x[3]?"+":""})`:v; });
  let k0=null; for(let k=1;k<=cut;k++){ const c=castableAff(H[k])[name]; if(c&&c.via){ k0=k; break; } }
  const sp=spellsOf(name,cut);
  return `<div class="ifhead ifequiv"><b>${esc(name)}</b> <span class="chip ${ca.tc}">${esc(ca.grade)}</span> <span class="aatag">${COMBO_AFF[name]?"T2, "+ca.via.map(esc).join("+"):"T1, via "+ca.via.map(esc).join("+")}</span><span class="num equivv">${ca.v??""}${ca.plus?"+":""}</span></div>${descPH("Affinity",name)}
    <dl class="ifdl"><dt>Cast through</dt><dd>${parts.map(esc).join(" + ")}</dd>
    <dt>Worked out</dt><dd>25% of ${ca.via.length>1?"their total":esc(ca.via[0])} on the Aether Channels scale (${ca.via.length>1?ca.via.map(p=>{ const x=D.affinity.items.find(a=>a[0]===p); return fmtBmc(bmcOf(CORE_TYPES[tierOf(x[1])-1],x[2])); }).join(" + ")+" = ":""}${fmtBmc(ca.total)}) = ${fmtBmc(ca.total*0.25)}, rounded down to ${esc(ca.grade)} ${ca.v??""}'s ${fmtBmc(bmaOf(ca))} BWA</dd>
    ${k0?`<dt>Reachable since</dt><dd>Ch. ${rowCh(k0)}</dd>`:""}
</dl>`; }
export const SPELL_EV={learning:"Started learning",learned:"Learned",relearning:"Started learning",relearned:"Learned",lost:"Lost"};
// where a slot count comes from: what they started with, then every change with the row that caused it
export const SLOT_NAME={aa:"Advanced attribute slots",affinity:"Affinity slots",skill:"Skill slots"};
export const SLOT_RE={aa:/(advanced attribute|\bAA) slot/i, affinity:/affinity slot/i, skill:/skill slot/i};
export function infoSlots(key,cut){ const H=hist(), get=D=>key==="aa"?D.advanced.slots:key==="affinity"?D.affinity.slots:D.skills.slots;
  const start=get(H[0]), rows=[]; let prev=start;
  for(let k=1;k<=cut;k++){ const v=get(H[k]); if(v!==prev&&v!=null){ const r=app.LOGROWS[k-1];
    const why=/^status screen/i.test(r.text||"")?"status screen":[srcTxt(k),String(r.other||"").split(/,\s*(?![^()]*\))/).find(x=>SLOT_RE[key].test(x))].filter(Boolean).join(": ");
    rows.push({k,d:v-(prev??0),v,why}); prev=v; } }
  const now=get(H[cut]);
  return `<div class="ifhead"><b>${SLOT_NAME[key]}</b><span class="num">${now??"?"}</span></div>
    <table class="iftab"><thead><tr><th>Ch.</th><th>Change</th><th>Total</th><th>From</th></tr></thead><tbody>
    <tr><td>start</td><td></td><td class="num">${start??"?"}</td><td class="muted">${app.CHAR===CHARS.bastian?"what he started with":"what they were born with"}</td></tr>
    ${rows.map(x=>`<tr><td>${rowCh(x.k)}</td><td class="num">${x.d>0?"+":""}${x.d}</td><td class="num">${x.v}</td><td>${esc(x.why)}</td></tr>`).join("")}</tbody></table>`; }
// each version of a spell with what it changed, from the notes on its rows:
// "Zadia's private lessons & training; improvements: more efficient, longer duration" -> where from + what changed
// a spell row's notes -> where it came from (src), what the version changed (what), and anything else (keep)
export function spellNoteParts(notes){ const out={src:[],what:[],keep:[]};
  String(notes||"").split(/;\s*/).map(t=>t.trim()).filter(Boolean).forEach(t=>{
    if(/circle|Details tab|doesn't give/i.test(t)) return;   // the circle is in the title already
    let m=t.match(/^(.*?(?:lessons|training|class|course|tutor|instructor|book)[^:]*):\s*(.+)$/i);
    if(m){ out.src.push(m[1]); t=m[2]; } else if(/lessons|training|class\b|course|tutor|instructor|book/i.test(t)&&!/improve/i.test(t)){ out.src.push(t); return; }
    t=t.replace(/^improvements?:\s*/i,"").replace(/^new variant,\s*/i,""); if(t) out.what.push(t); });
  return out; }
export function spellVersions(o,name){ const by=new Map();
  o.ev.forEach(e=>{ if(e.st==="lost") return; const v=e.v||1; if(!by.has(v)) by.set(v,{v,start:null,learned:null,src:[],what:[]}); const x=by.get(v);
    if(/learning$/.test(e.st)&&x.start==null) x.start=e.k; if(/learned$/.test(e.st)) x.learned=e.k;
    const sp=spellNoteParts(app.LOGROWS[e.k-1].notes); x.src.push(...sp.src); x.what.push(...sp.what); });
  // drop repeats, and any entry already contained in a longer one ("Zadia's private lessons" inside "Zadia's private lessons & training")
  const uniq=a=>{ const u=[...new Set(a)]; return u.filter(t=>!u.some(o=>o!==t&&o.toLowerCase().includes(t.toLowerCase()))); };
  const cap1=t=>t.charAt(0).toUpperCase()+t.slice(1);
  return [...by.values()].sort((a,b)=>a.v-b.v).map(x=>{ const what=uniq(x.what);
    if(x.v===1) return `<dt>v1</dt><dd class="spvd">Base version${x.learned==null?' (in progress)':""}</dd>`;
    return `<dt>v${x.v}</dt><dd class="spvd">${what.length?esc(cap1(what.join("; "))):"Improved version"}${x.learned==null?' (in progress)':""}</dd>`; }).join(""); }
export function infoSpell(name,cut){ const o=spellHist(cut)[name]; if(!o) return '<p class="muted">Not started yet.</p>'; o.circle=spellCircle(name,o.circle);
  const D=hist()[cut], ca=affFor(castableAff(D),o.aff), lostNow=o.now==="lost"||(o.aff&&!/^unaspected$/i.test(o.aff)&&!ca);
  const vt=v=>`v${v||1}`;
  const now=lostNow?(o.now==="lost"?"Lost":`Lost: can no longer cast ${o.aff}`):o.now==="relearning"?`${vt(o.ver)} learned; learning ${vt(o.next)} (RLIP)`:o.now==="learning"?`Still learning ${vt(o.next)}`:`${vt(o.ver)} learned`;
  const multi=o.ev.some(e=>(e.v||1)>1);
  return `<div class="ifhead"><b>${esc(name)}${o.ver>1?`<span class="spv">v${o.ver}</span>`:""}</b> <span class="ptype ${ca?.tc||"t1"}">(${circ(o.circle)}-${esc(o.aff||"?")})</span></div>${descPH("Spell",name)}
    <dl class="ifdl"><dt>Affinity</dt><dd>${esc(o.aff||"?")}${ca?.unasp?" (casts as Weak 100)":""}${ca?.via?` (cast through ${ca.via.map(esc).join(" + ")})`:""}, ${circWord(o.circle)}</dd>${!lostNow?spellVersions(o,name):`<dt>Now</dt><dd>${esc(now)}</dd>`}</dl>
    ${prog(`<table class="iftab"><thead><tr><th>Ch.</th><th>Version</th><th>Event</th><th>Notes</th></tr></thead><tbody>${o.ev.map(e=>`<tr><td>${rowCh(e.k)}</td><td class="nw">${e.st==="lost"?"":vt(e.v)}</td><td class="nw">${SPELL_EV[e.st]}</td><td>${esc((p=>[...p.src,...((e.v||1)>1?[]:p.what),...p.keep].join("; "))(spellNoteParts(app.LOGROWS[e.k-1].notes)))}</td></tr>`).join("")}</tbody></table>`)}`; }
export function infoHTML(kind,name){ const cut=curCut();
  try{ return ({basic:infoBasic,aa:infoAA,body:infoBody,boon:infoBoon,path:infoPath,skill:infoSkill,ach:infoAch,seed:infoSeed,rift:infoRift,slots:infoSlots,lost:infoLost,added:infoAdded,stat:infoStatList,aff:infoAff,equiv:infoEquiv,spell:infoSpell})[kind](name,cut); }
  catch(e){ console.error(e); return '<p class="muted">Couldn\'t build these details.</p>'; } }

// mark the items that have details, after every render
export function markInfo(){
  const mark=(el,kind,name)=>{ if(!el||!name) return; el.classList.add("hasinfo"); el.dataset.info=kind+"|"+name; el.tabIndex=0; el.setAttribute("role","button"); el.setAttribute("aria-expanded","false"); };
  document.querySelectorAll("#statsBox [data-st]").forEach(r=>{ const [k,v]=r.dataset.st.split(":"); mark(r,k,v); });
  mark($("advCount"),"slots","aa"); mark($("affCount"),"slots","affinity"); mark($("skillCount"),"slots","skill");
  document.querySelectorAll("#basic .row").forEach(r=>mark(r,"basic",r.querySelector(".nm")?.textContent.trim()));
  document.querySelectorAll("#advanced .row").forEach(r=>mark(r,"aa",r.querySelector(".nm")?.textContent.trim()));
  document.querySelectorAll("#body .row").forEach(r=>mark(r,"body",r.querySelector(".nm")?.textContent.trim()));
  document.querySelectorAll("#boons .boon").forEach(r=>mark(r,"boon",r.textContent.trim()));
  document.querySelectorAll("#paths .path").forEach(r=>{ const t=r.querySelector(".top>span:first-child")?.firstChild?.textContent||""; const m=t.match(/^Path of (.+)$/); if(m) mark(r,"path",m[1].trim()); });
  document.querySelectorAll("#skills .path").forEach(r=>mark(r,"skill",r.querySelector(".name")?.textContent.trim()));
  document.querySelectorAll("#dormant li>span:first-child, #completed li>span:first-child").forEach(r=>{ const m=(r.firstChild?.textContent||"").match(/^Path of (.+)$/); if(m) mark(r,"path",m[1].trim()); });
  document.querySelectorAll("#aaList li>span[data-aa]").forEach(r=>mark(r,"aa",r.dataset.aa));
  document.querySelectorAll("#achList li>span:first-child").forEach((r,i)=>mark(r,"ach",String(i)));
  document.querySelectorAll("#seedList li>span[data-si]").forEach(r=>mark(r,"seed",r.dataset.si));
  document.querySelectorAll("#riftList li>span[data-rk]").forEach(r=>mark(r,"rift",r.dataset.rk));
  document.querySelectorAll("#available li>span:first-child").forEach(r=>{ const m=(r.firstChild?.textContent||"").match(/^Path of (.+)$/); if(m) mark(r,"path",m[1].trim()); });
  document.querySelectorAll("#affinity .row").forEach(r=>mark(r,r.classList.contains("affequiv")?"equiv":"aff",r.querySelector(".nm")?.textContent.trim()));
  document.querySelectorAll("#spells li>span:first-child").forEach(r=>mark(r,"spell",(r.firstChild?.textContent||"").trim()));
  closeInfo(); }
export let POP=null, POPFOR=null;
export function closeInfo(){ document.querySelectorAll(".infodrop").forEach(x=>x.remove()); document.querySelectorAll(".hasinfo[aria-expanded=true]").forEach(x=>x.setAttribute("aria-expanded","false"));
  if(POP){ POP.remove(); POP=null; POPFOR=null; } }
export function openInfo(el){ const [kind,name]=el.dataset.info.split("|"), open=el.getAttribute("aria-expanded")==="true";
  closeInfo(); if(open) return;
  el.setAttribute("aria-expanded","true");
  const cs=el.closest("[data-cside]"), body=cs&&typeof inCtx==="function"?inCtx(CMP.keys[+cs.dataset.cside],()=>{ CUT_OVERRIDE=CMP_CUTS[+cs.dataset.cside]; app.CUR_PT=(hist()[CUT_OVERRIDE]||{}).ptypes||{};
      try{ return infoHTML(kind,name); } finally{ CUT_OVERRIDE=null; } }):infoHTML(kind,name);
  const html=`<button type="button" class="ifclose" aria-label="Close details">×</button><div class="ifbody">${body}</div>`;
  if(INFOMODE==="dropdown"){ const d=document.createElement("div"); d.className="infodrop"; d.innerHTML=html; if(el.closest("#cmp .blks,#cmp .mst")){ el.closest("#cmp .blks,#cmp .mst").after(d); return; } if(el.parentElement&&el.parentElement.classList.contains("stp2")){ const i=[...el.parentElement.children].filter(x=>!x.classList.contains("infodrop")).indexOf(el); (i%2===0&&el.nextElementSibling?el.nextElementSibling:el).after(d); } else if(name==="unheld"&&$("basic")) $("basic").after(d);   /* the breakdown stays in the Basic Attributes section, above the Advanced header */
  else if(kind==="slots"&&el.closest("h2")) el.closest("h2").after(d);   /* a header box: the dropdown goes under the header, not inside it */ else if(el.parentElement&&el.parentElement.tagName==="LI") el.parentElement.appendChild(d); else el.after(d); return; }
  POP=document.createElement("div"); POP.className="infopop"; POP.setAttribute("role","dialog"); POP.setAttribute("aria-label",(kind==="ach"?el.textContent.trim():name)+" details"); POP.innerHTML=html; POPFOR=el;
  (document.getElementById("tracker")||document.querySelector(".wrap")||document.body).appendChild(POP); placePop(); POP.querySelector(".ifclose").focus({preventScroll:true}); }
export function placePop(){ if(!POP||!POPFOR) return; const narrow=innerWidth<700; POP.classList.toggle("sheet",narrow); if(narrow){ POP.style.left=POP.style.top=""; return; }
  const r=POPFOR.getBoundingClientRect();
  // stay inside the grey panel the item sits in (the status sheet, a comparison box, the log)
  const box=(POPFOR.closest(".sheet,.cbox,.log,.howpanel")||document.getElementById("tracker")||document.body).getBoundingClientRect();
  const L=Math.max(8,box.left+6), R=Math.min(innerWidth-8,box.right-6); let w=Math.min(560,R-L);
  // only as wide as the title and table need; descriptions wrap to that width
  { const ds=[...POP.querySelectorAll(".ifdesc,.ifbody>p")], ts=[...POP.querySelectorAll(".iftab")], th=[...POP.querySelectorAll(".iftab th")].map(x=>[x,x.style.width]), hs=[...POP.querySelectorAll(".ifhead")];
    ds.forEach(d=>d.style.display="none"); ts.forEach(t=>t.style.width="auto"); th.forEach(([x])=>x.style.width=""); hs.forEach(h=>h.style.display="inline-flex");
    POP.style.width="max-content"; w=Math.min(w,Math.max(300,Math.ceil(POP.getBoundingClientRect().width)+24));
    ds.forEach(d=>d.style.display=""); ts.forEach(t=>t.style.width=""); th.forEach(([x,v])=>x.style.width=v); hs.forEach(h=>h.style.display=""); }
  POP.style.width=w+"px";
  let x=Math.min(Math.max(L,r.left),R-w), y=r.bottom+6; const h=POP.offsetHeight;
  const up=POPFOR.closest("#unHeld")&&r.top-h-6>12;   // the Unallocated breakdown opens upward, over the basic attributes
  if(up||(y+h>innerHeight-12&&r.top-h-6>12)) y=r.top-h-6; y=Math.max(12,Math.min(y,innerHeight-h-12));
  POP.style.left=x+"px"; POP.style.top=y+"px"; }
 

export function setInfoMode(m){ INFOMODE=m; try{ localStorage.setItem("infoMode",m); }catch(e){} closeInfo();
  document.querySelectorAll("#infoMode button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.m===m?"true":"false")); }

// Consolidated stats: the Exceptionalism boon is added into each value. Separated stats: base value, boon shown beside it.
export function setStatMode(m){ STATMODE=m; try{ localStorage.setItem("statMode",m); }catch(e){}
  document.querySelectorAll("#statMode button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.s===m?"true":"false"));
  if(app.LOGROWS.length){ closeInfo(); render(+$("point").value); if(!$("cmp").hidden) renderCmp(); } }

// start-up: run by main.js once every part is loaded, in the original order
export function init(){
  (function(){ try{ INFOFULL=localStorage.getItem("infoFull")!=="0"; }catch(e){} })();
  (function(){ try{ const v=localStorage.getItem("infoMode"); if(v==="popup"||v==="dropdown") INFOMODE=v; }catch(e){} })();
  try{ const v=localStorage.getItem("statMode"); if(v==="consolidated"||v==="separated"||v==="official") STATMODE=v; }catch(e){}
  loadDetails(EMBEDDED_DETAILS);
  addEventListener("resize",placePop);
  addEventListener("scroll",()=>{ if(POP&&!POP.classList.contains("sheet")) closeInfo(); },{passive:true});
  document.addEventListener("click",e=>{ if(e.target.closest("label")?.querySelector("#infoFull")) return;
    if(e.target.closest(".ifclose")){ const back=POPFOR; closeInfo(); back&&back.focus&&back.focus({preventScroll:true}); return; }
    const it=e.target.closest(".hasinfo"); if(it&&!e.target.closest("input,select,button,label,.infodrop")){ openInfo(it); return; }
    // anywhere on a list row opens that row's item
    const row=!e.target.closest(".infodrop,input,select,button,label")&&e.target.closest(".drawer li,#cmp .cpl li"), rit=row&&row.querySelector(":scope>.hasinfo");
    if(rit){ openInfo(rit); return; }
    if(POP&&!e.target.closest(".infopop")) closeInfo(); });
  document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&(POP||document.querySelector(".infodrop"))){ const back=POPFOR||document.querySelector(".hasinfo[aria-expanded=true]"); closeInfo(); back&&back.focus(); return; }
    const it=e.target.closest&&e.target.closest(".hasinfo"); if(it&&(e.key==="Enter"||e.key===" ")&&e.target===it){ e.preventDefault(); openInfo(it); } });
  document.querySelectorAll("#infoMode button").forEach(b=>b.addEventListener("click",()=>setInfoMode(b.dataset.m)));
  document.querySelectorAll("#statMode button").forEach(b=>b.addEventListener("click",()=>setStatMode(b.dataset.s)));
  document.querySelectorAll("#statMode button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.s===STATMODE?"true":"false"));
  setInfoMode(INFOMODE);
  (function(){ const cb=document.getElementById("infoFull"); if(!cb) return; cb.checked=INFOFULL;
    cb.addEventListener("change",()=>{ INFOFULL=cb.checked; try{ localStorage.setItem("infoFull",cb.checked?"1":"0"); }catch(e){}
      const el=POPFOR||document.querySelector(".hasinfo[aria-expanded=true]"); if(el){ closeInfo(); openInfo(el); } }); })();
}
