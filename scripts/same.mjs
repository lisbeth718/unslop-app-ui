#!/usr/bin/env node
// N7, one look on every page: heading fonts and light/dark on the public pages of a live site.
//   node same.mjs <domain or http://localhost:port> [max pages, 12] [--json file] [--shots dir]
// GET only, and nothing it knows to act is opened. It presses the front page's button for light and dark, and on a phone, when none shows, one
// closed menu of the header (menuButton: its list of names is a first sieve and misses some). What holds is the block after a press: only the
// site's own scripts, styles, fonts and pictures go out, no page, no data, no other site. Exit 1 on a hit, 2 when there is no hit but something could not be checked.
// measure() takes its browser and its fetch as arguments, so another tool can bring its own.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const bare = (h) => h.replace(/^www\./, '');
const locs = (x) => [...x.matchAll(/<loc>\s*(?:<!\[CDATA\[)?([^<\]]+)/g)].map((m) => m[1].trim().replace(/&amp;/g, '&'));
// Never open what does something: a sign-out, a counted or paid link.
const ACTS = /^\/(\w\w\/)?(go|out|r|ref|track|click|api|auth|_next|logout|log-out|signout|sign-out|unsubscribe|kirjaudu-ulos|logga-ut|logg-ut)(\/|$)/i;
const look = () => {
  const cv = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const known = {};
  // lab(), oklch(), color() and the rest come out as rgb, through one painted pixel.
  const N = (c) =>
    (known[c] ??= (() => {
      if (/^rgb\(/.test(c)) return c;
      cv.clearRect(0, 0, 1, 1);
      cv.fillStyle = c;
      cv.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = cv.getImageData(0, 0, 1, 1).data;
      return a > 253 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${+(a / 255).toFixed(2)})`;
    })());
  const P = (c) => (c.match(/[\d.]+/g) || []).map(Number);
  const L = (c) => {
    const v = P(c)
      .slice(0, 3)
      .map((x) => {
        x /= 255;
        return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
      });
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  };
  const vis = (e) => {
    const r = e.getBoundingClientRect(),
      s = getComputedStyle(e);
    return r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && +s.opacity > 0.1;
  };
  const path = (e) => {
    const o = [];
    for (; e && e !== document.body && o.length < 3; e = e.parentElement)
      o.unshift(e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : ''));
    return o.join(' > ').slice(0, 130);
  };
  const heads = [...document.querySelectorAll('h1,h2,h3')]
    .filter((h) => vis(h) && h.innerText.trim() && !h.closest('footer,nav,[class*=not-prose] figure'))
    .map((h) => {
      const s = getComputedStyle(h);
      return {
        t: h.tagName,
        f: s.fontFamily
          .split(',')[0]
          .replace(/["']/g, '')
          .replace(/_Fallback.*$/, ''),
        s: Math.round(parseFloat(s.fontSize)),
        w: s.fontWeight,
        x: h.innerText.trim().slice(0, 40),
        // where it stands: itself and every part around it, "tag class class"
        in: (() => {
          const o = [];
          for (let e = h; e && e !== document.body; e = e.parentElement) o.push([e.tagName.toLowerCase(), ...e.classList].join(' '));
          return o;
        })(),
      };
    });
  const boxes = [];
  for (const e of document.querySelectorAll('body, body *')) {
    const s = getComputedStyle(e),
      r = e.getBoundingClientRect(),
      c = N(s.backgroundColor);
    if ((P(c)[3] ?? 1) < 0.9 || !vis(e) || r.width * r.height < 24000 || r.width < 180 || r.height < 60 || /^(IMG|VIDEO|CANVAS|IFRAME|SVG)$/i.test(e.tagName))
      continue;
    boxes.push({ p: path(e) || 'body', c, l: +L(c).toFixed(3), a: Math.round(r.width * r.height), y: Math.round(r.y + scrollY), h: Math.round(r.height) });
  }
  // The ground: the innermost part that covers most of the page, else what the browser paints by itself. null: a picture or a gradient.
  const cs = getComputedStyle(document.documentElement).colorScheme;
  const bare = /dark/.test(cs) && (!/light/.test(cs) || matchMedia('(prefers-color-scheme: dark)').matches) ? 'rgb(18, 18, 18)' : 'rgb(255, 255, 255)';
  const whole = Math.max(document.documentElement.scrollWidth * document.documentElement.scrollHeight, innerWidth * innerHeight);
  let page = bare,
    base = bare; // base: html and body alone, so a wide part that ignores dark is not taken for the ground
  for (const e of [document.documentElement, document.body, ...document.querySelectorAll('body *')]) {
    const z = getComputedStyle(e),
      q = e.getBoundingClientRect(),
      root = e === document.body || e === document.documentElement;
    if (!root && (q.width * q.height < whole * 0.6 || z.visibility === 'hidden' || +z.opacity < 0.9)) continue;
    if ((P(N(z.backgroundColor))[3] ?? 1) > 0.9) page = N(z.backgroundColor);
    else if (z.backgroundImage !== 'none' && z.position !== 'absolute') page = null;
    if (root) base = page;
  }
  const faint = [];
  for (const e of document.querySelectorAll('body *')) {
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1) || !vis(e) || e.closest('[aria-hidden=true],[disabled],svg'))
      continue;
    const s = getComputedStyle(e);
    if (/text/.test(s.backgroundClip + s.webkitBackgroundClip)) continue;
    let b = null,
      op = 1,
      bad = false;
    for (let q = e; q; q = q.parentElement) {
      const z = getComputedStyle(q);
      op *= +z.opacity;
      if (z.backgroundImage !== 'none' || (z.backdropFilter !== 'none' && z.backdropFilter)) {
        bad = true;
        break;
      }
      // a shape drawn by ::before or ::after may be what the text stands on
      if (
        ['::before', '::after'].some((x) => {
          const y = getComputedStyle(q, x);
          return y.content !== 'none' && (y.backgroundImage !== 'none' || (P(N(y.backgroundColor))[3] ?? 1) > 0);
        })
      ) {
        bad = true;
        break;
      }
      const a = P(N(z.backgroundColor))[3] ?? 1;
      if (a > 0.95) {
        b = N(z.backgroundColor);
        break;
      }
      if (a > 0) {
        bad = true;
        break;
      }
      if (/absolute|fixed/.test(z.position) && q !== e) {
        bad = true;
        break;
      }
    }
    if (bad || op < 0.95 || (P(N(s.color))[3] ?? 1) < 0.95) continue;
    const m = L(N(s.color)),
      n = L(b || bare),
      k = (Math.max(m, n) + 0.05) / (Math.min(m, n) + 0.05);
    if (k < 2.5) faint.push({ k: +k.toFixed(2), p: path(e), x: e.innerText.trim().slice(0, 40) });
  }
  return {
    heads,
    boxes,
    faint,
    page,
    base,
    cs,
  };
};
// A language prefix or www is the same page, as in edges.mjs.
const place = (u) => {
  const x = new URL(u);
  return bare(x.host) + x.pathname.replace(/^\/(en|fi|sv|nb|no|da|de|es|fr|it|pt|nl|pl|et|ja)(-[a-zA-Z]{2})?(?=\/|$)/, '').replace(/\/$/, '');
};
const THEME =
    /\b(theme|colou?r (mode|scheme)|(dark|light|night) mode|(switch|change) to (dark|light)|(tumma|vaalea)\w* tila\w*|tema(t)?|(mörkt|ljust|mørkt?|lyst?) läge|(mørk|lys) modus)\b|teema(a|an|n)?\b/i,
  CHOICE = /^(light|dark|system|auto|vaalea|tumma|ljust?|mörkt?|lyst?|mørkt?)$/i,
  DARK = /^\s*(dark|tumma|mörkt?|mørkt?)( |$)/i,
  LIGHT = /^\s*(light|vaalea|ljust?|lyst?)( |$)/i;
const lum = (c) => {
  const v = (c || 'rgb(255, 255, 255)').match(/[\d.]+/g).map(Number);
  return (v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11) / 255;
};
// Did the ground go from light to dark between two looks at a page?
const turned = (l, d) => ['page', 'base'].some((g) => l[g] && d[g] && lum(l[g]) > 0.5 && lum(d[g]) < 0.4);
// On a phone the theme button may be in the menu. A menu says that it is closed; what is named after a language, a cart, an account, signing in or
// out, a search or feedback is something else. The names
// are a first sieve, not the guard: a name it does not know is pressed, and the route's c.pressed rule refuses what the press sends.
const NO_MENU =
  /lang(uage)?\b|locale|kiel(i|en|et)\b|språk|sprog|sprache|idioma|langue|english|suomi|svenska|norsk|dansk|deutsch|español|français|^[a-z]{2}\b(?! )|cart|basket|kori|varukorg|kurv|account|profile|profiili|\btili|konto|(log|sign)[ -]?(in|out|up|on|off)\b|regist|kirjaudu|rekister|logga|logg |search|haku|hae\b|sök|søk|feedback|palaute/i;
const nameOf = (l) => l.evaluate((e) => e.getAttribute('aria-label') || e.title || e.innerText || '').then(oneLine);
const menuButton = async (p) => {
  for (const l of (await p.locator('header button[aria-expanded=false]:visible, nav button[aria-expanded=false]:visible').all()).reverse())
    if (!NO_MENU.test(await nameOf(l))) return l;
};
// Does any page follow the device's own setting? If not, the other theme is reached by the button only.
const followsSetting = (R) => Object.values(R.pages).some((v) => v.light && v.dark && turned(v.light, v.dark));
// Throws on what is no address.
export const originOf = (dom) => {
  const o = /^https?:/.test(dom) ? dom.replace(/\/$/, '') : `https://${dom}`;
  new URL(o);
  return o;
};
// A button's name may be split over lines ("Switch to\nDark\n mode").
const oneLine = (s) => s.replace(/\s+/g, ' ').trim();

// What the pages look like, no verdict yet. get(url): the text; '' when there is no such file; throws when it could not be read. newContext(options): a browser context. allowed(url): may this page be
// opened. until: no new page is opened after this moment.
export async function measure(dom, max, { get, newContext, allowed = () => true, shots = null, until = Infinity }) {
  const origin = originOf(dom),
    H = bare(new URL(origin).hostname);
  let urls = [];
  const unread = []; // a list of pages that failed: the pages it names are not looked at, and that is said
  const read = (u, what) =>
    get(u).catch((e) => {
      unread.push(`${what} could not be read: ${String(e.message).split('\n')[0].slice(0, 80)}`);
      return '';
    });
  const x = await read(origin + '/sitemap.xml', 'the sitemap');
  if (/<sitemapindex/.test(x)) for (const l of locs(x).slice(0, 10)) urls.push(...locs(await read(l, 'a part of the sitemap')));
  else urls = locs(x);
  for (const [a] of (await read(origin + '/', "the front page's links")).matchAll(/<a\b[^>]*>/g)) {
    const h = a.match(/href="(\/[^"#?]*)"/)?.[1];
    if (h && !h.startsWith('//') && !/rel="[^"]*(nofollow|sponsored)/.test(a) && !/\.\w{2,5}$/.test(h)) urls.push(origin + h);
  }
  const own = (l) => {
    try {
      const u = new URL(l);
      return bare(u.hostname) === H ? [origin + u.pathname + u.search] : []; // www or not, http or https: one address for a page
    } catch {
      return [];
    }
  };
  urls = [...new Set([origin + '/', ...urls].flatMap(own))].filter(
    (u) => !/\.(xml|txt|pdf|json|rss|md)$/.test(u) && !ACTS.test(new URL(u).pathname) && allowed(u),
  );
  const g = new Map();
  for (const u of urls) {
    const s = new URL(u).pathname.split('/').filter(Boolean),
      k = s.length < 2 ? '/' + s.join('/') : '/' + s.slice(0, -1).join('/') + '/*';
    (g.get(k) || g.set(k, []).get(k)).push(u);
  }
  const ks = [...g.values()].sort((a, b) => b.length - a.length),
    pick = [origin + '/'];
  for (let i = 0; i < 3; i++)
    for (const l of ks) {
      const u = l[Math.floor((i * l.length) / 3)];
      if (pick.length < max && !pick.includes(u)) pick.push(u);
    }
  const R = { dom, urls: urls.length, templates: g.size, unread, pages: {}, toggle: null };
  const ctx = async (cs, w = 1440) => {
    const c = await newContext({ viewport: { width: w, height: 900 }, colorScheme: cs, reducedMotion: 'reduce', serviceWorkers: 'block' });
    c.pressed = false;
    await c.routeWebSocket(/.*/, (ws) => ws.close());
    await c.route('**/*', (r) => {
      const q = r.request(),
        u = new URL(q.url()),
        t = q.resourceType();
      return q.method() !== 'GET' ||
        /^\/ingest/.test(u.pathname) ||
        t === 'media' ||
        (t === 'image' && !shots) ||
        (bare(u.hostname) !== H && !/font|stylesheet/.test(t)) ||
        (c.pressed && (!/^(script|stylesheet|font|image)$/.test(t) || bare(u.hostname) !== H || /\/api(\/|$)/i.test(u.pathname)))
        ? r.abort(c.pressed ? 'aborted' : 'failed') // aborted: a refused page change leaves the page as it is
        : r.fallback(); // to the route of whoever made the context, else out
    });
    return c;
  };
  const press = (c, l) => {
    c.pressed = true;
    return l.click({ timeout: 3000 });
  };
  const ownStyle = (q) => q.resourceType() === 'stylesheet' && `.${new URL(q.url()).hostname}`.endsWith('.' + H);
  let crashes = 0;
  const load = async (p, u) => {
    if (crashes > 1) throw new Error('not opened, the browser tab crashed twice before');
    if (Date.now() > until) throw new Error('not opened, no time left');
    if (!p.watched) {
      p.watched = true;
      p.on('crash', () => crashes++);
      p.on('response', (r) => r.status() >= 400 && ownStyle(r.request()) && p.unstyled++);
      p.on('requestfailed', (q) => ownStyle(q) && q.failure()?.errorText !== 'net::ERR_ABORTED' && p.unstyled++); // aborted: we left the page
    }
    if (p.context().pressed) {
      await p.goto('about:blank'); // the pressed page is gone before anything may go out again
      p.context().pressed = false;
    }
    p.unstyled = 0;
    let r = await p.goto(u, { waitUntil: 'load', timeout: 30000 });
    if (r?.status() === 429) {
      await p.waitForTimeout(8000);
      r = await p.goto(u, { waitUntil: 'load', timeout: 30000 });
    }
    if (r && r.status() >= 400) throw new Error('HTTP ' + r.status());
    if (p.unstyled) throw new Error("one of the site's stylesheets did not load");
    // A front page may lead to a feed or a language on the same site, not to a sign-in.
    const front =
      u === origin + '/' && bare(new URL(p.url()).hostname) === H && !/log-?in|sign-?in|auth|kirjaudu|logga-in|logg-inn/i.test(new URL(p.url()).pathname);
    if (!front && place(u) !== place(p.url())) throw new Error('landed on ' + p.url().split('?')[0]);
    // no colour fades: a colour halfway is not a finding
    await p.evaluate(() => {
      const s = new CSSStyleSheet();
      s.replaceSync('*,*::before,*::after{transition:none!important}');
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, s];
    });
    await p.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 3000))]));
    await p.waitForTimeout(350);
    if (
      !(await p.evaluate(() =>
        [...document.styleSheets].some((s) => {
          try {
            return s.cssRules.length > 5;
          } catch {
            return true;
          }
        }),
      ))
    )
      throw new Error('no stylesheet');
  };
  const noPicture = []; // a missing picture does not undo what was measured
  const shoot = async (p, k, name) => {
    if (!shots) return;
    fs.mkdirSync(shots, { recursive: true });
    await p
      .screenshot({ path: `${shots}/${H}${k.replace(/[^\w-]+/g, '_').slice(0, 80)}-${name}.jpg`, type: 'jpeg', quality: 60, fullPage: true })
      .catch((e) => noPicture.push(`${k} ${name}: ${String(e.message).split('\n')[0].slice(0, 80)}`));
  };
  for (const cs of ['light', 'dark']) {
    const c = await ctx(cs);
    const todo = [...pick];
    await Promise.all(
      [1, 2].map(async () => {
        const p = await c.newPage();
        while (todo.length) {
          const u = todo.shift(),
            k = u.replace(origin, '') || '/';
          try {
            await load(p, u);
            (R.pages[k] ||= {})[cs] = await p.evaluate(look);
            await shoot(p, k, cs);
          } catch (e) {
            (R.pages[k] ||= {}).err = String(e.message).split('\n')[0].slice(0, 120);
          }
        }
        await p.close().catch(() => {});
      }),
    );
    await c.close().catch(() => {});
  }
  const bySetting = followsSetting(R);
  for (const w of [1440, 390]) {
    const c = await ctx('light', w),
      p = await c.newPage();
    try {
      await load(p, origin + '/');
      const find = async () => {
        for (const l of await p.locator('button:visible, [role=switch]:visible, label:visible').all()) {
          // a label counts only on a tick box or a radio button: "Teema" above a text field is a topic
          const s = oneLine(
            await l.evaluate((e) =>
              e.tagName === 'LABEL' && !/^(radio|checkbox)$/.test(e.control?.type || '') ? '' : e.getAttribute('aria-label') || e.title || e.innerText || '',
            ),
          );
          if (s.length < 50 && (THEME.test(s) || CHOICE.test(s))) return l;
        }
      };
      let l = await find();
      if (!l && w === 390) {
        const m = await menuButton(p);
        if (m) {
          await press(c, m).catch(() => {});
          await p.waitForTimeout(500);
          l = await find();
        }
      }
      if (l) {
        const name = (await nameOf(l)).slice(0, 40);
        const a = await p.evaluate(look);
        let z = a;
        for (let i = 0; i < 3 && z.page === a.page && z.base === a.base; i++) {
          await press(c, l);
          await p.waitForTimeout(400);
          const o = p
            .locator('[role^=menuitem]:visible, [role=option]:visible, [role=radio]:visible, label:has(input[type=radio]):visible')
            .filter({ hasText: lum(a.page) < 0.4 ? LIGHT : DARK })
            .first();
          if (await o.count()) await press(c, o).catch(() => {});
          await p.waitForTimeout(500);
          z = await p.evaluate(look);
        }
        await load(p, origin + '/');
        const k = await p.evaluate(look);
        if (!a.page) throw new Error('the ground is a picture or a gradient');
        (R.toggle ||= {})[w] = { flips: z.page !== a.page || z.base !== a.base, kept: k.page === z.page && k.base === z.base, name, from: a, to: z };
        if (w === 1440 && !bySetting && R.toggle[w].flips && R.toggle[w].kept)
          for (const u of pick) {
            const key = u.replace(origin, '') || '/',
              v = R.pages[key];
            if (!v?.light) continue;
            try {
              await load(p, u);
              v.pressed = await p.evaluate(look);
              await shoot(p, key, 'button');
            } catch (e) {
              v.err = 'after the button, ' + String(e.message).split('\n')[0].slice(0, 120);
            }
          }
      }
    } catch (e) {
      (R.toggle ||= {})[w] = { err: String(e.message).split('\n')[0].slice(0, 120) };
    }
    await c.close().catch(() => {});
  }
  return { R, noPicture, picked: pick.length };
}

