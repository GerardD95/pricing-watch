// Static site generator: data/ -> dist/. No LLM-written prose; every pricing line is verbatim from the cited source.
import fs from 'node:fs';
import path from 'node:path';
import { staleEvidence } from './curated.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');
const SITE = (process.env.SITE_URL || 'https://gerardd95.github.io/pricing-watch').replace(/\/$/, '');
const BASE = new URL(SITE).pathname.replace(/\/$/, '');
const REPO = 'https://github.com/GerardD95/pricing-watch';
const readJson = (f, d) => (fs.existsSync(path.join(ROOT, f)) ? JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')) : d);

const tools = readJson('data/tools.json', []);
const summaries = readJson('data/curated.json', {});
const changes = readJson('data/changes.json', []).sort((a, b) => b.detectedAt.localeCompare(a.detectedAt));
const byId = Object.fromEntries(tools.map(t => [t.id, t]));
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const day = iso => (iso ? iso.slice(0, 10) : '—');
const stateOf = id => readJson(`data/state/${id}.json`, {});
const linesOf = id => { const f = path.join(ROOT, 'data/snapshots', id + '.txt'); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean) : []; };
const slug = c => c.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const states = Object.fromEntries(tools.map(t => [t.id, stateOf(t.id)]));

const lineType = l => (/[$€£]\s?\d/.test(l) ? 'price' : /\d|unlimited/i.test(l) ? 'limit' : 'other');
const classify = c => {
  const all = [...c.removed, ...c.added];
  if (all.some(l => /\bfree\b|\$0\b|€0\b/i.test(l))) return 'Free tier';
  if (all.some(l => lineType(l) === 'price')) return 'Price';
  if (all.some(l => lineType(l) === 'limit')) return 'Limit';
  return 'Other';
};
const headline = c => {
  const n = byId[c.tool]?.name || c.tool;
  return c.removed.length === 1 && c.added.length === 1
    ? `${n}: ${classify(c)} changed — “${c.removed[0]}” → “${c.added[0]}”`
    : `${n}: ${classify(c)} change (${c.removed.length} removed, ${c.added.length} added)`;
};
// A summary counts as verified only while all its evidence strings still appear in the latest snapshot.
const summaryOf = id => {
  const m = summaries[id]; if (!m) return null;
  return { ...m, stale: staleEvidence(id, m).length > 0 };
};
const cutoff = Date.now() - 30 * 864e5;
const recent = id => { const s = states[id]; return s.lastChange && Date.parse(s.lastChange) > cutoff ? day(s.lastChange) : null; };
const reportLink = t => `${REPO}/issues/new?title=${encodeURIComponent('Wrong line: ' + t.name)}&body=${encodeURIComponent(`Tool: ${t.name}\nSource: ${t.url}\nWrong or missing line(s):\n\n`)}`;
const status = s => (s.status === 'ok' ? '● ok' : `<strong class="bad">✕ ${esc(s.status || 'unchecked')}</strong>`);
const ago = iso => { if (!iso) return '—'; const h = Math.round((Date.now() - Date.parse(iso)) / 36e5); return h < 48 ? `${Math.max(h, 0)}h ago` : day(iso); };

fs.rmSync(DIST, { recursive: true, force: true });
const write = (p, c) => { fs.mkdirSync(path.dirname(path.join(DIST, p)), { recursive: true }); fs.writeFileSync(path.join(DIST, p), c); };

