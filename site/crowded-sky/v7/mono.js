
// V6 black & white: no colour anywhere except the ground; debris shown only by its moving stroke (v5's dark debris dots off)
(function w(){ const Lab=window.CrowdedSkyLab, P=window.__pricks; if(!(Lab&&Lab.call&&P&&P.dMat&&document.head)) return setTimeout(w,200);
  if(window.__bwOn) return; window.__bwOn=true;
  P.dMat.visible=false;
  const o=Lab.call; let done=false;
  Lab.call=function(s,c){ if(!done&&s&&s.children){ const m=s.children[0]&&s.children[0].material; if(m&&m.uniforms&&m.uniforms.tV5){
      m.fragmentShader=m.fragmentShader.replace('gl_FragColor = vec4(c, 1.);','float lum = dot(c, vec3(.2126, .7152, .0722)); gl_FragColor = vec4(vec3(lum), 1.);');
      m.needsUpdate=true; done=true; } }
    return o.apply(this,arguments); };
  const INK='232,232,232', s=document.createElement('style'); s.id='v6-bw'; s.textContent=
   
   
   '#data-panel .cp-badge{color:rgba('+INK+',1)!important;border-color:rgba('+INK+',.8)!important}';
  document.head.appendChild(s);
})();

(function w(){ const R=window.__relief; if(!(R&&R.hMat)) return setTimeout(w,200); if(R.__noDebrisMounds) return; R.__noDebrisMounds=true;
  R.hMat.fragmentShader=R.hMat.fragmentShader.replace('if (vDeb > .5) {','if (vDeb > .5) { discard;'); R.hMat.needsUpdate=true; })();

// V6 mono: objects drawn as type only. Public = white number; private = black block, number cut through; debris = moving stroke.
(function w(){ const Lab=window.CrowdedSkyLab, P=window.__pricks, R=window.__relief;
  if(!(Lab&&Lab.call&&P&&P.oMat&&P.dMat&&P.C&&R&&R.hMat&&typeof rebuildGeometry==='function'&&typeof PROJ_OBJS!=='undefined')) return setTimeout(w,200);
  if(window.__monoOn) return; window.__monoOn=true;
  P.oMat.visible=false; P.dMat.visible=false; R.hMat.visible=false;           // no dots, no embossed bumps
  // projected satellites take the designation the record card gives them: China's state constellations public, the rest private
  const C=P.C, pc=(o)=> (o.type===2||o.projKey==='DEBRIS') ? C.debris : (o.projKey==='CONSTELLATION' ? C.gov : C.priv);
  const recolor=()=>{ PROJ_OBJS.forEach(o=>o.col=pc(o)); lastRingCount=-1; rebuildGeometry(); };
  const ip=initProjectedSatellites; initProjectedSatellites=function(){ const r=ip.apply(this,arguments); recolor(); return r; };
  recolor();
  // the type at full strength: ink white, debris grey, private plates black (their numbers show the picture through)
  const o=Lab.call; let done=false;
  Lab.call=function(s,c){ const r=o.apply(this,arguments);
    if(!done&&s&&s.children){ const m=s.children[0]&&s.children[0].material;
      if(m&&m.uniforms&&m.uniforms.tV5&&m.fragmentShader.includes('float db = step')){
        m.fragmentShader=m.fragmentShader.replace('float db = step(.5, h.b - h.r); vec3 hh = h * .38 * (1. - db) + vec3(.78, .8, .86) * db; c = 1. - (1. - d) * (1. - hh);',
          'float ink = clamp(min(h.r, min(h.g, h.b)), 0., 1.), db = clamp(h.b - h.g, 0., 1.), pl = clamp(h.r - h.g, 0., 1.); c = mix(d, vec3(.93), ink); c = mix(c, vec3(.78), db); c = mix(c, vec3(0.), pl);');
        m.needsUpdate=true; done=true; } }
    return r; };
})();

(function(){ if(document.getElementById('v6-tag-css')) return; const s=document.createElement('style'); s.id='v6-tag-css'; s.textContent=
 'body > div.tag{position:fixed;transform:translate(-50%,-50%);font:11px/1 "Courier New",monospace;letter-spacing:.18em;padding:4px 5px 3px 7px;border:1px solid;white-space:nowrap;transition:opacity .5s;pointer-events:none}';
 (document.head||document.documentElement).appendChild(s); })();

