#!/usr/bin/env node
// N8, share images: does every kind of public page have its own og:image that loads, 1200x630?
//   node cards.mjs <domain or http://localhost:port> [max pages, 12] [--shots dir]
// GET only, no browser. Exit 1 on a hit, 2 when there is no hit but something could not be checked. It cannot judge the look.
// A local or private site answers for its live host: nothing outside it is asked then. No address is printed with its query.
import { createHash } from 'node:crypto';
import { lookup } from 'node:dns/promises';
import fs from 'node:fs';
import { BlockList, isIP } from 'node:net';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';

const bare = (h) => h.replace(/^www\./, '');
const text = (s) => s.replace(/&(amp|quot|#39|#x27|lt|gt);/gi, (_, e) => ({ amp: '&', quot: '"', '#39': "'", '#x27': "'", lt: '<', gt: '>' })[e.toLowerCase()]);
const locs = (x) => [...x.matchAll(/<loc>\s*(?:<!\[CDATA\[)?([^<\]]+)/g)].map((m) => text(m[1].trim()));
const show = (u) => { const v = URL.canParse(u) ? new URL(u) : null; return !v ? u.split(/[?#]/)[0].slice(0, 200) : /^https?:$/.test(v.protocol) ? v.origin + v.pathname : v.protocol; };
// Parts of an address without case, accents and hyphens: /fr/Se-d%C3%A9connecter is fr, sedeconnecter.
const plain = (s) => { try { s = decodeURIComponent(s); } catch { /* as it is */ } return s.normalize('NFD').replace(/\.(php|html?|aspx?|jsp|do)$/i, '').replace(/[^a-z0-9]/gi, '').toLowerCase(); };
const parts = (v) => v.pathname.split('/').filter(Boolean).map(plain);
const LANG = /^\/[a-z]{2}([-_][a-z]{2})?(?=\/|$)/i;
const stem = (p) => p.replace(LANG, '').replace(/\/$/, '') || '/';

// Never open what does something: a sign-out, an unsubscribe, a counted or paid link, in any part of the address.
const OUT = /^((log|sign)(out|off)|unsubscribe|optout|kirjaudu(ulos|pois)|uloskirjautuminen|(peru|peruuta)(uutiskirje|tilaus)|logga(ut|av)|utloggning|avregistrera|avprenumerera|logg?(ut|av|ud)|utlogging|avmeld(ing)?|abmeld(en|ung)|ausloggen|abbestellen|(se)?deconnecter|(se)?deconnexion|(se)?desabonner|desinscription|(cerrar|cierre)(de)?sesion|salir|desconectar(se)?|cancelarsuscripcion|darsedebaja|sair|(terminar|encerrar)sessao|cancelar(inscricao|subscricao|assinatura))$/;
const COUNTED = /^(go|out|r|ref|track|click|redirect|clickout|visit|aff)$/, INNER = /^\/(.*\/)?(api|auth|_next)(\/|$)/i;
export function acts(u, page = true) {
  const v = new URL(u), p = parts(v);
  return p.some((x, i) => OUT.test(x) || OUT.test(x + (p[i + 1] ?? '')) || COUNTED.test(x)) || (page && INNER.test(v.pathname)) || [...v.searchParams].flat().some((x) => OUT.test(plain(x)));
}

const NEAR = new BlockList();
for (const [a, n] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.168.0.0', 16]]) NEAR.addSubnet(a, n);
for (const [a, n] of [['::', 127], ['fc00::', 7], ['fe80::', 10]]) NEAR.addSubnet(a, n, 'ipv6');
export async function isPrivate(host) {
  const h = host.replace(/^\[|\]$|\.$/g, '').toLowerCase();
  if (/(^|\.)(localhost|local|internal|ts\.net)$/.test(h)) return true;
  const ips = isIP(h) ? [{ address: h }] : await lookup(h, { all: true }).catch(() => []);
  return ips.some(({ address: a }) => NEAR.check(a, isIP(a) === 6 ? 'ipv6' : 'ipv4'));
}

function* tags(html, name) {
  for (const [tag] of html.matchAll(new RegExp(`<${name}\\b(?:"[^"]*"|'[^']*'|[^'">])*>`, 'gi'))) {
    const at = {};
    for (const m of tag.slice(name.length + 1, -1).matchAll(/([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) at[m[1].toLowerCase()] ??= text(m[2] ?? m[3] ?? m[4] ?? '');
    yield at;
  }
}
// The first tag counts, as on the platforms.
export function meta(html, key) {
  for (const t of tags(html, 'meta')) if ((t.property ?? t.name)?.toLowerCase() === key) return t.content?.trim() || null;
  return null;
}

// [width, height] of a PNG, JPEG, WebP or GIF, null for anything else or a cut file.
export function size(b) {
  try {
    if (b.toString('latin1', 1, 4) === 'PNG') return b.toString('latin1', b.length - 8, b.length - 4) === 'IEND' ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null;
    if (b.toString('latin1', 0, 3) === 'GIF') return [b.readUInt16LE(6), b.readUInt16LE(8)];
    if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') {
      if (b.length < b.readUInt32LE(4) + 8) return null;
      const k = b.toString('latin1', 12, 16);
      if (k === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
      if (k === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
      const n = b.readUInt32LE(21);
      return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1];
    }
    if (b[0] === 0xff && b[1] === 0xd8) {
      for (let i = 2; i < b.length; ) {
        if (b[i] !== 0xff) return null;
        const m = b[i + 1];
        if (m === 0xff) { i++; continue; }
        if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return b.lastIndexOf(Buffer.from([0xff, 0xd9])) > i ? [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)] : null;
        i += 2 + b.readUInt16BE(i + 2);
      }
    }
  } catch { /* cut short */ }
  return null;
}

// One page of each kind, the kinds with most pages first: /blog/a and /blog/b are one kind, /about and /pricing are two.
export function pick(urls, max) {
  const kinds = new Map();
  for (const u of urls) {
    const seg = new URL(u).pathname.split('/').filter(Boolean);
    if (!seg.length || acts(u)) continue;
    const lang = /^[a-z]{2}(-[a-z]{2})?$/i.test(seg[0]) ? seg[0] : '';
    const rest = lang ? seg.slice(1) : seg;
    const k = rest.length > 1 ? `${lang}/${rest[0]}/${rest.length}` : u;
    if (kinds.has(k)) kinds.get(k).push(u);
    else kinds.set(k, [u]);
  }
  return [...kinds.values()].sort((a, b) => b.length - a.length).slice(0, max).map((v) => v[v.length >> 1]);
}

// pages: [{ url, front, og, ogSize, ogStatus, ogWhy, ogSkip, hash, x, xHash, xSkip }]. The general picture is right on the front page, sign-in and legal pages.
const SIGNIN = /^(login|signin|signup|register|kirjaudu(sisaan)?|rekisteroidy|loggain|logginn|registrera|anmelden|registrieren|connexion|seconnecter|inscription|iniciarsesion|registrarse|entrar|iniciarsessao)$/;
const LEGAL = /^(privacy|terms|cookies?|legal)(policy|notice|statement|conditions|andconditions|of(service|use))?$|^(tietosuoja(seloste|kaytanto)?|kayttoehdot|evasteet|integritet(spolicy)?|(anvandar)?villkor|personvern|vilkar|datenschutz|impressum|agb|confidentialite|mentionslegales|privacidad|avisolegal|terminos|privacidade|termos)$/;
const FULL = /^https?:\/\//i;
export function verdicts(pages) {
  const hits = [], at = (p) => new URL(p.url).pathname;
  const fronts = new Set(['/', ...pages.filter((p) => p.front).map((p) => stem(at(p)))]);
  const general = (p) => fronts.has(stem(at(p))) || parts(new URL(p.url)).some((x) => SIGNIN.test(x) || LEGAL.test(x));
  for (const p of pages) {
    if (!p.og) hits.push(`no-picture ${at(p)}`);
    else if (!FULL.test(p.og)) hits.push(`not-a-full-address ${at(p)}: ${show(p.og)}`);
    else if (p.ogSkip) continue;
    else if (p.ogStatus !== 200 || !p.ogSize) hits.push(`broken ${at(p)}: ${p.ogStatus || p.ogWhy} ${show(p.og)}`);
    else if (p.ogSize[0] < 1200 || Math.abs(p.ogSize[0] / p.ogSize[1] - 1200 / 630) > 0.02) hits.push(`size ${at(p)}: ${p.ogSize.join('x')}, not 1200x630`);
    if (p.x && !FULL.test(p.x)) hits.push(`not-a-full-address-on-x ${at(p)}: ${show(p.x)}`);
    else if (p.x && p.og && p.x !== p.og && !p.xSkip && p.xHash !== p.hash) hits.push(`other-on-x ${at(p)}: ${show(p.x)}`);
  }
  const shared = new Set(pages.filter((p) => p.hash && general(p)).map((p) => p.hash)), by = new Map();
  for (const p of pages) {
    if (!p.hash || general(p)) continue;
    if (shared.has(p.hash)) hits.push(`front-page-picture ${at(p)}`);
    else by.set(p.hash, [...(by.get(p.hash) ?? []), p]);
  }
  for (const v of by.values()) {
    if (v.length < 2) continue;
    const names = v.map(at).join(' ');
    hits.push(new Set(v.map((p) => stem(at(p)))).size === 1 ? `same-in-languages ${names}: right only when the H1 is the same` : `same-picture on ${v.length} pages: ${names}`);
  }
  return hits;
}

const UA = { 'user-agent': 'Mozilla/5.0 (compatible; share-image-check)' };
const MB = { page: 5, picture: 15, sitemap: 50 };
// site: { base, local, hosts: the live hosts a local site answers for }. skip: our own rule stopped it, so it says nothing about the site.
export async function get(u, site, kind) {
  let at = u;
  const no = (why, skip = true) => ({ status: 0, url: at, body: Buffer.alloc(0), why, skip });
  try {
    for (let hop = 0; hop <= 5; hop++) {
      let v = new URL(at);
      if (site.local && site.hosts.has(bare(v.host))) v = new URL(site.base + v.pathname + v.search);
      at = v.href;
      if (bare(v.host) !== bare(new URL(site.base).host) && (kind !== 'picture' || site.local)) return no('on another host');
      if (acts(at, kind === 'page')) return no('it may do something');
      if (!site.local && (await isPrivate(v.hostname))) return no('a private address', false);
      const r = await fetch(at, { headers: UA, redirect: 'manual', signal: AbortSignal.timeout(30000) });
      const to = r.status >= 300 && r.status < 400 && r.headers.get('location');
      if (to) { await r.body?.cancel(); at = new URL(to, at).href; continue; }
      const got = [];
      let n = 0;
      for await (const c of r.body ?? []) { if ((n += c.length) > MB[kind] << 20) return no(`over ${MB[kind]} MB`); got.push(c); }
      return { status: r.status, url: at, body: Buffer.concat(got) };
    }
    return no('more than 5 redirects');
  } catch (e) {
    return no(e.cause?.code ?? e.name, false);
  }
}

const PARTS = 200;
// Every address in the sitemap and its parts, as written there.
async function sitemap(site, missed) {
  const urls = [], queue = [`${site.base}/sitemap.xml`];
  let n = 0;
  for (; n < queue.length && n <= PARTS; n++) {
    const r = await get(queue[n], site, 'sitemap');
    if (r.status !== 200) { missed.push(`sitemap ${r.status || r.why} ${show(r.url)}`); continue; }
    let x;
    try { x = (r.body[0] === 0x1f && r.body[1] === 0x8b ? gunzipSync(r.body, { maxOutputLength: MB.sitemap << 20 }) : r.body).toString(); } catch (e) { missed.push(`sitemap ${e.code === 'ERR_BUFFER_TOO_LARGE' ? `over ${MB.sitemap} MB` : 'not unzipped'} ${show(r.url)}`); continue; }
    const L = locs(x).filter((u) => URL.canParse(u));
    if (!L.length) { missed.push(`sitemap without addresses ${show(r.url)}`); continue; }
    const hosts = new Map();
    for (const u of L) { const h = bare(new URL(u).host); hosts.set(h, (hosts.get(h) ?? 0) + 1); }
    if (site.local) site.hosts.add([...hosts].sort((a, b) => b[1] - a[1])[0][0]);
    if (/<sitemapindex/.test(x)) { for (const u of L) if (!queue.includes(u)) queue.push(u); } else for (const u of L) urls.push(u);
  }
  if (n < queue.length) missed.push(`${queue.length - n} parts of the sitemap left unread`);
  return urls;
}

async function main(argv) {
  const shots = argv.includes('--shots') ? argv[argv.indexOf('--shots') + 1] : null;
  const [name, max = '12'] = argv.filter((a, i) => !a.startsWith('--') && argv[i - 1] !== '--shots');
  const asked = /^https?:/.test(name) ? name : `https://${name}`;
  if (!name || !URL.canParse(asked) || !(+max > 0) || (argv.includes('--shots') && !shots)) { console.error('usage: cards.mjs <domain or http://localhost:port> [max pages] [--shots dir]'); return 2; }
  const base = new URL(asked).origin, missed = [], pages = [];
  const site = { base, local: await isPrivate(new URL(base).hostname), hosts: new Set() };
  const found = await sitemap(site, missed);
  const same = (u) => bare(new URL(u).host) === bare(new URL(base).host) || site.hosts.has(bare(new URL(u).host));
  const way = (u) => new URL(u).pathname.replace(/\/$/, '');

  const open = async (url, front) => {
    const r = await get(url, site, 'page');
    if (r.status !== 200) return void missed.push(`page ${r.status || r.why} ${show(url)}`);
    // The front page may send on to /en or /en/feed; a sign-in page is not the front page.
    if (way(r.url) !== way(url) && (!front || parts(new URL(r.url)).some((x) => SIGNIN.test(x)))) return void missed.push(`page moved ${show(url)} -> ${show(r.url)}`);
    const html = r.body.toString(), p = { url: r.url, front, og: meta(html, 'og:image'), x: meta(html, 'twitter:image') };
    if (front && site.local) for (const t of tags(html, 'link')) if (t.rel?.toLowerCase() === 'canonical' && URL.canParse(t.href)) site.hosts.add(bare(new URL(t.href).host));
    const pic = async (u) => {
      const g = await get(u, site, 'picture'), s = g.status === 200 ? size(g.body) : null;
      if (g.skip) missed.push(`picture of ${new URL(p.url).pathname}, ${g.why}: ${show(g.url)}`);
      return { ...g, size: s, hash: s && createHash('md5').update(g.body).digest('hex') };
    };
    if (p.og && FULL.test(p.og)) {
      const g = await pic(p.og);
      Object.assign(p, { ogStatus: g.status, ogWhy: g.why, ogSkip: g.skip, ogSize: g.size, hash: g.hash });
      if (shots && g.size) { fs.mkdirSync(shots, { recursive: true }); fs.writeFileSync(path.join(shots, `${(new URL(p.url).pathname.replace(/[^\w-]+/g, '_').replace(/^_|_$/g, '') || 'front').slice(0, 80)}.png`), g.body); }
      if (p.x && p.x !== p.og && FULL.test(p.x)) { const o = await pic(p.x); Object.assign(p, { xHash: o.hash, xSkip: o.skip }); }
    }
    pages.push(p);
  };
  await open(`${base}/`, true);
  const seen = pages[0] && way(pages[0].url);
  const all = [...new Set(found.filter(same).map((u) => base + new URL(u).pathname + new URL(u).search))].filter((u) => way(u) !== seen);
  const safe = all.filter((u) => !acts(u)), kinds = pick(safe, Infinity);
  for (const u of kinds.slice(0, +max - 1)) await open(u, false);

  const hits = verdicts(pages);
  for (const p of pages) console.log(`${new URL(p.url).pathname}  ${p.ogStatus === undefined ? '-' : `${p.ogStatus || p.ogWhy} ${p.ogSize?.join('x') ?? 'no picture'} ${p.hash?.slice(0, 8) ?? ''}`}`);
  for (const h of hits) console.log(`HIT ${h}`);
  for (const m of missed) console.log(`NOT CHECKED ${m}`);
  if (pages.length < 2) console.log('NOT CHECKED only the front page was found');
  if (kinds.length > +max - 1) console.log(`${kinds.length - +max + 1} more kinds of page not opened, [max pages] is ${max}`);
  if (all.length > safe.length) console.log(`${all.length - safe.length} addresses not opened, they may do something: ${all.filter((u) => acts(u)).slice(0, 5).map((u) => new URL(u).pathname).join(' ')}`);
  console.log(`${pages.length} pages, ${hits.length} hits`);
  return hits.length ? 1 : missed.length || pages.length < 2 ? 2 : 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  // The name only: the message of a fault can hold a whole address.
  process.exitCode = await main(process.argv.slice(2)).catch((e) => { console.log(`NOT CHECKED stopped: ${e.code ?? e.name}`); return 2; });
}
