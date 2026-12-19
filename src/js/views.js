import { CMP, inkLeft, renderCmp, rowsFor } from "./compare.js";
import { loadDetails } from "./details-tab.js";
import { CHARS } from "./engine.js";
import { $, parseCSV } from "./helpers.js";
import { fetchChar, sel, start } from "./picker.js";
import { DETAILS_CSV } from "./settings-details.js";
import { app } from "./state.js";
// ----- switching between the Status and Comparison views (the two buttons at the top) -----
export const isCmpView=()=>location.hash==="#compare";
export function setView(){ setTimeout(()=>alignBrand(),0); const cmp=isCmpView();
  document.querySelectorAll("#tracker .sheet,#tracker .log").forEach(el=>el.hidden=cmp);
  $("cmp").hidden=!cmp;
  $("navStatus").classList.toggle("primary",!cmp); $("navCompare").classList.toggle("primary",cmp);
  $("navStatus").toggleAttribute("aria-current",!cmp); $("navCompare").toggleAttribute("aria-current",cmp);
  if(cmp){ renderCmp(); CMP.keys.forEach(k=>fetchChar(k).then(r=>{ if(r&&isCmpView()) renderCmp(); })); }
}

// Character selector (the name on the status sheet): each character reads its own tab; the choice is remembered per browser
export let LOADSEQ=0;
export function loadChar(key){
  if(!CHARS[key]) key="bastian";
  app.CHAR=CHARS[key]; app.START=app.CHAR.start; const seq=++LOADSEQ;
  $("charName").value=key; try{ localStorage.setItem("char",key); }catch(e){}
  const link=$("sheetLink"); if(link) link.href="https://docs.google.com/spreadsheets/d/1gzd7jRoDzpaww3hXswxCaZoNXeBKsRHsLPJjdZnG6I0/edit?usp=sharing"+(app.CHAR.gid?"#gid="+app.CHAR.gid:"");   /* the shared link; other characters open on their own tab */
  const first=rowsFor(key);
  start(first);
  fetchChar(key).then(rows=>{ if(rows&&rows!==first&&seq===LOADSEQ) start(rows); });
}

export function alignBrand(){ const b=document.querySelector(".wiki-brand b"); if(!b) return;
  try{ const sel=[document.querySelector("#cmp:not([hidden]) .namesel"),$("charName")].find(x=>x&&x.offsetParent);
    b.style.marginLeft="0px"; if(!sel) return;
    const nameInk=sel.getBoundingClientRect().left;   // the name box's left edge
    const brandInk=b.getBoundingClientRect().left-inkLeft((b.textContent||"").charAt(0),b);
    b.style.marginLeft=(nameInk-brandInk)+"px"; }catch(e){} }

// start-up: run by main.js once every part is loaded, in the original order
export function init(){
  $("navCompare").addEventListener("click",e=>{ e.preventDefault(); if(!isCmpView()){ try{ history.pushState(null,"","#compare"); }catch(x){ location.hash="compare"; } } setView(); });
  $("navStatus").addEventListener("click",e=>{ e.preventDefault(); if(isCmpView()){ const P=app.POINTS[+sel.value]; try{ history.pushState(null,"",P&&P.end&&+sel.value!==app.POINTS.length-1?"#ch-"+(P.last??P.ch):location.pathname+location.search); }catch(x){ location.hash=""; } } setView(); });
  window.addEventListener("popstate",setView);
  $("charName").addEventListener("change",e=>{ loadChar(e.target.value); setTimeout(alignBrand,50); });
  { let k="bastian"; try{ k=localStorage.getItem("char")||k; }catch(e){} loadChar(k); }
  setView();
  if(DETAILS_CSV) fetch(DETAILS_CSV,{cache:"no-store"}).then(r=>{ if(!r.ok) throw 0; return r.text(); })
    .then(t=>{ const table=parseCSV(t); if(/^category/i.test(String((table[0]||[])[0]||"").trim())) loadDetails(table); }).catch(()=>{});
}
