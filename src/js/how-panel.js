
// Core/Channels table: make the gap from the Channels column to the numbers match the gap from the Core column.
export function coreGap(){ var t=document.querySelector("#tracker table.core"); if(!t||!t.offsetWidth) return;
  var rows=[].slice.call(t.tBodies[0].rows), chn=[].slice.call(t.querySelectorAll(".chn"));
  function txt(c){ var r=document.createRange(); r.selectNodeContents(c); return r.getBoundingClientRect(); }
  chn.forEach(function(c){ c.style.paddingLeft=""; });
  for(var k=0;k<4;k++){
    var a=-1e9,b=1e9,c=-1e9,d=1e9;
    rows.forEach(function(r){ var x=r.cells; a=Math.max(a,txt(x[0]).right); b=Math.min(b,txt(x[1]).left); c=Math.max(c,txt(x[5]).right); d=Math.min(d,txt(x[6]).left); });
    var diff=(b-a)-(d-c); if(Math.abs(diff)<0.5) break;
    var pl=parseFloat(getComputedStyle(chn[0]).paddingLeft)+diff; if(pl<0) pl=0;
    chn.forEach(function(e){ e.style.paddingLeft=pl+"px"; });
  } }

// start-up: run by main.js once every part is loaded, in the original order
export function init(){
  (function(){ var b=document.getElementById("howBtn"), p=document.getElementById("howPanel"); if(!b||!p) return;
    b.hidden=false;
    b.addEventListener("click",function(){ var open=p.hidden; p.hidden=!open; b.setAttribute("aria-expanded",open?"true":"false");
      if(open){ coreGap(); try{ window.scrollTo({top:0,behavior:"smooth"}); }catch(e){ window.scrollTo(0,0); } } }); })();
  window.addEventListener("resize",coreGap);
}
