import fs from 'node:fs';
import assert from 'node:assert/strict';
const theme = '.live-marketplace-20261211/';
const mapping = fs.readFileSync(theme + 'snippets/ziak-marketplace-links.liquid', 'utf8');
const products = [...mapping.matchAll(/when '([^']+)'\s+assign amazon_url = '([^']+)'\s+assign flipkart_url = '([^']+)'/g)].map(match => ({ handle: match[1], amazon: match[2], flipkart: match[3] }));
const decode = value => value.replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&#39;', "'");
const linkAttributes = html => [...html.matchAll(/<a\b[^>]*\bdata-ziak-marketplace="[^\"]+"[^>]*>/g)].map(match => Object.fromEntries([...match[0].matchAll(/([\w:-]+)="([^\"]*)"/g)].map(attribute => [attribute[1], decode(attribute[2])])));
const queue = process.argv.includes('--destinations') ? products.flatMap(product => ['amazon', 'flipkart'].map(marketplace => ({ url: product[marketplace], handle: product.handle, marketplace }))) : [...products.map(product => ({ url: 'https://ziakshop.com/products/' + product.handle, product })), { url: 'https://ziakshop.com/collections/all' }, { url: 'https://ziakshop.com/pages/contact' }];
let verified = 0;
let errors = 0;
async function worker() {
  while (queue.length) {
    const item = queue.shift();
    try {
      const response = await fetch(item.url, { redirect: process.argv.includes('--destinations') ? 'manual' : 'follow', signal: AbortSignal.timeout(15000) });
      if (process.argv.includes('--destinations')) {
        console.log(JSON.stringify({ ...item, status: response.status, redirect: response.headers.get('location') }));
        await response.body?.cancel();
        continue;
      }
      assert.equal(response.status, 200);
      const html = await response.text();
      const links = linkAttributes(html);
      const footer = links.filter(link => link['data-marketplace-placement'] === 'footer');
      assert.equal(footer.length, 2, 'Footer marketplace links');
      assert.ok(html.includes('href="https://www.instagram.com/theziakshop/"'));
      assert.ok(html.includes('href="https://wa.me/919555830185"'));
      assert.ok(html.includes('ziak-marketplaces.js'));
      if (item.product) {
        const productLinks = links.filter(link => link['data-marketplace-placement'] === 'product');
        assert.equal(productLinks.length, 2, item.product.handle);
        for (const marketplace of ['amazon', 'flipkart']) assert.equal(productLinks.find(link => link['data-ziak-marketplace'] === marketplace)?.href, item.product[marketplace]);
        assert.ok(html.includes('ziak-pdp-atc'), 'Website add to cart preserved');
        assert.ok(html.includes('data-share-trigger'), 'Product sharing preserved');
      }
      if (item.url.endsWith('/collections/all')) assert.equal(links.filter(link => link['data-marketplace-placement'] === 'collection').length, 2);
      console.log(JSON.stringify({ url: item.url, status: 'verified', marketplaceLinks: links.length }));
      verified++;
    } catch (error) {
      console.log(JSON.stringify({ url: item.url, error: error.message }));
      errors++;
    }
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
console.log(JSON.stringify({ verified, errors }));
if (errors) process.exitCode = 1;
