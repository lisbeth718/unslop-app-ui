#!/bin/bash
# cards.mjs (N8, share images): made-up pages on a local server, no other site is opened.
set -u
cd "$(dirname "$0")/.." || exit 1
command -v node >/dev/null || { echo "SKIP: no node"; exit 0; }
T=$(mktemp -d) || exit 1; trap 'rm -rf "$T"' EXIT
cat > "$T/t.mjs" <<'JS'
import fs from 'node:fs';
import http from 'node:http';
import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
const [, , file, tmp] = process.argv;
const { meta, size, pick, verdicts, acts, isPrivate, get } = await import(file);
const png = (w, h, seed) => { const b = Buffer.alloc(60); b.write('\x89PNG\r\n\x1a\n', 0, 'latin1'); b.write('IHDR', 12); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); b[30] = seed; b.write('IEND', 52); return b; };
// tags
assert.equal(meta(`<meta content='/a.png?x=1&amp;y=2' property='og:image'>`, 'og:image'), '/a.png?x=1&y=2');
assert.equal(meta(`<meta name="description" content="a > b"><meta property="og:image" content="/b.png"/>`, 'og:image'), '/b.png');
assert.equal(meta(`<meta property="og:image:width" content="1200">`, 'og:image'), null);
assert.equal(meta(`<meta property="og:image" content="">`, 'og:image'), null);
assert.equal(meta('<meta property=og:image content=https://a.example/c.png><meta property="og:image" content="/second.png">', 'og:image'), 'https://a.example/c.png', 'no quotes, and the first tag counts');
assert.equal(meta('<meta name="description" content="write property=og:image content=/no.png here">', 'og:image'), null, 'words inside a value are no tag');
// pictures
assert.deepEqual(size(png(1200, 630, 1)), [1200, 630]);
assert.equal(size(png(1200, 630, 1).subarray(0, 40)), null, 'a cut PNG is no picture');
assert.equal(size(Buffer.from('<!doctype html><p>not a picture')), null);
assert.equal(size(Buffer.alloc(0)), null);
const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 11, 8, 0x02, 0x76, 0x04, 0xb0, 3, 0, 0, 1, 2, 3, 0xff, 0xd9]);
assert.deepEqual(size(jpg), [1200, 630]);
assert.equal(size(jpg.subarray(0, -2)), null, 'a cut JPEG is no picture');
const webp = (kind, fill) => { const b = Buffer.alloc(40); b.write('RIFF', 0); b.writeUInt32LE(32, 4); b.write('WEBP', 8); b.write(kind, 12); fill(b); return b; };
const webps = [webp('VP8X', (b) => { b.writeUIntLE(1199, 24, 3); b.writeUIntLE(629, 27, 3); }), webp('VP8 ', (b) => { b.writeUInt16LE(1200, 26); b.writeUInt16LE(630, 28); }), webp('VP8L', (b) => { b[20] = 0x2f; b.writeUInt32LE(1199 | (629 << 14), 21); })];
for (const b of webps) { assert.deepEqual(size(b), [1200, 630]); assert.equal(size(b.subarray(0, 35)), null, 'a cut WebP is no picture'); }
assert.equal(size(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0])), null, 'a zero length must not loop');
// kinds
const u = (p) => `https://a.example${p}`;
const got = pick(['/', '/blog/a', '/blog/b', '/blog/c', '/fi/blog/a', '/about', '/pricing', '/logout', '/go/x'].map(u), 10).map((x) => new URL(x).pathname);
assert.deepEqual(got, ['/blog/b', '/fi/blog/a', '/about', '/pricing']);
assert.equal(pick(['/blog/a', '/about', '/x'].map(u), 2).length, 2);
const t0 = Date.now();
assert.equal(pick(Array.from({ length: 100000 }, (_, i) => u(`/blog/${i}`)), 9).length, 1);
assert.ok(Date.now() - t0 < 5000, 'a long sitemap must not take minutes');
// what does something is never opened
for (const p of ['/logout', '/account/logout', '/pt-br/logout', '/users/sign_out', '/kirjaudu/ulos', '/de/abmelden', '/?logout=1', '/x?action=logout', '/logout.php', '/log%6Fut', '/fi/uloskirjautuminen', '/sv/logga-ut', '/no/logg-ut', '/da/log-ud', '/fr/se-d%C3%A9connecter', '/fr/deconnexion', '/es/cerrar-sesion', '/pt/terminar-sess%C3%A3o', '/pt/sair', '/mail/unsubscribe', '/en/go/x', '/a/click/b', '/x/api/y', '/_next/x']) assert.ok(acts(u(p)), p);
for (const p of ['/', '/blog/a', '/fi/hinnat', '/google', '/blog/how-to-log-in', '/next', '/x?ref=a']) assert.ok(!acts(u(p)), p);
assert.ok(!acts(u('/api/og/a'), false), 'a picture may be drawn under /api');
for (const h of ['localhost', 'a.localhost', '127.0.0.1', '10.1.2.3', '172.16.0.1', '172.31.9.9', '192.168.1.1', '169.254.169.254', '100.64.0.1', '100.127.1.1', '[::1]', '[::ffff:10.0.0.1]', '[fd00::1]', 'box.ts.net', 'BOX.TS.NET.']) assert.ok(await isPrivate(h), h);
for (const h of ['172.32.0.1', '100.128.0.1', '8.8.8.8', '[2606:4700::1]']) assert.ok(!(await isPrivate(h)), h);
// verdicts: the general picture is right on the front page, sign-in and legal pages
const ok = (p, hash, more) => ({ url: u(p), og: u('/x'), ogStatus: 200, ogSize: [1200, 630], hash, ...more });
assert.deepEqual(verdicts([ok('/', 'g'), ok('/fi', 'g'), ok('/login', 'g'), ok('/privacy', 'g'), ok('/blog/a', 'a')]), []);
assert.match(verdicts([ok('/about', 'g'), ok('/blog/a', 'g')]).join(), /same-picture on 2 pages/);
assert.match(verdicts([ok('/a', 'a', { x: u('/y'), xHash: 'z' })]).join(), /other-on-x \/a/);
assert.deepEqual(verdicts([ok('/a', 'a', { x: u('/y'), xHash: 'a' })]), []);
assert.match(verdicts([ok('/a', 'a', { ogSize: [1280, 720] })]).join(), /size \/a: 1280x720/);
assert.deepEqual(verdicts([ok('/a', 'a', { ogSize: [2400, 1260] })]), []);
assert.deepEqual(verdicts([ok('/', 'g'), ok('/banks', 'g')]), ['front-page-picture /banks'], 'one page with the front picture is enough');
assert.deepEqual(verdicts([ok('/login', 's'), ok('/a', 's')]), ['front-page-picture /a']);
assert.deepEqual(verdicts([ok('/terms', 's'), ok('/register-a-company', 's')]), ['front-page-picture /register-a-company']);
assert.deepEqual(verdicts([ok('/en/feed', 'g', { front: true }), ok('/fi/feed', 'g')]), [], 'the front page in another language');
assert.deepEqual(verdicts([ok('/fi/a', 'a'), ok('/en/a', 'a'), ok('/pt-br/a', 'a')]), ['same-in-languages /fi/a /en/a /pt-br/a: right only when the H1 is the same']);
assert.match(verdicts([ok('/fi/a', 'a'), ok('/en/a', 'a'), ok('/en/b', 'a')]).join(), /^same-picture on 3 pages/);
assert.deepEqual(verdicts([ok('/a', 'a', { x: '/y.png?t=1' })]), ['not-a-full-address-on-x /a: /y.png']);
// the whole run
const live = 'https://live.example', SECRET = 'sEcReT';
const page = (img, more = '') => `<html><head>${img ? `<meta property="og:image" content="${img[0] === '/' ? live + img : img}">` : ''}${more}</head></html>`;
const serve = (routes, then) => new Promise((done) => {
  const asked = [];
  const s = http.createServer((q, r) => {
    asked.push(`${q.method} ${q.url}`);
    const v = routes[q.url];
    if (v === undefined) { r.writeHead(404); return r.end(); }
    if (v.cut) { r.writeHead(200, { 'content-length': 999 }); r.write('<html>'); return setTimeout(() => r.destroy(), 20); }
    if (v.to || v.status) { r.writeHead(v.status ?? 302, v.to && { location: v.to }); return r.end(v.body); }
    r.end(v);
  }).listen(0, async () => { const o = await then(`http://localhost:${s.address().port}`); s.close(); s.closeAllConnections(); done({ ...o, asked }); });
});
const run = (routes, args = []) => serve(routes, (base) => new Promise((done) => {
  const c = spawn(process.execPath, [file, base, ...args]); let o = '';
  c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => (o += d));
  c.on('close', (code) => done({ code, o }));
}));
const map = (...p) => `<urlset>${p.map((x) => `<url><loc>${x[0] === '/' ? live + x : x}</loc></url>`).join('')}</urlset>`;
const index = (...p) => `<sitemapindex>${p.map((x) => `<sitemap><loc>${live}${x}</loc></sitemap>`).join('')}</sitemapindex>`;
const G = { '/': page('/g.png'), '/g.png': png(1200, 630, 1), '/a': page('/a.png'), '/a.png': png(1200, 630, 2), '/b': page('/b.png'), '/b.png': png(1200, 630, 3) };
const AB = { '/sitemap.xml': map('/a', '/b'), ...G };
let r = await run({ ...AB, '/sitemap.xml': map('/', '/a', '/b', '/logout', '/users/sign_out?token=SECRET', '/clickout/9', '/redirect/x') });
assert.equal(r.code, 0, r.o); assert.ok(r.asked.every((x) => x.startsWith('GET ')) && !r.asked.some((x) => /logout|sign_out|clickout|redirect/.test(x)));
assert.match(r.o, /^4 addresses not opened, they may do something: \/logout \/users\/sign_out \/clickout\/9 \/redirect\/x$/m); assert.ok(!/SECRET/.test(r.o));
r = await run({ ...AB, '/a': page(), '/b': page('/gone.png') });
assert.equal(r.code, 1); assert.match(r.o, /HIT no-picture \/a/); assert.match(r.o, /HIT broken \/b: 404/);
r = await run({ ...AB, '/a.png': { status: 500, body: png(1200, 630, 2) } });
assert.equal(r.code, 1); assert.match(r.o, /HIT broken \/a: 500/, 'a picture sent with a fault is no picture');
r = await run({ '/': page('/g.png'), '/g.png': png(1200, 630, 1) });
assert.equal(r.code, 2, 'no sitemap is not clean'); assert.match(r.o, /NOT CHECKED sitemap 404/);
r = await run({ ...AB, '/a': { to: '/login' }, '/login': page('/g.png') });
assert.equal(r.code, 2); assert.match(r.o, /NOT CHECKED page moved \S+\/a -> \S+\/login/);
assert.equal((await run({}, ['--shots'])).code, 2);
// a page that fails is named and never clean
r = await run({ ...AB, '/a': { status: 500 }, '/b': { cut: true } });
assert.equal(r.code, 2, r.o); assert.match(r.o, /NOT CHECKED page 500 \S+\/a$/m); assert.match(r.o, /NOT CHECKED page \w+ \S+\/b$/m);
r = await run({ ...AB, '/': { status: 503 } });
assert.equal(r.code, 2, r.o); assert.match(r.o, /NOT CHECKED page 503/);
// sitemaps: index, many parts, gzip, CDATA, other hosts, what max left out
const many = Array.from({ length: 41 }, (_, i) => `/api/s${i}.xml`);
r = await run({ ...G, '/sitemap.xml': index(...many, '/z.xml.gz'), ...Object.fromEntries(many.map((x) => [x, map('/a')])), '/z.xml.gz': gzipSync(`<urlset><url><loc><![CDATA[${live}/b]]></loc></url></urlset>`) });
assert.equal(r.code, 0, r.o); assert.match(r.o, /^\/b  200 1200x630/m, 'the 42nd part is read');
r = await run({ ...G, '/sitemap.xml': index('/p.xml', '/none.xml', '/bad.xml.gz', ...Array.from({ length: 203 }, (_, i) => `/s${i}.xml`)), '/p.xml': map('/a', '/b'), '/none.xml': '<html></html>', '/bad.xml.gz': gzipSync(map('/a')).subarray(0, 20), ...Object.fromEntries(Array.from({ length: 203 }, (_, i) => [`/s${i}.xml`, map('/a')])) });
assert.equal(r.code, 2, r.o); assert.match(r.o, /NOT CHECKED 6 parts of the sitemap left unread/); assert.match(r.o, /NOT CHECKED sitemap without addresses \S+\/none\.xml/); assert.match(r.o, /NOT CHECKED sitemap not unzipped \S+\/bad\.xml\.gz/);
r = await run({ ...AB, '/sitemap.xml': map('/a', '/b', 'https://other.example/c'), '/c': page() });
assert.equal(r.code, 0, r.o); assert.ok(!r.asked.includes('GET /c'), 'an address of another host is not opened');
r = await run(AB, ['2']);
assert.equal(r.code, 0, r.o); assert.match(r.o, /^1 more kinds of page not opened/m); assert.equal(r.asked.filter((x) => /\/[ab]$/.test(x)).length, 1);
// a local build is judged by its own pictures
r = await run({ ...AB, '/': page('https://canon.example/g.png', '<link rel=canonical href=https://canon.example/>'), '/a': page('https://cdn.example/a.png') });
assert.equal(r.code, 2, r.o); assert.ok(r.asked.includes('GET /g.png')); assert.match(r.o, /NOT CHECKED picture of \/a, on another host: https:\/\/cdn\.example\/a\.png/);
// addresses: a full one or a hit, and nothing after the ? is printed
r = await run({ ...AB, '/sitemap.xml': map('/a', '/b', `/c?t=${SECRET}`, `/d?t=${SECRET}`, `/e?t=${SECRET}`, '/f'), '/a': page(`data:image/png;base64,${SECRET}`), '/b': `<meta property="og:image" content="/b.png?t=${SECRET}">`, [`/c?t=${SECRET}`]: page(`/gone.png?t=${SECRET}`), [`/d?t=${SECRET}`]: { to: `/login?t=${SECRET}` }, [`/login?t=${SECRET}`]: page(), [`/e?t=${SECRET}`]: { status: 500 }, '/f': page('/a.png', `<meta name="twitter:image" content="${live}/b.png?t=${SECRET}">`) });
assert.equal(r.code, 1); assert.match(r.o, /HIT not-a-full-address \/a: data:$/m); assert.match(r.o, /HIT not-a-full-address \/b: \/b\.png$/m);
for (const x of [/broken \/c: 404/, /page moved \S+\/d /, /page 500 \S+\/e$/m, /other-on-x \/f: /]) assert.match(r.o, x);
assert.ok(!r.o.includes(SECRET), r.o);
// redirects: the front page inside the site, at most 5, never out, never to a sign-out, for pictures too
r = await run({ ...AB, '/': { to: '/en' }, '/en': { to: `${live}/en/feed` }, '/en/feed': page('/g.png') });
assert.equal(r.code, 0, r.o); assert.match(r.o, /^\/en\/feed  200/m);
r = await run({ ...AB, '/': { to: '/sv/logga-in' }, '/sv/logga-in': page('/g.png') });
assert.equal(r.code, 2, r.o); assert.match(r.o, /NOT CHECKED page moved \S+ -> \S+\/sv\/logga-in/);
const hops = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [i ? `/h${i}` : '/a.png', { to: i === n - 1 ? '/end.png' : `/h${i + 1}` }]));
r = await run({ ...AB, ...hops(5), '/end.png': png(1200, 630, 7) });
assert.equal(r.code, 0, r.o);
r = await run({ ...AB, ...hops(6), '/end.png': png(1200, 630, 7), '/b': { to: 'https://other.example/b' } });
assert.equal(r.code, 2, r.o); assert.match(r.o, /picture of \/a, more than 5 redirects/); assert.match(r.o, /page on another host \S+\/b$/m); assert.ok(!r.asked.includes('GET /end.png'));
r = await run({ ...AB, '/a': { to: '/account/logout' }, '/b.png': { to: '/x?logout=1' }, '/account/logout': page('/a.png'), '/x?logout=1': png(1200, 630, 3) });
assert.equal(r.code, 2, r.o); assert.ok(!r.asked.some((x) => /logout/.test(x))); assert.equal(r.o.match(/^NOT CHECKED .*it may do something/gm)?.length, 2);
r = await serve({ '/p.png': png(1200, 630, 1) }, (base) => get(`${base}/p.png`, { base: 'https://live.example', local: false, hosts: new Set() }, 'picture'));
assert.equal(r.why, 'a private address'); assert.deepEqual(r.asked, [], 'a public site never leads to a private address');
// sizes
r = await run({ ...G, '/sitemap.xml': index('/p.xml', '/big.xml.gz'), '/p.xml': map('/a', '/b'), '/big.xml.gz': gzipSync(Buffer.alloc((50 << 20) + 1)), '/a': page('/a.png') + ' '.repeat(5 << 20), '/b.png': Buffer.concat([png(1200, 630, 3), Buffer.alloc(15 << 20)]) });
assert.equal(r.code, 2, r.o); for (const x of [/sitemap over 50 MB/, /page over 5 MB \S+\/a$/m, /picture of \/b, over 15 MB/]) assert.match(r.o, x);
// --shots
r = await run(AB, ['--shots', `${tmp}/shots`]);
assert.equal(r.code, 0, r.o); assert.deepEqual(fs.readdirSync(`${tmp}/shots`).sort(), ['a.png', 'b.png', 'front.png']); assert.deepEqual(fs.readFileSync(`${tmp}/shots/a.png`), G['/a.png']);
console.log('ok unslop-cards');
JS
node "$T/t.mjs" "$PWD/scripts/cards.mjs" "$T"