const css = `:root{color-scheme:light dark;--bg:#fff;--fg:#1f2328;--mut:#656d76;--bd:#d0d7de;--add:#dafbe1;--rm:#ffebe9;--link:#0969da}
@media(prefers-color-scheme:dark){:root{--bg:#0d1117;--fg:#e6edf3;--mut:#8b949e;--bd:#30363d;--add:#12261e;--rm:#2d1214;--link:#58a6ff}}
body{font:15px/1.5 system-ui,sans-serif;max-width:56rem;margin:0 auto;padding:1rem;background:var(--bg);color:var(--fg)}a{color:var(--link)}
table{border-collapse:collapse;width:100%}caption{text-align:left;color:var(--mut);padding:.3rem 0}td,th{border-bottom:1px solid var(--bd);padding:.3rem .5rem;text-align:left;vertical-align:top}
th[aria-sort],th.s{cursor:pointer}ul{padding-left:1.1rem}li{overflow-wrap:anywhere}
.d{font:13px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;list-style:none;padding:.1rem .4rem;margin:0}.d.add{background:var(--add)}.d.rm{background:var(--rm)}
.muted{color:var(--mut);font-size:.875rem}.bad{color:#d1242f}nav a{margin-right:1rem}footer{margin-top:3rem;border-top:1px solid var(--bd);padding-top:1rem}
.badge{border:1px solid var(--bd);border-radius:1rem;padding:0 .5rem;font-size:.8rem;margin-left:.3rem}.cta{display:inline-block;border:1px solid var(--link);border-radius:6px;padding:.3rem .8rem;margin-right:.5rem;text-decoration:none}
label{font-weight:600;margin-right:.3rem}input,select{font:inherit;padding:.3rem;background:var(--bg);color:var(--fg);border:1px solid var(--bd);border-radius:4px}h1{font-size:1.3rem}h2{font-size:1.15rem}h3{font-size:1rem;margin:1rem 0 .3rem}`;

