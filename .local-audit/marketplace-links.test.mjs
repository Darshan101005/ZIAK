import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';

const root = '.live-marketplace-20261211/';
const mapping = fs.readFileSync(root + 'snippets/ziak-marketplace-links.liquid', 'utf8');
const script = fs.readFileSync('.live-marketplace-ga4-20261211/assets/ziak-marketplaces.js', 'utf8');
const supplied = fs.readFileSync('C:/Users/darsh/Downloads/ALL LINKS.txt', 'utf8');
const productStyles = {
  'black-derby': ['derby', 'black'], 'brown-derby': ['derby', 'brown'],
  'black-leather-loafer': ['loafer', 'black'], 'loafers': ['loafer', 'brown'],
  'formal-black-shoe': ['formal', 'black'], 'brown-formal-shoe': ['formal', 'brown'],
  'black-brogues': ['brouges', 'black'], 'brown-brogues': ['brouges', 'brown'],
  'black-chelsea-boots': ['chelsea', 'black'], 'brown-chelsea': ['chelsea', 'brown'],
};
function sourceLinks(host) {
  return [...supplied.matchAll(/^(\S+)\s+black-(https:\/\/[^\s,]+)\s*,\s*brown-(https:\/\/[^\s,]+)/gim)]
    .filter(match => match[2].includes(host))
    .map(match => ({ style: match[1].toLowerCase().replace(/^loafers$/, 'loafer'), black: match[2], brown: match[3] }));
}
function mappedLinks() {
  return [...mapping.matchAll(/when '([^']+)'\s+assign amazon_url = '([^']+)'\s+assign flipkart_url = '([^']+)'\s+assign marketplace_product_color = '([^']+)'/g)]
    .map(match => ({ handle: match[1], amazon: match[2], flipkart: match[3], color: match[4] }));
}
test('all ten product and colour mappings exactly match the twenty URLs supplied by the owner', () => {
  const amazon = sourceLinks('amzn.in');
  const flipkart = sourceLinks('dl.flipkart.com');
  const products = mappedLinks();
  assert.equal(amazon.length, 5);
  assert.equal(flipkart.length, 5);
  assert.equal(products.length, 10);
  assert.equal(new Set(products.map(product => product.handle)).size, 10);
  for (const product of products) {
    const [style, color] = productStyles[product.handle];
    assert.equal(product.amazon, amazon.find(record => record.style === style)[color], product.handle + ' Amazon');
    assert.equal(product.flipkart, flipkart.find(record => record.style === style)[color], product.handle + ' Flipkart');
    assert.equal(product.color.toLowerCase(), color);
  }
});
test('common collection and footer links exactly match the supplied common URLs', () => {
  for (const url of supplied.match(/https:\/\/www\.(?:amazon\.in|flipkart\.com)\/[^\s]+/g)) assert.ok(mapping.includes("'" + url + "'"));
});
test('footer links use the supplied Instagram account and the correct store WhatsApp number', () => {
  const footer = fs.readFileSync(root + 'sections/ziak-footer.liquid', 'utf8');
  assert.ok(footer.includes('href="https://www.instagram.com/theziakshop/"'));
  assert.ok(footer.includes('href="https://wa.me/919555830185"'));
});

function harness(consent) {
  const listeners = {};
  const events = [];
  const published = [];
  const document = {
    addEventListener: (type, callback) => { (listeners[type] ||= []).push(callback); },
    dispatchEvent: event => events.push(event),
  };
  const window = { location: { origin: 'https://ziakshop.com', pathname: '/products/brown-brogues' } };
  window.Shopify = { analytics: { publish: (name, data) => { published.push({ name, ...data }); return Promise.resolve(true); } } };
  if (consent !== undefined) window.Shopify.customerPrivacy = { analyticsProcessingAllowed: () => consent };
  const context = vm.createContext({ window, document, URL, CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init.detail; } } });
  vm.runInContext(script, context);
  const attributes = { 'data-ziak-marketplace': 'amazon', 'data-marketplace-product': 'brown-brogues', 'data-marketplace-product-name': 'Brown Brogues Shoes', 'data-marketplace-product-id': '9345075282142', 'data-marketplace-color': 'Brown', 'data-marketplace-placement': 'product' };
  const link = { href: 'https://amzn.in/d/0a2z808t', getAttribute: name => attributes[name] || null };
  function click(type = 'click', button = 0, defaultPrevented = false) {
    const event = { type, button, defaultPrevented, target: { closest: () => link }, preventDefault: () => { throw new Error('Must never interrupt marketplace navigation'); } };
    for (const listener of listeners[type] || []) listener(event);
  }
  return { window, events, published, link, attributes, click, context, listeners };
}
test('one click emits one fully attributed marketplace event when analytics is allowed', () => {
  const h = harness(true);
  h.click();
  assert.equal(h.published.length, 1);
  const event = h.published[0];
  assert.equal(event.name, 'ziak:marketplace_click');
  assert.equal(event.marketplace, 'amazon');
  assert.equal(event.product_handle, 'brown-brogues');
  assert.equal(event.product_color, 'Brown');
  assert.equal(event.placement, 'product');
  assert.equal(event.page_path, '/products/brown-brogues');
});
test('middle clicks are tracked once, right clicks and prevented navigation are ignored', () => {
  const h = harness(true);
  h.click('auxclick', 1);
  h.click('auxclick', 2);
  h.click('click', 0, true);
  assert.equal(h.published.length, 1);
});
test('Google dataLayer remains untouched; declined analytics also blocks Shopify publication', () => {
  for (const consent of [false, undefined]) {
    const h = harness(consent);
    h.click();
    assert.equal(h.window.dataLayer, undefined);
    assert.equal(h.events[0].type, 'ziak:marketplace:click');
    assert.equal(h.published.length, consent === false ? 0 : 1);
  }
});
test('footer and collection placements are distinguished from product-specific clicks', () => {
  for (const placement of ['footer', 'collection']) {
    const h = harness(true);
    h.attributes['data-marketplace-placement'] = placement;
    h.attributes['data-marketplace-product'] = 'all-products';
    h.attributes['data-ziak-marketplace'] = 'flipkart';
    h.link.href = 'https://www.flipkart.com/search?q=ziak';
    h.click();
    assert.equal(h.published[0].marketplace, 'flipkart');
    assert.equal(h.published[0].placement, placement);
    assert.equal(h.published[0].product_handle, 'all-products');
  }
});
test('unknown platforms and mismatched or insecure destinations are not counted', () => {
  for (const url of ['https://example.com/', 'http://amzn.in/d/test', 'https://amzn.in.evil.example/']) {
    const h = harness(true);
    h.link.href = url;
    h.click();
    assert.equal(h.events.length, 0);
  }
});
test('loading the tracking script twice does not register duplicate click listeners', () => {
  const h = harness(true);
  vm.runInContext(script, h.context);
  h.click();
  assert.equal(h.published.length, 1);
});
test('new SVGs are self-contained local assets with decorative accessible markup', () => {
  for (const brand of ['amazon', 'flipkart', 'instagram', 'whatsapp']) {
    const svg = fs.readFileSync(root + 'assets/ziak-brand-' + brand + '.svg', 'utf8');
    assert.ok(svg.includes('aria-hidden="true"'));
    assert.ok(!/<script|<image|onload=|<foreignObject/i.test(svg));
  }
});