// V6 mono, the two cores when zoomed out: the crowd's light returns only at overview distance (grey), and crowded cells that are mostly private sit on mid-grey plates
(function w(){ const P=window.__pricks, Lab=window.CrowdedSkyLab; if(!(P&&P.oMat&&Lab&&Lab.call&&window.__monoOn)) return setTimeout(w,200);
  if(window.__coreOn) return; window.__coreOn=true;
  const o=P.oMat; o.fragmentShader=o.fragmentShader.replace(/}\s*$/, '  gl_FragColor.a *= vOut; gl_FragColor.rgb *= mix(1., 1.9, vOut);\n}'); o.needsUpdate=true; o.visible=true;
  const c0=Lab.call; let done=false;
  Lab.call=function(s,c){ const r=c0.apply(this,arguments);
    if(!done&&s&&s.children){ const m=s.children[0]&&s.children[0].material;
      if(m&&m.uniforms&&m.uniforms.tV5&&m.fragmentShader.includes('c = mix(c, vec3(0.), pl);')){
        m.fragmentShader=m.fragmentShader.replace('c = mix(c, vec3(0.), pl);','c = mix(c, vec3(0.), pl); float cp = clamp(h.g - h.b, 0., 1.) * (1. - ink); c = mix(c, clamp(vec3(.28) + d * 1.5, 0., .9), cp);');
        m.needsUpdate=true; done=true; } }
    return r; };
})();

// V6 mono: the card's designation badge in the same style as the target tag (public = white outline, private = black block, debris = grey)
(function w(){ const dp=document.getElementById('data-panel'); if(!dp||!window.__bwSwap||typeof currentTarget==='undefined') return setTimeout(w,200); if(dp.dataset.v6badge) return; dp.dataset.v6badge='1';
  const set=(b,k,v)=>b.style.setProperty(k,v,'important');
  function fix(){ const b=dp.querySelector('.cp-badge'), o=currentTarget; if(!b||!o) return;
    const deb = o.type===2 || o.projKey==='DEBRIS', pub = !deb && (o.isProjected ? o.projKey==='CONSTELLATION' : o.type===1);
    const label = deb ? 'DEBRIS' : pub ? 'GOVERNMENT' : 'COMMERCIAL'; if(b.dataset.lbl!==label){ b.dataset.lbl=label; b.innerHTML=window.__bitSvg?window.__bitSvg(label,2):label; } set(b,'padding','5px 7px'); set(b,'line-height','0'); set(b,'letter-spacing','0'); set(b,'display','inline-block');
    set(b,'font-family','"Courier New",monospace'); set(b,'opacity','1'); set(b,'border-radius','0');
    if (deb){ set(b,'background','rgba(28,28,28,1)'); set(b,'color','rgba(215,215,218,1)'); set(b,'border-color','rgba(215,215,218,.85)'); set(b,'border-style','dashed'); }
    else if (pub){ set(b,'background','rgba(240,240,240,1)'); set(b,'color','#000'); set(b,'border-color','rgba(240,240,240,1)'); set(b,'font-weight','bold'); }
    else { set(b,'background','#000'); set(b,'color','rgba(200,200,200,1)'); set(b,'border-color','rgba(200,200,200,1)'); }
  }
  new MutationObserver(()=>setTimeout(fix,0)).observe(dp,{childList:true,subtree:true}); setTimeout(fix,0);
})();

