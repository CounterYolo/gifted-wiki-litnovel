// ----- switching between the Status and Comparison views (the two buttons at the top) -----
const isCmpView=()=>location.hash==="#compare";
function setView(){ setTimeout(()=>alignBrand(),0); const cmp=isCmpView();
  document.querySelectorAll("#tracker .sheet,#tracker .log").forEach(el=>el.hidden=cmp);
  $("cmp").hidden=!cmp;
  $("navStatus").classList.toggle("primary",!cmp); $("navCompare").classList.toggle("primary",cmp);
  $("navStatus").toggleAttribute("aria-current",!cmp); $("navCompare").toggleAttribute("aria-current",cmp);
  if(cmp){ renderCmp(); CMP.keys.forEach(k=>fetchChar(k).then(r=>{ if(r&&isCmpView()) renderCmp(); })); }
}
$("navCompare").addEventListener("click",e=>{ e.preventDefault(); if(!isCmpView()){ try{ history.pushState(null,"","#compare"); }catch(x){ location.hash="compare"; } } setView(); });
$("navStatus").addEventListener("click",e=>{ e.preventDefault(); if(isCmpView()){ const P=POINTS[+sel.value]; try{ history.pushState(null,"",P&&P.end&&+sel.value!==POINTS.length-1?"#ch-"+(P.last??P.ch):location.pathname+location.search); }catch(x){ location.hash=""; } } setView(); });
window.addEventListener("popstate",setView);
// Character selector (the name on the status sheet): each character reads its own tab; the choice is remembered per browser
let LOADSEQ=0;
function loadChar(key){
  if(!CHARS[key]) key="bastian";
  CHAR=CHARS[key]; START=CHAR.start; const seq=++LOADSEQ;
  $("charName").value=key; try{ localStorage.setItem("char",key); }catch(e){}
  const link=$("sheetLink"); if(link) link.href="https://docs.google.com/spreadsheets/d/1gzd7jRoDzpaww3hXswxCaZoNXeBKsRHsLPJjdZnG6I0/edit?usp=sharing"+(CHAR.gid?"#gid="+CHAR.gid:"");   /* the shared link; other characters open on their own tab */
  const first=rowsFor(key);
  start(first);
  fetchChar(key).then(rows=>{ if(rows&&rows!==first&&seq===LOADSEQ) start(rows); });
}
$("charName").addEventListener("change",e=>{ loadChar(e.target.value); setTimeout(alignBrand,50); });
{ let k="bastian"; try{ k=localStorage.getItem("char")||k; }catch(e){} loadChar(k); }
setView();
if(DETAILS_CSV) fetch(DETAILS_CSV,{cache:"no-store"}).then(r=>{ if(!r.ok) throw 0; return r.text(); })
  .then(t=>{ const table=parseCSV(t); if(/^category/i.test(String((table[0]||[])[0]||"").trim())) loadDetails(table); }).catch(()=>{});
