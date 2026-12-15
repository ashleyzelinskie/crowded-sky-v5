(function story(){
  if (typeof chooseNextDate !== 'function' || typeof selectTarget !== 'function') return setTimeout(story, 200);
  const D = s => Date.parse(s + 'T00:00:00Z');
  const EVENTS = [
    { id: '1999-025', re: /^FENGYUN 1C DEB/, at: D('2007-01-11'), parent: /^FENGYUN 1C$/ },
    { id: '1993-036', re: /^COSMOS 2251 DEB/, at: D('2009-02-10'), parent: /^COSMOS 2251$/ },
    { id: '1997-051', re: /^IRIDIUM 33 DEB/, at: D('2009-02-10'), parent: /^IRIDIUM 33$/ },
    { id: '1995-015', re: /^DMSP 5D-2 F13 DEB/, at: D('2015-02-03'), parent: /^DMSP 5D-2 F13/ },
    { id: '2000-055', re: /^NOAA 16 DEB/, at: D('2015-11-25'), parent: /^NOAA 16$/ },
    { id: '1982-092', re: /^COSMOS 1408 DEB/, at: D('2021-11-15'), parent: /^COSMOS 1408/ },
    { id: '2024-140', re: /^CZ-6A DEB/, at: D('2024-08-06'), parent: /^CZ-6A R\/B/ },
  ];
  const byEv = i => o => o.evt === EVENTS[i];
  const byName = re => o => re.test(o.name);
  const BEATS = [
    { at: D('1958-03-17'), pick: byName(/^VANGUARD 1$/) },
    { at: D('1962-07-10'), pick: byName(/^TELSTAR 1$/) },
    { at: D('1990-04-25'), pick: byName(/^HST$/) },
    { at: D('1998-11-20'), pick: byName(/^ISS \(ZARYA\)$/) },
    { at: D('2007-01-11'), pick: byEv(0), ev: [0] },
    { at: D('2009-02-10'), pick: o => o.evt === EVENTS[1] || o.evt === EVENTS[2], ev: [1, 2] },
    { at: D('2015-11-25'), pick: byEv(4), ev: [4] },
    { at: D('2019-05-24'), pick: byName(/^STARLINK/) },
    { at: D('2021-11-15'), pick: byEv(5), ev: [5] },
    { at: D('2024-08-06'), pick: byEv(6), ev: [6] },
  ];
  const MIN = 60e3, GAP_LO = 20 * MIN, GAP_HI = 40 * MIN;
  let nextBeatAt = performance.now() + GAP_LO + Math.random() * (GAP_HI - GAP_LO), bag = [];
  const draw = () => { if (!bag.length) bag = BEATS.slice().sort(() => Math.random() - .5); return bag.pop(); };
  window.__beatNow = () => { nextBeatAt = 0; return 'next date will be a beat'; };
  window.__beatIn = () => Math.max(0, Math.round((nextBeatAt - performance.now()) / 60e3)) + ' min';
  const g0 = gpToObject; gpToObject = function (gp, now) { const o = g0(gp, now); if (o) o.intl = gp.OBJECT_ID || ''; return o; };
  function retime(){ let n = 0;
    for (const o of objects) { if (!o.intl) continue;
      for (const e of EVENTS) { if (o.intl.startsWith(e.id) && e.re.test(o.name)) { o.launchMs = e.at; o.evt = e; n++; } if (o.intl.startsWith(e.id) && e.parent.test(o.name)) e.parentObj = o; } }
    window.__storyRetimed = n; }
  const i0 = initObjects; initObjects = function (objs) { i0(objs); retime(); };
  const BLOOM = 3200, seen = new Map(), bloomNext = new Set();
  const u0 = updatePositions;
  updatePositions = function () { u0();
    const now = performance.now(); let dirty = false;
    for (const e of EVENTS) {
      if (simTime < e.at) { seen.delete(e); continue; }
      if (!seen.has(e)) seen.set(e, bloomNext.has(e) ? now : -1e9);
      const f = Math.min(1, (now - seen.get(e)) / BLOOM); if (f >= 1) continue;
      const p = e.parentObj && e.parentObj.pos; if (!p) continue;
      const k = 1 - Math.pow(1 - f, 3), grow = 1 + 3 * (1 - f);
      for (const o of objects) if (o.evt === e && o.renderIdx >= 0) { const i = o.renderIdx * 3;
        pPos[i] = p[0] + (pPos[i] - p[0]) * k; pPos[i+1] = p[1] + (pPos[i+1] - p[1]) * k; pPos[i+2] = p[2] + (pPos[i+2] - p[2]) * k;
        pSz[o.renderIdx] *= grow; dirty = true; }
    }
    if (dirty) { pGeo.attributes.position.needsUpdate = true; pGeo.attributes.size.needsUpdate = true; }
  };
  let beat = null, landedAt = 0;
  const c0 = chooseNextDate;
  chooseNextDate = function () {
    beat = null; landedAt = 0; bloomNext.clear();
    if (performance.now() >= nextBeatAt) {
      beat = draw(); nextBeatAt = performance.now() + GAP_LO + Math.random() * (GAP_HI - GAP_LO);
      (beat.ev || []).forEach(i => { bloomNext.add(EVENTS[i]); seen.delete(EVENTS[i]); });
      return beat.at + 432e5;
    }
    return c0();
  };
  window.__storyBeat = () => beat && new Date(beat.at).toISOString().slice(0, 10);
  const gl0 = goLock;
  goLock = function () {
    if (beat && state === S.DATE_SLIDE) {
      if (!landedAt) landedAt = performance.now();
      if (beat.ev && performance.now() - landedAt < 2600) return;
    }
    gl0();
  };
  const st0 = selectTarget;
  selectTarget = function (retry) {
    if (beat) { const cand = objects.filter(o => o.pos && o.renderIdx >= 0 && beat.pick(o)); if (cand.length) return cand[(Math.random() * cand.length) | 0]; }
    return st0(retry);
  };
})();
(function lm(){ const el = document.getElementById('loading-msg'); if (!el) return setTimeout(lm, 100);
  const draw = () => { if (!window.__pixSvg) return setTimeout(draw, 100); const t = (el.textContent || '').replace(/\s+/g, ' ').trim(); if (!t) return;
    el.style.letterSpacing = '0'; el.style.lineHeight = '0'; el.innerHTML = window.__pixSvg([t], 2); };
  new MutationObserver(() => setTimeout(draw, 0)).observe(el, { childList: true, characterData: true, subtree: true }); draw(); })();

