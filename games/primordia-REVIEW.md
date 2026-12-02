# Primordia — Review, Fix Log & Verdict (v1 → v1.1)

## 1. Fresh-eyes review of v1
Primordia is a surprisingly complete Spore-like for a single HTML file: a working cell stage, a creature stage with 8 species, a real part editor with stats that matter, and Glow milestones. The core loop (eat → grow → spend DNA → get stronger) works. But it feels like a prototype: it's silent, the land looks like a flat green sheet, every level-up stops the game with a pop-up, there's no "what do I do next", and a few bugs undercut it.
**Score: 6/10** as a free web game.

## 2. Flaws found (round 1) and fixes
| # | Flaw | Fix |
|---|------|-----|
| 1 | Bug: "Creature level 3/6" Glow paid out while still a *cell* (cell levels counted) | Milestones only count in Creature stage |
| 2 | Cell never heals — one bad bump and you limp until you die | Out-of-combat regen after 3s |
| 3 | Bug: restoring allies spawned 3 copies of the *first* ally species | One ally per befriended species |
| 4 | Allies were invincible | Hostiles can hurt allies; at 0 HP an ally goes home to heal |
| 5 | Every level-up froze the game with a modal | Non-blocking toast listing new parts + pulsing 🧬 editor button in the HUD |
| 6 | Excess growth was thrown away on level-up | Overflow carries into the next level |
| 7 | No goal shown | Objective line under the HUD (growths left / species left / level needed for Apex) |
| 8 | Social mini-game: unclear which button to press | Requested move's button glows pink |
| 9 | Editor only reachable through the menu | 🧬 button always in the HUD |
| 10 | Game kept running when you switched apps | Auto-pauses, saves and opens the menu when the tab is hidden |

## 3. Second pass: what else?
**Sound (was: none).** Added a built-in synth (no files, works offline): eat/meat, hit, hurt, zap, dash, level-up jingle, death, a distinct sound per social move, success/fail chimes, and a soft evolving ambient drone. 🔊/🔇 mute button, remembered. Phone vibration on damage.
**Graphics.** Cell: light rays drifting through the water, bubble trail behind your cell, vignette. Land: gradient ground, flowers, dirt patches, dirt trails from the centre to every nest, drop shadows under all creatures, slow day/dusk tint, vignette, red pulse at low HP. Floating damage numbers.
**Difficulty.** v1 creature stage was too easy (constant 1.5 HP/s regen + big fruit heals) while the cell stage was too punishing (no healing). Now: both stages regen only out of combat (3–4s), fruit heals 10 (was 15), meat 15 (was 20). Allies can now be knocked out, so you can't steamroll with a pack.

## 4. Is it worth $15?
**No, not yet.** Honest comparison: $15 buys polished indie games with art, music and 10+ hours. Primordia v1.1 has ~1–2 hours of content, two of Spore's five stages, emoji-based parts and procedural shapes. Fair price today: **free (Glow-funded)**, or **$2.99–$4.99** once the items below land.
What it would take for $15: Tribe + Civilization stages, hand-drawn/animated part art instead of emoji, a real soundtrack, 20+ species with unique behaviours, boss creatures, cloud saves, and a creature-sharing gallery.

## 5. Further repairs still open (next round)
- Replace emoji parts with drawn sprites that animate (legs walk, jaws open)
- Tribe stage (the in-game Apex screen promises it)
- Species AI variety (packs, ambushers, fleeing herds) and a boss "Alpha" per nest
- Creature-sharing gallery via Supabase
- Real-device playtest for button layout and balance
- Link Primordia from the site's games menu
