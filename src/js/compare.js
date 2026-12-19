import { aaTierFromDetails, aaTierInfo } from "./aas.js";
import { AFF_ORDER, bmaOf, castableAff } from "./affinity.js";
import { STATMODE, excBoon, xbFor, xbFull, xbFullPlain, xbHTML, xbOff, xbPad } from "./attributes.js";
import { AA_TIERS, CHARS, aaOrder, baseType, cap, rowsFromTable } from "./engine.js";
import { $, bmcOf, bwcOf, esc, fmtBmc, parseCSV, row, tierOf } from "./helpers.js";
import { hist } from "./history.js";
import { buildPoints, sel } from "./picker.js";
import { li, miscStats } from "./render.js";
import { riftList } from "./rift.js";
import { COMBO_AFF, SHEET_CSV } from "./settings.js";
import { formerSkills } from "./skills.js";
import { app } from "./state.js";
// ================= COMPARISON VIEW =================
// Two characters side by side, each worked out with the same engine as the status view (their own rows, their own start).
// Only what every status sheet has: attributes, AA's, boons, affinities, body features, paths (tiers only), skills (grade only),
// and the statistics that don't need steps, spells or skill seeds.
export const ROWS_CACHE={}, FETCHING={}, CMP_HIST={}, CMP_CUTS=[null,null];
export const rowsFor=key=>ROWS_CACHE[key]||(ROWS_CACHE[key]=rowsFromTable(CHARS[key].table()));
export function fetchChar(key){
  if(FETCHING[key]) return FETCHING[key];
  if(!SHEET_CSV) return FETCHING[key]=Promise.resolve(null);
  const builtIn=rowsFromTable(CHARS[key].table());
  return FETCHING[key]=fetch(SHEET_CSV.replace(/gid=\d+/,"gid="+CHARS[key].gid),{cache:"no-store"}).then(r=>{ if(!r.ok) throw 0; return r.text(); })
    .then(t=>{ const table=parseCSV(t); const head=(table[0]||[]).map(h=>String(h).trim());
      // only switch to the live sheet once it has the Path Progress column
      if(!head.some(h=>/^path progress/i.test(h))) return null;
      const rows=rowsFromTable(table); if(!rows.length) return null;
      // built-in rows for chapters the live sheet doesn't reach yet are kept on the end, until the sheet catches up
      const liveMax=Math.max(...rows.map(r=>r.ch)), ahead=builtIn.filter(r=>r.ch>liveMax);
      return ROWS_CACHE[key]=rows.concat(ahead); }).catch(()=>null);
}
// run fn as if the status view were showing this character (same engine, same helpers), then put everything back
export function inCtx(key,fn){
  const sv={L:app.LOGROWS,H:app.HIST,HR:app.HISTROWS,C:app.CHAR,S:app.START,P:app.POINTS,PT:app.CUR_PT};
  app.LOGROWS=rowsFor(key); app.CHAR=CHARS[key]; app.START=app.CHAR.start;
  const c=CMP_HIST[key]; if(c&&c.rows===app.LOGROWS){ app.HIST=c.H; app.HISTROWS=app.LOGROWS; } else { app.HIST=null; app.HISTROWS=null; }
  app.POINTS=buildPoints();
  try{ const out=fn(); CMP_HIST[key]={rows:app.LOGROWS,H:app.HIST}; return out; }
  finally{ app.LOGROWS=sv.L; app.HIST=sv.H; app.HISTROWS=sv.HR; app.CHAR=sv.C; app.START=sv.S; app.POINTS=sv.P; app.CUR_PT=sv.PT; }
}
// "Compared at" points, by name. ch: the chapter each character is shown at ("birth" = their newborn point;
// default = everyone not listed). To add Age 6 later: {v:"age6", label:"Age 6", ch:{bastian:39, default:42}}
export const CMP_SHARED=[{v:"birth",label:"Birth",ch:{default:"birth"}},{v:"songleaf1",label:"Songleaf Year 1",ch:{default:147}}];
export const CMP={keys:["bastian","kalin"], pts:[null,null], lock:true, shared:"songleaf1", ptab:"active", stab:"available"};