// nothing in space is still: while the piece holds on a target it keeps drifting.
// LOCK: the sky keeps turning, very slowly. ZOOM IN / INSPECT: the camera circles the target and edges closer.
(function drift(){
  if (typeof S === 'undefined' || typeof camPos === 'undefined' || typeof camLook === 'undefined') return setTimeout(drift, 200);
  if (window.__driftOn) return; window.__driftOn = true;
  const LOCK_TURN = 0.014, ORBIT = 0.034, PUSH = 0.006;   // rad/s, rad/s, fraction closer per second
  let last = performance.now();
  (function tick(){ requestAnimationFrame(tick);
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (state === S.LOCK) frozenRotY += LOCK_TURN * dt;
    else if ((state === S.ZOOM_IN || state === S.INSPECT) && currentTarget) {
      const vx = camPos.x - camLook.x, vz = camPos.z - camLook.z, a = ORBIT * dt, c = Math.cos(a), s = Math.sin(a), k = 1 - PUSH * dt;
      camPos.x = camLook.x + (vx * c - vz * s) * k; camPos.z = camLook.z + (vx * s + vz * c) * k; camPos.y = camLook.y + (camPos.y - camLook.y) * k;
    }
  })();
})();
(function tear(){
  if (typeof S === 'undefined' || typeof getScreenPos !== 'function' || typeof scene === 'undefined' || !document.body) return setTimeout(tear, 200);
  if (window.__tearOn) return; window.__tearOn = true;
  const G = {'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001001001001',
    '8':'111101111101111','9':'111101111001111','A':'111101111101101','B':'110101110101110','C':'111100100100111','D':'110101101101110','E':'111100111100111','F':'111100111100100'};
  const KEEP = true;   // 7.4: the plate keeps its full size while it rides the orbit
  const IN0 = 500, ZIN0 = 1600, SHRINK = 900, FADE = 450, SPILL = 1900, BACK = 1300, N = 400, SAMPLES = 256;
  const cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:6'; document.body.appendChild(cv);
  const g = cv.getContext('2d'); let D = 1;
  function resize(){ D = devicePixelRatio || 1; cv.width = innerWidth * D; cv.height = innerHeight * D; } addEventListener('resize', resize); resize();
  // 7.4: private is public inverted (no rims); debris is two greys: a mid-grey plate, near-black type
  const PAL = { pub: { plate: 'rgb(238,238,238)', ink: '#000' }, priv: { plate: '#000', ink: 'rgb(238,238,238)' },
                deb: { plate: 'rgb(150,150,150)', ink: 'rgb(28,28,28)' } };
  const tag = () => document.querySelector('body > div.tag');
  let trX = 0, trY = 0;
  function tagHide(h){ const t = tag(); trX = trY = 0; if (t) { t.style.visibility = h ? 'hidden' : ''; t.style.clipPath = ''; t.style.marginLeft = ''; t.style.opacity = ''; t.style.scale = ''; t.style.translate = ''; t.style.filter = ''; } }
  // the plate itself shrinks (k 0→1) onto the target's place on its orbit, down to the size of the small plate that rides it
  function tagFit(k, u, op){ const t = tag(); if (!t || !pts) return; const b = t.getBoundingClientRect(), ox = b.left + b.width / 2 - trX, oy = b.top + b.height / 2 - trY, h = scr(pts, flow);
    const W0 = (String(label).replace(/[^0-9A-F]/gi, '') || '0').length * (3 * u + 2) + 2, s1 = KEEP ? 1 : Math.min(1, W0 / (t.offsetWidth || 1));
    trX = (h.x - ox) * k; trY = (h.y - oy) * k; t.style.visibility = ''; t.style.translate = trX.toFixed(1) + 'px ' + trY.toFixed(1) + 'px'; t.style.scale = (1 + (s1 - 1) * k).toFixed(4); t.style.filter = op == null || op >= 1 ? '' : 'opacity(' + op.toFixed(3) + ')'; }   // (mix.js sets .opacity every frame, so fade with a filter)
  // 7.4b: while the plate rides its orbit it is a copy placed only here, on whole pixels (two loops moving one element made it shake)
  let rider = null, rw = 0, rh = 0, rc = null;
  function riderOn(){ const t = tag(); if (rider || !t) return; const b = t.getBoundingClientRect(); rc = { x: b.left + b.width / 2, y: b.top + b.height / 2 };
    rider = t.cloneNode(true); rider.removeAttribute('id'); const st = rider.style; st.position = 'fixed'; st.transform = 'none'; st.translate = ''; st.scale = ''; st.filter = ''; st.margin = '0'; st.opacity = '1'; st.visibility = ''; st.pointerEvents = 'none';
    document.body.appendChild(rider); rw = rider.offsetWidth; rh = rider.offsetHeight; t.style.visibility = 'hidden'; }
  function riderAt(x, y, op){ if (!rider) return; rider.style.left = Math.round(x - rw / 2) + 'px'; rider.style.top = Math.round(y - rh / 2) + 'px'; if (op != null) rider.style.opacity = Math.max(0, Math.min(1, op)).toFixed(3);
    window.__tearHead = { x, y }; window.__tearHeadT = performance.now(); window.__tearHeadGX = Math.ceil(rw / 2) + 3; window.__tearHeadGY = Math.ceil(rh / 2) + 3; }
  function riderOff(){ if (rider) { rider.remove(); rider = null; } }
  function orbitOf(o){
    const pts = [];
    if (o.isProjected && typeof propagateProjected === 'function' && o.mm) {
      const c = Object.assign({}, o, { pos: [0, 0, 0] }), P = 86400000 / o.mm;
      for (let k = 0; k < SAMPLES; k++) { propagateProjected(c, simTime + P * k / SAMPLES); pts.push(c.pos.slice()); }
    } else if (o.sma && o.mm && o.epoch_ms) {
      const P = 86400000 / o.mm;
      for (let k = 0; k < SAMPLES; k++) { const p = propagate(o, simTime + P * k / SAMPLES); pts.push(p ? p.slice() : o.pos.slice()); }
    } else {
      const r = Math.hypot(...o.pos), a0 = Math.atan2(o.pos[2], o.pos[0]), tilt = .6;
      for (let k = 0; k < SAMPLES; k++) { const a = a0 + 2 * Math.PI * k / SAMPLES; pts.push([r * Math.cos(a), r * Math.sin(a - a0) * Math.sin(tilt) + o.pos[1] * Math.cos(a - a0), r * Math.sin(a)]); }
    }
    return pts;
  }
  const v = new THREE.Vector3(), cam = new THREE.Vector3();
  function at(pts, f){ f = ((f % 1) + 1) % 1; const x = f * SAMPLES, i = Math.floor(x), j = (i + 1) % SAMPLES, w = x - i, a = pts[i], b = pts[j];
    v.set(a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w); v.applyEuler(scene.rotation); return v; }
  function scr(pts, f){ const w = at(pts, f); return getScreenPos(w.x, w.y, w.z); }
  function hidden(p){
    cam.copy(camera.position); const dx = p.x - cam.x, dy = p.y - cam.y, dz = p.z - cam.z, L = Math.hypot(dx, dy, dz);
    const t = -(cam.x * dx + cam.y * dy + cam.z * dz) / (L * L); if (t <= 0 || t >= 1) return false;
    const cx = cam.x + dx * t, cy = cam.y + dy * t, cz = cam.z + dz * t; return cx * cx + cy * cy + cz * cz < 1; }
  function chip(ch, x, y, ang, p, a, u){ const b = G[ch]; if (!b) return;
    // drawn solid; a fade mixes the colours toward the background grey, so nothing behind shows through
    const bgv = (() => { const m = /(\d+)/.exec(window.__bgGrey || ''); return m ? +m[1] : 18; })();
    const mix = (c) => { let r, gg, bb, al = 1; if (c[0] === '#') { const h = c.length === 4 ? c.slice(1).split('').map(d => d + d) : [c.slice(1, 3), c.slice(3, 5), c.slice(5, 7)]; [r, gg, bb] = h.map(d => parseInt(d, 16)); }
      else { const n = c.match(/[\d.]+/g).map(Number); [r, gg, bb] = n; if (n.length > 3) al = n[3]; }
      const k = Math.max(0, Math.min(1, a)) * al; return 'rgb(' + Math.round(bgv + (r - bgv) * k) + ',' + Math.round(bgv + (gg - bgv) * k) + ',' + Math.round(bgv + (bb - bgv) * k) + ')'; };
    g.save(); g.translate(Math.round(x), Math.round(y)); g.globalAlpha = 1;
    const x0 = Math.floor(-1.5 * u - 1), y0 = Math.floor(-2.5 * u - 1); if (p.plate) { g.fillStyle = mix(p.plate); g.fillRect(x0, y0, 3 * u + 2, 5 * u + 2); }
    if (p.rim) { g.fillStyle = mix(p.rim); g.fillRect(x0, y0, 3 * u + 2, 1); g.fillRect(x0, y0 + 5 * u + 1, 3 * u + 2, 1); }
    g.fillStyle = mix(p.ink); for (let i = 0; i < 15; i++) if (b[i] === '1') g.fillRect(x0 + 1 + (i % 3) * u, y0 + 1 + ((i / 3) | 0) * u, u, u); g.restore(); }
  let ghost = null, held = false, phase = 'off', t0 = 0, pts = null, label = '0', data = '0', p = PAL.priv, flow = 0, flowRate = .012, vert = false, dir = 1, last = performance.now();
  const ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, fling = x => { x = Math.min(1, Math.max(0, x)); return 1 - Math.pow(1 - x, 4); };
  const row = (i, L, u) => [(i - (L - 1) / 2) * 4 * u, 0], stack = (i, L, u) => [0, (i - (L - 1) / 2) * 6 * u];
  (function tick(){
    requestAnimationFrame(tick);
    const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now;
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight);
    // 7.3: no return to the middle. The small plate stays where its orbit has carried it and fades there as the view pulls out;
    // the full plate stays hidden until the next target comes up.
    if (KEEP && state === S.ZOOM_OUT && pts && (phase === 'tail' || phase === 'back' || phase === 'hold' || phase === 'spill' || ghost) && stateMs < FADE) {
      ghost = true; phase = 'tail'; riderOn(); flow += dt * flowRate; const hs = scr(pts, flow); riderAt(hs.x, hs.y, 1 - ease(stateMs / FADE));
      window.__tearFollow = false; return; }
    if (ghost) { riderOff(); ghost = null; }
    if (state === S.ZOOM_OUT && pts && (phase === 'tail' || phase === 'back' || phase === 'hold' || phase === 'spill') && stateMs < FADE) {
      const su = Math.max(1, Math.round(2 * Math.min(innerWidth, innerHeight) / 1080)); flow += dt * flowRate; head(su, 1 - ease(stateMs / FADE)); return; }
    if (!((state === S.INSPECT || state === S.ZOOM_IN) && currentTarget)) {
      window.__tearFollow = false; riderOff();
      if (phase !== 'off') { const keep = state === S.ZOOM_OUT || state === S.ORBIT || state === S.DATE_SLIDE; tagHide(keep); held = keep; phase = 'off'; }
      else if (held && !(state === S.ZOOM_OUT || state === S.ORBIT || state === S.DATE_SLIDE)) { tagHide(false); held = false; }
      return; }
    if (held) { tagHide(false); held = false; }
    const left = state === S.INSPECT ? (typeof inspectDur === 'number' ? inspectDur : 16000) - stateMs : 1e9;
    const sc = Math.min(innerWidth, innerHeight) / 1080, u = Math.max(1, Math.round(2 * sc));
    if (phase === 'off' && (state === S.ZOOM_IN ? stateMs > ZIN0 : (stateMs > IN0 && left > BACK + 3000))) {
      const o = currentTarget, cls = String(o.classification || ''), tg = tag();
      pts = orbitOf(o); flow = 0; t0 = now;
      label = String((tg && (tg.dataset.src || tg.textContent)) || '').replace(/[^0-9A-F]/gi, '').toUpperCase();
      if (!label || /^0+$/.test(label)) label = String((o.isProjected && typeof currentProjectedData !== 'undefined' && currentProjectedData && currentProjectedData.norad) || o.name || o.norad || '0').replace(/[^0-9]/g, '') || '0';
      p = o.type === 2 ? PAL.deb : ((o.isProjected ? /STATE/.test(cls) : o.type === 1) ? PAL.pub : PAL.priv);
      flowRate = 1.14 * (o.mm || 15.1) / 1440; window.__flowRate = flowRate; window.__tearDigits = label;
      { const q = (o.isProjected && typeof currentProjectedData !== 'undefined' && currentProjectedData) || o, ld = o.launchMs ? new Date(o.launchMs).toISOString().slice(0, 10) : '';
        const txt = [q.name || o.name, q.norad || o.norad, o.intl, q.country || o.country, cls, ld, o.alt != null ? Math.round(o.alt) : '', o.inc != null ? (+o.inc).toFixed(2) : '', o.ecc != null ? (+o.ecc).toFixed(5) : '', o.mm ? (1440 / o.mm).toFixed(1) : ''].filter(v => v !== '' && v != null).join('|');
        let h = ''; for (const ch of unescape(encodeURIComponent(txt))) h += ch.charCodeAt(0).toString(16).padStart(2, '0');
        data = h.toUpperCase() || label; window.__tearData = txt; }   // the info card, written out in hex, fills the rest of the orbit
      const a0 = scr(pts, 0), a1 = scr(pts, .004), tx = a1.x - a0.x, ty = a1.y - a0.y;
      vert = Math.abs(ty) > Math.abs(tx); dir = vert ? (ty >= 0 ? 1 : -1) : (tx >= 0 ? 1 : -1); window.__tearAxis = vert ? 'vertical' : 'horizontal';
      phase = 'shrink';   // the plate stays whole and shrinks; the orbit text spills out from it once it's small
    }
    if ((phase === 'shrink' || phase === 'spill' || phase === 'hold') && left < BACK) { phase = 'back'; t0 = now; }
    if (phase === 'off' || phase === 'done') return;
    const s0 = scr(pts, 0), s1 = scr(pts, .004), pxF = Math.max(1, Math.hypot(s1.x - s0.x, s1.y - s0.y) / .004);
    const tg = tag(), tb = tg && tg.getBoundingClientRect(), cx = tb ? tb.left + tb.width / 2 : s0.x, cy = tb ? tb.top + tb.height / 2 : s0.y;
    const L = label.length, L2 = L / 2, PITCH = (vert ? 9 : 11) * u, S0 = Math.min(1, PITCH * N / pxF);
    const onOrbit = i => { const k = i - Math.floor(L / 2), w = at(pts, (k / N) * S0 * dir + flow), s = getScreenPos(w.x, w.y, w.z); return [s.x, s.y]; };
    const plateAt = (pos, glitch) => { for (let i = 0; i < L; i++) { const q = pos(i); chip(label[i], q[0] + (glitch ? (Math.random() - .5) * 3 : 0), q[1] + (glitch && Math.random() < .25 ? (Math.random() - .5) * 3 : 0), 0, p, 1, u); } };
    const lerp = (A, B, k) => [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k];
    let spread = 0, reveal = N;
    if (phase === 'shrink') { const x = Math.min(1, (now - t0) / SHRINK), k = ease(x), j = ease((x - .5) / .5);   // the last half crossfades into the drawn plate
      if (KEEP) { riderOn(); const h = scr(pts, flow); if (rc) riderAt(rc.x + (h.x - rc.x) * k, rc.y + (h.y - rc.y) * k); if (x >= 1) { phase = 'spill'; t0 = now; } return; }   // 7.4: the plate glides onto its orbit at full size
      tagFit(k, u, 1 - j); if (j > 0) head(u, j);
      if (x >= 1) { tagHide(true); phase = 'spill'; t0 = now; } return; }
    if (phase === 'spill') { const x = Math.min(1, (now - t0) / SPILL), e = x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; spread = S0 + (1 - S0) * e; reveal = L2 + e * N / 2; if (e >= 1) phase = 'hold'; }
    if (phase === 'hold') spread = 1;
    if (phase === 'back') { const k = Math.min(1, (now - t0) / BACK), e = 1 - ease(k); spread = S0 + (1 - S0) * e; reveal = L2 + e * N / 2; if (k >= 1) phase = 'tail'; }   // the text draws back into the small plate, which keeps riding its orbit
    if (phase === 'tail') { spread = S0; reveal = L2; }
    flow += dt * flowRate * (phase === 'back' || phase === 'tail' ? 1 : spread);
    const T = now / 1000, ph = (t0 % 997) / 97;
    const hw0 = at(pts, flow), hs0 = getScreenPos(hw0.x, hw0.y, hw0.z), hx0 = hs0.x, hy0 = hs0.y, hOn = hs0.z <= 1;   // where the target is now
    for (let i = 0; i < N; i++) {
      const home = i / N, signed = home <= .5 ? home : home - 1; if (Math.abs(signed * N) > reveal) continue;
      const f = signed * spread * dir + flow;
      const w = at(pts, f), s = getScreenPos(w.x, w.y, w.z); if (s.z > 1) continue;
      if (s.x < -20 || s.y < -20 || s.x > innerWidth + 20 || s.y > innerHeight + 20) continue;
      const d = camera.position.distanceTo(w), a0 = 1 * Math.max(.25, Math.min(1, 6 / d)) * (phase === 'back' ? .4 + .6 * spread : 1);
      const fr = f * 2 * Math.PI, n = .5 + .5 * Math.sin(fr * 3 + T * .07 + ph) * Math.sin(fr * 7 - T * .045 + ph * 1.7);
      const patch = Math.min(1, Math.max(0, (n - .22) / .4)), sg = Math.abs(signed), end = 1 - Math.min(1, Math.max(0, (sg - .28) / .22));
      
      const grown = Math.min(1, (reveal - L2) / (N / 2)), af = a0 * (1 - grown + grown * (.5 + .5 * patch)) * (.3 + .7 * end); if (af < .04) continue;
      const sx0 = s.x, sy0 = s.y, w2 = at(pts, f + spread * dir / N), s2 = getScreenPos(w2.x, w2.y, w2.z);   // size each character to the gap to its neighbour
      const ddx = s2.x - sx0, ddy = s2.y - sy0, dd = Math.hypot(ddx, ddy) || 1, cx = Math.abs(ddx) / dd, cy = Math.abs(ddy) / dd;
      const fit = (D) => Math.floor((D - 1 - 2 * (cx + cy)) / (3 * cx + 5 * cy));
      if (hOn && Math.abs(sx0 - hx0) < (window.__tearHeadGX || 11) + 4 && Math.abs(sy0 - hy0) < (window.__tearHeadGY || 11) + 4) continue;   // the stream parts round the target's number
      let uu = Math.min(u + 1, fit(dd)); if (uu < 1) { if (i % 2) continue; uu = Math.max(1, Math.min(u, fit(2 * dd))); }
      const idx = Math.floor(L / 2) + Math.round(signed * N);
      chip(idx >= 0 && idx < L ? label[idx] : data[((((idx < 0 ? idx : idx - L)) % data.length) + data.length) % data.length], sx0, sy0, 0, p, af, uu);
    }
    if (KEEP) { riderOn(); const h = scr(pts, flow); window.__tearHeadW = at(pts, flow).clone(); if (h.z <= 1) riderAt(h.x, h.y); } else
    head(u, 1);
  })();
  // the target itself, riding its orbit at the head of its own number: the plate the crosshairs follow
  function head(u, ra){ { const hw = at(pts, flow), hs = getScreenPos(hw.x, hw.y, hw.z);
      if (hs.z <= 1) {
        window.__tearHead = { x: hs.x, y: hs.y }; window.__tearHeadW = { x: hw.x, y: hw.y, z: hw.z }; window.__tearHeadT = performance.now();
        if (KEEP) { const t = tag(); window.__tearFollow = true; window.__tearHeadGX = Math.ceil((t ? t.offsetWidth : 20) / 2) + 3; window.__tearHeadGY = Math.ceil((t ? t.offsetHeight : 12) / 2) + 3; return; }   // the full plate itself marks it
        // the target is marked by its own plate (its catalogue number, in its plate's colours), shrunk to the size of the orbiting text;
        // the characters butt together so it reads as one small plate. The crosshairs touch its edges.
        const tx = String(label).replace(/[^0-9A-F]/gi, '').toUpperCase() || '0', cw = 3 * u + 2, W0 = tx.length * cw;
        window.__tearHeadGX = Math.ceil(W0 / 2) + 3; window.__tearHeadGY = Math.ceil((5 * u + 2) / 2) + 3;
        for (let n = 0; n < tx.length; n++) chip(tx[n], hs.x - W0 / 2 + n * cw + cw / 2, hs.y, 0, p, ra, u); } } }
})();
(function bglift(){
  const Lab = window.CrowdedSkyLab; if (!(Lab && Lab.call && window.__floorDim && typeof pGeo !== 'undefined')) return setTimeout(bglift, 200);
  if (window.__bgOn) return; window.__bgOn = true;
  const LO0 = -.13, LO1 = .22, HI = .93; window.__bgLo = LO0;   // darker: pure black with a lone object, less white at the crowded end
  const c0 = Lab.call;
  Lab.call = function (s, c) {
    if (s && s.children) { const m = s.children[0] && s.children[0].material;
      if (m && m.fragmentShader && !m.__bg && m.fragmentShader.includes('gl_FragColor = vec4(vec3(lum), 1.);')) {
        m.__bg = true; m.uniforms.uBgLo = { value: LO0 }; m.uniforms.uBgHi = { value: HI };
        m.fragmentShader = 'uniform float uBgLo; uniform float uBgHi;\n' + m.fragmentShader.replace('gl_FragColor = vec4(vec3(lum), 1.);', 'float Lg = .115, Bg = clamp(uBgLo + Lg * (uBgHi - uBgLo), 0., .96), v; if (lum < Lg) v = mix(0., Bg, smoothstep(.01, .07, lum)); else { float q = (lum - Lg) / (1. - Lg); q = q < .45 ? q : .45 + (q - .45) * .6; v = mix(Bg, uBgHi, q); } gl_FragColor = vec4(vec3(clamp(v, 0., .96)), 1.);');
        m.needsUpdate = true; window.__bgPatched = true; }
      if (m && m.__bg) m.uniforms.uBgLo.value = window.__bgLo; }
    return c0.apply(this, arguments);
  };
  // 7.6: count what is launched by the shown date, not what happens to be drawn: right after a reload every object in the
  // catalogue is drawn for a few seconds, which made the sky start grey and then darken with the date unchanged
  let ck = null, cn = 0, first = true;
  const launched = () => { const k = simTime + '|' + objects.length; if (k !== ck) { ck = k; let c = 0;
      for (let i = 0; i < objects.length; i++) { const o = objects[i]; if ((o.launchMs || estimateLaunchMs(o.norad)) <= simTime) c++; } cn = c; } return cn; };
  (function tick(){ requestAnimationFrame(tick);
    const max = Math.max(1, objects.length + (typeof PROJ_OBJS !== 'undefined' ? PROJ_OBJS.length : 0));
    const n = (objects.length ? launched() : (pGeo.drawRange.count || 0)) + (typeof projVisibleCount !== 'undefined' ? projVisibleCount : 0);
    const x = Math.min(1, n / max), KP = [[0, 0], [.155, .06], [.21, .35], [.33, .6], [1, 1]];   // share of the full sky -> grey: flat until ~2021, a clear step in 2022-23 (Starlink), then on to 2036
    let f = 1; for (let k = 1; k < KP.length; k++) if (x <= KP[k][0]) { const [x0, y0] = KP[k - 1], [x1, y1] = KP[k]; f = y0 + (y1 - y0) * (x - x0) / (x1 - x0); break; }
    const target = LO0 + (LO1 - LO0) * f;   // dark until the late 2010s, then climbs with the crowd
    if (first && objects.length) { window.__bgLo = target; first = false; }   // start at the right shade
    window.__bgLo += (target - window.__bgLo) * .03; { const L = window.__bgLo, v = Math.round(255 * Math.max(0, Math.min(.96, L + .115 * (.93 - L)))); window.__bgGrey = 'rgb(' + v + ',' + v + ',' + v + ')'; } })();
})();
(function wander(){
  if (typeof S === 'undefined' || typeof _originPos === 'undefined') return setTimeout(wander, 200);
  if (window.__wanderOn) return; window.__wanderOn = true;
  let az = 0, el = 0, prev = state, t0 = performance.now();
  (function tick(){ requestAnimationFrame(tick);
    if (state === S.ZOOM_OUT && prev !== S.ZOOM_OUT) { az = Math.random() * 2 * Math.PI; el = -.06 + Math.random() * .5; }
    prev = state;
    const t = (performance.now() - t0) / 1000, A = az + t * .022, E = el + .1 * Math.sin(t * .07), R = 12.8 + 1.3 * Math.sin(t * .04);
    _originPos.set(R * Math.cos(E) * Math.sin(A), R * Math.sin(E), R * Math.cos(E) * Math.cos(A));
  })();
})();

