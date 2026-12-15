// Crowded Sky V7: Heft's look-hex-one.js (crowdedsky-wip-lab, build 46) with the V7 changes applied ahead of time
// (switches __noHexBox/__noHexDate/__noHexRing; black & white plates: public = white, private = black; debris on its own channel; floor dots on their own channel, fading with distance).
// Crowded Sky — whole look: HEX / ONE (the combined Hex direction; four layers from this one file).
//
// What it is: the original Hex page of type (look-hex.js, page 38) with the things the client picked out of its five
// variants, and nothing else. The page is still one lattice of character cells, 4 bits by 6, one 3x5 face never
// scaled on the page, a bit two device pixels; an object alone prints its catalogue number in hexadecimal across the
// free cells beside it, several objects in one cell print how many (F for fifteen or more); depth is digit count.
//
// Kept from Hex (38): the face, the lattice, the density, the count cells, the logarithmic height scale seen whole,
//   the blinking 00 of an object not yet launched, and that type never eases: it hops from cell to cell.
// Taken from Redact (42): one horizontal and one vertical one-bit rule that travel in from the screen edges and cross
//   at the inspected object; public told from private by a flat plate of one colour behind the digits; debris as a
//   broken stroke (loose bits of one row or one column of a cell); the time ring as a staircase of whole cells.
// Taken from Ledger (43): the small dotted ground. Here it is not a ruling of the sheet but a thing in the sky: single
//   bits at the crossings of a square grid lying in the equatorial plane of the world, projected with the real camera
//   and snapped to whole bits, so it foreshortens and slides as a floor does when the view turns or moves in. The
//   grid halves its spacing in whole steps as the view moves in, and drops alternate rows or columns in the distance
//   where they would crowd; a dot is on or off, never faded, and never prints within a cell of anything written.
// New here: public is a copper plate (every public object, at any depth; and every count cell that holds one);
//   the inspected object is only highlighted: a small framed box right at it holding its number at twice the page's
//   size, and the two rules; no record, no panes, no orbit track, no other lettering. While it is inspected the camera
//   turns slowly round it in one direction, so floor and type slide past in parallax. Four palettes, one table: each
//   page is exactly four flat values (ground, ink, dots, copper), nothing between.
//
// Lineage: every mechanic here is this project's own code (look-hex.js, look-hex-redact.js, look-hex-ledger.js).
// Studied for method only, through Hex (nothing copied): Emergence #72 and Entangled #245 from the client's reference
// set (two values and no midtone; tone as a count of marks); touchstones Ashley Zelinskie's Reverse Abstraction, Ryoji
// Ikeda's datamatics / test pattern, line-printer pictures, the hex dump, Jenny Holzer's Redaction Paintings.
(function () {
  'use strict';
  const Lab = window.CrowdedSkyLab;

  // ── the palettes: the only thing that differs between the four layers ──
  // ground, ink, dots, copper; and which of ground / ink the digits on copper take (always the dark one)
  const PALETTES = {
    'hex-one':          { ground: 0x000000, ink: 0xFFFFFF, dots: 0x0000FF, copper: (window.__bwSwap ? 0xFF0000 : 0xFFFFFF), onCopper: 'ground' },
    'hex-one-grey':     { ground: 0xD6D4CE, ink: 0x141414, dots: 0x56544F, copper: 0x141414, onCopper: 'ground' },
    'hex-one-mid':      { ground: 0x7A7A78, ink: 0x0E0E0E, dots: 0xD2D2CE, copper: 0x0E0E0E, onCopper: 'ground' },
    'hex-one-charcoal': { ground: 0x262626, ink: 0xEDEDED, dots: 0x666666, copper: 0xEDEDED, onCopper: 'ground' },
  };
  // what the bitmap holds: an index into the palette
  const GROUND = 0, INK = 1, DOT = 2, COPPER = 3, BEHIND = 8;   // + BEHIND: set behind the crowd (a cell that prints a count keeps it)

  // the things that are timed or sized by eye
  const RULE_IN = 0.6;          // seconds for the two rules to travel in from the edges (and out again)
  const DRIFT = 0.6;            // degrees a second the camera turns round the inspected object
  const LOCK_DRIFT = 1.1;       // degrees a second the view keeps turning once an object is chosen, before the approach
  const DRIFT_EASE = 2;         // seconds of ease at each end of the turn
  const DRIFT_TILT = 0.5;       // how much of the turn lifts the camera off the equatorial plane (radians of inclination of its arc)
  const GRID = 0.5;             // the floor's spacing seen whole, in Earth radii (about 54 device px)
  const DOT_MIN = 7.5;          // rows and columns of the floor never set closer than this many bits (after snapping: six)
  const DOT_LEVELS = 5;         // how many times a row or column may be halved before the floor gives out
  const PUBLIC_SHARE = 0.5;     // a count stands on copper when at least this share of the objects it counts are public (0: when any one is)
  const EDGE_VALUES = false;    // a small hex value at the screen-edge end of each rule (its row, its column): off; the client asked for just the lines

  // the face: sixteen glyphs, 3 wide by 5 high, rows from the top
  const FACE = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001',
    '111101111101111', '111101111001111', '111101111101101', '110101110101110', '111100100100111', '110101101101110', '111100111100111', '111100111100100'];
  const GLYN = FACE.map((s) => parseInt(s, 2));
  const GLY = `
    const int GLY[16] = int[16](${GLYN.join(', ')});
    int gbit(int v, int x, int y){ return (GLY[v] >> (14 - (y * 3 + x))) & 1; }`;
  // one integer hash, the same in the shaders and in the page (debris must break the same way in both)
  const HX = `
    uint hx(uint a, uint b){ uint h = (a * 0x9E3779B1u) ^ (b * 0x85EBCA6Bu + 0xC2B2AE35u); h ^= h >> 15; h *= 0x2C1B3C6Du; h ^= h >> 12; h *= 0x297A2D39u; h ^= h >> 15; return h; }`;
  const hx = (a, b) => { let h = (Math.imul(a, 0x9E3779B1) ^ ((Math.imul(b, 0x85EBCA6B) + 0xC2B2AE35) | 0)) >>> 0; h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D) >>> 0; h ^= h >>> 12; h = Math.imul(h, 0x297A2D39) >>> 0; h ^= h >>> 15; return h >>> 0; };
  // debris: from one hash, a row or a column of the glyph box and some of its bits (two or three of a row, three to
  // five of a column, sometimes with one bit missing between). Rectilinear: never a scatter.
  const CHIP = `
    int chip(uint h, int x, int y){
      bool col = (h & 1u) == 1u; int L = col ? 5 : 3, line = int((h >> 1) % uint(col ? 3 : 5)), i = col ? y : x, j = col ? x : y;
      if (j != line) return 0;
      int n = col ? 3 + int((h >> 5) % 3u) : 2 + int((h >> 5) & 1u), g = int((h >> 8) & 1u); if (n + g > L) g = 0;
      int span = n + g, s = int((h >> 10) % uint(L - span + 1)), gap = g == 1 ? s + 1 + int((h >> 14) % uint(span - 2)) : -1;
      return (i >= s && i < s + span && i != gap) ? 1 : 0;
    }`;
  const chip = (h, x, y) => { const col = (h & 1) === 1, L = col ? 5 : 3, line = (h >>> 1) % (col ? 3 : 5), i = col ? y : x, j = col ? x : y;
    if (j !== line) return 0;
    const n = col ? 3 + (h >>> 5) % 3 : 2 + ((h >>> 5) & 1); let g = (h >>> 8) & 1; if (n + g > L) g = 0;
    const span = n + g, s = (h >>> 10) % (L - span + 1), gap = g === 1 ? s + 1 + (h >>> 14) % (span - 2) : -1;
    return i >= s && i < s + span && i !== gap ? 1 : 0; };

  function look(name, PAL) {
    Lab.hideAll();
    const css = document.createElement('style');
    css.textContent = '#tl-date{display:none!important}#reticle::before{display:none!important}#reticle{display:none!important}canvas{image-rendering:pixelated}';
    document.head.appendChild(css);

    const D = Lab.u.dots, CW = 4, CH = 6, GEO = 6.6, LOW = 1.086;
    const DARK = PAL.onCopper === 'ink' ? INK : GROUND;
    const U = Lab.u[name] = {
      uView: { value: new THREE.Vector2() }, uBits: { value: new THREE.Vector2() }, uCells: { value: new THREE.Vector2() }, tCell: { value: null }, tMask: { value: null }, tBits: { value: null },
      uHeroP: { value: new THREE.Vector3(99, 99, 99) }, uShow: { value: 0 }, uTime: D.uTime,
      uPal: { value: [new THREE.Color(PAL.ground), new THREE.Color(PAL.ink), new THREE.Color(PAL.dots), new THREE.Color(PAL.copper)] },
      uDark: { value: DARK },                           // the digits on copper
      uShare: { value: PUBLIC_SHARE },
      uCountPlate: { value: 1 },                        // 1: a public count's plate has the same one-bit margin as a number's; 0: it fills its 4x6 cell only
      uRef: { value: 18 }, uZ: { value: [0.92, 1.0, 1.1, 1.22, 1.4] },   // depth: how far behind the plane of attention (as a ratio) an object loses each digit, the fifth first
      uWarp: { value: new THREE.Vector3(1, 0, 1) },     // the height scale (see WARP): how much of it is on, and its two constants
      uLow: { value: 3.5 },                             // seen whole, the low-orbit shell is drawn at this radius (Earth radii), so its crowd sets as about ninety columns of type
      uTum: { value: 0.22 },                            // debris re-breaks now and then (times a second, each on its own beat)
      // the floor
      uA: { value: new THREE.Vector4() }, uB: { value: new THREE.Vector4() }, uC: { value: new THREE.Vector4() }, uC2: { value: new THREE.Vector4() },
      uIVP: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() },
      uG: { value: GRID }, uMin: { value: DOT_MIN }, uMaxL: { value: DOT_LEVELS }, uExt: { value: 80 },
      uFloor: { value: 1 }, uUpper: { value: 0 }, uUpperZ: { value: GEO },   // the floor on / off; a second, sparser plane at the geostationary height (off: one plane reads as a floor, two as a mist)
      drift: { value: DRIFT }, edge: { value: EDGE_VALUES },
    };
    const ADD = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };
    const SET = { transparent: false, depthTest: false, depthWrite: false, blending: THREE.NoBlending };

    // depth is digit count: an object at or before the plane the view attends to may print its whole number; behind it, digit by digit, less
    const DEPTH = `uniform float uRef, uZ[5];
      float digitsAt(float z){ float r = z / uRef; return 5. - step(uZ[0], r) - step(uZ[1], r) - step(uZ[2], r) - step(uZ[3], r) - step(uZ[4], r); }`;
    // Seen whole, height above the Earth is drawn on a logarithmic scale (as altitude charts are): the low-orbit shell
    // stands at uLow radii, the geostationary belt stays where it is, everything between keeps its order. It is a scale
    // of the world, not of the screen, so a sphere stays a sphere. As the view moves in on one object the scale lets go.
    const WARP = `uniform vec3 uWarp;
      vec3 warp(vec3 p){ float r = length(p); if (r < .5 || r >= ${GEO.toFixed(1)}) return p; return p * mix(1., (uWarp.y + uWarp.z * log(r)) / r, uWarp.x); }`;
    const warpS = (r) => { const w = U.uWarp.value; return r < 0.5 || r >= GEO ? 1 : 1 + w.x * ((w.y + w.z * Math.log(r)) / r - 1); };

    // ── 1. the page is one lattice of character cells; every object is entered in the cell it falls in ──
    // per cell (sums, exact in half floats): r how many objects; a how many of them public; and, exact when there is
    // only one: g the low eleven bits of its catalogue number, b the rest of the number, its kind and the digits its depth allows
    const cellMat = new THREE.ShaderMaterial(Object.assign({ uniforms: Object.assign({}, D, U),
      vertexShader: Lab.KIT_VS + HX + DEPTH + WARP + `
        attribute float size, isDebris, oid; attribute vec3 color;
        uniform vec2 uView, uCells; uniform vec3 uHeroP; uniform float uShow;
        varying vec4 vCell;
        void main(){
          gl_PointSize = 1.; vCell = vec4(0.); gl_Position = vec4(2., 2., 2., 1.);
          if (uShow > .5 && distance(position, uHeroP) < .0005) return;                 // the inspected object is set in its box
          vec4 clip = projectionMatrix * modelViewMatrix * vec4(warp(position), 1.);
          if (clip.w < .02) return;
          vec2 win = (clip.xy / clip.w * .5 + .5) * uView;
          if (win.x < 0. || win.y < 0. || win.x >= uView.x || win.y >= uView.y) return;
          float kind = csKind(color, isDebris), id = oid > .5 ? oid : float(gl_VertexID) + 90000., nd = max(digitsAt(clip.w), 1.);
          if (kind > 2.5) { uint h0 = hx(uint(id), 1u); if (fract(uTime * .8 + float(h0 & 0xFFFFu) / 65536.) > .5) return; nd = min(nd, 2.); }   // not yet launched: it blinks
          vCell = vec4(1., mod(id, 2048.), floor(id / 2048.) + 64. * kind + 256. * nd, abs(kind - 1.) < .5 ? 1. : 0.);
          gl_Position = vec4((floor(win / vec2(${CW}., ${CH}.)) + .5) / uCells * 2. - 1., 0., 1.);
        }`,
      fragmentShader: 'varying vec4 vCell; void main(){ gl_FragColor = vCell; }' }, ADD));
    const cellScene = Lab.crowd(cellMat, { head: false });

    // ── 2. the page is set: one entry to a cell ──
    // A cell is 4 bits by 6: the glyph sits in its left three columns and lower five rows; the fourth column and the
    // top row are the space between entries. Empty: nothing. One object: a digit of its catalogue number (its own cell
    // holds the middle digit; free cells beside it take the digits either side, as far as there is room and depth
    // allows, never touching another entry). Private: plain digits. Public: the same digits in the dark value on a
    // copper plate that covers its run of cells and one bit more to the left and below, so every digit has a one-bit
    // margin all round (4n + 1 bits by 7); the extra bits fall in the neighbours' spaces and never cover ink. Several
    // objects: how many, as one hex digit, F for fifteen or more; if any of them is public the count stands on copper
    // too, and neighbouring plates join. A lone piece of debris is a broken stroke. Not yet launched: 00, blinking.
    // Cells the page keeps clear (tMask: 1 clear; 2 clear but for counts, where the time ring passes behind the crowd)
    // print nothing, and numbers stop short of them.
    const typeMat = new THREE.ShaderMaterial(Object.assign({ uniforms: U, vertexShader: Lab.QUAD_VS,
      fragmentShader: GLY + HX + CHIP + `
        uniform sampler2D tCell, tMask; uniform vec2 uCells; uniform float uTime, uTum, uShare; uniform int uDark, uCountPlate;
        bool inC(ivec2 c){ return c.x >= 0 && c.y >= 0 && c.x < int(uCells.x) && c.y < int(uCells.y); }
        int cnt(vec4 t){ return int(t.r + .5); }
        int idOf(vec4 t){ return int(t.g + .5) + 2048 * (int(t.b + .5) & 63); }
        int kindOf(vec4 t){ return (int(t.b + .5) >> 6) & 3; }
        int digOf(vec4 t){ return int(t.b + .5) >> 8; }
        bool kept(ivec2 c){ return inC(c) && texelFetch(tMask, c, 0).r > 0.; }
        vec4 cellAt(ivec2 c){ if (!inC(c)) return vec4(0.); vec4 t = texelFetch(tCell, c, 0); int m = int(texelFetch(tMask, c, 0).r * 255. + .5);
          return (m == 1 || (m == 2 && t.r < 1.5)) ? vec4(0.) : t; }
        ivec2 digit(vec4 t, int place){ int k = kindOf(t); return ivec2(k == ${window.__bwSwap ? 0 : 1} ? 2 : ((k == 1 && ${window.__bwSwap ? 1 : 0} == 1 && ${window.__pubPlate ? 1 : 0} == 1) ? 6 : 1), (k == 3 || idOf(t) >= 90000) ? 0 : (idOf(t) >> (4 * place)) & 15); }
        // what a cell prints: x = 0 nothing, 1 a plain digit, 2 a digit on copper, 3 a count, 4 a count that includes a public object, 5 debris;
        // y = the digit (for 5, the object's number)
        ivec2 entry(ivec2 c){
          vec4 me = cellAt(c); int n = cnt(me);
          if (n >= 2) return ivec2((me.a > max(.5, uShare * me.r - .01)) != ${window.__bwSwap ? "true" : "false"} ? 4 : 3, min(n, 15));
          if (n == 1) { if (kindOf(me) == 2) return ivec2(5, idOf(me)); return digit(me, 2); }
          if (kept(c)) return ivec2(0);
          int dl = 9, dr = 9; vec4 tl = vec4(0.), tr = vec4(0.);
          for (int k = 1; k <= 4; k++) { ivec2 q = c - ivec2(k, 0); vec4 t = cellAt(q); if (cnt(t) > 0 || kept(q)) { dl = k; tl = t; break; } }
          for (int k = 1; k <= 4; k++) { ivec2 q = c + ivec2(k, 0); vec4 t = cellAt(q); if (cnt(t) > 0 || kept(q)) { dr = k; tr = t; break; } }
          if (dl <= 2 && cnt(tl) == 1 && kindOf(tl) != 2 && dl <= (digOf(tl) + 1) / 2 - 1 && dl + 1 < dr) return digit(tl, 2 - dl);
          if (dr <= 2 && cnt(tr) == 1 && kindOf(tr) != 2 && dr <= digOf(tr) / 2 && dr + 1 < dl) return digit(tr, 2 + dr);
          return ivec2(0);
        }
        int pkind(ivec2 q){ int t = entry(q).x; return t == 6 ? 6 : t == 2 ? 2 : ((t == 4 && uCountPlate == 1) ? 4 : 0); }
        bool plate(ivec2 c){ int t = entry(c).x; return t == 6 || t == 2 || (t == 4 && uCountPlate == 1); }   // a plate that reaches one bit beyond its cell
        void main(){
          ivec2 p = ivec2(gl_FragCoord.xy), c = ivec2(p.x / ${CW}, p.y / ${CH}), l = p - c * ivec2(${CW}, ${CH});
          ivec2 e = entry(c); int v = 0; bool gx = l.x == 3, gy = l.y == 5;
          if (!gx && !gy) {
            int y = 4 - l.y;
            if (e.x == 6) v = gbit(e.y, l.x, y) == 1 ? uDark : 5; else if (e.x == 2 || e.x == 4) v = gbit(e.y, l.x, y) == 1 ? ((e.x == 2 && ${window.__bwSwap ? 1 : 0} == 1) ? 1 : (e.x == 4 && ${window.__bwSwap ? 1 : 0} == 1) ? 4 : uDark) : ((e.x == 4 && ${window.__bwSwap ? 1 : 0} == 1) ? ${COPPER} : ${COPPER});   // 7.3: an all-commercial crowd is a black plate with its count cut through, like a single commercial number
            else if (e.x == 5) { int tum = int(floor(uTime * uTum + fract(float(e.y) * .61803))); v = chip(hx(uint(e.y), 77u + uint(tum)), l.x, y) * 2; /*__debrisChan*/ }
            else if (e.x > 0) v = gbit(e.y, l.x, y);
          } else {                                                           // between entries: only copper reaches here
            int pk = (e.x == 2 || e.x == 4 || e.x == 6) ? e.x : 0;                         // which plate reaches here (V6: crowd plates keep their own tone)
            if (gx && pk == 0) pk = pkind(c + ivec2(1, 0));
            if (gy && pk == 0) pk = pkind(c + ivec2(0, 1));
            if (gx && gy && pk == 0) pk = pkind(c + ivec2(1, 1));
            v = pk == 0 ? 0 : pk == 6 ? 5 : ((pk == 4 && ${window.__bwSwap ? 1 : 0} == 1) ? 4 : ${COPPER});
            // 7.2: a thin black line between neighbouring entries, so a crowd reads as separate numbers instead of one mass;
            // only the digits of one number, on one plate, still run together
            if (${window.__bwSwap && !window.__noSepLines ? 1 : 0} == 1) {
              int ex = gx ? entry(c + ivec2(1, 0)).x : 0, ey = gy ? entry(c + ivec2(0, 1)).x : 0, ed = (gx && gy) ? entry(c + ivec2(1, 1)).x : 0;
              bool run = (e.x == 2 || e.x == 6) && e.x == ex;
              bool sx = gx && e.x > 0 && ex > 0 && !run, sy = gy && e.x > 0 && ey > 0, sd = gx && gy && (int(e.x > 0) + int(ex > 0) + int(ey > 0) + int(ed > 0)) >= 2 && !(run && ey == 0 && ed == 0);
              if (sx || sy || sd) v = ${COPPER};
            }
          }
          gl_FragColor = vec4(float(v) / 255., 0., 0., 1.);
        }` }, SET));

    // ── 3. set matter: rectangles and glyphs placed in whole bits from the page (ring, date, box, rules) ──
    const INK_VS = `attribute vec3 g; uniform vec2 uBits; varying vec3 vG; varying float vInk;
      void main(){ vG = g; vInk = position.z; gl_Position = vec4(position.xy / uBits * 2. - 1., 0., 1.); }`;
    const INK_FS = GLY + `varying vec3 vG; varying float vInk; uniform sampler2D tCell;
      void main(){ float ink = floor(vInk + .5);
        if (ink > 7.5) { ink -= 8.; if (texelFetch(tCell, ivec2(gl_FragCoord.xy) / ivec2(${CW}, ${CH}), 0).r > 1.5) discard; }   // set behind the crowd: a cell that prints a count keeps it
        if (vG.z > -.5) { ivec2 q = ivec2(floor(vG.xy)); if (gbit(int(vG.z + .5), clamp(q.x, 0, 2), clamp(q.y, 0, 4)) == 0) discard; }
        gl_FragColor = vec4(ink / 255., 0., 0., 1.); }`;
    function Ink(max) {
      const pos = new Float32Array(max * 18), gg = new Float32Array(max * 18), geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('g', new THREE.BufferAttribute(gg, 3));
      const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial(Object.assign({ uniforms: { uBits: U.uBits, tCell: U.tCell }, vertexShader: INK_VS, fragmentShader: INK_FS, side: THREE.DoubleSide }, SET)));
      mesh.frustumCulled = false; const sc = new THREE.Scene(); sc.add(mesh);
      let n = 0;
      const quad = (x, y, w, h, ink, id, gw, gh) => { if (n >= max || w <= 0 || h <= 0) return; const o = n++ * 18, X = [x, x + w, x + w, x, x + w, x], Y = [y, y, y + h, y, y + h, y + h], GX = [0, gw, gw, 0, gw, 0], GY = [gh, gh, 0, gh, 0, 0];
        for (let v = 0; v < 6; v++) { pos[o + v * 3] = X[v]; pos[o + v * 3 + 1] = Y[v]; pos[o + v * 3 + 2] = ink; gg[o + v * 3] = GX[v]; gg[o + v * 3 + 1] = GY[v]; gg[o + v * 3 + 2] = id; } };
      return { scene: sc,
        begin() { n = 0; },
        rect(x, y, w, h, ink) { quad(x, y, w, h, ink, -1, 0, 0); },
        glyph(x, y, v, ink, k) { k = k || 1; quad(x, y, 3 * k, 5 * k, ink, v, 3, 5); },                 // the face at k bits to a bit
        hex(x, y, value, digits, ink, k) { k = k || 1; for (let i = 0; i < digits; i++) this.glyph(x + i * CW * k, y, Math.floor(value / Math.pow(16, digits - 1 - i)) % 16, ink, k); },
        end() { geo.attributes.position.needsUpdate = true; geo.attributes.g.needsUpdate = true; geo.setDrawRange(0, n * 6); } };
    }
    const ringInk = Ink(9000), plate = Ink(900);

    // ── 4. the floor: single bits at the crossings of a square grid lying in the equatorial plane ──
    // For each bit of the page: where does its ray meet the plane; which crossing of the grid is nearest; and does that
    // crossing, projected with the same camera and snapped to whole bits, fall on this bit? So a dot is one whole bit
    // and moves in whole bits. In the distance rows and columns are dropped, alternate ones first, each on its own
    // account (a row goes when rows would set closer than uMin bits, a column likewise), and what a crossing keeps is
    // decided at the crossing itself, so it does not flicker. A dot gives way to anything written within a cell of it.
    const floorMat = new THREE.ShaderMaterial(Object.assign({ uniforms: U, vertexShader: Lab.QUAD_VS,
      fragmentShader: `
        uniform sampler2D tBits; uniform vec2 uView, uBits; uniform vec4 uA, uB, uC, uC2; uniform mat4 uIVP; uniform vec3 uCam;
        uniform float uG, uMin, uMaxL, uExt, uFloor, uUpper, uUpperZ;
        vec3 win(vec2 q, vec4 C){ vec4 k = uA * q.x + uB * q.y + C; return vec3((k.xy / k.w * .5 + .5) * uView, k.w); }
        // how many times rows (y) and columns (x) are halved at q
        vec2 thin(vec2 q, vec4 C, float G){
          vec3 o = win(q, C), u = win(q + vec2(G, 0.), C), v = win(q + vec2(0., G), C);
          if (o.z < .05 || u.z < .05 || v.z < .05) return vec2(99.);
          vec2 X = u.xy - o.xy, Y = v.xy - o.xy; float ar = abs(X.x * Y.y - X.y * Y.x);
          vec2 sep = vec2(ar / max(length(Y), 1e-6), ar / max(length(X), 1e-6));           // how far apart neighbouring columns, neighbouring rows, set on the page
          return max(vec2(0.), ceil(log2(uMin / max(sep, vec2(1e-6)))));
        }
        bool dotOn(vec2 frag, vec3 d, vec4 C, float zP, float G){
          float t = (zP - uCam.z) / d.z; if (!(t > 0. && t < 1.)) return false;
          vec2 P = uCam.xy + d.xy * t; if (dot(P, P) > uExt * uExt) return false;
          vec2 e0 = thin(P, C, G); if (max(e0.x, e0.y) > uMaxL + 1.) return false;
          for (int i = 0; i < 4; i++) {
            vec2 e = e0 - vec2(float(i & 1), float(i >> 1)); if (e.x < 0. || e.y < 0.) continue;
            vec2 st = G * exp2(e), q = floor(P / st + .5) * st;
            vec3 w = win(q, C); if (w.z < .05 || any(notEqual(floor(w.xy), frag))) continue;
            vec2 eq = thin(q, C, G); if (max(eq.x, eq.y) > uMaxL) continue;
            vec2 n = floor(q / G + .5);
            if (mod(n.x, exp2(eq.x)) == 0. && mod(n.y, exp2(eq.y)) == 0.) return true;
          }
          return false;
        }
        void main(){
          ivec2 p = ivec2(gl_FragCoord.xy); int v = int(texelFetch(tBits, p, 0).r * 255. + .5);
          if (v == 0 && uFloor > .5) {
            vec2 frag = floor(gl_FragCoord.xy), ndc = (frag + .5) / uView * 2. - 1.;
            vec4 f = uIVP * vec4(ndc, 1., 1.); vec3 d = f.xyz / f.w - uCam;
            bool on = dotOn(frag, d, uC, 0., uG);
            if (!on && uUpper > .5) on = dotOn(frag, d, uC2, uUpperZ, uG * 2.);
            if (on) {                                                        // nothing written within a cell of it?
              ivec2 c = ivec2(p.x / ${CW}, p.y / ${CH}), lo = max((c - 1) * ivec2(${CW}, ${CH}), ivec2(0)), hi = min((c + 2) * ivec2(${CW}, ${CH}), ivec2(uBits));
              for (int y = lo.y; y < hi.y && on; y++) for (int x = lo.x; x < hi.x; x++) if (texelFetch(tBits, ivec2(x, y), 0).r > 0.) { on = false; break; }
              if (on) { float tz = -uCam.z / d.z; vec2 Pz = uCam.xy + d.xy * tz; float fade = 1. - smoothstep(.3 * uExt, .95 * uExt, length(Pz)); fade *= 1. - smoothstep(.55, .95, tz); if (fade > .04) v = 16 + int(fade * 15. + .5); }
            }
          }
          gl_FragColor = vec4(float(v) / 255., 0., 0., 1.);
        }` }, SET));

    // ── 5. the bitmap shown: four flat values and nothing between ──
    const show = new THREE.ShaderMaterial({ uniforms: { tPage: { value: null }, uS: { value: 2 }, uPal: U.uPal }, vertexShader: Lab.QUAD_VS, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D tPage; uniform float uS; uniform vec3 uPal[4];
        void main(){ int v = int(texelFetch(tPage, ivec2(floor(gl_FragCoord.xy / uS)), 0).r * 255. + .5); gl_FragColor = vec4(v >= 16 ? vec3(0., 0., .06 + .14 * float(v - 16) / 15.) : v == 6 ? vec3(0., .5, 1.) : v == 5 ? vec3(.5, 0., 0.) : v == 4 ? vec3(0., 1., 0.) : uPal[clamp(v, 0, 3)], 1.); }` });

    let S_ = 2, VW = 0, VH = 0, BW = 0, BH = 0, DW = 0, DH = 0, bits = null, page = null, cells = null, mask = null, maskTex = null;
    function build(s) {
      [bits, page, cells, maskTex].forEach((t) => t && t.dispose());
      S_ = Math.max(1, Math.round(s.y / 900)); VW = s.x / S_; VH = s.y / S_;   // one scale for the face: two device pixels to a bit on the 2880 x 1800 screen
      BW = Math.ceil(VW); BH = Math.ceil(VH); DW = Math.ceil(BW / CW); DH = Math.ceil(BH / CH);
      const byte = () => new THREE.WebGLRenderTarget(BW, BH, { format: THREE.RGBAFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false });
      bits = byte(); page = byte();
      cells = Lab.target(DW, DH, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      mask = new Uint8Array(DW * DH * 4); maskTex = new THREE.DataTexture(mask, DW, DH, THREE.RGBAFormat); maskTex.minFilter = maskTex.magFilter = THREE.NearestFilter; maskTex.generateMipmaps = false;
      U.uView.value.set(VW, VH); U.uBits.value.set(BW, BH); U.uCells.value.set(DW, DH); show.uniforms.uS.value = S_;
      U.tCell.value = cells.texture; U.tMask.value = maskTex; U.tBits.value = bits.texture;
    }
    build(Lab.size); Lab.resize.push(build);
    // cells the page keeps clear: 1 clear; 2 clear but for counts
    const keep = (cx, cy, v) => { if (cx < 0 || cy < 0 || cx >= DW || cy >= DH) return; const i = (cy * DW + cx) * 4; if (mask[i] !== 1) mask[i] = v; };
    const keepBlock = (cx, cy, w, h, v) => { for (let y = cy; y < cy + h; y++) for (let x = cx; x < cx + w; x++) keep(x, y, v); };

    // ── the years on the ring ──
    const RING = Lab.u.ring.RING, RN = 1200;
    const ringAt = (f, r, out, o) => { const u = -Math.PI / 2 + 2 * Math.PI * f; out[o] = r * Math.cos(u); out[o + 1] = 0; out[o + 2] = r * Math.sin(u); };
    let years = [], builtEnd = 0;
    function divisions() {
      builtEnd = SIM_END_MS; years = [];
      const y0 = new Date(SIM_START_MS).getUTCFullYear() + 1, y1 = new Date(SIM_END_MS).getUTCFullYear();
      for (let y = y0; y <= y1; y++) { const f = simTimeToTlFrac(Date.UTC(y, 0, 1)); if (f > 0 && f < 1) years.push({ f, year: y, pr: y % 16 === 0 ? 0 : y % 8 === 0 ? 1 : y % 4 === 0 ? 2 : y % 2 === 0 ? 3 : 4 }); }
      years.sort((a, b) => a.pr - b.pr || a.year - b.year);
    }

    // ── the page side: one projection for everything written from the page, in the same frame as the type ──
    const vp = new THREE.Matrix4(), inv = new THREE.Matrix4(), rot = new THREE.Matrix4(), v4 = new THREE.Vector4(), tmp = [0, 0, 0];
    const proj = (x, y, z) => { v4.set(x, y, z, 1).applyMatrix4(vp); return v4.w < 0.02 ? null : [(v4.x / v4.w * 0.5 + 0.5) * VW, (v4.y / v4.w * 0.5 + 0.5) * VH, v4.w]; };

    // ── the camera turns slowly round the inspected object ──
    // Her INSPECT state holds the camera still (it only finishes settling on the place she chose). Here, once she has
    // run her frame, the camera is put where she would have it, turned by an angle about the object: constant, slow,
    // in one direction, eased at both ends, always looking at the object, no roll, no change of distance. Her own
    // goal (camPos) is handed the turned position each frame, so her easing does nothing while this runs, and when she
    // starts her zoom-out she eases away from exactly where the camera stands: no jump. The turn has stopped by then.
    const dr = { obj: null, hers: new THREE.Vector3(), goal: new THREE.Vector3(), pivot: new THREE.Vector3(), axis: new THREE.Vector3(), th: 0, ms: 0, off: new THREE.Vector3() };
    const lk = { obj: null, ms: 0, up: new THREE.Vector3(0, 1, 0) };
    Lab.frame.push(() => {
      const mv = Lab.u.view;
      // an object has been chosen but the approach has not begun: her camera stands still and the sky is frozen. The
      // view keeps turning a little about the upright axis, as the sky did a moment before; her approach then eases
      // away from wherever the camera stands, so nothing jumps.
      if (state === S.LOCK && currentTarget && !(mv && mv.manual)) {
        if (lk.obj !== currentTarget) { lk.obj = currentTarget; lk.ms = stateMs; }
        const k = Math.min(1, stateMs / 700), d = LOCK_DRIFT * Math.PI / 180 * k * k * (3 - 2 * k) * Math.max(0, stateMs - lk.ms) / 1000; lk.ms = stateMs;
        camera.position.applyAxisAngle(lk.up, d); camera.lookAt(camLookC);
      } else if (state !== S.LOCK) lk.obj = null;
      if (state !== S.INSPECT || !currentTarget || (mv && mv.manual)) { dr.obj = null; return; }
      if (dr.obj !== currentTarget) {
        dr.obj = currentTarget; dr.th = 0; dr.ms = stateMs;
        dr.hers.copy(camera.position); dr.goal.copy(camPos); dr.pivot.copy(camLook);
        // the arc: mostly round the pole (eastward, the way most of the sky travels), inclined so the camera lifts off the floor rather than sinking into it
        const v = dr.goal.clone().sub(dr.pivot).normalize(), pole = new THREE.Vector3(0, 0, 1).applyEuler(scene.rotation);
        let n = pole.clone().addScaledVector(v, -pole.dot(v)); if (n.length() < 0.15) n = new THREE.Vector3(0, 1, 0).addScaledVector(v, -v.y); n.normalize();
        const t = new THREE.Vector3().crossVectors(v, n), a = Math.cos(DRIFT_TILT), b = Math.sin(DRIFT_TILT);
        const lift = (s) => { const ax = n.clone().multiplyScalar(a).addScaledVector(t, s * b).normalize(), o = dr.goal.clone().sub(dr.pivot).applyAxisAngle(ax, 0.2); return Math.abs(o.add(dr.pivot).dot(pole)); };
        const s = lift(1) >= lift(-1) ? 1 : -1;
        dr.axis.copy(n).multiplyScalar(a).addScaledVector(t, s * b).normalize();
      }
      const ms = stateMs, T = inspectDur / 1000, t = ms / 1000, sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
      dr.th += U.drift.value * Math.PI / 180 * sm(t / DRIFT_EASE) * sm((T - t) / DRIFT_EASE) * Math.max(0, ms - dr.ms) / 1000; dr.ms = ms;
      dr.hers.lerp(dr.goal, LERP * 0.25);                                    // what her frame would have done
      dr.off.copy(dr.hers).sub(dr.pivot).applyAxisAngle(dr.axis, dr.th);
      camera.position.copy(dr.pivot).add(dr.off); camPos.copy(camera.position); camera.lookAt(camLookC);
    });

    let hero = null, ruleK = 0, level = 0;

    Lab.paint = function (target, dt, time) {
      scene.children.forEach((c) => { if (c.isPoints && c.visible && c.material && c.material.uniforms !== D && Lab.dotObjs.indexOf(c) < 0) c.visible = false; });   // her warm highlight point on the chosen object
      camera.updateMatrixWorld(); rot.makeRotationFromEuler(scene.rotation);
      vp.multiplyMatrices(camera.projectionMatrix, inv.copy(camera.matrixWorld).invert()).multiply(rot);
      const tgt = currentTarget && currentTarget.pos ? currentTarget : null;
      const held = !!tgt && (state === S.LOCK || state === S.ZOOM_IN || state === S.INSPECT);
      if (tgt !== hero) { hero = tgt; ruleK = 0; }
      ruleK = Math.min(1, Math.max(0, ruleK + (held ? dt : -dt) / RULE_IN));   // the rules travel in when the object is chosen, and out when the view leaves
      const shown = !!tgt && (held || ruleK > 0);
      const ref = Math.max(0.2, camera.position.distanceTo(camLookC));
      U.uRef.value = ref * (1 + 0.2 * D.uHeroK.value);                        // moved in on one object, attention reaches a little past it
      const far = Math.min(1, Math.max(0, (camera.position.length() - 11) / 4)), wb = (GEO - U.uLow.value) / Math.log(GEO / LOW);
      U.uWarp.value.set(far * far * (3 - 2 * far), U.uLow.value - wb * Math.log(LOW), wb);
      U.uShow.value = shown ? 1 : 0; if (shown) U.uHeroP.value.set(tgt.pos[0], tgt.pos[1], tgt.pos[2]);

      // the floor: its spacing halves in whole steps as the view moves in (with a little slack, so it does not chatter)
      const want = Math.log2(18 / ref); if (Math.abs(want - level) > 0.62) level = Math.round(want);
      level = Math.max(0, Math.min(5, level)); U.uG.value = GRID / Math.pow(2, level);
      const e = vp.elements;
      U.uA.value.set(e[0], e[1], e[2], e[3]); U.uB.value.set(e[4], e[5], e[6], e[7]); U.uC.value.set(e[12], e[13], e[14], e[15]);
      const uz = U.uUpperZ.value; U.uC2.value.set(e[12] + e[8] * uz, e[13] + e[9] * uz, e[14] + e[10] * uz, e[15] + e[11] * uz);
      U.uIVP.value.copy(vp).invert(); U.uCam.value.copy(camera.position).applyMatrix4(inv.copy(rot).invert());

      mask.fill(0);

      // ── the time ring, as the first Hex drew it: one line a single bit wide along its path, whole where time has
      // passed and dotted where it has not, a tick for each year standing outward and the round years lettered in hex,
      // the present a solid cell. The half beyond the Earth passes behind the crowd. And while an object is held, its
      // own orbit: a dotted line through it, in its own plane. ──
      if (builtEnd !== SIM_END_MS) divisions();
      const now = Math.min(1, Math.max(0, tlFrac));
      ringInk.begin();
      const pc = proj(0, 0, 0), w0 = pc ? pc[2] : 1e9;
      let run = 0;
      const stroke = (pt, n, dash, solidTo) => {                            // pt(i) gives [x, y, w, f] in bits, or null; one bit at a time, never doubled
        let ax = 0, ay = 0, have = false, lx = -1e9, ly = -1e9;
        for (let i = 0; i <= n; i++) {
          const p = pt(i); if (!p) { have = false; continue; }
          const bx = Math.floor(p[0]), by = Math.floor(p[1]);
          if (!have || Math.abs(bx - ax) + Math.abs(by - ay) > 3000) { ax = bx; ay = by; have = true; continue; }
          const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay)), ink = INK + (p[2] > w0 ? BEHIND : 0), solid = p[3] <= solidTo;
          for (let k = 1; k <= steps; k++) {
            const x = ax + Math.round((bx - ax) * k / steps), y = ay + Math.round((by - ay) * k / steps);
            if (x === lx && y === ly) continue; lx = x; ly = y; run++;
            if (x < 0 || y < 0 || x >= BW || y >= BH) continue;
            if (!solid && run % dash) continue;
            keep(Math.floor(x / CW), Math.floor(y / CH), ink > INK ? 2 : 1); ringInk.rect(x, y, 1, 1, ink);
          }
          ax = bx; ay = by;
        }
      };
      if (!window.__noHexRing) { stroke((i) => { const f = i / RN; ringAt(f, RING, tmp, 0); const p = proj(tmp[0], tmp[1], tmp[2]); return p ? [p[0], p[1], p[2], f] : null; }, RN, 3, now);
      // the year ticks, standing outward from the line, and the years lettered where there is room, the round ones first
      const labels = [];
      if (pc) for (const t of years) {
        ringAt(t.f, RING, tmp, 0); const p = proj(tmp[0], tmp[1], tmp[2]); ringAt(t.f + 0.002, RING, tmp, 0); const q = proj(tmp[0], tmp[1], tmp[2]);
        if (!p || !q || p[0] < -20 || p[1] < -20 || p[0] > VW + 20 || p[1] > VH + 20) continue;
        let nx = -(q[1] - p[1]), ny = q[0] - p[0]; if (nx * (p[0] - pc[0]) + ny * (p[1] - pc[1]) < 0) { nx = -nx; ny = -ny; }
        const x0 = Math.floor(p[0]), y0 = Math.floor(p[1]), L = t.pr === 0 ? 7 : t.pr === 1 ? 5 : t.pr === 2 ? 4 : 2, ink = INK + (p[2] > w0 ? BEHIND : 0);
        if (Math.abs(nx) > Math.abs(ny)) { const sx = nx > 0 ? 1 : -1; ringInk.rect(sx > 0 ? x0 + 1 : x0 - L, y0, L, 1, ink);
          labels.push({ x: CW * (sx > 0 ? Math.ceil((x0 + L + 2) / CW) : Math.floor((x0 - L - 1 - 11) / CW)), y: CH * Math.round((y0 - 2) / CH), t, px: p[0], py: p[1], ink });
        } else { const sy = ny > 0 ? 1 : -1; ringInk.rect(x0, sy > 0 ? y0 + 1 : y0 - L, 1, L, ink);
          labels.push({ x: CW * Math.round((x0 - 5) / CW), y: CH * (sy > 0 ? Math.ceil((y0 + L + 2) / CH) : Math.floor((y0 - L - 1 - 5) / CH)), t, px: p[0], py: p[1], ink }); }
      }
      labels.forEach((l, i) => { const nb = labels[i + 1] || labels[i - 1]; l.gap = nb ? Math.hypot(nb.px - l.px, nb.py - l.py) : 99; });
      const placed = [];
      labels.filter((l) => l.t.pr < 3 || l.gap > 40).sort((a, b) => a.t.pr - b.t.pr || a.t.year - b.t.year).forEach((l) => {
        for (const o of placed) if (l.x < o.x + 11 + 4 && o.x < l.x + 11 + 4 && l.y < o.y + 5 + 3 && o.y < l.y + 5 + 3) return;
        if (l.x < 0 || l.y < 0 || l.x > BW - 12 || l.y > BH - 6) return;
        placed.push(l); keepBlock(Math.floor(l.x / CW), Math.floor(l.y / CH), 3, 1, l.ink > INK ? 2 : 1); ringInk.hex(l.x, l.y, l.t.year, 3, l.ink);
      });
      // the present: a solid cell on the ring
      ringAt(now, RING, tmp, 0); const hp = proj(tmp[0], tmp[1], tmp[2]), hcx = hp ? Math.floor(hp[0] / CW) : -99, hcy = hp ? Math.floor(hp[1] / CH) : -99;
      if (hp) { keepBlock(hcx - 1, hcy - 1, 3, 3, 1); ringInk.rect(hcx * CW - 1, hcy * CH - 1, 5, 7, INK); }
      } // the held object's orbit
      if (shown && !tgt.isProjected) {
        const q = tgt.pos, r = Math.hypot(q[0], q[1], q[2]), si = Math.sin(tgt.inc || 0), hx_ = si * Math.sin(tgt.raan || 0), hy_ = -si * Math.cos(tgt.raan || 0), hz_ = Math.cos(tgt.inc || 0);
        const e1 = [q[0] / r, q[1] / r, q[2] / r]; let e2 = [hy_ * e1[2] - hz_ * e1[1], hz_ * e1[0] - hx_ * e1[2], hx_ * e1[1] - hy_ * e1[0]];
        const l2 = Math.hypot(e2[0], e2[1], e2[2]);
        if (l2 > 0.1) { e2 = e2.map((v) => v / l2); const rr = r * warpS(r), ON = 720;
          run = 0;
          stroke((i) => { const a = 2 * Math.PI * i / ON, c = Math.cos(a) * rr, d = Math.sin(a) * rr, p = proj(c * e1[0] + d * e2[0], c * e1[1] + d * e2[1], c * e1[2] + d * e2[2]); return p ? [p[0], p[1], p[2], 1] : null; }, ON, 4, -1); }
      }
      ringInk.end();

      plate.begin();
      // the date, small, in the face: year, month, day, in hex
      const sd = new Date(simTime), dcx = Math.floor((VW / 2 - 18) / CW), dcy = 2;
      if (!window.__noHexDate) { keepBlock(dcx - 1, dcy - 1, 11, 3, 1);
      plate.hex(dcx * CW, dcy * CH, sd.getUTCFullYear(), 3, INK); plate.hex((dcx + 4) * CW, dcy * CH, sd.getUTCMonth() + 1, 2, INK); plate.hex((dcx + 7) * CW, dcy * CH, sd.getUTCDate(), 2, INK); }

      // ── the held object: just highlighted. A small box right at it: a one-bit frame, the ground inside, its number
      // at twice the page's size (a public object's box is filled, its number dark). The lines do not cross at the
      // box. As they first appeared in Redact: a level rule under the box, right across the screen; a spine that
      // drops from that rule to the foot of the screen, standing a little to the left of the box; and a rule up the
      // left margin with a small bracket where the level rule meets it. They travel in from the foot and from the
      // left edge in whole bits when an object is chosen, and travel out again when the view leaves. ──
      let hw = null;
      if (shown) { const q = tgt.pos, k = warpS(Math.hypot(q[0], q[1], q[2])); hw = proj(q[0] * k, q[1] * k, q[2] * k); }
      if (hw && !window.__noHexBox) {
        const o = tgt, kind = o.isProjected ? 3 : o.type === 2 ? 2 : o.type === 1 ? 1 : 0, id = o.norad || 0;
        const hx0 = Math.max(12, Math.min(DW - 8, Math.floor(hw[0] / CW))), hy0 = Math.max(4, Math.min(DH - 4, Math.floor(hw[1] / CH)));   // its cell on the page
        const W = 44, H = 16, L = (hx0 - 5) * CW, B = (hy0 - 1) * CH;
        const UY = B - 4, SX = L - 7, MX = 6 * CW + 1;                       // the level rule, the spine, the margin rule
        const hy = ruleK >= 1 ? UY : Math.floor(ruleK * UY), mx = ruleK >= 1 ? MX : Math.floor(ruleK * MX);
        if (ruleK > 0) {
          keepBlock(0, Math.floor(hy / CH), DW, 1, 1); keepBlock(Math.floor(mx / CW), 0, 1, DH, 1); keepBlock(Math.floor(SX / CW), 0, 1, Math.floor(hy / CH) + 1, 1);
          plate.rect(0, hy, BW, 1, INK); plate.rect(mx, 0, 1, BH, INK); plate.rect(SX, 0, 1, hy, INK);
          if (ruleK >= 1) { keepBlock(2, Math.floor(hy / CH), 3, 5, 1); plate.rect(2 * CW + 1, hy + 1, 1, 3 * CH + 2, INK); plate.rect(2 * CW + 1, hy + 3 * CH + 2, 2 * CW, 1, INK); }
        }
        keepBlock(hx0 - 6, hy0 - 2, 13, 5, 1);                               // the box has its cells, and one more all round, to itself
        plate.rect(L, B, W, H, INK); plate.rect(L + 1, B + 1, W - 2, H - 2, kind === 1 ? COPPER : GROUND);
        const nx = L + 3, ny = B + 3;
        if (kind === 1) plate.hex(nx, ny, id, 5, DARK, 2);
        else if (kind === 0) plate.hex(nx, ny, id, 5, INK, 2);
        else if (kind === 3) { if ((time * 0.8) % 1 < 0.5) plate.hex(nx + 3 * CW, ny, 0, 2, INK, 2); }
        else for (let k = 0; k < 5; k++) { const h = hx(id, 5000 + k + 64 * Math.floor(time * 0.05 + (hx(id, 900 + k) & 255) / 256));   // debris has no number: five broken strokes, each re-breaking on its own slow beat
          for (let i = 0; i < 15; i++) if (chip(h, i % 3, Math.floor(i / 3))) plate.rect(nx + k * 2 * CW + (i % 3) * 2, ny + (4 - Math.floor(i / 3)) * 2, 2, 2, INK); }
      }
      plate.end();
      maskTex.needsUpdate = true;

      // draw: the entries; the page of type; the ring and the box and rules; the floor in what is left; then the bitmap to the screen
      const auto = renderer.autoClear;
      Lab.draw(cellScene, cells); Lab.pass(typeMat, bits);
      renderer.autoClear = false; renderer.setRenderTarget(bits); Lab.call(ringInk.scene, camera); Lab.call(plate.scene, camera);
      renderer.autoClear = true; Lab.pass(floorMat, page); show.uniforms.tPage.value = page.texture; Lab.pass(show, target);
      renderer.autoClear = auto;
    };
  }

  Object.keys(PALETTES).forEach((name) => { Lab.layers[name] = function () { look(name, PALETTES[name]); }; });
})();
