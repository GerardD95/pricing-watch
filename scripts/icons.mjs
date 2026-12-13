// Fetches each vendor's own /favicon.ico once and commits it, so the site never hot-links vendors.
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..');
const tools = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/tools.json'), 'utf8'));
fs.mkdirSync(path.join(ROOT, 'data/icons'), { recursive: true });
for (const t of tools) {
  const out = path.join(ROOT, 'data/icons', t.id + '.ico');
  if (fs.existsSync(out)) continue;
  const host = new URL(t.url).hostname.replace(/^developers\./, '').replace(/^www\./, '');
  for (const h of [new URL(t.url).hostname, host]) {
    try {
      const r = await fetch(`https://${h}/favicon.ico`, { headers: { 'user-agent': 'pricing-watch/0.1 (+https://github.com/GerardD95/pricing-watch)' }, signal: AbortSignal.timeout(10000) });
      const b = Buffer.from(await r.arrayBuffer());
      if (r.ok && /image\//.test(r.headers.get('content-type') || '') && b.length > 80 && b.length < 60000) { fs.writeFileSync(out, b); console.log('icon', t.id, b.length); break; }
    } catch {}
  }
}
// Identical bytes across vendors means a shared placeholder/fallback: drop those, a monogram is used instead.
import crypto from 'node:crypto';
const seen = {};
for (const f of fs.readdirSync(path.join(ROOT, 'data/icons'))) {
  const h = crypto.createHash('md5').update(fs.readFileSync(path.join(ROOT, 'data/icons', f))).digest('hex');
  (seen[h] ||= []).push(f);
}
for (const fs_ of Object.values(seen)) if (fs_.length > 1) fs_.forEach(f => { fs.unlinkSync(path.join(ROOT, 'data/icons', f)); });
