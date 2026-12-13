import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRobots, robotsAllows, extractLines, keyLines, step, diffLines } from '../scripts/lib.mjs';

test('robots: longest match and wildcard', () => {
  const g = parseRobots('User-agent: *\nDisallow: /a\nAllow: /a/public\nDisallow: /*.pdf$');
  assert.equal(robotsAllows(g, '/pricing'), true);
  assert.equal(robotsAllows(g, '/a/x'), false);
  assert.equal(robotsAllows(g, '/a/public/x'), true);
  assert.equal(robotsAllows(g, '/f.pdf'), false);
});
test('robots: specific agent group overrides *', () => {
  const g = parseRobots('User-agent: *\nDisallow: /\n\nUser-agent: pricing-watch\nAllow: /');
  assert.equal(robotsAllows(g, '/pricing'), true);
  assert.equal(robotsAllows(g, '/pricing', 'otherbot'), false);
});
test('extract + key lines', () => {
  const l = extractLines('<body><nav>$1 nav</nav><div><h2>Pro</h2><p>$20 per month</p><p>Welcome home</p><script>$9</script></div></body>');
  assert.deepEqual(keyLines(l), ['Pro — $20 per month']);
});
test('change requires two consecutive observations', () => {
  let r = step({}, ['$10/mo'], 't0'); assert.equal(r.event, 'baseline');
  r = step(r.state, ['$10/mo'], 't1'); assert.equal(r.event, 'unchanged');
  r = step(r.state, ['$12/mo'], 't2'); assert.equal(r.event, 'pending');
  r = step(r.state, ['$10/mo'], 't3'); assert.equal(r.event, 'unchanged');
  r = step(r.state, ['$12/mo'], 't4'); r = step(r.state, ['$12/mo'], 't5');
  assert.equal(r.event, 'changed');
  assert.deepEqual(r.diff, { removed: ['$10/mo'], added: ['$12/mo'] });
});
test('extract splits on br/li and drops CTAs', () => {
  const l = keyLines(extractLines('<ul><li>25 GB bandwidth<br>Unlimited users</li><li>Start for free</li><li>$0.00016<span>/minute</span></li></ul>'));
  assert.deepEqual(l, ['25 GB bandwidth', 'Unlimited users', '$0.00016 /minute']);
});
import { validateEntry } from '../scripts/curated.mjs';
test('curated validation rejects junk labels', () => {
  const ok = { summary: 's', evidence: ['x'], plans: [{ name: 'Pro', price: '$20/mo' }] };
  assert.deepEqual(validateEntry('t', ok), []);
  for (const bad of [')', 'Change plan', '2c-4g', 'Perfect for passion projects & simple websites.', '1. Choose your plan'])
    assert.equal(validateEntry('t', { ...ok, plans: [{ name: bad, price: '$1' }] }).length > 0, true, bad);
});
