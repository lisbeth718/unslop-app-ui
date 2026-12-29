#!/bin/bash
# edges.mjs finds each of the seven near-misses planted in fixtures/bad.html, and nothing in good.html.
# Needs a browser (Chrome or Playwright's own). Without one it prints SKIP.
set -u
D="$(cd "$(dirname "$0")/.." && pwd)/scripts"
command -v node >/dev/null || { echo "SKIP no node"; exit 0; }
bad=$(node "$D/edges.mjs" "file://$D/fixtures/bad.html" --width=1440 2>&1); rc=$?
if [ $rc = 2 ] || ! printf '%s' "$bad" | grep -q '@1440'; then
  if printf '%s' "$bad" | grep -qE "playwright not found|no browser: "; then echo "SKIP no browser here"; exit 0; fi
  echo "FAIL edges.mjs did not run: $bad"; exit 1
fi
fail=0
if printf '%s' "$bad" | grep -q '^  lines-miss (3)'; then echo "ok   lines-miss found with the sidebar open, as icons, and above more bars"; else echo "FAIL lines-miss: $bad"; fail=1; fi
for k in control-heights tops-miss icon-off-centre left-edges-miss; do
  if printf '%s' "$bad" | grep -q "^  $k (1)"; then echo "ok   $k found once"; else echo "FAIL $k: $bad"; fail=1; fi
done
[ $rc = 1 ] || { echo "FAIL exit $rc on the bad page, want 1"; fail=1; }
good=$(node "$D/edges.mjs" "file://$D/fixtures/good.html" 2>&1); rc=$?
if [ $rc = 0 ]; then echo "ok   the good page is clean at both widths"; else echo "FAIL good page: $good"; fail=1; fi
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
cat > "$T/s.mjs" <<'S'
import http from "node:http"; import { spawn } from "node:child_process";
const s = http.createServer((q, r) => { if (q.url === "/dashboard") { r.writeHead(307, { location: "/login" }); r.end(); } else if (q.url === "/staff") { r.writeHead(307, { location: "/" }); r.end(); } else if (q.url === "/") { r.writeHead(307, { location: "/fi" }); r.end(); } else { r.writeHead(200, { "content-type": "text/html" }); r.end("<!doctype html><p>page</p>"); } });
s.listen(0, "127.0.0.1", () => { const b = `http://127.0.0.1:${s.address().port}`; const c = spawn(process.execPath, [process.argv[2], b + "/dashboard", b + "/staff", b + "/", "--width=1440"], { stdio: "inherit" }); c.on("exit", (x) => { console.log("exit " + x); s.close(); }); });
S
red=$(node "$T/s.mjs" "$D/edges.mjs" 2>&1)
if printf '%s' "$red" | grep -q '/dashboard @1440: NOT CHECKED landed on .*/login' && printf '%s' "$red" | grep -q '/staff @1440: NOT CHECKED landed on ' && printf '%s' "$red" | grep -q '/ @1440: no hits' && printf '%s' "$red" | grep -qx 'exit 2'; then echo "ok   a redirect to the login is not checked, a language prefix is the same page"; else echo "FAIL redirect: $red"; fail=1; fi
exit $fail