const rawPage = (title, body, p, desc) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}${p}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="${SITE}${p}"><meta name="twitter:card" content="summary">
<link rel="alternate" type="application/rss+xml" title="Pricing Watch: all changes" href="${SITE}/feed.xml"><style>${css}</style></head><body>
<header><h1><a href="/" style="color:inherit;text-decoration:none">Pricing Watch</a></h1>
<nav><a href="/">Tools</a><a href="/changes/">Changes</a><a href="/about/">Methodology</a><a href="/feed.xml">RSS</a></nav></header><main>${body}</main>
<footer class="muted">Scraped; may be incomplete or stale — verify on the vendor's site. Not affiliated with any vendor. No ads, affiliate links or tracking. <a href="${REPO}">Source</a> · <a href="${REPO}/issues/new">Report an issue</a></footer></body></html>`;
const page = (...a) => rawPage(...a).replace(/href="\/(?!\/)/g, `href="${BASE}/`);
const DESC = 'Dev tool pricing and free-tier limits, checked daily. Verbatim lines, source-linked, RSS.';

const changeHtml = c => `<h3 id="c-${c.id}">${esc(headline(c))}</h3>
<p class="muted">${day(c.detectedAt)} <span class="badge">${classify(c)}</span><span class="badge">confirmed on 2 daily checks</span> · <a href="${esc(c.url)}" rel="noopener">source</a> · <a href="/tools/${c.tool}/">${esc(byId[c.tool]?.name || c.tool)}</a></p>
<ul style="padding:0">${c.removed.map(l => `<li class="d rm">- ${esc(l)}</li>`).join('')}${c.added.map(l => `<li class="d add">+ ${esc(l)}</li>`).join('')}</ul>`;

// ---------- home ----------
const okCount = tools.filter(t => states[t.id].status === 'ok').length;
const lastRun = tools.map(t => states[t.id].checkedAt).filter(Boolean).sort().pop();
const cats = [...new Set(tools.map(t => t.category))].sort();
const rows = tools.map(t => {
  const s = states[t.id], m = summaryOf(t.id), r = recent(t.id);
  const free = m ? `${esc(m.summary)}${m.stale ? ' <span class="badge" title="source lines changed since verification">re-verify</span>' : ''}` : '<span class="muted">—</span>';
  return `<tr><td><a href="/tools/${t.id}/">${esc(t.name)}</a></td><td>${esc(t.category)}</td><td>${free}</td><td data-v="${r || ''}">${r || '<span class="muted">none in 30d</span>'}</td><td data-v="${s.okAt || ''}">${ago(s.okAt)}</td><td>${status(s)}</td></tr>`;
}).join('');
const home = `<p><strong>Know when your dev tools change pricing or cut free tiers.</strong> ${tools.length} SaaS tools checked daily; every change shown word-for-word with a source link.</p>
<p><a class="cta" href="/feed.xml">Subscribe via RSS</a><a class="cta" href="${REPO}/subscription">Watch on GitHub</a><span class="muted">Last scrape: ${lastRun ? lastRun.slice(0, 16).replace('T', ' ') + ' UTC' : '—'} · ${okCount}/${tools.length} ok</span></p>
<h2>Latest changes</h2>${changes.slice(0, 5).map(changeHtml).join('') || '<p class="muted">No confirmed changes in the last 30 days. A change is listed once it shows up on two consecutive daily checks.</p>'}
<h2>Tools</h2><p><label for="q">Search tools</label><input id="q" type="search"> <input id="r" type="checkbox"> <label for="r">Changed in last 30 days</label> <label for="c">Category</label><select id="c"><option value="">all</option>${cats.map(c => `<option>${esc(c)}</option>`).join('')}</select>
 · Compare: ${cats.map(c => `<a href="/category/${slug(c)}/">${esc(c)}</a>`).join(', ')}</p>
<table id="t"><caption>Free-tier summaries are hand-verified against the source lines; “—” means not verified yet (no automated guesses). Click a header to sort.</caption>
<thead><tr><th scope="col" class="s">Tool</th><th scope="col" class="s">Category</th><th scope="col">Free tier (one line)</th><th scope="col" class="s">Changed</th><th scope="col" class="s">Checked</th><th scope="col">Status</th></tr></thead><tbody>${rows}</tbody></table>
<script>const r=document.getElementById('r'),q=document.getElementById('q'),c=document.getElementById('c'),b=document.querySelector('#t tbody'),rs=[...b.rows];
function f(){rs.forEach(x=>{x.hidden=!(x.textContent.toLowerCase().includes(q.value.toLowerCase())&&(!c.value||x.cells[1].textContent===c.value)&&(!r.checked||x.cells[3].dataset.v))})}q.oninput=c.onchange=r.onchange=f;
document.querySelectorAll('th.s').forEach((h,i)=>h.onclick=()=>{const d=h.dataset.d==='1'?-1:1;h.dataset.d=d;h.setAttribute('aria-sort',d>0?'ascending':'descending');rs.sort((a,z)=>{const x=a.cells[i].dataset.v??a.cells[i].textContent,y=z.cells[i].dataset.v??z.cells[i].textContent;return x.localeCompare(y)*d}).forEach(r=>b.append(r))})</script>`;
const ld = `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Pricing Watch', url: SITE + '/', description: 'Dev tool pricing and free-tier changes, checked daily.' })}</script>`;
write('index.html', page('Pricing Watch — dev tool pricing & free-tier changes', home, '/', 'Know when your dev tools change pricing or cut free tiers. Checked daily, word-for-word diffs, source-linked, RSS.').replace('</head>', ld + '</head>'));

// ---------- tool pages ----------
const ORPHAN = /^(then|for|or|and|per|from|\+|\)|\/|-|\d[\d.,\s]*[a-z/ ]{0,12}$)/i;
const readable = l => !ORPHAN.test(l) && /[A-Za-z]{3,}/.test(l);
for (const t of tools) {
  const s = states[t.id], lines = linesOf(t.id), m = summaryOf(t.id);
  const rest = lines.filter(l => readable(l));
  const hist = changes.filter(c => c.tool === t.id);
  const body = `<h2>${esc(t.name)} pricing &amp; free tier (tracked daily) <span class="badge">${esc(t.category)}</span></h2>
<p>${m ? `<strong>${esc(m.summary)}</strong>${m.stale ? ' <span class="badge">re-verify: source lines changed</span>' : ''}<br>` : ''}
<span class="muted">Source: <a href="${esc(t.url)}" rel="noopener">${esc(t.url)}</a> · Checked ${ago(s.okAt)} · Tracking since ${day(s.since)} · ${status(s)}${s.error ? ' — ' + esc(s.error) : ''}</span></p>
<p><a class="cta" href="/tools/${t.id}/feed.xml">Subscribe to ${esc(t.name)} changes</a><a href="${reportLink(t)}" rel="noopener">Report a wrong line</a></p>
<h3>Change history</h3>${hist.map(changeHtml).join('') || '<p class="muted">No confirmed changes since tracking began.</p>'}
${m ? `<h3>Plans (hand-verified ${esc(m.verifiedAt)} against the source lines)</h3><table><thead><tr><th scope="col">Plan</th><th scope="col">Price</th><th scope="col">Included</th></tr></thead><tbody>${m.plans.map(p => `<tr><td>${esc(p.name)}</td><td>${esc(p.price)}</td><td>${esc((p.included || []).join('; ')) || '<span class="muted">—</span>'}</td></tr>`).join('')}</tbody></table>`
  : '<p class="muted">No hand-verified plan table for this tool yet; automated extraction here is not reliable enough to label plans. See the source page.</p>'}
<details><summary>Raw extracted price/limit lines (${rest.length}, unverified, may be fragments)</summary><ul>${rest.map(l => `<li>${esc(l)}</li>`).join('')}</ul></details>`;
  const desc = m ? `${t.name}: ${m.summary}. Change history and source link, checked daily.` : `${t.name} pricing and free-tier lines with change history and source link, checked daily.`;
  write(`tools/${t.id}/index.html`, page(`${t.name} pricing & free tier (tracked daily) — Pricing Watch`, body, `/tools/${t.id}/`, desc));
}

