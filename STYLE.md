# LeonLink Style — the homepage is the example

Set 2026-12-09, Leon's direction: "Make my homepage more me… do not show so
much stuff on the homepage. Let's just have it unfold. And let's make the
homepage the example for the rest of the site."

Every other page should be able to copy this. If a page doesn't look like it
belongs next to the homepage, fix the page, not the homepage.

## The idea

LeonLink is the town square Leon built: one guy, one dog (Mushroom), Kentucky.
A page invites people in. It does not dump inventory. Show a little, let it
unfold — one thing at a time, best things first, the rest one tap deeper.

## Voice

- Leon's words, me-ified: short sentences, plain words, a little rough, true.
- Feelings over facts. No marketing polish, no feature-list cadence.
- Public identity ceiling: Leon, Kentucky, Mushroom. Nothing more personal.
- No emojis. Ever. Card art and words carry it.
- Public email is info@leonlink.net only.

## Color

Night square, parchment, gold. Nothing neon, no rainbow category colors.

- `--night:#0a0f16` page background (the square after dark)
- `--night2:#101722` / `--panel:#141c29` raised surfaces
- `--line:#26334a` borders
- `--ink:#f3ead8` main text (warm parchment white)
- `--ink-dim:#c9bfa8` secondary text — still readable, never gray-on-gray
- `--gold:#e8a33d` the one accent: kickers, buttons, plus signs, underlines
- `--gold-ink:#241503` text on gold
- `--red:#b3232a` sparingly: the marker shadow, the letter tag. That's it.
- `--paper:#fdf6df` / `--paper-ink:#26324a` Leon's lined notebook paper

Readability is law (the yellow lesson, 2026-12-09): no highlight bars behind
text, no yellow body text, no colored text on colored ground. Gold is an
accent or a button with dark text — never a paragraph. Contrast first, in
every mode. Blog/journal pages stay light-default with an easy theme switcher;
the homepage is night-art led, but its text is parchment on night, always
readable over art because of the dark gradient.

## Type

- LEONLINK wordmark + letter tag: Permanent Marker, slight -2deg tilt, red
  offset shadow. Hand-made, not corporate.
- Headings: Georgia serif, bold, plain. The story voice.
- Body/UI: system sans. Fast on phones, no webfont weight.
- Leon's handwriting: Caveat, only on the paper letter.
- Kicker labels: 12px, 800, letter-spacing .26em, uppercase, gold.
- Body 17px/1.6. Nothing smaller than 13px, and that only for dates/labels.

## Art

- Watercolor-and-ink, ornate parchment borders, subject centered for phone
  crops, NO baked-in text or prices. Inspect every image before it ships,
  at mobile width, especially where cards join.
- Leon in art: bald, red bandana visible through the front of a backwards
  hat, tattoos on his arms, lean and young. Mushroom: red-tan/white pit bull,
  white blaze/muzzle/chest, pink-brown nose. One guy, one dog.
- Hero art leads, text sits on a dark gradient over it. Card art is a door
  face or a header — never a wall of thumbnails.
- Reuse existing clean repo art before generating anything new.

## Layout: the unfold

- Mobile-first, 390px is the verdict. No horizontal overflow, tap targets
  44px+, nav menu scrolls inside the viewport (never taller than the screen).
- First screen: one image, one name, one plain line, two ways in. Nothing else.
- Then sections unfold one at a time as you scroll (gentle rise/fade), and
  doors/details open on tap to reveal just the best two or three things plus
  a "see all" pill. Collapsed is the default; curiosity does the work.
- Works without JS: content and links are in the HTML, details/summary does
  the folding natively. Respects prefers-reduced-motion.
- Curate hard. If it isn't one of the best things behind the door, it lives
  on the door's own page, not on the homepage.
- Buttons: gold pill = the main way in; outlined pill = the other way.
  "See all" is a gold-outline pill that fills on hover.
- Cards/panels: 14px radius, 1px `--line` border, `--night2` ground.
- Footer: Leon & Mushroom sign-off in Caveat, info@, plain link row,
  All pages always there.

## Don'ts

- No emoji icons, no icon fonts, no stock-photo look, no gradient text.
- No showing everything at once. No card dumps.
- No stale prices, no eliminated sections (Top 5 / Watchline / How-To are
  gone; Scenario Survival is current), no personal email, no trailer park.
- Don't reorder Leon's editorial choices or add duplicate cards without him.
