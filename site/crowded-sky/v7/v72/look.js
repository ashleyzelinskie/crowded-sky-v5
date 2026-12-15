(function w(){
  const Lab=window.CrowdedSkyLab; if(!(Lab&&Lab.call&&Lab.post&&Lab.post.length)) return setTimeout(w,200);
  window.__darkLo = window.__darkLo ?? 0.16;
  const orig=Lab.call; let done=null;
  Lab.call=function(s,c){
    if(!done && s && s.children){ const m=s.children[0]&&s.children[0].material; if(m&&m.uniforms&&m.uniforms.tV5){
      m.uniforms.uLo={value:window.__darkLo};
      m.fragmentShader=m.fragmentShader.replace('uniform int uMode;','uniform int uMode; uniform float uLo;')
        .replace(/if \(uMode == 0\)\s*c = 1\. - \(1\. - a\) \* \(1\. - h \* \.38\);/,
                 'if (uMode == 0) { vec3 d = clamp((a - uLo) / (1. - uLo), 0., 1.); d = pow(d, vec3(.92)); float db = step(.5, h.b - h.r); vec3 hh = h * .38 * (1. - db) + vec3(.78, .8, .86) * db; c = 1. - (1. - d) * (1. - hh); }');
      m.needsUpdate=true; done=m; } }
    if(done) done.uniforms.uLo.value=window.__darkLo;
    return orig.apply(this,arguments); };
})();
(function w(){ const Lab=window.CrowdedSkyLab; if(!(Lab&&Lab.pass)) return setTimeout(w,200);
  if(Lab.__noFloor) return; Lab.__noFloor=true; const o=Lab.pass;
  Lab.pass=function(mat,t){ if(mat&&mat.uniforms&&mat.uniforms.uFloor&&!window.__keepFloor) mat.uniforms.uFloor.value=0; return o.apply(this,arguments); }; })();
(function(){ const s=document.createElement('style'); s.id='v6-no-bottom-timeline'; s.textContent='#timeline{display:none!important}'; (document.head||document.documentElement).appendChild(s); })();

(function w(){ if(!(document.body && document.getElementById('tl-obj-count') && typeof projVisibleCount!=='undefined')) return setTimeout(w,200);
  if(document.getElementById('v6-count')) return;
  const s=document.createElement('style'); s.textContent='#state-label{display:none!important}'+
    '#v6-count{position:fixed;z-index:10;pointer-events:none;font:11px/1 "Courier New",monospace;letter-spacing:.22em;color:rgba(232,232,232,.75);white-space:nowrap;text-align:right;transform:translateY(-50%)}'+
    '#v6-count b{font-weight:bold;color:rgba(232,232,232,.95)}';
  document.head.appendChild(s);
  const el=document.createElement('div'); el.id='v6-count'; document.body.appendChild(el);
  const src=document.getElementById('tl-obj-count'), btn=document.getElementById('info-toggle');
  let last='';
  (function tick(){ requestAnimationFrame(tick);
    const tot=parseInt((src.textContent||'').replace(/[^0-9]/g,''),10); if(!tot) return;
    const proj=projVisibleCount||0, orbit=tot-proj;
    const html= (proj>0 ? '<b>'+orbit.toLocaleString()+'</b> &nbsp;+&nbsp; <b>'+proj.toLocaleString()+'</b>'
                       : '<b>'+orbit.toLocaleString()+'</b>') + ' &nbsp;&nbsp; <b>'+new Date(simTime).toISOString().slice(0,10)+'</b>';   // 7.4: and the sky's date
    if(html!==last){ el.innerHTML=html; last=html; }
    const r=btn&&btn.getBoundingClientRect();
    if(r&&r.width){ el.style.right=(innerWidth-r.left+10)+'px'; el.style.top=(r.top+r.height/2)+'px'; el.style.bottom=''; }
    else { el.style.right='24px'; el.style.top=''; el.style.bottom='24px'; el.style.transform='none'; }
  })();
})();

(function(){ if(document.getElementById('v6-corner')) return; const s=document.createElement('style'); s.id='v6-corner'; s.textContent=
 '#info-toggle{bottom:14px!important;right:14px!important;width:18px!important;height:18px!important;border-radius:0!important;background:transparent!important;border:1px solid rgba(232,232,232,.3)!important;opacity:.7!important}'+
 '#info-toggle svg{width:10px!important;height:10px!important;stroke:rgba(232,232,232,.6)!important;stroke-width:1.4!important}'+
 '#info-toggle:hover,body.corner-hover #info-toggle{opacity:1!important;border-color:rgba(232,232,232,.6)!important}'+
 '#info-toggle:hover svg{stroke:rgba(232,232,232,.95)!important}'+
 '#info-toggle.active{border-color:rgba(232,232,232,.85)!important;background:transparent!important;opacity:1!important}'+
 '#info-toggle.active svg{stroke:rgba(232,232,232,1)!important}'+
 '#v6-count{font-size:10px!important;color:rgba(232,232,232,.5)!important}#v6-count b{color:rgba(232,232,232,.8)!important}';
 (document.head||document.documentElement).appendChild(s); })();

