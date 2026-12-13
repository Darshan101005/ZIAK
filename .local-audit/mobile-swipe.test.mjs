import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';

const swipeSource = fs.readFileSync('assets/ziak-swipe.js', 'utf8');
const productSource = fs.readFileSync('assets/ziak-product.js', 'utf8');
const carouselLiquid = fs.readFileSync('sections/ziak-product-carousel.liquid', 'utf8');
const carouselSource = carouselLiquid.match(/<script>\s*([\s\S]*?)<\/script>/)[1];

class Element {
  constructor(attributes = {}) {
    this.attributes = attributes;
    this.events = {};
    this.style = {};
    this.children = [];
    this.clientWidth = 350;
    this.offsetWidth = 140;
    this.offsetLeft = 0;
    this.classes = new Set();
    this.classList = {
      add: value => this.classes.add(value),
      remove: value => this.classes.delete(value),
      contains: value => this.classes.has(value)
    };
  }
  addEventListener(name, handler, options) { (this.events[name] ||= []).push({ handler, options }); }
  fire(name, event = {}) {
    event.target ||= this;
    for (const { handler } of this.events[name] || []) handler(event);
    return event;
  }
  closest() { return this.interactive ? this : null; }
  getAttribute(name) { return this.attributes[name] ?? null; }
  setAttribute(name, value) { this.attributes[name] = value; }
  querySelector() { return null; }
  querySelectorAll() { return this.children; }
  appendChild(child) { this.children.push(child); }
  cloneNode() { return new Element({ ...this.attributes }); }
  click() { this.fire('click'); }
  scrollTo(options) { this.scrolledTo = options; }
}

function harness(width = 390) {
  let now = 0, nextId = 0;
  const timers = new Map();
  function schedule(fn, delay, interval = 0) {
    const id = ++nextId;
    timers.set(id, { fn, at: now + delay, interval });
    return id;
  }
  const window = new Element();
  window.innerWidth = width;
  const document = new Element();
  document.querySelectorAll = () => [];
  const context = vm.createContext({
    window, document,
    Date: { now: () => now },
    setTimeout: (fn, delay) => schedule(fn, delay),
    clearTimeout: id => timers.delete(id),
    setInterval: (fn, delay) => schedule(fn, delay, delay),
    clearInterval: id => timers.delete(id),
    requestAnimationFrame: fn => schedule(fn, 16)
  });
  vm.runInContext(swipeSource, context);
  function advance(ms) {
    const until = now + ms;
    while (true) {
      const next = [...timers.entries()].filter(([, timer]) => timer.at <= until).sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) break;
      const [id, timer] = next;
      now = timer.at;
      if (timer.interval) timer.at += timer.interval;
      else timers.delete(id);
      timer.fn();
    }
    now = until;
  }
  return { window, document, context, advance, timers };
}

function touchEvent(x, y, extra = {}) {
  return {
    touches: [{ identifier: 1, clientX: x, clientY: y }],
    changedTouches: [{ identifier: 1, clientX: x, clientY: y }],
    cancelable: true,
    preventDefault() { this.prevented = true; },
    stopImmediatePropagation() { this.stopped = true; },
    ...extra
  };
}
function swipe(surface, dx = -100, dy = 0) {
  surface.fire('touchstart', touchEvent(180, 100));
  const move = surface.fire('touchmove', touchEvent(180 + dx, 100 + dy));
  surface.fire('touchend', touchEvent(180 + dx, 100 + dy, { touches: [] }));
  return move;
}
function bindHarness(width) {
  const h = harness(width);
  const surface = new Element();
  const directions = [];
  let starts = 0, ends = 0;
  h.window.ZiakSwipe.bind(surface, {
    onStart: () => starts++, onEnd: () => ends++, onSwipe: direction => directions.push(direction)
  });
  return { ...h, surface, directions, starts: () => starts, ends: () => ends };
}