// ---------- category + compare pages (only tools with verified summaries get compared) ----------
const toolRow = t => { const m = summaryOf(t.id), r = recent(t.id); return `<tr><td><a href="/tools/${t.id}/">${esc(t.name)}</a></td><td>${m ? esc(m.summary) : '<span class="muted">not verified yet</span>'}</td><td>${r || 'none in 30d'}</td><td><a href="${esc(t.url)}" rel="noopener">source</a></td></tr>`; };
const tbl = list => `<table><thead><tr><th scope="col">Tool</th><th scope="col">Free tier</th><th scope="col">Last change</th><th scope="col">Source</th></tr></thead><tbody>${list.map(toolRow).join('')}</tbody></table>`;
const comparePairs = [];
for (const c of cats) {
  const list = tools.filter(t => t.category === c);
  const verified = list.filter(t => summaries[t.id]);
  write(`category/${slug(c)}/index.html`, page(`${c}: free tier limits compared (updated daily) — Pricing Watch`,
    `<h2>${esc(c)}: free tier limits compared</h2>${tbl(list)}${verified.length > 1 ? `<h3>Head to head</h3><ul>${verified.flatMap((a, i) => verified.slice(i + 1).map(b => `<li><a href="/compare/${a.id}-vs-${b.id}/">${esc(a.name)} vs ${esc(b.name)}</a></li>`)).join('')}</ul>` : ''}`,
    `/category/${slug(c)}/`, `Free tier limits of ${list.length} ${c.toLowerCase()} tools side by side, with last-changed dates and source links.`));
  verified.forEach((a, i) => verified.slice(i + 1).forEach(b => {
    comparePairs.push(`/compare/${a.id}-vs-${b.id}/`);
    write(`compare/${a.id}-vs-${b.id}/index.html`, page(`${a.name} vs ${b.name} free tier limits (updated daily) — Pricing Watch`,
      `<h2>${esc(a.name)} vs ${esc(b.name)}: free tier limits</h2>${tbl([a, b])}<p class="muted">Summaries are hand-verified against each vendor's pricing page lines; see the tool pages for the full verbatim data and change history.</p>`,
      `/compare/${a.id}-vs-${b.id}/`, `${a.name} vs ${b.name}: ${summaries[a.id].summary}; ${summaries[b.id].summary}.`));
  }));
}

