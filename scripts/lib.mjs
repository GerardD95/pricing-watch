import * as cheerio from 'cheerio';
import crypto from 'node:crypto';

export const UA = 'pricing-watch/0.1 (+https://github.com/GerardD95/pricing-watch)';
export const UA_TOKEN = 'pricing-watch';

// Minimal robots.txt parser (RFC 9309 semantics: longest match wins, Allow wins ties).
export function parseRobots(txt) {
  const groups = [];
  let cur = null, lastWasUA = false;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').trim();
    const i = line.indexOf(':');
    if (i < 0) continue;
    const k = line.slice(0, i).trim().toLowerCase();
    const v = line.slice(i + 1).trim();
    if (k === 'user-agent') {
      if (!cur || !lastWasUA) { cur = { agents: [], rules: [] }; groups.push(cur); }
      cur.agents.push(v.toLowerCase());
      lastWasUA = true;
    } else if ((k === 'allow' || k === 'disallow') && cur) {
      lastWasUA = false;
      if (v) cur.rules.push({ allow: k === 'allow', pattern: v });
    } else lastWasUA = false;
  }
  return groups;
}

function patternToRegex(p) {
  const end = p.endsWith('$');
  const body = (end ? p.slice(0, -1) : p).replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp('^' + body + (end ? '$' : ''));
}

export function robotsAllows(groups, pathAndQuery, token = UA_TOKEN) {
  let g = groups.filter(x => x.agents.some(a => a !== '*' && token.toLowerCase().includes(a)));
  if (!g.length) g = groups.filter(x => x.agents.includes('*'));
  const rules = g.flatMap(x => x.rules);
  let best = null;
  for (const r of rules) {
    if (!patternToRegex(r.pattern).test(pathAndQuery)) continue;
    if (!best || r.pattern.length > best.pattern.length || (r.pattern.length === best.pattern.length && r.allow)) best = r;
  }
  return best ? best.allow : true;
}

const BLOCK = 'p,li,h1,h2,h3,h4,h5,h6,td,th,tr,div,section,span,a,button,dt,dd,label,summary';
const KEY = /(\$|€|£|\bfree\b|per month|\/\s?mo\b|\/month|\/user|\/seat|\/year|\b(GB|MB|TB|GiB|MiB)\b|\bmillion\b|\b\d+\s?[kKM]\b|requests?|invocations?|users?|MAU|seats?|projects?|events?|emails?|credits?|tokens?|minutes|hours|builds?|limit|unlimited|included)/i;
const HAS_DIGIT_OR_FREE = /(\d|\bfree\b|unlimited)/i;

// Visible text -> deduped lines.
export function extractLines(html) {
  const $ = cheerio.load(html);
  $('script,style,noscript,svg,iframe,template,nav,header,footer,[aria-hidden="true"]').remove();
  const out = [];
  // Leaf-ish elements only, to avoid duplicating text through ancestors.
  $(BLOCK).each((_, el) => {
    const $el = $(el);
    if ($el.children(BLOCK).length) return;
    const t = $el.text().replace(/\s+/g, ' ').trim();
    if (t.length >= 2) out.push(t);
  });
  const seen = new Set();
  return out.filter(l => (seen.has(l) ? false : (seen.add(l), true)));
}

// Only price/limit-relevant lines; keeps the diff focused and low-noise.
// Very short lines (e.g. "$20") get the preceding line as context (e.g. "Pro").
export function keyLines(lines) {
  const out = [];
  lines.forEach((l, i) => {
    if (l.length > 240 || !KEY.test(l) || !HAS_DIGIT_OR_FREE.test(l)) return;
    const prev = lines[i - 1];
    out.push(l.length < 14 && prev && prev.length < 60 && !KEY.test(prev) ? `${prev} — ${l}` : l);
  });
  return [...new Set(out)];
}

export const sha = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);

export function diffLines(oldL, newL) {
  const o = new Set(oldL), n = new Set(newL);
  return { removed: oldL.filter(l => !n.has(l)), added: newL.filter(l => !o.has(l)) };
}

// A change is only confirmed once seen on two consecutive runs (filters A/B tests and flapping).
export function step(state, newKey, now) {
  const next = { ...state };
  const hash = sha(newKey.join('\n'));
  if (!state.current) {
    next.current = newKey; next.hash = hash; next.pending = null;
    return { state: next, event: 'baseline' };
  }
  if (hash === state.hash) { next.pending = null; return { state: next, event: 'unchanged' }; }
  if (state.pending && state.pending.hash === hash) {
    const d = diffLines(state.current, newKey);
    next.current = newKey; next.hash = hash; next.pending = null;
    return { state: next, event: 'changed', diff: d };
  }
  next.pending = { hash, firstSeen: now };
  return { state: next, event: 'pending' };
}
