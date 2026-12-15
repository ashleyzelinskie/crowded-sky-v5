// Crowded Sky V7: keep the screen dark until every layer of the V7 look is in place, then fade in.
(function(){ const s=document.createElement('style'); s.id='v7-veil'; s.textContent='html:not(.v7-ready) body{opacity:0!important}html.v7-ready body{transition:opacity .8s}'; (document.head||document.documentElement).appendChild(s);
  const t0=Date.now(); (function w(){ const L=window.CrowdedSkyLab, ok = L && L.applied && L.applied.indexOf('hex-one')>=0 && (!window.__bwSwap || (window.__pixType && window.__monoOn && window.__slabOn)) && (!window.__darkLo===false || true);
    if(ok || Date.now()-t0>20000){ setTimeout(()=>document.documentElement.classList.add('v7-ready'), 600); return; } setTimeout(w,100); })(); })();
