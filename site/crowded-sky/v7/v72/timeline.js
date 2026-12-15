// V6 lab: the time orbit reads as a timeline: real year ticks, decades lettered, TODAY marked, the shown date at the head.
(function w(){
  const Lab = window.CrowdedSkyLab;
  if (!(Lab && Lab.u && Lab.u.ring && typeof simTimeToTlFrac === 'function' && document.body)) return setTimeout(w, 200);
  if (document.getElementById('v6-timeline')) return;
  const ringObj = Lab.u.ring.ring, R = Lab.u.ring.RING;
  const cv = document.createElement('canvas'); cv.id = 'v6-timeline';
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:3';
  document.body.appendChild(cv);
  const g = cv.getContext('2d');
  const MON = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
  const v = new THREE.Vector3(), o = new THREE.Vector3(), cam = new THREE.Vector3();
  function P(f, r) {                                   // a point of the ring on screen, and whether it is behind the Earth
    const u = -Math.PI / 2 + 2 * Math.PI * f; v.set(r * Math.cos(u), 0, r * Math.sin(u));
    ringObj.localToWorld(v); cam.copy(v).applyMatrix4(camera.matrixWorldInverse); const depth = -cam.z;
    v.project(camera); if (v.z > 1) return null;
    return { x: (v.x * .5 + .5) * innerWidth, y: (-v.y * .5 + .5) * innerHeight, depth };
  }
  function centre() { o.set(0, 0, 0); ringObj.localToWorld(o); const d = -o.clone().applyMatrix4(camera.matrixWorldInverse).z; o.project(camera); return { x: (o.x * .5 + .5) * innerWidth, y: (-o.y * .5 + .5) * innerHeight, depth: d }; }
  function resize() { const d = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * d; cv.height = innerHeight * d; g.setTransform(d, 0, 0, d, 0, 0); }
  addEventListener('resize', resize); resize();
  (function tick() {
    requestAnimationFrame(tick);
    g.clearRect(0, 0, innerWidth, innerHeight);
    camera.updateMatrixWorld(); ringObj.updateMatrixWorld();
    const c = centre();
    const dist = camera.position.distanceTo(new THREE.Vector3());
    const A = Math.max(0, Math.min(1, (dist - 9) / 5));          // fades out as the view moves in on one object
    if (A <= 0.01) return;
    const y0 = new Date(SIM_START_MS).getUTCFullYear(), y1 = new Date(SIM_END_MS).getUTCFullYear();
    g.font = '11px "Courier New", monospace'; g.textBaseline = 'middle';
    const ink = (a) => 'rgba(232,232,232,' + (a * A).toFixed(3) + ')';
    const out = (p, q) => { let nx = -(q.y - p.y), ny = q.x - p.x; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; if (nx * (p.x - c.x) + ny * (p.y - c.y) < 0) { nx = -nx; ny = -ny; } return [nx, ny]; };
    const behind = (p) => p.depth > c.depth; const bmix = (p, a, b) => { const k = Math.max(0, Math.min(1, .5 + (p.depth - c.depth) / 6)); return b + (a - b) * k * k * (3 - 2 * k); };
    const txt = (t, x, y) => { g.lineJoin = 'round'; g.lineWidth = 3.5; g.strokeStyle = (() => { const L = window.__bgLo == null ? .03 : window.__bgLo, v = Math.round(255 * Math.max(0, Math.min(.96, L + .115 * (.93 - L)))); return 'rgba(' + v + ',' + v + ',' + v + ',' + (.85 * A).toFixed(3) + ')'; })(); g.strokeText(t, x, y); g.fillText(t, x, y); };
    // the orbit itself: solid through the past, dashed through the projected years, dimmer where it passes behind the Earth
    // 7.5: the projected years are a fine dotted line, the same dots as a held target's orbit (one bit, a dot every four bits)
    { const N = 720, fNow = simTimeToTlFrac(NOW_MS); let prev = null, carry = 0;
      const pr = (renderer.getPixelRatio && renderer.getPixelRatio()) || devicePixelRatio || 1, bit = Math.max(1, Math.round(innerHeight * pr / 900)) / pr, gap = 4 * bit;
      for (let i = 0; i <= N; i++) {
        const f = i / N, p = P(f, R); if (!p) { prev = null; continue; }
        if (prev) { const proj = f > fNow, a = bmix(p, .5, 1);
          if (!proj) { g.strokeStyle = ink(a); g.lineWidth = 1.6; g.beginPath(); g.moveTo(prev.x, prev.y); g.lineTo(p.x, p.y); g.stroke(); carry = 0; }
          else { const L = Math.hypot(p.x - prev.x, p.y - prev.y); g.fillStyle = ink(a);
            let d = gap - carry; while (d <= L) { const k = d / L; g.fillRect(prev.x + (p.x - prev.x) * k - bit / 2, prev.y + (p.y - prev.y) * k - bit / 2, bit, bit); d += gap; }
            carry = L - (d - gap); } }
        prev = p;
      } }
    // year ticks: every year a short one, every fifth longer, every decade longest and lettered
    for (let y = y0; y <= y1; y++) {
      const f = y === y0 ? 0 : simTimeToTlFrac(Date.UTC(y, 0, 1)); if (f < 0 || f > 1) continue;
      const p = P(f, R), q = P(Math.min(1, f + 0.002), R); if (!p || !q) continue;
      const [nx, ny] = out(p, q), dec = y % 10 === 0, five = y % 5 === 0, L = (dec || y === new Date(STARLINK_ERA_MS).getUTCFullYear()) ? 9 : five ? 6 : 3, a = bmix(p, .5, 1);
      g.strokeStyle = ink(a * .8); g.lineWidth = 1; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + nx * L, p.y + ny * L); g.stroke();
      if (dec || y === y0 || y === new Date(STARLINK_ERA_MS).getUTCFullYear()) {
        g.font = '9px "Courier New", monospace'; g.fillStyle = ink(a * .8); const t = String(y), tw = g.measureText(t).width, d = L + 5;
        txt(t, p.x + nx * d - tw / 2 + nx * tw / 2, p.y + ny * d);
      }
    }
    // the far end: where the projection stops
    { const p = P(1, R), q = P(0.998, R); if (p && q) { const [nx, ny] = out(p, q), a = bmix(p, .28, .8); g.font = '9px "Courier New", monospace'; g.fillStyle = ink(a * .45); const t = String(y1), tw = g.measureText(t).width; txt(t, p.x - nx * 14 - tw / 2 - nx * tw / 2, p.y - ny * 14 + 12); } }
    // today
    { const f = simTimeToTlFrac(NOW_MS), p = P(f, R), q = P(Math.min(1, f + 0.002), R);
      if (p && q) { const [nx, ny] = out(p, q), a = bmix(p, .4, 1);
        g.strokeStyle = ink(a * .6); g.lineWidth = 1; g.beginPath(); g.moveTo(p.x - nx * 6, p.y - ny * 6); g.lineTo(p.x + nx * 16, p.y + ny * 16); g.stroke();
        g.font = '9px "Courier New", monospace'; g.fillStyle = ink(a * .6); const t = String(new Date(NOW_MS).getUTCFullYear()), tw = g.measureText(t).width;
        txt(t, p.x + nx * 24 - tw / 2 + nx * tw / 2, p.y + ny * 24); g.font = '11px "Courier New", monospace'; } }
    // the date being shown: a ring marker on the time orbit, a short leader outward, the full date on a dark plate
    { const f = Math.max(0, Math.min(1, tlFrac)), p = P(f, R), q = P(Math.min(1, f + 0.002), R);
      if (p && q) { const [nx, ny] = out(p, q), sd = new Date(simTime);
        // the year, in the piece's own 3x5 face; it counts through the years as the date slides and settles on the year it lands on
        const HX = { '0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001001001001','8':'111101111101111','9':'111101111001111','A':'111101111101101','B':'110101110101110','C':'111100100100111','D':'110101101101110','E':'111100111100111','F':'111100111100100' };
        const hx = String(sd.getUTCFullYear()),   // the year, in numerals
           uu = 2, cw = 3 * uu + 2, gap = 1, W0 = hx.length * cw + (hx.length - 1) * gap, x0 = Math.round(p.x - W0 / 2), y0 = Math.round(p.y - (5 * uu + 2) / 2);
        for (let n = 0; n < hx.length; n++) { const bx = x0 + n * (cw + gap), bits = HX[hx[n]];
          g.fillStyle = 'rgba(8,8,8,' + (.95 * A).toFixed(3) + ')'; g.fillRect(bx, y0, cw, 5 * uu + 2);
          g.fillStyle = ink(.6); g.fillRect(bx, y0, cw, 1); g.fillRect(bx, y0 + 5 * uu + 1, cw, 1);
          g.fillStyle = ink(.95); for (let i = 0; i < 15; i++) if (bits[i] === '1') g.fillRect(bx + 1 + (i % 3) * uu, y0 + 1 + ((i / 3) | 0) * uu, uu, uu); }
        }
    }
  })();
})();
