# Crowded Sky

Ashley Zelinskie. Part of *The Weight of Space*.

Every tracked object in Earth orbit, from Sputnik in 1957 to projected constellations in 2036, drawn as a living sky.
The piece runs by itself: it picks a date on its time ring, slides there, finds an object, moves in to read its record,
and pulls back out again.

## Current version: 7.7 (`site/`)

This is the version live at [art.ashleyzelinskie.com/crowded-sky](https://art.ashleyzelinskie.com/crowded-sky/).
`site/` is laid out like the website's root, because the page loads its files by absolute path (`/crowded-sky/...`,
`/three.r134.min.js`).

- `site/crowded-sky/index.html`: the gallery display. Open it with `#gallery=<key>` on the gallery machine; with no key
  it never writes to the companion feed.
- `site/crowded-sky/companion.html`: the phone companion (the wall QR code, `companion-qr.png`, points to it).
- `site/crowded-sky/v7/`: the look, story, corner, timeline and mix layers.
- `site/crowded-sky/lock.js`: exhibition lock. No drag, zoom, scrubbing or keys; the only interaction is clicking the
  count and date in the corner to open and close the record card. Remove its `<script>` tag to get the development
  controls back.
- `site/crowded-sky/sheen.js` + `satellite.min.js`: **orbital light** (see below).
- `site/netlify/functions/catalog.js`: the `/api/catalog` proxy the site uses for the daily catalog (Space-Track login
  read from the host's environment settings; no credentials are in this repo).

To run it locally, serve `site/` as the root, for example `cd site && python3 -m http.server 8000`, and open
`http://localhost:8000/crowded-sky/`. Without the site's catalog proxy and its bundled data file
(`orbital_data_v3.json`, not included here) the page falls back to CelesTrak's live data.

### What changed since v5

- **Square and greyscale (7.x).** Built for a square LED wall: the lens widens to fit the narrow side, interface type
  scales in whole steps, numbers-only screen, greyscale with chrome and copper touches.
- **Exhibition lock (7.4).** The piece runs undisturbed; only the corner count and date respond, to open the record card.
- **Gentler date changes (7.5–7.6).** A trip along the time ring now leaves slowly and lands slowly. The speed of time
  grows from near real time (the sky barely stirring) to full speed and back down again, so the objects ease into
  motion and out of it rather than rushing off and stopping dead. Trips take 5.6 to 10.5 seconds.
- **Finer time ring (7.5).** The projected years are a fine dotted line, the same dots as a selected object's orbit.
- **Orbital light (7.6).** An optional, subtle colour sheen at every sunrise and sunset the International Space Station
  sees, timed to the real station:
  - The ISS's current orbit is fetched from CelesTrak every 6 hours and run through SGP4 (satellite.js) with the Sun's
    position to find when the station leaves and enters Earth's shadow: about 16 sunrises and 16 sunsets a day.
  - Around each one, a soft band of Earth-limb colours (indigo, electric blue, teal, rose, orange, gold; reversed at
    sunset) flows and undulates along a horizon arc for about 8 minutes, tinting the orbit lines and faintly lifting
    the black. A real orbital sunrise lasts seconds; it is stretched so it reads as a sheen.
  - **Off by default.** The "Orbital light" switch at the bottom of the record card turns it on, with a live countdown
    to the next ISS sunrise or sunset. The choice is remembered in that browser. `?sheen=on` / `?sheen=off` also work;
    `?cycle=120` previews a made-up 2-minute orbit. Under the switch, "Show sunrise · sunset" plays one sunrise and
    one sunset in 1 minute on demand, for showing it to visitors.

### 7.7

- **Starts clean.** After a reload the screen holds black until the background control is running, then fades in at
  the right shade (it used to flash grey, then darken with the date unchanged). The shade counts the objects launched
  by the date on screen from the first frame.
- **Always the full sky.** The full catalog with debris gets up to a minute to arrive (the Space-Track proxy can take
  20 s or more); failing that, the bundled full snapshot is used before CelesTrak's debris-free "active" list, which
  is never cached or swapped in by the daily refresh. Without the debris the sky was half as full and the background
  stayed nearly black.
- **"Show sunrise · sunset"** under the Orbital light switch plays one sunrise and one sunset in 1 minute, on demand.
- The companion's "next object" estimate matches the longer date slides.

## Earlier: v5

- `autonomous-v5.html` and `companion-v5.html` are the v5 gallery display and companion, kept as they were.
- `aesthetic-tests/` holds v5's early test layers; `V5_HANDOFF.md` covers v5's status and decisions.

Third-party: three.js r134 (MIT), satellite.js 5.0 (MIT), Departure Mono (SIL Open Font License, see
`site/crowded-sky/fonts/`). Orbital data: Space-Track.org and CelesTrak.
