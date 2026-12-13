// CI gate: curated data must be well-formed (fails on junk labels); stale evidence is only a warning (page shows "re-verify").
import fs from 'node:fs';
import path from 'node:path';
import { validateEntry, staleEvidence } from './curated.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const tools = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/tools.json'), 'utf8'));
const cur = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/curated.json'), 'utf8'));
const ids = new Set(tools.map(t => t.id));
let errs = [];
if (ids.size !== tools.length) errs.push('duplicate tool ids');
for (const [id, e] of Object.entries(cur)) {
  if (!ids.has(id)) errs.push(`${id}: not in tools.json`);
  errs.push(...validateEntry(id, e));
  const st = staleEvidence(id, e);
  if (st.length) console.warn(`warn ${id}: stale evidence ${JSON.stringify(st)}`);
}
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
console.log(`ok: ${Object.keys(cur).length} curated tools`);