export const saveCmp=()=>{ try{ localStorage.setItem("cmp",JSON.stringify({keys:CMP.keys,lock:CMP.lock,shared:CMP.shared,ptab:CMP.ptab,stab:CMP.stab})); }catch(e){} };
// which picker point a character shows for the shared choice: "birth" = their newborn point, a chapter = their last point up to it
export function sharedPoint(P,v,key){ const o=CMP_SHARED.find(x=>x.v===v)||CMP_SHARED[CMP_SHARED.length-1]; v=o.ch[key]??o.ch.default;
  if(v==="birth"){ const i=P.findIndex(p=>/newborn/.test(p.label)); return i>=0?i:0; }
  let best=0; P.forEach((p,i)=>{ if(p.end&&(p.last??p.ch)<=+v) best=i; }); return best; }
export const isGiftedType=n=>/talented|gifted/i.test(n);
export function colData(side){
  const key=CMP.keys[side];
  return inCtx(key,()=>{
    const P=app.POINTS; let idx=CMP.lock?sharedPoint(P,CMP.shared,key):CMP.pts[side];
    if(idx==null||!P[idx]) idx=P.length-1;
    const cut=P[idx].cut, H=hist(), D=H[cut]; app.CUR_PT=D.ptypes;
    const tierOfAA=n=>AA_TIERS[String(n).toLowerCase()]||aaTierFromDetails(n)||aaTierInfo(n,cut)||0;
    const aa=aaOrder(D.advanced.items,tierOfAA);
    const done=(D.paths.items||[]).map(x=>x[0]);
    // only completed rift/dungeon paths, by name only
    const rift=riftList(cut).filter(x=>x.doneK);
    // paths: elite, advanced, basic; then highest tier, then most steps, then name
    const GO={E:0,A:1,B:2}, gr=n=>GO[baseType(D.ptypes[n]||"B")]??2, st=n=>(D.psteps||{})[n]||0, tr=n=>D.ptiers[n]||0;
    const srt=list=>[...list].sort((a,b)=>(gr(a)-gr(b))||(tr(b)-tr(a))||(st(b)-st(a))||a.localeCompare(b));
    const pli=n=>li(n,tr(n)).replace("<li><span>",`<li><span${hi("path",n)}>`);
    CMP_CUTS[side]=cut;
    const m=miscStats(cut);
    const XB=excBoon(cut);
    return {key, P, idx, name:D.name, cls:D.class, basic:D.basic, aa, xb:XB, aaSlots:D.advanced.slots, boons:D.boons,
      aff:D.affinity.items, cast:castableAff(D), affSlots:D.affinity.slots, body:D.body,
      paths:{active:srt((D.paths.items||[]).map(x=>x[0])).map(pli), dormant:srt(D.dormant).map(pli),
             completed:srt(D.completed).map(pli), rift:rift.map(x=>`<li><span${hi("rift",x.key)}>${esc(x.name)}</span></li>`)},
      pslots:D.paths.slots, nActive:done.length,
      skills:[...D.skills.items].sort((x,y)=>(tierOf(y[1])-tierOf(x[1]))||((y[5]||0)-(x[5]||0))||String(x[0]).localeCompare(String(y[0]))).map(x=>({n:x[0],g:x[1],sl:x[5]})),   /* highest grade first, then most slots, then A-Z */ skSlots:D.skills.slots,
      former:formerSkills(cut).map(f=>({n:f.name,g:f.g,sl:f.sl})),
      m, ach:app.LOGROWS.slice(0,cut).filter(r=>/^y/i.test(r.ach||"")).length };
  });
}
// clickable item: opens the same details as on the status view (built for that column's character and chapter)
export const hi=(kind,name)=>` class="hasinfo" data-info="${esc(kind+"|"+name)}" tabindex="0" role="button" aria-expanded="false"`;
export const cr=(n,v,o={})=>`<div class="cr${o.empty?" empty":""}${o.info?" hasinfo":""}${o.eq?" eq":""}"${o.info?` data-info="${esc(o.info)}" tabindex="0" role="button" aria-expanded="false"`:""}><span class="n">${n}</span>${o.chip?`<span class="chip t${tierOf(o.chip)}">${esc(o.chipText||o.chip)}</span>`:""}${o.src?`<span class="csrc">${esc(o.src)}</span>`:""}${o.pre?`<span class="cpre">${esc(o.pre)}</span>`:""}${v!=null&&v!==""?`<span class="v">${o.xp||""}${esc(v)}${o.xh||""}</span>`:""}${o.s?`<span class="s">${esc(o.s)}</span>`:""}</div>`;
export const blankRow='<div class="cr blank"><span class="n">&nbsp;</span></div>';
export const padTo=(arr,n)=>arr.concat(Array(Math.max(0,n-arr.length)).fill(blankRow));
// AA lines: when Bastian is on one side, the other side's AA's sit on Bastian's lines (Gifted-type on line 1, "-" where they have none),
// with their extras underneath. Otherwise each side keeps its own order (Gifted-type first).
// comparison value with the Exceptionalism boon: [value, options] -- added in, or shown apart
export const cxv=(c,n,v,o)=>{ const b=xbFor(n,c.xb); if((!b||v==null||!isFinite(+v))&&STATMODE==="full"&&c.xb&&c.xb.amt&&v!=null&&v!=="") return cr(esc(n),"\u200b",{...o,xh:xbFullPlain(v)});
  if(!b||v==null||!isFinite(+v)) return cr(esc(n),v,c.xb&&c.xb.amt&&STATMODE!=="consolidated"&&v!=null?{...o,xh:xbPad()}:o); return STATMODE==="separated"?cr(esc(n),v,{...o,xh:xbHTML(b)}):STATMODE==="official"?cr(esc(n),v,{...o,xh:xbOff(v,b)}):STATMODE==="full"?cr(esc(n),+v+b.amt,{...o,xh:xbFull(v,b)}):cr(esc(n),+v+b.amt,o); };
