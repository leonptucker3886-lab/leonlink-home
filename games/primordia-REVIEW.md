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

---

# Round 2: v1.2 (next round)

## What I fixed from the "still open" list, step by step
1. **Drawn, animated parts replace emoji on creatures.** All 26 parts are now drawn in code: jaws and claws open and close, legs and hooves walk, wings flap, tails sway, flagella whip, jets flicker, song sacs pulse, bio-glow shimmers, antennae bob and eyes blink. The editor's part list still uses emoji as icons.
2. **Species behave differently.** Each species gets one of four behaviours:
   - *Herds* run away from carnivores and from you once you attack.
   - *Packs* flank you from several sides and move 20% faster.
   - *Ambushers* stay half-invisible and still until you're close, then lunge.
   - *Territorial* species attack anyone who walks near their nest, whatever their level.
3. **An Alpha boss for every nest.** It wears a crown, has 3× health and hits 1.8× harder. Beating one gives a big DNA bonus. A nest only goes extinct once its Alpha falls too. New Glow milestone: beat 3 Alphas, 15 Glow.
4. **Tribe stage (the one the Apex screen promised).** After Apex, "Found a tribe" starts it. Players who already reached Apex get the same button in the menu.
   - Your village (3 huts and a campfire) sits in the middle, and you start with 3 tribe members who look like your creature.
   - You collect food from fruit trees (any diet) and kills.
   - 🍖 **Feast** (10 food) adds a member, up to 8, and heals everyone. 🎁 **Gift** (6 food) at a rival village; 3 gifts make an alliance. 🔥 **Raid** sends your whole tribe to attack a rival. 🪓 **Strike** is your own attack.
   - There are 4 rival tribes, each with warriors and a chief (Alpha). Every 50 seconds a tribe at war with you sends raiders to steal food from your village.
   - Win: every rival tribe allied or conquered → **Tribal Chief**, new Glow milestone, 40 Glow.
5. **Linked from the site.** Primordia is now the first card in the lobby's Original Bangers row (/lobby/#bangers), and the count went from 17 to 18.
6. **Bug found while testing:** you could hit members of species that were already your allies. Fixed.

## Testing
- No syntax errors.
- Headless run of the creature stage with all 8 Alphas spawned, then founding a tribe, feasting, gifting a rival 3 times to ally, raiding and conquering the rest to Tribal Chief. Everything ran without errors.
- **Not yet done:** playing it in a real browser or phone. Balance and art proportions still need a real playtest.

## Price check after v1.2
3 of Spore's 5 stages, drawn parts, bosses and varied AI. Fair price now: **$2.99–$4.99**. Still not $15. That would need the Civilization stage, a real soundtrack, a creature-sharing gallery and real-device polish.

## Still open
- Civilization stage
- Creature-sharing gallery (Supabase)
- Composed music instead of the ambient drone
- Real-device playtest
- Primordia isn't in the top site menu's Games dropdown, because that menu is copied into every page separately
