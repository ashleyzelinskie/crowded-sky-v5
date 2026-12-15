// 7.4: no info icon. The count and the date sit in the corner; clicking them opens and closes the record card (a quiet secret).
(function w(){ const c=document.getElementById('v6-count'), b=document.getElementById('info-toggle'); if(!(c&&b)) return setTimeout(w,300);
  if(document.getElementById('v74-corner')) return;
  const s=document.createElement('style'); s.id='v74-corner';
  s.textContent='html body #info-toggle{visibility:hidden!important;pointer-events:none!important}'+
    'html body #v6-count{right:16px!important;left:auto!important;top:auto!important;bottom:16px!important;transform:none!important;pointer-events:auto!important;cursor:pointer;padding:6px 0 6px 10px}';
  document.head.appendChild(s);
  c.addEventListener('click',()=>b.click());
})();
