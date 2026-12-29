#!/bin/bash
# same.mjs finds the font, theme and button faults planted in a small site, and nothing in the clean one.
# Needs a browser. Without one it prints SKIP.
set -u
D="$(cd "$(dirname "$0")/.." && pwd)/scripts"
command -v node >/dev/null || { echo "SKIP no node"; exit 0; }
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
cat > "$T/s.mjs" <<'S'
// One small site, clean by default. The words after the script name plant a fault or a trap each.
import http from "node:http"; import { spawn } from "node:child_process";
const [, , script, ...on] = process.argv, is = (k) => on.includes(k);
const [w, k, hero, dim] = is("oklch") ? ["oklch(1 0 0)", "oklch(0.2 0 0)", "oklch(0.68 0.21 38)", "oklch(0.3 0 0)"] : ["#fff", "#111", "#ff3c00", "#222"];
const ground = is("wrapper") ? ".wrap" : "body";
const css = `:root{--bg:${w};--ink:#111;--hero:${hero}}html[data-theme=dark]{--bg:${k};--ink:#eee;--hero:${dim}}
${is("buttononly") ? "@media print" : "@media(prefers-color-scheme:dark)"}{html:not([data-theme]){--bg:${k};--ink:#eee;--hero:${dim}}}
body{margin:0;font-family:Arial}${is("whitemain") ? "main{background:#fff;color:#111;min-height:1500px}" : ""}${is("card") ? ".plain .note{background:#fff;color:#111;height:200px}" : ""}${ground}{background:var(--bg);color:var(--ink);min-height:900px;transition:background 3s}h1,h2{font-family:Georgia}
.hero{background:${is("hero") ? hero : "var(--hero)"};height:500px}.note{color:${is("faint") ? "#111" : "inherit"}}.label{font:700 12px Courier}
.sign{position:relative;color:#111;z-index:0}.sign::before{content:"";position:absolute;inset:0;background:#fc0;z-index:-1}
.plain h1{font-family:${is("font") ? "Arial" : "Georgia"}}p{margin:0}a{color:inherit}`;
const boot = `try{const t=${is("lost") ? "null" : "localStorage.t"}||${is("menu") ? "'dark'" : "''"};if(t)document.documentElement.dataset.theme=t}catch{};fetch("/count",{method:"POST"}).catch(()=>{})`;
const set = (t) => `document.documentElement.dataset.theme=localStorage.t=${t}`;
const button = is("menu")
  ? `<button aria-label="Toggle theme" onclick="m.hidden=!m.hidden">x</button><div id="m" hidden><button role="menuitem" onclick="${set("'light'")}">Light</button><button role="menuitem" onclick="${set("'dark'")}">Dark</button></div>`
  : is("phone") ? `<button aria-expanded="false" onclick="m.hidden=!m.hidden">Menu</button><div id="m" hidden><button aria-label="Theme" onclick="${set("document.documentElement.dataset.theme==='dark'?'light':'dark'")}">x</button></div>
<button aria-expanded="false" onclick="fetch('/pressed-account')">Kirjaudu sisään</button><button aria-expanded="false" onclick="fetch('/pressed-language')">Language: English</button>
<button onclick="fetch('/pressed-last')">Get early access</button>`
  : is("sends") ? `<button aria-label="Theme" onclick="${set("document.documentElement.dataset.theme==='dark'?'light':'dark'")};fetch('/api/logout-get').catch(()=>{});fetch('/pressed-data').catch(()=>{});new Image().src='/api/pixel';location.href='/api/go'">x</button>`
  : is("lines") ? `<button onclick="${set("document.documentElement.dataset.theme==='dark'?'light':'dark'")}">Switch to<br>Dark<br> mode</button>`
  : is("stuck") ? `<button aria-label="Theme" disabled>x</button>`
  : is("topic") ? `<label>Teema <input></label><button>Tell us, light work</button>`
  : `<button aria-label="Theme" onclick="${is("dead") ? "" : set("document.documentElement.dataset.theme==='dark'?'light':'dark'")}">x</button>`;