// V6 mono: private blocks stay black but their edges and cut-through numbers catch a light grey, so they read on the dark ground
(function w(){ const Lab=window.CrowdedSkyLab; if(!(Lab&&Lab.call&&window.__monoOn)) return setTimeout(w,200);
  if(window.__edgeOn) return; window.__edgeOn=true; window.__edgeGrey = window.__edgeGrey ?? .78;
  const c0=Lab.call; let done=null;
  Lab.call=function(s,c){
    if(!done&&s&&s.children){ const m=s.children[0]&&s.children[0].material;
      if(m&&m.uniforms&&m.uniforms.tV5&&m.fragmentShader.includes('c = mix(c, vec3(0.), pl);')){
        m.uniforms.uEdge={value:window.__edgeGrey};
        m.fragmentShader=m.fragmentShader.replace('uniform int uMode;','uniform int uMode; uniform float uEdge;')
          .replace('c = mix(c, vec3(0.), pl);','c = mix(c, vec3(0.), pl); { vec2 px = abs(vec2(dFdx(vUv.x), dFdy(vUv.y))); float pn = 0.; vec3 q;'
            +' q = texture2D(tHex, vUv + vec2(px.x, 0.)).rgb; pn = max(pn, q.r - q.g); q = texture2D(tHex, vUv - vec2(px.x, 0.)).rgb; pn = max(pn, q.r - q.g);'
            +' q = texture2D(tHex, vUv + vec2(0., px.y)).rgb; pn = max(pn, q.r - q.g); q = texture2D(tHex, vUv - vec2(0., px.y)).rgb; pn = max(pn, q.r - q.g);'
            +' float edge = clamp(pn - pl, 0., 1.) * (1. - ink); c = mix(c, vec3(uEdge), edge); }');
        m.needsUpdate=true; done=m; } }
    if(done) done.uniforms.uEdge.value=window.__edgeGrey;
    return c0.apply(this,arguments); };
})();

// V6 mono: v5's final government colour is a near-white blue, too pale for the type layer to read as public; in black & white the colour itself never shows, so give it a clearly blue value internally
(function w(){ const P=window.__pricks; if(!(P&&P.C&&window.__monoOn&&typeof rebuildGeometry==='function')) return setTimeout(w,200);
  if(window.__pubFix) return; window.__pubFix=true;
  P.C.gov.splice(0,3,.40,.64,1.0); lastRingCount=-1; rebuildGeometry(); })();

// V6 mono test: public objects on the map as white blocks with black numbers (same as the chosen government tag)
(function w(){ const Lab=window.CrowdedSkyLab; if(!(Lab&&Lab.call&&window.__edgeOn&&window.__pubPlate)) return setTimeout(w,200);
  if(window.__pubPlateOn) return; window.__pubPlateOn=true;
  const c0=Lab.call; let done=false;
  Lab.call=function(s,c){
    if(!done&&s&&s.children){ const m=s.children[0]&&s.children[0].material;
      if(m&&m.uniforms&&m.uniforms.tV5&&m.fragmentShader.includes('c = mix(c, vec3(uEdge), edge); }')){
        m.fragmentShader=m.fragmentShader
          .replace('c = mix(c, vec3(0.), pl);','float pw = step(.25, pl) * step(pl, .75); pl = step(.75, pl); c = mix(c, vec3(0.), pl); c = mix(c, vec3(.94), pw);')
          .replace('c = mix(c, vec3(uEdge), edge); }','c = mix(c, vec3(uEdge), edge); c = mix(c, vec3(.94), pw); { vec2 px2 = abs(vec2(dFdx(vUv.x), dFdy(vUv.y))); float hw = 0., r; vec3 q;'
            +' q = texture2D(tHex, vUv + vec2(px2.x, 0.)).rgb; r = q.r - q.g; hw = max(hw, step(.25, r) * step(r, .75));'
            +' q = texture2D(tHex, vUv - vec2(px2.x, 0.)).rgb; r = q.r - q.g; hw = max(hw, step(.25, r) * step(r, .75));'
            +' q = texture2D(tHex, vUv + vec2(0., px2.y)).rgb; r = q.r - q.g; hw = max(hw, step(.25, r) * step(r, .75));'
            +' q = texture2D(tHex, vUv - vec2(0., px2.y)).rgb; r = q.r - q.g; hw = max(hw, step(.25, r) * step(r, .75));'
            +' c = mix(c, vec3(0.), clamp(hw - pw, 0., 1.) * (1. - ink)); } }');
        m.needsUpdate=true; done=true; } }
    return c0.apply(this,arguments); };
})();

