/* Mobile swipe gestures. Navigation stays with each gallery/carousel's existing controls. */
(function () {
  'use strict';
  if (window.ZiakSwipe) return;

  function bind(surface, options) {
    if (!surface || surface.__ziakSwipeBound) return;
    surface.__ziakSwipeBound = true;
    surface.style.touchAction = 'pan-y pinch-zoom';

    var gesture = null;
    var suppressClickUntil = 0;

    function finish() {
      if (!gesture) return;
      gesture = null;
      if (options.onEnd) options.onEnd();
    }

    surface.addEventListener('touchstart', function (event) {
      finish();
      if (window.innerWidth > 990 || event.touches.length !== 1) return;
      if (event.target.closest('button, input, select, textarea, [role="button"]')) return;
      var touch = event.touches[0];
      gesture = { id: touch.identifier, x: touch.clientX, y: touch.clientY, axis: null };
      if (options.onStart) options.onStart();
    }, { passive: true });

    surface.addEventListener('touchmove', function (event) {
      if (!gesture) return;
      if (event.touches.length !== 1 || event.touches[0].identifier !== gesture.id) {
        finish();
        return;
      }
      var dx = event.touches[0].clientX - gesture.x;
      var dy = event.touches[0].clientY - gesture.y;
      if (!gesture.axis && Math.max(Math.abs(dx), Math.abs(dy)) >= 10) {
        gesture.axis = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'x' : 'y';
      }
      if (gesture.axis === 'x') {
        if (event.cancelable) event.preventDefault();
        // Dragging across a linked card must not accidentally open that product.
        suppressClickUntil = Date.now() + 500;
      }
    }, { passive: false });

    surface.addEventListener('touchend', function (event) {
      if (!gesture) return;
      var touch = event.changedTouches[0];
      if (event.touches.length || !touch || touch.identifier !== gesture.id) {
        finish();
        return;
      }
      var dx = touch.clientX - gesture.x;
      var dy = touch.clientY - gesture.y;
      var threshold = Math.max(36, Math.min(72, surface.clientWidth * 0.1));
      var swiped = gesture.axis !== 'y' && Math.abs(dx) >= threshold && Math.abs(dx) > Math.abs(dy) * 1.2;
      finish();
      if (swiped) {
        suppressClickUntil = Date.now() + 500;
        options.onSwipe(dx < 0 ? 1 : -1);
      }
    }, { passive: true });

    surface.addEventListener('touchcancel', finish, { passive: true });
    surface.addEventListener('click', function (event) {
      // Keep keyboard activation (detail === 0) and ordinary taps working.
      if (event.detail !== 0 && Date.now() < suppressClickUntil) {
        event.preventDefault();
        event.stopImmediatePropagation();
        suppressClickUntil = 0;
      }
    }, true);
  }

  window.ZiakSwipe = { bind: bind };
})();
