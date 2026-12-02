# Sun N Fun Park: review and repair report (Dec 2, 2026)

## 1. Review (as an outside player)
Sun N Fun Park is a charming 3D walk-around of the trailer park with a lot of personality: the writing (Bunny Man, Granny Jo, Deputy Boone) is genuinely funny, and there's a nice spread of mini-games (slots, Beerjack, porch dice, scratchers, fishing, horseshoes, can shoot, bingo, a fire pit and property). It runs on a phone with a joystick and has a minimap.
But it plays like a prototype: it's completely silent, most mini-games are one-screen menus, and the economy is broken in the player's favor. Several games pay out more than they take in, and chips trade back to real Glow, so it could be farmed for Glow. Score as it was: 5/10.

## 2. Flaws found
1. Scratchers paid out ~129% of what they cost (guaranteed profit).
2. Fishing paid ~5x the bait on a normal catch; wide green zone made it an easy chip farm.
3. Can Shoot: 3 chips a can against a 20 entry; a decent player tripled their money.
4. Double down in Beerjack didn't check your balance, so you could double with chips you didn't have.
5. Slots returned only ~61% (feels rigged), while bingo returned ~27% (almost never wins).
6. Free money too generous: 75 a day from the fire pit, 2% of lot price as daily rent.
7. No sound at all.
8. Glow cash-out had no limit, and chip balances live on the device (editable).
9. Closing a window during fishing/horseshoes left the meter running in the background.

## 3. Fixes made
- Scratchers prize table reworked: ~81% return.
- Fishing: bait 10, smaller zones, faster needle, lower fish values, trophy x2 instead of x3.
- Can Shoot: entry 25, 1 chip per can, cans vanish faster, more flamingos, flamingo costs 5 cans.
- Beerjack double down now needs the chips.
- Slots payouts raised to ~89% return (x100 jackpot, two beers pays x2).
- Bingo: 31 balls called instead of 25 (~80% return), faster calling.
- Horseshoes: faster meter, smaller ringer/leaner zones.
- Fire pit 25 a day; rent 1% of lot price a day (upgrades still add 25% each).
- Sound added (built in, no files): chip clinks, card flips, slot ticks, win jingles, a bigger jingle for big wins, lose buzz, splash, pops, plus night crickets and fire crackle. Mute button in the top bar, remembered on the device.
- Cash-out capped at 2,000 chips a day (refunded if a cash-out fails).
- Meters stop when the window is closed.

## 4. Second pass: what else could be better
- Graphics: the park is decent low-poly 3D, but characters are flat 2D sprites. Needs 3D or animated characters, day/night cycle and interiors for the casino and bingo hall.
- Sound: now has effects, but no music. A licensed or original country/radio track would help a lot.
- Difficulty: now house-favored like a real casino; skill games (fishing, horseshoes, cans) reward good timing but no longer print money.
- Security: chips are still saved on the device. Before real money or wide release, chip balances must move to the server (Supabase), or cash-out should be removed.

## 5. Is it worth $15?
Not yet. Right now it's a fun free browser game. A $15 game needs hours of content: a story or goals, progression, real music, 3D characters, saves in the cloud, and no on-device currency. Also, any game where chips convert to anything of value faces gambling-law issues if sold. Realistic path: keep it free on the site, or build it out (story quests per character, more lots and upgrades, tournaments) and then sell at $5-10 without Glow cash-out.

## 6. Still to do (not done this pass)
- Move chips server-side; add music; 3D characters; play-test in a browser (code passed a syntax check only).