// V6 mono: the chosen-target tag is set in the map's own 3x5 bit face (Heft's HEX glyphs), drawn as square bits
(function w(){ if(!document.body) return setTimeout(w,200); if(window.__tagFace) return; window.__tagFace=true;
  const FACE=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001001001001',
    '111101111101111','111101111001111','111101111101101','110101110101110','111100100100111','110101101101110','111100111100111','111100111100100'];
  const U=2;   // one bit = 2 px: exactly twice the map's own labels, whole pixels on every screen
  const LET={G:'111100101101111',I:'111010010010111',L:'100100100100111',M:'101111111101101',N:'111101101101101',O:'111101101101111',R:'110101110101101',S:'111100111001111',T:'111010010010010',V:'101101101101010'};
  function svg(t,u){ u=u||U; let x=0, r=''; for(const ch of t.toUpperCase()){ if(ch===' '||ch==='\u00a0'){ x+=3; continue; } const v=parseInt(ch,16), g=LET[ch]||(isNaN(v)?null:FACE[v]); if(!g){ x+=4; continue; }
       for(let i=0;i<15;i++) if(g[i]==='1') r+='<rect x="'+(x+i%3)+'" y="'+Math.floor(i/3)+'" width="1" height="1"/>'; x+=4; }
    const W=Math.max(1,x-1); return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' 5" width="'+(W*u)+'" height="'+(5*u)+'" shape-rendering="crispEdges" fill="currentColor" style="display:block">'+r+'</svg>'; }
  window.__bitSvg=svg;
  const st=document.createElement('style'); st.textContent='body > div.tag{padding:5px 6px!important;letter-spacing:0!important;line-height:0!important}'; document.head.appendChild(st);
  (function tick(){ requestAnimationFrame(tick); const t=document.querySelector('body > div.tag'); if(!t) return;
    if(!t.firstElementChild){ const s=t.textContent; if(s){ t.dataset.src=s; t.innerHTML=svg(s); } } })();
})();

// V6 mono: private numbers on the map are solid grey on their black block (not outlined), matching the chosen-target tag
(function w(){ const Lab=window.CrowdedSkyLab; if(!(Lab&&Lab.call&&window.__pubPlateOn)) return setTimeout(w,200);
  if(window.__privDigitOn) return; window.__privDigitOn=true;
  const c0=Lab.call; let done=false;
  Lab.call=function(s,c){
    if(!done&&s&&s.children){ const m=s.children[0]&&s.children[0].material;
      if(m&&m.uniforms&&m.uniforms.uEdge&&m.fragmentShader.includes('c = mix(c, vec3(.78), db);')&&m.fragmentShader.includes('c = mix(c, clamp(vec3(.28) + d * 1.5, 0., .9), cp); }')&&m.fragmentShader.includes('hw - pw')){
        m.fragmentShader=m.fragmentShader.replace('c = mix(c, vec3(.78), db);','float dg = step(.25, db) * step(db, .75); db = step(.75, db); c = mix(c, vec3(.78), db);')
          .replace('c = mix(c, clamp(vec3(.28) + d * 1.5, 0., .9), cp); }','c = mix(c, clamp(vec3(.28) + d * 1.5, 0., .9), cp); c = mix(c, vec3(uEdge), dg); }');
        m.needsUpdate=true; done=true; } }
    return c0.apply(this,arguments); };
})();

// V6 mono: the crowd-count slab thins out as the view pulls back (and further as it grows into the projected years), so the core shows through
(function w(){ const Lab=window.CrowdedSkyLab; if(!(Lab&&Lab.call&&window.__privDigitOn)) return setTimeout(w,200);
  if(window.__slabOn) return; window.__slabOn=true; window.__slabFar = window.__slabFar ?? .32;
  const c0=Lab.call; let done=null;
  Lab.call=function(s,c){
    if(!done&&s&&s.children){ const m=s.children[0]&&s.children[0].material;
      if(m&&m.uniforms&&m.uniforms.uEdge&&m.fragmentShader.includes('c = mix(c, clamp(vec3(.28) + d * 1.5, 0., .9), cp);')){
        m.uniforms.uSlab={value:1};
        m.fragmentShader=m.fragmentShader.replace('uniform float uEdge;','uniform float uEdge; uniform float uSlab;')
          .replace('c = mix(c, clamp(vec3(.28) + d * 1.5, 0., .9), cp);','c = mix(c, clamp(vec3(.28) + d * 1.5, 0., .9), cp * uSlab);');
        m.needsUpdate=true; done=m; } }
    if(done){ const k=Math.max(0,Math.min(1,(camera.position.length()-8)/9)); done.uniforms.uSlab.value = 1 + (window.__slabFar - 1) * k; }
    return c0.apply(this,arguments); };
})();

