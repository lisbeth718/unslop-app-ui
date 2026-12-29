#!/usr/bin/env node
// craft.mjs <url> [<url> ...] [--width=1440,375] [--json] : measures the part 2 rules that can be measured. How they are used: ../references/applying.md.
// Exit codes as edges.mjs.
// In an ES module that has the page open: import { measureCraft } from "./craft.mjs"; const hits = await page.evaluate(measureCraft);
// Run it at 375 px (phone rules) and at 1440. A hit is a reason to look, the picture decides.
// Not seen: hover, open menus, text over a picture or gradient or under opacity below 1, placeholders and typed values, plain
// links in a menu list, a control under a fixed or sticky bar, a button that lies wholly
// inside a field or card and covers its middle, brand choices.
import fs from "node:fs"; import { pathToFileURL } from "node:url"; import { cli } from "./edges.mjs";

// Runs inside the page, so it may use nothing from outside itself. Returns { kind: [example] }; "not-measured" is a note, no hit.
export function measureCraft() {
  const out = {}, phone = innerWidth <= 480;
  const text = (e) => (e.getAttribute("aria-label") || e.innerText || e.getAttribute("placeholder") || "").replace(/\s+/g, " ").trim().slice(0, 28);
  const name = (e) => { const c = (e.getAttribute("class") || "").split(/\s+/).slice(0, 3).join("."), t = text(e); return `<${e.tagName.toLowerCase()}${c ? "." + c : ""}>${t ? ` "${t}"` : ""}`; };
  const add = (kind, what, e) => { const s = `${what}: ${name(e)}`; (out[kind] ||= []).includes(s) || out[kind].push(s); };
  const st = (e) => getComputedStyle(e);
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && (!e.checkVisibility || e.checkVisibility({ opacityProperty: true, visibilityProperty: true })); };
  const all = [...document.body.querySelectorAll("*")].filter((e) => !e.closest("svg *, [aria-hidden=true], nextjs-portal") && vis(e));
  const own = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim());

  // M8. The page scrolls sideways, or the frame that holds it does: most app shells scroll inside <main>, not the window.
  // A wrapper that scrolls sideways only (a wide table, a board, a carousel) is made that way.
  const frame = (e) => e.matches("main, [role=main]") || (e.scrollHeight > e.clientHeight + 1 && e.clientWidth >= innerWidth * 0.7 && e.clientHeight >= innerHeight * 0.5);
  const frames = [document.documentElement, ...all.filter((e) => /auto|scroll/.test(st(e).overflowX) && frame(e))];
  for (const f of frames) {
    const width = f === frames[0] ? innerWidth : f.clientWidth, right = f === frames[0] ? innerWidth : f.getBoundingClientRect().left + f.clientLeft + width; if (f.scrollWidth <= width + 1) continue;
    const wide = all.filter((e) => e !== f && f.contains(e) && e.getBoundingClientRect().right + f.scrollLeft > right + 1), cut = (e) => { for (let x = e.parentElement; x && x !== f; x = x.parentElement) if (st(x).overflowX !== "visible") return true; return false; };
    const e = wide.reverse().find((x) => !cut(x)) || f; add("sideways-scroll", `${f.scrollWidth - width} px${f === frames[0] ? "" : " inside " + f.tagName.toLowerCase()}`, e);
  }

  // M4, the other side: a press on one control that another one answers, mostly two stretched areas on wrapped or stacked neighbours.
  const CTL = "button, select, summary, input:not([type=hidden]), textarea, [role=button], [role=tab], [role=switch], [role=checkbox], [role=radio], [role=combobox], [role=menuitem], a[href]";
  const floats = (x, e) => { for (; x && !x.contains(e); x = x.parentElement) if (/fixed|sticky/.test(st(x).position) || x.matches("[role=menu], [role=listbox], [role=dialog], dialog")) return true; return false; }; // a bar scrolls clear, an open menu or dialog closes
  if (phone) for (const e of all.filter((x) => x.matches(CTL) && !x.disabled)) {
    const back = []; for (let x = e.parentElement; x; x = x.parentElement) if (x.scrollHeight > x.clientHeight || x.scrollWidth > x.clientWidth) back.push([x, x.scrollLeft, x.scrollTop]);
    e.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    const r = [...e.getClientRects()].find((q) => q.width > 1 && q.height > 1); let n = 0, of = 0, thief = null;
    const inside = (o) => { const p = o.getBoundingClientRect(), q = e.getBoundingClientRect(); return p.left >= q.left - 1 && p.right <= q.right + 1 && p.top >= q.top - 1 && p.bottom <= q.bottom + 1 && p.width * p.height < q.width * q.height * 0.9; };
    const mid = r && (r.left + r.right) / 2;
    if (r) for (const [X, f] of [...[0.15, 0.35, 0.5, 0.65, 0.85].map((f) => [mid, f]), ...(r.width > 12 ? [r.left + 3, r.right - 3].flatMap((X) => [0.35, 0.5, 0.65].map((f) => [X, f])) : [])]) { const Y = r.top + r.height * f; if (X < 0 || X >= innerWidth || Y < 0 || Y >= innerHeight) continue; of++; const h = document.elementFromPoint(X, Y), o = h?.closest(CTL); if (o && o !== e && !o.contains(e) && !e.contains(o) && !(e.labels && [...e.labels].some((l) => l.contains(h))) && !floats(o, e) && !inside(o)) { n++; thief = o; } }
    if (n) add("stolen-press", `${n} of ${of} presses go to ${name(thief)}`, e);
    for (const [x, left, top] of back) x.scrollTo({ left, top, behavior: "instant" });
  }

  if (phone) for (const e of all) {
    // M12. iOS zooms in when a field under 16 px gets focus.
    if (e.matches("textarea, select, input:not([type=checkbox], [type=radio], [type=button], [type=submit], [type=range], [type=color], [type=file], [type=hidden])") && parseFloat(st(e).fontSize) < 16) add("field-text-small", `${parseFloat(st(e).fontSize)} px`, e);
    // M4. A control a finger can miss. What answers the press counts, so a label or a stretched ::after around it is fine.
    if (!e.matches("button, select, summary, input:not([type=hidden]), [role=button], [role=tab], [role=switch], [role=checkbox], [role=radio], [role=combobox], [role=menuitem], a[href]") || e.disabled) continue;
    if (e.matches("a[href]") && (st(e).display === "inline" || (/^inline/.test(st(e).display) && own(e.parentElement)))) continue; // a link in running text
    const r = e.getBoundingClientRect(); if (r.width >= 43.5 && r.height >= 43.5) continue;
    const before = []; for (let x = e.parentElement; x; x = x.parentElement) if (x.scrollHeight > x.clientHeight || x.scrollWidth > x.clientWidth) before.push([x, x.scrollLeft, x.scrollTop]); // put back below: the picture is taken after this
    e.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    const q = e.getBoundingClientRect(), x = (q.left + q.right) / 2, y = (q.top + q.bottom) / 2, label = e.labels?.[0];
    const mine = (dx, dy) => { const X = x + dx, Y = y + dy; if (X < 0 || X >= innerWidth || Y < 0 || Y >= innerHeight) return false; const h = document.elementFromPoint(X, Y); return !!h && (e.contains(h) || (label && label.contains(h))); };
    const reach = (ax) => { let n = 1; for (const s of [1, -1]) for (let i = 1; i <= 44 && mine(ax ? i * s : 0, ax ? 0 : i * s); i++) n++; return n; };
    if (mine(0, 0)) { const w = Math.max(q.width, reach(true)), h = Math.max(q.height, reach(false)); if (w < 43 || h < 43) add("small-target", `${Math.round(w)}x${Math.round(h)} px`, e); }
    for (const [x, left, top] of before) x.scrollTo({ left, top, behavior: "instant" });
  }

  // M15. Text that is too faint against a plain background.
  const cv = document.createElement("canvas"); cv.width = cv.height = 1; const cx = cv.getContext("2d", { willReadFrequently: true }), memo = new Map();
  const rgba = (c) => { if (!memo.has(c)) { cx.clearRect(0, 0, 1, 1); cx.fillStyle = "#000"; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; memo.set(c, [d[0], d[1], d[2], d[3] / 255]); } return memo.get(c); };
  cx.fillStyle = "#fff"; const page = (() => { const d = document.createElement("div"); d.style.cssText = "background:Canvas;display:none"; document.body.append(d); const c = rgba(st(d).backgroundColor); d.remove(); return [c[0], c[1], c[2], 1]; })(); // dark when the page asks for the browser's dark scheme
  const over = (t, b) => [0, 1, 2].map((i) => t[i] * t[3] + b[i] * (1 - t[3]));
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  // A picture or a coloured layer laid behind the text by position, or a ::before with a background: the colour is not known.
  const bigger = (c) => { const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4; }; // a hairline or an underline is no ground
  const paints = (s) => s.backgroundImage !== "none" || rgba(s.backgroundColor)[3] > 0, laid = new Map();
  const layers = (x) => { if (!laid.has(x)) laid.set(x, [...["::before", "::after"].filter((k) => { const s = getComputedStyle(x, k); return s.content !== "none" && /absolute|fixed/.test(s.position) && paints(s) && +s.opacity > 0.02 && parseFloat(s.width) > 4 && parseFloat(s.height) > 4; }).map(() => null), ...[...x.children].filter((c) => /absolute|fixed/.test(st(c).position) && +st(c).opacity > 0.02 && bigger(c) && (/^(IMG|VIDEO|CANVAS|PICTURE)$/.test(c.tagName) || c.querySelector("img,video,canvas") || paints(st(c))))]); return laid.get(x); };
  const layered = (x, e) => { const r = e.getBoundingClientRect(); return layers(x).some((c) => { if (!c) return true; if (c.contains(e)) return false; const q = c.getBoundingClientRect(); return q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; }); };
  const ground = (e) => { const stack = []; for (let x = e; x; x = x.parentElement) { const s = st(x); if (s.backgroundImage !== "none" || +s.opacity < 1 || s.mixBlendMode !== "normal" || layered(x, e)) return null; const c = rgba(s.backgroundColor); if (c[3] > 0) stack.push(c); if (c[3] > 0.99) break; } if (!stack.length || stack[stack.length - 1][3] < 0.99) stack.push(page); return stack.reduceRight((b, c) => over(c, b), page.slice(0, 3)); };
  let texts = 0, blind = 0;
  for (const e of all) {
    if (!own(e) || e.closest(":disabled, [aria-disabled=true]")) continue;
    const s = st(e); if (s.backgroundClip === "text" || /transparent/.test(s.webkitTextFillColor)) continue;
    texts++; const b = ground(e); if (!b) { blind++; continue; }
    const f = over(rgba(s.color), b), [hi, lo] = [lum(f), lum(b)].sort((p, q) => q - p), ratio = (hi + 0.05) / (lo + 0.05), size = parseFloat(s.fontSize), need = size >= 24 || (size >= 18.66 && +s.fontWeight >= 700) ? 3 : 4.5;
    if (ratio < need - 0.05) add("faint-text", `${ratio.toFixed(1)} of ${need}`, e);
  }

  if (blind) out["not-measured"] = [`contrast of ${blind} of ${texts} texts: they lie over a picture, a layer or a gradient, or are see-through (opacity), look at them`];

  // M6. Columns of figures whose digits do not line up.
  const lined = (e) => /tabular-nums/.test(st(e).fontVariantNumeric) || /tnum/.test(st(e).fontFeatureSettings) || /mono|menlo|monaco|consolas|courier/i.test(st(e).fontFamily);
  for (const t of all.filter((e) => e.tagName === "TABLE")) { const loose = [...t.querySelectorAll("td")].filter((e) => vis(e) && /^[\s\-+$€£%.,\d]*\d[\s$€£%.,\d]*$/.test(e.innerText) && !lined([...e.querySelectorAll("*")].find((x) => vis(x) && own(x)) || e)); if (loose.length > 2) add("loose-digits", `${loose.length} cells`, loose[0]); }

  // M17. One card, too many text sizes.
  const card = (e) => { if (e.matches("textarea, input, select, button, [contenteditable=true]")) return false; const s = st(e), r = e.getBoundingClientRect(); return parseFloat(s.borderTopLeftRadius) > 0 && (parseFloat(s.borderTopWidth) > 0 || s.boxShadow !== "none") && r.width >= 160 && r.height >= 80 && r.height < 900; };
  const cards = all.filter(card);
  for (const e of cards.filter((c) => !cards.some((o) => o !== c && c.contains(o)))) { const sizes = [...new Set([...e.querySelectorAll("*")].filter((x) => vis(x) && own(x)).map((x) => Math.round(parseFloat(st(x).fontSize) * 10) / 10))].sort((a, b) => b - a); if (sizes.length > 3) add("many-text-sizes", sizes.join(", "), e); }
  return out;
}
if (import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1] || ".")).href) await cli(measureCraft, "craft.mjs", "1440,375");
