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
const status = s => (s.status === 'ok' ? '<span class="dot"></span>ok' : `<strong class="bad">▲ ${esc(s.status || 'unchecked')}</strong>`);
const ago = iso => { if (!iso) return '—'; const h = Math.round((Date.now() - Date.parse(iso)) / 36e5); return h < 48 ? `${Math.max(h, 0)}h ago` : day(iso); };

const ICONS = new Set(fs.existsSync(path.join(ROOT, 'data/icons')) ? fs.readdirSync(path.join(ROOT, 'data/icons')).map(f => f.replace(/\.ico$/, '')) : []);
fs.rmSync(DIST, { recursive: true, force: true });
for (const id of ICONS) { fs.mkdirSync(path.join(DIST, 'i'), { recursive: true }); fs.copyFileSync(path.join(ROOT, 'data/icons', id + '.ico'), path.join(DIST, 'i', id + '.ico')); }
const write = (p, c) => { fs.mkdirSync(path.dirname(path.join(DIST, p)), { recursive: true }); fs.writeFileSync(path.join(DIST, p), c); };

const okCount = tools.filter(t => states[t.id].status === 'ok').length;
const css = `:root{color-scheme:dark light;--bg:#0d1117;--panel:#161b22;--fg:#e6edf3;--mut:#8b949e;--bd:#30363d;--rule:#484f58;--acc:#e3b341;--up:#f85149;--down:#3fb950;--add:#12261e;--rm:#2d1214;--hl:#2b2410;--sel:#1c2128}
@media(prefers-color-scheme:light){:root{--bg:#fff;--panel:#f6f8fa;--fg:#1f2328;--mut:#59636e;--bd:#d1d9e0;--rule:#818b98;--acc:#9a6700;--up:#cf222e;--down:#1a7f37;--add:#dafbe1;--rm:#ffebe9;--hl:#fff8c5;--sel:#f3f4f6}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%;overflow-wrap:anywhere}
body{font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",sans-serif;max-width:64rem;margin:0 auto;padding:0 1.25rem 3rem;background:var(--bg);color:var(--fg)}
code,.m,td.m,.d,.kbd,.badge,.dateline,.tick{font-family:ui-monospace,"SF Mono",Menlo,Consolas,monospace;font-variant-numeric:tabular-nums}
a{color:var(--fg);text-decoration-color:var(--rule);text-underline-offset:3px;text-decoration-thickness:1px}a:hover{text-decoration-color:var(--acc);color:var(--acc)}
:focus-visible{outline:2px solid var(--acc);outline-offset:2px;border-radius:2px}
.mast{padding:.9rem 0 .5rem;border-bottom:1px solid var(--bd);margin-bottom:1.2rem}
.mast .top{display:flex;justify-content:space-between;align-items:baseline;gap:1rem;flex-wrap:wrap}
.brand{font:700 1.15rem/1 ui-monospace,"SF Mono",Menlo,monospace;text-decoration:none;letter-spacing:-.02em}.brand b{color:var(--down)}
.dateline{font-size:.72rem;color:var(--mut)}
nav{margin-top:.6rem;font-size:.85rem}nav a{margin-right:1rem;text-decoration:none;color:var(--mut)}nav a:hover{color:var(--fg)}
h1,h2,h3{line-height:1.25}
.lede{font:700 clamp(1.4rem,3.6vw,2rem)/1.15 system-ui,-apple-system,sans-serif;letter-spacing:-.02em;margin:.2rem 0 .4rem;max-width:30ch}
.sub{color:var(--mut);max-width:60ch;margin:0 0 .9rem}
h2{font-size:.78rem;text-transform:uppercase;letter-spacing:.1em;color:var(--mut);margin:1.8rem 0 .5rem;padding-bottom:.3rem;border-bottom:1px solid var(--bd)}h2 a{color:inherit}h3{font-size:.95rem;margin:1.1rem 0 .3rem}
h2.page{font-size:1.25rem;text-transform:none;letter-spacing:-.01em;color:var(--fg);border:0;margin-top:.8rem}
.bar{display:flex;gap:.5rem;align-items:center;flex-wrap:wrap;margin:.4rem 0 1rem}
.cta{display:inline-block;background:var(--fg);color:var(--bg);padding:.35rem .8rem;text-decoration:none;font-weight:600;font-size:.82rem;border-radius:4px;transition:opacity .12s,transform .08s}
.cta:hover{color:var(--bg);opacity:.85}.cta:active{transform:translateY(1px)}.cta.ghost{background:transparent;color:var(--fg);border:1px solid var(--rule)}.cta.ghost:hover{color:var(--fg);border-color:var(--fg);opacity:1}
.tick{font-size:.74rem;color:var(--mut)}.dot{display:inline-block;width:.5rem;height:.5rem;border-radius:50%;background:var(--down);margin-right:.35rem}
@media(prefers-reduced-motion:no-preference){.dot{animation:p 2.4s ease-in-out infinite}@keyframes p{50%{opacity:.35}}}
.filters{display:flex;gap:.6rem 1rem;flex-wrap:wrap;align-items:center;margin:.4rem 0 .6rem;font-size:.82rem}.filters label{color:var(--mut)}
input[type=search],select{font:inherit;font-size:.82rem;padding:.3rem .5rem;background:var(--panel);color:var(--fg);border:1px solid var(--bd);border-radius:4px}input[type=search]{min-width:15rem}input[type=search]:focus{border-color:var(--acc)}
.kbd{border:1px solid var(--bd);border-bottom-width:2px;border-radius:3px;padding:0 .3rem;font-size:.7rem;color:var(--mut)}
table{border-collapse:collapse;width:100%;font-size:.82rem}caption{text-align:left;color:var(--mut);font-size:.74rem;padding:0 0 .4rem}
th{font-size:.66rem;text-transform:uppercase;letter-spacing:.08em;color:var(--mut);text-align:left;border-bottom:1px solid var(--rule);padding:.35rem .5rem;position:sticky;top:0;background:var(--bg);white-space:nowrap}
th.s{cursor:pointer;user-select:none}th.s:hover{color:var(--fg)}th[aria-sort=ascending]:after{content:" ▲"}th[aria-sort=descending]:after{content:" ▼"}
td{border-bottom:1px solid var(--bd);padding:.4rem .5rem;vertical-align:top}tbody tr{transition:background .1s}tbody tr:hover{background:var(--sel)}tbody tr.sel{background:var(--sel);box-shadow:inset 3px 0 0 var(--acc)}
tbody tr.today{background:var(--hl)}
td.t{white-space:nowrap;font-weight:600}.ico{width:16px;height:16px;vertical-align:-3px;margin-right:.5rem;border-radius:3px}.mono-ico{display:inline-grid;place-items:center;width:16px;height:16px;margin-right:.5rem;border-radius:3px;background:var(--bd);color:var(--fg);font:700 .6rem/1 ui-monospace,monospace;vertical-align:-3px}
.free{font-family:ui-monospace,"SF Mono",Menlo,monospace;font-size:.78rem;font-variant-numeric:tabular-nums}
.new{display:none;width:.5rem;height:.5rem;border-radius:50%;background:var(--acc);margin-left:.4rem;vertical-align:middle}.new.on{display:inline-block}
ul{padding-left:1.1rem}li{overflow-wrap:anywhere}
.chg{border:1px solid var(--bd);background:var(--panel);border-radius:6px;padding:.6rem .8rem;margin:.6rem 0}.chg h3{margin:0 0 .2rem;font-size:.95rem}.chg ul{padding:0;margin:.5rem 0 0}.chg.today{border-color:var(--acc)}
.d{list-style:none;padding:.1rem .5rem;margin:0;font-size:.78rem}.d.add{background:var(--add);border-left:3px solid var(--down)}.d.rm{background:var(--rm);border-left:3px solid var(--up)}
.muted{color:var(--mut);font-size:.78rem}.bad{color:var(--up)}
.badge{border:1px solid var(--bd);border-radius:3px;padding:0 .35rem;font-size:.66rem;margin-left:.3rem;text-transform:uppercase;letter-spacing:.05em;white-space:nowrap}.badge.type{color:var(--acc);border-color:var(--acc)}.badge.ok{color:var(--down);border-color:var(--down)}
.empty{border:1px dashed var(--bd);padding:.7rem .9rem;color:var(--mut);background:var(--panel);border-radius:6px;margin:.6rem 0}.empty strong{color:var(--fg)}
.ver{list-style:none;padding:0;margin:.5rem 0}.ver li{display:grid;grid-template-columns:10rem 1fr auto;gap:.8rem;padding:.35rem 0;border-bottom:1px solid var(--bd);align-items:baseline}.ver .free{font-size:.76rem}
details{margin:.8rem 0}summary{cursor:pointer;color:var(--mut)}summary:hover{color:var(--fg)}
.sum{font:600 1rem/1.4 ui-monospace,"SF Mono",Menlo,monospace;margin:.4rem 0;max-width:62ch}
.cmp th:first-child,.cmp td:first-child{width:9rem;color:var(--mut);font-size:.7rem;text-transform:uppercase;letter-spacing:.06em;white-space:nowrap}.cmp td{font-family:ui-monospace,"SF Mono",Menlo,monospace;font-size:.8rem}.cmp th{font-size:.9rem;text-transform:none;letter-spacing:0;color:var(--fg)}
.cmp td.best{background:var(--add);box-shadow:inset 3px 0 0 var(--down)}.cmp td.best:after{content:" ✓ lowest";color:var(--down);font-size:.68rem}
footer{margin-top:3rem;border-top:1px solid var(--bd);padding-top:.9rem;color:var(--mut);font-size:.74rem}
@media(max-width:640px){body{padding:0 .8rem 2rem}input[type=search]{min-width:0;width:100%}.kbd{display:none}.ver li{grid-template-columns:1fr}
.hasc table,.hasc thead,.hasc tbody,.hasc caption{display:block;width:100%}.hasc thead{position:absolute;left:-9999px}.hasc tbody tr{display:block;border:1px solid var(--bd);border-radius:6px;background:var(--panel);margin:0 0 .5rem;padding:.4rem .6rem}
.hasc td{display:flex;gap:.6rem;border:0;padding:.12rem 0}.hasc td:before{content:attr(data-l);flex:0 0 5rem;color:var(--mut);font-size:.66rem;text-transform:uppercase;letter-spacing:.06em;padding-top:.15rem}.hasc td.t{white-space:normal;font-size:.95rem}
th{position:static}.cta{padding:.5rem .9rem}.cmp{overflow-x:auto;display:block}}`;

