#!/bin/bash
# craft.mjs finds each planted fault in fixtures/craft-bad.html, and nothing in craft-good.html.
# Needs a browser. Without one it prints SKIP.
set -u
D="$(cd "$(dirname "$0")/.." && pwd)/scripts"
command -v node >/dev/null || { echo "SKIP no node"; exit 0; }
bad=$(node "$D/craft.mjs" "file://$D/fixtures/craft-bad.html" 2>&1); rc=$?
if printf '%s' "$bad" | grep -qE "playwright not found|no browser: "; then echo "SKIP no browser here"; exit 0; fi
fail=0
[ $rc = 1 ] || { echo "FAIL exit $rc on the bad page, want 1: $bad"; fail=1; }
phone=$(printf '%s\n' "$bad" | sed -n '/@375/,$p'); desk=$(printf '%s\n' "$bad" | sed '/@375/,$d')
for k in "sideways-scroll (1)" "small-target (1)" "field-text-small (1)" "faint-text (4)" "loose-digits (1)" "many-text-sizes (1)"; do
  if printf '%s' "$phone" | grep -qF "  $k"; then echo "ok   $k at 375"; else echo "FAIL $k at 375: $bad"; fail=1; fi
done
if printf '%s' "$desk" | grep -qE "small-target|field-text-small"; then echo "FAIL a phone rule at 1440: $bad"; fail=1; else echo "ok   phone rules stay off at 1440"; fi
good=$(node "$D/craft.mjs" "file://$D/fixtures/craft-good.html" "file://$D/fixtures/craft-dark.html" 2>&1); rc=$?
if [ $rc = 0 ]; then echo "ok   the good pages are clean at both widths"; else echo "FAIL good page: $good"; fail=1; fi
if printf '%s' "$good" | grep -q "not-measured (1): contrast of 3 of "; then echo "ok   text it can not judge is counted, not called clean"; else echo "FAIL not-measured: $good"; fail=1; fi
# A press on one control that another one answers: stacked links with a stretched area, also with a span inside, a delete
# button that reaches 6 px into the field beside it, and the same links inside a fixed sheet.
stolen=$(node "$D/craft.mjs" "file://$D/fixtures/craft-stolen-bad.html" "file://$D/fixtures/craft-stolen-sheet.html" --width=375 --json 2>&1); rc=$?
for k in "First plain" "First span" '<input>' "First in sheet"; do
  if [ $rc = 1 ] && printf '%s' "$stolen" | grep -qF "presses go to" && printf '%s' "$stolen" | grep -oE '[0-9]+ of [0-9]+ presses go to [^:]*: [^,]*' | sed 's/.*: //' | grep -qF "$k"; then echo "ok   a stolen press is found: $k"; else echo "FAIL stolen press $k: $stolen"; fail=1; fi
done
own=$(node "$D/craft.mjs" "file://$D/fixtures/craft-stolen-good.html" --width=375 2>&1); rc=$?
if [ $rc = 0 ]; then echo "ok   own room, a button on a card link, in a field or in an open menu give no hit"; else echo "FAIL own room: $own"; fail=1; fi
# An app shell that scrolls inside <main>: the sideways scroll is found, the form card counts with a textarea in it, and
# measuring leaves the scroll position where it was.
shell=$(node "$D/craft.mjs" "file://$D/fixtures/craft-shell.html" --width=375 2>&1)
for k in "sideways-scroll (1)" "small-target (1)" "many-text-sizes (1)"; do
  if printf '%s' "$shell" | grep -qF "  $k"; then echo "ok   $k inside main"; else echo "FAIL $k inside main: $shell"; fail=1; fi
done
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
cat > "$T/keep.mjs" <<'S'
const { cli } = await import(process.argv[3] + "/edges.mjs"), { measureCraft } = await import(process.argv[3] + "/craft.mjs");
process.argv = [process.argv[0], "keep", process.argv[2], "--width=375", "--json"];
await cli(`(() => { const m = document.getElementById("m"); m.scrollTop = 120; m.scrollLeft = 15; (${measureCraft})(); return { at: [m.scrollTop, m.scrollLeft] }; })()`, "keep", "375");
S
keep=$(node "$T/keep.mjs" "file://$D/fixtures/craft-shell.html" "$D" 2>&1)
if printf '%s' "$keep" | grep -qF '"at":[120,15]'; then echo "ok   the scroll position is put back"; else echo "FAIL scroll position: $keep"; fail=1; fi
exit $fail