// V7: pixel-exact on standard-sharpness screens (the LED wall): one bit of the type = one screen pixel, no down-scaling blur
(function w(){ if(typeof renderer==='undefined'||!window.CrowdedSkyLab||!window.__monoOn) return setTimeout(w,300); if(window.__crispOn) return; window.__crispOn=true;
  const want=()=> (window.devicePixelRatio||1) < 1.5 ? 1 : Math.min(devicePixelRatio,2);
  const sp=renderer.setPixelRatio.bind(renderer);
  renderer.setPixelRatio=function(r){ return sp(want()); };
  let last=-1; (function tick(){ const r=want(); if(r!==last){ last=r; sp(r); dispatchEvent(new Event('resize')); } setTimeout(tick,1000); })();
})();

// V7: the big type lands on whole pixels (no half-pixel smoothing): the target tag is snapped to the pixel grid every frame
(function w(){ if(!document.body||!window.__tagFace) return setTimeout(w,200); if(window.__snapOn) return; window.__snapOn=true;
  const st=document.createElement('style'); st.textContent='body > div.tag svg, #data-panel .cp-badge svg{image-rendering:pixelated;shape-rendering:crispEdges}'; document.head.appendChild(st);
  (function tick(){ requestAnimationFrame(tick); const t=document.querySelector('body > div.tag'); if(!t) return;
    const L=parseFloat(t.style.left)||0, T=parseFloat(t.style.top)||0, d=window.devicePixelRatio||1, w=t.offsetWidth, h=t.offsetHeight;
    const x=Math.round((L - w/2)*d)/d - L, y=Math.round((T - h/2)*d)/d - T;
    t.style.transform='translate('+x+'px,'+y+'px)'; const r=t.getBoundingClientRect(), fx=Math.round(r.x*d)/d - r.x, fy=Math.round(r.y*d)/d - r.y; if(fx||fy) t.style.transform='translate('+(x+fx)+'px,'+(y+fy)+'px)'; })();
})();

