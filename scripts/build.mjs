// Static site generator: data/ -> dist/. No LLM-written prose; every line shown is verbatim from the cited source.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');
const SITE = (process.env.SITE_URL || 'https://pricing-watch.pages.dev').replace(/\/$/, '');
const BASE = new URL(SITE).pathname.replace(/\/$/, '');
const tools = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/tools.json'), 'utf8'));
const changesFile = path.join(ROOT, 'data/changes.json');
const changes = (fs.existsSync(changesFile) ? JSON.parse(fs.readFileSync(changesFile, 'utf8')) : [])
  .sort((a, b) => b.detectedAt.localeCompare(a.detectedAt));
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const day = iso => (iso ? iso.slice(0, 10) : '—');
const byId = Object.fromEntries(tools.map(t => [t.id, t]));
const stateOf = id => { const f = path.join(ROOT, 'data/state', id + '.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}; };
const FREE = /\b(free|hobby|starter|\$0|€0|unlimited)\b|\$0/i;

fs.rmSync(DIST, { recursive: true, force: true });
const write = (p, c) => { fs.mkdirSync(path.dirname(path.join(DIST, p)), { recursive: true }); fs.writeFileSync(path.join(DIST, p), c); };

const css = `:root{color-scheme:light dark;--bg:#fff;--fg:#1f2328;--mut:#656d76;--bd:#d0d7de;--add:#dafbe1;--rm:#ffebe9;--link:#0969da}
@media(prefers-color-scheme:dark){:root{--bg:#0d1117;--fg:#e6edf3;--mut:#8b949e;--bd:#30363d;--add:#12261e;--rm:#2d1214;--link:#58a6ff}}
body{font:15px/1.5 system-ui,sans-serif;max-width:56rem;margin:0 auto;padding:1rem;background:var(--bg);color:var(--fg)}a{color:var(--link)}
table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid var(--bd);padding:.3rem .5rem;text-align:left;vertical-align:top}
ul{padding-left:1.1rem}li{overflow-wrap:anywhere}.d{font:13px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;list-style:none;padding:.1rem .4rem;margin:0}.d.add{background:var(--add)}.d.rm{background:var(--rm)}
.muted{color:var(--mut);font-size:.875rem}.bad{color:#d1242f}nav a{margin-right:1rem}footer{margin-top:3rem;border-top:1px solid var(--bd);padding-top:1rem}
input,select{font:inherit;padding:.3rem;background:var(--bg);color:var(--fg);border:1px solid var(--bd);border-radius:4px}h1{font-size:1.3rem}h2{font-size:1.15rem}h3{font-size:1rem;margin:1rem 0 .3rem}`;
const rawPage = (title, body, p, desc = 'Dev tool pricing and free-tier limits, diffed daily. Verbatim lines, source-linked, RSS.') => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}${p}">
<link rel="alternate" type="application/rss+xml" title="Pricing changes" href="${SITE}/feed.xml"><style>${css}</style></head><body>
<header><h1><a href="/" style="color:inherit;text-decoration:none">Pricing Watch</a></h1>
<nav><a href="/">Tools</a><a href="/changes/">Changes</a><a href="/about/">Methodology</a><a href="/feed.xml">RSS</a></nav></header><main>${body}</main>
<footer class="muted">Scraped; may be incomplete or stale — verify on the vendor's site. Not affiliated with any vendor. No ads, no affiliate links, no tracking. Open source: <a href="https://github.com/GerardD95/pricing-watch">GerardD95/pricing-watch</a>.</footer></body></html>`;

const page = (...a) => rawPage(...a).replace(/href="\/(?!\/)/g, `href="${BASE}/`);
const changeHtml = c => `<h3><a href="/tools/${c.tool}/">${esc(byId[c.tool]?.name || c.tool)}</a> <span class="muted">${day(c.detectedAt)} · <a href="${esc(c.url)}" rel="noopener">source</a></span></h3>
<ul style="padding:0">${c.removed.map(l => `<li class="d rm">- ${esc(l)}</li>`).join('')}${c.added.map(l => `<li class="d add">+ ${esc(l)}</li>`).join('')}</ul>`;

// index
const rows = tools.map(t => {
  const s = stateOf(t.id);
  const status = s.status === 'ok' ? 'ok' : `<span class="bad">${esc(s.status || 'not yet checked')}</span>`;
  return `<tr><td><a href="/tools/${t.id}/">${esc(t.name)}</a></td><td>${esc(t.category)}</td><td>${day(s.okAt)}</td><td>${day(s.lastChange)}</td><td>${status}</td></tr>`;
}).join('');
const cats = [...new Set(tools.map(t => t.category))].sort();
write('index.html', page('Pricing Watch — dev tool pricing & free-tier changes',
  `<p>Pricing pages of ${tools.length} dev tools, fetched daily, diffed, in git. Changes are published after 2 consecutive confirmations. Verbatim lines, source on every item. <a href="/about/">Methodology</a> · <a href="/feed.xml">RSS</a></p>
<h2>Latest changes</h2>${changes.slice(0, 5).map(changeHtml).join('') || '<p class="muted">No confirmed changes yet. Baseline taken ' + day(stateOf(tools[0].id).since) + '.</p>'}
<h2>Tools</h2><p><input id="q" placeholder="filter…" aria-label="filter tools"> <select id="c" aria-label="category"><option value="">all</option>${cats.map(c => `<option>${esc(c)}</option>`).join('')}</select></p>
<table id="t"><tr><th>Tool</th><th>Category</th><th>Checked</th><th>Changed</th><th>Status</th></tr>${rows}</table>
<script>const q=document.getElementById('q'),c=document.getElementById('c'),rs=[...document.querySelectorAll('#t tr')].slice(1);function f(){rs.forEach(r=>{const t=r.textContent.toLowerCase();r.hidden=!(t.includes(q.value.toLowerCase())&&(!c.value||r.cells[1].textContent===c.value))})}q.oninput=c.onchange=f</script>`, '/'));

// tool pages
for (const t of tools) {
  const s = stateOf(t.id);
  const snap = path.join(ROOT, 'data/snapshots', t.id + '.txt');
  const lines = fs.existsSync(snap) ? fs.readFileSync(snap, 'utf8').split('\n').filter(Boolean) : [];
  const free = lines.filter(l => FREE.test(l)).slice(0, 25);
  const hist = changes.filter(c => c.tool === t.id);
  write(`tools/${t.id}/index.html`, page(`${t.name} pricing & free tier changes — Pricing Watch`,
    `<h2>${esc(t.name)} <span class="muted">${esc(t.category)}</span></h2>
<p>Source: <a href="${esc(t.url)}" rel="noopener">${esc(t.url)}</a><br><span class="muted">Checked: ${day(s.okAt)} · Since: ${day(s.since)} · Status: ${esc(s.status || 'unchecked')}${s.error ? ' — ' + esc(s.error) : ''}</span></p>
<h3>Changes · <a href="/tools/${t.id}/feed.xml">RSS</a></h3>${hist.map(changeHtml).join('') || '<p class="muted">None since tracking began.</p>'}
<h3>Free / entry lines (verbatim)</h3><ul>${free.map(l => `<li>${esc(l)}</li>`).join('') || '<li class="muted">none extracted</li>'}</ul>
<details><summary>All ${lines.length} tracked price &amp; limit lines</summary><ul>${lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul></details>
<p class="muted">Raw extracted lines are versioned at <a href="https://github.com/GerardD95/pricing-watch/commits/main/data/snapshots/${t.id}.txt">data/snapshots/${t.id}.txt</a>.</p>`,
    `/tools/${t.id}/`, `Tracked pricing and free-tier lines for ${t.name}, with change history and source link.`));
}

write('changes/index.html', page('All detected pricing changes — Pricing Watch', `<h2>All confirmed changes</h2>${changes.map(changeHtml).join('') || '<p class="muted">None yet.</p>'}`, '/changes/'));
write('about/index.html', page('Methodology — Pricing Watch', `<h2>Methodology</h2><ul>
<li>Only public pricing pages are fetched, at most once per day per page, with an identifying User-Agent, after checking <code>robots.txt</code>. Pages disallowed by robots.txt are skipped.</li>
<li>From each page we extract visible text lines containing prices or limits (e.g. $, GB, requests, seats, “free”). Lines are shown verbatim.</li>
<li>A change is published only after it is seen on two consecutive daily checks, to filter A/B tests and glitches.</li>
<li>Pages are fetched from US-based servers; vendors may show different currency or plans elsewhere.</li>
<li>No numbers are estimated or generated. If extraction fails, the tool is marked with an error instead.</li>
<li>Full history lives in the <a href="https://github.com/GerardD95/pricing-watch">git repository</a>.</li></ul>
<p>Affiliate disclosure: if affiliate links are ever added, they will be marked <code>rel="sponsored"</code> and disclosed on the page. No affiliate links exist today.</p>`, '/about/'));

const mkItems = list => list.slice(0, 50).map(c => `<item><title>${esc(byId[c.tool]?.name || c.tool)}: pricing page changed (${day(c.detectedAt)})</title><link>${SITE}/tools/${c.tool}/</link><guid isPermaLink="false">${c.id}</guid><pubDate>${new Date(c.detectedAt).toUTCString()}</pubDate><description>${esc(
  c.removed.map(l => '− ' + l).concat(c.added.map(l => '+ ' + l)).join('\n') + '\nSource: ' + c.url)}</description></item>`).join('');
const rss = (title, link, list) => `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(title)}</title><link>${link}</link><description>Confirmed pricing and free-tier changes</description>${mkItems(list)}</channel></rss>`;
write('feed.xml', rss('Pricing Watch', SITE, changes));
for (const t of tools) write(`tools/${t.id}/feed.xml`, rss(`Pricing Watch: ${t.name}`, `${SITE}/tools/${t.id}/`, changes.filter(c => c.tool === t.id)));
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', '/changes/', '/about/', ...tools.map(t => `/tools/${t.id}/`)].map(u => `<url><loc>${SITE}${u}</loc></url>`).join('')}</urlset>`);
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);

// Weekly digest (newsletter-ready markdown)
const week = changes.filter(c => Date.now() - Date.parse(c.detectedAt) < 7 * 864e5);
write('digest.md', `# Pricing Watch digest\n\n${week.map(c => `## ${byId[c.tool]?.name}\n${c.removed.map(l => `- ~~${l}~~`).join('\n')}\n${c.added.map(l => `- ${l}`).join('\n')}\n\nSource: ${c.url}\n`).join('\n') || 'No confirmed changes this week.\n'}`);
console.log('built', tools.length, 'tool pages,', changes.length, 'changes');