(function w(){ const b=document.getElementById('info-toggle'); if(!b) return setTimeout(w,200); if(b.dataset.v6) return; b.dataset.v6='1';
  b.title='Show / hide the object record';
  b.innerHTML='<svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges"><line x1="9.5" y1="1" x2="9.5" y2="15"/><line x1="11.5" y1="4.5" x2="15" y2="4.5"/><line x1="11.5" y1="7.5" x2="15" y2="7.5"/><line x1="11.5" y1="10.5" x2="14" y2="10.5"/></svg>';
  const s=document.createElement('style'); s.textContent='#info-toggle svg{width:14px!important;height:14px!important;stroke-width:1!important}'; document.head.appendChild(s);
})();

(function w(){ const dp=document.getElementById('data-panel'); if(!dp||!document.head) return setTimeout(w,200); if(dp.dataset.v6) return; dp.dataset.v6='1';
  const INK='232,232,232', COL={GOVERNMENT:'70,140,255',MILITARY:'70,140,255',COMMERCIAL:'214,128,64',PRIVATE:'214,128,64',DEBRIS:'150,154,165'};
  const s=document.createElement('style'); s.textContent=
   '#data-panel{background:rgba(15,15,15,.88)!important;border-left:1px solid rgba('+INK+',.14)!important;font-family:"Courier New",monospace!important}'+
   '#data-panel *{font-family:"Courier New",monospace!important;-webkit-background-clip:border-box!important;background-clip:border-box!important;animation:none!important}'+
   '#data-panel .cp-name{color:rgba('+INK+',.96)!important;letter-spacing:.08em!important;font-weight:normal!important}'+
   '#data-panel .cp-norad,#data-panel .cp-year{color:rgba('+INK+',.45)!important}'+
   '#data-panel .cp-l{color:rgba('+INK+',.42)!important}'+
   '#data-panel .cp-v{color:rgba('+INK+',.88)!important}'+
   '#data-panel .cp-grid,#data-panel .cp-note,#data-panel .cp-notice{border-color:rgba('+INK+',.10)!important}'+
   '#data-panel .cp-note{color:rgba('+INK+',.6)!important}'+
   '#data-panel .cp-warn{color:rgba('+INK+',.8)!important;border-color:rgba('+INK+',.28)!important;background:transparent!important}'+
   '#data-panel .cp-proj,#data-panel .cp-notice{color:rgba('+INK+',.55)!important}'+
   '#data-panel .cp-badge{border-radius:0!important;opacity:1!important;background:transparent!important}';
  document.head.appendChild(s);
  const LBL={'RAAN':'Equator Crossing','Mean Anomaly':'Position in Orbit','Rev / Day':'Orbits per Day','Epoch':'Measured',
             'Orbital Period':'Time per Orbit','Inclination':'Tilt to Equator','Eccentricity':'Orbit Shape (0 = circle)'};
  function fix(){
    dp.querySelectorAll('.cp-l').forEach(e=>{ const t=e.textContent.trim(); if(LBL[t]) e.textContent=LBL[t]; });
    const n=dp.querySelector('.cp-norad'); if(n && /^NORAD/i.test(n.textContent.trim())) n.textContent=n.textContent.trim().replace(/^NORAD\s*/i,'CATALOGUE NO. ');
    const b=dp.querySelector('.cp-badge'); if(b){ const k=Object.keys(COL).find(k=>b.textContent.toUpperCase().includes(k)); const c=k?COL[k]:INK; b.style.setProperty('color','rgba('+c+',1)','important'); b.style.setProperty('border-color','rgba('+c+',.8)','important'); }
  }
  new MutationObserver(fix).observe(dp,{childList:true,subtree:true,characterData:true}); fix();
})();

(function(){ if(document.getElementById('v6-card-air')) return; const s=document.createElement('style'); s.id='v6-card-air'; s.textContent=
 '#data-panel{overflow-y:auto!important;scrollbar-width:none}#data-panel::-webkit-scrollbar{display:none}'+
 '#data-panel .cp-top{margin-bottom:22px!important}'+
 '#data-panel .cp-name{margin-bottom:10px!important;line-height:1.25!important}'+
 '#data-panel .cp-norad{margin-bottom:30px!important}'+
 '#data-panel .cp-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:24px 20px!important;padding-top:26px!important}'+
 '#data-panel .cp-f.w2,#data-panel .cp-f.w3{grid-column:span 2!important}'+
 '#data-panel .cp-l{margin-bottom:7px!important;white-space:nowrap}'+
 '#data-panel .cp-v{line-height:1.45!important}'+
 '#data-panel .cp-warn{margin-top:30px!important;padding:10px 12px!important;line-height:1.7!important}'+
 '#data-panel .cp-proj{margin-top:18px!important}'+
 '#data-panel .cp-note{margin-top:30px!important;padding-top:24px!important;line-height:1.85!important}'+
 '#data-panel .cp-notice{margin-top:26px!important;padding-top:18px!important;line-height:1.8!important}';
 (document.head||document.documentElement).appendChild(s); })();