// V7: every piece of lettering in the same 3x5 square-bit face as the map (Heft's HEX glyphs, extended to a full set), hard-edged
(function w(){ if(!document.body||!window.__tagFace||typeof S==='undefined') return setTimeout(w,200); if(window.__pixType) return; window.__pixType=true;
  const G={'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001001001001','8':'111101111101111','9':'111101111001111',
    A:'111101111101101',B:'110101110101110',C:'111100100100111',D:'110101101101110',E:'111100111100111',F:'111100111100100',G:'111100101101111',H:'101101111101101',I:'111010010010111',J:'001001001101111',
    K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'111101101101101',O:'111101101101111',P:'111101111100100',Q:'111101101111001',R:'110101110101101',S:'111100111001111',T:'111010010010010',
    U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',Y:'101101010010010',Z:'111001010100111',
    '.':'000000000000010',',':'000000000010100',':':'000010000010000',';':'000010000010100','-':'000000111000000','—':'000000111000000','–':'000000111000000','+':'000010111010000',
    '/':'001001010100100','(':'010100100100010',')':'010001001001010','=':'000111000111000','°':'010101010000000','·':'000000010000000','%':'101001010100101','&':'010101010101011',
    "'":'010010000000000','"':'101101000000000','?':'111001010000010','!':'010010010000010','#':'101111101111101','_':'000000000000111','<':'001010100010001','>':'100010001010100',
    '*':'000101010101000','~':'000011110000000','→':'000001111001000','⚠':'010101101111111','⬤':'000111111111000'};
  const ADV=4, SP=3;
  const width=(t)=>{ let x=0; for(const ch of t.toUpperCase()) x+= (ch===' '||ch===' ') ? SP : ADV; return Math.max(0,x-1); };
  // lines of text -> one svg, u = css px per bit
  function svgLines(lines,u){ let r='', W=1;
    lines.forEach((t,li)=>{ let x=0; const y0=li*7; for(const ch of t.toUpperCase()){ if(ch===' '||ch===' '){ x+=SP; continue; } const g=G[ch]; if(g) for(let i=0;i<15;i++) if(g[i]==='1') r+='<rect x="'+(x+i%3)+'" y="'+(y0+Math.floor(i/3))+'" width="1" height="1"/>'; x+=ADV; } W=Math.max(W,x-1); });
    const H=lines.length*7-2; return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'" width="'+(W*u)+'" height="'+(H*u)+'" shape-rendering="crispEdges" fill="currentColor" style="display:block;image-rendering:pixelated">'+r+'</svg>'; }
  function wrap(t,u,maxPx){ const max=Math.max(4,Math.floor((maxPx/u+1)/ADV)); const words=t.split(' '), lines=[]; let cur='';
    for(const w of words){ const tryL=cur?cur+' '+w:w; if(width(tryL)<=max*ADV-1||!cur) cur=tryL; else { lines.push(cur); cur=w; } }
    if(cur) lines.push(cur); return lines; }
  window.__pixSvg=svgLines; window.__pixWrap=wrap;
  const st=document.createElement('style'); st.textContent=
    '#data-panel [data-px]{line-height:0!important;letter-spacing:0!important;font-size:0!important}#data-panel [data-px] svg{margin:0}'+
    '#v6-count[data-px]{line-height:0!important;letter-spacing:0!important;font-size:0!important;display:flex;gap:6px;align-items:center}#v6-count .pxdim{opacity:.55}';
  document.head.appendChild(st);
  // ── the record card ──
  const dp=document.getElementById('data-panel');
  const SIZE={'cp-name':3,'cp-v':2,'cp-l':1,'cp-norad':2,'cp-year':2,'cp-note':2,'cp-warn':2,'cp-proj':2,'cp-notice':2};
  function card(){ dp.querySelectorAll('.cp-name,.cp-v,.cp-l,.cp-norad,.cp-year,.cp-note,.cp-warn,.cp-proj,.cp-notice').forEach(e=>{
      if(e.dataset.px||e.children.length) return; const t=(e.textContent||'').replace(/\s+/g,' ').trim(); if(!t) return;
      const k=[...e.classList].find(c=>SIZE[c]); let u=SIZE[k]||2; const maxPx=Math.max(40,(e.clientWidth||dp.clientWidth-60));
      if(k==='cp-name'){ while(u>2 && width(t)*u>maxPx*1.6) u--; }
      while(u>1 && Math.max(...t.split(' ').map(x=>width(x)))*u>maxPx) u--;
      if(k==='cp-year' && width(t)*u>maxPx) u=1;
      e.dataset.px='1'; e.dataset.src=t; e.innerHTML=svgLines(wrap(t,u,maxPx),u); }); }
  new MutationObserver(()=>setTimeout(card,30)).observe(dp,{childList:true,subtree:true}); setTimeout(card,30);
  // ── the object count ──
  const cnt=()=>{ const c=document.getElementById('v6-count'); if(!c) return setTimeout(cnt,300);
    (function tick(){ setTimeout(tick,250); if(c.querySelector('svg')) return; const h=c.innerHTML; if(!h) return;
      const parts=[]; h.replace(/&nbsp;/g,' ').split(/(<b>[^<]*<\/b>)/).forEach(p=>{ if(!p.trim()) return; const b=p.startsWith('<b>'); parts.push('<span class="'+(b?'':'pxdim')+'">'+svgLines([p.replace(/<[^>]+>/g,'').trim()],1)+'</span>'); });
      c.dataset.px='1'; c.innerHTML=parts.join(''); })(); }; cnt();
  // ── the binary column ──
  // the binary column: drawn on a canvas from a pre-drawn glyph strip (fast), one bit = one pixel, never between pixels
  const bin=()=>{ const b=document.getElementById('binary-inner'); if(!b) return setTimeout(bin,300);
    const LH=parseFloat(getComputedStyle(b).lineHeight)||11, col=getComputedStyle(b).color;
    const sheet=document.createElement('canvas'); sheet.width=2*ADV; sheet.height=5; const sg=sheet.getContext('2d'); sg.fillStyle=col;
    ['0','1'].forEach((c,k)=>{ const gl=G[c]; for(let i=0;i<15;i++) if(gl[i]==='1') sg.fillRect(k*ADV+i%3, Math.floor(i/3), 1, 1); });
    const cv=document.createElement('canvas'); cv.style.cssText='position:absolute;left:0;top:0;pointer-events:none;image-rendering:pixelated'; b.parentElement.appendChild(cv); const g=cv.getContext('2d'); g.imageSmoothingEnabled=false;
    const st2=document.createElement('style'); st2.textContent='#binary-inner{color:transparent!important;font-size:6.5px!important;line-height:'+LH+'px!important}'; document.head.appendChild(st2);
    let lastText='', lastY=NaN;
    (function tick(){ requestAnimationFrame(tick); const t=b.textContent||''; const m=/translateY\((-?[\d.]+)px\)/.exec(b.style.transform||''); const ty=Math.round(m?+m[1]:0);
      if(t===lastText && ty===lastY) return; lastText=t; lastY=ty;
      const lines=t.split('\n'), W=Math.max(1,b.parentElement.clientWidth), H=Math.max(1,b.parentElement.clientHeight); if(cv.width!==W||cv.height!==H){ cv.width=W; cv.height=H; cv.style.width=W+'px'; cv.style.height=H+'px'; g.imageSmoothingEnabled=false; }
      g.clearRect(0,0,W,H);
      for(let li=0; li<lines.length; li++){ const y=Math.round(li*LH+(LH-5)/2)+ty; if(y<-5||y>H) continue; let x=0; const s2=lines[li]; for(let k=0;k<s2.length;k++){ const ch=s2[k]; if(ch==='0'||ch==='1') g.drawImage(sheet,(ch==='1'?1:0)*ADV,0,3,5,x,y,3,5); x+= ch===' '?SP:ADV; if(x>W) break; } } })(); }; bin();
  // ── canvas lettering on the ring timeline ──
  (function ring(){ const cv=document.getElementById('v6-timeline'); if(!cv) return setTimeout(ring,300); const g=cv.getContext('2d');
    const uOf=()=>{ const m=/(\d+)px/.exec(g.font||''); const px=m?+m[1]:11; return px>=13?2:(px>=11?2:1); };
    function bits(t,x,y,pad){ const u=uOf(), w=width(t)*u, h=5*u, d=window.devicePixelRatio||1; let x0=x, y0=y;
      if(g.textAlign==='center') x0-=w/2; else if(g.textAlign==='right'||g.textAlign==='end') x0-=w;
      if(g.textBaseline==='middle') y0-=h/2; else if(g.textBaseline==='alphabetic'||g.textBaseline==='bottom') y0-=h;
      x0=Math.round(x0*d)/d; y0=Math.round(y0*d)/d; let cx=x0;
      for(const ch of t.toUpperCase()){ if(ch===' '||ch===' '){ cx+=SP*u; continue; } const gl=G[ch]; if(gl) for(let i=0;i<15;i++) if(gl[i]==='1') g.fillRect(cx+(i%3)*u-pad, y0+Math.floor(i/3)*u-pad, u+2*pad, u+2*pad); cx+=ADV*u; } }
    g.fillText=function(t,x,y){ bits(String(t),x,y,0); };
    g.strokeText=function(t,x,y){ const f=g.fillStyle; g.fillStyle=g.strokeStyle; bits(String(t),x,y,1); g.fillStyle=f; };
    g.measureText=function(t){ return { width: width(String(t))*uOf() }; };
  })();
})();

