import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';

const source = ''; // Exercise the current workspace files, not a historical deployment snapshot.
const shareSource = fs.readFileSync(source + 'assets/ziak-product-share.js', 'utf8');
const cartSource = fs.readFileSync(source + 'assets/ziak-wishlist.js', 'utf8');
const productSource = fs.readFileSync(source + 'assets/ziak-product.js', 'utf8');

class Element {
  constructor(attributes = {}) {
    this.attributes = attributes;
    this.events = {};
    this.children = [];
    this.style = {};
    this.textContent = '';
    this.hidden = true;
    this.open = false;
    this.disabled = false;
    this.value = '';
    const classes = new Set();
    this.classList = { add: value => classes.add(value), remove: value => classes.delete(value), contains: value => classes.has(value), toggle: (value, enabled) => enabled ? classes.add(value) : classes.delete(value) };
  }
  getAttribute(name) { return this.attributes[name] ?? null; }
  setAttribute(name, value) { this.attributes[name] = value; }
  addEventListener(name, handler) { (this.events[name] ||= []).push(handler); }
  async fire(name, event = {}) { for (const handler of this.events[name] || []) await handler(event); }
  appendChild(child) { this.children.push(child); }
  querySelector(selector) { if (selector === '.ziak-cart-count') return this.children.find(child => child.className === 'ziak-cart-count') || null; return null; }
  focus() { this.focused = true; }
  select() { this.selected = true; }
  setSelectionRange(start, end) { this.selection = [start, end]; }
  showModal() { this.open = true; }
  close() { this.open = false; this.fire('close'); }
  getBoundingClientRect() { return { left: 10, right: 300, top: 10, bottom: 300 }; }
}
class Event { constructor(type, options = {}) { this.type = type; this.detail = options.detail; } }

function shareHarness(navigator = {}, location = 'https://ziakshop.com/products/brown-brogues?variant=456&preview_theme_id=999&utm_source=ad#details') {
  const root = new Element({ 'data-share-url': 'https://ziakshop.com/products/brown-brogues', 'data-share-title': 'Brown & Classic Shoes', 'data-share-variant': '123' });
  const nodes = Object.fromEntries(['trigger', 'dialog', 'link', 'copy', 'status', 'close'].map(key => [key, new Element()]));
  const networks = ['whatsapp', 'facebook', 'x', 'telegram', 'linkedin', 'email'].map(network => new Element({ 'data-share-network': network }));
  root.querySelector = selector => nodes[selector.match(/data-share-([^\]]+)/)?.[1]] || null;
  root.querySelectorAll = () => networks;
  const events = {};
  const document = { readyState: 'complete', title: 'ZIAK', querySelectorAll: () => [root], addEventListener: (name, handler) => { events[name] = handler; }, execCommand: () => true };
  const context = vm.createContext({ document, navigator, URL, window: { location: { href: location, origin: 'https://ziakshop.com' } } });
  vm.runInContext(shareSource, context);
  return { root, nodes, networks, document, navigator };
}

test('fallback shares the selected variant to all six destinations without tracking or theme-preview parameters', async () => {
  const h = shareHarness();
  await h.nodes.trigger.fire('click');
  assert.equal(h.nodes.dialog.open, true);
  assert.equal(h.nodes.link.value, 'https://ziakshop.com/products/brown-brogues?variant=456');
  for (const network of h.networks) {
    assert.ok(decodeURIComponent(network.href).includes(h.nodes.link.value));
    assert.ok(!network.href.includes('preview_theme_id'));
    assert.ok(!network.href.includes('utm_source'));
  }
});
test('native sharing receives the selected product and does not open a second menu', async () => {
  let payload;
  const h = shareHarness({ share: async data => { payload = data; }, canShare: () => true });
  await h.nodes.trigger.fire('click');
  assert.equal(payload.title, 'Brown & Classic Shoes');
  assert.equal(payload.url, 'https://ziakshop.com/products/brown-brogues?variant=456');
  assert.equal(h.nodes.dialog.open, false);
  assert.equal(h.nodes.trigger.disabled, false);
});
test('cancelling native sharing is silent and reenables the share button', async () => {
  const h = shareHarness({ share: async () => { throw Object.assign(new Error(), { name: 'AbortError' }); } });
  await h.nodes.trigger.fire('click');
  assert.equal(h.nodes.dialog.open, false);
  assert.equal(h.nodes.trigger.disabled, false);
});
test('blocked native sharing opens usable platform links', async () => {
  const h = shareHarness({ share: async () => { throw Object.assign(new Error(), { name: 'NotAllowedError' }); } });
  await h.nodes.trigger.fire('click');
  assert.equal(h.nodes.dialog.open, true);
});
test('copy link works and reports success', async () => {
  let copied;
  const h = shareHarness({ clipboard: { writeText: async value => { copied = value; } } });
  await h.nodes.trigger.fire('click');
  await h.nodes.copy.fire('click');
  assert.equal(copied, h.nodes.link.value);
  assert.equal(h.nodes.status.textContent, 'Link copied.');
});
test('clipboard denial keeps a selected link available for manual copying', async () => {
  const h = shareHarness({ clipboard: { writeText: async () => { throw new Error('denied'); } } });
  h.document.execCommand = () => false;
  await h.nodes.trigger.fire('click');
  await h.nodes.copy.fire('click');
  assert.equal(h.nodes.link.selected, true);
  assert.equal(h.nodes.status.textContent, 'Select and copy the product link above.');
});
test('product link reflects a changed size on each click and the close button restores focus', async () => {
  const h = shareHarness({}, 'https://ziakshop.com/products/brown-brogues');
  await h.nodes.trigger.fire('click');
  assert.ok(h.nodes.link.value.endsWith('?variant=123'));
  await h.nodes.close.fire('click');
  assert.equal(h.nodes.dialog.open, false);
  assert.equal(h.nodes.trigger.focused, true);
});

