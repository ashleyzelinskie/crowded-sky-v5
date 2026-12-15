# Crowded Sky — V7 (work in progress)

Final 14 Nov 2026. Black & white version, built on V6. Live at /crowded-sky/autonomous-v7, companion at /crowded-sky/companion-v7.

Open: `crowded-sky/autonomous-v7.html`

**Behaviour** is v5's, unchanged. Only the look changes.

## The look
- One palette: a near-black ground, white, greys and black. No colour.
- Objects are drawn as type only (Heft's HEX layer): **government = white block, black number; commercial = black block, grey number; debris = a small moving grey stroke.** Crowd counts (single digits) sit on grey plates.
- Zoomed out: an outer slab of crowd counts that thins as the view pulls back, so the inner core (the low-orbit crowd's light) shows through.
- Chosen target: a tag on the object in the same treatment as the map (white block / black block / dashed window for debris), set in the square-bit face, with hairline guides.
- Ring = the timeline: year ticks, decades, 2019, TODAY, the shown date; no bottom bar.
- Object count bottom-right, small panel toggle beside it.
- Record card: same face, plain-English labels, the GOVERNMENT / COMMERCIAL / DEBRIS badge in the map's treatment.
- All lettering (card, ring, count, binary column, tag) is one 3×5 square-bit face, drawn hard-edged on whole pixels.
- On a standard-sharpness screen (the NovaStar LED wall, 1080 × 1080) the piece renders pixel-exact, one bit to one LED.
- The screen stays dark until every layer is in place, then fades in (no flash of the colour version).
- Neutral greys (no warm tint). No binary column. Heft's dotted floor kept at low strength, fading out with distance.
- Square screens: the overview lens widens just enough to fit the whole ring; the card and UI scale in whole steps; the object count sits above the card.

## Files
- `boot.js` — the switches and the fade-in.
- `lab/layers.js` — Heft lab kit, unmodified.
- `lab/look-hex-one.v7.js` — Heft HEX look with the V7 changes applied ahead of time (see its header).
- `mix.js` — runs the HEX layer over v5 and blends them; target tag.
- `look.js` — dark ground, no floor, debris channel, count, toggle, card layout.
- `timeline.js` — the ring timeline.
- `mono.js` — the black & white system, square-bit face, pixel-exact rendering.

These are the exact scripts from the 14 Nov browser test (checked byte-for-byte), now loaded as files instead of being fetched and patched at runtime.

Heft's lab code is Adam's; it lives in this private repo for the collaboration and should not be copied to the public crowded-sky repos without his OK.

## Companion
`companion-v7.html` is the v5 companion (same live feed: the display posts its current target when opened with `#gallery=<key>`).

## Next (cleanup)
The V7 scripts are still applied on top of v5 as it runs. A deeper rewrite would fold them into v5's own source and drop the unused parts (the colour code, Heft's other looks in `layers.js`), for a lighter, simpler page.
