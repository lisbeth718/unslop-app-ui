#!/usr/bin/env node
// edges.mjs <url> [<url> ...] [--width=1440,390] [--json] : finds near-misses, edges that should meet and are a few px off.
// Exit 1 when a page has one, 2 when a page could not be opened. A hit is a reason to look, the picture decides. Rule: ../SKILL.md
// A page that redirects (a signed-in one lands on the login page) is NOT CHECKED, never clean.
// In an ES module that is already signed in: import { measureEdges } from "./edges.mjs"; const hits = await page.evaluate(measureEdges);
import { createRequire } from "node:module"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";

// Runs inside the page, so it may use nothing from outside itself. Returns { kind: [example] }.
export function measureEdges() {
  const LOW = 1.5, out = {}, seen = new Set();
  const name = (e) => { const t = (e.getAttribute("aria-label") || e.innerText || "").replace(/\s+/g, " ").trim().slice(0, 28), c = (e.getAttribute("class") || "").split(/\s+/).slice(0, 3).join("."); return `<${e.tagName.toLowerCase()}${c ? "." + c : ""}>${t ? ` "${t}"` : ""}`; };
  const add = (kind, px, a, b) => { const s = `${Math.round(px * 10) / 10} px: ${name(a)} / ${name(b)}`; if (seen.has(kind + s)) return; seen.add(kind + s); (out[kind] ||= []).push(s); };
  const alpha = (c) => { if (!c || c === "transparent") return 0; const m = c.match(/^rgba?\(([^)]+)\)$/); if (m) { const p = m[1].split(/[ ,/]+/); return p.length > 3 ? parseFloat(p[3]) : 1; } const s = c.match(/\/\s*([\d.]+)(%?)\s*\)$/); return s ? parseFloat(s[1]) / (s[2] ? 100 : 1) : 1; };
  const style = new Map(), st = (e) => style.get(e) || (style.set(e, getComputedStyle(e)), style.get(e));
  const box = new Map(), bx = (e) => box.get(e) || (box.set(e, e.getBoundingClientRect()), box.get(e));
  const shut = new Map(), closed = (e) => { if (!e || e === document.body) return false; if (shut.has(e)) return shut.get(e); const v = (/hidden|clip/.test(st(e).overflowY) && bx(e).height < 1) || closed(e.parentElement); shut.set(e, v); return v; };
  const vis = (e) => { const r = bx(e), s = st(e); return r.width > 2 && r.height > 0.4 && s.visibility !== "hidden" && s.display !== "none" && +s.opacity > 0.05 && r.right > 0 && r.left < innerWidth && (!e.checkVisibility || e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) && !closed(e.parentElement); };
  const drawn = (e) => { const s = st(e); return alpha(s.backgroundColor) > 0.03 || s.boxShadow !== "none" || (parseFloat(s.borderTopWidth) > 0 && alpha(s.borderTopColor) > 0.03 && parseFloat(s.borderLeftWidth) > 0); };
  const off = (d) => { const a = Math.abs(d); return a >= LOW; };
  const all = [...document.body.querySelectorAll("*")].filter((e) => !e.closest("svg *, [aria-hidden=true] *, nextjs-portal") && vis(e));

  // 1. Two lines that end at the same corner, at different heights (sidebar header against top bar), across or down.
  const lines = { h: [], v: [] };
  // Rows of a list or table are no header line: three or more siblings of one tag AND one height, looked up from the row
  // itself (tr for a cell, li for a lone link). Different heights are bars and headers, which do count.
  const row = new Map(), inRow = (e) => { let x = /^T[DH]$/.test(e.tagName) ? e.parentElement : e; while (x.parentElement && x.parentElement !== document.body && x.parentElement.children.length === 1) x = x.parentElement; const g = x.parentElement; if (!row.has(g)) { const n = {}; for (const c of g.children) { const k = c.tagName + Math.round(bx(c).height); n[k] = (n[k] || 0) + 1; } row.set(g, n); } return (row.get(g)[x.tagName + Math.round(bx(x).height)] || 0) >= 3; };
  for (const e of all) {
    const s = st(e), r = bx(e), w = (k) => (s[`border${k}Style`] !== "none" && alpha(s[`border${k}Color`]) > 0.03 ? parseFloat(s[`border${k}Width`]) : 0);
    if (parseFloat(s.borderTopLeftRadius) > 2 || (w("Left") && w("Right") && w("Top") && w("Bottom"))) continue; // a closed box (tag, card) is no dividing line
    if (inRow(e)) continue;
    if (r.width >= 40) { if (w("Bottom")) lines.h.push({ at: r.bottom, a: r.left, b: r.right, e }); if (w("Top")) lines.h.push({ at: r.top, a: r.left, b: r.right, e }); if (r.height <= 2 && alpha(s.backgroundColor) > 0.03) lines.h.push({ at: r.bottom, a: r.left, b: r.right, e }); }
    if (r.height >= 40) { if (w("Right")) lines.v.push({ at: r.right, a: r.top, b: r.bottom, e }); if (w("Left")) lines.v.push({ at: r.left, a: r.top, b: r.bottom, e }); }
  }
  for (const set of [lines.h, lines.v]) for (const p of set) for (const q of set) {
    if (p === q || p.e.contains(q.e) || q.e.contains(p.e) || Math.abs(p.b - q.a) > 4 || Math.max(p.b - p.a, q.b - q.a) < 120) continue; // one side may be narrow: a sidebar collapsed to icons
    const d = q.at - p.at; if (!off(d) || Math.abs(d) > 14) continue;
    if (set.some((o) => (Math.abs(o.b - q.a) <= 4 && Math.abs(o.at - q.at) < LOW) || (Math.abs(o.a - p.b) <= 4 && Math.abs(o.at - p.at) < LOW))) continue; // each line already has its partner
    add("lines-miss", d, p.e, q.e);
  }

  for (const g of all) {
    const s = st(g); if (!/flex|grid/.test(s.display)) continue;
    const kids = [...g.children].filter((e) => vis(e) && !/absolute|fixed/.test(st(e).position)); if (kids.length < 2) continue;
    for (let i = 1; i < kids.length; i++) {
      const a = kids[i - 1], b = kids[i], p = bx(a), q = bx(b), beside = q.left >= p.right - 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > Math.min(p.height, q.height) * 0.5;
      if (!beside) continue;
      const ctl = (e) => { const c = e.matches("button,input,select,textarea,a,[role=combobox],[role=button]") ? e : null; return c && c.type !== "checkbox" && c.type !== "radio" && drawn(c) && bx(c).height >= 24 && bx(c).height <= 64 ? c : null; };
      // 2. Buttons and fields in one row with nearly the same height.
      if (ctl(a) && ctl(b)) { const d = q.height - p.height; if (off(d) && Math.abs(d) <= 8) add("control-heights", d, a, b); }
      // 3. Cards or panels side by side whose tops or bottoms nearly agree.
      else if (drawn(a) && drawn(b) && p.width >= 120 && q.width >= 120 && p.height >= 60 && q.height >= 60) { const t = q.top - p.top, u = q.bottom - p.bottom; if (off(t) && Math.abs(t) <= 14) add("tops-miss", t, a, b); else if (off(u) && Math.abs(u) <= 14) add("bottoms-miss", u, a, b); }
      // 4. An icon that is not on the middle of the one line of text beside it.
      const icon = [a, b].find((e) => e.matches("svg,img") && bx(e).width <= 28 && bx(e).height <= 28), text = icon === a ? b : a;
      if (icon && text !== icon && !text.querySelector("svg,img,div,p,button,input") && text.innerText?.trim()) {
        const rg = document.createRange(); rg.selectNodeContents(text); const rs = [...rg.getClientRects()].filter((r) => r.width > 1);
        const top = Math.min(...rs.map((r) => r.top)), bottom = Math.max(...rs.map((r) => r.bottom)); if (rs.length && rs.every((r) => Math.abs(r.top - rs[0].top) < 3)) { const d = (bx(icon).top + bx(icon).bottom) / 2 - (top + bottom) / 2; if (off(d) && Math.abs(d) <= 7) add("icon-off-centre", d, icon, text); }
      }
    }
  }

  // 5. Blocks stacked in one column whose left edges nearly agree.
  for (const g of all) {
    const kids = [...g.children].filter((e) => vis(e) && bx(e).width >= 160 && !/absolute|fixed/.test(st(e).position) && !/inline/.test(st(e).display)); if (kids.length < 2 || kids.length > 30 || st(g).textAlign === "center") continue;
    const edge = (e) => (drawn(e) || /^(H1|H2|H3|P|TABLE|UL|OL|FORM)$/.test(e.tagName) ? bx(e).left + (drawn(e) ? 0 : parseFloat(st(e).paddingLeft)) : null);
    for (let i = 1; i < kids.length; i++) { const a = kids[i - 1], b = kids[i], x = edge(a), y = edge(b); if (x === null || y === null || bx(b).top < bx(a).bottom - 2 || /center/.test(st(a).textAlign + st(b).textAlign + st(g).alignItems)) continue; const d = y - x; if (off(d) && Math.abs(d) <= 7) add("left-edges-miss", d, a, b); }
  }
  return out;
}