test('left and right swipes each request exactly one navigation step', () => {
  const h = bindHarness();
  assert.equal(swipe(h.surface).prevented, true);
  swipe(h.surface, 100);
  assert.deepEqual(h.directions, [1, -1]);
  assert.equal(h.surface.style.touchAction, 'pan-y pinch-zoom');
});
test('vertical scrolling and diagonal scrolls do not navigate or prevent scrolling', () => {
  const h = bindHarness();
  assert.equal(swipe(h.surface, 15, 100).prevented, undefined);
  assert.equal(swipe(h.surface, 100, 95).prevented, undefined);
  assert.deepEqual(h.directions, []);
});
test('short drags and simple taps do not advance an image', () => {
  const h = bindHarness();
  swipe(h.surface, -20);
  h.advance(600);
  swipe(h.surface, 0);
  assert.deepEqual(h.directions, []);
  const click = h.surface.fire('click', touchEvent(0, 0, { detail: 1 }));
  assert.equal(click.prevented, undefined);
});
test('a gesture locked to vertical scrolling cannot turn into a product swipe', () => {
  const h = bindHarness();
  h.surface.fire('touchstart', touchEvent(180, 100));
  h.surface.fire('touchmove', touchEvent(185, 125));
  h.surface.fire('touchend', touchEvent(60, 130, { touches: [] }));
  assert.deepEqual(h.directions, []);
});
test('pinching and cancelled touches do not navigate and release interaction pause', () => {
  const h = bindHarness();
  h.surface.fire('touchstart', touchEvent(180, 100));
  h.surface.fire('touchmove', touchEvent(100, 100, { touches: [{ identifier: 1 }, { identifier: 2 }] }));
  h.surface.fire('touchend', touchEvent(80, 100, { touches: [] }));
  h.surface.fire('touchstart', touchEvent(180, 100));
  h.surface.fire('touchcancel');
  assert.deepEqual(h.directions, []);
  assert.equal(h.starts(), 2);
  assert.equal(h.ends(), 2);
});
test('a second finger cancels the active gesture immediately', () => {
  const h = bindHarness();
  h.surface.fire('touchstart', touchEvent(180, 100));
  h.surface.fire('touchstart', touchEvent(100, 100, { touches: [{ identifier: 1 }, { identifier: 2 }] }));
  h.surface.fire('touchend', touchEvent(50, 100, { touches: [] }));
  assert.deepEqual(h.directions, []);
  assert.equal(h.starts(), 1);
  assert.equal(h.ends(), 1);
});
test('post-swipe clicks are suppressed but keyboard activation and later taps work', () => {
  const h = bindHarness();
  swipe(h.surface);
  const keyboard = h.surface.fire('click', touchEvent(0, 0, { detail: 0 }));
  assert.equal(keyboard.prevented, undefined);
  const click = h.surface.fire('click', touchEvent(0, 0, { detail: 1 }));
  assert.equal(click.prevented, true);
  assert.equal(click.stopped, true);
  h.advance(600);
  assert.equal(h.surface.fire('click', touchEvent(0, 0, { detail: 1 })).prevented, undefined);
});
test('desktop and button gestures do not trigger mobile swipe navigation', () => {
  const desktop = bindHarness(1440);
  swipe(desktop.surface);
  assert.deepEqual(desktop.directions, []);
  const mobile = bindHarness();
  const button = new Element();
  button.interactive = true;
  mobile.surface.fire('touchstart', touchEvent(180, 100, { target: button }));
  mobile.surface.fire('touchend', touchEvent(50, 100, { touches: [] }));
  assert.deepEqual(mobile.directions, []);
});
test('binding the same surface or loading the helper twice adds no duplicate handlers', () => {
  const h = bindHarness();
  h.window.ZiakSwipe.bind(h.surface, { onSwipe: () => assert.fail('duplicate') });
  vm.runInContext(swipeSource, h.context);
  swipe(h.surface);
  assert.deepEqual(h.directions, [1]);
  assert.equal(h.surface.events.touchmove[0].options.passive, false);
});