// no object comes back for 45 minutes (the notable list was getting 10x the picks, so Vanguard 1 kept returning)
(function cool(){
  if (typeof selectTarget !== 'function' || !window.__driftOn) return setTimeout(cool, 300);
  if (window.__coolOn) return; window.__coolOn = true;
  // remembered across reloads (this browser's storage); notable objects (the piece's famous list) stay away for three hours
  const st = selectTarget, COOL_MS = 45 * 60e3, NOTABLE_MS = 3 * 3600e3, KEY = 'crowded-sky-recent';
  let last = {}; try { last = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
  const id = (t) => String(t.norad || t.projId || t.name), coolFor = (t) => (typeof META !== 'undefined' && META[t.norad]) ? NOTABLE_MS : COOL_MS;
  selectTarget = function (retry) {
    let t = null, pick = null; const now = Date.now();
    for (let k = 0; k < 20; k++) { t = st(retry); if (!t) return t; const at = last[id(t)]; if (!at || now - at > coolFor(t)) { pick = t; break; } }
    if (!pick) pick = t;
    return pick;
  };
  // only what is actually shown is remembered (objects considered and passed over for being off screen are not)
  const z0 = goZoomIn; goZoomIn = function () { z0.apply(this, arguments);
    if (currentTarget) { const now = Date.now(); last[id(currentTarget)] = now; for (const k in last) if (now - last[k] > NOTABLE_MS) delete last[k];
      try { localStorage.setItem(KEY, JSON.stringify(last)); } catch (e) {} } };
})();

// only lock onto objects that are well inside the square at that moment: in front of the camera, not behind the Earth,
// and at least 12% in from every edge (the closer framing puts much of the shell off the edges)
(function onscreen(){
  if (typeof selectTarget !== 'function' || !window.__coolOn || typeof getScreenPos !== 'function') return setTimeout(onscreen, 300);
  if (window.__onscreenOn) return; window.__onscreenOn = true;
  const st = selectTarget, M = .12, c = new THREE.Vector3();
  function ok(t){ if (!t || !t.pos) return false; const w = objectWorldPos(t), s = getScreenPos(w.x, w.y, w.z);
    if (s.z > 1 || s.x < innerWidth * M || s.x > innerWidth * (1 - M) || s.y < innerHeight * M || s.y > innerHeight * (1 - M)) return false;
    c.copy(camera.position); const dx = w.x - c.x, dy = w.y - c.y, dz = w.z - c.z, L2 = dx * dx + dy * dy + dz * dz, k = -(c.x * dx + c.y * dy + c.z * dz) / L2;
    if (k > 0 && k < 1) { const px = c.x + dx * k, py = c.y + dy * k, pz = c.z + dz * k; if (px * px + py * py + pz * pz < 1.02) return false; }
    return true; }
  selectTarget = function (retry) {
    let t = null, first = null;
    for (let n = 0; n < 14; n++) { t = st(retry); if (!t) return t; if (!first) first = t; if (ok(t)) { window.__onscreenTries = n + 1; return t; } }
    window.__onscreenTries = 'none fit'; return first;
  };
})();
(function dateView(){
  if (typeof S === 'undefined' || typeof _originPos === 'undefined' || typeof simTimeToTlFrac !== 'function' || typeof goLock !== 'function' ||
      !(window.CrowdedSkyLab && CrowdedSkyLab.u && CrowdedSkyLab.u.ring) || !window.__wanderOn) return setTimeout(dateView, 300);
  if (window.__dateViewOn) return; window.__dateViewOn = true;
  const ring = CrowdedSkyLab.u.ring.ring, RR = CrowdedSkyLab.u.ring.RING, LIM = .8;
  const hc = camera.clone(), mk = new THREE.Vector3(), w = new THREE.Vector3(), B = new THREE.Vector3();
  let dA = 0, dE = 0, prev = state, holdT = 0, plan = null; window.__dvlog = [];
  const eul = new THREE.Euler(), loc = new THREE.Vector3(), LIM2 = .72;
  let ayRate = 0, ayPrev = null, ayT = 0;
  // 7.4: before the slide starts, work out the smallest turn of the view that puts the destination date well inside the frame
  // (where the ring will be when the slide ends), then glide there with the same easing as the slide
  function planFor(){ const f = Math.max(0, Math.min(1, simTimeToTlFrac(Math.max(SIM_START_MS, Math.min(SIM_END_MS, slideToMs))))), u = -Math.PI / 2 + 2 * Math.PI * f;
    const dur = window.__slideDur || 3200; loc.set(RR * Math.cos(u), 0, RR * Math.sin(u)); eul.set(scene.rotation.x, scene.rotation.y + ayRate * dur, scene.rotation.z); mk.copy(loc).applyEuler(eul);
    const b = base.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), .022 * dur / 1000);
    let best = null, bc = 1e9;
    for (let ia = 0; ia <= 64; ia++) for (let ie = -6; ie <= 6; ie++) { const a = (ia % 2 ? -1 : 1) * Math.ceil(ia / 2) * Math.PI / 32, e = ie * .07, cost = Math.abs(a) + 1.5 * Math.abs(e);
      if (cost >= bc) continue; hc.position.copy(place(B, b, dA + a, dE + e)); hc.lookAt(_originLook); hc.updateMatrixWorld(); w.copy(mk).project(hc);
      if (w.z > 1 || w.z < -1 || Math.abs(w.x) > LIM2 || Math.abs(w.y) > LIM2) continue; best = [a, e]; bc = cost; }
    return best ? { a0: dA, e0: dE, a1: dA + best[0], e1: dE + best[1] } : null; }
  function marker() { const f = Math.max(0, Math.min(1, simTimeToTlFrac(Math.max(SIM_START_MS, Math.min(SIM_END_MS, slideToMs))))), u = -Math.PI / 2 + 2 * Math.PI * f;
    ring.updateMatrixWorld(); return mk.set(RR * Math.cos(u), 0, RR * Math.sin(u)).applyMatrix4(ring.matrixWorld); }
  function err(c) { w.copy(mk).project(c); if (w.z > 1 || w.z < -1) return 9; return Math.max(0, Math.abs(w.x) - LIM) + Math.max(0, Math.abs(w.y) - LIM); }
  function place(out, base, a, e) { const r = base.length(), az = Math.atan2(base.x, base.z) + a, el = Math.max(-.5, Math.min(.9, Math.asin(base.y / r) + e));
    return out.set(r * Math.cos(el) * Math.sin(az), r * Math.sin(el), r * Math.cos(el) * Math.cos(az)); }
  function errAt(pos) { hc.position.copy(pos); hc.lookAt(_originLook); hc.updateMatrixWorld(); return err(hc); }
  const base = new THREE.Vector3();
  (function tick(){ requestAnimationFrame(tick);
    if (state === S.ZOOM_OUT && prev !== S.ZOOM_OUT) { dA = 0; dE = 0; }
    { const nowT = performance.now(); if (ayPrev != null && nowT > ayT) ayRate += ((scene.rotation.y - ayPrev) / (nowT - ayT) - ayRate) * .1; ayPrev = scene.rotation.y; ayT = nowT; }
    const entering = state === S.DATE_SLIDE && prev !== S.DATE_SLIDE;
    prev = state;
    base.copy(_originPos);
    if (entering) plan = planFor();
    if (state !== S.DATE_SLIDE) plan = null;
    if (plan) { const t = Math.min(1, stateMs / (window.__slideDur || 4800)), e = (1 - Math.cos(Math.PI * t)) / 2; dA = plan.a0 + (plan.a1 - plan.a0) * e; dE = plan.e0 + (plan.e1 - plan.e0) * e; }
    if (state === S.DATE_SLIDE && (!plan || stateMs >= (window.__slideDur || 4800))) { marker();
      const e0 = errAt(place(B, base, dA, dE));
      if (e0 > 0) { const st = Math.min(.06, .012 + .04 * e0), r = mk.length() || 1;
        let dz = Math.atan2(mk.x, mk.z) - Math.atan2(B.x, B.z); dz = Math.atan2(Math.sin(dz), Math.cos(dz));
        const de = Math.asin(Math.max(-1, Math.min(1, mk.y / r))) - Math.asin(B.y / B.length());
        const L = Math.hypot(dz, de) || 1; dA += st * dz / L; dE += st * de / L; } }
    place(_originPos, base, dA, dE);
  })();
  const g0 = goLock;
  goLock = function () {
    if (state === S.DATE_SLIDE) { marker(); camera.updateMatrixWorld(); const e = err(camera);
      if (e > 0 && holdT < 3000) { holdT += 16; simTime = slideToMs; return; }
      window.__dvlog.push({ off: +e.toFixed(3), x: +w.x.toFixed(2), y: +w.y.toFixed(2), held: holdT }); if (window.__dvlog.length > 50) window.__dvlog.shift(); holdT = 0; }
    return g0.apply(this, arguments);
  };
})();
// ── keep the target in view while it rides its orbit: at each zoom-in, choose the viewing angle (and, if it must, a little more
//    distance) from which the stretch of orbit the target will cover while its stream is out stays inside the frame. The camera's
//    own moves are unchanged; only where it approaches from. The usual view is kept whenever it already works.
(function keepInView(){
  if (typeof S === 'undefined' || typeof goZoomIn !== 'function' || typeof camPos === 'undefined' || typeof propagate !== 'function' || typeof camera === 'undefined') return setTimeout(keepInView, 300);
  // run after the page's own approach (the angle with the fewest objects behind the target), so that angle is the starting point
  window.__kivWait = (window.__kivWait || 0) + 1; if (!/_orig\(\)/.test(String(goZoomIn)) && window.__kivWait < 60) return setTimeout(keepInView, 300);
  if (window.__kivOn) return; window.__kivOn = true;
  const g0 = goZoomIn, cam = camera.clone(), q = new THREE.Vector3(), p = new THREE.Vector3(), T = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const DIRS = []; { const n = 160, ga = Math.PI * (3 - Math.sqrt(5)); for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = ga * i; DIRS.push(new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a))); } }
  const LIM = .78, DRIFT = .034, PUSH = .006, T0 = 1.6;          // frame margin; the hold's turn and push (rad/s, per s); the tear starts 1.6 s into the zoom
  function path(o) {                                              // where the target will be, every half second, while its stream is out
    const mm = o.mm || 15.1, rate = 1.14 * mm / 1440, P = 86400000 / mm, out = [], t1 = ZOOMIN_DUR / 1000 + 22;
    for (let t = 0; t <= t1; t += .5) { const f = rate * Math.max(0, t - T0); let loc;
      if (o.isProjected && typeof propagateProjected === 'function') { const c = Object.assign({}, o, { pos: [0, 0, 0] }); propagateProjected(c, simTime + P * f); loc = c.pos; }
      else loc = propagate(o, simTime + P * f) || o.pos;
      out.push({ t, w: new THREE.Vector3(loc[0], loc[1], loc[2]).applyEuler(scene.rotation) }); }
    return out;
  }
  function score(pos, pts) {
    let exitT = Infinity, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const s of pts) {
      p.copy(pos).sub(T).applyAxisAngle(Y, -DRIFT * s.t).multiplyScalar(Math.pow(1 - PUSH, s.t)).add(T);
      cam.position.copy(p); cam.lookAt(T); cam.updateMatrixWorld(); q.copy(s.w).project(cam);
      if (q.z > 1 || q.z < -1 || Math.abs(q.x) > LIM || Math.abs(q.y) > LIM) { exitT = s.t; break; }
      x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y);
    }
    return { exitT, travel: Math.hypot(x1 - x0, y1 - y0) };
  }
  goZoomIn = function () {
    g0.apply(this, arguments);
    try {
      const o = currentTarget; if (!o) return;
      T.copy(camLook); const D0 = camPos.distanceTo(T); if (D0 < 1e-3) return; const pts = path(o);
      cam.fov = camera.fov; cam.aspect = camera.aspect; cam.near = camera.near; cam.far = camera.far; cam.updateProjectionMatrix();
      const base = camPos.clone().sub(T).normalize(); let best = null;
      const consider = (d, k) => { const pos = T.clone().addScaledVector(d, D0 * k); if (pos.length() < 1.06) return; const r = score(pos, pts);
        const sc = (r.exitT === Infinity ? 1000 : r.exitT * 10) + Math.min(r.travel, 1) * 30 - (k - 1) * 60 + d.dot(base) * 4;
        if (!best || sc > best.sc) best = { sc, pos, r, k }; };
      consider(base, 1);
      if (!(best && best.r.exitT === Infinity && best.r.travel > .25)) { for (const k of [1, 1.35, 1.8, 2.4]) for (const d of DIRS) consider(d, k); }
      if (best) { camPos.copy(best.pos); window.__kivLast = { exit: best.r.exitT, travel: +best.r.travel.toFixed(2), k: best.k, kept: best.pos.clone().sub(T).normalize().dot(base) > .999 }; }
    } catch (e) { window.__kivErr = String(e); }
  };
})();


// ── the real sky first: about 15% of visits go to the projected future (and look at a prospective object there);
//    the rest stay in the real past and present, so the sky is mostly the darker one
(function realFirst(){
  if (typeof chooseNextDate !== 'function' || typeof selectTarget !== 'function' || typeof NOW_MS === 'undefined' || !window.__coolOn) return setTimeout(realFirst, 300);
  if (window.__realFirstOn) return; window.__realFirstOn = true;
  const P_FUTURE = .15, c0 = chooseNextDate, s0 = selectTarget; window.__futureVisit = false;
  chooseNextDate = function () {
    const fut = Math.random() < P_FUTURE; let d = c0.apply(this, arguments);
    for (let k = 0; k < 20 && (d > NOW_MS) !== fut; k++) d = c0.apply(this, arguments);
    window.__futureVisit = d > NOW_MS; return d;
  };
  selectTarget = function () {
    let t = null; const want = !!window.__futureVisit;
    for (let k = 0; k < 20; k++) { t = s0.apply(this, arguments); if (!t || !!t.isProjected === want) return t; }
    return t;
  };
})();
