# unslop-app-ui

An agent skill that cleans the AI look and the sloppy layout out of app screens you already have.

I run a lot of small apps, most of them built with AI agents, and their screens had the same faults: text that explains the button beside it, badges on everything, lines that miss each other by 8 px, a dark mode that stops halfway down the page. I had agents clean them app by app with rules other people had published (see Credits), and wrote down what was missing and which rules did harm. This skill is those rules with my notes on top.

## What it fixes

- **Copy:** helper text that repeats the label, slogans, "Oops!", words from the database
- **Decoration:** badges, live dots, emojis, gradients and arrows that say nothing
- **Lines that don't match:** a sidebar header at 64 px beside a top bar at 56 px
- **Phones:** sideways scroll, buttons too small to press, a tap that lands on the neighbour
- **What the screen gets wrong:** "failed" when nobody knows, "nothing here" when loading failed, a gap drawn as a zero
- **One look on every page:** heading fonts and dark mode that differ from page to page
- **Outside the app:** share images and emails that still have the old look

It cleans a screen and keeps the app's own style. For a new design, see [real-site-design](https://github.com/lisbeth718/real-site-design).

## Install (Claude Code)

```
git clone https://github.com/lisbeth718/unslop-app-ui ~/.claude/skills/unslop-app-ui
cd ~/.claude/skills/unslop-app-ui
npm install
npx playwright install chromium   # only if you have neither Chrome nor a Playwright browser
```

The rules work without the last two steps. The scripts need Node 20 or newer, and all but `cards.mjs` need those two steps. Other agents can read `SKILL.md` and follow it.

## Use

Say it in your own words:

- "Unslop the settings page."
- "The lines don't match here. Find this in the whole app."
- "Do our share images and emails match the site?"
- "Check that every page has the same heading fonts and that dark mode works everywhere."

## The scripts

The first three open your page in a browser and measure it. `cards.mjs` needs no browser.

```
node scripts/edges.mjs http://localhost:3000/pricing
node scripts/craft.mjs http://localhost:3000/pricing
node scripts/same.mjs http://localhost:3000 --shots ./shots
node scripts/cards.mjs example.com --shots ./cards
```

| Script | Finds |
|---|---|
| `edges.mjs` | Lines, buttons, cards and icons that should meet and are a few px off |
| `craft.mjs` | Sideways scroll, small press areas, taps another control takes, faint text, figures that don't line up |
| `same.mjs` | Heading levels in two fonts, parts that ignore dark mode, theme buttons that do nothing or forget |
| `cards.mjs` | Share images that are missing, broken, the wrong size or shared with another page |

Exit 0 means no hits, 1 is a hit, 2 means that a page could not be checked. Read the output too: `craft.mjs` counts the texts it could not judge under `not-measured` and still exits 0. A hit is a reason to look at the picture. Some are fine.

`npm test` runs all four against small test pages with planted faults. Without a browser only `cards.mjs` is tested and the others print SKIP.

## What it leaves alone

- Saving, payments, sign-in and data. The skill changes what people see and press.
- Prices, legal text, costs, limits and warnings.
- Titles, headings and text of public pages, since search engines read them.

The scripts don't see everything. Each one's blind spots are listed in `SKILL.md`.

## Credits

- Rules U1 to U37 and their examples are [unslop-ui](https://github.com/felipebasurto/unslop-ui) by Felipe Basurto (MIT). If you want the short version, use that one.
- The writing rules in it come from Lauren Tan's [unslop](https://github.com/cursor/plugins/tree/main/pstack) (MIT).
- Most of R1 to R52 in part 2 come from posts by @gkurttech ("How to unslop your UI", parts 1 to 4), @gwevans6 and @the_luckforest, and from [deslop-ui](https://github.com/gwevans/skills) by Grant Evans (MIT). Which rule came from whom is at the top of [part2.md](references/part2.md).

## License

MIT, see [LICENSE](LICENSE). The borrowed parts and their licences are in [NOTICE](NOTICE).
