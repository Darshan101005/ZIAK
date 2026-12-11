const response = await fetch('https://ziakshop.com/products/brown-brogues', { signal: AbortSignal.timeout(20000) });
const html = await response.text();
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
console.log(JSON.stringify({ status: response.status, measurementIds: [...new Set(html.match(/G-[A-Z0-9]{8,}/g) || [])], gtmIds: [...new Set(html.match(/GTM-[A-Z0-9]+/g) || [])] }));
for (const [, attributes, body] of scripts) {
  if (!/gtag|google_tag|google-analytics|googletagmanager|webPixelsConfigList|web-pixels-manager-setup/i.test(attributes + body)) continue;
  console.log(JSON.stringify({
    src: attributes.match(/\bsrc="([^\"]+)"/)?.[1] || null,
    id: attributes.match(/\bid="([^\"]+)"/)?.[1] || null,
    definesMainGtag: /function\s+gtag\s*\(|window\.gtag\s*=/.test(body),
    includesMeasurementId: body.includes('G-28G7JR3X0K'),
    measurementContext: body.includes('G-28G7JR3X0K') ? body.slice(Math.max(0, body.indexOf('G-28G7JR3X0K') - 120), body.indexOf('G-28G7JR3X0K') + 160) : null,
    sandboxModes: [...new Set([...body.matchAll(/"(?:sandboxMode|sandbox)"\s*:\s*"([^\"]+)"/g)].map(match => match[1]))]
  }));
}