// V7: Heft's dotted floor, kept but quiet: its dots arrive on their own channel and are drawn as a low grey
(function w(){ const Lab=window.CrowdedSkyLab; if(!(Lab&&Lab.call&&window.__monoOn)) return setTimeout(w,200);
  if(window.__floorDim) return; window.__floorDim=true; window.__floorI = window.__floorI ?? .3;
  const c0=Lab.call; let done=null;
  Lab.call=function(s,c){
    if(!done&&s&&s.children){ const m=s.children[0]&&s.children[0].material;
      if(m&&m.uniforms&&m.uniforms.tV5&&m.fragmentShader.includes('float lum = dot(c')){
        m.uniforms.uFloorI={value:.16};
        m.fragmentShader=m.fragmentShader.replace('uniform int uMode;','uniform int uMode; uniform float uFloorI;')
          .replace('float lum = dot(c','{ vec3 fh = texture2D(tHex, vUv).rgb; float fd = step(.055, fh.b) * step(fh.b, .205) * step(fh.r + fh.g, .001) * clamp((fh.b - .05) / .15, 0., 1.); c = max(c, vec3(uFloorI) * fd); } float lum = dot(c');
        m.needsUpdate=true; done=m; } }
    if(done) done.uniforms.uFloorI.value=window.__floorI;
    return c0.apply(this,arguments); };
})();

// V7: no binary column
(function(){ if(document.getElementById('v7-nobinary')) return; const s=document.createElement('style'); s.id='v7-nobinary'; s.textContent='html body #binary{display:none!important}'; (document.head||document.documentElement).appendChild(s); })();