function cartHarness() {
  const links = [new Element(), new Element()];
  const calls = [];
  const events = [];
  const listeners = {};
  const document = {
    readyState: 'loading',
    querySelectorAll: selector => selector === 'a[aria-label="Cart"]' ? links : [],
    createElement: () => new Element(),
    addEventListener: (name, handler) => { (listeners[name] ||= []).push(handler); },
    dispatchEvent: event => { events.push(event); },
    querySelector: () => null,
  };
  const window = { Shopify: { routes: { root: '/en/' } } };
  const context = vm.createContext({ document, window, CustomEvent: Event, localStorage: {}, fetch: (url, options) => new Promise(resolve => calls.push({ url, options, resolve })), setTimeout: () => 0 });
  vm.runInContext(cartSource, context);
  const resolve = (index, count, ok = true) => calls[index].resolve({ ok, json: async () => ({ item_count: count, items: [] }) });
  return { window, document, context, links, calls, events, listeners, resolve };
}

test('cart refresh updates both mobile and desktop badges, then hides them for an empty cart', async () => {
  const h = cartHarness();
  const refresh = h.window.ZiakCart.refresh();
  assert.equal(h.calls[0].url, '/en/cart.js');
  assert.equal(h.calls[0].options.cache, 'no-store');
  h.resolve(0, 1);
  await refresh;
  for (const link of h.links) assert.equal(link.children[0].textContent, 1);
  const empty = h.window.ZiakCart.refresh();
  h.resolve(1, 0);
  await empty;
  for (const link of h.links) assert.equal(link.children[0].style.display, 'none');
});
test('a slower old cart response cannot erase a newer add-to-cart count', async () => {
  const h = cartHarness();
  const first = h.window.ZiakCart.refresh();
  const second = h.window.ZiakCart.refresh();
  h.resolve(1, 2);
  await second;
  h.resolve(0, 0);
  await first;
  for (const link of h.links) assert.equal(link.children[0].textContent, 2);
});
test('a cart fetch failure does not replace the current badge', async () => {
  const h = cartHarness();
  const refresh = h.window.ZiakCart.refresh();
  h.resolve(0, 0, false);
  assert.equal(await refresh, null);
  for (const link of h.links) assert.equal(link.children.length, 0);
});
test('successful product add-to-cart calls the shared counter without a page reload', async () => {
  const h = cartHarness();
  const button = new Element({ 'data-variant-id': '456' });
  const label = new Element();
  button.querySelector = () => label;
  h.document.querySelector = selector => selector === '#ziak-pdp-atc' ? button : null;
  h.window.__ziakProduct = { variants: [], optionNames: [] };
  vm.runInContext(productSource, h.context);
  h.listeners.DOMContentLoaded.at(-1)();
  await button.fire('click');
  assert.equal(h.calls[0].url, '/en/cart/add.js');
  h.calls[0].resolve({ ok: true, json: async () => ({ items: [{ id: 456 }] }) });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.calls[1].url, '/en/cart.js');
  h.resolve(1, 1);
  await new Promise(resolve => setImmediate(resolve));
  for (const link of h.links) assert.equal(link.children[0].textContent, 1);
  assert.equal(h.window.location, undefined);
  assert.ok(h.events.some(event => event.type === 'ziak:cart:synced'));
});