// What is wrong, from what measure() saw. R.hits: a line each, for a person. R.found: the same as data, for a program.
export function verdicts(R) {
  const bySetting = followsSetting(R);
  const found = [];
  const hits = [];
  const ok = Object.entries(R.pages).filter(([, v]) => v.light);
  const T = (t) => {
    const m = {};
    for (const [u, v] of ok) for (const h of v.light.heads) if (h.t === t && h.s >= 15) ((m[h.f] ||= new Map()).get(u) || m[h.f].set(u, new Set()).get(u)).add(JSON.stringify(h.in || []));
    return m;
  };
  for (const t of ['H1', 'H2', 'H3']) {
    const m = Object.entries(T(t)).sort((a, b) => b[1].size - a[1].size);
    if (m.length > 1) {
      hits.push(`FONT ${t}: ${m.map(([f, s]) => `${f} on ${s.size} pages (${[...s.keys()].slice(0, 2).join(', ')})`).join('; ')}`);
      found.push({ kind: 'font', level: t, fonts: m.map(([font, s]) => ({ font, pages: [...s].map(([page, at]) => ({ page, at: [...at].map((x) => JSON.parse(x)) })) })) });
    }
  }
  const hf = new Set(ok.flatMap(([, v]) => v.light.heads.map((h) => h.f)));
  const h1 = {};
  // The home page may have one larger h1.
  for (const [u, v] of ok) if (u !== '/') for (const h of v.light.heads) if (h.t === 'H1') (h1[h.s] ||= new Set()).add(u);
  if (Object.keys(h1).length > 3)
    hits.push(
      `SIZE H1: ${Object.entries(h1)
        .map(([s, u]) => `${s}px x${u.size}`)
        .join(', ')}`,
    );
  // Two looks at each page, light first: by the device's setting, or by the button when only that changes the theme.
  const pair = ([, v]) => {
    const o = bySetting ? v.dark : v.pressed;
    return !o ? null : lum(v.light.base || v.light.page) >= lum(o.base || o.page) ? [v.light, o] : [o, v.light];
  };
  const paired = ok.map((x) => [x[0], pair(x)]).filter(([, q]) => q);
  const themed = paired.filter(([, q]) => turned(...q));
  const pages2 = [
    ...themed.map(([u, [l, d]]) => [u, l, d, 1440]),
    ...Object.entries(R.toggle || {})
      .filter(([, v]) => v.flips)
      .map(([w, v]) => {
        const L = lum(v.from.page) > lum(v.to.page);
        return [`/ after the button at ${w}`, L ? v.from : v.to, L ? v.to : v.from, +w];
      }),
  ];
  R.themes = pages2.length ? 'light and dark' : 'one';
  const seen = new Set();
  for (const [u, l, d, w] of pages2) {
    const page = u.split(' ')[0];
    for (const q of d.boxes) {
      if (q.p === 'body') continue;
      const same = l.boxes.find((o) => o.p === q.p && o.c === q.c && Math.abs(o.a - q.a) < o.a * 0.1);
      const big = q.a > 1440 * 900 * 0.1;
      if (!same || !(q.l > 0.6 || (big && q.l > 0.12))) continue;
      // first: how much of the first screen it fills
      const first = ((q.a / q.h) * Math.max(0, Math.min(900, q.y + q.h) - Math.max(0, q.y))) / (w * 900);
      found.push({ kind: 'part', page, width: w, part: q.p, colour: q.c, first: +first.toFixed(2) });
      if (!seen.has(q.p)) {
        seen.add(q.p);
        hits.push(`THEME ${u}: ${q.p} is ${q.c} in both themes (${q.a} px², y ${q.y})`);
      }
    }
    const lf = new Set(l.faint.map((f) => f.p + f.x));
    for (const f of d.faint)
      if (!lf.has(f.p + f.x) && !seen.has('f' + f.p)) {
        seen.add('f' + f.p);
        found.push({ kind: 'faint', page, width: w, part: f.p, ratio: f.k, text: f.x });
        hits.push(`DARK TEXT ${u}: "${f.x}" ${f.k}:1 in ${f.p}`);
      }
  }
  const deaf = paired.filter(([u, [l]]) => l.page && !themed.some(([x]) => x === u)).map(([u]) => u);
  if (themed.length && deaf.length) {
    hits.push(`THEME: ${deaf.length} of ${paired.length} pages do not follow ${bySetting ? 'the dark setting' : 'the button'}: ${deaf.slice(0, 4).join(', ')}`);
    found.push({ kind: 'pages', pages: deaf, of: paired.length, by: bySetting ? 'setting' : 'button' });
  }
  for (const [w, v] of Object.entries(R.toggle || {})) {
    if (v.flips === false) hits.push(`BUTTON at ${w}: the button "${v.name}" changes nothing`);
    else if (v.flips && !v.kept) hits.push(`BUTTON at ${w}: the choice is lost on reload`);
    if (v.flips === false || (v.flips && !v.kept)) found.push({ kind: 'button', width: +w, name: v.name, fault: v.flips ? 'lost' : 'dead' });
  }
  // What could not be checked is said, never counted as clean.
  const not = [...(R.unread || [])];
  if (ok.length === 1) not.push('only one page was opened, so there was nothing to compare it with');
  for (const [u, v] of Object.entries(R.pages)) {
    if (v.err) not.push(`${u}: ${v.err}`);
    else if (!v.light?.page || !v.dark?.page) not.push(`${u}: light and dark, the ground is a picture or a gradient`);
  }
  for (const [w, v] of Object.entries(R.toggle || {})) if (v.err) not.push(`the theme button at ${w}: ${v.err}`);
  R.notChecked = not;
  R.hits = hits;
  R.found = found;
  R.looked = ok.length;
  R.opened = Object.entries(R.pages).filter(([, v]) => !v.err).map(([u]) => u);
  R.fonts = [...hf];
  R.button = !R.toggle ? 'none found' : Object.values(R.toggle).some((v) => v.err) ? 'not checked' : 'yes';
  return R;
}

