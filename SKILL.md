---
name: unslop-app-ui
description: Clean the AI look and sloppy layout out of an existing app or tool screen - overexplaining copy, decoration, noise, half-clickable rows, edges that miss each other by a few px, fonts or dark mode that differ from page to page, and share images (og:image) or emails in an old look. Use when a screen is called slop, cluttered, overexplained or inconsistent, when "the lines don't match", when polishing or reviewing any app screen, and before calling a UI change done. Not for designing a new page from nothing.
---

# Unslop app UI

This skill cleans a screen that exists. It does not give it a new look. The rules are in five places:

- [references/rules.md](references/rules.md): U1 to U37, copy, decoration, style, layout and charts, with the steps, the guardrails and the report format.
- [references/part2.md](references/part2.md): M1 to M19 (sizes and CSS) and R1 to R52 (the rest).
- [references/applying.md](references/applying.md): when part 2 holds and what stays. Followed word for word, some of its rules do harm.
- [references/outside.md](references/outside.md): N8 and N9, share images and emails. Read it before changing either, and when an app gets a new look.
- N1 and N7 below.

Read them before editing; outside.md only when you touch a share image or an email, or give an app a new look. Where U and part 2 differ, the one that keeps information or function wins, and so do the guardrails in rules.md. applying.md, N1, N7, N8 and N9 win over both where they say so. Above them all stand the Limits below and the app's own design notes.

## Limits

- **UI only.** What a person sees and presses. Saving, sending, sign-in, payments, the database and the API are not changed here: a fault there is a task for the owner. N8 and N9 are the exception, only for the route that draws the share image and for the mail templates. Who may see a page, and who gets which mail and when, stay.
- **Public pages:** titles, meta descriptions, H1s, opening paragraphs, text, links, URLs and list lengths stay, since search engines read them. The arrow sign in R51 is the one exception, and never in a title, meta description, H1 or opening paragraph. U35 and U36 are for signed-in screens.
- **Prices, plan names and legal text** stay everywhere.
- **Copy:** delete what repeats the heading, explains the obvious or narrates. Keep every cost, limit, deadline, privacy fact and consequence, "Cancel anytime" and "No credit card required" too.
- **Other languages:** deleting a string is fine. New words come from someone who writes the language well; list them if you do not.

## N1. Near-misses

Two edges that should meet, or match, and are a few px off. A clear difference reads as a choice; 2 to 14 px reads as a mistake. U25 covers items inside one box. N1 is mostly about **neighbours**, which live in different files, so nobody compares them.

| Look at | Sloppy | Fix |
|---|---|---|
| Lines that meet at a divider | the sidebar header's line at 64 px, the top bar's at 56 px | the same fixed height on both (`h-14`), never one height from padding and one fixed |
| Controls in one row | a button of 36 px beside a field of 40 px | one size step for the row |
| Cards or panels side by side | tops or bottoms 2 to 14 px apart | align or stretch the row |
| Icon and its text | the icon sits above or below the middle of the line | `items-center` on the row, no hand-set margin |
| Blocks in one column | left edges 2 to 7 px apart | one gutter for the column |

Find the cause before nudging: two sources for one number. Give both the same class or token and say so in a comment beside it. Never fix it with a 1 to 8 px margin.

Not a near-miss: a sidebar with no line of its own, tags of different width in a wrapped row, a picture that hangs out on purpose.

## N7. One look on every page

"The h1 has a different font on different pages" and "dark mode doesn't work on the hero" have one cause: the look was set page by page. This rule holds on public pages and signed-in screens, and it overrides the rules that leave a shared part alone, because the shared part is where the fault is.

- **Set once:** the font of each heading level, the colours, buttons, fields and cards come from one shared place (a base rule, a theme variable, a shared part), not from a page. Find that place and fix it there, then take away the page classes it replaces.
- **Headings:** one font for each level on the whole site. The design notes decide which. When they say nothing, the site's own display font, else the font most pages use. A label or a card title may have its own style when it is the same for that role everywhere. A document sheet, a card people share and a picture of another product keep theirs. So does a front page with a look of its own by the design notes.
- **Sizes:** the home page or a landing page may have one larger h1, set in the same shared place. Do not shrink or grow headings for this rule. Four or more h1 sizes on the other pages is a task.
- **Both themes:** where a site has dark, every part follows it: the hero, cards, notes, tables, charts, pictures with a white ground, hover and focus. A colour written by hand in a page's own CSS is the usual cause. A bright brand band may stay when the design notes say so; its text must still reach 4.5 to 1. Light stays as it was.
- **The theme button** changes the whole page at once, says what it does, and the choice is kept on reload and on the next page. A site with one theme shows no button. Adding a dark theme is not part of this rule.
- **It is a task** when the shared place serves more than one site, or when the design notes say something else.
- **Limits:** no word, heading level, title or link changes for this. When a site has two looks on purpose (a marketing page and an app), each is the same within itself.

