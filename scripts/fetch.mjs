// Fetches each tool's public pricing page (robots.txt permitting), stores price/limit lines,
// and records confirmed changes. Never fabricates data: failures are recorded as such.
import fs from 'node:fs';
import path from 'node:path';
import { UA, parseRobots, robotsAllows, extractLines, keyLines, step, sha } from './lib.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const tools = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/tools.json'), 'utf8'));
const only = process.argv[2];
for (const d of ['data/state', 'data/snapshots']) fs.mkdirSync(path.join(ROOT, d), { recursive: true });
const changesFile = path.join(ROOT, 'data/changes.json');
const changes = fs.existsSync(changesFile) ? JSON.parse(fs.readFileSync(changesFile, 'utf8')) : [];
const now = new Date().toISOString();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const robotsCache = new Map();

async function get(url) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 30000);
  try { return await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html,*/*' }, redirect: 'follow', signal: ctl.signal }); }
  finally { clearTimeout(t); }
}

async function allowed(url) {
  const u = new URL(url);
  if (!robotsCache.has(u.origin)) {
    let groups = [];
    try {
      const r = await get(u.origin + '/robots.txt');
      if (r.ok) groups = parseRobots(await r.text());
      else if (r.status >= 500) groups = parseRobots('User-agent: *\nDisallow: /');
    } catch { groups = parseRobots('User-agent: *\nDisallow: /'); }
    robotsCache.set(u.origin, groups);
  }
  return robotsAllows(robotsCache.get(u.origin), u.pathname + u.search);
}

for (const tool of tools) {
  if (only && tool.id !== only) continue;
  const sf = path.join(ROOT, 'data/state', tool.id + '.json');
  const state = fs.existsSync(sf) ? JSON.parse(fs.readFileSync(sf, 'utf8')) : {};
  state.checkedAt = now;
  try {
    if (!(await allowed(tool.url))) { state.status = 'blocked-by-robots'; state.error = 'robots.txt disallows this URL'; }
    else {
      const res = await get(tool.url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const lines = extractLines(await res.text());
      const key = keyLines(lines);
      if (key.length < 5) throw new Error(`only ${key.length} price/limit lines extracted (page likely JS-rendered or layout changed)`);
      const r = step(state, key, now);
      Object.assign(state, r.state, { status: 'ok', error: null, okAt: now });
      if (r.event === 'baseline') state.since = now;
      if (r.event === 'changed') {
        changes.push({ id: sha(tool.id + now), tool: tool.id, detectedAt: now, url: tool.url, ...r.diff });
        state.lastChange = now;
      }
      fs.writeFileSync(path.join(ROOT, 'data/snapshots', tool.id + '.txt'), key.join('\n') + '\n');
      console.log(tool.id, r.event, key.length);
    }
  } catch (e) {
    state.status = 'error'; state.error = String(e.message || e);
  }
  if (state.status !== 'ok') console.log(tool.id, state.status, state.error);
  fs.writeFileSync(sf, JSON.stringify(state, null, 1) + '\n');
  await sleep(1500);
}
fs.writeFileSync(changesFile, JSON.stringify(changes, null, 1) + '\n');