function productHarness(count = 5, width = 390) {
  const h = harness(width);
  const main = new Element();
  const surface = new Element();
  const rail = new Element();
  const thumbs = Array.from({ length: count }, (_, i) => {
    const thumb = new Element({ 'data-img-url': `shoe-${i}.jpg`, 'data-img-alt': `Shoe ${i}` });
    thumb.offsetLeft = i * 68;
    thumb.offsetWidth = 58;
    return thumb;
  });
  thumbs[0]?.classList.add('is-active');
  const nodes = { '#ziak-pdp-main-img': main, '.ziak-pdp__main-wrap': surface, '.ziak-pdp__thumbs': rail };
  h.document.querySelector = selector => nodes[selector] || null;
  h.document.querySelectorAll = selector => selector === '.ziak-pdp__thumb' ? thumbs : [];
  h.window.__ziakProduct = { variants: [], optionNames: [] };
  vm.runInContext(productSource, h.context);
  h.document.fire('DOMContentLoaded');
  return { ...h, main, surface, rail, thumbs };
}
test('product swipes update the displayed image, alt text, active thumbnail and thumbnail rail', () => {
  const h = productHarness();
  swipe(h.surface);
  h.advance(150);
  assert.equal(h.main.src, 'shoe-1.jpg');
  assert.equal(h.main.alt, 'Shoe 1');
  assert.equal(h.thumbs[1].classList.contains('is-active'), true);
  assert.equal(h.thumbs[0].classList.contains('is-active'), false);
  assert.ok(h.rail.scrolledTo);
});
test('product navigation wraps both ways and follows a manually selected thumbnail', () => {
  const h = productHarness();
  swipe(h.surface, 100);
  h.advance(150);
  assert.equal(h.main.src, 'shoe-4.jpg');
  swipe(h.surface);
  h.advance(150);
  assert.equal(h.main.src, 'shoe-0.jpg');
  h.thumbs[2].click();
  swipe(h.surface);
  h.advance(150);
  assert.equal(h.main.src, 'shoe-3.jpg');
});
test('a single-image product keeps normal interactions without swipe handlers', () => {
  assert.equal(productHarness(1).surface.events.touchstart, undefined);
});

function carouselHarness(count = 4) {
  const h = harness();
  const track = new Element();
  track.children = Array.from({ length: count }, () => new Element());
  const viewport = new Element();
  const prev = new Element();
  const next = new Element();
  const nodes = { 'ziak-carousel-track': track, 'ziak-carousel-viewport': viewport, 'ziak-carousel-prev': prev, 'ziak-carousel-next': next };
  h.document.getElementById = id => nodes[id] || null;
  vm.runInContext(carouselSource, h.context);
  h.document.fire('DOMContentLoaded');
  return { ...h, track, viewport, prev, next, settle: () => track.fire('transitionend', { propertyName: 'transform' }) };
}
test('homepage swipe advances the existing track and preserves both arrow controls', () => {
  const h = carouselHarness();
  swipe(h.viewport);
  assert.equal(h.track.style.transform, 'translateX(-156px)');
  h.settle();
  h.next.click();
  assert.equal(h.track.style.transform, 'translateX(-312px)');
  h.settle();
  h.prev.click();
  assert.equal(h.track.style.transform, 'translateX(-156px)');
});
test('carousel autoplay pauses for a held touch and resumes after interaction', () => {
  const h = carouselHarness();
  h.advance(2000);
  h.viewport.fire('touchstart', touchEvent(180, 100));
  h.advance(10000);
  assert.equal(h.track.style.transform, 'translateX(-0px)');
  h.viewport.fire('touchend', touchEvent(80, 100, { touches: [] }));
  h.settle();
  h.advance(6999);
  assert.equal(h.track.style.transform, 'translateX(-156px)');
  h.advance(1);
  assert.equal(h.track.style.transform, 'translateX(-312px)');
});
test('homepage forward and backward swipes retain the infinite loop', () => {
  const h = carouselHarness();
  swipe(h.viewport, 100);
  h.advance(32);
  assert.equal(h.track.style.transform, 'translateX(-468px)');
  h.settle();
  swipe(h.viewport);
  assert.equal(h.track.style.transform, 'translateX(-624px)');
  h.settle();
  assert.equal(h.track.style.transform, 'translateX(-0px)');
});
test('child transitions do not unlock the carousel during a slide; resizing does', () => {
  const h = carouselHarness();
  h.next.click();
  h.track.fire('transitionend', { target: new Element(), propertyName: 'transform' });
  h.next.click();
  assert.equal(h.track.style.transform, 'translateX(-156px)');
  h.window.fire('resize');
  h.next.click();
  assert.equal(h.track.style.transform, 'translateX(-312px)');
});
test('an empty or single-card carousel does not start an infinite autoplay loop', () => {
  for (const count of [0, 1]) {
    const h = carouselHarness(count);
    assert.equal(h.track.children.length, count);
    assert.equal(h.timers.size, 0);
  }
});
test('swipe script is loaded before product script and before carousel initialization', () => {
  const productLiquid = fs.readFileSync('sections/ziak-product.liquid', 'utf8');
  assert.ok(productLiquid.indexOf("'ziak-swipe.js'") < productLiquid.indexOf("'ziak-product.js'"));
  assert.ok(carouselLiquid.indexOf("'ziak-swipe.js'") < carouselLiquid.indexOf('<script>'));
});
