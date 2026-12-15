// Netlify function — /api/catalog
// Proxies Space-Track.org so credentials never touch the browser.
// Netlify's CDN caches the response for 23h via Cache-Control headers.
//
// Env vars (Netlify dashboard → Site config → Environment variables):
//   SPACETRACK_USER  — your Space-Track.org email
//   SPACETRACK_PASS  — your Space-Track.org password

const ST_BASE  = "https://www.space-track.org";
const ST_LOGIN = `${ST_BASE}/ajaxauth/login`;
// All objects currently in orbit: no decay date, epoch within last 30 days
const ST_QUERY = `${ST_BASE}/basicspacedata/query/class/gp/decay_date/null-val/epoch/%3Enow-30/orderby/norad_cat_id/format/json`;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Content-Type": "application/json",
};

export default async () => {
  const user = process.env.SPACETRACK_USER;
  const pass = process.env.SPACETRACK_PASS;

  // ── 1. Space-Track ─────────────────────────────────────────────────────────
  if (user && pass) {
    try {
      console.log("[catalog] Logging into Space-Track…");
      const loginRes = await fetch(ST_LOGIN, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ identity: user, password: pass }),
        redirect: "follow",
      });

      const setCookie = loginRes.headers.get("set-cookie");
      if (!setCookie) {
        console.warn("[catalog] Space-Track login returned no cookie — bad credentials?");
        throw new Error("Login failed");
      }

      // Extract just the session cookie value (drop expires/path/etc)
      const cookie = setCookie.split(";")[0];
      console.log("[catalog] Logged in, fetching catalog…");

      const dataRes = await fetch(ST_QUERY, {
        headers: { Cookie: cookie },
        signal: AbortSignal.timeout(30000),
      });

      if (!dataRes.ok) throw new Error(`Space-Track query ${dataRes.status}`);

      const gp = await dataRes.json();
      console.log(`[catalog] Space-Track: ${gp.length} objects`);

      return new Response(JSON.stringify(gp), {
        headers: {
          ...CORS,
          // CDN caches for 23h, serves stale for another hour while revalidating
          "Cache-Control": "public, max-age=82800, stale-while-revalidate=3600",
          "X-Source": "space-track",
          "X-Object-Count": String(gp.length),
        },
      });
    } catch (e) {
      console.error("[catalog] Space-Track failed:", e.message);
    }
  } else {
    console.warn("[catalog] No Space-Track credentials in env");
  }

  // ── 2. Fallback: Celestrak ─────────────────────────────────────────────────
  console.log("[catalog] Trying Celestrak…");
  const groups = ["active", "analyst"];
  let allGP = [];
  for (const group of groups) {
    try {
      const r = await fetch(
        `https://celestrak.org/SATCAT/elements.php?GROUP=${group}&FORMAT=json`,
        { signal: AbortSignal.timeout(20000) }
      );
      if (r.ok) {
        const data = await r.json();
        allGP = allGP.concat(data);
        console.log(`[catalog] Celestrak ${group}: ${data.length}`);
      }
    } catch (e) {
      console.warn(`[catalog] Celestrak ${group}:`, e.message);
    }
  }

  if (allGP.length > 100) {
    return new Response(JSON.stringify(allGP), {
      headers: {
        ...CORS,
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=3600",
        "X-Source": "celestrak",
        "X-Object-Count": String(allGP.length),
      },
    });
  }

  // ── 3. Nothing worked ───────────────────────────────────────────────────────
  return new Response(JSON.stringify({ error: "All sources unavailable" }), {
    status: 503,
    headers: { ...CORS, "Cache-Control": "no-store" },
  });
};

export const config = {
  path: "/api/catalog",
};