const rawPage = (title, body, p, desc) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}${p}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="${SITE}${p}"><meta name="twitter:card" content="summary">
<link rel="alternate" type="application/rss+xml" title="Pricing Watch: all changes" href="${SITE}/feed.xml"><style>${css}</style></head><body>
<header class="mast"><div class="top"><a class="brand" href="/">Pricing<b>/</b>Watch</a><span class="dateline">${new Date().toISOString().slice(0, 10)} · ${okCount}/${tools.length} sources ok</span></div>
<nav><a href="/">Tools</a><a href="/changes/">Changes</a><a href="/about/">Methodology</a><a href="/feed.xml">RSS</a></nav></header><main>${body}</main>
<footer class="muted">Scraped; may be incomplete or stale — verify on the vendor's site. Not affiliated with any vendor. No ads, affiliate links or tracking. <a href="${REPO}">Source</a> · <a href="${REPO}/issues/new">Report an issue</a></footer></body></html>`;
const page = (...a) => rawPage(...a).replace(/href="\/(?!\/)/g, `href="${BASE}/`);
const DESC = 'Dev tool pricing and free-tier limits, checked daily. Verbatim lines, source-linked, RSS.';

const changeHtml = c => `<article class="chg"><h3 id="c-${c.id}">${esc(headline(c))}</h3>
<p class="muted">${day(c.detectedAt)} <span class="badge type">${classify(c)}</span><span class="badge">2× confirmed</span> · <a href="${esc(c.url)}" rel="noopener">source</a> · <a href="/tools/${c.tool}/">${esc(byId[c.tool]?.name || c.tool)}</a></p>
<ul style="padding:0">${c.removed.map(l => `<li class="d rm">- ${esc(l)}</li>`).join('')}${c.added.map(l => `<li class="d add">+ ${esc(l)}</li>`).join('')}</ul></article>`;


const icon = t => ICONS.has(t.id) ? `<img class="ico" src="/i/${t.id}.ico" alt="" width="16" height="16" loading="lazy">` : `<span class="mono-ico" aria-hidden="true">${esc(t.name[0])}</span>`;
const isToday = iso => iso && Date.now() - Date.parse(iso) < 864e5;
const lastChangeOf = id => changes.find(c => c.tool === id);
// ---------- home ----------
const lastRun = tools.map(t => states[t.id].checkedAt).filter(Boolean).sort().pop();
const cats = [...new Set(tools.map(t => t.category))].sort();
const rows = tools.map(t => {
  const s = states[t.id], m = summaryOf(t.id), r = recent(t.id), lc = lastChangeOf(t.id);
  const free = m ? `${esc(m.summary)}${m.stale ? ' <span class="badge" title="source lines changed since verification">re-verify</span>' : ''}` : '<span class="muted">not verified yet</span>';
  const chg = r ? `<span class="badge type">${classify(lc)}</span> ${r}` : '<span class="muted">none in 30d</span>';
  return `<tr${isToday(s.lastChange) ? ' class="today"' : ''} data-ch="${lc ? lc.detectedAt : ''}"><td class="t" data-l="Tool">${icon(t)}<a href="/tools/${t.id}/">${esc(t.name)}</a><span class="new" title="Changed since your last visit"></span></td><td data-l="Category">${esc(t.category)}</td><td class="free" data-l="Free tier">${free}</td><td data-l="Changed" data-v="${r || ''}">${chg}</td><td class="m" data-l="Checked" data-v="${s.okAt || ''}" title="${esc(s.okAt || '')}">${ago(s.okAt)}</td><td data-l="Status">${status(s)}</td></tr>`;
}).join('');
const verifiedList = tools.filter(t => summaries[t.id]).sort((x, y) => summaries[y.id].verifiedAt.localeCompare(summaries[x.id].verifiedAt));
const recentlyVerified = `<ul class="ver">${verifiedList.slice(0, 6).map(t => `<li><span class="t">${icon(t)}<a href="/tools/${t.id}/">${esc(t.name)}</a></span><span class="free">${esc(summaries[t.id].summary)}</span><span class="muted">✓ ${esc(summaries[t.id].verifiedAt)}</span></li>`).join('')}</ul>`;
const home = `<p class="lede">Know before your dev tools change pricing or cut free tiers.</p>
<p class="sub">${tools.length} SaaS tools checked daily. Every change shown word for word, with the source link.</p>
<p class="bar"><a class="cta" href="/feed.xml">Subscribe via RSS</a><a class="cta ghost" href="${REPO}/subscription">Watch on GitHub</a><span class="tick"><span class="dot"></span>Last scrape: ${lastRun ? lastRun.slice(0, 16).replace('T', ' ') + ' UTC' : '—'} · ${okCount}/${tools.length} ok</span></p>
<h2>Latest changes</h2>${changes.slice(0, 5).map(changeHtml).join('') || `<div class="empty"><strong>0 confirmed changes in 30 days.</strong> A change is listed once it shows on two consecutive daily checks, so one-off page glitches never reach the feed.</div><h2>Recently verified by hand</h2>${recentlyVerified}`}
<h2>Tools</h2><div class="filters"><label for="q">Search tools</label><input id="q" type="search" placeholder="vercel, auth, email…" autocomplete="off"> <span class="kbd" title="Press / to search">/</span> <input id="r" type="checkbox"> <label for="r">Changed in last 30 days</label> <label for="c">Category</label><select id="c"><option value="">all</option>${cats.map(c => `<option>${esc(c)}</option>`).join('')}</select>
 <span class="muted">Compare:</span> ${cats.map(c => `<a href="/category/${slug(c)}/">${esc(c)}</a>`).join(' · ')}</div>
<div class="hasc"><table id="t"><caption>Free-tier summaries are hand-verified against the source lines; “—” means not verified yet (no automated guesses). Click a header to sort. Keys: <span class="kbd">/</span> search, <span class="kbd">↑</span><span class="kbd">↓</span> or <span class="kbd">j</span><span class="kbd">k</span> move, <span class="kbd">Enter</span> open.</caption>
<thead><tr><th scope="col" class="s">Tool</th><th scope="col" class="s">Category</th><th scope="col">Free tier (hand-verified)</th><th scope="col" class="s">Changed</th><th scope="col" class="s">Checked</th><th scope="col">Status</th></tr></thead><tbody>${rows}</tbody></table></div>
<script>const r=document.getElementById('r'),q=document.getElementById('q'),c=document.getElementById('c'),b=document.querySelector('#t tbody'),rs=[...b.rows];
function f(){rs.forEach(x=>{x.hidden=!(x.textContent.toLowerCase().includes(q.value.toLowerCase())&&(!c.value||x.cells[1].textContent===c.value)&&(!r.checked||x.cells[3].dataset.v))})}q.oninput=c.onchange=r.onchange=f;
let k=-1;const vis=()=>rs.filter(x=>!x.hidden);function mv(d){const v=vis();if(!v.length)return;v.forEach(x=>x.classList.remove('sel'));k=Math.max(0,Math.min(v.length-1,(k<0&&d<0?0:k+d)));v[k].classList.add('sel');v[k].scrollIntoView({block:'nearest'})}
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;const t=e.target,typing=/INPUT|SELECT|TEXTAREA/.test(t.tagName);
if(e.key==='/'&&!typing){e.preventDefault();q.focus();q.select()}
else if(e.key==='Escape'&&t===q){q.value='';f();q.blur()}
else if(e.key==='ArrowDown'||(!typing&&e.key==='j')){e.preventDefault();mv(1)}
else if(e.key==='ArrowUp'||(!typing&&e.key==='k')){e.preventDefault();mv(-1)}
else if(e.key==='Enter'&&k>=0&&(!typing||t===q)){const x=vis()[k];if(x)location.href=x.querySelector('a').href}});
q.addEventListener('input',()=>{k=-1;rs.forEach(x=>x.classList.remove('sel'))});
try{const last=localStorage.getItem('pw-last')||'';rs.forEach(x=>{if(last&&x.dataset.ch&&x.dataset.ch>last)x.querySelector('.new').classList.add('on')});localStorage.setItem('pw-last',new Date().toISOString())}catch(e){}
document.querySelectorAll('th.s').forEach((h,i)=>h.onclick=()=>{const d=h.dataset.d==='1'?-1:1;h.dataset.d=d;h.setAttribute('aria-sort',d>0?'ascending':'descending');rs.sort((a,z)=>{const x=a.cells[i].dataset.v??a.cells[i].textContent,y=z.cells[i].dataset.v??z.cells[i].textContent;return x.localeCompare(y)*d}).forEach(r=>b.append(r))})</script>`;
const ldPage = (name, description, p, modified) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name, description, url: SITE + p, dateModified: (modified || new Date().toISOString()).slice(0, 10), isPartOf: { '@type': 'WebSite', name: 'Pricing Watch', url: SITE + '/' } })}</script>`;
const ld = `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Pricing Watch', url: SITE + '/', description: 'Dev tool pricing and free-tier changes, checked daily.' })}</script>`;
write('index.html', page('Pricing Watch — dev tool pricing & free-tier changes', home, '/', 'Know when your dev tools change pricing or cut free tiers. Checked daily, word-for-word diffs, source-linked, RSS.').replace('</head>', ld + '</head>'));