(function(){ if(document.getElementById('v6-toggle-fix')) return; const s=document.createElement('style'); s.id='v6-toggle-fix'; s.textContent=
 'html body #info-toggle,html body #info-toggle.active{border-color:rgba(232,232,232,.55)!important;box-shadow:none!important;background:transparent!important}'+
 'html body #info-toggle:hover{border-color:rgba(232,232,232,.85)!important}'+
 'html body #info-toggle svg,html body #info-toggle.active svg{stroke:rgba(232,232,232,.85)!important;color:rgba(232,232,232,.85)!important}';
 (document.head||document.documentElement).appendChild(s); })();

(function w(){ const b=document.getElementById('info-toggle'); if(!b) return setTimeout(w,200); if(b.dataset.v6ink) return; b.dataset.v6ink='1';
  b.style.setProperty('border-color','rgba(232,232,232,.55)','important'); b.style.setProperty('box-shadow','none','important'); })();

(function(){ if(document.getElementById('v6-notice-fix')) return; const s=document.createElement('style'); s.id='v6-notice-fix'; s.textContent=
 'html body #data-panel .cp-notice{background:none!important;-webkit-text-fill-color:rgba(232,232,232,.6)!important;color:rgba(232,232,232,.6)!important;font-size:10px!important;letter-spacing:.18em!important;line-height:1.8!important}';
 (document.head||document.documentElement).appendChild(s); })();

// V6 card: long text breaks between whole phrases: a bracketed part stays on one line, numbers stay with their units, long names step down in size
(function w(){ const dp=document.getElementById('data-panel'); if(!dp||!document.head) return setTimeout(w,200); if(dp.dataset.v6wrap) return; dp.dataset.v6wrap='1';
  const s=document.createElement('style'); s.textContent='html body #data-panel .cp-name,html body #data-panel .cp-v{overflow-wrap:normal!important;word-break:normal!important;hyphens:none!important;text-wrap:balance}';
  document.head.appendChild(s);
  const NB='\u00a0';
  const keep=(t)=>t.replace(/\(([^)]*)\)/g,(m)=>m.replace(/ /g,NB)).replace(/(\d) (km|min|UTC)\b/g,'$1'+NB+'$2');
  function fix(){
    dp.querySelectorAll('.cp-name,.cp-v,.cp-note').forEach(e=>{ if(e.children.length) return; const t=e.textContent, k=keep(t); if(k!==t) e.textContent=k; });
    const n=dp.querySelector('.cp-name'); if(n){ const L=n.textContent.length; n.style.setProperty('font-size', L>26?'.62em':L>18?'.78em':'', L>18?'important':''); }
  }
  new MutationObserver(()=>setTimeout(fix,0)).observe(dp,{childList:true,subtree:true}); setTimeout(fix,0);
})();

// V7: square screens. (1) The overview widens its lens just enough that the whole time ring and its labels fit the narrow side;
// close-ups keep v5's lens. (2) Interface scaling uses whole steps only (1x, 2x, 3x) so the square-bit type never blurs,
// and the record card gets a proper width on a square screen instead of a squeezed 26% strip.
(function w(){ if(typeof camera==='undefined'||typeof renderer==='undefined'||!document.head||!window.__responsive) return setTimeout(w,200); if(window.__squareOn) return; window.__squareOn=true;
  const FOV=camera.fov, HALF=9.3, BASE=18;      // HALF: ring radius 7.6 + its labels, in Earth radii, at the overview distance
  (function lens(){ requestAnimationFrame(lens);
    const a=innerWidth/innerHeight, need=Math.atan(HALF/BASE/Math.min(1,a))*2*180/Math.PI, fit=Math.max(FOV, need);
    const d=camera.position.length(), k=Math.max(0,Math.min(1,(d-8)/9)), f=FOV+(fit-FOV)*k;
    if(Math.abs(camera.fov-f)>1e-3){ camera.fov=f; camera.updateProjectionMatrix(); } })();
  const st=document.createElement('style'); st.id='v7-square'; st.textContent=
    'html body #binary,html body #info-toggle{zoom:var(--ki)!important}'+
    'html body #data-panel{width:min(42vw, max(26vw, calc(340px * var(--ki))))!important;padding:calc(26px * var(--ki)) calc(22px * var(--ki))!important}'+
    'html body #data-panel > *{zoom:var(--ki)!important}';
  document.head.appendChild(st);
  const setK=()=>{ const k=innerHeight/711; document.documentElement.style.setProperty('--ki', String(Math.max(1, Math.floor(k+.15)))); };
  addEventListener('resize', ()=>setTimeout(setK,60)); setK();
})();

(function(){ if(document.getElementById('v7-count-top')) return; const s=document.createElement('style'); s.id='v7-count-top'; s.textContent='html body #v6-count{z-index:1000!important}html body #info-toggle{z-index:1001!important}'; (document.head||document.documentElement).appendChild(s); })();
