import { affFor, castableAff } from "./affinity.js";
import { descPH, detail } from "./details-tab.js";
import { splitVer, verStatus } from "./engine.js";
import { $, esc } from "./helpers.js";
import { hist, rowCh } from "./history.js";
import { markInfo, prog } from "./popups.js";
import { LASTS, renderDrawers } from "./render.js";
import { app } from "./state.js";
// Spells (SPEC 5): spell history and versions, circles, the spell popup, distinct-spell counts.
// a spell's circle: from its rows, or else from the Details tab ("2 circle", "cantrip")
export const spellCircle=(name,c)=>{ if(c!=null) return c; const d=detail("Spell",name), g=String(d&&d.grade||"");
  const m=g.match(/(\d+)\s*(?:st|nd|rd|th)?\s*circle/i); return m?+m[1]:/cantrip/i.test(g)?0:null; };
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
export const spellSrc=(k,name)=>"";
export function spellsOf(aff,cut){ const h=spellHist(cut), D=hist()[cut];
  return Object.entries(h).filter(([,o])=>o.aff===aff).map(([n,o])=>`${n}${o.ver>1?" v"+o.ver:""} (${o.circle??"?"}C${o.now==="lost"?", lost":o.now==="relearning"?`, learning v${o.next}`:o.learned?"":", in progress"})`); }
export const SPELL_EV={learning:"Started learning",learned:"Learned",relearning:"Started learning",relearned:"Learned",lost:"Lost"};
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
export function distinctSpells(cut){ const sh=spellHist(cut);
  return Object.entries(sh).map(([n,o])=>{ const e=o.ev.find(e=>e.st==="learned"||e.st==="relearned"); return e?{n,k:e.k,circle:spellCircle(n,o.circle),aff:o.aff}:null; }).filter(Boolean).sort((a,b)=>a.k-b.k); }

// the Spells drawer (SPEC 5.4): tabs Learned, In-Progress, Lost
export let SPELLTAB="learned";
export function renderSpellsDrawer(S){
  const aff=castableAff(S);
  // order: by how strong the affinity is (own or reached through a combined one alike: Shadow, then Dream, then Life),
  // then circle, then name; unaspected spells always last
  const grp=a=>/^unaspected$/i.test(a||"")?1:0;
  const order=(x,y)=>(grp(x.affinity)-grp(y.affinity))||((affFor(aff,y.affinity)?.rank||0)-(affFor(aff,x.affinity)?.rank||0))||((spellCircle(x.name,x.circle)||0)-(spellCircle(y.name,y.circle)||0))||x.name.localeCompare(y.name);
  // tab "learned": the version he knows (v1 isn't shown; v2, v3… are); one being improved stays listed, greyed, with (RLIP)
  // tab "progress": the version being learned, then (Learning)
  const spellLi=(s,tab)=>{ const rl=s.status==="relearning";
    const tail=tab==="progress"?`<span class="splbl">(Learning)${rl?'<span title="re-learning or learning a better version">*</span>':""}</span>`:tab==="learned"&&rl?'<span class="splbl rlip">(RLIP)</span>':"";
    const vn=tab==="progress"?s.next:s.ver, ver=vn>1?`<span class="spv">v${vn}</span>`:"";
    return `<li><span${tab==="learned"&&rl?' class="sprl" title="being re-learned"':""}>${esc(s.name)}${ver}<span class="ptype ${affFor(aff,s.affinity)?.tc||"t1"}">(${circ(spellCircle(s.name,s.circle))}-${esc(s.affinity||"?")})</span>${tail}</span>${s.wasLearning?'<span class="sub">was in progress</span>':""}</li>`; };
  // a spell is lost when the sheet says so, or when Bastian can no longer cast its affinity at all
  const lost=sp=>sp.status==="lost"||(sp.affinity&&!/^unaspected$/i.test(sp.affinity)&&!aff[sp.affinity]);
  // a spell being re-learned is listed and counted under Learned (greyed, with RLIP), and under In-Progress as +N*
  const groups={learned:S.spells.filter(x=>!lost(x)&&(x.status==="learned"||x.status==="relearning")),progress:S.spells.filter(x=>!lost(x)&&(x.status==="learning"||x.status==="relearning")),
    lost:S.spells.filter(lost).map(x=>({...x,wasLearning:x.status==="learning"}))};
  // tabs: none before his first spell; Learned and In-Progress once he has one; Lost only once a spell has been lost
  const anySpell=S.spells.length>0, anyLost=groups.lost.length>0;
  const tabsEl=$("spellTabs"); if(tabsEl) tabsEl.hidden=!anySpell;
  const lostBtn=document.querySelector('#spellTabs button[data-t="lost"]'); if(lostBtn) lostBtn.hidden=!anyLost;
  const tab=(SPELLTAB==="lost"&&!anyLost)?"learned":SPELLTAB;
  const list=groups[tab]||[];
  $("spellCount").textContent=`(${groups.learned.length})`;
  // In-Progress: brand new spells, then +N* for spells being re-learned or learned in a better version
  const nNew=groups.progress.filter(x=>x.status==="learning").length, nRe=groups.progress.filter(x=>x.status==="relearning").length;
  document.querySelectorAll("#spellTabs button").forEach(b=>{ const t=b.dataset.t, i=b.querySelector("i");
    if(t==="progress"){ i.textContent=nNew+(nRe?` +${nRe}*`:""); i.title=nRe?`${nNew} new; ${nRe} being re-learned or learned in a better version`:""; } else { i.textContent=groups[t].length; i.title=""; } b.setAttribute("aria-pressed",b.dataset.t===tab?"true":"false"); });
  $("spells").innerHTML=list.length?[...list].sort(order).map(x=>spellLi(x,tab)).join(""):'<li class="empty">None</li>';
}

// start-up: run by main.js once every part is loaded, in the original order (was part of render.js start-up)
export function init(){
  (function(){ try{ const v=localStorage.getItem("spellTab"); if(["learned","progress","lost"].includes(v)) SPELLTAB=v; }catch(e){} })();
  document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("#spellTabs button"); if(!b) return;
    e.preventDefault(); const dd=b.closest("details"); if(dd&&!dd.open) dd.open=true; SPELLTAB=b.dataset.t; try{ localStorage.setItem("spellTab",SPELLTAB); }catch(e){} if(LASTS){ renderDrawers(LASTS); markInfo(); } });
}