// ---------- tool pages ----------
const ORPHAN = /^(then|for|or|and|per|from|\+|\)|\/|-|\d[\d.,\s]*[a-z/ ]{0,12}$)/i;
const readable = l => !ORPHAN.test(l) && /[A-Za-z]{3,}/.test(l);
for (const t of tools) {
  const s = states[t.id], lines = linesOf(t.id), m = summaryOf(t.id);
  const rest = lines.filter(l => readable(l));
  const hist = changes.filter(c => c.tool === t.id);
  const body = `<h2 class="page">${esc(t.name)} pricing &amp; free tier (tracked daily) <span class="badge">${esc(t.category)}</span></h2>
<p>${m ? `<strong>${esc(m.summary)}</strong>${m.stale ? ' <span class="badge">re-verify: source lines changed</span>' : ''}<br>` : ''}
<span class="muted">Source: <a href="${esc(t.url)}" rel="noopener">${esc(t.url)}</a> · Checked ${ago(s.okAt)} · Tracking since ${day(s.since)} · ${status(s)}${s.error ? ' — ' + esc(s.error) : ''}</span></p>
<p><a class="cta" href="/tools/${t.id}/feed.xml">Subscribe to ${esc(t.name)} changes</a><a href="${reportLink(t)}" rel="noopener">Report a wrong line</a></p>
<h3>Change history</h3>${hist.map(changeHtml).join('') || '<p class="muted">No confirmed changes since tracking began.</p>'}
${m ? `<h3>Plans (hand-verified ${esc(m.verifiedAt)} against the source lines)</h3><table><thead><tr><th scope="col">Plan</th><th scope="col">Price</th><th scope="col">Included</th></tr></thead><tbody>${m.plans.map(p => `<tr><td>${esc(p.name)}</td><td>${esc(p.price)}</td><td>${esc((p.included || []).join('; ')) || '<span class="muted">—</span>'}</td></tr>`).join('')}</tbody></table>`
  : '<p class="muted">No hand-verified plan table for this tool yet; automated extraction here is not reliable enough to label plans. See the source page.</p>'}
<details><summary>Raw extracted price/limit lines (${rest.length}, unverified, may be fragments)</summary><ul>${rest.map(l => `<li>${esc(l)}</li>`).join('')}</ul></details>`;
  const desc = m ? `${t.name}: ${m.summary}. Change history and source link, checked daily.` : `${t.name} pricing and free-tier lines with change history and source link, checked daily.`;
  write(`tools/${t.id}/index.html`, page(`${t.name} pricing & free tier (tracked daily) — Pricing Watch`, body, `/tools/${t.id}/`, desc).replace('</head>', ldPage(`${t.name} pricing & free tier`, desc, `/tools/${t.id}/`, s.okAt) + '</head>'));
}

