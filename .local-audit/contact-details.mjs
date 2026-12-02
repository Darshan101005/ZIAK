const origin = 'https://ziakshop.com';
const seenSitemaps = new Set();
const urls = new Set([
  origin + '/',
  ...['about', 'contact', 'size-guide', 'our-store', 'wishlist', 'blog'].map(path => origin + '/pages/' + path),
  ...['contact-information', 'privacy-policy', 'refund-policy', 'shipping-policy', 'terms-of-service', 'legal-notice'].map(path => origin + '/policies/' + path),
]);
async function get(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(25000) });
  return { status: response.status, html: await response.text() };
}
if (process.argv.includes('--policy-html')) {
  const { html } = await get(origin + '/policies/contact-information');
  console.log(html.match(/<div class="shopify-policy__body">([\s\S]*?)<\/div>/i)?.[1] || 'Policy body not found');
  process.exit(0);
}
async function sitemap(url) {
  if (seenSitemaps.has(url)) return;
  seenSitemaps.add(url);
  const { status, html } = await get(url);
  if (status !== 200) throw new Error('Sitemap HTTP ' + status + ': ' + url);
  const locations = [...html.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1].replaceAll('&amp;', '&'));
  if (html.includes('<sitemapindex')) await Promise.all(locations.map(sitemap));
  else for (const location of locations) if (new URL(location).origin === origin) urls.add(location);
}
try { await sitemap(origin + '/sitemap.xml'); }
catch (error) { console.log(JSON.stringify({ sitemapError: error.message })); }
const queue = [...urls];
let count = 0;
async function worker() {
  while (queue.length) {
    const url = queue.shift();
    try {
      const { status, html } = await get(url);
      const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? html;
      const text = main.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/\s+/g, ' ').trim();
      const emails = [...new Set(text.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi) || [])];
      const phones = [...new Set(text.match(/(?:\+91[\s-]*)?[6-9](?:[\s-]*\d){9}(?!\d)/g) || [])];
      const addresses = [...new Set(text.match(/ZIAK STORE.{0,160}|.{0,50}(?:Patel Street|T\. Nagar|Saket|110059|600017).{0,65}/gi) || [])];
      console.log(JSON.stringify({ url, status, emails, phones, addresses }));
      count++;
    } catch (error) { console.log(JSON.stringify({ url, error: error.message })); }
  }
}
await Promise.all(Array.from({ length: 5 }, worker));
console.log(JSON.stringify({ checkedPages: count, discoveredPages: urls.size }));
