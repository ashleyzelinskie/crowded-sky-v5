/* Crowded Sky — exhibition lock.
   No drag-to-turn, no wheel/pinch zoom, no time-ring scrubbing, no keyboard
   shortcuts. The only viewer interaction is clicking the count/date in the corner
   to open or close the record card. Remove the <script> tag to restore dev controls. */
(function () {
  var ALLOW = '#v6-count, #info-toggle, #data-panel';
  var BLOCK = ['wheel','mousedown','mouseup','click','dblclick','contextmenu',
               'pointerdown','pointermove','pointerup','pointercancel',
               'touchstart','touchmove','touchend',
               'keydown','keyup','keypress',
               'gesturestart','gesturechange','gestureend'];
  var KEYS = { keydown: 1, keyup: 1, keypress: 1 };
  BLOCK.forEach(function (type) {
    window.addEventListener(type, function (e) {
      var el = e.target;
      if (el && el.closest && el.closest(ALLOW)) return;
      e.stopImmediatePropagation();
      if (e.cancelable && !KEYS[type]) e.preventDefault();
    }, { capture: true, passive: false });
  });
  var css = document.createElement('style');
  css.textContent =
    'html, body, canvas { cursor: default !important; touch-action: none !important; ' +
    '-webkit-user-select: none; user-select: none; }' +
    '#v6-count { cursor: pointer !important; }';
  (document.head || document.documentElement).appendChild(css);
})();
