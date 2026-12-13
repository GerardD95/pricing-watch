import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
export const PLAN_NAME = /^[A-Z][A-Za-z0-9 ()&+-]{1,24}$/;
const JUNK = /^[)(\-–—:\d.,\s]|:$|\b(choose|change|select|perfect|plan\b.*\bfits|get started)\b/i;

// Returns a list of problems with a curated entry; junk labels or missing fields fail CI.
export function validateEntry(id, e) {
  const errs = [];
  if (!e.summary || e.summary.length > 140) errs.push('summary missing or >140 chars');
  if (!e.evidence?.length) errs.push('no evidence strings');
  if (!e.plans?.length) errs.push('no plans');
  for (const p of e.plans || []) {
    if (!PLAN_NAME.test(p.name) || JUNK.test(p.name)) errs.push(`junk plan label: "${p.name}"`);
    if (!/^(from )?[$€£]\s?\d|^\$0|^Free/i.test(p.price || '')) errs.push(`bad price for ${p.name}: "${p.price}"`);
  }
  return errs.map(x => `${id}: ${x}`);
}

export const snapshotText = id => {
  const f = path.join(ROOT, 'data/snapshots', id + '.txt');
  return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
};
export const staleEvidence = (id, e) => (e.evidence || []).filter(x => !snapshotText(id).includes(x));
