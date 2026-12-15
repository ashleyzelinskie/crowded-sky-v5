/* Crowded Sky — orbital light: sunrise / sunset colour, timed to the real ISS. Off by default.

   Timing. The ISS's current orbit (TLE from CelesTrak, refreshed every 6 hours and
   kept in this browser) is run through SGP4 (satellite.js) together with the Sun's
   position, to find the moments the station leaves Earth's shadow (sunrise) and
   enters it (sunset). About 16 of each a day, roughly 56 min of daylight and 37 min
   of night per 92.9-min orbit; the split changes through the year, and at times the
   station stays in sunlight for days, when there are simply no sunrises or sunsets.
   Each sheen is centred on the real moment and swells and fades over ~8 minutes
   (a real orbital sunrise lasts seconds; it is stretched so it reads as a sheen).

   Look. A soft band of Earth-limb colours (indigo → electric blue → teal → rose →
   orange → gold; reversed at sunset) flows and undulates along a horizon arc rising
   from the lower left at sunrise and sinking to the lower right at sunset, with a
   faint iridescent ribbon drifting through it. It tints the greys of the orbits
   (colour blend) and lifts the black sky very slightly (screen blend).

   Switch. Off by default. "Orbital light" at the bottom of the info card turns it on
   or off; the choice is remembered on that computer. Under it, "Show sunrise · sunset"
   plays one sunrise and one sunset in 30 seconds, on demand (click again to stop). ?sheen=off / ?sheen=on in the address does
   the same.

   Preview (add to the address):
     ?cycle=120     a made-up orbit of 120 seconds instead of the real ISS
     ?strength=2    double the intensity (0.5 = half)
*/
(function () {
  var q = new URLSearchParams(location.search);
  var CYCLE = parseFloat(q.get('cycle')) || 0;               // preview only, seconds
  var STRENGTH = Math.max(0, parseFloat(q.get('strength')) || 1);
  var HALF = CYCLE ? CYCLE * 1000 * 0.045 : 4.2 * 60000;      // half-width of a sheen (ms)
  var STORE = 'crowded-sky-orbital-light-v2', TLE_STORE = 'crowded-sky-iss-tle';

  // ── on / off ───────────────────────────────────────────────────────────────
  var on = false;                                              // off unless the viewer turns it on
  try {
    var qs = q.get('sheen');
    if (qs === 'off' || qs === 'on') localStorage.setItem(STORE, qs);
    on = localStorage.getItem(STORE) === 'on';
  } catch (e) { on = q.get('sheen') === 'on'; }
  var master = on ? 1 : 0;

  // ── ISS orbit and Earth's shadow ───────────────────────────────────────────
  // last resort only: an October 2026 element set (minutes off by now; replaced as soon as a fresh one loads)
  var FALLBACK = ['1 25544U 98067A   26292.75756895  .00007600  00000-0  14619-3 0  9990',
                  '2 25544  51.6325  43.6462 0006748 284.4745  75.5495 15.48944864591067'];
  var satrec = null, tleSource = 'none', tleEpoch = 0;
  function useTLE(l1, l2, src) {
    try {
      var s = satellite.twoline2satrec(l1, l2);
      if (!s || s.error) return false;
      satrec = s; tleSource = src;
      tleEpoch = Date.UTC(2000 + s.epochyr % 100 - (s.epochyr >= 57 && s.epochyr < 100 ? 100 : 0), 0, 1) + (s.epochdays - 1) * 86400000;
      lastScan = 0;
      return true;
    } catch (e) { return false; }
  }
  function loadTLE() {
    if (CYCLE || typeof satellite === 'undefined') return;
    var cached = null;
    try { cached = JSON.parse(localStorage.getItem(TLE_STORE) || 'null'); } catch (e) {}
    if (cached && cached.l1 && !satrec) useTLE(cached.l1, cached.l2, 'cached');
    if (!satrec) useTLE(FALLBACK[0], FALLBACK[1], 'fallback');
    if (cached && Date.now() - cached.ts < 6 * 3600000) return;   // fresh enough; don't ask CelesTrak again
    fetch('https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=TLE', { signal: AbortSignal.timeout(15000) })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) {
        var L = t.split(/\r?\n/).map(function (s) { return s.trim(); });
        var i = L.findIndex(function (s) { return s.indexOf('1 25544') === 0; });
        if (i < 0 || !L[i + 1] || L[i + 1].indexOf('2 25544') !== 0) throw new Error('no ISS TLE');
        if (useTLE(L[i], L[i + 1], 'celestrak'))
          try { localStorage.setItem(TLE_STORE, JSON.stringify({ l1: L[i], l2: L[i + 1], ts: Date.now() })); } catch (e) {}
        console.log('[Crowded Sky color] ISS orbit loaded from CelesTrak');
      })
      .catch(function (e) { console.warn('[Crowded Sky color] ISS orbit fetch failed, using ' + tleSource + ':', e.message); });
  }
  loadTLE();
  setInterval(loadTLE, 6 * 3600000);

  var D2R = Math.PI / 180, RE = 6378.137;
  function sunDir(ms) {                       // Sun direction, true-equator frame (≈ TEME), low precision
    var n = ms / 86400000 + 2440587.5 - 2451545.0;
    var L = (280.460 + 0.9856474 * n) * D2R, g = (357.528 + 0.9856003 * n) * D2R;
    var lam = L + (1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * D2R;
    var eps = (23.439 - 0.0000004 * n) * D2R;
    return [Math.cos(lam), Math.cos(eps) * Math.sin(lam), Math.sin(eps) * Math.sin(lam)];
  }
  function inShadow(ms) {                     // cylindrical Earth shadow
    var pv = satellite.propagate(satrec, new Date(ms));
    if (!pv || !pv.position) return null;
    var r = pv.position, s = sunDir(ms);
    var p = r.x * s[0] + r.y * s[1] + r.z * s[2];
    if (p > 0) return false;
    var dx = r.x - p * s[0], dy = r.y - p * s[1], dz = r.z - p * s[2];
    return dx * dx + dy * dy + dz * dz < RE * RE;
  }
  var events = [], lastScan = 0;              // [{t, rise}]
  function scan(now) {
    events = [];
    var step = 30000, a = now - 110 * 60000, prev = inShadow(a);
    for (var t = a + step; t <= now + 110 * 60000; t += step) {
      var cur = inShadow(t);
      if (cur !== null && prev !== null && cur !== prev) {
        var lo = t - step, hi = t;           // refine to ~1 s
        while (hi - lo > 1000) { var m = (lo + hi) / 2; if (inShadow(m) === prev) lo = m; else hi = m; }
        events.push({ t: hi, rise: prev === true });
      }
      prev = cur;
    }
    lastScan = now;
  }
  function nearest(now) {                     // nearest event and the next one ahead
    if (CYCLE) {
      var P = CYCLE * 1000, ph = (now % P) / P, base = now - ph * P, list = [];
      for (var k = -1; k <= 1; k++) { list.push({ t: base + k * P, rise: true }); list.push({ t: base + (k + 0.6) * P, rise: false }); }
      events = list;
    } else {
      if (!satrec) return null;
      if (now - lastScan > 60000) scan(now);
    }
    var best = null, next = null;
    events.forEach(function (e) {
      if (!best || Math.abs(e.t - now) < Math.abs(best.t - now)) best = e;
      if (e.t > now && (!next || e.t < next.t)) next = e;
    });
    return best ? { e: best, next: next } : null;
  }

  // ── colours ────────────────────────────────────────────────────────────────
  var PAL = [
    [0.00, [ 18,  16,  48]],   // deep night indigo
    [0.18, [ 52,  44, 120]],   // violet-indigo
    [0.34, [ 46, 110, 200]],   // electric blue band
    [0.48, [ 96, 186, 196]],   // pale teal
    [0.60, [214, 120, 146]],   // rose
    [0.74, [236, 140,  86]],   // horizon orange
    [0.87, [244, 190, 110]],   // amber gold
    [1.00, [206, 220, 236]]    // pale daylight
  ];
  function pal(t) {
    t = Math.min(1, Math.max(0, t));
    for (var i = 1; i < PAL.length; i++) if (t <= PAL[i][0]) {
      var a = PAL[i - 1], b = PAL[i], k = (t - a[0]) / (b[0] - a[0]);
      return [0, 1, 2].map(function (j) { return Math.round(a[1][j] + (b[1][j] - a[1][j]) * k); });
    }
    return PAL[PAL.length - 1][1];
  }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')'; }

  // ── layers: a small canvas, scaled up soft, used twice ─────────────────────
  function layer(blend) {
    var c = document.createElement('canvas');
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;opacity:0;' +
      'mix-blend-mode:' + blend + ';';
    document.body.appendChild(c);
    return c;
  }
  var tint = layer('color'), glow = layer('screen');
  var ctx = tint.getContext('2d'), gctx = glow.getContext('2d');
  var W = 0, H = 0;
  function size() {
    W = 192; H = Math.max(64, Math.round(192 * innerHeight / Math.max(1, innerWidth)));
    tint.width = glow.width = W; tint.height = glow.height = H;
  }
  size(); addEventListener('resize', size);

  function blob(x, y, r, c, a) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(c, a)); g.addColorStop(0.55, rgba(c, a * 0.55)); g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }

  function draw(s, rise, u, t) {
    ctx.clearRect(0, 0, W, H);
    var M = Math.max(W, H);
    // gentle overall wash so the whole sky shares the light
    var ang = (rise ? 0.6 : 2.5) + 0.25 * Math.sin(s * 0.05);
    var gx = Math.cos(ang) * W, gy = Math.sin(ang) * H;
    var lg = ctx.createLinearGradient(W / 2 - gx / 2, H / 2 - gy / 2, W / 2 + gx / 2, H / 2 + gy / 2);
    lg.addColorStop(0, rgba(pal(t - 0.2 + 0.05 * Math.sin(s * 0.11)), 0.45));
    lg.addColorStop(0.5, rgba(pal(t), 0.35));
    lg.addColorStop(1, rgba(pal(t + 0.2 + 0.05 * Math.sin(s * 0.13 + 1)), 0.45));
    ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);

    // the horizon band: blobs flowing and breathing along a slowly rocking arc
    var cx = rise ? -0.18 * W : 1.18 * W, cy = 1.3 * H, R = 0.98 * M;
    var toCentre = Math.atan2(H * 0.45 - cy, W * 0.5 - cx);
    var rock = 0.14 * Math.sin(s * 0.061) + 0.06 * Math.sin(s * 0.17 + 1.3);
    var sweep = (rise ? 1 : -1) * u * 0.35;          // the band travels across as the event passes
    var N = 10;
    for (var i = 0; i < N; i++) {
      var f = i / (N - 1) - 0.5;
      var a = toCentre + rock + sweep + f * 1.5 + 0.22 * Math.sin(s * (0.083 + 0.017 * i) + i * 1.7);
      var rr = R + H * 0.16 * Math.sin(s * (0.19 + 0.031 * i) + i * 2.3);
      var x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
      var br = M * (0.30 + 0.12 * Math.sin(s * 0.15 + i * 0.9));
      var c = pal(t + f * 0.5 + 0.08 * Math.sin(s * 0.27 + i * 1.1));
      blob(x, y, br, c, 0.6);
    }
    // an iridescent ribbon drifting through, a little faster, in the neighbouring hues
    for (var k = 0; k < 3; k++) {
      var p = s * (0.045 + 0.012 * k) + k * 2.1;
      var rx = W * (0.5 + 0.55 * Math.sin(p)), ry = H * (0.55 + 0.3 * Math.sin(p * 1.37 + k));
      ctx.save();
      ctx.translate(rx, ry); ctx.rotate(0.6 * Math.sin(p * 0.7) + (rise ? -0.5 : 0.5)); ctx.scale(2.6, 0.32);
      var rc = pal(t + 0.28 * Math.sin(s * 0.09 + k * 2));
      var g2 = ctx.createRadialGradient(0, 0, 0, 0, 0, M * 0.32);
      g2.addColorStop(0, rgba(rc, 0.55)); g2.addColorStop(1, rgba(rc, 0));
      ctx.fillStyle = g2; ctx.fillRect(-M * 0.32, -M * 0.32, M * 0.64, M * 0.64);
      ctx.restore();
    }
    gctx.clearRect(0, 0, W, H); gctx.drawImage(tint, 0, 0);
  }

  // ── switch, at the bottom of the info card ─────────────────────────────────
  var css = document.createElement('style');
  css.textContent =
    '#sheen-ctl{margin-top:auto;margin-bottom:30px;padding-top:12px;border-top:1px solid rgba(255,255,255,.07);pointer-events:auto;cursor:pointer;' +
      'font:7px/1.6 "Courier New",monospace;letter-spacing:.25em;text-transform:uppercase;color:rgba(255,255,255,.32);' +
      '-webkit-user-select:none;user-select:none}' +
    '#sheen-ctl .row{display:flex;align-items:center;justify-content:space-between;gap:10px}' +
    '#sheen-ctl .demo{display:inline-block;margin-top:9px;padding:3px 7px 2px;border:1px solid rgba(255,255,255,.18);border-radius:2px;' +
      'color:rgba(255,255,255,.4);transition:border-color .3s,color .3s}' +
    '#sheen-ctl .demo:hover,#sheen-ctl .demo.play{border-color:rgba(201,138,90,.7);color:rgba(214,150,100,.95)}' +
    '#sheen-ctl .sw{flex:none;width:18px;height:8px;border:1px solid rgba(255,255,255,.35);border-radius:5px;position:relative;transition:border-color .3s}' +
    '#sheen-ctl .sw i{position:absolute;top:1px;left:1px;width:4px;height:4px;border-radius:50%;background:rgba(255,255,255,.45);transition:left .3s,background .3s}' +
    '#sheen-ctl.on .sw{border-color:rgba(201,138,90,.8)}' +
    '#sheen-ctl.on .sw i{left:11px;background:rgba(214,150,100,1)}' +
    '#sheen-ctl .nx{opacity:.8}';
  document.head.appendChild(css);
  var ctl = document.createElement('div');
  ctl.id = 'sheen-ctl';
  ctl.innerHTML = '<div class="row"><span class="lb">Orbital light<br><span class="nx"></span></span><span class="sw"><i></i></span></div>' +
    '<span class="demo" role="button">Show sunrise · sunset</span>';
  var nx = ctl.querySelector('.nx'), demoBtn = ctl.querySelector('.demo');
  function paintCtl() { ctl.classList.toggle('on', on); ctl.title = on ? 'Orbital light on' : 'Orbital light off'; }
  paintCtl();
  function cardShowing() { var panel = document.getElementById('data-panel'); return !panel || parseFloat(getComputedStyle(panel).opacity) >= 0.5; }
  ctl.querySelector('.row').addEventListener('click', function () {
    if (!cardShowing()) return;                  // only when the card is showing
    on = !on; paintCtl();
    try { localStorage.setItem(STORE, on ? 'on' : 'off'); } catch (err) {}
  });
  // a 30-second show: one sunrise, then one sunset, whatever the real ISS is doing and whether the switch is on or off
  var DEMO = 30000, demoT0 = 0;
  demoBtn.addEventListener('click', function () {
    if (!cardShowing()) return;
    demoT0 = demoT0 ? 0 : Date.now();            // a second click stops it
  });
  (function attach() {
    var panel = document.getElementById('data-panel');
    if (!panel) return setTimeout(attach, 300);
    var put = function () { if (ctl.parentNode !== panel) panel.appendChild(ctl); };
    put();
    new MutationObserver(put).observe(panel, { childList: true });   // the card is redrawn for each target
  })();
  function hhmm(ms) { var d = new Date(ms); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }

  // ── loop ───────────────────────────────────────────────────────────────────
  var lastT = 0, lastLabel = 0;
  function smooth(x) { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }
  function frame(ts) {
    requestAnimationFrame(frame);
    if (ts - lastT < 33) return;                  // ~30 fps is plenty for slow light
    var dt = Math.min(0.5, (ts - lastT) / 1000); lastT = ts;
    var now = Date.now(), n = nearest(now);
    var demo = demoT0 && now - demoT0 < DEMO;
    if (demoT0 && !demo) demoT0 = 0;
    master += Math.max(-dt / 1.5, Math.min(dt / 1.5, (on || demo ? 1 : 0) - master));   // 1.5 s fade on toggle
    demoBtn.classList.toggle('play', !!demo);
    demoBtn.textContent = demo ? 'Showing · ' + Math.ceil((DEMO - (now - demoT0)) / 1000) + ' s' : 'Show sunrise · sunset';
    if (now - lastLabel >= 1000 || !n) {             // live countdown, ticks every second
      lastLabel = now - now % 1000;
      if (n && n.next) {
        var left = Math.max(0, Math.round((n.next.t - now) / 1000)), h = Math.floor(left / 3600),
            m = Math.floor(left / 60) % 60, sec = left % 60, two = function (v) { return ('0' + v).slice(-2); };
        nx.innerHTML = 'ISS ' + (n.next.rise ? 'sunrise' : 'sunset') + ' in ' + (h ? h + ':' + two(m) : m) + ':' + two(sec) +
          '<br><span style="opacity:.6">at ' + hhmm(n.next.t) + '</span>';
      } else nx.textContent = CYCLE || satrec ? 'ISS in sunlight all orbit' : '';
    }
    if ((!n && !demo) || master <= 0.001) { tint.style.opacity = glow.style.opacity = '0'; return; }
    var rise, u;
    if (demo) { var k = (now - demoT0) / DEMO; rise = k < 0.5; u = (k < 0.5 ? k : k - 0.5) * 4 - 1; }   // 15 s each, -1 → 1
    else { rise = n.e.rise; u = (now - n.e.t) / HALF; }
    var env = Math.abs(u) >= 1 ? 0 : Math.pow(Math.cos(u * Math.PI / 2), 2);
    // daylight keeps the faintest cool trace; night is pure greyscale
    var inDay = rise ? u > 0 : u < 0;
    var day = inDay ? smooth((Math.abs(u) - 0.6) / 1.2) : 0;
    var amount = master * STRENGTH;
    var tOp = Math.min(1, (0.42 * env + 0.05 * day) * amount), gOp = Math.min(1, 0.08 * env * amount);
    if (tOp < 0.002) { tint.style.opacity = glow.style.opacity = '0'; return; }
    var t = rise ? (u + 1) / 2 : (1 - u) / 2;      // sunrise night → day, sunset day → night
    draw(performance.now() / 1000, rise, Math.max(-1, Math.min(1, u)), t);
    tint.style.opacity = tOp.toFixed(3); glow.style.opacity = gOp.toFixed(3);
  }
  requestAnimationFrame(frame);

  window.__sheen = {
    get on() { return on; }, get source() { return CYCLE ? 'preview' : tleSource; },
    get tleEpoch() { return tleEpoch ? new Date(tleEpoch).toISOString() : null; },
    get events() { return events.map(function (e) { return (e.rise ? 'sunrise ' : 'sunset ') + new Date(e.t).toISOString(); }); }
  };
})();
