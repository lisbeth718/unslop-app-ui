# Part 2

> [applying.md](applying.md) and the Limits in [SKILL.md](../SKILL.md) win over every line here. The two numberings are cited as M1 to M19 (math) and R1 to R52 (the rest).

Use this skill when building, reviewing, or cleaning up a web or mobile UI. The job is to strip AI-generated visual, layout, and UX copy tells while keeping the product's function, content, and order of sections.

Keep a deliberate brand system when one already exists. Replace generic defaults. Do not invent a new aesthetic.

Encode the UI math and CSS invariants as tokens and `calc()` first. Core rules 1–10 come from @gkurttech, "How to unslop your UI, part 1". Rules 11–16 are additional unslop checks. Rules 17–22 are interaction and micro-craft checks. Rules 23–29 are further unslop checks from @gkurttech, "How to unslop your UI, part 2", and from [deslop-ui](https://github.com/gwevans/skills) by Grant Evans (MIT, see [LICENSE-deslop-ui](LICENSE-deslop-ui)). Rules 30–38 are further checks from @gwevans6. Rules 39–44 are press, form, and scroll details from @the_luckforest. Rules 45–49 are media, formatting, border, width, and alignment checks from @gkurttech, "How to unslop your UI, part 3". Rules 50–52 are feedback, button, and background checks from @gkurttech, "How to unslop your UI, part 4". New rules are added at the end: a number never changes its rule, because other files cite it.

## UI math & CSS logic (encode as tokens, not guesses)

Put these formulas in tokens and `calc()`. Do not guess one-off pixel values.

### 1. Concentric border radii

`outer-radius = inner-radius + padding` so nested corner gaps stay uniform.

```css
--outer-radius: calc(var(--inner-radius) + var(--card-pad));
```

- Detect: a rounded inner control in a rounded outer card with the same radius, or a mismatched gap at the corners.
- Replace with: the outer radius token above.

### 2. Balanced button padding

For text buttons, `horizontal-padding = 2 × vertical-padding`.

```css
padding: var(--btn-py) calc(var(--btn-py) * 2);
```

### 3. Proximity spacing

`label-gap < group-gap`. Keep a label/input pair 2–3× tighter than the gap between field groups.

```css
--gap-label: 8px;
--gap-group: calc(var(--gap-label) * 3);
```

Do not apply one uniform gap everywhere. A list reads as one block. A section sits farther from the next section.

### 4. Touch target floor

Interactive controls on mobile are `>= 44px × 44px`.

### 5. Readable line measure & height

Body copy is `55ch–70ch`. Body `line-height: 1.5`. Headings `1.15–1.25`.

### 6. Tabular data alignment

Apply `font-variant-numeric: tabular-nums` on table cells, prices, counters, and timestamps so digits line up as values change. Right-align table columns of amounts and quantities, header and cells together (`text-align: end`), with the same number of decimals down the column, so decimal points and magnitudes line up vertically. When a column mixes decimals, add the missing ones; never round a figure to make it fit.

- Left-aligned: IDs, order numbers, phone numbers, postal codes, years, and dates. They are read, not compared by size.
- When rows turn into cards on a phone, each figure stands beside its own label.

### 7. Snappy state transitions

UI state transitions are `<= 200ms` with `ease-out` (start fast, settle slow). No slow fade or stagger delays. Avoid `linear` or `ease-in` for interactive feedback.

- Detect: a hover, press, toggle, or menu that uses `linear` or `ease-in`, or that lasts longer than `200ms`.
- Replace with: `ease-out` at `<= 200ms`.

### 8. Zero horizontal overflow

At `375px` viewport width, `scrollWidth <= innerWidth`. Use `overflow-wrap: anywhere` for long compound words, and an `overflow-x: auto` wrapper for tables.

### 9. Heading margin asymmetry

`margin-top >= 2 × margin-bottom` so a heading sits closer to the section it introduces than to the section above it.

```css
h2 {
  margin-top: 32px;
  margin-bottom: 12px;
}
```

### 10. Strict 4px/8px spacing grid

Every padding, gap, and margin is a multiple of `4px`. Layout gaps are multiples of `8px`. Spacing never drifts to arbitrary values such as `13px` or `11px`.

### 11. Matching control heights

Any input next to a button (search bar, signup form, toolbar) shares one outer height token so adjacent controls never mismatch by 1–2px.

```css
--control-h: 40px; /* or 44px */
```

### 12. Mobile input font-size floor

Form inputs are `>= 16px` on mobile so iOS Safari does not auto-zoom on focus.

### 13. Size-coupled tracking

Tighten `letter-spacing` slightly on large headings (`>= 24px`: `-0.02em`). Keep small labels and captions (`<= 12px`) neutral or slightly open (`+0.01em`).

### 14. Inline icon sizing

Pair icons at `~1.15–1.25 × text size` (for example `16–18px` beside `14px` text, never `24px`). Keep the icon-to-label gap `<= 0.5 × horizontal button padding`.

### 15. Contrast floor (WCAG AA)

Body text `>= 4.5:1`. Large text and UI controls, borders, and icons `>= 3:1`.

### 16. Layered elevation shadows (floating surfaces only)

Stack 2–3 `box-shadow` layers with geometric `y`/`blur` progression at low opacity (`4–6%` each) instead of one muddy shadow.

```css
box-shadow:
  0 1px 2px rgba(0, 0, 0, 0.06),
  0 4px 8px rgba(0, 0, 0, 0.06),
  0 16px 32px rgba(0, 0, 0, 0.06);
```

Reserve shadows for truly floating elements: popovers, dropdowns, modals, sticky bars. Use crisp `1px` borders on normal cards. In dark mode, rely on surface luminance steps plus a subtle `1px solid rgba(255, 255, 255, 0.08)` border instead of black shadows.

### 17. Tight 3-size type scale

A view or card uses at most 3 font sizes. Hierarchy comes from those 3 sizes plus weight.

- Detect: a single card with sizes such as `66`, `47`, `26`, `41`, `22`, `34`, `61`.
- Replace with: one title size, one body size, and one meta size.

### 18. Visible, stable scrollbars

Style or thin the default scrollbar where it helps. Keep the scrollbar visible so it stays discoverable on OS scrollbars that take layout space.

```css
scrollbar-gutter: stable;
overscroll-behavior: contain;
```

Use those two properties to stop layout jitter when a scrollbar appears, and to keep nested scroll from chaining to the page.

### 19. Balanced headings

Apply `text-wrap: balance` on headings so lines split evenly without single-word orphans. `text-wrap: pretty` is optional on short body blocks.

```css
h1, h2, h3 {
  text-wrap: balance;
}
```

- Detect: a heading that wraps with one word alone on the last line.
- Replace with: `text-wrap: balance` on the heading. Use `text-wrap: pretty` on a short body block when a leftover word looks stranded.

## Core rules

### 1. No colored left borders

Remove thick colored vertical accent bars on cards and list rows. Separate items with layout, alignment, and typography.

- Detect: `border-left: 4px solid …`, `border-l-4`, a colored rail on a card, alert, or row.
- Replace with: spacing, a hairline divider, weight, or a status label when the status actually matters.

### 2. Delete extra text

Cut verbose helper paragraphs under obvious form labels and buttons. Keep labels, inputs, and truly non-obvious constraints.

- Delete copy like "Choose the account you would like to…", "Clicking this button will…", "Please enter your email address below."
- Keep: the field label, the input, required/format constraints the user cannot infer, and errors.
- HTML inputs get one label. No sublabel except when showing a validation error.

### 3. Never nest modals

Never stack a modal on top of another modal. Replace secondary pickers and confirmations with inline searchable comboboxes, chips, popovers, or inline undo.

- Detect: a dialog that opens another dialog; a confirmation modal for a reversible action.
- Replace with: combobox, chip picker, popover, inline expand, or undo toast.

### 4. Write plain copy

Replace poetic or marketing headers with plain, recognizable UI labels.

- "Your files, finally free" → "Files"
- "Sleep well tonight" → "Backups"
- "Let's go!" → "Upload files"
- Headers name the screen or the object. Buttons name the action with a specific verb and object: "Send invite", "Create term", "Archive class". Never "Submit", "OK", or "Confirm".

### 5. Critique it, then delete more

Cut chrome that adds no decision value:

- "Welcome back, [Name]" greetings
- Vanity KPI stat strips
- Repetitive metadata subtitles on list rows (the same date, owner, or status restated on every row)

Keep a number or greeting only when the user needs it to choose the next action.

Never invent placeholder marketing metrics such as "10,000+ happy customers", "99.9% uptime", or "10x faster". Render real product data, or omit the block.

### 6. Badges are for exceptions

Routine or healthy statuses use plain muted text: Delivered, On time, Active. Reserve colored pill badges for exceptions that need action: Delayed, Failed, Overdue.

If every row has a badge, none of them is an exception.

Decorative row icon tiles follow the same rule. Keep row icon backgrounds neutral instead of cycling arbitrary rainbow colors per row, and reserve color for statuses that carry meaning, such as an overdue or urgent action.

### 7. No layout shift

Pre-allocate exact heights or aspect ratios for images, embeds, and async blocks so text and buttons never jump when content loads.

- Set `width`/`height`, `aspect-ratio`, or a reserved min-height before the asset arrives.
- Skeletons occupy the same box as the loaded content (see rule 10).
- Never change `font-weight` on selection or active state. Weight changes shift horizontal layout. Show selection with color or background.

### 8. Make the full row clickable

Remove floating "View" or "Open" buttons on list rows. Make the entire row clickable, with subtle hover feedback and a trailing chevron.

Keep a separate control on the row only when it does a different action (delete, toggle, overflow menu). That control must not be the only way to open the row.

### 9. Study real apps

Follow real platform conventions instead of disconnected generic form boxes.

- Grouped cards with internal 1px dividers
- Sticky bottom action bars with totals
- Native patterns for the platform (iOS grouped lists, Android material lists, desktop settings panes)

Look at the real apps this product sits next to. Copy their structure, density, and control placement.

### 10. Match the skeleton to the real layout

Never show a generic grid of boxes before a list loads. Mirror the actual incoming geometry. Use one skeleton that matches the final layout. Never chain skeletons, and never flash an empty state while content is still loading.

- Messages: avatar circles + text lines
- Tables: header row + column-aligned bars
- Cards: the same image ratio, title line, and meta line the loaded card uses

## Additional checks

### 11. Kill the AI color palette

No default purple/indigo-to-cyan gradients, dark-mode neon glows, or gratuitous glassmorphism. Pick a restrained neutral base and one deliberate accent color.

Use the product's existing brand colors when they exist. If none exist, neutrals plus one accent.

### 12. No sparkle icons or decorative emojis

Remove `✨`, `🚀`, and emoji bullets from UI chrome, headings, empty states, and buttons. Use the product's icon set, or no icon.

### 13. Stop nesting cards inside cards

Avoid boxes with shadows inside boxes with borders. Separate sections with whitespace and hairline dividers.

One surface level is enough. A page, then grouped rows. A card inside a card inside a card is a tell.

### 14. One primary action per view

Demote competing buttons to secondary or text styles so the main action is obvious. Two filled primary buttons on the same view is a miss.

### 15. Write blunt empty and error states

Skip cheerful illustrations and filler ("Nothing here yet!"). State what is missing or broken and offer one direct action.

- Empty: "No invoices." + "Create invoice"
- Error: "Could not load invoices." + "Retry"
- Never "Oops! Something went wrong". State the actual cause and pair it with the matching recovery action: "Your card expired in November." + "Change card".
- State a cause only when the code knows it. When it does not, say what did not happen and what is safe, without a guess: "Could not save. Your text is still here." + "Retry". Say that something is safe only when it is.
- "Try again later" is right when waiting is the fix (too many requests, a service that is down). Say how long when the code knows it.
- A sign-in, sign-up, or password message never tells whether an address has an account. Raw server errors stay in the log.
- Hide a section that does not apply. Do not render a dead empty box for it.
- Show an empty state with a CTA only when the user can add the missing data.

### 16. Run prose unslop on all visible copy

Cut AI buzzwords ("seamless", "elevate", "unlock", "effortless"), "not just X, but Y", and em dashes from every visible string: headings, buttons, helpers, empty states, toasts, and marketing blocks inside the UI.

Write the same fact in plain words.

## Interaction & micro-craft checks

### 17. Instant subsequent tooltips

Delay the first tooltip in a toolbar or group, then show neighboring tooltips with zero delay as the cursor moves across.

- Detect: every icon waits the same hover delay, so scanning a toolbar feels sticky.
- Replace with: first tooltip delayed; adjacent tooltips open immediately while the group is warm.

### 18. Optimistic UI for low-risk actions

Flip likes, bookmarks, and checkboxes immediately and sync in the background, rolling back on error, instead of blocking on a spinner.

- Detect: a like, bookmark, or checkbox that waits for the network before changing state.
- Replace with: apply the new state at once, send the request, restore the previous state if it fails.

### 19. Origin-aware menus

Anchor dropdown and popover `transform-origin` to the trigger button, not the menu's own center.

- Detect: a menu that scales or fades from its own middle.
- Replace with: set `transform-origin` to the edge or corner nearest the trigger.

### 20. Stack multiple toasts

Layer concurrent notifications like a deck, expanding on hover, instead of stacking tall columns of banners.

- Detect: several toasts piled into a tall column that covers the page.
- Replace with: a stacked deck of toasts that expands on hover so each one can be read.

### 21. Safe triangle for submenus

Keep hover submenus open while the pointer moves diagonally toward the submenu. Use primitives like Radix or Floating UI, or a safe-triangle guard on custom menus.

- Detect: a submenu that closes as soon as the pointer leaves the parent item on a diagonal path.
- Replace with: a safe-triangle (or equivalent) so the pointer can travel to the submenu without dismissing it.

### 22. Smooth delete collapse

Fade out and collapse removed list rows instead of hard-snapping the list upward.

- Detect: deleting a row instantly jumps every row below it.
- Replace with: fade the removed row, collapse its height, then let the rest of the list settle.

## Further unslop checks

### 23. No fake live dots

Use a green or pulsing live indicator only when something is active right now. Never park a live dot on every row or on a scheduled item as decoration.

- Detect: a green dot on every call, including ones that start tomorrow; a pulsing "Live" pill on a static page.
- Replace with: the dot only on the item that is live, or no dot. Scheduled items show the time in plain text.

### 24. No eyebrow labels

Remove tiny all-caps pill or eyebrow labels above main headings.

- Detect: `• POTTERY, REIMAGINED`, `THE RULE`, `FEATURES` sitting above the real heading.
- Replace with: the heading alone. If the label carries a fact the heading does not, fold that fact into the heading or the line under it.

### 25. Avoid unusual characters

No `¶`, `§`, or decorative Unicode symbols in headings or lists. Write the heading in plain words.

- Detect: `¶ Returns`, `§ 1 How to send it back`.
- Replace with: `Returns`, `How to send it back`.

### 26. No separator-joined strings or zero-padded numbering

Never join facts with separator characters (`word · word`, `a | b`). Never number items `01`, `02`. Use layout for the facts, and plain `1`, `2` only when the order is real.

- Detect: `12 items · Updated 2m ago`; a feature list numbered `01`, `02`, `03`.
- Replace with: separate elements with a gap, or one fact the user acts on. Drop decorative numbering.

### 27. Reuse components

Standardize on one control type per concept. Never mix a toggle switch, a checkbox, a yes/no dropdown, and an on/off segmented control for boolean settings on the same screen.

- Detect: Notifications as a switch, Cancellations as a checkbox, Reviews as a Yes/No menu, Payouts as On/Off.
- Replace with: the same boolean control on every row of that screen. Reuse the project's existing control.

### 28. Monospace only for machine text

Use monospace only for literal machine text: code, commands, and IDs. Dropdowns and menu options use the body font.

- Detect: `font-mono` on a menu item, a filter option, or a settings label.
- Replace with: the body font. Keep mono on the code block, the command, or the ID.

### 29. Keep tabs and filters in the URL

Tabs, filters, and sort order live in the URL so the view survives refresh and can be shared.

- Detect: a tab or filter stored only in component state, so reload returns to the default view.
- Replace with: the project's router query or path. Keep the other parameters. Never put private data in the URL.

## Layout, density, and consistency

### 30. One term per concept

Use words customers understand. Keep one term for each concept on every surface: nav, headings, buttons, empty states, and errors. Never leak internal table names, route names, or tech jargon into visible UI.

- Detect: `org_members` in a heading; "workspace" on one screen and "team" on the next for the same object; "payload" or "webhook" in customer-facing copy.
- Replace with: the customer term, used the same way on every surface.

### 31. Show each fact once

Do not repeat the same stat, status, or metadata in multiple places on one view. Move helpful secondary explanations into tooltips. Keep the page free of inline sublabels and walls of text.

- Detect: the same status in the header, a badge, and a subtitle; a helper paragraph restating the label.
- Replace with: the fact once, in the place the user acts on it. Put the extra explanation on a tooltip.

### 32. Place controls next to what they change

Keep toggles, filters, and action buttons adjacent to the element or list they affect.

- Detect: a filter bar in the page header that controls a table two sections down; a save button far from the fields it commits.
- Replace with: the control beside the list, field group, or object it changes.

### 33. One dominant element per view

Give each view one clear primary anchor. Keep the main content above the fold on a 14-inch laptop, and check narrow widths.

- Detect: three competing hero cards; the primary table or form pushed below a stack of chrome.
- Replace with: one dominant block for the view's job, with the rest quieter. Confirm the main content is visible without scrolling on a 14-inch laptop and at narrow widths.

### 34. Use the shared container width

Inside the page's shared container, use the available width before truncating or wrapping. Do not stack extra `max-width` caps on text or lists inside an already-constrained container. Long-form prose paragraphs still follow math rule 5 (`55ch–70ch`).

- Detect: a truncated title in a wide table cell; a list capped at `40ch` inside a page container that already has room.
- Replace with: the shared container's width. Truncate or wrap only after that width is used. Keep `55ch–70ch` on long-form prose.

### 35. Summary first, then Show more

Lead with a summary. Cap long lists behind "Show more" instead of dumping unbounded rows.

- Detect: a page that opens on 80 raw rows with no total or headline; an unbounded activity feed.
- Replace with: a short summary, then a capped list and a "Show more" control.

### 36. Apply the change to sibling pages

When fixing a pattern or reusing a component, apply the same change to sibling screens so the product stays consistent.

- Detect: invoices cleaned up while bills still use the old nested cards and helper text.
- Replace with: the same component and the same cleanup on every sibling screen that shares the pattern.

### 37. Show logos for known brands

Render recognizable logos for third-party brands, dependencies, and integrations where they scan faster than a text label.

- Detect: a plain "Stripe" or "GitHub" text chip in an integrations list; a dependency named only in words.
- Replace with: the brand logo, with the name as accessible text.

### 38. Honest chart geometry

Draw data charts with straight lines and square marks. Always render isolated single points. Skip smooth bezier interpolation that implies values between the recorded points.

- Detect: a line chart with curved splines through sparse points; a series that drops a lone point because there is no neighbor to connect.
- Replace with: straight segments, square marks, and a visible mark on every isolated point.

## Press, form, and scroll details

### 39. Tactile button press

Give clickable buttons a subtle press compression (`active:scale-[0.98]`) so the click registers physically. Skip the scale when `prefers-reduced-motion` is set.

- Detect: a button whose pressed state looks identical to rest.
- Replace with: `active:scale-[0.98]` on the button, and no scale under `prefers-reduced-motion`.

### 40. Inline button status

Show transient action states ("Saving…", "Saved") inside the triggering button itself. Lock the button width to its longest label, in every language the app has, so the label change causes no horizontal layout shift (rule 7). Do not spawn an extra spinner or banner for that same action.

Show "Saved" only after the server has confirmed it. A failure never lives in the button label alone: show an error message next to the button that stays until the user acts, and keep what they typed. When no answer comes, say that it is not known whether it was saved.

- Detect: a Save click that opens a page-level spinner, toast, or banner while the button stays labeled "Save".
- Detect: "Saved" shown on click, before the server answers; a failed save that only flashes in the label.
- Replace with: the button label cycles through "Saving…" and "Saved" inside a fixed-width control, and a failure gets its own message that stays.

### 41. Patient form validation

Wait until blur or submit before showing a field error. Once an error is shown, clear or revalidate it live as the user types so a fix gets immediate feedback.

- Detect: an email field that turns red on the first keystroke; a shown error that stays until the next submit after the user has already corrected it.
- Replace with: validate on blur or submit. After an error is visible, revalidate on each change and clear the error as soon as the value is valid.

### 42. Forgiving input and grouped long numbers

Accept spaces, dashes, and common formatting in structured inputs (card numbers, IBANs, phone numbers, codes) and normalize on blur or submit. Display card numbers and IBANs in groups of 4. Phone numbers follow their own national grouping. IDs, order numbers, and codes stay exactly as the system writes them. Copying a grouped value gives it without the spaces.

- Detect: a card field that rejects `4242 4242 4242 4242`; an IBAN shown as one unbroken string; a phone number or an order ID cut into fours.
- Replace with: accept the formatted input, strip it on blur or submit, and render card numbers and IBANs in groups of 4.

### 43. Optical icon alignment

Nudge visually asymmetric icons (play triangles, directional chevrons) by `1–2px` when mathematical centering looks off.

- Detect: a play triangle or chevron that sits on the geometric center and still looks shifted.
- Replace with: a `1–2px` optical nudge toward the visual center.

### 44. Scroll edge fade

Add a subtle edge fade mask on horizontally or vertically scrollable strips and tabs when overflow continues off-screen, so hidden items are obvious without a row of arrows. Fade only the edge that has more behind it: the fade goes away at the end of the list, and it is not there when everything fits. It never covers the selected tab or the item with keyboard focus; scroll that one clear of the fade.

- Detect: a tab strip or chip row that clips the next item with a hard edge and no cue that more items exist; a fade that stays at the end of the list or dims the selected tab.
- Replace with: a short fade mask on the overflowing edge only. Keep arrows only when the fade alone is not enough to operate the strip.

## Media, formatting, and alignment

### 45. Real photos, not drawn placeholders

Do not substitute abstract vector illustrations or gradient art where real photography belongs (listings, products, people, places). Use real photos, or omit the image slot when none exist.

- Detect: a listing, product, person, or place shown as a gradient landscape, sun-and-hills drawing, or other abstract vector art.
- Replace with: a real photo of that listing, product, person, or place. Omit the image slot when no photo exists.
- Never: a stock or AI-made picture shown as if it were that listing, product, person, or place.

### 46. One format for dates and numbers

Standardize on one date format and one currency/number format across every table and view. Never mix `Jan 4, 2027`, `01/05/27`, `2027-01-06`, and `Friday`, or `$1,250.00`, `980 USD`, `$1.4k`, and `2310$` in the same column or screen.

- Detect: one Date column mixing `Jan 4, 2027`, `01/05/27`, `2027-01-06`, and `Friday`; one Amount column mixing `$1,250.00`, `980 USD`, `$1.4k`, and `2310$`.
- Replace with: one date format and one currency/number format on every row of that table and on every sibling view.
- Exceptions: relative time in a feed or chat (`2 h ago`), used on every row of it. In an app with several languages each language keeps its own order and separators, from one shared formatter. Never round or shorten a sum people pay, bill, or export. Files for programs (CSV, API) keep their format.

### 47. No input borders on read-only values

Do not wrap read-only data values (billing details, plan, price, renewal date) in full outline borders that make them look like editable text inputs. Render read-only values as clean aligned text.

- Detect: Plan, Price, Renews, or Last bill values sitting inside full outline boxes like text inputs; nested borders around each read-only row.
- Replace with: the label and the value as clean aligned text, with no input border.
- Exceptions: a value people copy (API key, invite link, webhook address) may keep its box with the Copy button. A field that is locked only for now, or for this role, stays a field and says why.

### 48. Lock container width across tabs and sibling pages

Give tabbed panels and sibling views one shared container width so switching tabs never shrinks or expands the outer surface to hug shorter content.

- Detect: a tab switch that shrinks or expands the outer card to hug the shorter panel.
- Replace with: one shared container width on every tab and sibling view.
- Exceptions: running text inside the container keeps its readable width (math rule 5).

### 49. Share one vertical alignment edge

Align form labels, inputs, headings, and action buttons flush to the same vertical edge. Do not let mismatched padding or margins shift controls off their labels.

- Detect: a form label, input, heading, or action button whose left edge sits off the others because of extra padding or margin.
- Replace with: one shared left edge for the heading, labels, inputs, and action button.
- Exceptions: actions that stand on the right in a dialog, toolbar, or table row end on the same right edge as the fields or the table. A checkbox or radio sits on the edge, its label beside it.

## Feedback, buttons, and surfaces

### 50. No toast for the obvious

Do not fire a "Success! Setting updated" toast when the control's own state already shows the change (toggles, checkboxes, filter picks). Reserve toasts for non-obvious background completions, failures, or actions that offer Undo.

- Detect: a toggle, checkbox, or filter pick that opens a "Success! Setting updated" toast while the control already shows the new state.
- Replace with: the control's own new state. Use a toast only for a background completion the user cannot see, a failure, or an action that offers Undo.
- Before removing one: a save that fails puts the control back and says so. If the toast was the only sign that the change was saved, or the only thing a screen reader heard, give the control that job first (`aria-checked`, `aria-pressed`, a result count in a live region).
- Exceptions: a form's Save button, and a change whose effect is on another screen. Say it once, next to the control when there is room.

### 51. No decorative arrows on buttons

Do not put `->` or `→` at the end of standard button labels (`Book now`, not `Book now ->`). Reserve a diagonal arrow icon (`↗`) strictly for links that leave the app or open externally.

- Detect: `Book now ->`, `Book now →`, or `Get a quote →` on a standard button.
- Replace with: `Book now` and `Get a quote`. Keep `↗` on a link that leaves the app or opens externally, hidden from screen readers (`aria-hidden="true"`). A `→` on such a link becomes `↗`. Trailing row chevrons from rule 8 stay.
- Exceptions: an arrow that carries meaning. Next and Previous in a pager or a step form, sort direction, "from → to", and keys in a game or an editor.

### 52. No decorative grid backgrounds

Remove graph-paper, dot-grid, and blueprint background patterns behind landing pages and sections. Use a clean solid surface so the content carries the page.

- Detect: a landing page or section sitting on a graph-paper, dot-grid, or blueprint background.
- Replace with: a clean solid surface. Let the heading, copy, and actions carry the page. Delete the pattern's CSS class when nothing uses it.
- Exceptions: a grid that does a job (drawing canvas, map, game board, calendar, chart gridlines) and a pattern that belongs to a deliberate brand system.

## Audit steps

Run this on the current code and on screenshots of the real screens.

1. **Math first.** Check the UI math & CSS logic invariants 1–19. Where a formula is missing, encode it in tokens and `calc()`.
2. **Inspect.** Walk each screen, component, and visible string against remaining numbered rules 1–52. Check layout, color, chrome, loading, empty/error, copy, and interaction.
3. **List violations.** One line each: section and rule number, exact file or component location, what is wrong, and the concrete replacement.
4. **Apply.** Make the deletions and simplifications. Prefer removing chrome over restyling it. Keep function, data, and navigation. When UI comes out, delete the obsolete plumbing and zombie code with it.
5. **Second pass.** Ask what else can be removed without losing function. Cut leftover helpers, badges, nested surfaces, decorative copy, and unused handlers, styles, and imports left behind by the cut.
6. **Recheck.** Confirm the math invariants, no layout shift, one primary action, full-row click targets, skeleton geometry, plain copy, the interaction checks in rules 17–22, and the further checks in rules 23–52. Stop when the remaining UI is the product, with the tells gone.

When reporting, lead with the violation list, then the edits. If a screen is already clean, say so and stop.