async function cli() {
  setInterval(() => {}, 1000); // a timeout signal alone does not keep Node running
  const A = process.argv.slice(2),
    opt = (n) => {
      const i = A.indexOf(n);
      return i < 0 ? null : A.splice(i, 2)[1];
    };
  const json = opt('--json'),
    shots = opt('--shots');
  const dom = A[0],
    max = +(A[1] || 12);
  if (!dom || !(max > 0)) {
    console.error('usage: same.mjs <domain or http://localhost:port> [max pages, 12] [--json file] [--shots dir]');
    process.exit(2);
  }
  try {
    originOf(dom);
  } catch {
    console.error(`not an address: ${dom}`);
    process.exit(2);
  }
  const get = async (u) => {
    const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 unslop-app-ui' }, signal: AbortSignal.timeout(20000) });
    if (r.ok) return await r.text();
    if (r.status === 404 || r.status === 410) return '';
    throw new Error('HTTP ' + r.status);
  };
  const { loadPlaywright } = await import('./edges.mjs');
  const { chromium } = loadPlaywright();
  let b;
  try {
    b = await chromium.launch({ channel: 'chrome' });
  } catch {
    try {
      b = await chromium.launch();
    } catch (e) {
      console.error('no browser: ' + e.message.split('\n')[0]);
      process.exit(2);
    }
  }
  const { R, noPicture, picked } = await measure(dom, max, { get, shots, newContext: (o) => b.newContext(o) });
  await b.close();
  verdicts(R);
  if (json) fs.writeFileSync(json, JSON.stringify(R));
  console.log(
    `== ${dom}: ${R.looked} of ${picked} pages, ${R.templates} kinds, heading fonts ${R.fonts.join(' + ') || 'none'}, themes: ${R.themes}, button: ${R.button}, hits ${R.hits.length}`,
  );
  for (const h of R.hits.slice(0, 25)) console.log('  ' + h.slice(0, 330));
  for (const n of noPicture.slice(0, 5)) console.log('  NO PICTURE ' + n);
  if (noPicture.length > 5) console.log(`  NO PICTURE of ${noPicture.length - 5} more`);
  for (const n of R.notChecked.slice(0, 25)) console.log('  NOT CHECKED ' + n);
  process.exit(R.hits.length ? 1 : R.notChecked.length || !R.looked ? 2 : 0);
}
if (import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1] || '.')).href) await cli();
