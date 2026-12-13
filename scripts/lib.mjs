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

const INLINE = new Set(['b', 'i', 'em', 'strong', 'code', 'sup', 'sub', 'small', 'u', 'mark', 'abbr', 'wbr', 'time']);
const CTA = /^(are you|looking|introducing|start|deploy|get|try|sign|log|contact|book|talk|learn|view|see|request|read|explore|compare|download|create|join|buy|upgrade|choose|select|schedule|watch|take|build)\b/i;
const AMOUNT = /[$€£]\s?\d/;
const UNIT = /\d[\d,.]*\s?(k|m|b|g|t)?(b|ib)?\s?(\/\s?\w+\s)?\b(gb|mb|tb|gib|mib|requests?|req|invocations?|users?|mau|seats?|projects?|events?|emails?|credits?|tokens?|minutes?|mins?|hours?|builds?|databases?|rows?|apps?|members?|monitors?|workers?|functions?|domains?|sites?|calls?|messages?|records?|cpu|vcpu|ram|connections?)\b|\b\d+\s?(k|m|million|billion)\b|\bunlimited\b/i;

// Visible text -> deduped lines, splitting on every non-inline element boundary and <br>.
export function extractLines(html) {
  const $ = cheerio.load(html);
  $('script,style,noscript,svg,iframe,template,nav,header,footer,[aria-hidden="true"]').remove();
  let buf = '';
  const out = [];
  const flush = () => { const t = buf.replace(/\s+/g, ' ').trim(); if (t) out.push(t); buf = ''; };
  const walk = node => {
    if (node.type === 'text') { buf += node.data; return; }
    if (node.type !== 'tag') return;
    const brk = !INLINE.has(node.name);
    if (brk || node.name === 'br') flush();
    (node.children || []).forEach(walk);
    if (brk) flush();
  };
  $('body').each((_, el) => walk(el));
  flush();
  // glue "/month", "per GB" style fragments to the previous line
  const glued = [];
  for (const l of out) {
    if (glued.length && /^(\/|per\b|a month|billed|\+)/i.test(l) && l.length < 40) glued[glued.length - 1] += ' ' + l;
    else glued.push(l);
  }
  const seen = new Set();
  return glued.filter(l => (seen.has(l) ? false : (seen.add(l), true)));
}

export const isSignal = l => l.length <= 200 && !CTA.test(l) && (AMOUNT.test(l) || UNIT.test(l));

// Only price/limit lines. Very short ones (e.g. "$20") get the preceding line as context (e.g. "Pro").
export function keyLines(lines) {
  const out = [];
  lines.forEach((l, i) => {
    if (!isSignal(l)) return;
    const prev = lines[i - 1];
    out.push(l.length < 14 && prev && prev.length < 60 && !CTA.test(prev) && !isSignal(prev) ? `${prev} — ${l}` : l);
  });
  return [...new Set(out)];
}

export function lineType(l) {
  if (AMOUNT.test(l)) return 'price';
  if (UNIT.test(l)) return 'limit';
  return 'other';
}

export function diffLines(oldL, newL) {
  const o = new Set(oldL), n = new Set(newL);
  return { removed: oldL.filter(l => !n.has(l)), added: newL.filter(l => !o.has(l)) };
}

export const sha = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);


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
