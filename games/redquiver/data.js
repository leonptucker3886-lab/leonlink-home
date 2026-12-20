/* REDQUIVER — shared game data.
   Book I of the Redquiver Cycle. Canon master: docs/redquiver-canon.md */
(function (root) {
  "use strict";

  var BOWS = {
    hollow: {
      id: "hollow", name: "Hollow Yew", epithet: "The First Shape", style: "longbow",
      dmg: 16, speed: 1.00, pierce: 0.10, crit: 0, shots: 1, ignoreWind: 0.5,
      desc: "Fenn's old yew bow, remembered by the Redquiver.",
      trait: "Half Wind. Balanced in every hand.", price: 0
    },
    widow: {
      id: "widow", name: "Widow's Whisper", epithet: "The Second Shape", style: "shortbow",
      dmg: 11, speed: 0.98, pierce: 0, crit: 0.06, shots: 2,
      desc: "A light bow that remembers a widow who never shot once.",
      trait: "Loose two arrows each turn.", price: 100
    },
    cinderhorn: {
      id: "cinderhorn", name: "Cinderhorn", epithet: "The Pyre Shape", style: "recurve",
      dmg: 17, speed: 1.00, pierce: 0.05, crit: 0, shots: 1, burn: { dmg: 5, turns: 2 },
      desc: "A recurve pulled from a pyre-priest's ashes.",
      trait: "Ignites: every hit burns for 5 damage over 2 turns.", price: 130
    },
    gravebreaker: {
      id: "gravebreaker", name: "Gravebreaker", epithet: "The Coffin Shape", style: "arbalest",
      dmg: 27, speed: 0.94, pierce: 0.75, crit: 0, shots: 1, stunChance: 0.20,
      desc: "A gravedigger-knight's arbalest, heavier than a tomb door.",
      trait: "Sunder: pierces 75% of armor. 20% chance to stagger.", price: 150
    },
    thornwake: {
      id: "thornwake", name: "Thornwake", epithet: "The Living Shape", style: "living",
      dmg: 15, speed: 1.00, pierce: 0.05, crit: 0, shots: 1, stunChance: 0.15, leech: 0.20,
      desc: "A warbow grown from a hanged man's grave.",
      trait: "Leech: heals 20% of damage dealt. 15% chance to root.", price: 190
    },
    marrowbore: {
      id: "marrowbore", name: "Marrowbore", epithet: "The Salt Shape", style: "ballista",
      dmg: 24, speed: 0.92, pierce: 0.45, crit: 0.04, shots: 1, torsoMult: 1.25,
      desc: "The Salt Widow's bone ballista, hungry for ribs.",
      trait: "Bone Deep: pierces 45% of armor. +25% damage to the torso.", price: 260
    },
    stormstitch: {
      id: "stormstitch", name: "Stormstitch", epithet: "The Glass Shape", style: "storm",
      dmg: 17, speed: 1.06, pierce: 0.25, crit: 0.05, shots: 1, ignoreWind: 1, stunChance: 0.15, shock: 12,
      desc: "A storm-forged bow from the Glass Empire.",
      trait: "Stormstring: ignores wind, pierces 25% armor, +12 shock, 15% stun.", price: 300
    },
    gorewing: {
      id: "gorewing", name: "Gorewing", epithet: "The Fan Shape", style: "scatter",
      dmg: 8, speed: 1.02, pierce: 0, crit: 0.05, shots: 1, fan: 3,
      desc: "A scatterbow that looses three arrows in one breath.",
      trait: "Scatter: looses three arrows in a fan. Each rolls its own hit.", price: 340
    }
  };

  var ARROWS = {
    broadhead: {
      id: "broadhead", name: "Broadhead", epithet: "The Old Reliable",
      dmg: 2, bleed: 1, desc: "Wide steel. Opens a wound that keeps giving.",
      trait: "+2 damage and +1 bleed stack.", price: 0
    },
    bodkin: {
      id: "bodkin", name: "Bodkin", epithet: "The Armor Eater",
      dmg: 1, pierce: 0.50, desc: "A narrow spike made to find the gap in plate.",
      trait: "+1 damage. Pierces half of any armor.", price: 60
    },
    serrated: {
      id: "serrated", name: "Serrated", epithet: "The Slow Wound",
      dmg: 0, bleed: 2, crit: 0.08, desc: "A saw-toothed head that tears on the way out.",
      trait: "+2 bleed stacks and +8% critical chance.", price: 70
    },
    fireglyph: {
      id: "fireglyph", name: "Fireglyph", epithet: "The Little Pyre",
      dmg: 0, burn: { dmg: 4, turns: 2 }, desc: "A head cut with a glyph that wakes when it tastes blood.",
      trait: "Burns for 4 damage over 2 turns.", price: 80
    },
    bluntskull: {
      id: "bluntskull", name: "Bluntskull", epithet: "The Bell's Cousin",
      dmg: 1, stunChance: 0.18, desc: "A heavy iron head that rings the skull like a bell.",
      trait: "+1 damage. 18% chance to stun for one turn.", price: 80
    },
    barbed: {
      id: "barbed", name: "Barbed", epithet: "The Hook",
      dmg: 1, bleed: 1, savageBonus: 0.30, desc: "It does not want to come out. It does not want you to leave.",
      trait: "+1 damage, +1 bleed. +30% damage to rooted or stunned foes.", price: 90
    },
    stormglass: {
      id: "stormglass", name: "Stormglass", epithet: "The Humming Shard",
      dmg: 2, crit: 0.08, ignoreWind: 1, desc: "Glass knapped from a lightning strike in the eastern desert.",
      trait: "+2 damage, +8% crit. Ignores wind.", price: 120
    },
    ribspreader: {
      id: "ribspreader", name: "Ribspreader", epithet: "The Butcher's Friend",
      dmg: 2, torsoBonus: 2, desc: "Wide, ugly blades that love the space between ribs.",
      trait: "+2 damage. +2 more on torso hits.", price: 130
    }
  };

  var ARMORS = {
    leathers: {
      id: "leathers", name: "Fletcher's Leathers", epithet: "What Fenn left you",
      hp: 78, armor: 1, dodge: 0, enemyAccMod: 0, reflect: 0, revive: 0, burnImmune: false, price: 0,
      desc: "Worn brown leathers, patched at the elbow and the heart.",
      trait: "Balanced. +1 armor. Nothing wasted, nothing fancy."
    },
    boneplate: {
      id: "boneplate", name: "Boneplate of Orrin", epithet: "A dead saint's spare ribs",
      hp: 102, armor: 4, dodge: 0, enemyAccMod: 0, reflect: 0, revive: 0, burnImmune: false, price: 150,
      desc: "Choir bone-plate, pried from a fallen reliquary.",
      trait: "Heavy. +102 health and 4 armor. You will feel every step."
    },
    emberweave: {
      id: "emberweave", name: "Emberweave", epithet: "Cloth that remembers fire",
      hp: 82, armor: 1, dodge: 0, enemyAccMod: 0, reflect: 0, revive: 0, burnImmune: true, price: 140,
      desc: "Charred weave from the Pyre Twins' order. It drinks flame.",
      trait: "Burn cannot hurt you. While burning, you heal 4 each turn instead."
    },
    mistcloak: {
      id: "mistcloak", name: "Mistcloak of Cor Vane", epithet: "The locket's true price",
      hp: 74, armor: 0, dodge: 0.22, enemyAccMod: -0.08, reflect: 0, revive: 0, burnImmune: false, price: 0, quest: "q1",
      desc: "A grey cloak that Maud's mother brought up from the drowned south.",
      trait: "22% chance to evade. Enemy shots are 8% less accurate."
    },
    thornhide: {
      id: "thornhide", name: "Thornhide", epithet: "The marsh bites back",
      hp: 88, armor: 2, dodge: 0, enemyAccMod: 0, reflect: 4, revive: 0, burnImmune: false, price: 0, quest: "q4",
      desc: "Hide cut from the Brinehound and stitched with its spines.",
      trait: "Whenever a shot hits you, the thorns deal 4 damage back."
    },
    gravewarden: {
      id: "gravewarden", name: "Grave Warden Carapace", epithet: "Death's own ledger",
      hp: 95, armor: 3, dodge: 0, enemyAccMod: 0, reflect: 0, revive: 1, burnImmune: false, price: 0, quest: "q6",
      desc: "Black iron and ledger-leather from the Cradle's outer watch.",
      trait: "Once per duel, a killing blow leaves you standing at 1 health."
    },
    saltglass: {
      id: "saltglass", name: "Saltglass Scale", epithet: "Armor that remembers the tide",
      hp: 86, armor: 2, dodge: 0.12, enemyAccMod: -0.04, reflect: 0, revive: 0, burnImmune: false, price: 0, quest: "q7",
      desc: "Overlapping salt-glass scales cut from a drowned bell. It rings faintly when a shot is coming.",
      trait: "+86 health, 2 armor, 12% evade. Enemy shots are 4% less accurate."
    },
    choirshroud: {
      id: "choirshroud", name: "Choir Shroud", epithet: "Stolen from the Silent Choir",
      hp: 92, armor: 2, dodge: 0.08, enemyAccMod: -0.12, reflect: 2, revive: 0, burnImmune: false, price: 0, quest: "q9",
      desc: "A faceless veil-coat that makes archers aim at where you were, not where you are.",
      trait: "+92 health, 2 armor, 8% evade, thorns 2. Enemy shots are 12% less accurate."
    }
  };

  var RELICS = {
    thimble: {
      id: "thimble", name: "Fletcher's Thimble", epithet: "Fenn's last gift",
      desc: "Worn brass, warm from his pocket.", trait: "Your first shot each duel deals +4 damage.",
      price: 0, firstShot: 4
    },
    hare: {
      id: "hare", name: "Hare's Foot", epithet: "Lucky for someone",
      desc: "The miller's boy carried it for a year. It did not save his fingers, but it slowed the rat.",
      trait: "+10% chance to evade enemy shots.", price: 0, quest: "q2", dodge: 0.10
    },
    crow: {
      id: "crow", name: "Crow's Eye", epithet: "It watches you draw",
      desc: "A glass eye in a silver cage. It blinks when you are about to miss.",
      trait: "+10% critical chance.", price: 90, crit: 0.10
    },
    charcoal: {
      id: "charcoal", name: "Hob's Charcoal", epithet: "A kind man's sin",
      desc: "A black stick wrapped in oilcloth. It writes your name on the dark.",
      trait: "Deal +20% damage to burning or bleeding foes.", price: 0, quest: "q3", ailing: 0.20
    },
    saltdoll: {
      id: "saltdoll", name: "Salt Doll", epithet: "A charm against drowning",
      desc: "A little figure twisted from the Salt Road's white crust.",
      trait: "+10 health and +2 armor.", price: 110, hp: 10, armor: 2
    },
    knucklebone: {
      id: "knucklebone", name: "Knucklebone Die", epithet: "Rolled for a life",
      desc: "A six-sided bone from a gambler who lost more than money.",
      trait: "Headshots heal you for 4 health.", price: 150, healOnHead: 4
    },
    bellheart: {
      id: "bellheart", name: "Bellheart", epithet: "It tolls before the shot",
      desc: "A thumb-sized bell cast around a still-beating Choir heart. It rings a breath before danger lands.",
      trait: "+14 health, +6% critical chance, +6% evade.", price: 0, quest: "q8", hp: 14, crit: 0.06, dodge: 0.06
    }
  };

  var CLOAKS = {
    crimson: { id: "crimson", name: "Oath Crimson", c1: "#7d1724", c2: "#4b0c16", trim: "#e8a33d" },
    ashen: { id: "ashen", name: "Gallows Ash", c1: "#48464f", c2: "#26242c", trim: "#b9b2a0" },
    moss: { id: "moss", name: "Fen Moss", c1: "#28513d", c2: "#132d22", trim: "#d4b66a" },
    royal: { id: "royal", name: "Dead King's Blue", c1: "#3a2f74", c2: "#1d1843", trim: "#cdb87a" },
    bone: { id: "bone", name: "Parchment White", c1: "#b9ad93", c2: "#786e5a", trim: "#5b1620" }
  };

  var COMBOS = {
    "hollow|broadhead": { name: "Old Faith", desc: "+4 damage and +1 bleed.", dmg: 4, bleed: 1 },
    "widow|serrated": { name: "Thousand Cuts", desc: "+1 bleed and +12% critical chance.", bleed: 1, crit: 0.12 },
    "gravebreaker|bodkin": { name: "Can Opener", desc: "Ignores all armor and gains +25% stagger chance.", pierce: 1, stunChance: 0.25 },
    "cinderhorn|fireglyph": { name: "Wildfire", desc: "Burn deals +2 damage each turn and lasts an extra turn.", burnDmg: 2, burnTurns: 1 },
    "marrowbore|barbed": { name: "Meat Hook", desc: "+4 damage and half of hits root the target for one turn. Nothing roots twice in a row.", dmg: 4, rootOnHit: 1 },
    "thornwake|bluntskull": { name: "Deep Roots", desc: "Stun chance rises to 60% and roots for two turns.", stunSet: 0.60, stunTurns: 2 },
    "stormstitch|stormglass": { name: "Stormlash", desc: "+2 damage, +15% stun chance, +25% critical chance.", dmg: 2, stunChance: 0.15, crit: 0.25 },
    "gorewing|ribspreader": { name: "Butcher's Fan", desc: "Each arrow deals +4 damage and +1 bleed.", dmg: 4, bleed: 1 },
    "widow|barbed": { name: "Second Hook", desc: "+1 bleed and +10% critical chance. The second arrow still deals 70%.", bleed: 1, crit: 0.10 },
    "cinderhorn|serrated": { name: "Ember Saw", desc: "+1 bleed; burn deals +1 damage each turn.", bleed: 1, burnDmg: 1 },
    "thornwake|ribspreader": { name: "Garden Butcher", desc: "+3 damage and +1 bleed.", dmg: 3, bleed: 1 },
    "hollow|stormglass": { name: "Fair Weather", desc: "+2 damage and +8% critical chance.", dmg: 2, crit: 0.08 },
    "gravebreaker|ribspreader": { name: "Coffin Opener", desc: "+3 damage and +10% stagger chance.", dmg: 3, stunChance: 0.10 },
    "marrowbore|bodkin": { name: "Rib Needle", desc: "Pierces nearly all armor.", pierce: 0.95 }
  };

  var FEATS = {
    first_blood: { name: "First Blood", desc: "Win your first duel.", reward: 20 },
    skullsplit: { name: "Skullsplit", desc: "Kill an enemy with a headshot.", reward: 20 },
    perfect_pair: { name: "Perfect Pair", desc: "Win a duel with a named weapon combo equipped.", reward: 20 },
    bellbreaker: { name: "Bellbreaker", desc: "Defeat Abbot Vell in Bellwood.", reward: 20 },
    salt_and_ash: { name: "Salt and Ash", desc: "Defeat Canoness Ysolde on the Salt Road.", reward: 20 },
    unbroken: { name: "The Broken Saint", desc: "Defeat Saint Orrin in the Cradle of Ribs.", reward: 40 },
    side_hand: { name: "Side Hand", desc: "Clear any side quest.", reward: 20 },
    good_neighbor: { name: "Good Neighbor", desc: "Clear all nine side quests.", reward: 40 },
    armory: { name: "Full Quiver", desc: "Own all eight bows.", reward: 40 },
    wardrobe: { name: "Dressed for the Grave", desc: "Own all eight armors.", reward: 40 },
    pit_walker: { name: "Pit Walker", desc: "Clear wave 5 of the Bone Pit.", reward: 25 },
    pit_king: { name: "Pit King", desc: "Clear wave 10 of the Bone Pit.", reward: 40 },
    cycle_two: { name: "New Cycle", desc: "Begin a New Cycle+ after Book I.", reward: 25 },
    merciful: { name: "The Better Thing", desc: "Spare Hob the Kind. The canon choice.", reward: 20 },
    no_mercy: { name: "No Mercy", desc: "Finish Hob the Kind.", reward: 20 },
    longshot: { name: "Long Shot", desc: "Win a duel at 65 yards or more.", reward: 30 },
    phasebreaker: { name: "Phasebreaker", desc: "Kill a boss or mini-boss after its final phase.", reward: 30 }
  };

  var BOONS = [
    { id: "vitality", name: "Grave Vitality", desc: "+22 maximum health. Heal 22 now.", max: 4 },
    { id: "whetstone", name: "Whetstone", desc: "+4 damage on every arrow.", max: 4 },
    { id: "hawk", name: "Hawk's Patience", desc: "+12% critical chance.", max: 3 },
    { id: "carapace", name: "Carapace", desc: "+2 armor against every shot.", max: 3 },
    { id: "leech", name: "Red Leech", desc: "Heal 3 health every time an arrow hits.", max: 3 },
    { id: "kindling", name: "Kindling", desc: "Every hit adds a small burn (3 damage, 2 turns).", max: 2 },
    { id: "savage", name: "Savage Edge", desc: "Every hit adds +1 bleed stack.", max: 3 },
    { id: "fletcher", name: "Fletcher's Eye", desc: "Headshots deal +25% more damage.", max: 2 },
    { id: "ward", name: "Death's IOU", desc: "Survive one killing blow at 1 health (refreshes each wave).", max: 2 },
    { id: "secondwind", name: "Second Wind", desc: "Heal 8 more health after every wave.", max: 3 }
  ];

  var CHAPTERS = [
    {
      n: "I", title: "The Low Fens", sub: "Where the bow is found", arena: 0,
      blurb: "Marrow's Rest burned in a single night. The Pale Choir came for the old bow under the fletcher's forge, and they left no roof standing. Old Fenn, your master, put the Redquiver in your hands with his last breath. 'Six ribs. One wound. Feed it his name.' Then he died. The bow has not stopped humming since."
    },
    {
      n: "II", title: "Bellwood", sub: "The town that rings for the dead", arena: 1,
      blurb: "Bellwood hangs its dead from the trees and calls it a choir. The Choir owns every street, every bell, every loaf of bread. They are storing something under the abbey. You mean to take it back."
    },
    {
      n: "III", title: "The Salt Road", sub: "A pilgrim road paved with white", arena: 2,
      blurb: "The Salt Road is a pilgrim road, white with salt and bone. The Choir walks it on bleeding knees toward the Cradle. Everything on it belongs to Saint Orrin. Even the hanging men."
    },
    {
      n: "IV", title: "The Cradle of Ribs", sub: "Where the First Hart fell", arena: 3,
      blurb: "They say the First Hart fell here, and that the world's first death grew a cathedral around his bones. The Pale Choir has been waiting forty years for someone to bring the bow back."
    }
  ];

  function E(name, title, o) {
    o = o || {};
    return {
      name: name, title: title, hp: o.hp, dmg: o.dmg, armor: o.armor || 0, acc: o.acc || 0.8,
      volley: o.volley || 1, dodge: o.dodge || 0, bowStyle: o.bowStyle || "longbow",
      palette: o.palette || "ash", helm: o.helm || "hood", kind: o.kind || "archer",
      bleed: o.bleed || 0, burn: o.burn || null, stunChance: o.stunChance || 0,
      enrage: o.enrage || null, surrender: o.surrender || 0, trait: o.trait || "",
      boss: !!o.boss, mini: !!o.mini, range: o.range || 38, elev: o.elev || 0,
      behavior: o.behavior || "strafe", terrain: o.terrain || ""
    };
  }

  var STORY = [
    {
      id: "c1s1", idx: 0, chapter: 0, name: "Ashlin the Toll-Thief", role: "Fen-road robber", reward: 35,
      enemy: E("Ashlin the Toll-Thief", "Fen-road robber", { hp: 68, dmg: 8, armor: 0, acc: 0.76, dodge: 0.05, bowStyle: "shortbow", palette: "ash", helm: "hood", trait: "Quick hands", range: 30, terrain: "fen causeway" }),
      introTitle: "The Causeway",
      intro: [
        "Ashlin the Toll-Thief has set up on the only dry road out of the fens. He counts the refugees as they pass and takes what they carry.",
        "He sees the red quiver on your back and grins. 'That'll fetch a price.'"
      ],
      outroTitle: "First Blood",
      outro: [
        "The arrow takes Ashlin through the purse and the heart. The Redquiver hums a warm, pleased note, and the name Ashlin goes into it like water into sand.",
        "You remember him. The bow makes sure of that. You walk east toward Bellwood with one name in your quiver and no idea how many more it will ask for."
      ]
    },
    {
      id: "c1s2", idx: 1, chapter: 0, name: "Houndmaster Gren", role: "Choir houndmaster", reward: 45,
      enemy: E("Houndmaster Gren", "Choir houndmaster", { hp: 78, dmg: 9, armor: 1, acc: 0.79, bleed: 2, bowStyle: "longbow", palette: "red", helm: "hood", trait: "Bleeding arrows", range: 42, terrain: "open peat" }),
      introTitle: "The Cart",
      intro: [
        "A Choir houndmaster is dragging a cart of chained survivors toward Bellwood. He lets his dogs taste the blood on the wind.",
        "'Run,' he tells them, 'and see how far you get with that quiver.'"
      ],
      outroTitle: "The Hounds Scatter",
      outro: [
        "Gren falls in the peat. The hounds scatter into the reeds. One of the chained men points east, toward Bellwood, where the Great Bell is ringing.",
        "'They took the rest there,' he says. He does not ask your name. Neither do you."
      ]
    },
    {
      id: "c1s3", idx: 2, chapter: 0, name: "The Bell-Ringer", role: "Gate warden of Bellwood", reward: 65,
      enemy: E("The Bell-Ringer", "Gate warden of Bellwood", { hp: 123, dmg: 14, armor: 2, acc: 0.80, stunChance: 0.25, bowStyle: "heavy", palette: "bone", helm: "bell", trait: "Stunning toll", boss: true, range: 55, elev: 1, terrain: "bronze gate ledge" }),
      introTitle: "The Bronze Gate",
      intro: [
        "The Bellwood gate is barred, and the thing that guards it is almost too big to pass through the arch. Its helm is a bronze bell with a single slit.",
        "Every time it draws its bow, the sound makes your teeth ache. 'Pilgrims pay the toll,' it booms. 'Or they ring.'"
      ],
      outroTitle: "The Gate Opens",
      outro: [
        "The Bell-Ringer folds like a dropped church. Beyond the gate, Bellwood's streets shine wet and red under a hundred hanging bells.",
        "Somewhere in the town, a voice is singing a hymn you know from Marrow's Rest. The bow pulls you forward."
      ]
    },
    {
      id: "c2s4", idx: 3, chapter: 1, name: "Sister Hessa", role: "Choir scout", reward: 55,
      enemy: E("Sister Hessa", "Choir scout", { hp: 72, dmg: 10, armor: 0, acc: 0.84, dodge: 0.28, bowStyle: "shortbow", palette: "ash", helm: "nun", trait: "Evades 28% · falls back when hit", range: 62, elev: 1, behavior: "kiter", terrain: "Bellwood rooftop" }),
      introTitle: "Rooftop Welcome",
      intro: [
        "Sister Hessa watches you from a rooftop and drops to the cobbles without a sound. She is young, quick, and wearing a smile that does not reach her eyes.",
        "'The Abbot said a girl would come carrying his bow. He didn't say you'd be so small.'"
      ],
      outroTitle: "What the Abbot Knows",
      outro: [
        "Hessa dies looking surprised. The bow takes her name and her quickness, and for a moment the whole street seems to slow down with you.",
        "'The Abbot knows your name,' she had said. 'He has been waiting forty years for it.' You do not know what that means. The bells keep ringing."
      ]
    },
    {
      id: "c2s5", idx: 4, chapter: 1, name: "Tanner Cobb", role: "Bell-stripper", reward: 65,
      enemy: E("Tanner Cobb", "Bell-stripper", { hp: 88, dmg: 12, armor: 3, acc: 0.80, stunChance: 0.20, bowStyle: "heavy", palette: "bone", helm: "hood", trait: "Armor 3 · stagger · closes in", range: 26, behavior: "charger", terrain: "bell yard" }),
      introTitle: "The Bell-Stripper",
      intro: [
        "Tanner Cobb skins bells. That is what he calls it: walking the bell ropes with a knife, stripping bronze from the Choir's old towers.",
        "He has shoulders like a door and a crossbow he can barely lift. 'The Saint pays by the pound,' he says. 'You look like you'd weigh something.'"
      ],
      outroTitle: "A Crack in the Bell",
      outro: [
        "Tanner falls against the bell he was stripping. The sound rolls across Bellwood, long and low. Windows open. Doors close.",
        "Up at the abbey, a light comes on."
      ]
    },
    {
      id: "c2s6", idx: 5, chapter: 1, name: "The Pyre Twins", role: "Choir burners", reward: 75,
      enemy: E("The Pyre Twins", "Two bodies, one name", { hp: 84, dmg: 8, armor: 1, acc: 0.76, volley: 2, dodge: 0.08, burn: { turns: 2, dmg: 4 }, bowStyle: "flame", palette: "red", helm: "twins", trait: "Volley ×2 · burn · mini-boss", mini: true, range: 48, terrain: "burning square" }),
      introTitle: "Two Bodies, One Name",
      intro: [
        "They are waiting in the square, two hooded figures with one name between them. When one draws, the other nocks. When one laughs, the other finishes the laugh.",
        "'The Abbot wants you warm,' says Ilse. 'He wants you soft,' says Iven. 'He wants you ash,' they decide together."
      ],
      outroTitle: "Ashes in the Square",
      outro: [
        "Two bodies, one name. The bow eats it all the same. In the ashes of the square, one of their masks is still smiling.",
        "You leave it there."
      ]
    },
    {
      id: "c2s7", idx: 6, chapter: 1, name: "Abbot Vell the Bellspeaker", role: "Master of Bellwood", reward: 110,
      enemy: E("Abbot Vell the Bellspeaker", "Master of Bellwood", { hp: 177, dmg: 14, armor: 3, acc: 0.82, volley: 1, bowStyle: "heavy", palette: "gold", helm: "mitre", trait: "Armor 3 · enrages", boss: true, range: 58, elev: 1, terrain: "abbey steps", enrage: { at: 0.45, volley: 2, dmg: 2, text: "The Great Bell Tolls" } }),
      introTitle: "Under the Great Bell",
      intro: [
        "Abbot Vell waits beneath the Great Bell, a huge old man in robes stiff with silver thread. He holds up one hand and the bell above him falls silent.",
        "'I was there when Fenn took the bow from the Saint,' he says. 'He put it down. He hid it. He grew old, like a coward. And now he sends a child to finish what he would not.'",
        "He draws a bow carved from a coffin lid. 'You are not a hunter, girl. You are a courier. I will take you to the Saint in pieces.'"
      ],
      outroTitle: "The Letter",
      outro: [
        "Vell dies with his eyes on the bell. The Great Bell swings once, cracked from lip to crown. Under the abbey you find a map: the Salt Road, and the Cradle of Ribs beyond it.",
        "On Vell's desk, a letter in a dry, careful hand: 'Bring me the bow when it is ripe. I have waited forty years. I can wait a little longer. — Orrin.' The bow whispers: 'He is afraid of you.' You leave the bell ringing behind you."
      ]
    },
    {
      id: "c3s8", idx: 7, chapter: 2, name: "Gallowsworn", role: "Keeper of the salt gallows", reward: 85,
      enemy: E("Gallowsworn", "Keeper of the salt gallows", { hp: 102, dmg: 13, armor: 4, acc: 0.79, stunChance: 0.30, bowStyle: "heavy", palette: "bone", helm: "skull", trait: "Armor 4 · stagger", range: 38, terrain: "salt gallows" }),
      introTitle: "The Keeper of Gallows",
      intro: [
        "Every mile of the Salt Road has a gallows, and every gallows has a keeper. This one wears ribs over his coat and carries a crossbow built from a coffin.",
        "'Pilgrims walk,' says Gallowsworn. 'Birds hang.'"
      ],
      outroTitle: "The Crows Keep Away",
      outro: [
        "He hangs from his own gallows with a broken neck and a clean hole through his prayer book. The crows do not come near it.",
        "They know a rival when they see one."
      ]
    },
    {
      id: "c3s9", idx: 8, chapter: 2, name: "Sister Morrow", role: "Poisoner of wells", reward: 95,
      enemy: E("Sister Morrow", "Poisoner of wells", { hp: 112, dmg: 10, armor: 1, acc: 0.83, dodge: 0.18, bleed: 3, bowStyle: "shortbow", palette: "teal", helm: "nun", trait: "Bleeding arrows · evades 18% · falls back", range: 66, behavior: "kiter", terrain: "well at mile nine" }),
      introTitle: "The Well at Mile Nine",
      intro: [
        "Sister Morrow is kneeling at the well when you find her, pouring something dark from a clay jar. The well water turns the color of old meat.",
        "'The Saint says sorrow makes the soul tender,' she says. 'I am only helping everyone along.' Her wrists are wrapped in barbed string."
      ],
      outroTitle: "Clear Water",
      outro: [
        "Morrow dies with her hands in the well. The water runs clear again by morning. In her sleeve you find a list of wells, and one name circled: Cradle Gate."
      ]
    },
    {
      id: "c3s10", idx: 9, chapter: 2, name: "The Silent Choir", role: "Three bells without faces", reward: 105,
      enemy: E("The Silent Choir", "Three bells without faces", { hp: 120, dmg: 7, armor: 2, acc: 0.71, volley: 3, stunChance: 0.15, bowStyle: "scatter", palette: "ash", helm: "veil", trait: "Volley ×3 · stagger · mini-boss", mini: true, range: 52, terrain: "narrow salt road" }),
      introTitle: "Where the Road Narrows",
      intro: [
        "They stand across the road where it narrows between two salt cliffs. Three hooded figures. Three drawn bows. They do not speak. They do not need to.",
        "The arrows come before you have finished drawing breath."
      ],
      outroTitle: "Three Small Bells",
      outro: [
        "When the last of them falls, the others come apart like wet paper. Under their veils there are no faces. Only three bronze bells, smaller than your thumb, each with a name scratched into the rim.",
        "The bow eats them anyway."
      ]
    },
    {
      id: "c3s11", idx: 10, chapter: 2, name: "Canoness Ysolde", role: "Keeper of the Cradle Gate", reward: 140,
      enemy: E("Canoness Ysolde", "Keeper of the Cradle Gate", { hp: 160, dmg: 13, armor: 4, acc: 0.83, volley: 2, dodge: 0.05, burn: { turns: 2, dmg: 4 }, bowStyle: "longbow", palette: "gold", helm: "nun", trait: "Volley ×2 · armor 4 · enrages", boss: true, range: 72, elev: 1, terrain: "Cradle Gate wall", enrage: { at: 0.50, dmg: 3, armor: -2, text: "Choir of One" } }),
      introTitle: "The Woman Who Never Missed",
      intro: [
        "Canoness Ysolde holds the Cradle Gate with a key around her neck and a smile like a drawn blade. She does not raise her bow until you are close enough to see the scars on her knuckles.",
        "'The Saint told me the bow would come wearing a girl,' she says. 'He did not say the girl would be so loud.' She steps over the bodies of her own soldiers. 'I am Ysolde. I have never missed. Let us see what you are made of.'"
      ],
      outroTitle: "The Gate and the Key",
      outro: [
        "Ysolde dies on her feet and falls in one piece, which is more than she gave anyone else. The key is warm in your hand.",
        "Above the gate, the Cradle of Ribs rises out of the fog like a hand opening. The bow says, 'Almost home.' You do not like that it says 'home.'"
      ]
    },
    {
      id: "c4s12", idx: 11, chapter: 3, name: "Ribwarden Otho", role: "Guardian of the Cradle Gate", reward: 120,
      enemy: E("Ribwarden Otho", "Guardian of the Cradle Gate", { hp: 160, dmg: 14, armor: 5, acc: 0.80, stunChance: 0.35, bowStyle: "ballista", palette: "bone", helm: "skull", trait: "Armor 5 · crushing shots · closes in", range: 36, behavior: "charger", terrain: "Cradle Gate" }),
      introTitle: "Another One",
      intro: [
        "The gate of the Cradle is carved with six ribs and a hart with no heart. Ribwarden Otho guards it, a mountain of bone-plate with a crossbow the size of a small tree.",
        "He looks at the Redquiver, then at you, and something like grief moves across his face. 'Another one,' he says. 'He always sends another one.'"
      ],
      outroTitle: "The Gate Swings Open",
      outro: [
        "Otho kneels before he falls. The gate swings open at the touch of Ysolde's key.",
        "Inside, candles burn in their thousands, and the walls breathe."
      ]
    },
    {
      id: "c4s13", idx: 12, chapter: 3, name: "The Unbroken's Echo", role: "Every bearer the bow ate", reward: 135,
      enemy: E("The Unbroken's Echo", "Every bearer the bow ate", { hp: 165, dmg: 15, armor: 3, acc: 0.85, volley: 2, dodge: 0.12, bowStyle: "longbow", palette: "ghost", helm: "hood", trait: "Volley ×2 · evades 12% · mini-boss", mini: true, range: 60, elev: 1, terrain: "nave gallery" }),
      introTitle: "The Nave of Shadows",
      intro: [
        "In the nave of the Cradle, the shadows step forward. They wear faces you almost know: a toll-thief, a houndmaster, a nun with poison on her hands. Their eyes are empty. Their bows are the same bow.",
        "'We were you,' the bow says, in a hundred voices. 'We were all you. Put it down.' You draw anyway."
      ],
      outroTitle: "A Thousand Names",
      outro: [
        "The echo comes apart into a thousand names. For a moment you hear every one of them, and then the bow eats the sound.",
        "You are alone under the ribs. Ahead, a door of red light. Behind it, someone is humming the hymn from Marrow's Rest."
      ]
    },
    {
      id: "c4s14", idx: 13, chapter: 3, name: "Saint Orrin the Unbroken", role: "The last hand that put it down", reward: 200,
      enemy: E("Saint Orrin the Unbroken", "The last hand that put it down", { hp: 235, dmg: 16, armor: 4, acc: 0.84, volley: 1, dodge: 0.05, burn: { turns: 2, dmg: 5 }, bowStyle: "heavy", palette: "gold", helm: "antler", trait: "Volley ×2 when broken", boss: true, range: 68, elev: 1, terrain: "throne of vertebrae", enrage: { at: 0.50, dmg: 4, volley: 2, armor: -1, text: "The Rib Breaks" } }),
      introTitle: "The Man with the Open Chest",
      intro: [
        "He sits on a throne of vertebrae beneath the ribs of the dead god. His chest is open to the air, and where his heart should be there is a cage of bone around a single rib, dark with age.",
        "He looks like a grandfather. That is the worst part. 'Wren,' he says gently. 'Fenn named you well. A small bird for a small job.'",
        "He rises, and the Cradle rises with him. 'I was where you are. I put the bow down. It is the only thing I have ever regretted, and the only thing I have never been sorry for. Bring me the last line, girl. Or become another voice in the dark.'"
      ],
      outroTitle: "Five Left",
      outro: [
        "Orrin falls in four pieces, and each piece keeps moving. The bow drinks him down to the last drop. At the end he smiles and says, 'There you are.'",
        "When it is done, the Rib of Dusk is in your hand, warm as a coal. The Cradle shudders. A thousand candles go out. And in the dark, five other lights open their eyes: one in the drowning south, one in the glass east, one in the crowned north, one under the old city, and one inside the bow itself.",
        "'Five left,' says the Redquiver. 'Five, and then the Hart.'"
      ]
    }
  ];

  var FINALE = {
    kicker: "Book I Complete",
    title: "The Hollow Oath",
    body: [
      "Saint Orrin is dead. The Cradle of Ribs is quiet. In your hand, the Rib of Dusk beats like a second heart. The bow has eaten his name, but not his last words: 'There you are.'",
      "You leave the Cradle before dawn. You do not look back. You are Wren, last of the Fletchers. You are the Redquiver. And the Hart is still dreaming."
    ],
    next: "The story continues in four more books. The first cycle is finished. New Cycle+ waits in the Hunt tab, and the Bone Pit never closes.",
    tease: "Five ribs remain. The Salt Crown. The Glass Legion. The Hollow Crown. The Last Mercy."
  };

  var QUESTS = [
    {
      id: "q1", name: "The Locket", kicker: "Side Quest · The Low Fens", npc: "Maud, a gravedigger's daughter",
      after: "c1s2", arena: 0, reward: { marks: 60, armor: "mistcloak" },
      brief: [
        "Maud's father digs graves in Marrow's Rest. When the Choir came, a robber called Picktooth went into the barrow under the chapel and took the only thing her mother left her.",
        "She wants the locket back. She does not care what happens to Picktooth."
      ],
      enemy: E("Picktooth", "Barrow robber", { hp: 72, dmg: 9, armor: 0, acc: 0.78, dodge: 0.24, bowStyle: "shortbow", palette: "ash", helm: "hood", trait: "Evades 24% · falls back when hit", range: 44, behavior: "kiter", terrain: "barrow mouth" }),
      outroTitle: "The Locket",
      outro: [
        "Picktooth dies among the bones he came to steal. The locket is in his teeth, of all places.",
        "Maud puts it on with steady hands and gives you a grey cloak from her mother's chest. 'It came from the drowned south,' she says. 'It knows how to hide.'"
      ]
    },
    {
      id: "q2", name: "The Miller's Rat", kicker: "Side Quest · The Low Fens", npc: "Ospry, the miller",
      after: "c1s3", arena: 0, reward: { marks: 50, relic: "hare" },
      brief: [
        "The mill at Marrow's Rest still turns, though nobody lives there now. Something the size of a dog has moved into the grain store. It took two fingers off the miller's boy before they drove it in.",
        "Ospry wants it dead. He cannot pay much."
      ],
      enemy: E("Gnash, the Mill Rat", "Big enough to ride. Angry enough to try.", { hp: 68, dmg: 8, armor: 0, acc: 0.82, dodge: 0.30, kind: "rat", bowStyle: "shortbow", palette: "ash", trait: "Fast · evades 30% · charges", range: 24, behavior: "charger", terrain: "grain store" }),
      outroTitle: "Lucky",
      outro: [
        "Gnash dies with its teeth in your boot. Under the mill wheel you find a black hen's nest and a hare's foot, dried hard as a promise.",
        "Ospry's boy grins when you give it to him. 'Lucky,' he says, holding up his bandaged hand."
      ]
    },
    {
      id: "q3", name: "The Widow's Errand", kicker: "Side Quest · Bellwood", npc: "Widow Seline",
      after: "c2s4", arena: 1, choice: true,
      reward: { marks: 40, relic: "charcoal", feat: "merciful" },
      killReward: { marks: 90, armor: "emberweave", feat: "no_mercy" },
      brief: [
        "A woman in a grey shawl stops you in Bellwood and presses a silver coin into your hand. Her husband, Hob, deserted the Choir after the burning of Marrow's Rest. She says he came back wrong. He keeps a bow in the chapel ruin and lights candles for the dead.",
        "'He is a monster now,' she says. 'End him before he hurts someone.'"
      ],
      enemy: E("Hob the Kind", "Choir deserter", { hp: 108, dmg: 10, armor: 0, acc: 0.84, dodge: 0.10, burn: { turns: 2, dmg: 4 }, bowStyle: "flame", palette: "red", helm: "hood", trait: "Burn arrows · will surrender", range: 36, terrain: "burnt chapel", surrender: 0.40 }),
      outroTitle: "The Kindest Lie",
      outro: [
        "You lower the bow. Hob lowers his. The children come back one by one and stand behind him.",
        "He gives you a lump of charcoal from the chapel stove. 'For your name,' he says. 'So you don't forget it.' You tell the widow he is dead. It is the kindest lie you have ever told."
      ],
      killOutroTitle: "The Letter",
      killOutro: [
        "You finish it. The children scatter into the reeds. On Hob's body you find a charcoal stick wrapped in oilcloth and a letter to his wife that begins, 'I am sorry.'",
        "You take the coal anyway. The bow eats his name, but not the letter."
      ]
    },
    {
      id: "q4", name: "The Salt Widow", kicker: "Side Quest · The Salt Road", npc: "Captain Rale, salt smuggler",
      after: "c3s8", arena: 2, reward: { marks: 100, armor: "thornhide" },
      brief: [
        "A salt smuggler's cart went into the marsh at dusk. The horses came back. The driver did not. Something has been circling the wreck ever since, wearing a hide like wet leather.",
        "Captain Rale will pay for its death and let you keep whatever is left of it."
      ],
      enemy: E("The Brinehound", "Something from the salt marsh", { hp: 112, dmg: 11, armor: 2, acc: 0.82, dodge: 0.25, bleed: 3, kind: "hound", bowStyle: "longbow", palette: "teal", trait: "Bleeds 3 · evades 25% · mini-boss · charges", mini: true, range: 30, behavior: "charger", terrain: "salt marsh" }),
      outroTitle: "A Coat of Spines",
      outro: [
        "The Brinehound dies with salt crusting its teeth. Its hide is tougher than it looks and lined with black spines.",
        "You make a coat of it. It fits like something that was always waiting for you."
      ]
    },
    {
      id: "q5", name: "The Anvil Debt", kicker: "Side Quest · The Salt Road", npc: "Brann, a blacksmith",
      after: "c3s10", arena: 2, reward: { marks: 80, bow: "marrowbore" },
      brief: [
        "Brann the smith has not lit his forge in a year. The Choir took his daughter Tessa to ring bells at the Cradle. She died there. They sent back her silver hands in a box, then took them again for the Choir's forge.",
        "'I do not want revenge,' Brann says. 'I want her hands back. I will give you my best work if you bring them.'"
      ],
      enemy: E("Forge-Priest Kell", "Keeper of the Choir's forge", { hp: 125, dmg: 13, armor: 4, acc: 0.81, burn: { turns: 2, dmg: 4 }, bowStyle: "heavy", palette: "red", helm: "hood", trait: "Armor 4 · burn", range: 40, terrain: "Choir forge" }),
      outroTitle: "What Waited in the Back Room",
      outro: [
        "Forge-Priest Kell dies with the silver hands in his fire. They are cool when you pull them out, and they fit together like a prayer.",
        "Brann weeps once, puts them in the box, and gives you a bow he swears he did not make. 'It was hanging in the back room when I woke up,' he says. 'It has been waiting for a hand like yours.'"
      ]
    },
    {
      id: "q6", name: "The Grave of Names", kicker: "Side Quest · The Cradle", npc: "Sister Aline, keeper of the parish register",
      after: "c4s12", arena: 3, reward: { marks: 160, armor: "gravewarden" },
      brief: [
        "The parish register of Marrow's Rest is the only list of everyone the Choir killed. A Choir scribe named Mallow has carried it to the Cradle to burn it on the altar.",
        "'If their names go into the fire, they go into the bow,' he says. 'The Saint taught me that.' Stop him before the page turns."
      ],
      enemy: E("Scribe Mallow", "Burner of the parish register", { hp: 135, dmg: 12, armor: 2, acc: 0.86, dodge: 0.25, stunChance: 0.20, bowStyle: "longbow", palette: "ash", helm: "veil", trait: "Evades 25% · stagger · falls back", range: 64, behavior: "kiter", terrain: "altar steps" }),
      outroTitle: "Wren, of Marrow's Rest",
      outro: [
        "Mallow dies reaching for the altar flame. You pull the register from the fire with bare hands. Most of the pages survive.",
        "Your own name is on the first line, written by Fenn in a careful hand: Wren, of Marrow's Rest. You wear the outer watch's carapace home."
      ]
    },
    {
      id: "q7", name: "The Drowned Bell", kicker: "Side Quest · Bellwood", npc: "Petra, bell-founder's widow",
      after: "c2s7", arena: 1, reward: { marks: 120, armor: "saltglass" },
      brief: [
        "Petra's husband cast Bellwood's smallest bell and hid a scale-coat inside it before the Choir took the foundry. Her son Joss now wears a Choir hood and guards the flooded pit where the bell sank.",
        "'Bring me the coat, not his body,' Petra says. 'But if he shoots first, Wren, you shoot truer.'"
      ],
      enemy: E("Joss the Bell-Guard", "A son in a borrowed hood", { hp: 118, dmg: 12, armor: 2, acc: 0.82, dodge: 0.16, stunChance: 0.18, bowStyle: "heavy", palette: "bone", helm: "bell", trait: "Evades 16% · stagger", range: 50, elev: 1, terrain: "foundry rail" }),
      outroTitle: "The Bell Gives It Back",
      outro: [
        "Joss folds over the foundry rail with the bell rope in his teeth. The drowned bell rolls, and the salt-glass coat slides out like a shed skin.",
        "Petra touches one scale and does not ask how he died. Some mercies are only silence, delivered on time."
      ]
    },
    {
      id: "q8", name: "The Heart in the Bell", kicker: "Side Quest · The Salt Road", npc: "Old Tam, a deaf pilgrim",
      after: "c3s11", arena: 2, reward: { marks: 140, relic: "bellheart" },
      brief: [
        "Old Tam cannot hear bells, which is why he is alive. He followed a heartbeat under the Salt Road to a buried shrine where the Choir's surgeon, Vex, keeps hearts beating inside hand-bells.",
        "'Mine is in there,' Tam signs. 'It has been ringing without me for nine years. I would like it back before the road takes the rest.'"
      ],
      enemy: E("Vex the Bell-Surgeon", "Keeper of borrowed hearts", { hp: 142, dmg: 13, armor: 2, acc: 0.85, dodge: 0.14, bleed: 2, bowStyle: "shortbow", palette: "red", helm: "veil", trait: "Bleeding arrows · evades 14%", range: 58, terrain: "buried shrine" }),
      outroTitle: "A Heart, Returned",
      outro: [
        "Vex dies with both hands inside an open ribcage, still trying to finish the stitch. The little bells stop one by one, like a choir losing its nerve.",
        "Tam holds his heart-bell to his chest and smiles at a sound only he can feel. He presses it into your palm. 'Yours rings earlier,' he signs."
      ]
    },
    {
      id: "q9", name: "The Faceless Coat", kicker: "Side Quest · The Cradle", npc: "Sister Aline, keeper of the parish register",
      after: "c4s13", arena: 3, reward: { marks: 180, armor: "choirshroud" },
      brief: [
        "One of the Silent Choir survived you. It has no face, no name the register can hold, and it has been wearing the coats of the dead to walk past the Cradle watch.",
        "Aline inks a blank line in the register. 'Kill it before Orrin,' she says. 'Whatever it is, it is learning your shape.'"
      ],
      enemy: E("The Faceless Coat", "It is learning your shape", { hp: 168, dmg: 15, armor: 3, acc: 0.86, dodge: 0.22, volley: 2, bowStyle: "scatter", palette: "ghost", helm: "veil", trait: "Volley ×2 · evades 22% · mini-boss", mini: true, range: 70, elev: 1, terrain: "Cradle watch-post" }),
      outroTitle: "The Blank Line",
      outro: [
        "The coat collapses empty, sleeves still reaching for a bow that is no longer there. Inside the lining, stitched in red thread, is a shape almost like your name.",
        "Aline burns that lining and gives you the rest. 'Wear it against Orrin,' she says. 'Let him aim at the wrong Wren.'"
      ]
    }
  ];

  var PIT_TEMPLATES = [
    { key: "duelist", name: "Pit Duelist", kind: "archer", baseHp: 48, baseDmg: 9, armor: 0, acc: 0.78, dodge: 0.08, volley: 1, bowStyle: "longbow", palette: "ash", helm: "hood", trait: "Quick hands", range: 38, behavior: "strafe", terrain: "pit floor" },
    { key: "pyre", name: "Cinder Nun", kind: "archer", baseHp: 46, baseDmg: 8, armor: 1, acc: 0.78, dodge: 0.05, volley: 1, burn: { turns: 2, dmg: 4 }, bowStyle: "flame", palette: "red", helm: "nun", trait: "Burn arrows", range: 48, behavior: "strafe", terrain: "pit gallery" },
    { key: "bell", name: "Bell-Eaten Knight", kind: "archer", baseHp: 58, baseDmg: 10, armor: 2, acc: 0.78, dodge: 0, volley: 1, stunChance: 0.22, bowStyle: "heavy", palette: "bone", helm: "bell", trait: "Staggering toll · closes in", range: 30, behavior: "charger", terrain: "pit floor" },
    { key: "mist", name: "Fen Revenant", kind: "archer", baseHp: 50, baseDmg: 9, armor: 0, acc: 0.80, dodge: 0.24, volley: 1, bleed: 2, bowStyle: "shortbow", palette: "teal", helm: "hood", trait: "Evades 24% · bleed · falls back", range: 60, behavior: "kiter", terrain: "mist ledge" },
    { key: "scatter", name: "The Unnamed Three", kind: "archer", baseHp: 52, baseDmg: 6, armor: 1, acc: 0.70, dodge: 0, volley: 3, bowStyle: "scatter", palette: "ash", helm: "veil", trait: "Volley ×3", range: 52, behavior: "strafe", terrain: "pit floor" },
    { key: "storm", name: "Glass Exile", kind: "archer", baseHp: 54, baseDmg: 10, armor: 1, acc: 0.80, dodge: 0.12, volley: 1, stunChance: 0.20, bowStyle: "storm", palette: "ghost", helm: "crown", trait: "Evades 12% · stagger", range: 66, elev: 1, behavior: "strafe", terrain: "glass perch" },
    { key: "rat", name: "Pit Gnawer", kind: "rat", baseHp: 44, baseDmg: 8, armor: 0, acc: 0.82, dodge: 0.25, volley: 1, bowStyle: "shortbow", palette: "ash", helm: "hood", trait: "Fast · evades 25% · charges", range: 24, behavior: "charger", terrain: "pit floor" },
    { key: "hound", name: "Barrow Hound", kind: "hound", baseHp: 56, baseDmg: 10, armor: 1, acc: 0.82, dodge: 0.18, volley: 1, bleed: 3, bowStyle: "longbow", palette: "teal", helm: "hood", trait: "Bleeds 3 · evades 18% · charges", range: 28, behavior: "charger", terrain: "pit floor" }
  ];

  var ARCHIVE = {
    books: [
      {
        num: "I", title: "The Hollow Oath", status: "Playable now",
        logline: "A burned fletcher's apprentice takes up a bow that eats the names of the dead.",
        beats: [
          "The Pale Choir burns Marrow's Rest to take the Redquiver. Old Fenn, the guild's last master, dies pressing the bow into Wren's hands. His last words: 'Six ribs. One wound. Feed it his name.'",
          "Wren crosses the Low Fens, kills Ashlin the Toll-Thief and Houndmaster Gren, and breaks the Bell-Ringer at the gate of Bellwood.",
          "In Bellwood she kills Sister Hessa, Tanner Cobb, the Pyre Twins, and at last Abbot Vell, who confirms the Choir has waited forty years for the bow to return.",
          "On the Salt Road she kills Gallowsworn, Sister Morrow, the Silent Choir, and Canoness Ysolde, taking the key to the Cradle of Ribs.",
          "Inside the Cradle she kills Ribwarden Otho and the Unbroken's Echo, every name the bow ever ate wearing a stolen face.",
          "Wren kills Saint Orrin the Unbroken and takes the Rib of Dusk from the cage in his chest. The bow drinks the Cradle dry. Five other lights open their eyes across Illmere."
        ],
        ending: "Wren leaves the Cradle at dawn with one rib and five names still owed. She does not look back.",
        trueNotes: "Canon assumes Wren cleared all nine side quests and spared Hob the Kind. Killing Hob is a game branch and is not canon."
      },
      {
        num: "II", title: "The Salt Crown", status: "Book II · planned",
        logline: "The bow goes to sea for the Rib of Tide, and Wren learns what a name is worth.",
        beats: [
          "Weeks after the Cradle, Wren and Tobin, a young Ferryman from the Salt Road, sail south with Captain Rale to Cor Vane, the Drowned Isle. Queen Maris the Tidebound holds the Rib of Tide and drowns villages to keep them 'safe forever'.",
          "Wren hunts Maris through floating courts, tidal gallows and the sunken choir nave. The bow begins eating pieces of Wren's own name: strangers cannot hold it in their heads.",
          "Tobin's sister Nell was lost to the bow's hunger in Book I's aftermath. Maris offers to give Nell back through the Rib of Tide, but the price is another living name.",
          "Wren refuses. Maris dies and the tides fall. Tobin is saved, but he can no longer remember Wren's face. The bow has taken that instead.",
          "A black ship from Qar Vesh arrives with an invitation sealed in glass, addressed to 'the Bearer of the Last Mercy'."
        ],
        ending: "Two ribs recovered. Wren's name is fraying at the edges. Tobin sails east beside a woman he trusts and cannot picture.",
        newStuff: "Tidal duels on moving water, wave timing, harpoon bows and chain-shot weapons, a companion who can steady or distract, and a ship's crew to upgrade."
      },
      {
        num: "III", title: "The Glass Legion", status: "Book III · planned",
        logline: "In the glass desert, the truth cuts deeper than any arrow.",
        beats: [
          "Wren and Tobin enter Qar Vesh, the Glass Empire, where Emperor Suleth IX wears the Rib of Glass in a mask of a thousand faces. It shows every soldier the worst truth about themselves, and they fight because they already believe they are dead.",
          "Wren joins the Cracked, desert rebels who cover their mirrors. Tobin teaches them to shoot. Wren learns to command a small band, not just her own bow.",
          "Each face of Suleth's mask reveals a different lie. Wren breaks the mask and kills the man beneath. The Rib of Glass shows her the making of the Redquiver: Sevra the first bearer, and Mother Quill, who shaped the bow at her side and still lives, hidden in the far north.",
          "Tobin is cut by glass and begins to die. Wren uses the Rib of Glass to find the one wound that matters. To keep him alive she lets the bow eat her memory of Fenn's face.",
          "The Choir remnant in the north crowns a child with the Rib of Crowns. Wren and Tobin turn north through the snow."
        ],
        ending: "Three ribs recovered. Tobin lives. Wren remembers Fenn's lessons and not his face. She can still hear his voice, and that frightens her more than forgetting it would.",
        newStuff: "Squad commands and morale, glass masks that reveal enemy weaknesses, truth-duels, twin-bow stances, and playable rebel allies."
      },
      {
        num: "IV", title: "The Hollow Crown", status: "Book IV · planned",
        logline: "A stolen crown, a frozen god, and the line that was never spoken aloud.",
        beats: [
          "Nordheim is buried under snow and a boy king. Osric, eleven years old, wears the Rib of Crowns; while he wears it, no one in the realm can disobey him. Regent Hulde rules through his silence and wants him dead so the crown passes to her.",
          "Wren and Tobin join Osric's frozen court. Each choice at court is a duel of wills. Wren learns that the Child King is not a monster: he is a prisoner who cannot say no.",
          "Beneath the ice chapel, Wren finds Mother Quill, alive since the First Mercy and bound to the Rib of Ash. Quill refuses to help until Wren beats her in a duel of ash and grief.",
          "Wren and Tobin break the Rib of Crowns without killing Osric. The boy is freed. Hulde is executed by her own court. Quill gives Wren the Rib of Ash and speaks the seventh line of the Hollow Oath: 'And when the last name is eaten, the bow must eat its bearer.'",
          "Five ribs scream in Wren's quiver. The Redquiver splits down its spine. The First Wound opens in the northern sky and Ossivar's dream begins to wake. Quill stays to hold the ice chapel closed; she gives them one night to run."
        ],
        ending: "Five ribs recovered. The bow is breaking apart. Tobin takes four ribs and Wren keeps Dusk as they ride for the First Wound.",
        newStuff: "A war camp with skirmishes, winter survival, court trials with real consequences, playable Tobin chapters, and frost-forged bows."
      },
      {
        num: "V", title: "The Last Mercy", status: "Book V · planned",
        logline: "The first hunt ends where it began: with a bow, a hand, and a god who is dreaming.",
        beats: [
          "The First Wound hangs open in the sky. The dead do not stay dead. Wounds do not close. Time folds back on itself. Wren, Tobin, Hob the Kind, Osric, Maud and the ghost of the man Orrin used to be climb toward the red crack in the world.",
          "Wren and Tobin fight as two bearers, one carrying the bow and one carrying the ribs. Old allies from every book return: the orphans of Bellwood, the Cracked of Qar Vesh, the ferrymen of Cor Vane, and the dead whose names the bow kept.",
          "Inside the Wound they find Ossivar's waking dream. It is not a monster. It is a tired god who does not know he is hurting anyone. Orrin's ghost asks Wren to do what he was too afraid to do.",
          "The bow offers three mercies. Wake the Hart and end death forever. Take the bow's place and hold the Wound shut forever. Or fire the five ribs into the Redquiver itself and let the Last Mercy die.",
          "Wren chooses the third. She lays the Rib of Mercy in the bow like an arrow, draws every name it ever ate, and shoots the Redquiver through its own heart. The bow dies. The names come back. Ossivar finally sleeps."
        ],
        ending: "Wren wakes on the road to Marrow's Rest with no bow, no curse and her own name. Nell remembers Tobin. Fenn's face is on a gravestone. The village rebuilds. A fletcher hangs a plain yew bow over her door. The cycle is finished, but the world is wide, and there is always another apprentice.",
        newStuff: "A two-bearer combat system, the full arsenal from all four books, revisits to every region, and a final choice that closes the cycle."
      }
    ],
    oath: {
      title: "The Seven Lines of the Hollow Oath",
      lines: [
        "Six ribs were scattered when the Hart fell.",
        "Carry them to the First Wound.",
        "Feed the bow the name of the Hart.",
        "No name is wasted. What it eats, it keeps.",
        "The hand that holds the bow at the bearer's death is the next bearer.",
        "A bearer may not lay the bow down while breath remains.",
        "And when the last name is eaten, the bow must eat its bearer."
      ],
      note: "The bow speaks only the first three lines aloud. Bearers learn lines four and five from its hunger. Fenn and Orrin both knew line six. Mother Quill reveals line seven in Book IV. In Book I, Wren has only begun to suspect it."
    },
    world: {
      title: "Illmere and the First Death",
      sections: [
        { h: "The Dream Before Time", p: "Before the first death, Ossivar the First Hart dreamed the world. People were his dreams. They did not die, could not rest, and could not forget. The old stories say the dream became a plague: no end, no relief, no morning that was truly new." },
        { h: "The First Mercy", p: "Sevra, first of the Fletchers, asked Mother Quill to shape a bow from Ossivar's antler. With it she shot the Hart through the heart. That was the first death. Time began. Ossivar's six ribs scattered across Illmere, and the bow became the Redquiver, called Vharun in Old Ossric: the Last Mercy." },
        { h: "Names", p: "The Redquiver eats the name of everyone it kills. The world forgets them; only the bearer remembers. What the bow eats, it keeps. This is why its magic grows and why the Hollow Oath is a debt no bearer has ever paid." },
        { h: "The Six Ribs", p: "Dusk, Tide, Glass, Crowns, Ash and Mercy. Dusk is in Orrin's chest in Book I. Tide lies in drowned Cor Vane. Glass is masked in Qar Vesh. Crowns is worn by the Child King of Nordheim. Ash is bound to Mother Quill beneath the ice chapel. Mercy is hidden inside the Redquiver itself." },
        { h: "The Pale Choir", p: "Founded by Corvane after he became Saint Orrin the Unbroken. The Choir hangs bells to drown out the names of the dead, collects ribs, and teaches that the First Death was a mistake. Its soldiers believe the Hart's waking will end all pain. Most of them have never been told what it will also end." },
        { h: "The Fletcher's Guild", p: "Fletchers made arrows for the first hunters and guarded the Redquiver between bearers. After Fenn hid the bow at Marrow's Rest, the guild became a small village craft. The Choir burned the guild to ashes in the first hour of Book I." },
        { h: "The Lands", p: "The Low Fens and Bellwood lie in the Choir's heartland. The Salt Road runs from Bellwood to the Cradle of Ribs. South across the sea lies Cor Vane. East lies the glass desert of Qar Vesh. North lies frozen Nordheim. At the center of everything is the First Wound." },
        { h: "What Is Locked", p: "The Canon locks people, places, dates, deaths, the nature of the bow, and the endings of Books I to V. The player's loadout, side-quest order and New Cycle choices are not locked. The true history of the side quests is: all nine were cleared, and Hob the Kind was spared." }
      ]
    },
    people: [
      { name: "Wren of Marrow's Rest", role: "The bearer of the Redquiver", p: "Nineteen, last apprentice of the Fletcher's Guild. Sharp, quiet, practical. She begins wanting revenge for Marrow's Rest and ends wanting no one else to carry the bow's debt. She is the first bearer to fire its last shot at itself." },
      { name: "The Redquiver", role: "Vharun, the Last Mercy", p: "A living bow made from Ossivar's antler and wound with Sevra's heart-thread. It is not a devil and not a friend. It is a mercy that has grown hungry. It wears the shapes of weapons and arrows whose names it has eaten. It calls Wren 'Little Hand' and 'Fletcher'." },
      { name: "Old Fenn", role: "Guildmaster of Marrow's Rest", p: "The bearer before Wren. Forty years ago he shot Corvane through the heart and took the bow, then refused the final shot. He hid the bow, raised apprentices, and grew old while the bow stayed bound to him. He dies at Marrow's Rest and passes it to Wren." },
      { name: "Corvane", role: "Saint Orrin the Unbroken", p: "The bearer before Fenn. He cut out his heart and set the Rib of Dusk in its place so he could not die. Fenn's arrow took the bow from him anyway. He founded the Pale Choir, ruled for forty years, and wanted Wren to finish the hunt so he could be free. His last words are 'There you are.'" },
      { name: "Mother Quill", role: "Bowyer of the First Mercy", p: "The woman who shaped the Redquiver with Sevra. She is older than history and bound to the Rib of Ash. She knows the seventh line and speaks it to Wren in Book IV." },
      { name: "Tobin", role: "Ferryman of the Salt Road", p: "A steady young ferryman who joins Wren in Book II. His sister Nell is lost to the bow's hunger. He forgets Wren's face in Book II. In Book III, Wren trades her memory of Fenn's face to keep him alive. He carries four ribs for her in Books IV and V." },
      { name: "Hob the Kind", role: "Choir deserter", p: "A deserter who sheltered orphans in a burnt chapel. Canon: Wren spares him. He gives her his charcoal, raises the orphans, and fights beside her at the First Wound in Book V." },
      { name: "Sevra", role: "The first bearer", p: "The first Fletcher. She made the first shot and died of it. Every bearer since has walked the road she opened." },
      { name: "The Rib-Keepers", role: "Books II to IV", p: "Queen Maris the Tidebound of Cor Vane. Emperor Suleth IX of Qar Vesh. Child King Osric of Nordheim and Regent Hulde. And Mother Quill, who keeps Ash. Each holds one rib and one answer to the question of what death is for." },
      { name: "Ossivar the First Hart", role: "The dreaming god", p: "His death made time possible. His ribs made the bow. In Book V he is not a villain to kill but a tired dream that must be allowed to end." }
    ]
  };

  var DATA = {
    BOWS: BOWS, ARROWS: ARROWS, ARMORS: ARMORS, RELICS: RELICS, CLOAKS: CLOAKS, COMBOS: COMBOS,
    FEATS: FEATS, BOONS: BOONS, CHAPTERS: CHAPTERS, STORY: STORY, QUESTS: QUESTS,
    PIT_TEMPLATES: PIT_TEMPLATES, FINALE: FINALE, ARCHIVE: ARCHIVE
  };

  if (typeof module !== "undefined" && module.exports) module.exports = DATA;
  root.RQ_DATA = DATA;
})(typeof window !== "undefined" ? window : globalThis);
