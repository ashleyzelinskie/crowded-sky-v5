// Crowded Sky v5 — variation layers.
//
// Each numbered page (/crowdedsky-wip01, 02, …) is Ashley Zelinskie's autonomous-v5.html, unmodified, with this file
// loaded after it and one line naming the layers to run. Layers apply after her exhibition look; her data, orbits,
// timeline logic and autonomous show are untouched and still drive everything. Nothing here is copied from the works
// named under "Studied": each was read for its method, and the code below is written from notes.
//
// `base` is shared by every variation: the stripped interface, the black-and-white dots, the time orbit, rotate and
// zoom, and the line to the control page. The other layers each add one thing on top of it.
// CrowdedSkyLab.u holds every value a layer uses, for tuning from the console.
(function () {
  'use strict';
  const Lab = window.CrowdedSkyLab = { layers: {}, applied: [], u: {}, frame: [], height: [], post: [], resize: [], paint: null,
    GROUPS: [[46, 47, 48, 49], [41, 42, 43, 44, 45, 38], [33, 35, 31, 34, 32, 36, 37, 39, 40]] };   // the arrow keys step within a page's own group, in the list's order: the combined Hex direction; the Hex variants; the directions kept for reference
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  // early.css keeps the page behind a grey sheet from the first paint, so neither her original interface nor her first
  // look shows before the variation does. The sheet lifts a few frames after the layers are in; if the data is slow,
  // her own message is let through after a while; if a layer fails, her page is shown as it is.
  const root = document.documentElement;
  const reveal = () => { let n = 0; (function f() { if (++n < 4) requestAnimationFrame(f); else root.classList.add('cs-ready'); })(); };
  setTimeout(() => root.classList.add('cs-slow'), 25000);
  Lab.run = function (names) {
    (function wait() {
      if (window.__relief && window.__pricks && window.__pricks.dMat && window.__responsive) {
        try { install(); names.forEach((n) => { Lab.layers[n](); Lab.applied.push(n); }); console.log('[Crowded Sky lab] layers applied: ' + names.join(' + ')); }
        catch (e) { console.error('[Crowded Sky lab] layer failed', e); }
        reveal(); setTimeout(() => root.classList.add('cs-ready'), 3000);     // the timer covers a tab that is not being drawn
      } else setTimeout(wait, 200);
    })();
  };

  // ── The ground pass ───────────────────────────────────────────────────────────────────────────────────────────────
  // Her relief pass, kept as the ground: a height map lit by one light. With nothing drawn into the height map it is a
  // flat grey sheet with grain; layers may press things into it (the weave, threads, wakes).
  const QUAD_VS = 'varying vec2 vUV; void main(){ vUV = (position.xy + 1.) * .5; gl_Position = vec4(position, 1.); }';
  const HASH = 'float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }';
  const NOISE3 = `
    float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
    float vnoise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
    float fbm3(vec3 p){ float v = 0., a = .5; for (int i = 0; i < 3; i++) { v += a * vnoise(p); p = p * 2.03 + 11.7; a *= .5; } return v; }
    vec3 warp3(vec3 q, float f, float amp, float t){ return q + amp * (vec3(fbm3(q * f + t), fbm3(q * f + 7.3 - t), fbm3(q * f + 13.1 + t * .7)) - .5); }`;
  const GROUND_FS = `
    uniform sampler2D uH; uniform vec2 uRes; uniform vec3 uGround, uL;
    uniform float uRelief, uNZ, uRamp, uGrain, uShadow, uTime, uGrainRate, uGrainPx, uUneven;
    varying vec2 vUV;
    ${HASH}
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(hash12(i), hash12(i + vec2(1., 0.)), f.x), mix(hash12(i + vec2(0., 1.)), hash12(i + vec2(1., 1.)), f.x), f.y); }
    #ifdef WAKE
    uniform sampler2D uWake; uniform float uWakeGain;
    #endif
    #ifdef WELLS
    uniform float uWellK, uWellDark;
    #endif
    #ifdef SPECKLE
    uniform sampler2D uField; uniform float uSpRef, uSpTone, uSpDepth;
    float spAt(vec2 uv){ vec4 a = texture2D(uField, uv); return (2. * uSpRef * a.x + dot(a.xy, a.xy) - a.z) / (uSpRef * uSpRef + a.z); }   // the summed wave against a steady reference, by how much was added
    #endif
    #ifdef EMBOSS
    uniform sampler2D uBig; uniform float uBigK, uBigE;
    #endif
    float H(vec2 uv){
      #ifdef EMBOSS
      vec4 hh = texture2D(uH, uv); return hh.r - hh.g;                  // raised and sunk, one surface
      #endif
      float h = texture2D(uH, uv).r;
      #ifdef SPECKLE
      h += texture2D(uField, uv).a;                                     // the broad hill under each object
      #endif
      #ifdef WAKE
      h = max(h, texture2D(uWake, uv).r * uWakeGain);
      #endif
      #ifdef WELLS
      return 1. - exp(-h * uWellK);                                     // loads add up, and a crowd sinks deep without clipping
      #else
      return smoothstep(0., uRamp, h);
      #endif
    }
    vec2 slopeAt(vec2 uv){ vec2 e = 1.5 / uRes;
      return vec2(H(uv - vec2(e.x, 0.)) - H(uv + vec2(e.x, 0.)), H(uv - vec2(0., e.y)) - H(uv + vec2(0., e.y))); }
    float litOf(vec2 s){ vec3 n = normalize(vec3(s, uNZ)); float lit = dot(n, uL) - uL.z; return lit < 0. ? lit * uShadow : lit; }
    #ifdef WOVEN
    uniform vec2 uPan; uniform float uZoom, uAspect, uWovenDepth, uWovenTone, uDeep, uWT, uFreq;
    ${NOISE3}
    // Two families of contour lines, each the level lines of a warp field, sloping opposite ways so they cross as a mesh,
    // and a fainter ruled set behind them; the fields are independent, so the weave itself wanders.
    float woven(vec2 pl){
      vec3 r = vec3(pl * uZoom + uPan, .37);
      vec3 q = warp3(r, 2., .14 * uDeep, uWT); q = warp3(q, 8., .03 * uDeep, uWT * 1.5);
      vec3 u = normalize(vec3(.94, .35, 0.));
      float a = dot(q, u), sA = q.z, sB = .37 + .14 * uDeep * (fbm3(q * 2. + 51.3 - uWT * .8) - .5);
      float l1 = pow(.5 + .5 * sin((a * .5 + sA * .866) * uFreq + 1.), 8.);
      float l2 = pow(.5 + .5 * sin((a * .5 - sB * .866) * uFreq + 2.), 8.);
      float l3 = pow(.5 + .5 * sin(a * uFreq * 1.23), 8.) * .5;
      float dens = .5 + .5 * fbm3(q * 2.5 + 3.);
      return (l1 + l2 + l3) * (.35 + .65 * dens);
    }
    #endif
    void main(){
      vec2 s = slopeAt(vUV);
      float tone = 0.;
      #ifdef EMBOSS
      { vec2 e3 = uBigE / uRes;                                          // the whole body of objects also lifts the sheet a little, over a long distance
        s += vec2(texture2D(uBig, vUV - vec2(e3.x, 0.)).r - texture2D(uBig, vUV + vec2(e3.x, 0.)).r, texture2D(uBig, vUV - vec2(0., e3.y)).r - texture2D(uBig, vUV + vec2(0., e3.y)).r) * uBigK; }
      #endif
      #ifdef WELLS
      s = -s; tone = -H(vUV) * uWellDark;                               // the ground gives way under what it carries
      #endif
      #ifdef SPECKLE
      { vec2 e2 = 2. / uRes; tone += spAt(vUV) * uSpTone;
        s += vec2(spAt(vUV - vec2(e2.x, 0.)) - spAt(vUV + vec2(e2.x, 0.)), spAt(vUV - vec2(0., e2.y)) - spAt(vUV + vec2(0., e2.y))) * uSpDepth * .1; }
      #endif
      #ifdef WOVEN
      float w = woven((vUV - .5) * vec2(uAspect, 1.) * .9326);          // the view's height in plane units: 2 tan(25 deg)
      s += -vec2(dFdx(w), dFdy(w)) * uWovenDepth;                       // the weave is pressed into the ground
      tone = (w - .6) * uWovenTone;
      #endif
      tone += (vn(vUV * vec2(uRes.x / uRes.y, 1.) * 2.3 + 4.) * .6 + vn(vUV * 5.1 + 9.) * .4 - .5) * uUneven;   // the plate is not perfectly even
      vec3 c = uGround + tone + vec3(litOf(s)) * uRelief * .5;
      c += (hash12(floor(gl_FragCoord.xy / uGrainPx) + floor(uTime * uGrainRate) * 3.) - .5) * uGrain;
      gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
    }`;

  let ground, hRT = null, frameRT = null, qScene, qMesh, qCam, call, time = 0;
  const size = new THREE.Vector2();
  Lab.pass = function (mat, target) { qMesh.material = mat; renderer.setRenderTarget(target); call(qScene, qCam); };
  Lab.target = function (w, h, opts) {
    return new THREE.WebGLRenderTarget(w, h, Object.assign({ type: THREE.HalfFloatType, format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }, opts));
  };

  const BLUR = new THREE.ShaderMaterial({
    uniforms: { src: { value: null }, dir: { value: new THREE.Vector2() } }, vertexShader: QUAD_VS, depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D src; uniform vec2 dir; varying vec2 vUV;
      void main(){ vec4 c = texture2D(src, vUV) * .227;
        c += (texture2D(src, vUV + dir) + texture2D(src, vUV - dir)) * .195; c += (texture2D(src, vUV + dir * 2.) + texture2D(src, vUV - dir * 2.)) * .122;
        c += (texture2D(src, vUV + dir * 3.) + texture2D(src, vUV - dir * 3.)) * .054; c += (texture2D(src, vUV + dir * 4.) + texture2D(src, vUV - dir * 4.)) * .016;
        gl_FragColor = c; }`,
  });
  Lab.blur = (from, to, dx, dy) => { BLUR.uniforms.src.value = from.texture || from; BLUR.uniforms.dir.value.set(dx / to.width, dy / to.height); Lab.pass(BLUR, to); };
  // What every whole look sets: the ground, how her orbit lines and the time orbit are inked, the colour of the date and the marker.
  Lab.style = function (o) {
    const g = ground.uniforms;
    if (o.ground) { g.uGround.value.set(o.ground[0], o.ground[1], o.ground[2]); }
    if (o.grain != null) g.uGrain.value = o.grain;
    if (o.grainRate != null) g.uGrainRate.value = o.grainRate;
    if (o.uneven != null) g.uUneven.value = o.uneven;
    if (o.relief != null) g.uRelief.value = o.relief;
    if (o.nz != null) g.uNZ.value = o.nz;
    if (o.shadow != null) g.uShadow.value = o.shadow;
    const ring = Lab.u.ring;
    const ink = (m, k, dark) => { m.fragmentShader = 'varying vec3 vC; void main(){ gl_FragColor = vec4(vec3((vC.r + vC.g + vC.b) * ' + k.toFixed(3) + '), 1.); }';
      m.blending = dark ? THREE.SubtractiveBlending : THREE.AdditiveBlending; m.needsUpdate = true; };
    if (o.lines != null) { rMesh.visible = o.lines > 0; if (o.lines > 0) ink(rMat, o.lines, o.dark); }
    if (o.ring != null) { ring.ring.visible = o.ring > 0; if (o.ring > 0) ink(ring.mat, o.ring, o.dark); }
    if (o.head === false) ring.head.visible = false;
    const css = document.createElement('style'), c = o.dark ? '20,20,24' : '255,255,255';
    css.textContent = '#tl-date{color:rgba(' + c + ',.7)!important}#reticle::before{border-color:rgba(' + c + ',.9)!important;box-shadow:0 0 9px rgba(' + c + ',.3),inset 0 0 7px rgba(' + c + ',.1)!important}';
    document.head.appendChild(css);
  };

  function install() {
    const R = window.__relief, fu = R.fgMat.uniforms;
    Lab.hScene = new THREE.Scene();
    ground = Lab.ground = new THREE.ShaderMaterial({
      uniforms: { uH: { value: null }, uRes: { value: new THREE.Vector2() }, uTime: { value: 0 }, uGrainRate: { value: 0 },
        uGround: { value: new THREE.Vector3(0.365, 0.365, 0.37) }, uL: fu.uL, uRelief: { value: 0.55 }, uNZ: { value: 0.034 },
        uRamp: { value: 1 }, uGrain: { value: 0.1 }, uShadow: { value: 0.5 }, uGrainPx: { value: 2 }, uUneven: { value: 0.05 } },
      defines: {}, vertexShader: QUAD_VS, fragmentShader: GROUND_FS, depthTest: false, depthWrite: false, extensions: { derivatives: true },
    });
    Lab.u.ground = ground.uniforms;
    qScene = new THREE.Scene(); qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    qMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ground); qMesh.frustumCulled = false; qScene.add(qMesh);

    function ensure() {
      renderer.getDrawingBufferSize(size);
      if (hRT && hRT.width === size.x && hRT.height === size.y) return;
      hRT?.dispose(); frameRT?.dispose();
      hRT = Lab.target(size.x, size.y);
      const Multi = renderer.capabilities.isWebGL2 && THREE.WebGLMultisampleRenderTarget;
      frameRT = Multi ? new THREE.WebGLMultisampleRenderTarget(size.x, size.y, { format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })
                      : new THREE.WebGLRenderTarget(size.x, size.y, { format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
      ground.uniforms.uRes.value.copy(size);
      Lab.resize.forEach((f) => f(size));
    }

    // Her frame is three draws: a black background layer, the lit relief (fgScene), then the scene of lines and points.
    // The relief draw is replaced by the ground pass; with post passes present the frame is drawn into a target first.
    const prev = renderer.render; let last = performance.now();
    call = (s, c) => prev.call(renderer, s, c);
    Lab.call = call; Lab.size = size;
    renderer.render = function (s, c) {
      if (s === fgScene) {
        const now = performance.now(), dt = Lab.fixedDt || Math.min(0.1, (now - last) / 1000); last = now; time += dt;   // fixedDt: for stepping frames by hand when capturing stills
        ensure();
        const auto = renderer.autoClear; renderer.autoClear = true;
        Lab.frame.forEach((f) => f(dt, time));
        if (Lab.paint) {                                                  // a whole look paints the frame itself, and leaves the target bound for her scene draw
          const to = Lab.post.length ? frameRT : null;
          Lab.paint(to, dt, time); renderer.setRenderTarget(to); renderer.autoClear = auto; return;
        }
        Lab.hScene.rotation.copy(scene.rotation);
        renderer.setClearColor(0x000000, 1);
        renderer.setRenderTarget(hRT); call(Lab.hScene, camera);
        Lab.height.forEach((f) => f(hRT, dt, time));
        ground.uniforms.uH.value = hRT.texture; ground.uniforms.uTime.value = time;
        Lab.pass(ground, Lab.post.length ? frameRT : null);
        renderer.autoClear = auto;
        return;
      }
      if (s === scene && Lab.post.length) {
        call(s, c);
        const auto = renderer.autoClear; renderer.autoClear = true;
        Lab.post.forEach((f) => f(frameRT.texture, time));
        renderer.setRenderTarget(null); renderer.autoClear = auto;
        return;
      }
      return call(s, c);
    };
    ensure();
  }

  // ── The dot shader, in three parts ────────────────────────────────────────────────────────────────────────────────
  // Head: what every style can use. Body: one function per style. Tail: the parts no style changes (debris, projected
  // objects, the three channels read slightly apart, grain).
  const DOT_HEAD = `
    uniform float uTime, uGrain, uGrit, uFold, uPivot, uJitter, uGrainRate, uGroundTone, uCrowd, uHide, uTumble, uGrainPx;
    varying vec2 vSplit; varying vec3 vTail; varying float vR, vKind, vPx, vSharp, vSeed, vCrowd, vBig, vSlot;
    ${HASH}
    const vec3 LIGHT = vec3(-.6227, .5223, .5826);       // one light, upper left, a little toward the eye
    const vec3 HALF = vec3(-.35, .2936, .8895);          // halfway between the light and the eye
    float Rpx;                                           // the dot's radius in pixels
    vec3 ballN(vec2 q, float r){ return vec3(q.x, -q.y, sqrt(max(1. - r * r, 0.))); }     // point coordinates run down the screen
    float pivotNow(){ return uPivot + .04 * sin(uTime * .3 + vSeed * 6.283) + uJitter; }
    float fold(float v, float p){ return max(1. - abs(1. - v / p), 0.); }                 // tones past the pivot turn back down
    float disc(float r, float e){ return 1. - smoothstep(1. - e, 1. + e * .2, r); }
    float castShadow(vec2 q){ return (1. - smoothstep(.5, 1.3, length(q - vec2(.3, .3)))) * .5 * vSharp; }   // falls lower right
    vec2 rot(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
    float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(hash12(i), hash12(i + vec2(1., 0.)), f.x), mix(hash12(i + vec2(0., 1.)), hash12(i + vec2(1., 1.)), f.x), f.y); }
    float fbm2(vec2 p){ return .55 * n2(p) + .3 * n2(p * 2.1 + 5.3) + .15 * n2(p * 4.3 + 9.1); }
    // the plain ball. x: tone, y: cast shadow. What was blue is black with a white highlight; what was copper is white
    // with a black shadow side, its rim solarised.
    vec2 ball(vec2 q, float r){
      vec3 n = ballN(q, r); float d = dot(n, LIGHT), v, sh = 0., p = pivotNow(), rim = smoothstep(.5, .98, r);
      if (vKind > .5) { v = .03 + 1.15 * pow(max(dot(n, HALF), 0.), 42.) + .5 * rim * rim * smoothstep(-.3, .5, d); v = mix(v, fold(v, p), rim * uFold); }
      else { v = smoothstep(-.14, .4, d); v = mix(v, pow(fold(v, p), 1.4), rim * uFold); sh = castShadow(q); }
      float tiny = 1. - smoothstep(2.6, 5.5, Rpx);                        // at a few pixels a dot is simply its tone, so a crowd of white reads white
      return vec2(mix(v, vKind > .5 ? .03 : .97, tiny), sh * (1. - tiny));
    }`;
  // body(q, r, e): q is the point in units of the dot's radius, r its length, e the softness an edge should have here.
  // Returns tone, cover, cast shadow.
  const DOT_PLAIN = `
    vec3 body(vec2 q, float r, float e){ vec2 b = ball(q, r); return vec3(b.x, disc(r, e), b.y); }`;
  const DOT_TAIL = `
    vec2 dotAt(vec2 p){
      if (uHide > 3.5) return vec2(0.);                                    // looks that draw every object themselves
      vec2 q = p / vR; float r = length(q);
      float aa = 1.5 / Rpx, e = mix(aa, .9, 1. - vSharp);                 // out of focus: a wide soft edge
      if (vKind > 2.5) return vec2(.94, smoothstep(.5 - 2. * aa, .5, r) * disc(r, e) * .9);                      // not yet launched: a white ring
      if (vKind > 1.5) {                                                                                         // debris: three specks
        if (uHide > 2.5) return vec2(0.);
        #ifdef STYLE_DEBRIS
        vec3 db = debris(q, r, e); return vec2(db.x, db.y);
        #else
        vec2 qd = rot(q, vSeed * 6.283);                                     // each triad lies its own way
        float d3 = min(length(qd - vec2(0., -.42)), min(length(qd - vec2(-.38, .22)), length(qd - vec2(.38, .22))));
        // tumbling (when a style asks for it): debris is uncontrolled, so now and then a face catches the light
        float glint = uTumble * smoothstep(.9, 1., sin(uTime * (1.5 + 4. * vSeed) + vSeed * 50.) * sin(uTime * .37 + vSeed * 9.));
        return vec2(mix(.05, 1., glint), (1. - smoothstep(.2 - aa, .2 + aa, d3)) * .85 * vSharp);
        #endif
      }
      if ((uHide > .5 && vBig < .5) || (uHide > 1.5 && vBig < 1.5)) return vec2(0.);   // layers that draw the balls themselves
      vec3 b = body(q, r, e);
      float a = b.y + b.z * (1. - b.y);
      return vec2(clamp(b.x, 0., 1.) * b.y / max(a, .0001), a);
    }
    void main(){
      Rpx = vR * vPx;
      vec2 u = gl_PointCoord - .5;
      vec2 g = dotAt(u);
      #ifdef SINGLE
      vec2 r = g, b = g;                                                   // costly styles are read once
      #else
      vec2 r = dotAt(u + vSplit), b = dotAt(u - vSplit);                   // the three channels, read a little apart
      #endif
      float a = max(g.y, max(r.y, b.y));
      if (a < .004) discard;
      // each channel laid over the ground by its own cover
      vec3 c = (vec3(r.x * r.y, g.x * g.y, b.x * b.y) + uGroundTone * (a - vec3(r.y, g.y, b.y))) / a;
      float h = hash12(floor(gl_FragCoord.xy / uGrainPx) + floor(uTime * uGrainRate) * 3.);
      c = mix(c, smoothstep(vec3(h - .3), vec3(h + .3), c), uGrit);        // gritty gradation, as from too few samples
      c += (h - .5) * uGrain;
      a *= mix(pow(vSharp, 1.2) * mix(1., uCrowd, vCrowd), 1., smoothstep(.3, .85, vSharp));
      gl_FragColor = vec4(c, a);
    }`;

  // ── base ───────────────────────────────────────────────────────────────────────────────────────────────────────────
  // What every variation shares.
  //   · Interface: no data column, no bottom bar, no info tray, no lettering but the date.
  //   · Dots: black and white, grainy, solarised at the rim (from sketch Direction 4, "rim fritz": stark gradation from a
  //     lit side to a black shadow side, tones folding back where the surface turns away, grain, and colour only as a
  //     slight separation of the channels toward the edges of the frame and while things are moving fast). What her look
  //     drew blue (government) is a black ball with a white highlight; what it drew copper (commercial) is a white ball
  //     with a black shadow; debris stays three dark specks; projected objects are white rings. Nearly static, as in her
  //     version: the grain holds still and each dot only breathes a little.
  //   · Time: an orbit of its own, square to the equatorial orbits, drawn like her orbit lines, with one large dot
  //     travelling round it. The lit part is time passed, a small notch marks today. It can be dragged.
  //   · Rotate and zoom by dragging and by wheel or pinch, as in the sketches; the autonomous show resumes when left alone.
  //   · A code in the address (?code=123456) pairs this display with the control page, /crowdedsky-control-wip.
  Lab.layers.base = function () {
    const R = window.__relief, P = window.__pricks, hu = R.hMat.uniforms;
    const css = document.createElement('style');
    css.textContent = `
      #binary, #state-label, #data-panel, #new-obj-banner, #info-toggle { display: none !important; }
      #timeline { background: none !important; border: 0 !important; pointer-events: none !important; cursor: default !important; }
      #tl-track, .tl-end, #tl-era, #tl-obj-count { display: none !important; }
      #tl-date { bottom: 16px !important; color: rgba(255,255,255,.7) !important; }
      canvas { touch-action: none; cursor: grab; }
      #reticle .corner, #reticle-h, #reticle-v, #reticle-label, #reticle-norad { display: none !important; }
      #reticle::before { content: ''; position: absolute; inset: 0; border: 1.5px solid rgba(255,255,255,.92); border-radius: 50%;
        box-shadow: 0 0 9px rgba(255,255,255,.35), inset 0 0 7px rgba(255,255,255,.12);
        animation: csPulse 2.4s ease-in-out infinite, csBob 3.7s ease-in-out infinite; }
      #reticle-dot { display: none !important; }
      @keyframes csPulse { 0%, 100% { scale: 1.7; opacity: .8 } 50% { scale: 1.8; opacity: 1 } }
      @keyframes csBob { 0%, 100% { translate: 0 0 } 50% { translate: 0 -7% } }`;
    document.head.appendChild(css);

    // ── stepping through the variations when reviewing ──
    // Left and right arrows go to the previous and next numbered page, Esc to the list. With ?nav=1 (set by the list's
    // links) the page says which variation it is for a few seconds, then leaves the picture alone.
    const here = location.pathname.match(/crowdedsky-wip(\d\d)/), PAGES = (here && Lab.GROUPS.find((g) => g.includes(+here[1]))) || Lab.GROUPS[0];
    if (here) {
      const at0 = Math.max(0, PAGES.indexOf(+here[1])), LAST = PAGES.length, n = at0 + 1, go = (k) => { location.href = '/crowdedsky-wip' + String(PAGES[k - 1]).padStart(2, '0') + location.search; };
      addEventListener('keydown', (e) => {
        if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '')) return;
        if (e.key === 'ArrowRight') go(n % LAST + 1); else if (e.key === 'ArrowLeft') go((n + LAST - 2) % LAST + 1); else if (e.key === 'Escape') location.href = PAGES === Lab.GROUPS[0] ? '/crowdedsky-wip-index' : '/crowdedsky-wip-previous';
      });
      if (/[?&]nav=1/.test(location.search)) {
        const tag = document.createElement('div');
                tag.style.cssText = 'position:fixed;left:22px;bottom:18px;z-index:40;font:9px/1 "Courier New",monospace;letter-spacing:.3em;text-transform:uppercase;color:#fff;mix-blend-mode:difference;pointer-events:none;transition:opacity 1.5s';
        document.body.appendChild(tag); Lab.tag = tag;
        setTimeout(() => { tag.textContent = here[1] + '  ·  ' + (Lab.applied.slice(1).filter((x) => x !== 'calm').join(' + ') || 'baseline'); }, 0);
        setTimeout(() => { tag.style.opacity = '0'; }, 6000);
      }
    }

    // ── the dots ──
    // her layers step aside: the relief mounds are simply not drawn, the coloured points and debris specks are hidden
    scene.children.forEach((c) => { if (c.isPoints && (c.material === P.oMat || c.material === P.dMat)) c.visible = false; });
    // orbit lines keep her geometry, lighting and drift, in grey
    rMat.fragmentShader = 'varying vec3 vC; void main(){ gl_FragColor = vec4(vec3((vC.r + vC.g + vC.b) * .7), 1.); }'; rMat.needsUpdate = true;
    const S_ = Lab.u.dots = {
      uTime: { value: 0 }, uDot: { value: 0.62 }, uEdge: { value: 2.6 }, uSpeed: { value: 0.55 }, uRes: { value: new THREE.Vector2() }, uPrev: { value: new THREE.Matrix4() },
      uAperture: { value: 0 }, uFocus: { value: 18 }, uMaxCoc: { value: 90 }, uCrowd: { value: 0.1 },
      uGrain: { value: 0.16 }, uGrit: { value: 0.3 }, uFold: { value: 0.9 }, uPivot: { value: 0.52 }, uJitter: { value: 0 }, uGrainRate: { value: 0 }, uGroundTone: { value: 0.42 }, uHide: { value: 0 }, uHero: { value: new THREE.Vector3(99, 99, 99) }, uHeroK: { value: 0 }, uHeroKind: { value: 0 }, uHeroSize: { value: 4 }, uGrainPx: { value: 2 }, uPass: { value: 0 }, uRoom: { value: 1.5 }, uTrail: { value: 0 }, uCapPx: { value: 4096 }, uTumble: { value: 0 },
      uDist: hu.uDist, uScale: hu.uScale, dpr: hu.dpr,                      // her own zoom and screen-size values
    };
    const dots = Lab.dots = new THREE.ShaderMaterial({
      uniforms: S_,
      vertexShader: `
        attribute float size; attribute float isDebris; attribute vec3 color; attribute vec3 vel; attribute float oid;
        uniform float uDist, uScale, dpr, uTime, uDot, uEdge, uSpeed, uAperture, uFocus, uMaxCoc, uTrail, uCapPx;
        uniform vec2 uRes; uniform mat4 uPrev; uniform vec3 uHero; uniform float uHeroK, uHeroKind, uHeroSize, uPass, uRoom;
        varying vec2 vSplit; varying vec3 vTail; varying float vR, vKind, vPx, vSharp, vSeed, vCrowd, vBig, vSlot;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.);
          // her size law for the mounds (larger zoomed out, crowded low orbits kept small in the overview), at ball scale
          float out_ = smoothstep(8., 17., uDist), crowded = step(size, .09), big = step(.5, size);
          float px = size * 3.2 * (680. / 18.) * pow(uDist / 18., .22) * 1.35 * pow(uDist / max(-mv.z, .01), .3) * mix(1., .42, out_ * crowded);
          // two exceptions to her cap on size: whatever comes very near the eye grows as it would, and the object under
          // inspection is shown large, so what it is made of can be seen
          float nearK = smoothstep(3., .5, -mv.z), hero = uHeroK * step(distance(position, uHero), .0005);
          px = clamp(px * uDot * (1. + 1.6 * nearK) * (1. + uHeroSize * hero), mix(4.4, 2.3, out_) * dpr, 22. * dpr * uDot * (1. + .55 * big) * (1. + 3. * nearK) * (1. + uHeroSize * hero)) * uScale;
          vSeed = fract((oid > .5 ? oid : float(gl_VertexID)) * .61803);     // from the catalogue number, so an object looks the same at every date
          vSlot = float(gl_VertexID);
          px *= 1. + .035 * sin(uTime * .45 + vSeed * 6.283);               // the little breathing there is
          gl_Position = projectionMatrix * mv;
          vec2 ndc = gl_Position.xy / gl_Position.w;
          vec4 was = uPrev * vec4(position, 1.);
          vec2 mov = was.w > .01 ? (ndc - was.xy / was.w) * .5 * uRes : vec2(0.);      // pixels moved since the last frame
          vec2 split = (normalize(ndc + .0001) * smoothstep(.75, 1.35, length(ndc)) * uEdge + clamp(mov * uSpeed / uScale, vec2(-10.), vec2(10.))) * uScale;   // nothing in the middle of the frame, most in the corners
          float sl = length(split); split *= min(1., .18 * px / max(sl, .001));         // never more than a fraction of the dot itself
          float coc = min(uAperture * abs(-mv.z - uFocus) / max(-mv.z, .05), uMaxCoc);
          vSharp = px / (px + coc);
          // a trail, for styles that draw one: the direction of travel on screen, and a length that follows orbital speed
          vTail = vec3(0.);
          if (uTrail > 0. && dot(vel, vel) > .5) {
            vec4 p1 = projectionMatrix * modelViewMatrix * vec4(position + vel * .05, 1.);
            vec2 dpx = (p1.xy / p1.w - ndc) * .5 * uRes;
            float len = min(length(dpx) * 20. * uTrail / sqrt(max(length(position), 1.)), 7. * px);
            vTail = vec3(normalize(dpx + .000001), len / (.5 * px));
          }
          float full = min((px + coc) * max(uRoom, 2. * vTail.z + 2.4) + 2. * length(split) + 2., uCapPx);   // room for the shadow, a trail and the separated channels
          gl_PointSize = full; vPx = full;
          vR = .5 * (px + coc) / full; vSplit = split / full; vCrowd = crowded; vBig = 2. * big + step(.001, hero);   // 2: the time orbit's dot, 1: the inspected object
          // the object under inspection is drawn again, alone, after everything else, so the crowd never covers it
          if (uPass > -.5 && (uPass > .5) != (hero > .001)) gl_Position = vec4(2., 2., 2., 1.);   // a pass of -1 draws everything
          vKind = isDebris > .5 ? 2. : (color.b - color.r > .15 ? 1. : (min(color.r, min(color.g, color.b)) > .9 ? 3. : 0.));
          if (hero > .001) vKind = uHeroKind;                                // her loop recolours the chosen object; it keeps its own kind here
        }`,
      fragmentShader: DOT_HEAD + DOT_PLAIN + DOT_TAIL,
      transparent: true, depthTest: false, depthWrite: false, blending: THREE.NormalBlending,
    });
    // a dot style is one function, body(), that says what a dot is made of; the rest of the shader stays
    // two facts her buffers do not carry: which way each object is travelling, and which object a slot holds
    const velAttr = new THREE.BufferAttribute(new Float32Array(MAX * 3), 3), oidAttr = new THREE.BufferAttribute(new Float32Array(MAX), 1);
    pGeo.setAttribute('vel', velAttr); pGeo.setAttribute('oid', oidAttr); Lab.oidAttr = oidAttr; Lab.velAttr = velAttr;
    Lab.onPositions = [];
    const _positions = updatePositions;
    updatePositions = function () {
      _positions.apply(this, arguments);
      if (window.__posSkip) return;   // 7.3: nothing moved, so nothing to re-derive or re-upload
      const V = velAttr.array, O = oidAttr.array; V.fill(0, 0, 96); O.fill(0, 0, 32);
      for (let k = 0; k < objects.length; k++) {
        const o = objects[k], i = o.renderIdx; if (!(i >= 0) || !o.pos) continue;
        if (!o._h) { const si = Math.sin(o.inc || 0); o._h = [si * Math.sin(o.raan || 0), -si * Math.cos(o.raan || 0), Math.cos(o.inc || 0)]; }   // the orbit's axis
        const h = o._h, x = o.pos[0], y = o.pos[1], z = o.pos[2];
        const tx = h[1] * z - h[2] * y, ty = h[2] * x - h[0] * z, tz = h[0] * y - h[1] * x, il = 1 / (Math.hypot(tx, ty, tz) || 1);
        V[i * 3] = tx * il; V[i * 3 + 1] = ty * il; V[i * 3 + 2] = tz * il; O[i] = o.norad || 0;
      }
      velAttr.needsUpdate = true; oidAttr.needsUpdate = true;
      for (const f of Lab.onPositions) f();
    };
    const heroMat = Lab.heroDots = new THREE.ShaderMaterial({ uniforms: Object.assign({}, S_, { uPass: { value: 1 } }), vertexShader: dots.vertexShader, fragmentShader: dots.fragmentShader,
      transparent: true, depthTest: false, depthWrite: false, blending: THREE.NormalBlending });
    Lab.dotStyle = (chunk, defines) => { [dots, heroMat].forEach((m) => { m.fragmentShader = DOT_HEAD + chunk + DOT_TAIL; m.defines = Object.assign({}, defines); m.needsUpdate = true; }); };
    Lab.dotUniform = (name, u) => { dots.uniforms[name] = u; heroMat.uniforms[name] = u; };
    const hA = new THREE.Points(pGeo, heroMat), hB = new THREE.Points(projGeo, heroMat); hA.frustumCulled = hB.frustumCulled = false; hA.renderOrder = hB.renderOrder = 8; scene.add(hA, hB);
    const dA = new THREE.Points(pGeo, dots), dB = new THREE.Points(projGeo, dots);
    dA.frustumCulled = dB.frustumCulled = false; dA.renderOrder = dB.renderOrder = 5; scene.add(dA, dB);

    // ── the time orbit ──
    const RING = 7.6, SEG = 240;                                         // Earth radii: just outside the geostationary belt
    const at = (f, r, out, o) => { const u = -Math.PI / 2 + 2 * Math.PI * f; out[o] = r * Math.cos(u); out[o + 1] = 0; out[o + 2] = r * Math.sin(u); };
    const ringGeo = new THREE.BufferGeometry(), rp = new Float32Array(SEG * 3 * 6), rc = new Float32Array(SEG * 3 * 6);
    for (let k = 0; k < 3; k++) for (let i = 0; i < SEG; i++) { const r = RING + (k - 1) * 0.022, o = (k * SEG + i) * 6; at(i / SEG, r, rp, o); at((i + 1) / SEG, r, rp, o + 3); }   // three strands, so the line has some body
    ringGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3)); ringGeo.setAttribute('color', new THREE.BufferAttribute(rc, 3));
    // her orbit-line material (same drift), lit a little more evenly so the ring never quite vanishes on the night side
    const ringMat = new THREE.ShaderMaterial({
      uniforms: { uSunDir: rMat.uniforms.uSunDir, uNoiseTime: rMat.uniforms.uNoiseTime },
      vertexShader: rMat.vertexShader.replace('0.06+0.94*lit', '0.4+0.6*lit'), fragmentShader: rMat.fragmentShader,
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    });
    const ring = new THREE.LineSegments(ringGeo, ringMat); ring.frustumCulled = false; ring.renderOrder = -1; scene.add(ring);
    const headGeo = new THREE.BufferGeometry();
    headGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
    headGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array([0.9, 0.8, 0.6]), 3));
    headGeo.setAttribute('size', new THREE.BufferAttribute(new Float32Array([1]), 1));
    headGeo.setAttribute('isDebris', new THREE.BufferAttribute(new Float32Array([0]), 1));
    const head = new THREE.Points(headGeo, dots); head.frustumCulled = false; head.renderOrder = 6; scene.add(head);
    Lab.dotObjs = [dA, dB, hA, hB, head]; Lab.headGeo = headGeo;
    let ringFrac = -1, ringToday = -1;
    function drawRing(f, today) {
      if (Math.abs(f - ringFrac) < 1e-5 && Math.abs(today - ringToday) < 1e-5) return;
      ringFrac = f; ringToday = today;
      for (let k = 0; k < 3; k++) for (let i = 0; i < SEG; i++) { const v = ((i + 0.5) / SEG <= f ? 0.5 : 0.13) * (k === 1 ? 1 : 0.6), o = (k * SEG + i) * 6; rc.fill(v, o, o + 6); }
      ringGeo.attributes.color.needsUpdate = true;
    }
    Lab.u.ring = { ring, head, RING, mat: ringMat };

    // ── rotate, zoom, drag the time orbit ──
    const mv = Lab.u.view = { manual: false, until: 0, az: 0, pol: Math.PI / 2, dist: 18, azT: 0, polT: Math.PI / 2, distT: 18, hold: false };
    const sph = new THREE.Spherical(), pv = new THREE.Vector3(), tmp = [0, 0, 0];
    let scrubUntil = 0, timeDrag = false;
    function grab(ms) {
      if (!mv.manual) {
        sph.setFromVector3(camera.position); mv.az = mv.azT = sph.theta; mv.pol = mv.polT = clamp(sph.phi, 0.12, Math.PI - 0.12); mv.dist = mv.distT = sph.radius;
        mv.manual = true;
      }
      mv.until = performance.now() + (ms || 20000);
    }
    function scrub(f) { release(); scrubToFrac(clamp(f, 0, 1)); scrubUntil = performance.now() + 12000; pushSoon(); }
    function screenOf(f) { at(f, RING, tmp, 0); pv.set(tmp[0], tmp[1], tmp[2]).applyMatrix4(scene.matrixWorld).project(camera); return pv.z > 1 ? null : [(pv.x * 0.5 + 0.5) * innerWidth, (-pv.y * 0.5 + 0.5) * innerHeight]; }
    function pickRing(x, y, maxPx, from, to) {                           // the point of the ring nearest the pointer, on screen
      let best = null, bd = maxPx * maxPx;
      for (let i = 0; i <= 360; i++) { const f = from + (to - from) * i / 360, s = screenOf(f); if (!s) continue; const d = (s[0] - x) * (s[0] - x) + (s[1] - y) * (s[1] - y); if (d < bd) { bd = d; best = f; } }
      return best;
    }
    const el = renderer.domElement, pts = new Map(); let mode = null, gap0 = 0, dist0 = 18;
    const gap = () => { const p = Array.from(pts.values()); return Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]); };
    el.addEventListener('pointerdown', (e) => {
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { mode = 'pinch'; grab(); gap0 = gap(); dist0 = mv.distT; return; }
      const hs = screenOf(clamp(tlFrac, 0, 1));
      const onHead = hs && Math.hypot(hs[0] - e.clientX, hs[1] - e.clientY) < 30;
      const f = onHead ? clamp(tlFrac, 0, 1) : pickRing(e.clientX, e.clientY, 12, 0, 1);
      if (f != null) { mode = 'time'; timeDrag = true; scrub(f); } else { mode = 'turn'; grab(); }
      el.style.cursor = 'grabbing';
    });
    el.addEventListener('pointermove', (e) => {
      const p = pts.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
      if (mode === 'turn') { grab(); mv.azT -= dx * Math.PI / innerHeight; mv.polT = clamp(mv.polT - dy * Math.PI / innerHeight, 0.12, Math.PI - 0.12); }
      else if (mode === 'pinch' && pts.size === 2) { grab(); mv.distT = clamp(dist0 * gap0 / Math.max(gap(), 1), 1.6, 40); }
      else if (mode === 'time') { const c = clamp(tlFrac, 0, 1), f = pickRing(e.clientX, e.clientY, 1e6, Math.max(0, c - 0.2), Math.min(1, c + 0.2)); if (f != null) scrub(f); }
    });
    const lift = (e) => { pts.delete(e.pointerId); if (!pts.size) { mode = null; timeDrag = false; el.style.cursor = ''; pushSoon(); } };
    el.addEventListener('pointerup', lift); el.addEventListener('pointercancel', lift);
    el.addEventListener('wheel', (e) => { e.preventDefault(); grab(); mv.distT = clamp(mv.distT * Math.exp(e.deltaY * 0.0012), 1.6, 40); pushSoon(); }, { passive: false });

    const vp = new THREE.Matrix4(), inv = new THREE.Matrix4(), lastVP = new THREE.Matrix4();
    Lab.frame.push((dt, t) => {
      const now = performance.now();
      if (mv.hold && Date.now() - heardAt > 120000) mv.hold = false;   // a control page that has gone away does not hold the view for ever
      if (mv.manual) {
        if (now > mv.until && !pts.size && !mv.hold) { mv.manual = false; orbitDur = 3000 + Math.random() * 4000; stateMs = 0; pushSoon(); }
        else {
          // her show waits in its orbit state while the view is in someone's hands
          if (state === S.ORBIT) stateMs = 0; else if (state !== S.DATE_SLIDE) { release(); goOrbit(); }
          const k = 1 - Math.exp(-dt * 10);
          mv.az += (mv.azT - mv.az) * k; mv.pol += (mv.polT - mv.pol) * k; mv.dist += (mv.distT - mv.dist) * k;
          camera.position.setFromSphericalCoords(mv.dist, mv.pol, mv.az); camLookC.set(0, 0, 0); camera.lookAt(camLookC);
        }
      }
      if (scrubUntil && now > scrubUntil && !timeDrag) { scrubUntil = 0; if (state === S.ORBIT && orbitDur > 9e5 && !mv.manual) { orbitDur = 3000 + Math.random() * 4000; stateMs = 0; } }
      const f = clamp(tlFrac, 0, 1);
      drawRing(f, clamp(simTimeToTlFrac(NOW_MS), 0, 1));
      at(f, RING, headGeo.attributes.position.array, 0); headGeo.attributes.position.needsUpdate = true;
      // where everything was a frame ago, for the separation at speed
      camera.updateMatrixWorld(); scene.updateMatrixWorld();
      vp.multiplyMatrices(camera.projectionMatrix, inv.copy(camera.matrixWorld).invert()).multiply(scene.matrixWorld);
      S_.uPrev.value.copy(lastVP); lastVP.copy(vp);
      const showing = currentTarget && currentTarget.pos && (state === S.LOCK || state === S.ZOOM_IN || state === S.INSPECT);
      if (showing) { S_.uHero.value.set(currentTarget.pos[0], currentTarget.pos[1], currentTarget.pos[2]); S_.uHeroKind.value = currentTarget.isProjected ? 3 : currentTarget.type === 2 ? 2 : currentTarget.type === 1 ? 1 : 0; }
      S_.uHeroK.value += ((showing && state !== S.LOCK ? 1 : 0) - S_.uHeroK.value) * Math.min(1, dt * 1.6);
      S_.uGrainPx.value = ground.uniforms.uGrainPx.value = Math.max(1, 2 * (S_.uScale.value || 1));
      S_.uTime.value = t; S_.uRes.value.copy(size); S_.uGroundTone.value = ground.uniforms.uGround.value.x;
    });

    // ── the line to the control page ──
    const qs = new URLSearchParams(location.search); let code = qs.get('code') || '';
    if (!/^\d{4,6}$/.test(code)) {
      try { code = localStorage.getItem('crowdedsky-code') || ''; } catch (e) {}
      if (!/^\d{6}$/.test(code)) code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
      qs.set('code', code); history.replaceState(null, '', location.pathname + '?' + qs.toString() + location.hash);
    }
    try { localStorage.setItem('crowdedsky-code', code); } catch (e) {}
    Lab.code = code; console.log('[Crowded Sky lab] control code: ' + code + '  (' + location.origin + '/crowdedsky-control-wip?code=' + code + ')');
    const SYNC = !/(^|\.)ashleyzelinskie\.com$/.test(location.hostname);   // 7.3: Heft's remote-control server only exists on Heft's site
    const panel = document.getElementById('data-panel');
    let cur = { seq: Date.now(), showAt: 0, hideAt: 0, settled: true, card: null, found: null }, rev = 0, bc = null, sendAt = 0, sendTimer = null;
    function push() {
      clearTimeout(sendTimer); sendTimer = null; sendAt = performance.now();
      sph.setFromVector3(camera.position);
      cur.rev = ++rev;
      cur.view = { frac: clamp(tlFrac, 0, 1), auto: !mv.manual && !scrubUntil, az: sph.theta, pol: sph.phi, dist: sph.radius, span: [SIM_START_MS, STARLINK_ERA_MS, SIM_END_MS], n: pGeo.drawRange.count };
      try { if (bc) bc.postMessage({ state: cur }); } catch (e) {}
      if (SYNC) try { fetch('/api/crowdedsky-sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ k: code, role: 'display', state: cur }), keepalive: true }).catch(() => {}); } catch (e) {}
    }
    function pushSoon() { if (sendTimer) return; sendTimer = setTimeout(push, Math.max(30, 350 - (performance.now() - sendAt))); }
    // her own code builds the tray (hidden here); the control page gets its words, not its markup
    const words = (n) => (n ? n.textContent.trim() : '');
    function readCard() {
      const q = (s) => panel.querySelector(s);
      return { badge: words(q('.cp-badge')), era: words(q('.cp-year')), name: words(q('.cp-name')), id: words(q('.cp-norad')),
        fields: Array.from(panel.querySelectorAll('.cp-f'), (f) => [words(f.querySelector('.cp-l')), words(f.querySelector('.cp-v')), f.classList.contains('w3') ? 3 : f.classList.contains('w2') ? 2 : 1]),
        warn: words(q('.cp-warn')), proj: words(q('.cp-proj')), note: words(q('.cp-note')), notice: words(q('.cp-notice')) };
    }
    function release() { if (cur.card && (!cur.settled || cur.hideAt - Date.now() > 700)) { cur.hideAt = Date.now(); cur.settled = true; push(); } }
    function announce() {
      try { (currentTarget.isProjected ? buildProjectedDataPanel : buildDataPanel)(currentTarget); } catch (e) { return; }
      const now = Date.now();                                            // the card shows as the approach begins, 2.2 s after the lock
      cur.seq = now; cur.showAt = now + 2000; cur.hideAt = now + 60000; cur.settled = false; cur.card = readCard(); push();
    }
    const _lock = goLock, _inspect = goInspect, _out = goZoomOut, _slide = goDateSlide;
    goLock = function () { _lock.apply(this, arguments); if (state === S.LOCK && currentTarget) announce(); };
    goInspect = function () { _inspect.apply(this, arguments); if (cur.card) { cur.hideAt = Math.round(Date.now() + inspectDur); cur.settled = true; push(); } };
    goZoomOut = function () { _out.apply(this, arguments); release(); };
    goDateSlide = function () { _slide.apply(this, arguments); release(); };
    addEventListener('pagehide', release);

    // what the control page can ask for
    function find(q) {
      const Q = q.trim().toUpperCase(), starts = [], has = [];
      if (Q.length >= 2) for (const o of objects) {
        const nm = (o.name || '').toUpperCase();
        if (nm.startsWith(Q) || String(o.norad) === Q) starts.push(o); else if (has.length < 14 && nm.includes(Q)) has.push(o);
        if (starts.length >= 14) break;
      }
      cur.found = { q: q.trim(), items: starts.concat(has).slice(0, 14).map((o) => [o.norad, o.name, o.type === 2 ? 'DEBRIS' : o.type === 1 ? 'GOVT' : 'COMM', Math.round(o.alt || 0), new Date(o.launchMs || estimateLaunchMs(o.norad)).getUTCFullYear()]) };
      push();
    }
    function visit(norad) {
      const o = objects.find((x) => x.norad === norad); if (!o) return;
      release(); mv.manual = false; mv.hold = false; scrubUntil = 0;
      const launch = o.launchMs || estimateLaunchMs(o.norad);
      if (launch > simTime) simTime = launch <= NOW_MS ? NOW_MS : launch + 30 * 86400000;     // go to a date at which it is in orbit
      tlFrac = simTimeToTlFrac(simTime); updatePositions(); updateProjectedSatellites();
      currentTarget = o; frozenRotY = scene.rotation.y; state = S.LOCK; stateMs = 0; updateReticle(); announce();
    }
    const run = {
      hello: () => push(),
      frac: (f) => scrub(f),
      date: (ms) => { release(); slideFromMs = simTime; slideToMs = clamp(ms, SIM_START_MS, SIM_END_MS); state = S.DATE_SLIDE; stateMs = 0; reticle.style.opacity = '0'; pushSoon(); setTimeout(pushSoon, 3400); },
      find: (q) => find(q),
      target: (n) => visit(n),
      view: (az, pol, dist) => { grab(60000); mv.azT = az; mv.polT = clamp(pol, 0.12, Math.PI - 0.12); mv.distT = clamp(dist, 1.6, 40); pushSoon(); },
      auto: (on) => { if (on) { mv.hold = false; mv.until = 0; scrubUntil = scrubUntil ? 1 : 0; } else { grab(); mv.hold = true; } pushSoon(); },
    };
    const seen = new Map(); let heardAt = 0, activeAt = 0, idleSince = Date.now();
    function take(cmd, now) {
      if (!cmd || !cmd.id || !cmd.f) return;
      const age = now - (cmd.at || now); if (age < 45000) { heardAt = Date.now(); idleSince = Date.now(); }
      let s = seen.get(cmd.id); const first = !s; if (first) { s = {}; seen.set(cmd.id, s); }
      for (const name of Object.keys(run)) {
        const slot = cmd.f[name]; if (!Array.isArray(slot) || !(slot[0] > (s[name] || 0))) continue;
        s[name] = slot[0];
        if (first && age > 4000) continue;                               // an old message from before this page opened: note it, do not act on it
        activeAt = Date.now();
        try { run[name].apply(null, slot.slice(1)); } catch (e) { console.error('[Crowded Sky lab] command failed', name, e); }
      }
    }
    async function listen() {
      if (!SYNC) return;   // no remote-control server on this site
      if (!document.hidden) try {
        const r = await fetch('/api/crowdedsky-sync?for=display&k=' + code, { cache: 'no-store' });
        if (r.ok) { const j = await r.json(); if (j.cmd) take(j.cmd, j.now); }
      } catch (e) {}
      const t = Date.now();
      // quick while someone is steering, once a second while a control page is open, slow otherwise
      setTimeout(listen, t - activeAt < 4000 ? 140 : t - heardAt < 45000 ? 1000 : t - idleSince < 900000 ? 3000 : 15000);
    }
    try { bc = new BroadcastChannel('crowdedsky-sync-' + code); bc.onmessage = (e) => { const d = e.data || {}; if (d.cmd) { d.cmd.at = Date.now(); take(d.cmd, Date.now()); } }; } catch (e) {}
    push(); listen();
    setInterval(() => { if (!document.hidden && Date.now() - heardAt < 45000) pushSoon(); }, 5000);   // keep an open control page current
  };

  // ── the kit for whole looks ────────────────────────────────────────────────────────────────────────────────────────
  // A whole look lives in its own file (look-<name>.js), loaded after this one. It registers Lab.layers[<name>], which
  // runs after `base`. It normally sets Lab.paint = function (target, dt, time) and draws the entire frame there
  // (target is null for the screen), hides what it replaces (Lab.hideAll()), and draws every object itself.
  Lab.QUAD_VS = QUAD_VS; Lab.HASH = HASH; Lab.NOISE3 = NOISE3;
  // GLSL for a look's own vertex shaders: the uniforms in Lab.u.dots, an object's kind, and her size law.
  Lab.KIT_VS = `
    uniform float uDist, uScale, dpr, uDot, uTime, uHeroK, uHeroKind, uHeroSize; uniform vec2 uRes; uniform vec3 uHero; uniform mat4 uPrev;
    // 0 commercial, 1 government, 2 debris, 3 not yet launched
    float csKind(vec3 color, float isDebris){ return isDebris > .5 ? 2. : (color.b - color.r > .15 ? 1. : (min(color.r, min(color.g, color.b)) > .9 ? 3. : 0.)); }
    // 1 for the object under inspection (uHeroK eases 0 to 1 as the view moves in), else 0
    float csHero(vec3 p){ return uHeroK * step(distance(p, uHero), .0005); }
    // the diameter in device pixels the baseline gives an object: her law for size against zoom and depth.
    // size: the object's size attribute (low-orbit crowd <= .09, time-orbit head 1); viewZ: -(modelViewMatrix * p).z
    float csPx(float size, float viewZ, float hero){
      float out_ = smoothstep(8., 17., uDist), crowded = step(size, .09), big = step(.5, size), nearK = smoothstep(3., .5, viewZ);
      float px = size * 3.2 * (680. / 18.) * pow(uDist / 18., .22) * 1.35 * pow(uDist / max(viewZ, .01), .3) * mix(1., .42, out_ * crowded);
      return clamp(px * uDot * (1. + 1.6 * nearK) * (1. + uHeroSize * hero), mix(4.4, 2.3, out_) * dpr, 22. * dpr * uDot * (1. + .55 * big) * (1. + 3. * nearK) * (1. + uHeroSize * hero)) * uScale;
    }`;
  // every drawn thing of the baseline off: ball sprites, her orbit lines, the time orbit and its dot
  Lab.hideAll = function () {
    Lab.u.dots.uHide.value = 4; rMesh.visible = false; Lab.u.ring.ring.visible = false; Lab.u.ring.head.visible = false;
    Lab.frame.push(() => { try { if (typeof thlMesh !== 'undefined' && thlMesh) thlMesh.visible = false; } catch (e) {} });   // her additive glow on the chosen object
  };
  // a scene holding every object as points (her buffers), to be drawn with `material` into a target of the look's own
  Lab.crowd = function (material, o) {
    o = o || {}; const sc = new THREE.Scene();
    [pGeo, o.proj === false ? null : projGeo, o.head === false ? null : Lab.headGeo].forEach((g) => { if (!g) return; const p = new THREE.Points(g, material); p.frustumCulled = false; sc.add(p); });
    return sc;
  };
  // K vertices for each object: an instanced geometry whose per-object attributes (ipos, icolor, isize, ideb, ioid, ivel)
  // follow her buffers. In the vertex shader gl_VertexID runs 0..K-1 within an object. Draw it with THREE.Points.
  Lab.grains = function (K) {
    const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(K * 3), 3));
    const inst = { ipos: new THREE.InstancedBufferAttribute(pPos, 3), icolor: new THREE.InstancedBufferAttribute(pCol, 3), isize: new THREE.InstancedBufferAttribute(pSz, 1),
      ideb: new THREE.InstancedBufferAttribute(pDebris, 1), ioid: new THREE.InstancedBufferAttribute(Lab.oidAttr.array, 1), ivel: new THREE.InstancedBufferAttribute(Lab.velAttr.array, 3) };
    Object.keys(inst).forEach((k) => geo.setAttribute(k, inst[k])); geo.instanceCount = pGeo.drawRange.count;
    Lab.onPositions.push(() => { Object.keys(inst).forEach((k) => { inst[k].needsUpdate = true; }); geo.instanceCount = pGeo.drawRange.count; });
    return geo;
  };
  // draw a scene of the look's own as the world is turned now, into a target (cleared to black first unless keep)
  Lab.draw = function (sc, target, keep) {
    sc.rotation.copy(scene.rotation); const a = renderer.autoClear; renderer.autoClear = !keep;
    renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(target); call(sc, camera); renderer.autoClear = a;
  };
  // the date and the circular marker round the inspected object take one colour, e.g. Lab.ink('20,20,24', .7)
  Lab.ink = function (rgb, a) {
    const css = document.createElement('style'); a = a == null ? 0.7 : a;
    css.textContent = '#tl-date{color:rgba(' + rgb + ',' + a + ')!important}#reticle::before{border-color:rgba(' + rgb + ',' + Math.min(1, a + 0.2) + ')!important;box-shadow:0 0 9px rgba(' + rgb + ',.3),inset 0 0 7px rgba(' + rgb + ',.1)!important}';
    document.head.appendChild(css);
  };

  // ── dot styles ─────────────────────────────────────────────────────────────────────────────────────────────────────
  // Further on what a dot is made of. All stay inside the baseline's terms: black and white, grain, one light from the
  // upper left, the black kind and the white kind, and nearly still. Below a few pixels across, every style falls back
  // to the plain ball, so the crowded overview stays legible and the character shows as the view moves in.
  const STYLE = {
    // Engraved: tone carried by lines, as a burin would cut them: circles around the light's axis whose width follows the
    // shade. White balls take black lines that swell into the shadow; black balls take white lines that swell toward the light.
    engraved: `
      vec3 body(vec2 q, float r, float e){
        vec2 pl = ball(q, r); vec3 n = ballN(q, r); float d = dot(n, LIGHT);
        float N = clamp(floor(Rpx * .5), 3., 16.);
        float s = abs(fract(acos(clamp(d, -1., 1.)) / 3.14159 * N) - .5) * 2.;       // 0 on a line, 1 midway between two
        float w = 2.6 * N / (3.14159 * Rpx), t = smoothstep(-.45, .8, d), v;        // w: one pixel in those units
        if (vKind > .5) { float wd = t * t * .75; v = 1. - smoothstep(wd - w, wd + w, s); }
        else { float wd = (1. - t) * 1.05 - .08; v = smoothstep(wd - w, wd + w, s); }
        return vec3(mix(pl.x, v, smoothstep(3.5, 7., Rpx)), disc(r, e), pl.y);
      }`,
    // Stipple (from sketch h and the print work's particulate grain): the ball is only specks, fixed to it, white where
    // it is lit and black where it is not, thinning into dust at the edge instead of ending.
    stipple: `
      vec3 body(vec2 q, float r, float e){
        vec2 pl = ball(q, r); vec3 n = ballN(q, min(r, 1.)); float d = dot(n, LIGHT);
        float t = vKind > .5 ? .04 + pow(max(dot(n, HALF), 0.), 12.) : smoothstep(-.35, .6, d);
        float cells = clamp(floor(Rpx * .22), 2., 14.);
        vec2 g = (q * .5 + .5) * cells * 1.5, id = floor(g), f = fract(g) - .5;
        vec2 jit = (vec2(hash12(id + 3.1 + vSeed * 17.), hash12(id + 7.7 + vSeed * 29.)) - .5) * .5;
        float px1 = .75 * cells / Rpx, sp = 1. - smoothstep(.3 - px1, .3 + px1, length(f - jit));
        float keep = step(hash12(id + vSeed * 91.7), 1. - smoothstep(.55, 1.3, r));
        float lit = step(hash12(id + 5.5 + vSeed * 53.), t), k = smoothstep(5., 9., Rpx);
        return vec3(mix(pl.x, lit, k), mix(disc(r, e), sp * keep, k), pl.y * (1. - k));
      }`,
    // Agate: the solarising fold taken several times over, so the shading breaks into contour bands, bent by a grain in
    // the stone. Black with white veins, white with black veins.
    agate: `
      vec3 body(vec2 q, float r, float e){
        vec2 pl = ball(q, r); vec3 n = ballN(q, r);
        float t = smoothstep(-.5, .9, dot(n, LIGHT)) + .5 * (fbm2(q * 2.2 + vSeed * 40.) - .5);
        float bands = 2. + floor(vSeed * 3.), px1 = 3. * bands / Rpx;
        float v = abs(fract(t * bands + vSeed) * 2. - 1.);
        v = vKind > .5 ? .03 + .95 * smoothstep(.86 - px1, .86 + px1, v) : smoothstep(.14 - px1, .14 + px1, v);
        return vec3(mix(pl.x, v, smoothstep(3.5, 7., Rpx)), disc(r, e), pl.y);
      }`,
    // Facets: cut stones. A many-sided outline and flat faces leaning outward from the centre, each one tone. The black
    // kind is obsidian, a face or two catching the light; the white kind is quartz with dark seams.
    facets: `
      vec3 body(vec2 q, float r, float e){
        vec2 pl = ball(q, r);
        float N = 5. + floor(vSeed * 4.), seg = 6.28319 / N, a0 = vSeed * 6.283;
        float al = mod(atan(q.y, q.x) + a0 + seg * .5, seg) - seg * .5;
        float cover = disc(r * cos(al) / cos(seg * .5), e);
        vec2 g = rot(q, a0) * 1.7, id = floor(g), best = vec2(0.); float d1 = 9., d2 = 9.;
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
          vec2 c = id + vec2(float(i), float(j)), s = c + .5 + (vec2(hash12(c + vSeed * 31.), hash12(c + 11.3 + vSeed * 47.)) - .5) * .8;
          float dd = length(g - s); if (dd < d1) { d2 = d1; d1 = dd; best = s; } else if (dd < d2) d2 = dd;
        }
        vec2 lean = rot(best / 1.7, -a0);
        float d = dot(normalize(vec3(lean.x * 1.3, -lean.y * 1.3, .75)), LIGHT), seam = smoothstep(0., 4.4 / Rpx, d2 - d1), v;
        if (vKind > .5) v = (d > .8 ? 1. : .03 + .1 * max(d, 0.)) * seam + (1. - seam) * .4;
        else v = (.3 + .7 * smoothstep(0., .75, d)) * (.2 + .8 * seam);
        return vec3(mix(pl.x, v, smoothstep(4., 8., Rpx)), cover, vKind > .5 ? 0. : pl.y);
      }`,
    // Chrome (from sketch e and the burnished surface of the Mandaloids render): mirror balls in an empty studio, one
    // soft box upper left, one strip to the right, a horizon. Black chrome and pale chrome.
    chrome: `
      float studio(vec3 rd, float dark){
        float sky = smoothstep(-.05, .02, rd.y);
        float base = mix(.04, mix(.74, .1, dark), sky) + (1. - dark) * .22 * smoothstep(0., 1., rd.y);
        float box = smoothstep(.12, .2, rd.y) * (1. - smoothstep(.72, .8, rd.y)) * smoothstep(-.85, -.75, rd.x) * (1. - smoothstep(-.2, -.1, rd.x));
        float strip = (1. - smoothstep(.05, .09, abs(rd.x - .55))) * smoothstep(-.3, -.2, rd.y);
        float horizon = 1. - smoothstep(0., .05, abs(rd.y + .02));
        return clamp(base + box + strip * .9 - horizon * (1. - dark) * .6, 0., 1.);
      }
      vec3 body(vec2 q, float r, float e){
        vec2 pl = ball(q, r); vec3 n = ballN(q, r);
        vec3 rd = vec3(2. * n.z * n.x, 2. * n.z * n.y, 2. * n.z * n.z - 1.);                // the eye's ray, mirrored
        rd.xy = rot(rd.xy, (vSeed - .5) * .5);
        float v = studio(rd, step(.5, vKind));
        return vec3(mix(pl.x, v, smoothstep(3., 6., Rpx)), disc(r, e), pl.y);
      }`,
    // Urchin: burrs. A small core and a ring of spines of uneven length. The black kind is a silhouette whose tips catch
    // the light; the white kind is lit on one side and dark on the other.
    urchin: `
      vec3 body(vec2 q, float r, float e){
        vec2 pl = ball(q, r);
        float N = 9. + floor(vSeed * 9.), k = (atan(q.y, q.x) + vSeed * 6.283) * N / 6.28319, s = abs(fract(k) - .5) * 2.;
        float len = .95 + .45 * hash12(vec2(floor(k), vSeed * 77.)), core = .55;
        float edge = mix(len, core, pow(s, .55));                                    // long at a spine's centre, down to the core between
        float cover = 1. - smoothstep(edge - e * .6, edge + e * .3, r), rc = r / core;
        vec2 b = ball(q / core, min(rc, 1.));
        float side = dot(normalize(q + 1e-4) * vec2(1., -1.), LIGHT.xy), v;
        if (vKind > .5) v = rc < 1. ? b.x : .02 + .9 * smoothstep(.75, 1., r / len) * step(s, .35) * smoothstep(.2, .7, side);
        else v = rc < 1. ? b.x : mix(.12, .97, smoothstep(-.35, .25, side)) * (1. - .5 * s);
        float sh = vKind > .5 ? 0. : (1. - smoothstep(.4, 1.2, length(q - vec2(.25, .25)))) * .4 * vSharp, f = smoothstep(4., 8., Rpx);
        return vec3(mix(pl.x, v, f), mix(disc(r, e), cover, f), sh);
      }`,
    // Smoke (from the print work, and sketches f and i): each object a small standing puff. Soot for the black kind,
    // with one thin pale contour where it folds; pale smoke for the white kind, darkening again where it is thickest.
    smoke: `
      vec3 body(vec2 q, float r, float e){
        vec2 pl = ball(q, r);
        vec2 w = q + .35 * (vec2(fbm2(q * 1.6 + vSeed * 30. + uTime * .02), fbm2(q * 1.6 + vSeed * 30. + 9.7 - uTime * .02)) - .5);
        float dens = (1. - smoothstep(.15, 1.3, length(w))) * (.45 + 1.1 * fbm2(w * 2.4 + vSeed * 60.));
        float cover = smoothstep(.22, .6, dens) * (1. - smoothstep(1.2, 1.45, r));
        float t = clamp(dens * .9 + .25 * (.5 + .5 * dot(normalize(vec3(w.x, -w.y, .6)), LIGHT)), 0., 1.), p = pivotNow(), v;
        if (vKind > .5) v = .04 + .9 * pow(fold(t * .9, p), 6.);
        else v = .35 + .65 * fold(t * 1.05, p + .22);
        float f = smoothstep(3.5, 7., Rpx);
        return vec3(mix(pl.x, v, f), mix(disc(r, e), cover, f), pl.y * (1. - f * .6));
      }`,
    // Glyphs: no modelling at all. The white kind is a flat white disc with a hard shadow, the black kind a black diamond
    // with its two upper-left edges lit: signs on a chart.
    glyphs: `
      vec3 body(vec2 q, float r, float e){
        vec2 so = vec2(.24, .24); float cover, v, sh;
        if (vKind > .5) {
          float dm = (abs(q.x) + abs(q.y)) / 1.1, ds = (abs(q.x - so.x) + abs(q.y - so.y)) / 1.1;
          cover = disc(dm, e); v = .03 + .95 * smoothstep(.76, .8 + e * .3, dm) * step(q.x + q.y, 0.);
          sh = (1. - smoothstep(1. - e, 1. + e, ds)) * .45 * vSharp;
        } else {
          cover = disc(r, e); v = .97 - .12 * smoothstep(.6, 1., r) * step(0., q.x + q.y);
          sh = (1. - smoothstep(1. - e, 1. + e, length(q - so))) * .55 * vSharp;
        }
        return vec3(v, cover, sh);
      }`,
  };
  Object.keys(STYLE).forEach((name) => { Lab.layers[name] = () => Lab.dotStyle(STYLE[name]); });

  // ── code ───────────────────────────────────────────────────────────────────────────────────────────────────────────
  // After Ashley Zelinskie's own Reverse Abstraction works, in which an object is rebuilt from the hexadecimal of its
  // own file so that the human form and the machine form are one thing. All this piece holds of an object is its
  // record. So, from far away each object is one bit, a square pixel, set or unset: the machine's view. Nearer, it is
  // the ball: the human view. Under inspection the ball turns out to be written all over with the hexadecimal of
  // its own orbital record (catalogue number, epoch, inclination, node, eccentricity, perigee, anomaly, mean motion,
  // launch year: 24 bytes), lit as the ball was, the far side showing through. Debris tumbles: now and then a speck glints.
  Lab.layers.code = function () {
    const W_ = 1536, H_ = 1100, PER = 48, data = new Uint8Array(W_ * H_);
    const tex = new THREE.DataTexture(data, W_, H_, THREE.RedFormat, THREE.UnsignedByteType); tex.internalFormat = 'R8';
    tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.unpackAlignment = 1;
    const cv = document.createElement('canvas'); cv.width = 16 * 64; cv.height = 96;
    const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#fff';
    g.font = '78px "Courier New", Courier, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 16; i++) g.fillText(i.toString(16).toUpperCase(), i * 64 + 32, 52);
    const glyphs = new THREE.CanvasTexture(cv); glyphs.minFilter = THREE.LinearMipmapLinearFilter; glyphs.magFilter = THREE.LinearFilter;
    Lab.dotUniform('uData', { value: tex }); Lab.dotUniform('uGlyphs', { value: glyphs });
    Lab.u.dots.uTumble.value = 1; Lab.u.dots.uHeroSize.value = 12;     // large enough under inspection for its record to be read
    const deg = (r) => Math.round((((r || 0) * 180 / Math.PI) % 360 + 360) % 360 * 100);
    let built = -1, tick = 0;
    Lab.onPositions.push(() => {
      const n = pGeo.drawRange.count; if (n === built && (tick++ % 90)) return; built = n;
      data.fill(0);
      for (let k = 0; k < objects.length; k++) {
        const o = objects[k], i = o.renderIdx; if (!(i >= 0)) continue;
        const b = [o.norad || 0, 6, Math.floor((o.epoch_ms || 0) / 1000), 8, deg(o.inc), 4, deg(o.raan), 4, Math.round((o.ecc || 0) * 1e7), 6, deg(o.argp), 4, deg(o.M0), 4,
          Math.round((o.mm || 0) * 1e8), 8, new Date(o.launchMs || 0).getUTCFullYear(), 4];
        let at = Math.floor(i / 32) * W_ + (i % 32) * PER;
        for (let f = 0; f < b.length; f += 2) { const hex = Math.max(0, b[f]).toString(16).padStart(b[f + 1], '0').slice(-b[f + 1]); for (let c = 0; c < hex.length; c++) data[at++] = parseInt(hex[c], 16); }
      }
      tex.needsUpdate = true;
    });
    Lab.dotStyle(`
      uniform sampler2D uGlyphs, uData;
      float nib(float k){ return floor(texture2D(uData, vec2((mod(vSlot, 32.) * 48. + k + .5) / 1536., (floor(vSlot / 32.) + .5) / 1100.)).r * 255. + .5); }
      float glyph(vec3 n, float NC){                                        // ink of the character at this point of the shell
        float lat = asin(clamp(n.y, -1., 1.)), NR = max(2., floor(NC * .62));
        vec2 g = vec2((atan(n.x, n.z) / 3.14159 + .5) * NC, (.5 - lat / 3.14159) * NR), id = floor(g), f = fract(g);
        float h = nib(mod(id.y * NC + id.x, 48.));
        return texture2D(uGlyphs, vec2((h + .1 + f.x * .8) / 16., 1. - (.06 + f.y * .88))).r * smoothstep(1.45, 1.2, abs(lat));
      }
      vec3 body(vec2 q, float r, float e){
        vec2 pl = ball(q, r);
        float bit = 1. - smoothstep(3.2, 5.5, Rpx);                         // far away: one bit, a square pixel
        float cover = mix(disc(r, e), 1. - smoothstep(1. - e, 1. + e * .2, max(abs(q.x), abs(q.y)) * 1.12), bit);
        float v = mix(pl.x, vKind > .5 ? .04 : .97, bit), sh = pl.y;
        float open = smoothstep(14., 26., Rpx) * step(vBig, 1.5);            // under inspection: the shell of characters
        if (open > 0. && r < 1.) {
          vec3 n = ballN(q, r); float NC = clamp(floor(Rpx / 5.5), 4., 26.);
          float front = smoothstep(.25, .75, glyph(n, NC)), back = 0.;      // thin strokes, so the ball keeps its own tone from a step away
          float ink = max(front, back), veil = .86;                          // the ball stays, thinned a little, and the record is cut into it in the opposite tone
          float tone = mix(pl.x, vKind > .5 ? (front >= back ? .96 : .42) : (front >= back ? .03 : .6), ink);
          cover = mix(cover, mix(veil, 1., ink) * disc(r, e), open); v = mix(v, tone, open); sh *= 1. - .5 * open;
        }
        return vec3(v, cover, sh);
      }`);
  };

  // ── wells ──────────────────────────────────────────────────────────────────────────────────────────────────────────
  // After her sculpture Time Will Tell, where stone bends under the bronze bodies it cradles. The show is called The
  // Weight of Space: here the ground gives way under every object, by a long slope and not a bevel, a little for a small
  // satellite, more for a large one, and the loads add, so the crowded low orbits are one sink that deepens with the years.
  // Debris weighs too. The dots sit in what they have pressed.
  Lab.layers.wells = function () {
    const D = Lab.u.dots, U = Lab.u.wells = { uWellK: { value: 0.13 }, uWellDark: { value: 0.22 } };
    const mat = new THREE.ShaderMaterial({
      uniforms: Object.assign({}, D, { uRoom: { value: 7 }, uCapPx: { value: 300 } }), vertexShader: Lab.dots.vertexShader,
      fragmentShader: `varying float vKind, vCrowd, vBig;
        void main(){ if (vKind > 2.5 || vBig > 1.5) discard; vec2 q = (gl_PointCoord - .5) * 2.; float k = max(1. - dot(q, q), 0.); k = k * k * k;
          gl_FragColor = vec4(k * mix(1.7, 1., vCrowd) * (vKind > 1.5 ? .45 : 1.), 0., 0., 1.); }`,
      transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    });
    const a = new THREE.Points(pGeo, mat), b = new THREE.Points(projGeo, mat); a.frustumCulled = b.frustumCulled = false; Lab.hScene.add(a, b);
    ground.defines.WELLS = 1; ground.uniforms.uWellK = U.uWellK; ground.uniforms.uWellDark = U.uWellDark;
    ground.uniforms.uRelief.value = 0.85; ground.uniforms.uNZ.value = 0.05; ground.uniforms.uShadow.value = 0.9; ground.needsUpdate = true;
  };

  // ── trails ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  // From A Theory of General Instability (a filament is many samples of one path) and the ghost arcs in the HAL 265
  // study. Each object carries a short exposure of its own travel: a streak along its true direction of motion whose
  // length follows its orbital speed, so low orbit is hatched and the geostationary belt is nearly points. Nothing is
  // smeared by the camera: the streak is computed, not accumulated. The white kind's trail passes through one solarised
  // band; the black kind's is soot. Debris is a broken dash, because it tumbles.
  Lab.layers.trails = function () {
    Lab.u.dots.uTrail.value = 0.085;
    Lab.dotStyle(`
      vec2 along(vec2 q){ vec2 d = vec2(vTail.x, -vTail.y); float s = clamp(dot(q, -d), 0., vTail.z); return vec2(length(q + d * s), vTail.z > 0. ? s / vTail.z : 0.); }   // distance to the trail's axis, and how far down it
      vec3 body(vec2 q, float r, float e){
        vec2 pl = ball(q, r); float cover = disc(r, e), v = pl.x;
        if (vTail.z > .1) {
          vec2 st = along(q); float w = mix(.95, .2, st.y);
          float ta = (1. - smoothstep(w - e, w + e * .2, st.x)) * pow(1. - st.y, .7);
          float tv = vKind > .5 ? .03 : pow(fold(1. - st.y * .92, pivotNow()), .8);
          float a = cover + ta * (1. - cover);
          v = (v * cover + tv * ta * (1. - cover)) / max(a, .0001); cover = a;
        }
        return vec3(v, cover, pl.y * .7);
      }
      vec3 debris(vec2 q, float r, float e){
        if (vTail.z < .1) { float d3 = min(length(q - vec2(0., -.42)), min(length(q - vec2(-.38, .22)), length(q - vec2(.38, .22)))); return vec3(.05, (1. - smoothstep(.15, .25, d3)) * .85, 0.); }
        vec2 st = along(q);
        float dash = step(.45, fract(st.y * (2. + 3. * vSeed) + vSeed * 7.));
        return vec3(.05, (1. - smoothstep(.3 - e, .3 + e, st.x)) * dash * (1. - st.y) * .9, 0.);
      }`, { STYLE_DEBRIS: 1 });
  };

  // ── minerals ───────────────────────────────────────────────────────────────────────────────────────────────────────
  // From Mandaloids (a solid defined by a distance function with hash-jittered parameters, found by marching a ray,
  // edges eaten where the march runs out). Each object, once it is large enough to see, is a small cut and hollowed
  // solid whose shape comes from its catalogue number, so it is the same stone at every date. Marched inside its own
  // sprite; below ten pixels it is the plain ball.
  Lab.layers.minerals = function () {
    Lab.dotStyle(`
      float hs(float k){ return fract(sin(vSeed * 91.7 + k * 12.9898) * 43758.5453); }
      mat2 spin;
      float solid(vec3 p){
        p.xz = spin * p.xz; p.xy = mat2(.8, -.6, .6, .8) * p.xy;
        float d = length(p) - .86;
        d = max(d, dot(p, normalize(vec3(hs(1.) - .5, hs(2.) - .5, hs(3.) + .3))) - (.35 + .4 * hs(4.)));          // cut faces
        d = max(d, dot(p, normalize(vec3(hs(5.) - .5, -hs(6.) - .2, hs(7.) - .5))) - (.3 + .45 * hs(8.)));
        d = max(d, dot(p, normalize(vec3(-hs(9.) - .2, hs(10.) - .5, hs(11.) - .5))) - (.3 + .45 * hs(12.)));
        for (int i = 0; i < 4; i++) { float f = float(i) * 5.;                                                       // eaten hollows
          vec3 c = normalize(vec3(hs(20. + f) - .5, hs(21. + f) - .5, hs(22. + f) - .5)) * (.75 + .3 * hs(23. + f));
          d = max(d, .28 + .3 * hs(24. + f) - length(p - c)); }
        return d;
      }
      vec3 body(vec2 q, float r, float e){
        vec2 pl = ball(q, r); float f = smoothstep(9., 16., Rpx) * step(vBig, 1.5);
        if (f <= 0.) return vec3(pl.x, disc(r, e), pl.y);
        float a = vSeed * 6.283 + uTime * .015; spin = mat2(cos(a), -sin(a), sin(a), cos(a));
        vec3 ro = vec3(q.x, -q.y, 1.3), p = ro; float t = 0., hit = 0., near = 9.;
        for (int i = 0; i < 30; i++) { p = ro - vec3(0., 0., t); float d = solid(p); near = min(near, d); if (d < .004) { hit = 1.; break; } t += d; if (t > 2.6) break; }
        float cover = hit > .5 ? 1. : 1. - smoothstep(0., 3. / Rpx, near);
        vec2 k = vec2(1., -1.) * .012;
        vec3 n = normalize(k.xyy * solid(p + k.xyy) + k.yyx * solid(p + k.yyx) + k.yxy * solid(p + k.yxy) + k.xxx * solid(p + k.xxx));
        float ao = clamp(solid(p + n * .16) / .16, 0., 1.), d = dot(n, LIGHT), v;
        if (vKind > .5) v = .03 + 1.1 * pow(max(dot(n, HALF), 0.), 26.) + .1 * (1. - ao);
        else { v = smoothstep(-.14, .4, d) * mix(.4, 1., ao); v = mix(v, pow(fold(v, pivotNow()), 1.4), (1. - ao) * uFold); }
        return vec3(mix(pl.x, v, f), mix(disc(r, e), cover, f), pl.y);
      }`, { SINGLE: 1 });
  };

  // ── beads ──────────────────────────────────────────────────────────────────────────────────────────────────────────
  // From Mandaloids (glass: a surface that bends what is behind it, a thin lens). Each object is a glass bead in which
  // the ground and the orbit lines behind it appear upside down, bent more toward the rim; the black kind is smoked
  // glass. Needs something to bend, so it is shown over the woven ground.
  Lab.layers.beads = function () {
    const BEAD = `
      uniform sampler2D uFrame; uniform vec2 uRes;
      vec3 body(vec2 q, float r, float e){
        vec2 pl = ball(q, r); vec3 n = ballN(q, r);
        vec2 off = -q * Rpx * (1.9 - .9 * n.z);                              // a ball lens turns the view over; the bend grows toward the rim
        float seen = dot(texture2D(uFrame, (gl_FragCoord.xy + vec2(off.x, -off.y)) / uRes).rgb, vec3(.3333));
        float fres = pow(1. - n.z, 3.), spec = pow(max(dot(n, HALF), 0.), 60.), d = dot(n, LIGHT), v;
        if (vKind > .5) v = seen * .2 + .95 * spec + .3 * fres * smoothstep(-.2, .5, d);
        else v = seen * .82 + .1 + .85 * spec + .3 * fres * smoothstep(-.2, .5, d) - .45 * fres * smoothstep(.2, -.5, d) - .12 * fres;
        return vec3(mix(pl.x, v, smoothstep(3., 6., Rpx)), disc(r, e), pl.y * .6);
      }`;
    const mk = (m) => new THREE.ShaderMaterial({ uniforms: Object.assign({}, m.uniforms, { uFrame: { value: null } }), vertexShader: m.vertexShader,
      fragmentShader: DOT_HEAD + BEAD + DOT_TAIL, transparent: true, depthTest: false, depthWrite: false });
    const bm = mk(Lab.dots), bh = mk(Lab.heroDots), bScene = new THREE.Scene();
    [[pGeo, bm], [projGeo, bm], [Lab.headGeo, bm], [pGeo, bh], [projGeo, bh]].forEach(([geo, m]) => { const o = new THREE.Points(geo, m); o.frustumCulled = false; bScene.add(o); });
    Lab.dotObjs.forEach((o) => { o.visible = false; });                   // the beads are drawn after everything they bend
    const copy = new THREE.ShaderMaterial({ uniforms: { src: { value: null } }, vertexShader: QUAD_VS, depthTest: false, depthWrite: false,
      fragmentShader: 'uniform sampler2D src; varying vec2 vUV; void main(){ gl_FragColor = texture2D(src, vUV); }' });
    Lab.post.push((frame) => {
      copy.uniforms.src.value = frame; Lab.pass(copy, null);
      bm.uniforms.uFrame.value = bh.uniforms.uFrame.value = frame; bScene.rotation.copy(scene.rotation);
      const auto = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(null); call(bScene, camera); renderer.autoClear = auto;
    });
  };



  // ── fused ──────────────────────────────────────────────────────────────────────────────────────────────────────────
  // From sketch a, "soft dots", and its reference EMBOSS 0: draw nothing as separate things; let every object add to one
  // field and take the surface where the field is high enough, so neighbours join with a smooth neck and a crowd becomes
  // one body. Here there are two fields, the white kind and the black kind, each lit as in the baseline, and where both
  // are present the stronger one shows. Debris, projected objects and the time orbit's dot stay as they are.
  Lab.layers.fused = function () {
    const S_ = Lab.u.dots; S_.uHide.value = 1;
    const U = Lab.u.fused = { uIso: { value: 0.3 }, uSplitK: { value: 0.006 } };
    const fScene = new THREE.Scene();
    const kern = new THREE.ShaderMaterial({
      uniforms: S_, vertexShader: Lab.dots.vertexShader,
      fragmentShader: `varying vec2 vSplit; varying float vR, vKind, vPx, vSharp, vSeed, vCrowd, vBig;
        void main(){ if (vKind > 1.5 || vBig > .5) discard;
          vec2 q = (gl_PointCoord - .5) / vR; float k = max(1. - dot(q, q) / 2.25, 0.); k *= k;      // reaches half a radius beyond the ball
          gl_FragColor = vKind > .5 ? vec4(0., k, 0., 1.) : vec4(k, 0., 0., 1.); }`,
      transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    });
    const ka = new THREE.Points(pGeo, kern), kb = new THREE.Points(projGeo, kern); ka.frustumCulled = kb.frustumCulled = false; fScene.add(ka, kb);
    let fRT = Lab.target(size.x, size.y); Lab.resize.push((s) => { fRT.dispose(); fRT = Lab.target(s.x, s.y); });
    const matter = new THREE.ShaderMaterial({
      uniforms: { uF: { value: null }, uRes: { value: new THREE.Vector2() }, uIso: U.uIso, uSplitK: U.uSplitK, uScale: S_.uScale,
        uGroundTone: S_.uGroundTone, uGrain: S_.uGrain, uGrit: S_.uGrit, uTime: S_.uTime, uGrainRate: S_.uGrainRate, uFold: S_.uFold, uPivot: S_.uPivot },
      vertexShader: 'varying vec2 vUV; void main(){ vUV = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `
        uniform sampler2D uF; uniform vec2 uRes; uniform float uIso, uSplitK, uScale, uGroundTone, uGrain, uGrit, uTime, uGrainRate, uFold, uPivot;
        varying vec2 vUV;
        ${HASH}
        const vec3 LIGHT = vec3(-.6227, .5223, .5826), HALF = vec3(-.35, .2936, .8895);
        vec2 at(vec2 uv){                                                     // tone and cover of the matter at uv
          vec2 f = texture2D(uF, uv).rg, px = 1.5 / uRes; float m = max(f.r, f.g);
          vec2 fx = texture2D(uF, uv + vec2(px.x, 0.)).rg - texture2D(uF, uv - vec2(px.x, 0.)).rg;
          vec2 fy = texture2D(uF, uv + vec2(0., px.y)).rg - texture2D(uF, uv - vec2(0., px.y)).rg;
          bool black = f.g > f.r;
          vec2 gr = black ? vec2(fx.g, fy.g) : vec2(fx.r, fy.r); float gl = length(gr) + .00001;
          float cover = smoothstep(uIso - gl * .5, uIso + gl * .5, m);
          float h = smoothstep(uIso, uIso + .9, m);                           // rises from the outline, levels off inside a crowd
          vec3 n = normalize(vec3(-gr * 3., .05 + .55 * h));
          float d = dot(n, LIGHT), rim = 1. - smoothstep(0., .5, h), v;
          if (black) v = .03 + 1.1 * pow(max(dot(n, HALF), 0.), 30.) + .3 * rim * smoothstep(-.2, .5, d);
          else { v = smoothstep(-.14, .4, d); v = mix(v, pow(max(1. - abs(1. - v / uPivot), 0.), 1.4), rim * uFold); }
          float sh = smoothstep(uIso - .05, uIso + .05, texture2D(uF, uv + vec2(-7., 7.) * uScale / uRes).r) * .45;      // the white matter's shadow, lower right
          float a = cover + sh * (1. - cover);
          return vec2(v * cover / max(a, .0001), a);
        }
        void main(){
          vec2 d = vUV - .5; d *= (.3 + dot(d, d)) * uSplitK;
          vec2 g = at(vUV), r = at(vUV + d), b = at(vUV - d);
          float a = max(g.y, max(r.y, b.y));
          if (a < .004) discard;
          vec3 c = (vec3(r.x * r.y, g.x * g.y, b.x * b.y) + uGroundTone * (a - vec3(r.y, g.y, b.y))) / a;
          float h = hash12(gl_FragCoord.xy + floor(uTime * uGrainRate) * 3.);
          c = mix(c, smoothstep(vec3(h - .3), vec3(h + .3), c), uGrit); c += (h - .5) * uGrain;
          gl_FragColor = vec4(c, a);
        }`,
      transparent: true, depthTest: false, depthWrite: false,
    });
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), matter); sheet.frustumCulled = false; sheet.renderOrder = 4; scene.add(sheet);
    Lab.height.push(() => {
      fScene.rotation.copy(scene.rotation);
      renderer.setRenderTarget(fRT); call(fScene, camera);
      matter.uniforms.uF.value = fRT.texture; matter.uniforms.uRes.value.copy(size);
    });
  };

  // ── foam ───────────────────────────────────────────────────────────────────────────────────────────────────────────
  // From EMBOSS 0 (every dot is a distance field, and the fields are joined into one surface), taken the other way from
  // `fused`: here the join is a contest. Each pixel belongs to the object whose centre is nearest in that object's own
  // radii, so a ball alone is a ball, and balls that crowd each other cannot overlap: they flatten against one another
  // into cells with a seam between. The crowded low orbits become a tight black-and-white mosaic in which every object
  // is still one countable piece; the geostationary belt is a string of pearls just touching.
  Lab.layers.foam = function () {
    const D = Lab.u.dots; D.uHide.value = 1;
    const fScene = new THREE.Scene();
    const cone = new THREE.ShaderMaterial({
      uniforms: Object.assign({}, D, { uRoom: { value: 3.3 } }), vertexShader: Lab.dots.vertexShader,
      fragmentShader: `varying float vR, vKind, vPx, vSeed, vBig;
        void main(){ if (vKind > 1.5 || vBig > .5) discard;
          vec2 q = (gl_PointCoord - .5) / vR; float r = length(q); if (r > 1.6) discard;
          gl_FragDepth = clamp(r / 1.7, 0., .999);                             // a cone: the nearest centre takes the pixel
          gl_FragColor = vec4(q, vKind + .9 * vSeed, vR * vPx); }`,
      depthTest: true, depthWrite: true, blending: THREE.NoBlending,
    });
    const ca = new THREE.Points(pGeo, cone), cb = new THREE.Points(projGeo, cone); ca.frustumCulled = cb.frustumCulled = false; fScene.add(ca, cb);
    const mk = (s) => Lab.target(s.x, s.y, { depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    let fRT = mk(size); Lab.resize.push((s) => { fRT.dispose(); fRT = mk(s); });
    const cells = new THREE.ShaderMaterial({
      uniforms: { uF: { value: null }, uRes: { value: new THREE.Vector2() }, uScale: D.uScale, uGroundTone: D.uGroundTone, uGrain: D.uGrain, uGrit: D.uGrit,
        uTime: D.uTime, uGrainRate: D.uGrainRate, uGrainPx: D.uGrainPx, uFold: D.uFold, uPivot: D.uPivot },
      vertexShader: 'varying vec2 vUV; void main(){ vUV = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `
        uniform sampler2D uF; uniform vec2 uRes; uniform float uScale, uGroundTone, uGrain, uGrit, uTime, uGrainRate, uGrainPx, uFold, uPivot; varying vec2 vUV;
        ${HASH}
        const vec3 LIGHT = vec3(-.6227, .5223, .5826), HALF = vec3(-.35, .2936, .8895);
        float other(vec4 t, vec2 uv){ vec4 n = texture2D(uF, uv); return step(.5, n.a) * step(.0005, abs(n.z - t.z)); }
        void main(){
          vec4 t = texture2D(uF, vUV); vec2 px = 1.2 / uRes;
          float sh = 0.; { vec4 s = texture2D(uF, vUV + vec2(-6., 6.) * uScale / uRes); sh = step(.5, s.a) * step(s.z, .95) * step(length(s.xy), 1.) * .4; }   // the white kind's shadow, lower right
          float r = length(t.xy), aa = 1.5 / max(t.a, 1.), cover = t.a > .5 ? 1. - smoothstep(1. - aa, 1., r) : 0.;
          float a = cover + sh * (1. - cover); if (a < .004) discard;
          float black = step(.95, t.z), v;
          vec3 n = vec3(t.x, -t.y, sqrt(max(1. - r * r, 0.))); float d = dot(n, LIGHT), rim = smoothstep(.5, .98, r);
          if (black > .5) v = .03 + 1.15 * pow(max(dot(n, HALF), 0.), 42.) + .5 * rim * rim * smoothstep(-.3, .5, d);
          else { v = smoothstep(-.14, .4, d); v = mix(v, pow(max(1. - abs(1. - v / uPivot), 0.), 1.4), rim * uFold); }
          // where the next pixel belongs to someone else, the two are pressed together: a seam
          float seam = max(max(other(t, vUV + vec2(px.x, 0.)), other(t, vUV - vec2(px.x, 0.))), max(other(t, vUV + vec2(0., px.y)), other(t, vUV - vec2(0., px.y))));
          float tiny = 1. - smoothstep(2.6, 5.5, t.a);
          v = mix(v, black > .5 ? .03 : .97, tiny);
          v = mix(v, black > .5 ? .55 : .02, seam * .9 * smoothstep(3.5, 9., t.a));
          float c = v * cover / max(a, .0001);
          float h = hash12(floor(gl_FragCoord.xy / uGrainPx) + floor(uTime * uGrainRate) * 3.);
          c = mix(c, smoothstep(h - .3, h + .3, c), uGrit) + (h - .5) * uGrain;
          gl_FragColor = vec4(vec3(c), a);
        }`,
      transparent: true, depthTest: false, depthWrite: false,
    });
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), cells); sheet.frustumCulled = false; sheet.renderOrder = 4; scene.add(sheet);
    Lab.height.push(() => {
      fScene.rotation.copy(scene.rotation);
      renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(fRT); call(fScene, camera); renderer.setClearColor(0x000000, 1);
      cells.uniforms.uF.value = fRT.texture; cells.uniforms.uRes.value.copy(size);
    });
  };

  // ── speckle ────────────────────────────────────────────────────────────────────────────────────────────────────────
  // From EMBOSS 0 (one field made by all the dots, each dot's reach far wider than the dot, the field lit by its slope)
  // and the HAL studies (add linearly, compress afterwards). Here the field is a wave: every object sends out faint
  // rings, read against a steady reference as on a hologram plate. One object alone sits in a few long rings; two near
  // each other make moire; ten thousand make speckle, a grain produced by the crowd itself. The two kinds are half a
  // wave apart, so where they meet they cancel along dark lines. The field is normalised by how much has been added, so
  // a crowd keeps its contrast instead of clipping; it is pressed into the ground and lit, the ground also rises in a
  // broad hill under each object, and the smallest dots take the field's tone, so the low-orbit crowd shows it too.
  Lab.layers.speckle = function () {
    const D = Lab.u.dots, U = Lab.u.speckle = { uSpRef: { value: 0.55 }, uSpTone: { value: 0.035 }, uSpDepth: { value: 1.1 }, uWave: { value: 10 }, uS: { value: 0.5 } };
    const add = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor };
    const wave = new THREE.ShaderMaterial(Object.assign({
      uniforms: { uDist: D.uDist, dpr: D.dpr, uDot: D.uDot, uTime: D.uTime, uS: U.uS, uWave: U.uWave },
      vertexShader: `attribute float size; attribute float isDebris; attribute vec3 color; uniform float uDist, dpr, uDot, uS;
        varying float vKind, vPx, vAmp, vJ;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.);
          float out_ = smoothstep(8., 17., uDist), crowded = step(size, .09);
          float px = size * 3.2 * (680. / 18.) * pow(uDist / 18., .22) * 1.35 * pow(uDist / max(-mv.z, .01), .3) * mix(1., .42, out_ * crowded);
          px = clamp(px * uDot, mix(4.4, 2.3, out_) * dpr, 22. * dpr * uDot) * uS;                    // the ball, in this half-size buffer
          float reach = crowded > .5 ? min(px * 9., 92. * uS) : min(px * 20., 640. * uS);           // short in the crowd, long where there is room
          gl_PointSize = reach; vPx = reach; vJ = fract(float(gl_VertexID) * .61803) * .5;
          vKind = isDebris > .5 ? 2. : (color.b - color.r > .15 ? 1. : (min(color.r, min(color.g, color.b)) > .9 ? 3. : 0.));
          vAmp = (.5 + 4. * min(size, .14)) * (length(position) > 7.2 ? .3 : 1.) * (isDebris > .5 ? .4 : 1.) * step(size, .5);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform float uTime, uWave; varying float vKind, vPx, vAmp, vJ;
        void main(){ if (vKind > 2.5) discard;
          vec2 q = (gl_PointCoord - .5) * 2.; float r = length(q); if (r >= 1.) discard;
          float w = pow(1. - r * r, 2.), env = w * .3 / sqrt(.03 + r) * vAmp;
          float ph = r * .5 * vPx * 6.28319 / uWave - uTime * .1 + vJ + (vKind > .5 && vKind < 1.5 ? 3.14159 : 0.);
          gl_FragColor = vec4(env * cos(ph), env * sin(ph), env * env, w * (1. - r * r) * .2 * vAmp); }` }, add));   // wave (two parts), how much was added, and a hill
    const wScene = new THREE.Scene(), wa = new THREE.Points(pGeo, wave), wb = new THREE.Points(projGeo, wave); wa.frustumCulled = wb.frustumCulled = false; wScene.add(wa, wb);
    const mk = (s) => Lab.target(Math.ceil(s.x / 2), Math.ceil(s.y / 2));
    let fRT = mk(size); Lab.resize.push((s) => { fRT.dispose(); fRT = mk(s); });
    const field = { value: null };
    ground.defines.SPECKLE = 1; Object.assign(ground.uniforms, { uField: field, uSpRef: U.uSpRef, uSpTone: U.uSpTone, uSpDepth: U.uSpDepth }); ground.needsUpdate = true;
    Lab.dotUniform('uField', field); Lab.dotUniform('uSpRef', U.uSpRef);
    Lab.dotStyle(`
      uniform sampler2D uField; uniform vec2 uRes; uniform float uSpRef;
      vec3 body(vec2 q, float r, float e){
        vec2 b = ball(q, r); vec4 a = texture2D(uField, gl_FragCoord.xy / uRes);
        float sp = (2. * uSpRef * a.x + dot(a.xy, a.xy) - a.z) / (uSpRef * uSpRef + a.z);
        return vec3(b.x + sp * .18 * (1. - smoothstep(5., 7., Rpx)), disc(r, e), b.y);       // the smallest dots carry the field
      }`);
    Lab.height.push(() => {
      const k = D.uScale.value || 1; U.uS.value = 0.5 * k; U.uWave.value = 10 * k;
      wScene.rotation.copy(scene.rotation); renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(fRT); call(wScene, camera); renderer.setClearColor(0x000000, 1);
      field.value = fRT.texture;
    });
  };

  // ── graphite ───────────────────────────────────────────────────────────────────────────────────────────────────────
  // From Entangled #245 (coverage first, ink afterwards: very many small hard-edged points added into a buffer that
  // only counts them, then one pass that turns the count into tone; sizes with a heavy tail, a rare bold point, a veil
  // of strays) and A Theory of General Instability (a thing drawn as grains whose density is its tone). Each object is
  // a small cloud of specks of ONE ink: white for the white kind, black for the black kind. Its form is made by
  // density alone: the lit side keeps every speck, the shade one in eight; the black kind leaves its highlight bare.
  // Smaller balls get fewer specks. The object under inspection gets eighty thousand, counted in a buffer of its own
  // so that it stands in front of the crowd.
  Lab.layers.graphite = function () {
    const D = Lab.u.dots, K = 64, HK = 80000; D.uHide.value = 3;       // balls and debris specks are both drawn here, as grains
    const COMMON = `
      uniform float uDist, uScale, dpr, uDot, uTime, uHeroSize, uHeroK, uHeroKind, uHeroOid; uniform vec2 uRes; uniform vec3 uHero;
      varying float vInk, vA;
      float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
      void gone(){ gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 1.; vInk = 0.; vA = 0.; }
      void speck(vec3 centre, float size, float kind, float seed, float id, float heroK, float count){     // one speck of one object
        vec4 mv = modelViewMatrix * vec4(centre, 1.);
        float out_ = smoothstep(8., 17., uDist), crowded = step(size, .09), nearK = smoothstep(3., .5, -mv.z);
        float px = size * 3.2 * (680. / 18.) * pow(uDist / 18., .22) * 1.35 * pow(uDist / max(-mv.z, .01), .3) * mix(1., .42, out_ * crowded);
        px = clamp(px * uDot * (1. + 1.6 * nearK) * (1. + uHeroSize * heroK), mix(4.4, 2.3, out_) * dpr, 22. * dpr * uDot * (1. + 3. * nearK) * (1. + uHeroSize * heroK)) * uScale;
        if (id >= count * clamp(px / (16. * uScale), .12, 1.)) { gone(); return; }                          // a smaller ball is made of fewer specks
        float z = 1. - 2. * h1(id + seed * 311.), rr = sqrt(max(1. - z * z, 0.)), th = 6.28319 * h1(id * 1.37 + seed * 173. + 5.) + uTime * .02 * (.5 + seed);
        vec3 d = vec3(rr * cos(th), z, rr * sin(th));                                                       // a point of the ball; the cloud turns, barely
        float stray = step(.88, h1(id * 2.11 + seed * 71.)), veil = 1. + stray * 2. * pow(h1(id * 4.3 + seed * 7.), 4.);   // one in eight strays outward
        float keep;
        if (kind > .5) { vInk = 0.; keep = 1. - step(.93, .5 + .5 * dot(d, vec3(-.35, .2936, .8895))); }    // black ink; the highlight is left bare
        else { vInk = 1.; keep = step(h1(id * 7.9 + seed * 41.), mix(.12, 1., smoothstep(-.25, .35, dot(d, vec3(-.6227, .5223, .5826))))); }   // white ink; thin in the shade
        vec4 clip = projectionMatrix * mv; clip.xy += d.xy * veil * px / uRes * clip.w; gl_Position = clip;
        float big = pow(h1(id * 5.7 + seed * 3.), 4.), bold = step(.997, h1(id * 9.1 + seed));
        if (heroK > 0.) { gl_PointSize = max(1., (.8 + .4 * big + 1.6 * bold) * uScale); vA = (.10 + .5 * bold) * keep * mix(1., .5, stray) * mix(1., .5, step(d.z, 0.)); }
        else { gl_PointSize = max(1., (.9 + 1.4 * big + 1.9 * bold) * uScale); vA = (.14 + .2 * big + .5 * bold) * keep * mix(1., .5, stray) * mix(1., .55, step(d.z, 0.)); }
      }`;
    const FS = 'varying float vInk, vA; void main(){ if (length(gl_PointCoord - .5) > .5) discard; gl_FragColor = vec4(vInk * vA, (1. - vInk) * vA, 0., 1.); }';
    const add = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };
    const uni = Object.assign({}, D, { uHeroOid: { value: 0 } });
    const crowd = new THREE.ShaderMaterial(Object.assign({ uniforms: uni, fragmentShader: FS, vertexShader: COMMON + `
      attribute vec3 ipos; attribute vec3 icolor; attribute float isize, ideb, ioid;
      void main(){
        float kind = ideb > .5 ? 2. : (icolor.b - icolor.r > .15 ? 1. : (min(icolor.r, min(icolor.g, icolor.b)) > .9 ? 3. : 0.));
        if (kind > 2.5 || (uHeroK > .02 && distance(ipos, uHero) < .0005)) { gone(); return; }
        speck(ipos, isize, min(kind, 1.), fract(ioid * .61803), float(gl_VertexID), 0., kind > 1.5 ? 25. : ${K}.);   // debris: a few dark grains
      }` }, add));
    const one = new THREE.ShaderMaterial(Object.assign({ uniforms: uni, fragmentShader: FS, vertexShader: COMMON + `
      void main(){ if (uHeroK < .02 || uHeroKind > 1.5) { gone(); return; } speck(uHero, .14, uHeroKind, fract(uHeroOid * .61803), float(gl_VertexID), uHeroK, 1e9); }` }, add));
    const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(K * 3), 3));
    const inst = { ipos: new THREE.InstancedBufferAttribute(pPos, 3), icolor: new THREE.InstancedBufferAttribute(pCol, 3), isize: new THREE.InstancedBufferAttribute(pSz, 1),
      ideb: new THREE.InstancedBufferAttribute(pDebris, 1), ioid: new THREE.InstancedBufferAttribute(Lab.oidAttr.array, 1) };
    Object.keys(inst).forEach((k) => geo.setAttribute(k, inst[k])); geo.instanceCount = 0;
    const hgeo = new THREE.BufferGeometry(); hgeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(HK * 3), 3));
    const cScene = new THREE.Scene(), hScene2 = new THREE.Scene(), pc = new THREE.Points(geo, crowd), ph = new THREE.Points(hgeo, one); pc.frustumCulled = ph.frustumCulled = false; cScene.add(pc); hScene2.add(ph);
    Lab.onPositions.push(() => { Object.keys(inst).forEach((k) => { inst[k].needsUpdate = true; }); geo.instanceCount = pGeo.drawRange.count; });
    let cRT = Lab.target(size.x, size.y), hRT2 = Lab.target(size.x, size.y);
    Lab.resize.push((s) => { cRT.dispose(); hRT2.dispose(); cRT = Lab.target(s.x, s.y); hRT2 = Lab.target(s.x, s.y); });
    const ink = new THREE.ShaderMaterial({
      uniforms: { uC: { value: null }, uHc: { value: null }, uGrain: D.uGrain, uGrainPx: D.uGrainPx },
      vertexShader: 'varying vec2 vUV; void main(){ vUV = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `uniform sampler2D uC, uHc; uniform float uGrain, uGrainPx; varying vec2 vUV;
        ${HASH}
        float inked(float n){ return min((1. - exp(-n * 1.6)) * 1.1, 1.); }
        void main(){
          vec2 h = texture2D(uHc, vUV).rg, c = texture2D(uC, vUV).rg * exp(-(h.r + h.g) * 3.);     // the inspected object clears the crowd behind it
          float tone = 0., a = 0., x;
          x = inked(c.r + c.g); tone = x * (c.r * .98 + c.g * .03) / max(c.r + c.g, .0001); a = x;   // the crowd: as white as the share of white specks counted
          x = inked(h.r); tone = tone * (1. - x) + .98 * x; a = a * (1. - x) + x;
          x = inked(h.g); tone = tone * (1. - x) + .03 * x; a = a * (1. - x) + x;
          if (a < .004) discard;
          gl_FragColor = vec4(vec3(tone / a + (hash12(floor(gl_FragCoord.xy / uGrainPx)) - .5) * uGrain * .5), a); }`,
      transparent: true, depthTest: false, depthWrite: false,
    });
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ink); sheet.frustumCulled = false; sheet.renderOrder = 4; scene.add(sheet);
    Lab.height.push(() => {
      uni.uHeroOid.value = currentTarget ? (currentTarget.norad || 1) : 0;
      cScene.rotation.copy(scene.rotation); hScene2.rotation.copy(scene.rotation);
      renderer.setRenderTarget(cRT); call(cScene, camera); renderer.setRenderTarget(hRT2); call(hScene2, camera);
      ink.uniforms.uC.value = cRT.texture; ink.uniforms.uHc.value = hRT2.texture;
    });
  };

  // ── arcs ───────────────────────────────────────────────────────────────────────────────────────────────────────────
  // From the HAL 265 study (two flares brighten as they near each other and a filament of grains bridges them, splits
  // into strands, and lets go; the bridge is made of the same grains as everything else, brightest at its ends) and
  // A Theory of General Instability (a line is very many points travelling one path, added up and compressed). Here
  // the bridges are real: when two objects of the same shell pass close, hundreds of grains run between them along an
  // S-shaped path, two strands with fainter ghosts, close together when the pass is close and parting as it opens.
  // The grains are counted in a buffer and the count is solarised as the baseline is: a white filament whose core
  // turns black where it is densest. A wide soft glow sits under each end. Strength is only ever the distance, so
  // nothing pops.
  Lab.layers.arcs = function () {
    // Only some objects take part (a fixed share of each shell, chosen by catalogue number, so it is always the same ones):
    // their neighbours among themselves are far enough apart for a bridge to be seen, and it forms and lets go as they pass.
    const D = Lab.u.dots, K = 600, MAXP = 700, TABLE = 1 << 15, REACH = [0.17, 1.0, 0.32], SHARE = [0.035, 0.5, 0.34], QUOTA = [300, 150, 250], SPLIT = [1.4, 6.0];
    const count = new Int32Array(TABLE + 1), next = new Int32Array(TABLE + 1), sorted = new Int32Array(MAX), cellOf = new Int32Array(MAX);
    const idx = [new Int32Array(MAX), new Int32Array(MAX), new Int32Array(MAX)], nIdx = [0, 0, 0];
    const CAP = 16000, ci = new Int32Array(CAP), cj = new Int32Array(CAP), cr = new Float32Array(CAP); let nc = 0;
    const A = new Float32Array(MAXP * 3), B = new Float32Array(MAXP * 3), Wt = new Float32Array(MAXP * 2);
    const ia = new THREE.InstancedBufferAttribute(A, 3), ib = new THREE.InstancedBufferAttribute(B, 3), iw = new THREE.InstancedBufferAttribute(Wt, 2);
    const mkGeo = (n) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('ia', ia); g.setAttribute('ib', ib); g.setAttribute('iw', iw); g.instanceCount = 0; return g; };
    const gHair = mkGeo(K), gEnds = mkGeo(2);
    const add = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };
    const hair = new THREE.ShaderMaterial(Object.assign({ uniforms: { uTime: D.uTime, uScale: D.uScale, uRes: D.uRes },
      vertexShader: `attribute vec3 ia, ib; attribute vec2 iw; uniform float uTime, uScale; uniform vec2 uRes; varying float vA;
        float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
        void main(){
          float id = float(gl_VertexID), q4 = mod(id, 4.), strand = mod(q4, 2.) * 2. - 1., ghost = step(1.5, q4);
          float t = fract((floor(id / 4.) + h1(id)) / 150. + iw.y + uTime * .02 * (.5 + iw.y));          // the grains travel along the bridge
          vec4 a = modelViewMatrix * vec4(ia, 1.), b = modelViewMatrix * vec4(ib, 1.), p = mix(a, b, t);
          vec2 nrm = normalize((b.xy - a.xy) + .000001); nrm = vec2(-nrm.y, nrm.x);
          float len = length(b.xyz - a.xyz), bow = sin(3.14159 * t);
          float off = strand * bow * (.012 + .06 * (1. - iw.x)) * (1. + ghost)                             // two strands, close when the pass is close; ghosts at twice the gap
            + sin(6.28319 * t) * .08                                                                       // a shared S
            + sign(h1(id * 3.1) - .5) * pow(h1(id + iw.y * 91.), 4.) * .05;                                // a few stray
          p.xy += nrm * len * off;
          gl_Position = projectionMatrix * p; gl_PointSize = max(1., (1.1 + .6 * h1(id * 1.7)) * uScale);
          vec4 ca = projectionMatrix * a, cb = projectionMatrix * b;
          float lenPx = length((cb.xy / cb.w - ca.xy / ca.w) * .5 * uRes) / uScale;                        // a longer bridge spreads the same grains thinner, so each counts for more
          vA = .45 * (.25 + .75 * iw.x) * (1. - .6 * bow) * mix(1., .3, ghost) * clamp(lenPx / 50., .4, 6.);             // brightest at its ends
        }`,
      fragmentShader: 'varying float vA; void main(){ if (length(gl_PointCoord - .5) > .5) discard; gl_FragColor = vec4(vA, 0., 0., 1.); }' }, add));
    const ends = new THREE.ShaderMaterial(Object.assign({ uniforms: { uScale: D.uScale },
      vertexShader: `attribute vec3 ia, ib; attribute vec2 iw; uniform float uScale; varying float vA;
        void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(gl_VertexID == 0 ? ia : ib, 1.); gl_PointSize = (90. + 90. * iw.x) * uScale; vA = .03 * iw.x * iw.x; }`,
      fragmentShader: 'varying float vA; void main(){ vec2 q = (gl_PointCoord - .5) * 2.; gl_FragColor = vec4(0., vA * exp(-dot(q, q) * 4.5), 0., 1.); }' }, add));
    const aScene = new THREE.Scene(), pH = new THREE.Points(gHair, hair), pE = new THREE.Points(gEnds, ends); pH.frustumCulled = pE.frustumCulled = false; aScene.add(pE, pH);
    let aRT = Lab.target(size.x, size.y); Lab.resize.push((s) => { aRT.dispose(); aRT = Lab.target(s.x, s.y); });
    const dev = new THREE.ShaderMaterial({
      uniforms: { uA: { value: null }, uGroundTone: D.uGroundTone },
      vertexShader: 'varying vec2 vUV; void main(){ vUV = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `uniform sampler2D uA; uniform float uGroundTone; varying vec2 vUV;
        void main(){ vec2 acc = texture2D(uA, vUV).rg; float t = 1. - exp(-2.5 * acc.r), gl = (1. - exp(-1.5 * acc.g)) * .3, l = max(t, gl); if (l < .004) discard;
          float tone = clamp(1. - 1.3 * smoothstep(.8, .97, t), 0., 1.);                                    // light that turns black where the filament is densest
          gl_FragColor = vec4(vec3(tone), l); }`,                                                             // only as present as it is bright, so a faint glow hides nothing
      transparent: true, depthTest: false, depthWrite: false,
    });
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), dev); sheet.frustumCulled = false; sheet.renderOrder = 6; scene.add(sheet);   // over the crowd, so a bridge in low orbit is not buried; the glow is faint enough to sit there too
    Lab.height.push(() => { aScene.rotation.copy(scene.rotation); renderer.setRenderTarget(aRT); call(aScene, camera); dev.uniforms.uA.value = aRT.texture; });
    const bucket = (cx, cy, cz) => ((cx * 73856093) ^ (cy * 19349663) ^ (cz * 83492791)) & (TABLE - 1);
    function near(P, list, n, reach) {                                        // every pair of taking-part objects within reach of each other
      const inv = 1 / reach, r2 = reach * reach; count.fill(0);
      for (let k = 0; k < n; k++) { const i = list[k], o = i * 3; const c = bucket(Math.floor(P[o] * inv), Math.floor(P[o + 1] * inv), Math.floor(P[o + 2] * inv)); cellOf[i] = c; count[c + 1]++; }
      for (let c = 0; c < TABLE; c++) count[c + 1] += count[c];
      next.set(count);
      for (let k = 0; k < n; k++) { const i = list[k]; sorted[next[cellOf[i]]++] = i; }
      for (let k = 0; k < n && nc < CAP - 4; k++) {
        const i = list[k], o = i * 3, x = P[o], y = P[o + 1], z = P[o + 2], cx = Math.floor(x * inv), cy = Math.floor(y * inv), cz = Math.floor(z * inv);
        let got = 0;
        for (let dz = -1; dz <= 1 && got < 3; dz++) for (let dy = -1; dy <= 1 && got < 3; dy++) for (let dx = -1; dx <= 1 && got < 3; dx++) {
          const c = bucket(cx + dx, cy + dy, cz + dz);
          for (let s = count[c]; s < count[c + 1] && got < 3; s++) { const j = sorted[s]; if (j <= i) continue; const oj = j * 3, ex = P[oj] - x, ey = P[oj + 1] - y, ez = P[oj + 2] - z, d2 = ex * ex + ey * ey + ez * ez;
            if (d2 < r2) { ci[nc] = i; cj[nc] = j; cr[nc] = Math.sqrt(d2) * inv; nc++; got++; } }
        }
      }
    }
    let order = [], tick = 0;
    Lab.onPositions.push(() => {
      if (tick++ % 2) return;
      const n = Math.min(pGeo.drawRange.count, MAX), P = pPos; nIdx[0] = nIdx[1] = nIdx[2] = 0; nc = 0;
      const ID = Lab.oidAttr.array;
      for (let i = 0; i < n; i++) { if (pDebris[i] > 0.5) continue; const o = i * 3, r = Math.hypot(P[o], P[o + 1], P[o + 2]); if (!(r > 0.5)) continue; const g = r < SPLIT[0] ? 0 : r < SPLIT[1] ? 1 : 2;
        if (((ID[i] * 0.754877) % 1) < SHARE[g]) idx[g][nIdx[g]++] = i; }
      order.length = 0;                         // each shell keeps its closest passes, so the belts are not crowded out by low orbit
      for (let g = 0; g < 3; g++) { const from = nc; near(P, idx[g], nIdx[g], REACH[g]); const part = []; for (let k = from; k < nc; k++) part.push(k);
        part.sort((a, b) => cr[a] - cr[b]); for (let k = 0; k < Math.min(part.length, QUOTA[g]); k++) order.push(part[k]); }
      const m = Math.min(order.length, MAXP);
      for (let k = 0; k < m; k++) { const q = order[k], i = ci[q] * 3, j = cj[q] * 3;
        A[k * 3] = P[i]; A[k * 3 + 1] = P[i + 1]; A[k * 3 + 2] = P[i + 2]; B[k * 3] = P[j]; B[k * 3 + 1] = P[j + 1]; B[k * 3 + 2] = P[j + 2];
        Wt[k * 2] = 1 - cr[q]; Wt[k * 2 + 1] = (ci[q] * 0.61803) % 1; }
      ia.needsUpdate = ib.needsUpdate = iw.needsUpdate = true; gHair.instanceCount = gEnds.instanceCount = m;
      Lab.u.arcs = { pairs: m, candidates: nc };
    });
  };

  // ── calm ───────────────────────────────────────────────────────────────────────────────────────────────────────────
  // The time orbit as a plain smooth curve. By default it is drawn with her orbit-line material, which lets every orbit
  // drift and waver a little; some variations read better with the one line that means time held still.
  Lab.layers.calm = function () {
    const m = Lab.u.ring.mat;
    m.vertexShader = `uniform vec3 uSunDir; attribute vec3 color; varying vec3 vC;
      void main(){ vec3 wp = normalize((modelMatrix * vec4(position, 1.)).xyz); float lit = smoothstep(-.18, .18, dot(wp, uSunDir));
        vC = color * (.4 + .6 * lit); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
    m.needsUpdate = true;
  };

  // ── fritz ──────────────────────────────────────────────────────────────────────────────────────────────────────────
  // The livelier reading of sketch Direction 4: the grain moves as film does, the fold's pivot jitters from frame to
  // frame so the rims fritz, and the channels sit further apart.
  Lab.layers.fritz = function () {
    const d = Lab.u.dots, g = Lab.u.ground;
    d.uGrainRate.value = 10; g.uGrainRate.value = 10; d.uEdge.value = 5.5; d.uSpeed.value = 0.9; d.uGrain.value = 0.2;
    let n = 0;
    Lab.frame.push((dt, t) => { const k = Math.floor(t * 12); if (k !== n) { n = k; d.uJitter.value = (Math.random() - 0.5) * 0.09; } });
  };

  // ── woven ──────────────────────────────────────────────────────────────────────────────────────────────────────────
  // From sketch Direction 4, version A: the hatch behind the dots. Principle: a plane behind the scene carrying two crossing
  // families of warped contour lines; it turns with the sky at a fraction of the dots' speed, pans as the view swings
  // round, and enlarges about the screen centre as the view moves in. Here the weave is pressed into the ground and lit.
  Lab.layers.woven = function () {
    const u = ground.uniforms, eul = new THREE.Euler();
    ground.defines.WOVEN = 1;
    Object.assign(u, { uPan: { value: new THREE.Vector2() }, uZoom: { value: 1 }, uAspect: { value: 1 }, uWovenDepth: { value: 0.055 },
      uWovenTone: { value: 0.012 }, uDeep: { value: 1.5 }, uWT: { value: 0 }, uFreq: { value: 420 } });
    ground.needsUpdate = true;
    Lab.frame.push((dt, t) => {
      u.uAspect.value = size.x / Math.max(1, size.y);
      eul.setFromQuaternion(camera.quaternion, 'YXZ');
      // the sky's own turn moves the weave at about half the screen speed of the low-orbit dots; a swing of the view pans it fully.
      // The turn is wrapped so the coordinate stays small enough for the fine lines however long the piece runs.
      const turn = (scene.rotation.y * 0.03 + t * 0.0005) % 1024;
      u.uPan.value.set(turn - eul.y, eul.x);
      u.uZoom.value = (camera.position.length() + 6) / 24;               // the plane stands 6 behind the centre: nearer view, larger weave
      u.uDeep.value = 1.5 + 1.5 * (1 - Math.exp(-t / 800));              // the warp deepens over the first twenty minutes, then holds
      u.uWT.value = t * 0.001;
    });
  };

  // ── threads ────────────────────────────────────────────────────────────────────────────────────────────────────────
  // From sketch Direction 4, version C. Studied: the constellation convention of joining nearby points. Principle: every
  // object reaches for its few nearest neighbours within its own orbital shell (low orbit, the middle orbits, the
  // geostationary belt), never across shells, and a thread fades in as two objects approach and out as they part.
  // Here threads are thin ridges pressed into the ground, with a trace of light along them.
  Lab.layers.threads = function () {
    const K = 3, TABLE = 1 << 15;
    const REACH = [0.05, 1.1, 0.42];                                       // Earth radii: low orbit, middle orbits, geostationary and beyond
    const SPLIT = [1.4, 6.0];                                              // shell boundaries by distance from Earth's centre
    const count = new Int32Array(TABLE + 1), next = new Int32Array(TABLE + 1), sorted = new Int32Array(MAX), cellOf = new Int32Array(MAX);
    const idx = [new Int32Array(MAX), new Int32Array(MAX), new Int32Array(MAX)], nIdx = [0, 0, 0];
    const pos = new Float32Array(MAX * K * 2 * 3), aux = new Float32Array(MAX * K * 2 * 2);
    const geom = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), auxAttr = new THREE.BufferAttribute(aux, 2).setUsage(THREE.DynamicDrawUsage);
    geom.setAttribute('position', posAttr); geom.setAttribute('aux', auxAttr); geom.setDrawRange(0, 0);
    const VS = 'attribute vec2 aux; uniform vec3 uShell; varying float vA; void main(){ float g = aux.y < .5 ? uShell.x : aux.y < 1.5 ? uShell.y : uShell.z; vA = aux.x * aux.x * g; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
    const shell = { value: new THREE.Vector3(1, 1, 1) };
    const ridge = new THREE.ShaderMaterial({ uniforms: { uShell: shell, uGain: { value: 0.3 } }, vertexShader: VS,
      fragmentShader: 'uniform float uGain; varying float vA; void main(){ gl_FragColor = vec4(vA * uGain, 0., 0., 1.); }',
      transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    const light = new THREE.ShaderMaterial({ uniforms: { uShell: shell, uGain: { value: 0.12 } }, vertexShader: VS,
      fragmentShader: 'uniform float uGain; varying float vA; void main(){ gl_FragColor = vec4(vec3(vA * uGain), 1.); }',
      transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending });
    const hLines = new THREE.LineSegments(geom, ridge), cLines = new THREE.LineSegments(geom, light);
    hLines.frustumCulled = cLines.frustumCulled = false; cLines.renderOrder = 3;
    Lab.hScene.add(hLines); scene.add(cLines);
    Lab.u.threads = { ridge: ridge.uniforms, light: light.uniforms, REACH };
    const bucket = (cx, cy, cz) => ((cx * 73856093) ^ (cy * 19349663) ^ (cz * 83492791)) & (TABLE - 1);
    const bestD = new Float64Array(K), bestJ = new Int32Array(K);
    // One shell: a counting sort of its objects into hash buckets of reach-sized cells, then for each object the K nearest
    // within reach from the 27 cells around it.
    function thread(P, list, n, reach, tag, v) {
      const inv = 1 / reach, r2 = reach * reach;
      count.fill(0);
      for (let k = 0; k < n; k++) { const i = list[k], o = i * 3; const c = bucket(Math.floor(P[o] * inv), Math.floor(P[o + 1] * inv), Math.floor(P[o + 2] * inv)); cellOf[i] = c; count[c + 1]++; }
      for (let c = 0; c < TABLE; c++) count[c + 1] += count[c];
      next.set(count);
      for (let k = 0; k < n; k++) { const i = list[k]; sorted[next[cellOf[i]]++] = i; }
      for (let k = 0; k < n; k++) {
        const i = list[k], o = i * 3, x = P[o], y = P[o + 1], z = P[o + 2];
        const cx = Math.floor(x * inv), cy = Math.floor(y * inv), cz = Math.floor(z * inv);
        let m = 0;
        for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const c = bucket(cx + dx, cy + dy, cz + dz);
          for (let s = count[c]; s < count[c + 1]; s++) {
            const j = sorted[s]; if (j === i) continue;
            const oj = j * 3, ex = P[oj] - x, ey = P[oj + 1] - y, ez = P[oj + 2] - z, d2 = ex * ex + ey * ey + ez * ez;
            if (d2 >= r2 || (m === K && d2 >= bestD[K - 1])) continue;
            let p = m < K ? m++ : K - 1;
            while (p > 0 && bestD[p - 1] > d2) { bestD[p] = bestD[p - 1]; bestJ[p] = bestJ[p - 1]; p--; }
            bestD[p] = d2; bestJ[p] = j;
          }
        }
        for (let q = 0; q < m; q++) {
          const oj = bestJ[q] * 3, fade = 1 - Math.sqrt(bestD[q]) * inv;
          pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; aux[v * 2] = fade; aux[v * 2 + 1] = tag; v++;
          pos[v * 3] = P[oj]; pos[v * 3 + 1] = P[oj + 1]; pos[v * 3 + 2] = P[oj + 2]; aux[v * 2] = fade; aux[v * 2 + 1] = tag; v++;
        }
      }
      return v;
    }
    let tick = 0;
    Lab.frame.push(() => {
      const dist = camera.position.length();
      shell.value.set(1 - 0.92 * sstep(5, 13, dist), 1, 1);               // low-orbit threads thin out in the overview, as the dots do
      if (tick++ % 2) return;                                             // her positions move every second frame
      const n = Math.min(pGeo.drawRange.count, MAX), P = pPos;
      nIdx[0] = nIdx[1] = nIdx[2] = 0;
      for (let i = 0; i < n; i++) {
        const o = i * 3, r = Math.hypot(P[o], P[o + 1], P[o + 2]);
        if (!(r > 0.5)) continue;
        const g = r < SPLIT[0] ? 0 : r < SPLIT[1] ? 1 : 2; idx[g][nIdx[g]++] = i;
      }
      let v = 0;
      for (let g = 0; g < 3; g++) v = thread(P, idx[g], nIdx[g], REACH[g], g, v);
      posAttr.needsUpdate = true; auxAttr.needsUpdate = true; geom.setDrawRange(0, v);
    });
  };

  // ── lens ───────────────────────────────────────────────────────────────────────────────────────────────────────────
  // From the sketches' traced versions (d onward). Studied: Mandaloids, for the thin lens. Principle: one plane of the
  // scene is in focus and everything nearer or farther spreads into a disc whose size grows with its distance from that
  // plane. Here there is no tracer; each dot carries its own disc, and a crowd out of focus becomes a haze you can see
  // through. The focus follows the show: the whole sky in the overview with the lens nearly closed, then the chosen
  // object as the view moves in and the lens opens.
  Lab.layers.lens = function () {
    const d = Lab.u.dots, U = Lab.u.lens = { open: 34, closed: 4, pull: 2.5 };
    let focus = 18;
    Lab.frame.push((dt) => {
      const dist = camera.position.length();
      let want = dist;
      if (currentTarget && state !== S.ORBIT && state !== S.DATE_SLIDE) want = camera.position.distanceTo(objectWorldPos(currentTarget));
      focus += (want - focus) * Math.min(1, dt * U.pull);
      d.uFocus.value = focus;
      const k = d.uScale.value || 1;
      d.uAperture.value = (U.closed + (U.open - U.closed) * (1 - sstep(7, 16.5, dist))) * k;   // the lens opens as the view moves in
      d.uMaxCoc.value = 90 * k;
    });
  };

  // ── wakes ──────────────────────────────────────────────────────────────────────────────────────────────────────────
  // From sketches f and i, "ink wakes". Studied: A Theory of General Instability (the fluid step: a field carried along
  // and damped a little every frame) and the print work's lingering smoke. Principle: the picture keeps a short memory
  // that a slow flow carries off, so a moving thing leaves a wake behind it. Here the memory is a height map of her soft
  // mounds, so every object drags a low ridge through the ground that drifts and sinks back.
  Lab.layers.wakes = function () {
    const R = window.__relief, U = Lab.u.wakes = { tau: 1.5, flow: 9, gain: 0.5, calm: 2.0 };
    const mA = new THREE.Points(pGeo, R.hMat), mB = new THREE.Points(projGeo, R.hMat); mA.frustumCulled = mB.frustumCulled = false; Lab.hScene.add(mA, mB);
    ground.uniforms.uRelief.value = 0.3;                                  // the mounds themselves only a soft pillow under each dot
    let a = Lab.target(size.x, size.y), b = Lab.target(size.x, size.y); const was = camera.position.clone();
    Lab.resize.push((s) => { a.dispose(); b.dispose(); a = Lab.target(s.x, s.y); b = Lab.target(s.x, s.y); });
    const acc = new THREE.ShaderMaterial({
      uniforms: { uCur: { value: null }, uPrev: { value: null }, uRes: { value: new THREE.Vector2() }, uDecay: { value: 0.98 }, uFlow: { value: 0 }, uTime: { value: 0 } },
      vertexShader: QUAD_VS, depthTest: false, depthWrite: false,
      fragmentShader: `
        uniform sampler2D uCur, uPrev; uniform vec2 uRes; uniform float uDecay, uFlow, uTime; varying vec2 vUV;
        float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
          return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
        float pot(vec2 p){ return n2(p) + .5 * n2(p * 2.1 + 7.); }
        void main(){
          // a slow divergence-free flow: the rotated gradient of a drifting potential
          vec2 p = vUV * vec2(uRes.x / uRes.y, 1.) * 3.5 + uTime * .03; float e = .02;
          vec2 v = vec2(pot(p + vec2(0., e)) - pot(p - vec2(0., e)), pot(p - vec2(e, 0.)) - pot(p + vec2(e, 0.))) / (2. * e);
          float prev = texture2D(uPrev, vUV - v * uFlow / uRes).r * uDecay;
          gl_FragColor = vec4(max(texture2D(uCur, vUV).r, prev), 0., 0., 1.);
        }`,
    });
    ground.defines.WAKE = 1; ground.uniforms.uWake = { value: null }; ground.uniforms.uWakeGain = { value: U.gain }; ground.needsUpdate = true;
    Lab.height.push((h, dt, t) => {
      const speed = camera.position.distanceTo(was) / Math.max(dt, 1e-3); was.copy(camera.position);
      acc.uniforms.uCur.value = h.texture; acc.uniforms.uPrev.value = a.texture; acc.uniforms.uRes.value.copy(size);
      acc.uniforms.uDecay.value = Math.exp(-dt * (1 + U.calm * speed) / U.tau);   // the memory shortens while the view is travelling, so an approach does not smear the whole sky
      acc.uniforms.uFlow.value = U.flow * dt * (size.y / 1422); acc.uniforms.uTime.value = t;
      Lab.pass(acc, b); const s = a; a = b; b = s;
      ground.uniforms.uWake.value = a.texture; ground.uniforms.uWakeGain.value = U.gain;
    });
  };

  // ── flares ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  // From sketches b and c. Studied: Etude sans titre / HAL 265 (from video). Principle: density becomes brightness and
  // brightness becomes bloom, so where many small lights overlap the light spills, and the spill separates slightly into
  // colour toward the edges of the frame. Here the lights are the white dots only, so the early years stay dark and the
  // glow arrives with the constellations; it lies over the grey ground like light on paper, with a low horizontal streak.
  Lab.layers.flares = function () {
    const U = Lab.u.flares = { uGain: { value: 0.7 }, uSpread: { value: 0.09 }, px: 3.0, each: 1.2 };
    const fScene = new THREE.Scene();
    const lights = new THREE.ShaderMaterial({
      uniforms: { uPx: { value: 3 }, uEach: { value: U.each } },
      vertexShader: 'attribute vec3 color; attribute float isDebris; uniform float uPx; varying float vOn; void main(){ vOn = (isDebris > .5 || color.b - color.r > .15) ? 0. : 1.; gl_PointSize = uPx; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform float uEach; varying float vOn; void main(){ float a = 1. - smoothstep(0., .5, length(gl_PointCoord - .5)); gl_FragColor = vec4(vec3(vOn * a * uEach), 1.); }',
      transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const pa = new THREE.Points(pGeo, lights), pb = new THREE.Points(projGeo, lights); pa.frustumCulled = pb.frustumCulled = false; fScene.add(pa, pb);
    const blur = new THREE.ShaderMaterial({
      uniforms: { src: { value: null }, dir: { value: new THREE.Vector2() } }, vertexShader: QUAD_VS, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D src; uniform vec2 dir; varying vec2 vUV;
        void main(){ vec4 c = texture2D(src, vUV) * .227;
          c += (texture2D(src, vUV + dir) + texture2D(src, vUV - dir)) * .195; c += (texture2D(src, vUV + dir * 2.) + texture2D(src, vUV - dir * 2.)) * .122;
          c += (texture2D(src, vUV + dir * 3.) + texture2D(src, vUV - dir * 3.)) * .054; c += (texture2D(src, vUV + dir * 4.) + texture2D(src, vUV - dir * 4.)) * .016;
          gl_FragColor = c; }`,
    });
    // many lights saturate instead of clipping: the sum is compressed before it is spread, so a crowd glows no harder than
    // a full white and its halo stays a halo
    const press = new THREE.ShaderMaterial({ uniforms: { src: { value: null } }, vertexShader: QUAD_VS, depthTest: false, depthWrite: false,
      fragmentShader: 'uniform sampler2D src; varying vec2 vUV; void main(){ gl_FragColor = vec4(1. - exp(-texture2D(src, vUV).rgb), 1.); }' });
    const blend = new THREE.ShaderMaterial({
      uniforms: { src: { value: null }, uTight: { value: null }, uWide: { value: null }, uStreak: { value: null }, uGain: U.uGain, uSpread: U.uSpread },
      vertexShader: QUAD_VS, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D src, uTight, uWide, uStreak; uniform float uGain, uSpread; varying vec2 vUV;
        void main(){ vec3 c = texture2D(src, vUV).rgb;
          vec2 d = vUV - .5; d *= (.3 + dot(d, d)) * uSpread;
          vec3 b = vec3(texture2D(uWide, vUV + d).r, texture2D(uWide, vUV).g, texture2D(uWide, vUV - d).b) * .9
                 + texture2D(uTight, vUV).rgb * .2 + texture2D(uStreak, vUV).rgb * .3;
          vec3 light = clamp(b * uGain, 0., 1.);
          gl_FragColor = vec4(1. - (1. - c) * (1. - light), 1.); }`,
    });
    let t0, t1, w0, w1, s0, s1;
    const make = (s) => {
      [t0, t1, w0, w1, s0, s1].forEach((t) => t?.dispose());
      const hw = Math.ceil(s.x / 2), hh = Math.ceil(s.y / 2), qw = Math.ceil(s.x / 4), qh = Math.ceil(s.y / 4);
      t0 = Lab.target(hw, hh); t1 = Lab.target(hw, hh); w0 = Lab.target(qw, qh); w1 = Lab.target(qw, qh); s0 = Lab.target(qw, qh); s1 = Lab.target(qw, qh);
    };
    make(size); Lab.resize.push(make);
    const run = (from, to, dx, dy) => { blur.uniforms.src.value = from.texture; blur.uniforms.dir.value.set(dx / to.width, dy / to.height); Lab.pass(blur, to); };
    Lab.post.push((frame) => {
      const k = size.y / 1422;
      lights.uniforms.uPx.value = Math.max(1.5, U.px * k); lights.uniforms.uEach.value = U.each;
      fScene.rotation.copy(scene.rotation);
      renderer.setRenderTarget(t0); call(fScene, camera);                // the lights alone, at half size
      press.uniforms.src.value = t0.texture; Lab.pass(press, t1);
      run(t1, t0, 1, 0); run(t0, t1, 0, 1); run(t1, t0, 1, 0); run(t0, t1, 0, 1); { const s = t0; t0 = t1; t1 = s; }   // a tight glow
      run(t0, w1, 1.5, 0); run(w1, w0, 0, 1.5); run(w0, w1, 3, 0); run(w1, w0, 0, 3);   // a wide one, at quarter size
      run(t0, s1, 4, 0); run(s1, s0, 9, 0); run(s0, s1, 20, 0); run(s1, s0, 0, 1);      // a low horizontal streak
      blend.uniforms.src.value = frame; blend.uniforms.uTight.value = t0.texture; blend.uniforms.uWide.value = w0.texture; blend.uniforms.uStreak.value = s0.texture;
      Lab.pass(blend, null);
    });
  };
})();