export function aaLines(cols){
  const bi=cols.findIndex(c=>c.key==="bastian"), oi=bi<0?-1:1-bi;
  const out=cols.map(c=>c.aa.map(([n,v])=>cxv(c,n,v,{info:"aa|"+n})));
  if(bi>=0&&cols[oi].key!=="bastian"){
    const base=cols[bi].aa, other=cols[oi].aa, used=new Set();
    const lines=base.map(([bn])=>{ let m=other.find(o=>!used.has(o[0])&&o[0].toLowerCase()===bn.toLowerCase());
      if(!m&&isGiftedType(bn)) m=other.find(o=>!used.has(o[0])&&isGiftedType(o[0]));
      if(m){ used.add(m[0]); return cxv(cols[oi],m[0],m[1],{info:"aa|"+m[0]}); } return cr("-",null,{empty:true}); });
    out[oi]=lines.concat(other.filter(o=>!used.has(o[0])).map(([n,v])=>cxv(cols[oi],n,v,{info:"aa|"+n})));
  }
  // no blank rows at the end: the Boons block moves up into the space
  // no "-" gaps: AAs the other character has that this one doesn't are skipped and the rest move up
  return out.map(x=>x.filter(r=>!/class="cr empty/.test(r)));
}
// body features: Aether Core and Aether Channels always on lines 1 and 2, anything else after
export function bodyLines(cols){
  const out=cols.map(c=>{ const core=c.body.find(b=>/aether core/i.test(b[0])), chan=c.body.find(b=>/aether channels/i.test(b[0])), rest=c.body.filter(b=>b!==core&&b!==chan);
    const showB=true,   /* and always the BMC/BWC */ cap=(b,isCore)=>{ const x=isCore?bmcOf(b[1],b[2]):bwcOf(b[1],b[2]); return x==null?"":`(${fmtBmc(x)} ${isCore?"BMC":"BWC"})`; };
    return [core,chan,...rest].map(b=>b?cr(esc(b[0]),b[2],{chip:b[1],info:"body|"+b[0],pre:showB&&(b===core||b===chan)?cap(b,b===core):""}):cr("-",null,{empty:true})); });
  const len=Math.max(...out.map(x=>x.length)); return out.map(x=>padTo(x,len));
}
export const evenOut=lists=>{ const len=Math.max(...lists.map(x=>x.length)); return lists.map(x=>padTo(x,len)); };
// The comparison box starts at the same left edge as the Status sheet, so the first name box is in the same spot on both tabs.
// If the box is too wide for that, it moves left only as far as it has to.
// Each comparison column is as wide as its own content (the same width in every section), so a wider character
// doesn't leave empty space in the other column. If both don't fit side by side, each gets a share in proportion to its width.
export function fitCols(bx,st){ const gs=[...bx.querySelectorAll(".cgrid")]; gs.forEach(g=>g.style.gridTemplateColumns="");
  if(innerWidth<1000) return;
  gs.forEach(g=>g.style.gridTemplateColumns="max-content max-content");
  const w=[0,0]; gs.forEach(g=>[...g.children].slice(0,2).forEach((c,i)=>{ w[i]=Math.max(w[i],Math.ceil(c.getBoundingClientRect().width)); }));
  const room=Math.min(st.getBoundingClientRect().width,1560)-2;   // the box is at most 1560px wide
  // fits: each column at its own width; too wide: each column shrinks in proportion to its width
  gs.forEach(g=>g.style.gridTemplateColumns=w[0]+w[1]<=room?`${w[0]}px minmax(${w[1]}px,1fr)`:`minmax(0,${w[0]}fr) minmax(0,${w[1]}fr)`); }
export function alignCmp(){ setTimeout(alignBrand,0); const st=$("cmp"), bx=st&&st.querySelector(".cbox"), wr=st&&st.closest(".wrap"); if(!bx||st.hidden) return;
  bx.style.marginLeft=""; fitCols(bx,st); if(innerWidth<1000) return;
  const sr=st.getBoundingClientRect(), off=wr.getBoundingClientRect().left-sr.left, room=sr.width-bx.getBoundingClientRect().width;
  bx.style.marginLeft=Math.round(Math.min(off,room))+"px"; }

// The "Gifted" title: its first letter's ink lines up with the left edge of the name box (Status or Comparison tab),
// measured in the browser's own font.
export function inkLeft(text,el){ const c=document.createElement("canvas").getContext("2d"), st=getComputedStyle(el);
  c.font=`${st.fontStyle} ${st.fontWeight} ${st.fontSize} ${st.fontFamily}`; return c.measureText(text).actualBoundingBoxLeft||0; }
export function alignBrand(){ const b=document.querySelector(".wiki-brand b"); if(!b) return;
  try{ const sel=[document.querySelector("#cmp:not([hidden]) .namesel"),$("charName")].find(x=>x&&x.offsetParent);
    b.style.marginLeft="0px"; if(!sel) return;
    const nameInk=sel.getBoundingClientRect().left;   // the name box's left edge
    const brandInk=b.getBoundingClientRect().left-inkLeft((b.textContent||"").charAt(0),b);
    b.style.marginLeft=(nameInk-brandInk)+"px"; }catch(e){} }
 

// top row lines up with the row below: "Rift Paths" above "Achievements", "Non-Active Paths" above "Misc. Statistics"
// (only when both rows are on one line each, and only if the top row still fits on one line)
export function alignRift(){ const L=d=>document.querySelector(`#drawerShow input[data-d="${d}"]`)?.closest("label");
  const pairs=[[L("rift"),L("achievements")],[L("nonactive"),L("stats")]]; if(pairs.some(p=>!p[0]||!p[1])) return;
  pairs.forEach(([t])=>t.style.marginLeft=""); document.querySelector("#drawerShow .dsrow").style.flexWrap=""; const sg=document.getElementById("infoMode"); if(sg) sg.style.marginLeft="";
  const mid=x=>{ const b=x.getBoundingClientRect(); return b.top+b.height/2; }, oneLine=row=>[...row.children].every(x=>Math.abs(mid(x)-mid(row.firstElementChild))<6);
  const r1=pairs[0][0].parentElement, r2=pairs[0][1].parentElement; if(!oneLine(r1)||!oneLine(r2)) return;
  // one at a time, left to right. The top row may run a little into the column's side padding (Non-Active Paths is a bit
  // longer than Misc. Statistics), but never past the column's edge
  r1.style.flexWrap="nowrap"; const edge=document.getElementById("drawers").getBoundingClientRect().right-4;
  pairs.forEach(([t,u])=>{ const d=u.getBoundingClientRect().left-t.getBoundingClientRect().left;
    const room=edge-r1.lastElementChild.getBoundingClientRect().right;
    const m=Math.min(d,room); if(m>0) t.style.marginLeft=m+"px"; });
  // Popup/Dropdown sits halfway between "Full breakdown" and "Rift Paths" (Rift Paths stays where it is)
  const seg=document.getElementById("infoMode"), fb=seg&&seg.previousElementSibling, rp=pairs[0][0];
  if(seg&&fb){ seg.style.marginLeft=""; const gl=seg.getBoundingClientRect().left-fb.getBoundingClientRect().right, gr=rp.getBoundingClientRect().left-seg.getBoundingClientRect().right, x=(gr-gl)/2;
    if(x>0){ seg.style.marginLeft=x+"px"; rp.style.marginLeft=Math.max(0,(parseFloat(rp.style.marginLeft)||0)-x)+"px"; } } }
  
export function renderCmp(){
  const box=$("cmp"); if(!box||box.hidden) return;
  const cols=[0,1].map(colData);
  const aa=aaLines(cols), body=bodyLines(cols);
  const boons=cols.map(c=>c.boons.map(b=>cr(esc(b),null,{info:"boon|"+b})));
  const showC=true;   /* the Comparison tab always shows castable affinities and tiers */
  const affRows=c=>!showC?c.aff.map(([n,g,v])=>cr(esc(n),v,{chip:g,info:"aff|"+n})):
    Object.entries(c.cast).sort(AFF_ORDER).map(([k,a])=>{   // same order as the status sheet
      const src=!a.via?(COMBO_AFF[k]?"T2 affinity":"T1 affinity"):COMBO_AFF[k]?"T2, "+a.via.join("+"):"T1, via "+a.via.join("+");
      const pre=`(${fmtBmc(bmaOf(a))} BWA)`;
      return a.via?cr(esc(k),a.v,{chip:a.grade,eq:true,src,pre,info:"equiv|"+k}):cr(esc(k),a.v,{chip:a.grade,src,pre,info:"aff|"+k}); });
  const aff=evenOut(cols.map(c=>{ const r=affRows(c); return r.length?r:[cr("None",null,{empty:true})]; }));
  const basic=cols.map(c=>c.basic.map(([n,v])=>cxv(c,n,v,{info:"basic|"+n})));
  const ptabs=[["active","Active"],["dormant","Dormant"],["completed","Completed"],["rift","Rift/Dungeon"]], stabs=[["available","Available"],["unavailable","Unavailable"]];
  const seg=(tabs,cur,c,attr)=>`<span class="seg spelltabs" role="group">${tabs.map(([t,l])=>`<button type="button" data-${attr}="${t}" aria-pressed="${t===cur}">${l} <i>${c[t]}</i></button>`).join("")}</span>`;
  $("cmpCols").innerHTML=`
    <div class="cgrid chead">${cols.map((c,i)=>`<div>
      <div class="cname"><select class="namesel" data-side="${i}" aria-label="Character ${i+1}">${Object.keys(CHARS).map(k=>`<option value="${k}"${k===c.key?" selected":""}>${esc(k==="bastian"?"Sebastian":k===c.key?c.name:CHARS[k].start.name)}</option>`).join("")}</select>
        ${CMP.lock?"":`<span class="pk">Status at <select data-pside="${i}">${c.P.map((p,j)=>`<option value="${j}"${j===c.idx?" selected":""}>${esc(p.label)}</option>`).reverse().join("")}</select></span>`}
        <span class="ccls">Class: <b>${esc(c.cls)}</b></span>
        ${i===0?"":`<span class="lock"><label class="lk"><input type="checkbox" id="cmpLock"${CMP.lock?" checked":""} title="Show both at the same point">Both at</label>${CMP.lock?`<select id="cmpShared" aria-label="Both shown at">${CMP_SHARED.map(o=>`<option value="${o.v}"${o.v===CMP.shared?" selected":""}>${esc(o.label)}</option>`).join("")}</select>`:""}</span>`}</div></div>`).join("")}</div>
    <div class="csec"><div class="cgrid">${cols.map((c,i)=>`<div data-cside="${i}"><div class="blks">
      <div class="blk"><div class="bt">Basic Attributes</div>${basic[i].join("")}</div>
      <div class="stk"><div class="blk"><div class="bth"><span class="bt">Advanced Attributes</span><span class="cnt hasinfo" data-info="slots|aa" tabindex="0" role="button" aria-expanded="false">${c.aa.length}/${c.aaSlots??"?"}</span></div>${aa[i].join("")}</div>
        ${c.boons.length?`<div class="blk"><div class="bth"><span class="bt">Boons</span><span class="cnt">(${c.boons.length})</span></div>${boons[i].join("")}</div>`:""}</div>
      <div class="stk chipcol"><div class="blk"><div class="bth"><span class="bt">Affinity</span><span class="cnt hasinfo" data-info="slots|affinity" tabindex="0" role="button" aria-expanded="false">${c.aff.length}/${c.affSlots??"?"}</span></div>${aff[i].join("")}</div>
        <div class="blk"><div class="bth"><span class="bt">Body Features</span><span class="cnt">(${c.body.length})</span></div>${body[i].join("")}</div></div>
    </div></div>`).join("")}</div></div>
    <div class="csec"><div class="cgrid">${cols.map((c,i)=>{ const pc={active:c.paths.active.length,dormant:c.paths.dormant.length,completed:c.paths.completed.length,rift:c.paths.rift.length};
      const sc={available:c.skills.length,unavailable:c.former.length}, sk=CMP.stab==="available"?c.skills:c.former;
      return `<div data-cside="${i}"><div class="blks">
      <div class="blk grow"><div class="bth"><span class="bt">Paths</span><span class="cnt">${pc.active}/${c.pslots??10}</span></div>${seg(ptabs,CMP.ptab,pc,"ptab")}
        <ul class="cpl">${c.paths[CMP.ptab].join("")||'<li class="empty">None</li>'}</ul></div>
      <div class="blk grow"><div class="bth"><span class="bt">Skills</span><span class="cnt hasinfo" data-info="slots|skill" tabindex="0" role="button" aria-expanded="false">${c.skills.reduce((t,s)=>t+(s.sl||0),0)}/${c.skSlots??"?"} slots</span></div>${seg(stabs,CMP.stab,sc,"stab")}
        <div class="skl">${sk.length?sk.map(s=>cr(esc(s.n),null,{chip:s.g,s:s.sl?`${s.sl} slot${s.sl>1?"s":""}`:"",info:"skill|"+s.n})).join(""):cr("None",null,{empty:true})}</div></div>
    </div></div>`; }).join("")}</div></div>
    <div class="csec"><div class="cgrid">${cols.map((c,i)=>{ const m=c.m, tot=o=>o.B+o.A+o.E;
      return `<div data-cside="${i}"><div class="bt mt">Misc. Statistics</div><div class="mst">
      <table class="ptab"><thead><tr><th>Paths</th>${["Basic","Advanced","Elite","Total"].map(h=>`<th><span class="lg">${h}</span><span class="sh">${h[0]}</span></th>`).join("")}</tr></thead><tbody>
        <tr><td>obtained</td><td>${m.po.B}</td><td>${m.po.A}</td><td>${m.po.E}</td><td>${tot(m.po)}</td></tr>
        <tr><td>completed</td><td>${m.pc.B}</td><td>${m.pc.A}</td><td>${m.pc.E}</td><td>${tot(m.pc)}</td></tr></tbody></table>
      <div class="pairs">${[["AA's earned",m.aaE,"stat|aaearned"],["AA's evolved",m.aaEv,"stat|aaevolved"],["AA slots added",m.aaSl,"added|aa"],["Affinity slots added",m.afSl,"added|affinity"],["Skill slots added",m.skSl,"added|skill"],["Body features added",m.body],["Boons earned",m.boons],["Achievements",c.ach==null?"-":c.ach,"stat|achievements"]].map(([l,v,inf])=>cr(esc(l),v,inf?{info:inf}:{})).join("")}</div>
      </div></div>`; }).join("")}</div></div>`;
  alignCmp();
}

// start-up: run by main.js once every part is loaded, in the original order
export function init(){
  (function(){ try{ const s=JSON.parse(localStorage.getItem("cmp")||"null"); if(s){ if(Array.isArray(s.keys)&&s.keys.every(k=>CHARS[k])) CMP.keys=s.keys;
    if(typeof s.lock==="boolean") CMP.lock=s.lock; if(CMP_SHARED.some(o=>o.v===s.shared)) CMP.shared=s.shared;
    if(["active","dormant","completed","rift"].includes(s.ptab)) CMP.ptab=s.ptab; if(["available","unavailable"].includes(s.stab)) CMP.stab=s.stab; } }catch(e){} })();
  window.addEventListener("resize",()=>alignCmp());
  alignBrand();
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(()=>{ alignCmp(); alignBrand(); });
  window.addEventListener("resize",()=>alignBrand());
  alignRift();
  window.addEventListener("resize",alignRift);
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(alignRift);
  document.addEventListener("change",e=>{ const t=e.target; if(!t.closest||!t.closest("#cmp")) return;
    if(t.dataset&&t.dataset.ctog){ const o=$(t.dataset.ctog); if(o){ o.checked=t.checked; o.dispatchEvent(new Event("change")); } renderCmp(); return; }
    if(t.id==="cmpLock"){ if(!t.checked) CMP.pts=[0,1].map(s=>inCtx(CMP.keys[s],()=>sharedPoint(app.POINTS,CMP.shared,CMP.keys[s])));   // unlocking keeps each column where it was
      CMP.lock=t.checked; saveCmp(); renderCmp(); return; }
    if(t.id==="cmpShared"){ CMP.shared=t.value; saveCmp(); renderCmp(); return; }
    if(t.dataset.side!=null){ const s=+t.dataset.side; CMP.keys[s]=t.value; CMP.pts[s]=null; saveCmp(); renderCmp(); fetchChar(t.value).then(r=>{ if(r) renderCmp(); }); return; }
    if(t.dataset.pside!=null){ CMP.pts[+t.dataset.pside]=+t.value; renderCmp(); } });
  document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("#cmp button[data-ptab],#cmp button[data-stab]"); if(!b) return;
    if(b.dataset.ptab) CMP.ptab=b.dataset.ptab; else CMP.stab=b.dataset.stab; saveCmp(); renderCmp(); });
}