const sizes = { "/": 90, "/one": 30, "/two": is("sizes") ? 34 : 30, "/three": is("sizes") ? 38 : 30, "/four": is("sizes") ? 42 : 30 };
const page = (u) => `<!doctype html><style>${css}</style>${is("nosheet") && u === "/three" ? '<link rel="stylesheet" href="/gone.css">' : ""}<script>${boot}</script><body class="${u === "/" ? "home" : "plain"}"><div class="wrap"><header>${button}</header><main>
<section class="${u === "/" ? "hero" : ""}"><h1 style="font-size:${sizes[u] || 30}px">Page</h1></section><h2>Section</h2><h2 class="label">Label</h2><p class="note">A note to read</p><p class="sign">A sign</p>
<a href="/one">one</a> <a href="/two">two</a> <a href="/three">three</a> <a href="/four">four</a> <a href="/feed.xml">feed</a> <a href="/logout">out</a> <a href="/go/shop">shop</a> <a rel="sponsored" href="/paid">paid</a></main></div>`;
const seen = new Set();
const s = http.createServer((q, r) => {
  if (q.method !== "GET") seen.add("SENT " + q.method); if (/logout|\/go\/|paid|pressed|\/api\//.test(q.url)) seen.add("OPENED " + q.url);
  if (q.url === "/gone.css") { r.writeHead(503); return r.end(); }
  if (is("nomap") && q.url === "/sitemap.xml") { r.writeHead(502); return r.end("down"); }
  if (is("alone") && q.url === "/") { r.writeHead(200, { "content-type": "text/html" }); return r.end(page("/").replace(/<a [^>]*>[^<]*<\/a>/g, "")); }
  if (is("www") && q.url === "/sitemap.xml") { r.writeHead(200); return r.end(["one", "two", "three", "four"].map((x) => `<loc>http://www.localhost:${s.address().port}/${x}</loc>`).join("")); }
  if (q.url === "/sitemap.xml") { r.writeHead(404); return r.end(); }
  if (is("down") || (is("broken") && q.url === "/two")) { r.writeHead(500); return r.end("down"); }
  if (is("feed") && q.url === "/") { r.writeHead(307, { location: "/feed" }); return r.end(); }
  if (is("gate") && q.url === "/") { r.writeHead(307, { location: "/login" }); return r.end(); }
  if (is("login") && q.url === "/two") { r.writeHead(307, { location: "/login" }); return r.end(); }
  r.writeHead(200, { "content-type": "text/html" }); r.end(page(q.url));
});
s.listen(0, "127.0.0.1", () => { const c = spawn(process.execPath, [script, `http://${is("www") ? "localhost" : "127.0.0.1"}:${s.address().port}`, process.env.PAGES || "5", ...(process.env.SHOTS ? ["--shots", process.env.SHOTS] : [])], { stdio: "inherit" }); c.on("exit", (x) => { for (const l of seen) console.log(l); console.log("exit " + x); s.close(); s.closeAllConnections(); }); });
S
fail=0
run() { node "$T/s.mjs" "$D/same.mjs" "$@" 2>&1; }
two() { PAGES=2 run "$@"; }  # the button is on the front page: two pages are enough for it
want() { if printf '%s' "$2" | grep -qE "$1"; then echo "ok   $3"; else echo "FAIL $3: $2"; fail=1; fi; }
bad=$(run font hero faint dead sizes www)
if printf '%s' "$bad" | grep -qE "playwright not found|no browser: "; then echo "SKIP no browser here"; exit 0; fi
want '^  FONT H1: ' "$bad" "a heading level in two fonts is found"
want '^  FONT H1: .*Arial on 4 pages \(/(one|two|three|four), ' "$bad" "a sitemap with www on a site without it: a page still has one address"
want '^  THEME /: .*hero is rgb\(255, 60, 0\) in both themes' "$bad" "a hero that stays bright in the dark is found"
want '^  DARK TEXT .*"A note to read"' "$bad" "text too faint only in the dark is found"
want '^  BUTTON at 1440: .*changes nothing' "$bad" "a theme button that does nothing is found"
want '^  SIZE H1: 30px x1, 34px x1, 38px x1, 42px x1$' "$bad" "four h1 sizes are found, the home page aside"
want '^exit 1$' "$bad" "a site with hits exits 1"
if printf '%s' "$bad" | grep -qE 'FONT H2|feed.xml|A sign'; then echo "FAIL a small label, a feed or a drawn sign counted: $bad"; fail=1; else echo "ok   a small label, a feed and text on a drawn sign are left out"; fi
good=$(run)
want 'themes: light and dark, button: yes, hits 0$' "$good" "the clean site has no hits, its button works and the choice is kept through a slow fade"
want '^exit 0$' "$good" "the clean site exits 0"
if printf '%s' "$good" | grep -qE 'SENT|OPENED'; then echo "FAIL it sent something or opened a link that acts: $good"; fail=1; else echo "ok   nothing is sent, and sign-out, /go/ and sponsored links are not opened"; fi
for g in oklch wrapper; do want '^  THEME /: .*hero is rgb\(' "$(run hero $g)" "the bright hero is found with $g colours or ground"; want 'button: yes, hits 0$' "$(run $g)" "the clean site stays clean with $g"; done
want '^  THEME /.*main is rgb\(255, 255, 255\) in both themes' "$(run whitemain)" "a white part as wide as the page is found in the dark"
want 'themes: light and dark, button: yes, hits 0$' "$(run buttononly)" "a site that turns dark only by the button is clean when it is"
want '^  THEME /(one|two|three|four): .*note is rgb\(255, 255, 255\) in both themes' "$(run buttononly card)" "and its other pages are looked at in the dark too"
want '^  BUTTON at 1440: the choice is lost on reload' "$(two lost)" "a choice lost on reload is found"
want 'button: yes, hits 0$' "$(two menu)" "a menu that starts in the dark is tried with Light"
want 'button: none found, hits 0$' "$(two topic)" "a form's topic label is not a theme button"
want 'button: yes, hits 0$' "$(two lines)" "a theme button whose name is split over lines is found"
x=$(node "$D/same.mjs" 'http://' 2>&1); rc=$?; want '^not an address: http://;2$' "$x;$rc" "a malformed address exits 2 and says so"
mkdir -m 555 "$T/shut"; want '^  NO PICTURE of 5 more$' "$(SHOTS="$T/shut" run)" "pictures that failed: five by name, then how many more"
x=$(two stuck); want '^  NOT CHECKED the theme button at 1440' "$x" "a button that cannot be pressed is said"; want '^exit 2$' "$x" "and it exits 2"
x=$(run broken nosheet); want "^  NOT CHECKED /three: one of the site's stylesheets did not load" "$x" "a page whose stylesheet failed is not checked"
want '^  NOT CHECKED /two: HTTP 500' "$x" "a page that fails is said"; want '^exit 2$' "$x" "and it exits 2"
x=$(run login nomap); want '^  NOT CHECKED the sitemap could not be read: HTTP 502' "$x" "a sitemap that fails is said"
want '^  NOT CHECKED /two: landed on .*/login' "$x" "a redirect to the login is not a checked page"
want 'button: yes, hits 0$' "$(run feed)" "a front page that leads to a feed is checked"
x=$(two phone); want 'button: yes, hits 0$' "$x" "on a phone the closed menu, not the language or the account, is opened and the site's only theme button is found in it"
if printf '%s' "$x" | grep -q 'pressed'; then echo "FAIL a button for the account, the language or something else was pressed: $x"; fail=1; else echo "ok   a last button that is no menu, an account and a language button are not pressed"; fi
x=$(two sends); want 'button: yes, hits 0$' "$x" "a theme button that also sends is still measured"
if printf '%s' "$x" | grep -qE 'OPENED|SENT'; then echo "FAIL a press sent something: $x"; fail=1; else echo "ok   after a press no page, no data and no /api/ address is asked for, by GET either"; fi
want '^  NOT CHECKED only one page was opened' "$(run alone)" "a site with one page has nothing to compare, and that is said"
want '^  NOT CHECKED /: landed on .*/login' "$(run gate)" "a front page that leads to the login is not"
want '^exit 2$' "$(run down)" "a site that is down is not clean"
exit $fail