// Playwright from this skill's own folder, the project you stand in, or npx's cache.
export function loadPlaywright() {
  const bases = [path.dirname(fileURLToPath(import.meta.url)), process.cwd()], npx = path.join(os.homedir(), ".npm/_npx");
  if (fs.existsSync(npx)) for (const d of fs.readdirSync(npx)) bases.push(path.join(npx, d));
  for (const b of bases) for (const m of ["playwright", "playwright-core"]) { try { return createRequire(path.join(b, "x.js"))(m); } catch {} }
  console.error("playwright not found: run `npm install` in the skill's folder"); process.exit(2);
}
// The command line, shared with craft.mjs: opens each url at each width, runs `measure` in the page and prints the hits.
export async function cli(measure, me, wide) {
  const args = process.argv.slice(2), json = args.includes("--json"), urls = args.filter((a) => !a.startsWith("--")), widths = ((args.find((a) => a.startsWith("--width=")) || "").slice(8) || wide).split(",").map(Number);
  if (!urls.length || widths.some((w) => !(w > 0))) { console.error(`usage: ${me} <url> [...] [--width=${wide}] [--json]`); process.exit(2); }
  const { chromium } = loadPlaywright(); let b; try { b = await chromium.launch({ channel: "chrome" }); } catch { try { b = await chromium.launch(); } catch (e) { console.error("no browser: " + e.message.split("\n")[0]); process.exit(2); } }
  const tracker = /posthog|google-analytics|googletagmanager|clarity\.ms|plausible\.io|segment\.(com|io)|hotjar/;
  const same = (a, b) => { const k = (u) => { const x = new URL(u); return x.host.replace(/^www\./, "") + x.pathname.replace(/^\/(en|fi|sv|nb|no|da|de|es|fr|it|pt|nl|pl|et|ja)(-[a-zA-Z]{2})?(?=\/|$)/, "").replace(/\/$/, ""); }; return k(a) === k(b); }; // a language prefix or www is the same page
  let code = 0; for (const u of urls) for (const w of widths) { const p = await b.newPage({ viewport: { width: w, height: 900 }, reducedMotion: "reduce", hasTouch: w <= 480 }); // touch, so a press area made larger under (pointer: coarse) counts
    await p.route("**/*", (r) => { const q = r.request(), own = new URL(u).host; return !q.isNavigationRequest() && tracker.test(q.url()) && new URL(q.url()).host !== own ? r.abort() : r.continue(); });
    try { const res = await p.goto(u, { waitUntil: "load", timeout: 45000 }); if (res && res.status() >= 400) throw new Error("HTTP " + res.status()); await p.evaluate(() => document.fonts.ready.then(() => 1)); await p.waitForTimeout(1200); if (!same(u, p.url())) throw new Error("landed on " + p.url().split("?")[0]); const m = await p.evaluate(measure), n = Object.keys(m).filter((k) => k !== "not-measured").length; if (n && !code) code = 1;
      if (json) console.log(JSON.stringify({ url: u, width: w, hits: m })); else { console.log(`${u} @${w}: ${n ? "" : "no hits"}`); for (const [k, v] of Object.entries(m)) console.log(`  ${k} (${v.length}): ${v.slice(0, 4).join(" | ")}`); } }
    catch (e) { code = 2; console.log(`${u} @${w}: NOT CHECKED ${e.message.split("\n")[0]}`); } await p.close(); }
  await b.close(); process.exit(code);
}
if (import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1] || ".")).href) await cli(measureEdges, "edges.mjs", "1440,390");
