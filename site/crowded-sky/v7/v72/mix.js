// Crowded Sky V6 lab (local test only): v5's behaviour, unchanged, with Heft's HEX look mixed into the picture.
(function () {
  const MIX = { 25: 0, 50: 1, 75: 2 };
  window.__mix = window.__mix || 50;
  (function waitV5() {
    if (!(window.__relief && window.__pricks && window.__pricks.dMat && window.__responsive && typeof applyRefinements === 'function')) return setTimeout(waitV5, 100);
    const v5Ring = { vs: rMat.vertexShader, fs: rMat.fragmentShader };
    const stylesBefore = new Set([...document.querySelectorAll('style')]);
    const Lab = window.CrowdedSkyLab;
    Lab.run(['base', 'hex-one']);
    (function waitLab() {
      if (!(Lab.applied && Lab.applied.indexOf('hex-one') >= 0)) return setTimeout(waitLab, 100);
      [...document.querySelectorAll('style')].forEach((s) => { if (!stylesBefore.has(s)) s.remove(); });
      if (Lab.tag) Lab.tag.remove();
      document.documentElement.classList.add('cs-ready');
      for (let i = Lab.frame.length - 1; i >= 0; i--) if (/camera\.position\.(applyAxisAngle|copy\(dr)/.test(String(Lab.frame[i]))) Lab.frame.splice(i, 1);
      const ringV5 = rMat.clone(); ringV5.uniforms = rMat.uniforms; ringV5.vertexShader = v5Ring.vs; ringV5.fragmentShader = v5Ring.fs; ringV5.needsUpdate = true;
      const size = new THREE.Vector2(); let A = null;
      const ensure = () => { renderer.getDrawingBufferSize(size); if (A && A.width === size.x && A.height === size.y) return; A?.dispose();
        A = new THREE.WebGLRenderTarget(size.x, size.y, { format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); };
      const merge = new THREE.ShaderMaterial({
        uniforms: { tV5: { value: null }, tHex: { value: null }, uMode: { value: 1 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
        fragmentShader: `
          uniform sampler2D tV5, tHex; uniform int uMode; varying vec2 vUv;
          void main(){
            vec3 a = texture2D(tV5, vUv).rgb, h = texture2D(tHex, vUv).rgb;
            float m = dot(h, vec3(.333));
            vec3 c;
            if (uMode == 0)      c = 1. - (1. - a) * (1. - h * .38);
            else if (uMode == 1) c = a * (.42 + .58 * m) + m * .10;
            else { vec3 tint = clamp(a * 1.9 + .2, 0., 1.); c = mix(a * .16, mix(vec3(1.), tint, .65), m); }
            gl_FragColor = vec4(c, 1.);
          }`,
        depthTest: false, depthWrite: false,
      });
      const qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), merge); q.frustumCulled = false; qs.add(q);
      const P = window.__pricks, mine = () => scene.children.filter((c) => c.isPoints && (c.material === P.oMat || c.material === P.dMat));
      const labDots = () => (Lab.dotObjs || []);
      Lab.post.push(function (hexTex) {
        merge.uniforms.tV5.value = A.texture; merge.uniforms.tHex.value = hexTex; merge.uniforms.uMode.value = MIX[window.__mix] ?? 1;
        renderer.setRenderTarget(null); const ac = renderer.autoClear; renderer.autoClear = true; Lab.call(qs, qc); renderer.autoClear = ac;
      });
      const labRender = renderer.render;
      renderer.render = function (s, c) {
        if (s === fgScene) {
          ensure();
          const hidden = labDots().map((o) => [o, o.visible]); hidden.forEach(([o]) => (o.visible = false));
          const shown = mine().map((o) => [o, o.visible]); shown.forEach(([o]) => (o.visible = true));
          const rv = rMesh.visible, rm = rMesh.material; rMesh.visible = true; rMesh.material = ringV5;
          const ac = renderer.autoClear;
          renderer.setRenderTarget(A); renderer.autoClear = true; Lab.call(fgScene, c);
          renderer.setRenderTarget(A); renderer.autoClear = false; Lab.call(scene, camera);
          renderer.autoClear = ac;
          hidden.forEach(([o, v]) => (o.visible = v)); shown.forEach(([o, v]) => (o.visible = v)); rMesh.visible = rv; rMesh.material = rm;
          renderer.setRenderTarget(null);
          return labRender.call(this, s, c);
        }
        return labRender.call(this, s, c);
      };
      console.log('[V6 lab] v5 x HEX mixing, HEX ' + window.__mix + '%');
    })();
  })();
})();

(function w(){ if(!(typeof reticle!=='undefined'&&typeof S!=='undefined'&&document.body)) return setTimeout(w,200); eval("// V6 lab: HEX-style target marker (replaces v5's bronze brackets). Mix 75 uses HEX's own drawn marker instead.\n(function(){\n  if (document.getElementById('v6-marker')) return;\n  const st=document.createElement('style'); st.id='v6-no-reticle'; st.textContent='#reticle{display:none!important}'; document.head.appendChild(st);\n  if (+window.__mix >= 50) return;\n  const css=document.createElement('style');\n  css.textContent=\n    '#v6-marker{position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;transition:opacity .5s}'+\n    '#v6-marker .r{position:absolute;background:rgba(255,255,255,.75);transition:transform .9s cubic-bezier(.6,0,.2,1)}'+\n    '#v6-marker .hl{height:1px;left:0;transform-origin:0 50%}'+\n    '#v6-marker .hr{height:1px;right:0;transform-origin:100% 50%}'+\n    '#v6-marker .vb{width:1px;bottom:0;transform-origin:50% 100%}'+\n    '#v6-marker .tag{position:absolute;transform:translate(-50%,-100%);font:11px/1 \"Courier New\",monospace;letter-spacing:.18em;padding:4px 5px 3px 7px;border:1px solid;white-space:nowrap}';\n  document.head.appendChild(css);\n  const M=document.createElement('div'); M.id='v6-marker';\n  M.innerHTML='<div class=\"r hl\"></div><div class=\"r hr\"></div><div class=\"r vb\"></div><div class=\"tag\"></div>';\n  document.body.appendChild(M);\n  const hl=M.querySelector('.hl'), hr=M.querySelector('.hr'), vb=M.querySelector('.vb'), tag=M.querySelector('.tag');\n  const COL={1:[70,140,255],0:[214,128,64],2:[150,154,165]};\n  let held=null, on=false;\n  function setIn(k){ hl.style.transform='scaleX('+k+')'; hr.style.transform='scaleX('+k+')'; vb.style.transform='scaleY('+k+')'; }\n  setIn(0);\n  (function tick(){\n    requestAnimationFrame(tick);\n    const vis = currentTarget && reticle.style.opacity==='1' && (state===S.LOCK||state===S.ZOOM_IN||state===S.INSPECT);\n    if (!vis){ if(on){ on=false; M.style.opacity='0'; setIn(0); held=null; } if (window.__bwSwap) tag.style.opacity='0'; return; }\n    const H0=window.__tearHead, fol=!!(H0&&performance.now()-(window.__tearHeadT||0)<250&&(tag.style.visibility==='hidden'||window.__tearFollow)), s=parseFloat(reticle.style.width)||40, x=fol?H0.x:parseFloat(reticle.style.left)+s/2, y=fol?H0.y:parseFloat(reticle.style.top)+s/2;\n    const gap=Math.max(16, s*0.42), W=innerWidth, H=innerHeight, hid=tag.style.visibility==='hidden', xk=(window.__xk=(window.__xk??1)+((hid?0:1)-(window.__xk??1))*.18), gx=Math.max((window.__bwSwap?tag.offsetWidth/2+10:gap)*xk, fol?(window.__tearHeadGX||7):0), gy=Math.max((window.__bwSwap?tag.offsetHeight/2+10:gap)*xk, fol?(window.__tearHeadGY||7):0);\n    hl.style.top=hr.style.top=y+'px'; hl.style.width=Math.max(0,x)+'px'; hr.style.width=Math.max(0,W-x)+'px';\n    vb.style.left=x+'px'; vb.style.height=Math.max(0,H-y)+'px';\n    tag.style.left=x+'px'; if(window.__bwSwap){ tag.style.top=y+'px'; tag.style.transform='translate(-50%,-50%)'; } else tag.style.top=(y-gap-4)+'px';\n    if (held!==currentTarget){\n      held=currentTarget;\n      const o=currentTarget, kind=o.isProjected?0:(o.type===2?2:o.type===1?1:0), c=COL[kind].join(',');\n      tag.textContent = o.isProjected ? '00' : String(o.norad||'—');\n      if (window.__bwSwap){ const pub = o.isProjected ? o.projKey==='CONSTELLATION' : o.type===1, deb = o.type===2 || o.projKey==='DEBRIS';\n        if (o.isProjected && !deb) tag.textContent='00';\n        tag.style.textShadow='none'; tag.style.boxShadow='none'; tag.style.fontSize='';\n        if (tag.parentNode!==document.body){ document.body.appendChild(tag); tag.style.position='fixed'; tag.style.zIndex='4'; tag.style.pointerEvents='none'; }\n        tag.style.borderStyle='solid'; tag.style.boxShadow='none';\n        if (deb){ tag.style.background='rgb(150,150,150)'; tag.style.color='rgb(28,28,28)'; tag.style.borderColor='rgb(150,150,150)'; tag.style.borderStyle='solid'; tag.style.boxShadow='none'; tag.style.mixBlendMode='normal'; tag.style.fontWeight='bold'; }\n        else if (pub){ tag.style.background='rgba(240,240,240,1)'; tag.style.color='#000'; tag.style.borderColor='rgba(240,240,240,1)'; tag.style.mixBlendMode='normal'; tag.style.fontWeight='bold'; tag.style.fontSize=''; }\n        else { tag.style.background='#000'; tag.style.color='rgba(200,200,200,1)'; tag.style.borderColor='rgba(200,200,200,1)'; tag.style.mixBlendMode='normal'; tag.style.fontWeight='bold'; tag.style.fontSize=''; }\n      } else if (kind===1){ tag.style.background='rgba('+c+',.92)'; tag.style.color='#0c0c0c'; tag.style.borderColor='rgba('+c+',1)'; }\n      else { tag.style.background='rgba(11,11,11,.55)'; tag.style.color='rgba('+c+',1)'; tag.style.borderColor='rgba('+c+',.9)'; }\n    }\n    if (!on){ on=true; M.style.opacity='1'; requestAnimationFrame(()=>setIn(1)); }\n    if (window.__bwSwap) tag.style.opacity='1';\n  })();\n})();\n"); })();