Before and after, compare at least one page of every kind, at 390 and 1440 px, light and dark.

## Check

Four scripts measure what can be measured. They are in `scripts/` beside this file. All but cards.mjs need Playwright (`npm install` in this folder once). Run them on the page before the change and after.

```
node scripts/edges.mjs <url> [...]                  # N1 at 1440 and 390 px
node scripts/craft.mjs <url> [...]                  # part 2 at 1440 and 375 px
node scripts/same.mjs <domain or http://localhost:3000> [pages] [--shots <folder>]   # N7
node scripts/cards.mjs <domain or http://localhost:3000> [pages] [--shots <folder>]  # N8
```

Exit 0 means no hits, 1 is a hit, and 2 means that a page was not checked. 2 is not clean: a page that redirects to a login is NOT CHECKED. Read the lines too: edges.mjs and craft.mjs exit 2 even when they also found hits, same.mjs and cards.mjs exit 1 even when some pages were NOT CHECKED, and cards.mjs can exit 0 with kinds of page it never opened (it prints how many).

A hit is a reason to look, so open the picture. It can be right by the design notes.

**Signed-in screens:** call the measuring part from a Playwright script that is already signed in: `import { measureEdges } from ".../edges.mjs"; await page.evaluate(measureEdges)`, and `measureCraft` from `craft.mjs` the same way, at 375 px for the phone rules and at 1440.

**edges.mjs** does not see: lines drawn as a shadow or a pseudo-element, bars that differ only by background, lines inset by padding, a sidebar and content more than 4 px apart, controls or icons wrapped in their own div, iframes and shadow roots, canvas and images, states that are not open, or a login form shown without a redirect (it is measured as if it were your page). On right-to-left pages check the left edges by eye. A font with uneven ascent and descent can put the icon check off by about 2 px. Look yourself at the corner where sidebar, top bar and content meet, with the sidebar open and collapsed.

**craft.mjs** reports `sideways-scroll`, `small-target`, `field-text-small`, `stolen-press`, `faint-text`, `loose-digits` and `many-text-sizes`. `stolen-press` means that a tap on one control lands on another, mostly because press areas were stretched over a neighbour: give the control itself the 44 px, above all beside delete, pay or send. `not-measured` counts the texts whose contrast it could not judge: look at those. It does not see hover, open menus, placeholders, typed values, plain links in a menu list, a button that lies wholly inside a field and covers its middle, or a control under a sticky bar.

**same.mjs** opens up to 12 public pages of different kinds with the device set to light and to dark at 1440 px, and presses the front page's theme button at 1440 and 390 px (on a phone, when none shows, it opens one closed header menu first). It reports a heading level in two fonts, a large part with the same bright colour in both themes, text that is too faint only in the dark, a button that does nothing or forgets, and four or more h1 sizes. Its dark-text check only catches contrast under 2.5 to 1. The craft.mjs command opens pages in light only, so for 4.5 in the dark run measureCraft from your own Playwright script with colorScheme set to "dark". It only sends GET, and after a press it lets no page, data or `/api/` address out. It does not see signed-in screens, h4 and smaller, weights, buttons and fields, other widths, or text on pictures, gradients and drawn shapes. Run it on your own site, one at a time.

**cards.mjs** reads up to 12 public pages of different kinds from `/sitemap.xml` and checks each share image: missing, broken, not 1200x630, the same as another page's, or different for X. It only sends GET and opens no address that looks like it does something. It does not judge the look, does not find a sitemap that only robots.txt names, and opens one page per kind.

## Before you call it done

1. Look at the screen at 1440, 390 and 320 px, light and dark, with a long name, a big number, an empty list and an error.
2. Press everything you touched, with the mouse and the keyboard.
3. Have someone who did not build the change review it: another agent in a clean session, or a person. They reject it when a real fact, a control or a warning was lost.
