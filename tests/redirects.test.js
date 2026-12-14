'use strict';
/* Models Vercel's redirect matching for the rules in vercel.json (host `has` matchers, exact paths,
   and one regex source), then checks every row of the redirect table on both hosts. */
const test = require('node:test');
const assert = require('node:assert/strict');
const cfg = require('../vercel.json');

const HOSTS = ['offthewalldigital.com', 'www.offthewalldigital.com'];
const D = 'https://www.wallmedia.co.uk/digital';

function matchSource(source, pathname) {
  const p = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  if (source.indexOf('(') === -1) return source === p;
  return new RegExp('^' + source + '$').test(pathname);
}
function resolve(host, pathname) {
  for (const r of cfg.redirects) {
    const hostOk = (r.has || []).every((h) => h.type !== 'host' || h.value === host);
    if (hostOk && matchSource(r.source, pathname)) return { status: r.statusCode || (r.permanent ? 308 : 307), location: r.destination };
  }
  return null;
}
/* follows redirects: only wallmedia.co.uk hosts are outside this config, so a destination ends the chain */
function hops(host, url) {
  const u = new URL(url, 'https://' + host);
  let n = 0, cur = { host: u.host, path: u.pathname }, last = null;
  while (n < 5) {
    const r = HOSTS.includes(cur.host) ? resolve(cur.host, cur.path) : null;
    if (!r) break;
    n++; last = r; const d = new URL(r.location); cur = { host: d.host, path: d.pathname };
  }
  return { n, last };
}

const TABLE = [
  ['/', D], ['/coffee', D], ['/book-call', D], ['/blog', D],
  ['/blog/your-website-should-feel-like-meeting-you', D], ['/blog/category/websites', D],
  ['/blog/tag/brand-voice', D], ['/blog/tag/small-business', D], ['/blog/tag/websites', D],
  ['/privacy', 'https://www.wallmedia.co.uk/privacy'],
  ['/some/other/old/path', D], ['/thanks', D], ['/blog/why-your-website-should-feel-like-you', D], ['/coffee/', D],
  ['/blog/tag/anything-new', D]
];

for (const host of HOSTS) {
  for (const [from, to] of TABLE) {
    test(host + from + ' is one 301 hop to ' + to, () => {
      const h = hops(host, from);
      assert.equal(h.n, 1, 'exactly one hop');
      assert.equal(h.last.status, 301);
      assert.equal(h.last.location, to);
    });
  }
  test(host + ' query strings are not carried (destination has no query)', () => {
    assert.equal(hops(host, '/coffee?rwg_token=abc').last.location, D);
    assert.ok(cfg.redirects.every((r) => r.destination.indexOf('?') === -1));
  });
  for (const keep of ['/sitemap.xml', '/robots.txt', '/assets/css/main.css', '/assets/img/x.png']) {
    test(host + keep + ' is not redirected', () => assert.equal(hops(host, keep).n, 0));
  }
}
test('every rule is host scoped, permanent 301 and lands on https://www.wallmedia.co.uk', () => {
  for (const r of cfg.redirects) {
    assert.equal(r.statusCode, 301);
    assert.ok(r.has && r.has.some((h) => h.type === 'host' && HOSTS.includes(h.value)));
    assert.match(r.destination, /^https:\/\/www\.wallmedia\.co\.uk\//);
  }
});
test('other hosts (previews, vercel.app) are untouched', () => {
  assert.equal(hops('otwd-website.vercel.app', '/coffee').n, 0);
});
test('the /privacy rule exists once per host and sits before the catch-all', () => {
  const idx = cfg.redirects.map((r, i) => [r, i]).filter(([r]) => r.destination.endsWith('/privacy')).map(([, i]) => i);
  assert.equal(idx.length, 2);
  const catchAll = cfg.redirects.findIndex((r) => r.source.indexOf('(') !== -1);
  assert.ok(Math.max(...idx) < catchAll);
});
test('no chain: no destination is itself a source on an OTWD host', () => {
  for (const r of cfg.redirects) assert.equal(HOSTS.includes(new URL(r.destination).host), false);
});
test('no en or em dashes', () => assert.doesNotMatch(JSON.stringify(cfg), /[–—]/));
