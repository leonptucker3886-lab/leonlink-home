# Inkline 6 — research and design brief

Date: 2026-12-15

This brief records what we learned from word processor users and mobile writing
research, how Inkline 6 answers those findings, and what comes next.

## 1. What people value in the big editors

| Product | What users praise | What users complain about |
| --- | --- | --- |
| Google Docs | Autosave people trust, simple sharing, clean toolbar, good mobile app, templates, version history | Layout drift after export, lag on long or complex files, cramped mobile formatting, missing advanced page controls |
| Microsoft Word | Exact page layout, styles, Track Changes, `review`, strong `.docx` round trip, desktop-class tools | Formatting shifts, toolbars that cover the text, too many controls on small screens, paywalls and sign-in |
| LibreOffice Writer | Free and offline, strong styles, Navigator, master documents, no account | Cluttered older interface, small icons, slow large files, weaker `.docx` results, weak mobile story |
| Pages / mobile-first editors | Pleasing canvas, simple flow on phones, fast open | Limited web reach, export surprises, few writing-focused tools |

Common complaints across products:

- The editor chrome takes space from the words, especially on a phone.
- People cannot tell whether a save really happened.
- Formatting from a toolbar changes or covers the line being edited.
- Small tap targets and horizontal overflow make one-handed use painful.
- Code and technical notes look bad in normal word processors.
- Complex documents slow down, scroll away, or lose layout in export.

## 2. Research principles for mobile writing

- Keep primary touch targets at 44–48 px.
- Avoid hover-only controls. Use pointer events that work on touch.
- Use bottom sheets for options and keep them inside the visual viewport.
- Tie editing controls to the keyboard, not to the top of the screen.
- Keep form text at 16 px or more to stop mobile browser zoom.
- Make save state visible and truthful.
- Prefer one clear primary action per view.
- Use the device width for reading and writing instead of shrinking a desktop page.
- Keep offline use real, not a banner over a broken editor.

## 3. Drawing board: the problems and the new answers

| Old problem | New approach in Inkline 6 |
| --- | --- |
| Desktop layout squeezed onto a phone | **Flow view**: on screens up to 820 px the document runs edge to edge as one continuous column. Pages join without a visible gap. Typing stays smooth across page breaks. Users can switch to real **Pages** view in Format → Page. |
| Top toolbars sit far from the thumbs and cover the document | Desktop chrome is hidden on small screens. A five-button **bottom dock** (Undo, Format, Insert, Find, More) is always in reach. |
| Formatting requires leaving the text | **Keyboard bar** appears while editing: undo, bold, italic, underline, strike, lists, the **Aa** format button, and Done. Tapping **Aa** opens a bottom sheet with Text, Paragraph, Insert, and Page tabs. |
| Mobile browser keyboard covers controls | The app tracks visual viewport height and sets `--kb`. Sheets and panels stop above the keyboard. `interactive-widget=resizes-content` keeps the layout stable. |
| Buttons and inputs are too small | Touch controls are at least 38–48 px. Inputs use 16 px text on mobile. The code bar wraps into two neat rows. The keyboard bar fits down to 320 px wide phones. |
| No visual way to start | **Template gallery** shows nine real previews with categories, not just a list of names. |
| Finding a feature means hunting menus | **Command palette** (`Ctrl+Shift+P`) searches about 80 actions with groups and shortcuts. |
| Long documents are hard to move through | **Outline** lists headings with word count and reading time. Jumping puts the caret in that heading. On mobile it opens as a bottom sheet. |
| Technical notes and code look wrong in a word processor | A real **code block editor**: language picker for 9 languages, syntax highlighting, line numbers, smart Tab and Shift+Tab, Enter that keeps indentation, Ctrl+Enter to save, wrap toggle, copy, and delete. |
| No confidence that work is saved | The save chip shows Saving…, Saved, or Saved offline. The status bar shows Offline · saved on this device. Every change still saves locally. |
| Export loses special content | HTML and Markdown export keep code blocks and include token colours. Word `.docx` export writes clean code text without highlight spans. |
| Old desktop menus feel generic | Night-square navy with warm brass and parchment. A new toolbar with `</>` code, clearer icons, page themes, and print-exact pages. Refresh on phones: edge-to-edge page, dark chrome, and bottom sheets. |

## 4. What changed in the build

- `inkline.html`, `css/inkline.css`: new shell, top bar, icon toolbar, code bar,
  bottom dock, keyboard bar, format and More sheets, outline panel, template
  gallery, command palette, code editor dialog, install help.
- `js/inkline-app.js`: Flow layout, mobile detection and view switching, save and
  network state, keyboard and visual viewport tracking, code block highlighting
  and editor, outline, format sheet tabs, More sheet, palette actions, templates.
- `js/inkline-io.js`: code block and token CSS in exported HTML.
- `inkline-sw.js`: cache version `inkline-v6.2.0`; checks for a new version at startup and when the app returns to the screen, and reloads after saving when a new version takes over.
- `inkline.webmanifest`: colours match the new chrome.
- `software.html`: Inkline card lists the new features.

## 5. What was checked

Tested in a real Chromium browser on the preview build:

- Desktop at 1008×659 and 1280×860: load, typing, undo and redo, autosave,
  palette search, outline jump, themes, template gallery, DOCX build, HTML
  export with code styles, table add-row.
- Phone at 390×844 and 320×640: Flow view with no horizontal overflow, seamless
  Flow page join across two pages, keyboard bar at both widths, format sheet
  tabs, alignment, night theme, Flow/Pages switch, More sheet, outline bottom
  sheet with jump, find bar with 16 px input, code block insert, code bar two-row
  layout, code edit dialog with Tab and Enter auto-indent.
- Tablet at 768×1024: Flow column capped to a readable 680 px and centred.
- Save state: simulated offline switches to Saved offline and back to Saved.
- Fresh first run creates the new welcome document.

Not checked here: a physical iOS or Android phone keyboard, Microsoft Word
opening an exported `.docx`, printing to paper, and the public production URL.

## 6. Next steps (not in this release)

1. Real-time collaboration with presence and comments, without a mandatory
   account for local-only use.
2. Track Changes and comment threads.
3. `.docx` round-trip tests against Word and LibreOffice files, including tables,
   headers, and code blocks.
4. Optional end-to-end encrypted sync between devices.
5. Voice typing on mobile.
6. More code languages and a searchable language list.
7. Better mobile print preview and an explicit PDF export.
8. Undo history view and document snapshots people can restore by name.

## 7. Improvement stages

1. **6.1.0 - Themes and templates.** Ten page themes for work, study,
   classic, and personal writing (adds Executive, Legal pad, Notebook,
   Blueprint, Sage journal). Twenty-five templates grouped as Work (11),
   Study (6), and Personal (8) with filter chips and richer previews.
2. **6.2.0 - Device sync (Supabase).** Optional email-link sign-in, per-user
   row level security, last-write-wins merge per document, tombstones for
   deletes, sync at startup, on save, on focus, and on reconnect. Optional
   passphrase lock (PBKDF2 + AES-GCM) before upload. See
   `docs/inkline-sync-setup.md`.
