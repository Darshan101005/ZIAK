import fs from 'node:fs';
import crypto from 'node:crypto';
const root = '.live-contact-audit-20261202/';
const result = {};
for (const name of ['page.contact.json', 'page.size-guide.json', 'page.store.json']) {
  const raw = fs.readFileSync(root + 'templates/' + name, 'utf8');
  const data = JSON.parse(raw.replace(/^\s*\/\*[\s\S]*?\*\/\s*/, ''));
  const nonEmailSettings = JSON.stringify(data, (key, value) => ['support_email', 'contact_email'].includes(key) ? undefined : value);
  result[name] = {
    nonEmailHash: crypto.createHash('sha256').update(nonEmailSettings).digest('hex'),
    imageReferences: raw.match(/shopify:\/\/[^"\s]+/g) || [],
  };
}
console.log(JSON.stringify(result));