// ---------- category + compare pages (only tools with verified summaries get compared) ----------
const toolRow = t => { const m = summaryOf(t.id), r = recent(t.id); return `<tr><td class="t">${icon(t)}<a href="/tools/${t.id}/">${esc(t.name)}</a></td><td class="free">${m ? esc(m.summary) : '<span class="muted">not verified yet</span>'}</td><td>${r || 'none in 30d'}</td><td><a href="${esc(t.url)}" rel="noopener">source</a></td></tr>`; };
const tbl = list => `<table><thead><tr><th scope="col">Tool</th><th scope="col">Free tier</th><th scope="col">Last change</th><th scope="col">Source</th></tr></thead><tbody>${list.map(toolRow).join('')}</tbody></table>`;
const priceNum = p => { const m = /\$\s?([\d.,]+)/.exec(p || ''); return m ? parseFloat(m[1].replace(/,/g, '')) : null; };
const entryPaid = id => { const v = (summaries[id].plans || []).map(p => priceNum(p.price)).filter(n => n > 0); return v.length ? Math.min(...v) : null; };
const hasFree = id => (summaries[id].plans || []).some(p => /^(\$0|free)/i.test(p.price));
const cmpTable = (a, b) => {
  const pa = entryPaid(a.id), pb = entryPaid(b.id);
  const cell = (v, best) => `<td${best ? ' class="best"' : ''}>${v}</td>`;
  const row = (label, x, y, bx, by) => `<tr><td>${label}</td>${cell(x, bx)}${cell(y, by)}</tr>`;
  const plans = id => summaries[id].plans.map(p => `${esc(p.name)} ${esc(p.price)}`).join('<br>');
  return `<div class="cmp"><table><thead><tr><th scope="col"><span class="muted">compare</span></th><th scope="col">${icon(a)}${esc(a.name)}</th><th scope="col">${icon(b)}${esc(b.name)}</th></tr></thead><tbody>
${row('Free tier', esc(summaries[a.id].summary), esc(summaries[b.id].summary))}
${row('Free plan', hasFree(a.id) ? 'yes' : 'not listed', hasFree(b.id) ? 'yes' : 'not listed', hasFree(a.id) && !hasFree(b.id), hasFree(b.id) && !hasFree(a.id))}
${row('Plans', plans(a.id), plans(b.id))}
${row('Entry paid price', pa != null ? '$' + pa : 'n/a', pb != null ? '$' + pb : 'n/a', pa != null && pb != null && pa < pb, pa != null && pb != null && pb < pa)}
${row('Last change (30d)', recent(a.id) || 'none', recent(b.id) || 'none')}
${row('Source', `<a href="${esc(a.url)}" rel="noopener">pricing page</a>`, `<a href="${esc(b.url)}" rel="noopener">pricing page</a>`)}
</tbody></table></div>`;
};
const comparePairs = [];
for (const c of cats) {
  const list = tools.filter(t => t.category === c);
  const verified = list.filter(t => summaries[t.id]);
  write(`category/${slug(c)}/index.html`, page(`${c}: free tier limits compared (updated daily) — Pricing Watch`,
    `<h2 class="page">${esc(c)}: free tier limits compared</h2>${tbl(list)}${verified.length > 1 ? `<h3>Head to head</h3><ul>${verified.flatMap((a, i) => verified.slice(i + 1).map(b => `<li><a href="/compare/${a.id}-vs-${b.id}/">${esc(a.name)} vs ${esc(b.name)}</a></li>`)).join('')}</ul>` : ''}`,
    `/category/${slug(c)}/`, `Free tier limits of ${list.length} ${c.toLowerCase()} tools side by side, with last-changed dates and source links.`));
  verified.forEach((a, i) => verified.slice(i + 1).forEach(b => {
    comparePairs.push(`/compare/${a.id}-vs-${b.id}/`);
    write(`compare/${a.id}-vs-${b.id}/index.html`, page(`${a.name} vs ${b.name} free tier limits (updated daily) — Pricing Watch`,
      `<h2 class="page">${esc(a.name)} vs ${esc(b.name)}: free tier limits</h2>${cmpTable(a, b)}<p class="muted">Summaries are hand-verified against each vendor's pricing page lines; see the tool pages for the full verbatim data and change history.</p>`,
      `/compare/${a.id}-vs-${b.id}/`, `${a.name} vs ${b.name}: ${summaries[a.id].summary}; ${summaries[b.id].summary}.`).replace('</head>', ldPage(`${a.name} vs ${b.name} free tier limits`, `${a.name} vs ${b.name}: ${summaries[a.id].summary}; ${summaries[b.id].summary}.`, `/compare/${a.id}-vs-${b.id}/`, lastRun) + '</head>'));
  }));
}

// ---------- changes, about ----------
write('changes/index.html', page('All confirmed pricing changes — Pricing Watch', `<h2 class="page">All confirmed changes</h2>${changes.map(changeHtml).join('') || '<p class="muted">None yet. A change is listed once it shows up on two consecutive daily checks.</p>'}`, '/changes/', 'Every confirmed dev tool pricing and free-tier change, word-for-word, with source links.'));
write('about/index.html', page('Methodology — Pricing Watch', `<h2 class="page">Methodology</h2><ul>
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
