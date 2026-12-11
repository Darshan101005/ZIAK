import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
const source = fs.readFileSync('shopify-pixels/ziak-marketplace-ga4.js', 'utf8');

function harness(allowed = true, getCookie = async () => 'GA1.1.123456789.1765468800') {
  const subscriptions = {};
  const injectedScripts = [];
  let consentCallback;
  const window = {};
  const context = vm.createContext({
    window, URL,
    init: { customerPrivacy: { analyticsProcessingAllowed: allowed } },
    api: { customerPrivacy: { subscribe: (name, callback) => { consentCallback = callback; } } },
    analytics: { subscribe: (name, callback) => { subscriptions[name] = callback; } },
    browser: { cookie: { get: getCookie } },
    document: { createElement: () => ({}), head: { appendChild: node => injectedScripts.push(node) } }
  });
  vm.runInContext(source, context);
  const event = {
    id: 'pixel-event-1',
    context: { document: { location: { href: 'https://ziakshop.com/products/brown-brogues?variant=123&utm_source=advert#details' } } },
    customData: { marketplace: 'amazon', product_handle: 'brown-brogues', product_name: 'Brown Brogues Shoes', product_id: '9345075282142', product_color: 'Brown', placement: 'product', link_url: 'https://amzn.in/d/0a2z808t' }
  };
  return { window, context, event, subscriptions, injectedScripts, calls: () => window.dataLayer.map(call => Array.from(call)), send: data => subscriptions['ziak:marketplace_click'](data || event), consent: allowed => consentCallback({ customerPrivacy: { analyticsProcessingAllowed: allowed } }) };
}

test('custom pixel sends a single marketplace_click to the supplied GA4 property', async () => {
  const h = harness();
  await h.send();
  const hit = h.calls().find(call => call[0] === 'event');
  assert.equal(hit[1], 'marketplace_click');
  assert.equal(hit[2].send_to, 'G-28G7JR3X0K');
  assert.equal(hit[2].marketplace, 'amazon');
  assert.equal(hit[2].product_handle, 'brown-brogues');
  assert.equal(hit[2].placement, 'product');
  assert.equal(h.injectedScripts.length, 1);
});
test('pixel subscribes to no standard Shopify events and disables automatic page views', async () => {
  const h = harness();
  assert.deepEqual(Object.keys(h.subscriptions), ['ziak:marketplace_click']);
  await h.send();
  const config = h.calls().find(call => call[0] === 'config')[2];
  assert.equal(config.send_page_view, false);
  assert.equal(config.client_id, '123456789.1765468800');
  assert.ok(h.calls().filter(call => call[0] === 'event').every(call => call[1] === 'marketplace_click'));
});
test('no analytics consent means no Google script or hit', async () => {
  const h = harness(false);
  await h.send();
  assert.equal(h.injectedScripts.length, 0);
  assert.equal(h.calls().filter(call => call[0] === 'event').length, 0);
});
test('granting and revoking consent are respected', async () => {
  const h = harness(false);
  h.consent(true);
  await h.send();
  h.consent(false);
  await h.send({ ...h.event, id: 'pixel-event-2' });
  assert.equal(h.calls().filter(call => call[0] === 'event').length, 1);
});
test('repeat event IDs are not counted twice', async () => {
  const h = harness();
  await h.send();
  await h.send();
  assert.equal(h.calls().filter(call => call[0] === 'event').length, 1);
});
test('concurrent clicks load the Google tag once and preserve both real clicks', async () => {
  const h = harness();
  await Promise.all([h.send(), h.send({ ...h.event, id: 'pixel-event-2' })]);
  assert.equal(h.injectedScripts.length, 1);
  assert.equal(h.calls().filter(call => call[0] === 'event').length, 2);
});
test('a denied client cookie does not prevent permitted click reporting', async () => {
  const h = harness(true, async () => { throw new Error('cookie unavailable'); });
  await h.send();
  assert.equal(h.calls().filter(call => call[0] === 'event').length, 1);
});
test('query strings and fragments are excluded from the reported page URL', async () => {
  const h = harness();
  await h.send();
  const hit = h.calls().find(call => call[0] === 'event')[2];
  assert.equal(hit.page_location, 'https://ziakshop.com/products/brown-brogues');
  assert.equal(hit.page_path, '/products/brown-brogues');
});
test('unrelated URLs and unknown placements are ignored', async () => {
  for (const replacement of [{ link_url: 'https://example.com/' }, { placement: 'unknown' }]) {
    const h = harness();
    await h.send({ ...h.event, customData: { ...h.event.customData, ...replacement } });
    assert.equal(h.injectedScripts.length, 0);
  }
});