// ---------- changes, about ----------
write('changes/index.html', page('All confirmed pricing changes — Pricing Watch', `<h2>All confirmed changes</h2>${changes.map(changeHtml).join('') || '<p class="muted">None yet. A change is listed once it shows up on two consecutive daily checks.</p>'}`, '/changes/', 'Every confirmed dev tool pricing and free-tier change, word-for-word, with source links.'));
write('about/index.html', page('Methodology — Pricing Watch', `<h2>Methodology</h2><ul>
<li>Only public pricing pages are fetched, at most once per day per page, with an identifying User-Agent, after checking <code>robots.txt</code>. Disallowed pages are skipped.</li>
<li>We extract visible lines that contain a price, a limit (GB, requests, seats…) or “unlimited”. Marketing/CTA lines are dropped. Lines are shown verbatim.</li>
<li>A change is published once it is confirmed on two consecutive daily checks, which filters A/B tests and glitches. Each is labelled Price, Limit, Free tier or Other.</li>
<li>Fetched from US servers; vendors may show other currency or plans elsewhere.</li>
<li>Nothing is estimated or generated. Plan tables and free-tier summaries are hand-curated from the source lines and flagged “re-verify” if those lines change. If extraction fails the tool shows an error.</li>
<li>Full history: <a href="${REPO}/commits/main/data">git log of data/</a>. Machine-readable: <a href="${REPO}/blob/main/data/tools.json">tools.json</a>. Request a tool: <a href="${REPO}/issues/new?title=Add+tool%3A+">open an issue</a>.</li></ul>
<h3>Covered tools</h3><p>${tools.map(t => `<a href="/tools/${t.id}/">${esc(t.name)}</a>`).join(', ')}</p>
<p>Affiliate disclosure: if affiliate links are ever added they will be marked <code>rel="sponsored"</code> and disclosed. None exist today.</p>`, '/about/', 'How Pricing Watch collects, filters and confirms dev tool pricing changes.'));

// ---------- feeds, sitemap, digest ----------
const item = c => `<item><title>${esc(headline(c))}</title><link>${SITE}/changes/#c-${c.id}</link><guid isPermaLink="false">${c.id}</guid><pubDate>${new Date(c.detectedAt).toUTCString()}</pubDate><description>${esc(c.removed.map(l => '- ' + l).concat(c.added.map(l => '+ ' + l)).join('\n') + '\nSource: ' + c.url)}</description></item>`;
const rss = (title, link, list) => `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(title)}</title><link>${link}</link><description>Confirmed pricing and free-tier changes</description>${list.slice(0, 50).map(item).join('')}</channel></rss>`;
write('feed.xml', rss('Pricing Watch', SITE, changes));
for (const t of tools) write(`tools/${t.id}/feed.xml`, rss(`Pricing Watch: ${t.name}`, `${SITE}/tools/${t.id}/`, changes.filter(c => c.tool === t.id)));
const urls = ['/', '/changes/', '/about/', ...cats.map(c => `/category/${slug(c)}/`), ...comparePairs, ...tools.map(t => `/tools/${t.id}/`)];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${SITE}${u}</loc><lastmod>${(lastRun || new Date().toISOString()).slice(0, 10)}</lastmod></url>`).join('')}</urlset>`);
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
const week = changes.filter(c => Date.now() - Date.parse(c.detectedAt) < 7 * 864e5);
write('digest.md', `# Pricing Watch digest\n\n${week.map(c => `## ${headline(c)}\n${c.removed.map(l => `- ~~${l}~~`).join('\n')}\n${c.added.map(l => `- ${l}`).join('\n')}\n\nSource: ${c.url}\n`).join('\n') || 'No confirmed changes this week.\n'}`);
console.log('built', tools.length, 'tool pages,', comparePairs.length, 'compare pages,', changes.length, 'changes');
