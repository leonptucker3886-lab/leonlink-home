/* Sun N Fun Trip: Bail Money — story, cast, prices, fights.
   Scripts are async functions. The engine hands them `g`, a small API:
   g.say / g.ask / g.battle / g.shop / g.sell / g.card / g.flag / g.obj ...
   All money is in dollars. All problems are in Florida. */
(function () {
  var D = (window.BAIL_DATA = {});

  /* ---------------------------------------------------------------- items */
  D.items = {
    green: { name: 'Bag of Green', short: 'Green', kind: 'good', price: 22, buy: 6, desc: 'Locally sourced. Leafy. Mysterious. People want it.', art: 'green' },
    cola: { name: 'Warm Coca-Cola', short: 'Cola', kind: 'good', price: 9, buy: 3, desc: 'Room temperature. That is the point. Do not argue.', art: 'cola' },
    spray: { name: 'Pepper Spray', kind: 'use', price: 12, desc: 'Battle item — use from ITEM in a fight. 18-23 damage, sure stun. Not the VIBE SPRAY move.', battle: 'damage', pow: 18 },
    bandage: { name: 'Band-Aid', kind: 'use', price: 8, desc: 'Heals 22. Possibly used. Definitely pink.', battle: 'heal', pow: 22 },
    energy: { name: 'Energy Drink', kind: 'use', price: 10, desc: 'Restores 4 Vibe. Tastes like a swimming pool.', battle: 'vibe', pow: 4 },
    corndog: { name: 'Gas Station Corndog', kind: 'use', price: 6, desc: 'Heals 34 and hurts somewhere else.', battle: 'heal', pow: 34 },
    tase: { name: 'Pink Taser', kind: 'gear', price: 55, desc: 'Unlocks TASE. One zap, everybody behaves.', perm: true },
    kicks: { name: 'Good Sneakers', kind: 'gear', price: 65, desc: '+3 Speed. The kind with the little check.', perm: true },
    pack2: { name: 'Big Fanny Pack', kind: 'gear', price: 45, desc: 'Carry 10 goods instead of 4. Fashion is pain.', perm: true },
    pack3: { name: 'Golden Fanny Pack', kind: 'gear', price: 120, desc: 'Carry 16 goods. Prices +10%. Shines in the dark.', perm: true }
  };

  /* -------------------------------------------------------------- enemies */
  D.enemies = {
    hector: {
      name: 'Hector Hater', tag: 'Hector', img: 'hector', lv: 2, hp: 40, atk: 9, def: 1, spd: 4, xp: 14, cash: 9,
      intro: 'A guy in a gator suit climbs out of the ditch. The suit is for work. The anger is his own.',
      moves: [{ n: 'Tail Whip', p: 1.0 }, { n: 'Sunburn Glare', p: 0.6, k: 'weaken' }, { n: 'Big Chomp', p: 1.35, k: 'heavy', t: 2 }]
    },
    breakguy: {
      name: 'Walmart Guy on Break', tag: 'On Break', img: 'breakguy', lv: 3, hp: 46, atk: 10, def: 2, spd: 6, xp: 17, cash: 11,
      intro: 'A blue vest over a gator suit. He is on break. He has been on break for two hours.',
      moves: [{ n: 'Break Room Bite', p: 1.1 }, { n: 'Vest Flap', p: 0.8, k: 'weaken' }, { n: 'Time Clock', p: 1.4, k: 'heavy', t: 2 }]
    },
    cart: {
      name: 'Cart Wraith', img: 'cart', lv: 2, hp: 34, atk: 8, def: 0, spd: 10, xp: 12, cash: 7,
      intro: 'A shopping cart with one eye and a plan.',
      moves: [{ n: 'Runaway Cart', p: 1.1 }, { n: 'Bag Whip', p: 0.9 }, { n: 'Shrinkflation', p: 0.5, k: 'steal' }]
    },
    gnome: {
      name: 'Lawn Gnome', img: 'gnome', lv: 3, hp: 46, atk: 11, def: 3, spd: 6, xp: 17, cash: 11,
      intro: 'A garden gnome steps off his mushroom. He has a tiny knife.',
      moves: [{ n: 'Tiny Knife', p: 1.05 }, { n: 'Gnome Magic', p: 0.7, k: 'weaken' }, { n: 'Rake Season', p: 1.4, k: 'heavy', t: 2 }]
    },
    flamingo: {
      name: 'Feral Flamingo', img: 'flamingo', lv: 3, hp: 42, atk: 10, def: 1, spd: 9, xp: 16, cash: 10,
      intro: 'The lawn ornament turns its head. It was never plastic.',
      moves: [{ n: 'Beak Stab', p: 1.15 }, { n: 'Plastic Shriek', p: 0.4, k: 'vibedrain' }, { n: 'Lawn Charge', p: 1.3, k: 'heavy', t: 2 }]
    },
    iguana: {
      name: 'Iguana Hustler', img: 'iguana', lv: 4, hp: 54, atk: 12, def: 2, spd: 11, xp: 21, cash: 15,
      intro: '"Hey. Hey. You holding?" The iguana flicks its tongue. It is holding a fanny pack.',
      moves: [{ n: 'Tail Slap', p: 1.1 }, { n: 'Bad Deal', p: 0.6, k: 'steal' }, { n: 'Lowball Combo', p: 1.45, k: 'heavy', t: 2 }]
    },
    hoa: {
      name: 'HOA Enforcer', img: 'hoa', lv: 5, hp: 66, atk: 14, def: 4, spd: 7, xp: 26, cash: 20,
      intro: '"Your grass is a violation." She cracks her knuckles and starts the leaf blower.',
      moves: [{ n: 'Leaf Blower', p: 1.05 }, { n: 'Citation', p: 0.55, k: 'stun' }, { n: 'Grass Clippings', p: 0.9, k: 'weaken' }, { n: 'Full Inspection', p: 1.5, k: 'heavy', t: 2 }]
    },
    clyde: {
      name: 'Clyde', img: null, portrait: 'clyde', lv: 5, hp: 72, atk: 13, def: 3, spd: 8, xp: 40, cash: 0, friendly: true,
      intro: 'Clyde rolls up his sleeves. "Fair fight. No biting."',
      moves: [{ n: 'Right Hook', p: 1.1 }, { n: 'Wrestler\'s Grip', p: 0.7, k: 'stun' }, { n: 'The Big One', p: 1.4, k: 'heavy', t: 2 }]
    },
    bunny1: {
      name: 'Bunny Man', img: null, portrait: 'bunny', lv: 6, hp: 88, atk: 15, def: 4, spd: 9, xp: 60, cash: 0, boss: true,
      intro: 'The Bunny Man sets down a lantern. "You came to my office. Bold."',
      moves: [{ n: 'Coupon Cut', p: 1.1 }, { n: 'Lantern Flash', p: 0.7, k: 'stun' }, { n: 'Rent Is Due', p: 1.35, k: 'heavy', t: 2 }]
    },
    bunny2: {
      name: 'Bunny Man, Very Landlord', img: null, portrait: 'bunny', lv: 7, hp: 110, atk: 18, def: 5, spd: 10, xp: 80, cash: 0, boss: true,
      intro: 'He pulls a leaf blower from behind a sign. "I have a permit for this."',
      moves: [{ n: 'Leaf Blower', p: 1.15 }, { n: 'Security Deposit', p: 0.9, k: 'steal' }, { n: 'Eviction Notice', p: 1.5, k: 'heavy', t: 2 }]
    },
    bunny3: {
      name: 'Bunny Man, Unmasked', img: null, portrait: 'bunny', lv: 8, hp: 130, atk: 20, def: 6, spd: 12, xp: 120, cash: 0, boss: true,
      intro: 'The mask comes off. It is a smaller mask.',
      moves: [{ n: 'Rabbit Punch', p: 1.25 }, { n: 'Ear Flap', p: 0.8, k: 'stun' }, { n: 'Forty Years of Rent', p: 1.65, k: 'heavy', t: 2 }]
    }
  };

  /* ---------------------------------------------------------------- perks */
  D.perks = [
    { id: 'arm', name: 'Strong Arm', desc: '+3 Attack. All that bag carrying.', apply: function (s) { s.atk += 3; } },
    { id: 'skin', name: 'Thick Skin', desc: '+3 Defense and +10 Max HP.', apply: function (s) { s.def += 3; s.maxhp += 10; s.hp += 10; } },
    { id: 'hands', name: 'Fast Hands', desc: '+3 Speed. Faster deals and faster escapes.', apply: function (s) { s.spd += 3; } },
    { id: 'tongue', name: 'Silver Tongue', desc: 'Sell prices +15%. Sweet Talk fills faster.', apply: function (s) { s.tongue = 1; } },
    { id: 'pockets', name: 'Deep Pockets', desc: '+5 carry space. It is mostly lint.', apply: function (s) { s.cap += 5; } },
    { id: 'vibes', name: 'Good Vibes', desc: '+3 Max Vibe. Battles start with 2 more.', apply: function (s) { s.maxvibe += 3; s.vibe += 3; } }
  ];

  /* -------------------------------------------------------------- customers */
  D.customers = [
    { id: 'cust1', name: 'Dale', want: 'green', lines: ['"You got that green? The leafy kind."', '"Don\'t tell my wife. Or my other wife."', '"Is this basil? I don\'t care."'] },
    { id: 'cust2', name: 'Rhonda', want: 'cola', lines: ['"You got the warm ones? Cold hurts my teeth."', '"I need it for my book club. We don\'t read."'] },
    { id: 'cust3', name: 'Terrell', want: 'green', lines: ['"My knee hurts. The green helps the knee."', '"That is a lot of leaves, my guy."'] },
    { id: 'cust4', name: 'Miss Debbie', want: 'cola', lines: ['"I will take every warm Coke you have."', '"I am making a cake. Do not ask."'] },
    { id: 'cust5', name: 'Randy from the Shop', want: 'green', lines: ['"Hey. Hey. You holding?"', '"I got a guy. I am the guy."'] },
    { id: 'cust2', name: 'Rhonda', want: 'green', lines: ['"My cousin says your green is the greenest."', '"It is for a salad. Probably."'] },
    { id: 'cust1', name: 'Dale', want: 'cola', lines: ['"Two warm Cokes and I will forget the lawn."', '"You are a good kid, April."'] }
  ];

  /* ----------------------------------------------------------------- shops */
  D.shops = {
    walmart: {
      name: 'Walmart', sub: 'Everyday low prices, every day low light',
      stock: [{ id: 'green', n: 6 }, { id: 'cola', n: 8 }, { id: 'bandage', n: 2 }, { id: 'energy', n: 2 }],
      line: 'A fluorescent hum that never stops. Neither do the prices.'
    },
    courtney: {
      name: 'Courtney\'s Yard Sale', sub: 'Everything must go. Including the table.',
      stock: [{ id: 'pack3', n: 1 }, { id: 'kicks', n: 1 }, { id: 'spray', n: 2 }, { id: 'bandage', n: 2 }, { id: 'green', n: 3 }],
      line: '"That fanny pack? It held a lot of secrets. Now it can hold your stuff."'
    },
    marcus: {
      name: 'Marcus\'s Truck', sub: 'Hunting, fishing, and mild regret',
      stock: [{ id: 'spray', n: 3 }, { id: 'energy', n: 2 }, { id: 'corndog', n: 2 }, { id: 'tase', n: 1 }],
      line: '"Everything here is legal in this county. Most of it."'
    },
    clyde: {
      name: 'Clyde\'s Garage', sub: 'Cash only. Attitude free of charge.',
      stock: [{ id: 'energy', n: 2 }, { id: 'corndog', n: 3 }, { id: 'bandage', n: 3 }, { id: 'kicks', n: 1 }],
      line: '"Buy something or hold a flashlight."'
    }
  };

  /* ----------------------------------------------------------------- zones */
  /* ground = 0.77 of the scene. s = prop height in world units (700 tall). */
  D.zones = {
    shoulder: {
      name: 'US-19, southbound shoulder', sub: 'Sun N Fun is behind you. Walmart is ahead.',
      bg: 'shoulder', len: 2300, start: 380,
      props: [
        { t: 'mailbox', x: 1880, s: 140 }, { t: 'cone', x: 2050, s: 70 },
        { t: 'tires', x: 980, s: 74 }, { t: 'crate', x: 1180, s: 62 }
      ],
      exits: [{ x: 2240, to: 'walmart', tx: 160, label: 'Walmart — 1 mile', cond: function (g) { return g.f('ch1'); } }],
      npcs: [],
      spawns: [{ id: 'hector', x: 1750, cond: function (g) { return !g.f('firstFight'); } }],
      hotspots: [
        { id: 'sign', x: 1450, label: 'Sun N Fun sign', once: 'sign', run: async function (g) {
          await g.say(null, 'The sign is blank. The sun does all the work.');
          await g.say('april', 'Four years at this park and the sign still says nothing. That is branding.');
        } }
      ]
    },

    walmart: {
      name: 'Walmart Supercenter', sub: 'Parking lot, 6:58 PM. The lights are already on.',
      bg: 'walmart', len: 2600, start: 200,
      props: [
        { t: 'lamp', x: 180, s: 300 }, { t: 'cart', x: 380, s: 80 }, { t: 'cart', x: 520, s: 78 },
        { t: 'lamp', x: 900, s: 300 }, { t: 'cart', x: 1320, s: 80 },
        { t: 'cart', x: 1950, s: 80 }, { t: 'cart', x: 2180, s: 78 },
        { t: 'cone', x: 2380, s: 70 }, { t: 'cart', x: 2470, s: 78 }, { t: 'dumpster', x: 2520, s: 120 }
      ],
      exits: [
        { x: 60, to: 'shoulder', tx: 2140, label: 'Back to the highway' },
        { x: 1700, to: 'walmartin', tx: 120, label: 'the automatic doors' },
        { x: 2560, to: 'strip', tx: 140, label: 'The strip', cond: function (g) { return g.f('phone'); } }
      ],
      npcs: [
        { id: 'marcus', x: 760, label: 'Marcus', script: 'marcus' },
        { id: 'barb', x: 1600, label: 'Greeter', script: 'barb' }
      ],
      hotspots: [
        { id: 'cart1', x: 380, label: 'Stray cart', show: function (g) { return g.f('cartJob') && !g.f('cart1'); }, run: 'cart' },
        { id: 'cart2', x: 520, label: 'Stray cart', show: function (g) { return g.f('cartJob') && !g.f('cart2'); }, run: 'cart' },
        { id: 'cart3', x: 1320, label: 'Stray cart', show: function (g) { return g.f('cartJob') && !g.f('cart3'); }, run: 'cart' },
        { id: 'cart4', x: 1950, label: 'Stray cart', show: function (g) { return g.f('cartJob') && !g.f('cart4'); }, run: 'cart' },
        { id: 'cart5', x: 2180, label: 'Stray cart', show: function (g) { return g.f('cartJob') && !g.f('cart5'); }, run: 'cart' }
      ],
      spawns: [
        { id: 'cart', x: 1050, cond: function (g) { return g.f('ch1'); } },
        { id: 'breakguy', x: 2250, cond: function (g) { return g.f('ch1'); } },
        { id: 'gnome', x: 2050, cond: function (g) { return g.f('phone'); } }
      ]
    },

    walmartin: {
      name: 'Walmart — inside', sub: 'Fluorescent light, cold air, the smell of new tires.',
      bg: 'walmartin', len: 1500, start: 120,
      props: [
        { t: 'crate', x: 320, s: 66 }, { t: 'cart', x: 520, s: 78 },
        { t: 'crate', x: 760, s: 70 }, { t: 'cart', x: 1080, s: 78 },
        { t: 'crate', x: 1380, s: 64 }
      ],
      exits: [{ x: 40, to: 'walmart', tx: 1700, label: 'Back to the parking lot' }],
      npcs: [],
      hotspots: [
        { id: 'aisles', x: 880, label: 'Walmart aisles (shop)', run: 'walmartShop' },
        { id: 'electronics', x: 1240, label: 'Electronics counter', run: 'minutes' }
      ],
      spawns: []
    },

    strip: {
      name: 'The Strip', sub: 'Two blocks of Florida doing business.',
      bg: 'strip', len: 3200, start: 160,
      props: [
        { t: 'lamp', x: 220, s: 300 }, { t: 'bench', x: 400, s: 80 }, { t: 'hydrant', x: 560, s: 95 },
        { t: 'dumpster', x: 1000, s: 120 }, { t: 'flamingo', x: 1180, s: 110 },
        { t: 'lamp', x: 1420, s: 300 }, { t: 'bench', x: 1620, s: 80 }, { t: 'sign', x: 1900, s: 170 },
        { t: 'dumpster', x: 2140, s: 120 }, { t: 'flamingo', x: 2680, s: 110 },
        { t: 'lamp', x: 2900, s: 300 }, { t: 'crate', x: 3050, s: 70 }
      ],
      exits: [
        { x: 50, to: 'walmart', tx: 2450, label: 'Back to Walmart' },
        { x: 3140, to: 'gas', tx: 150, label: 'Gas & Go' }
      ],
      npcs: [
        { id: 'ali', x: 640, label: 'Ali', script: 'ali' },
        { id: 'courtney', x: 1260, label: 'Courtney', script: 'courtney' },
        { id: 'bunny', x: 2320, label: 'Bunny Man', script: 'bunnyStrip' }
      ],
      spawns: [
        { id: 'iguana', x: 1750, cond: function (g) { return g.f('ch3'); } },
        { id: 'gnome', x: 2050, cond: function (g) { return g.f('ch3'); } },
        { id: 'flamingo', x: 2760, cond: function (g) { return g.f('ch3'); } },
        { id: 'flamingo', x: 900, cond: function (g) { return g.f('ch3'); } },
        { id: 'flamingo', x: 3020, cond: function (g) { return g.f('ch3'); } },
        { id: 'hector', x: 2950, cond: function (g) { return g.f('ch4'); } }
      ],
      hotspots: [
        { id: 'dumpster', x: 2140, label: 'Dumpster', show: function (g) { return g.f('heat'); }, run: 'dumpster' }
      ]
    },

    gas: {
      name: 'Gas & Go', sub: 'Fuel, tires, and a garage that fixes anything but feelings.',
      bg: 'gas', len: 2200, start: 160,
      props: [
        { t: 'tires', x: 260, s: 80 }, { t: 'lamp', x: 520, s: 280 }, { t: 'crate', x: 760, s: 70 },
        { t: 'dumpster', x: 1050, s: 120 }, { t: 'tires', x: 1700, s: 80 },
        { t: 'cone', x: 1880, s: 70 }, { t: 'lamp', x: 2020, s: 280 }
      ],
      exits: [
        { x: 50, to: 'strip', tx: 3050, label: 'Back to the strip' },
        { x: 2140, to: 'jail', tx: 180, label: 'County jail', cond: function (g) { return g.f('ch3'); } }
      ],
      npcs: [{ id: 'clyde', x: 1380, label: 'Clyde', script: 'clyde' }],
      spawns: [
        { id: 'hoa', x: 900, cond: function (g) { return g.f('ch4'); } },
        { id: 'hector', x: 1820, cond: function (g) { return g.f('ch4'); } },
        { id: 'breakguy', x: 700, cond: function (g) { return g.f('gatorQuest'); } }
      ],
      hotspots: [
        { id: 'payphone', x: 620, label: 'Payphone', run: 'payphone' }
      ]
    },

    jail: {
      name: 'County Jail', sub: 'Free parking. Everything else costs.',
      bg: 'jail', len: 2000, start: 160,
      props: [
        { t: 'fence', x: 380, s: 120 }, { t: 'fence', x: 540, s: 120 }, { t: 'lamp', x: 760, s: 300 },
        { t: 'sign', x: 1180, s: 170 }, { t: 'bench', x: 1420, s: 80 }, { t: 'fence', x: 1650, s: 120 }
      ],
      exits: [
        { x: 50, to: 'gas', tx: 2050, label: 'Back to Gas & Go' },
        { x: 1950, to: 'field', tx: 160, label: 'Bunny Man\'s field', cond: function (g) { return g.f('ch5'); } }
      ],
      npcs: [
        { id: 'leon', x: 900, label: 'Leon (inside)', script: 'leonJail' },
        { id: 'mush', x: 1300, label: 'A good boy', script: 'mush' }
      ],
      spawns: [],
      hotspots: []
    },

    field: {
      name: 'Bunny Man\'s Field', sub: 'Off the county road. String lights on a wire. Something is wrong here.',
      bg: 'field', len: 2600, start: 160,
      props: [
        { t: 'gnome', x: 420, s: 90 }, { t: 'crate', x: 760, s: 70 }, { t: 'flamingo', x: 980, s: 110 },
        { t: 'lights', x: 1300, s: 120 }, { t: 'gnome', x: 1580, s: 90 }, { t: 'tires', x: 1820, s: 80 },
        { t: 'crate', x: 2050, s: 70 }
      ],
      exits: [
        { x: 50, to: 'jail', tx: 1860, label: 'Back to the jail' }
      ],
      npcs: [{ id: 'bunny', x: 2200, label: 'Bunny Man', script: 'bunnyField' }],
      spawns: [
        { id: 'gnome', x: 900, cond: function (g) { return !g.f('bossDown'); } },
        { id: 'hoa', x: 1600, cond: function (g) { return !g.f('bossDown'); } }
      ],
      hotspots: []
    }
  };

  /* ================================================================ scripts */
  /* Each script gets g. Flags are numbers. */

  D.intro = async function (g) {
    g.flag('ch1', 1);
    await g.card('CHAPTER ONE', 'OUTSTANDING', 'US-19 · 6:40 PM');
    await g.narrate('Six miles south of the Sun N Fun. The kind of light that makes a dented car look holy.');
    await g.say('officer', 'License and registration.');
    await g.say('leon', 'It is in the glovebox. Or the trunk. Or the yard.');
    await g.say('officer', 'Leon. You have an outstanding warrant.');
    await g.say('leon', 'Outstanding. Thank you. I have been working out.');
    await g.say('officer', 'Failure to appear. Bunny related.');
    await g.say('leon', 'That rabbit started it. I have a whole diorama.');
    await g.say('april', 'He does. It is in the shed. It is very fair to the rabbit.');
    await g.say('officer', 'Sir. Step out of the vehicle.');
    await g.say('leon', 'April. Do not do anything stupid. Do something smart, then stupid. Smart first.');
    await g.narrate('The deputy puts Leon in the back of the cruiser. The plastic seat makes a sound like a sad duck.');
    await g.say('officer', 'Ma am. Are you all right?');
    await g.say('april', 'Oh no. The heat. The humidity. The. Um. The paperwork.');
    await g.narrate('April folds to the pavement like a lawn chair. One eye stays open.');
    await g.say('officer', '...I am not filling out two forms. I will be back for the car.');
    await g.narrate('The cruiser pulls away. April stands up and dusts off her knees.');
    await g.say('april', 'Okay. Phone is dead. Wallet has four dollars and a car wash punch card from 2016.');
    await g.say('april', 'Leon is in jail and I am standing in a ditch. This is a Tuesday.');
    g.obj('Get to Walmart. Get minutes. Get Leon.');
    g.cash(4);
    g.save();
    await g.say(null, 'WALK: A / D or the arrows. TALK: E or USE. BATTLE: pick SLAP and keep breathing.');
    await g.toast('A man in a gator suit has been watching the whole thing');
  };

  D.cart = async function (g) {
    var n = 0;
    ['cart1', 'cart2', 'cart3', 'cart4', 'cart5'].forEach(function (k) { if (g.f(k)) n++; });
    await g.say('april', 'Got it. Cart number ' + n + '. This is my life now.');
    if (n >= 5) {
      g.flag('cartsDone', 1);
      await g.say('april', 'Five carts. I am basically management.');
      g.obj('Get the cart money from Barb.');
    } else {
      g.obj('Round up carts: ' + n + ' / 5');
    }
  };

  D.scripts = {
    /* ---------------- chapter 1: the gator suit ---------------- */
    firstFight: async function (g) {
      g.flag('firstFight', 1);
      await g.say(null, 'Something in the ditch clears its throat.');
      await g.say('hector', 'Y\'all gonna pay for that curb I scratched?');
      await g.say('april', 'The car did that.');
      await g.say('hector', 'The car ain\'t here.');
      await g.say('april', 'Are you a gator?');
      await g.say('hector', 'I am a guy in a gator suit. The suit is for work. The anger is mine.');
      var r = await g.battle('hector', { tutorial: true });
      if (r === 'win') {
        await g.say('april', 'Okay. New plan. Walk faster.');
        g.cash(6);
        await g.toast('+$6 from Hector Hater. Do not ask.');
      }
      g.save();
    },

    /* ---------------- chapter 2: Walmart ---------------- */
    marcus: async function (g) {
      if (!g.f('metMarcus')) {
        g.flag('metMarcus', 1);
        await g.say('marcus', 'April? April from the pond.');
        await g.say('april', 'Marcus. Hi. Do not look at the car.');
        await g.say('marcus', 'I heard the sirens. I know that sound. That is the Leon sound.');
        await g.say('april', 'They took him. Bunny related.');
        await g.say('marcus', 'Of course it is. That rabbit has been running this county since the flood.');
        await g.say('marcus', 'Here. Twenty dollars. It is seed money. Do not spend it on fireworks.');
        g.cash(20);
        await g.say('april', 'I would never. Not twice.');
        await g.say('marcus', 'Courtney has a yard sale on the strip. Ali is at the motel. Clyde has the garage. That is your map.');
        await g.say('marcus', 'And April. If a guy in a gator suit talks to you, do not answer. It only encourages them.');
      } else if (g.f('gatorQuest') && g.f('gatorsDone') && !g.f('gatorPaid')) {
        g.flag('gatorPaid', 1);
        g.cash(60);
        g.give('tase', 1);
        await g.say('marcus', 'Three guys in gator suits. My pond is a pond again.');
        await g.say('marcus', 'Sixty dollars and the pink taser. Do not tase a person unless they deserve it. You will know.');
      } else {
        await g.say('marcus', 'You look like a woman with a business plan and no capital.');
        var c = await g.ask('marcus', 'What do you need?', ['Gear', 'Where do I sell?', 'Got any work?']);
        if (c === 0) await g.shop('marcus');
        else if (c === 1) {
          await g.say('marcus', 'The strip. Stand near the laundromat and look like you have somewhere to be. Customers find that.');
          await g.say('marcus', 'Price the green high. They will argue. That is the dance. Enjoy the dance.');
        } else if (!g.f('gatorQuest')) {
          g.flag('gatorQuest', 1);
          await g.say('marcus', 'Three guys in gator suits got into my pond. One of them says his name is Hector Hater.');
          await g.say('april', 'Hector Hater?');
          await g.say('marcus', 'He hates the park. He hates the pond. He wears the suit so nobody knows. Everybody knows.');
          await g.say('marcus', 'Clear them out and I will pay you sixty dollars and give you the pink taser.');
          await g.say('april', 'Why is it pink?');
          await g.say('marcus', 'Because it was on sale.');
          g.obj('Clear three gator-suit guys out of Marcus\'s pond.');
        } else if (g.f('gatorsDone')) {
          await g.say('marcus', 'You cleared them. Come back when I find my wallet.');
        } else {
          await g.say('marcus', 'Suit guys. Three. They are in the pond and the pond is in the yard and the yard is mine.');
        }
      }
      g.save();
    },

    barb: async function (g) {
      if (!g.f('metBarb')) {
        g.flag('metBarb', 1);
        await g.say('barb', 'Welcome to Walmart.');
        await g.say('april', 'My phone is dead. I need minutes.');
        await g.say('barb', 'Electronics. Inside, back wall. Thirty-five dollars.');
        await g.say('april', 'Thirty-five? I have ' + g.S.money + '.');
        await g.say('barb', 'Then you are ' + Math.max(0, 35 - g.S.money) + ' short. I have a job. It is carts.');
        await g.say('april', 'How many carts?');
        await g.say('barb', 'Five. The wind takes them. Or Kevin takes them. We do not talk about Kevin.');
        g.flag('cartJob', 1);
        g.obj('Round up carts in the lot: 0 / 5');
      } else if (g.f('cartsDone') && !g.f('cartPaid')) {
        g.flag('cartPaid', 1);
        await g.say('barb', 'Five carts. You did not ask questions. I respect that.');
        g.cash(15);
        g.give('corndog', 1);
        await g.say('barb', 'Fifteen dollars and a corn dog. Do not eat the corn dog before the corn dog eats you.');
        g.obj('Walk to the automatic doors. Electronics is in the back.');
      } else if (g.f('cartJob') && !g.f('phone') && g.S.money < 35) {
        await g.say('barb', 'Short again? The wind never stops. Five more carts, fifteen more dollars.');
        ['cart1', 'cart2', 'cart3', 'cart4', 'cart5', 'cartsDone', 'cartPaid'].forEach(function (k) { g.flag(k, 0); });
        g.obj('Round up carts in the lot: 0 / 5');
      } else if (g.f('phone')) {
        await g.say('barb', 'Welcome to Walmart.');
        await g.say('april', 'You said that already.');
        await g.say('barb', 'It is policy. It is also a cry for help.');
      } else {
        await g.say('barb', 'Carts. Five. The wind is winning.');
      }
      g.save();
    },

    minutes: async function (g) {
      if (g.f('phone')) {
        await g.say('april', 'The counter is empty. A sign says BACK IN FIVE MINUTES. It is laminated. It has been there since 2019. The aisles are still open, though — green and warm cola, everyday low prices.');
        return;
      }
      await g.say('clerk', 'Minutes? Thirty-five dollars. Card, activation, and a bag. Mostly the bag.');
      if (g.S.money < 35) {
        await g.say('april', 'I have ' + g.S.money + ' dollars.');
        await g.say('clerk', 'Then you have a problem and I have a line.');
        await g.say('clerk', 'Do the cart job. Barb is always hiring. Barb is the only one hiring.');
        return;
      }
      var c = await g.ask('clerk', 'Thirty-five dollars for the minutes card?', ['Buy it', 'Not yet']);
      if (c !== 0) return;
      g.charge(35);
      g.flag('phone', 1);
      await g.say('clerk', 'Do not lose it. People lose it.');
      await g.say(null, 'The phone wakes up. 47 notifications. Two are about the rabbit.');
      await g.say(null, 'Then it rings. The screen says COUNTY JAIL — COLLECT CALL.');
      await D.scripts.leonCall(g);
      await g.toast('PHONE UNLOCKED — tap the phone button');
      g.save();
    },

    walmartShop: async function (g) {
      await g.say('april', 'Green, warm cola, Band-Aids. Everyday low prices, every day low light.');
      await g.shop('walmart');
      g.save();
    },

    leonCall: async function (g) {
      if (!g.f('leonCall1')) {
        g.flag('leonCall1', 1);
        await g.say('april', 'Hello?');
        await g.say('leon', 'April. It is Leon. Do not hang up. This call costs you four dollars a minute.');
        await g.say('april', 'Then talk fast. I am in electronics.');
        await g.say('leon', 'I got my one call. I called the car first. It did not pick up.');
        await g.say('april', 'The car is fine. They left it.');
        await g.say('april', 'How much is bail?');
        await g.say('leon', 'Five hundred dollars.');
        await g.say('april', 'Five hundred?');
        await g.say('leon', 'I asked if I could pay in lawn care. They said no. Then I asked if I could pay in rabbits. They said never again.');
        await g.say('april', 'I will get it.');
        await g.say('leon', 'Do not do anything illegal.');
        await g.say('april', 'Define illegal.');
        await g.say('leon', '...Do not get caught.');
        await g.say('leon', 'Listen. Courtney is selling stuff on the strip. Ali knows everybody. Clyde has the garage and a truck.');
        await g.say('leon', 'And April. The green. Sell the green. Not to me. I am in jail.');
        g.obj('Raise $500. Sell green and warm Coca-Cola on the strip.');
        g.flag('ch2', 1);
        await g.toast('NEW OBJECTIVE: $500 bail');
      } else {
        var c = await g.ask('leon', 'You okay in there?', ['You okay?', 'About the money', 'Hang up']);
        if (c === 0) {
          await g.say('leon', 'I am fine. I taught a man named Peanut how to make ramen in a coffee cup. He calls me Chef.');
          await g.say('leon', 'The bunny guys keep asking if I have seen their boss. I said no. I have seen him. I am not telling.');
        } else if (c === 1) {
          await g.say('leon', 'You have ' + g.S.money + ' dollars. Bail is five hundred. That is math I do not like.');
        }
      }
      g.save();
    },

    /* ---------------- chapter 3: the strip ---------------- */
    ali: async function (g) {
      if (!g.f('metAli')) {
        g.flag('metAli', 1);
        await g.say('ali', 'April. You look like a woman who just found out what bail costs.');
        await g.say('april', 'Five hundred dollars.');
        await g.say('ali', 'Five hundred? For Leon? That is a bargain. I would have charged six.');
        await g.say('ali', 'Sit. Breathe. Look at the water. There is no water. Look at the flamingo.');
        await g.say('ali', 'You have goods. You need money. The strip has both, and they hate each other.');
        await g.say('ali', 'Rule one. Never call it a bag. Call it a unit of wellness.');
        await g.say('ali', 'Rule two. The price is a feeling, not a number.');
        await g.say('ali', 'Rule three. Stop the needle in the green. You will know.');
        g.flag('hustle', 1);
        await g.say('ali', 'Here. Golden Fanny Pack. It is not gold. It is confidence.');
        g.give('pack2', 1);
        g.flag('pack2', 1);
        g.S.cap = Math.max(g.S.cap, 10);
        g.obj('Sell to the people on the strip. Raise $500.');
        await g.toast('Fanny pack upgraded — carry 10 goods. Tap SELL near a customer.');
        await g.say('ali', 'One more thing. The Bunny Man runs this strip. If he asks for a fee, smile, nod, and count your exits.');
      } else {
        var c = await g.ask('ali', 'What do you need, April?', ['How do I sell better?', 'About the Bunny Man', 'Just saying hi']);
        if (c === 0) {
          await g.say('ali', 'Stop the needle in the green. Perfect is worth half again. Miss and you still get three-quarters of the price — just not the good price.');
          await g.say('ali', 'And sell what they want. Green people want green. Cola people want cola. It is not complicated. It is only difficult.');
        } else if (c === 1) {
          await g.say('ali', 'He was a mascot at the park. Then the park closed. Then he became a landlord. That is the whole story.');
          await g.say('ali', 'Do not fight him in the open. Fight him where his lights are. He hates a bad review.');
        } else {
          await g.say('ali', 'You are doing fine. You are standing. In Florida. That is the whole victory.');
        }
      }
      g.save();
    },

    courtney: async function (g) {
      if (!g.f('metCourtney')) {
        g.flag('metCourtney', 1);
        await g.say('courtney', 'April! Oh no. Oh no no no. I heard about Leon.');
        await g.say('april', 'Everybody heard. The siren has a personality.');
        await g.say('courtney', 'I am having a yard sale. It is my yard. It is also my neighbor\'s yard. Do not tell her.');
        await g.say('courtney', 'I have a bigger fanny pack. I have sneakers. I have pepper spray and a taser that a man traded me for a chair.');
        await g.say('april', 'Why do you have a taser?');
        await g.say('courtney', 'Why do you not?');
        g.obj('Shop with Courtney. Sell goods. Raise $500.');
        await g.shop('courtney');
        if (!g.f('flamingoQuest')) {
          g.flag('flamingoQuest', 1);
          await g.say('courtney', 'Also. My flamingos got out. Three of them. They are not friendly. They were never friendly.');
          await g.say('courtney', 'Bring them back, or bring me proof, and I will pay you fifty dollars and stop crying.');
        }
      } else {
        if (g.f('flamingoQuest') && g.f('flamingosDone') && !g.f('flamingoPaid')) {
          g.flag('flamingoPaid', 1);
          g.cash(50);
          g.give('bandage', 2);
          await g.say('courtney', 'Three flamingos. You are a miracle worker. Here is fifty dollars and two Band-Aids.');
          await g.say('april', 'I did not bring them back.');
          await g.say('courtney', 'I know. Better this way.');
        } else {
          var c = await g.ask('courtney', 'Yard sale is open.', ['Shop', 'About the flamingos', 'Bye']);
          if (c === 0) await g.shop('courtney');
          else if (c === 1) {
            if (g.f('flamingosDone')) await g.say('courtney', 'You got them? You are lying. I love it. Here.');
            else await g.say('courtney', 'Three. Pink. Angry. One of them has my car keys.');
          }
        }
      }
      g.save();
    },

    bunnyStrip: async function (g) {
      if (g.f('bunnyTax')) {
        await g.say('bunny', 'Rent is due on Friday. Bring a friend. Bring a wallet.');
        return;
      }
      if (!g.f('sold3')) {
        await g.say('bunny', 'You are new. I am the reason the lights stay on. Keep it moving.');
        return;
      }
      g.flag('bunnyTax', 1);
      await g.say(null, 'A lantern clicks on behind you. The strip goes quiet in a way that costs money.');
      await g.say('bunny', 'April. April, April, April. Leon\'s April. I have been watching you work.');
      await g.say('april', 'That is creepy.');
      await g.say('bunny', 'It is called community oversight.');
      await g.say('bunny', 'This strip is mine. The green is mine. The warm cola is mine. The sunset is mine, technically.');
      await g.say('bunny', 'There is a fee. There is always a fee.');
      var fee = Math.max(40, Math.floor(g.S.money * 0.5));
      fee = Math.min(fee, g.S.money);
      g.cash(-fee);
      g.S.stolen = fee;
      await g.narrate('The Bunny Man takes $' + fee + ' out of April\'s hand with the calm of a man watering a lawn.');
      await g.say('april', 'That is my bail money.');
      await g.say('bunny', 'It is my operating budget now.');
      await g.say('bunny', 'If you want it back, come to my field. Bring a coat. It gets weird.');
      await g.say('bunny', 'And April. Tell Leon the rabbit says hello.');
      g.flag('ch4', 1);
      g.flag('heat', 1);
      g.obj('Win your money back. Clyde has a truck at the Gas & Go.');
      await g.toast('NEW OBJECTIVE: the Gas & Go. Clyde.');
      g.save();
    },

    dumpster: async function (g) {
      if (!g.f('heat')) return;
      g.flag('heat', 0);
      await g.say(null, 'A cruiser rolls down the strip, slow, like it is reading the mail.');
      var c = await g.ask('april', 'Hide. Now.', ['Get in the dumpster', 'Fake a faint again', 'Stand very still']);
      if (c === 0) {
        await g.narrate('April climbs into the dumpster. It smells like a Walmart with a story.');
        await g.say('officer', '...I know you are in there. I am not getting out of this car.');
        await g.say('april', 'Fair.');
        await g.narrate('The cruiser leaves. April climbs out wearing a receipt like a scarf.');
      } else if (c === 1) {
        await g.narrate('April folds to the pavement. The cruiser stops. The window comes down.');
        await g.say('officer', 'Ma am. That is the second time.');
        await g.say('april', 'It is a condition.');
        await g.say('officer', 'It is a Tuesday. Get up.');
        await g.narrate('The cruiser leaves. April stays down for a second longer than she needs to.');
      } else {
        await g.narrate('April stands very still, like a lawn ornament with a fanny pack.');
        await g.say('officer', '...');
        await g.say('april', '...');
        var d = await g.ask('april', 'She is looking right at me.', ['Wave', 'Run', 'Whisper']);
        if (d === 1) {
          g.cash(-25);
          await g.narrate('April runs. She does not get far. The fine is twenty-five dollars and a lecture about sidewalks.');
        } else {
          await g.say('officer', 'Your friend is in my jail. Stop selling lettuce in front of my station.');
          await g.say('april', 'It is a wellness unit.');
          await g.narrate('The cruiser leaves. April exhales a whole afternoon.');
        }
      }
      g.obj('Get to Clyde at the Gas & Go.');
      g.save();
    },

    payphone: async function (g) {
      if (!g.f('leonCall2')) {
        g.flag('leonCall2', 1);
        await g.say(null, 'The payphone is ringing. Nobody calls a payphone in 2026.');
        await g.say('april', '...Hello?');
        await g.say('leon', 'April. It is Leon. I got my one call. It goes to a gas station.');
        await g.say('april', 'You called a payphone?');
        await g.say('leon', 'I called every payphone in the county. One of them had to be you.');
        await g.say('april', 'Gas station. The Bunny Man took half my money.');
        await g.say('leon', 'Of course he did. He took my lawnmower in 2019 and called it a lien.');
        await g.say('april', 'How do I beat him?');
        await g.say('leon', 'You do not beat him with a fist. You beat him with a receipt. He cannot stand to be documented.');
        await g.say('april', 'That is the dumbest weakness I have ever heard.');
        await g.say('leon', 'You are in Florida. Aim low.');
      } else {
        await g.say('april', 'The payphone rings once and stops. The jail has a budget.');
      }
    },

    clyde: async function (g) {
      if (!g.f('metClyde')) {
        if (!g.f('ch4')) {
          await g.say('clyde', 'You are Leon\'s friend. The rabbit is looking for you.');
          await g.say('april', 'Let him look.');
          await g.say('clyde', 'No. Let him find you. Man like that only respects a receipt and a witness.');
          await g.say('clyde', 'Go talk to him on the strip. Then come back and I will take you to his field.');
          return;
        }
        g.flag('metClyde', 1);
        await g.say('clyde', 'You are Leon\'s friend.');
        await g.say('april', 'I am April.');
        await g.say('clyde', 'That is what I said.');
        await g.say('april', 'I need to get to the Bunny Man\'s field.');
        await g.say('clyde', 'That is my neighbor. He stole my good ladder. Twice.');
        await g.say('clyde', 'I will take you. But first we fight. It is tradition. It is also the only fun I have.');
        await g.say('april', 'I am not fighting you.');
        await g.say('clyde', 'You are fighting me. It is a fair fight. I will even take off my belt.');
        var r = await g.battle('clyde', { duel: true, noGameOver: true });
        g.flag('clydeBeat', r === 'win' ? 1 : 0);
        if (r === 'win') {
          await g.say('clyde', '...Huh.');
          await g.say('april', 'Sorry.');
          await g.say('clyde', 'Do not be sorry. Be in the truck.');
        } else {
          await g.say('clyde', 'You hit like a yard sale.');
          await g.say('april', 'I have a lot going on.');
          await g.say('clyde', 'Everybody does. Get in the truck.');
        }
        g.flag('truck', 1);
        g.flag('ch5', 1);
        await g.say('clyde', 'Two things about the rabbit. One. He hates being laughed at. Two. His left knee is decorative.');
        g.obj('Ride with Clyde to the Bunny Man\'s field.');
        await g.toast('The county jail exit is open. Clyde will drive you.');
      } else {
        var c = await g.ask('clyde', 'Truck is gassed up.', ['Ride to the field', 'Shop', 'About the rabbit']);
        if (c === 0) {
          if (g.f('bossDown')) await g.say('clyde', 'The field is closed. You closed it.');
          else await g.travel('field', 160);
        } else if (c === 1) await g.shop('clyde');
        else await g.say('clyde', 'He hates a receipt. Write it down. Hand it to him. Watch his face.');
      }
      g.save();
    },

    leonJail: async function (g) {
      if (g.f('bossDown') && g.S.money >= 500) {
        await g.say('leon', 'April. You have got the look.');
        await g.say('april', 'I have got the money.');
        await g.say('leon', 'You are kidding.');
        await g.say('april', 'I sold lettuce and warm soda to a county.');
        await g.payBail();
        return;
      }
      if (!g.f('sawLeon')) {
        g.flag('sawLeon', 1);
        await g.say(null, 'Leon is behind the fence in an orange jumpsuit. He looks weirdly good in it.');
        await g.say('leon', 'April! You came! Do not stand in the light!');
        await g.say('april', 'I am standing in a parking lot.');
        await g.say('leon', 'It is Florida. The light has a shift.');
        await g.say('leon', 'They set it at five hundred. Do you have five hundred?');
        await g.say('april', 'I have ' + g.S.money + '.');
        await g.say('leon', 'That is not five hundred. That is a lot of things, but it is not five hundred.');
        await g.say('leon', 'There is a dog out there. He has been out there since I got in.');
        await g.say('april', 'I saw him.');
        await g.say('leon', 'He is a good boy. Do not leave him.');
      } else {
        await g.say('leon', 'Still ' + g.S.money + '? Keep going. The bunny is a landlord. Landlords are weak to paperwork.');
        if (g.S.money >= 500) await g.say('leon', 'Wait. Is that five hundred? April. APRIL.');
        if (g.S.money >= 500) await g.payBail();
      }
    },

    mush: async function (g) {
      if (!g.f('mushJoined')) {
        g.flag('mushJoined', 1);
        await g.say(null, 'A tan pit bull is sitting by the fence. He has been sitting there a long time.');
        await g.say('april', 'Hey. Good boy.');
        await g.say('mush', '(His whole body wags. The fence rattles.)');
        await g.say('april', 'You know Leon? Of course you know Leon. Everybody knows Leon.');
        await g.say('officer', 'Ma am. That dog is not going to move. I have tried. Three days.');
        await g.say('april', 'He is waiting for his person.');
        await g.say('officer', '...I am not allowed to say that is sweet. It is against policy.');
        await g.say('april', 'Come on, Mushroom. We are getting him out.');
        await g.narrate('Mushroom joins the trip. He fits perfectly in the passenger side, like he has always been there.');
        g.give('corndog', 1);
        await g.say('april', 'That is the last corn dog. Do not tell the guys in the suits.');
        await g.toast('MUSHROOM joined. He helps in battles. Good boy.');
        g.obj('Raise $500. The field is off the county road.');
      } else {
        await g.say('mush', '(Mushroom leans on your leg. He is 68 pounds of opinion.)');
        await g.say('april', 'I know. I miss him too.');
      }
      g.save();
    },

    bunnyField: async function (g) {
      if (g.f('bossDown')) {
        await g.say('bunny', 'I am closed. Go home. Take the dog. Take the lantern.');
        return;
      }
      if (!g.f('fieldIntro')) {
        g.flag('fieldIntro', 1);
        await g.say(null, 'The field is full of string lights, lawn ornaments, and a folding table with a shoebox on it.');
        await g.say('bunny', 'April. You brought the dog. The dog is the only one here with any manners.');
        await g.say('april', 'You took my bail money.');
        await g.say('bunny', 'I took a fee. The fee is the money. That is how fees work.');
        await g.say('bunny', 'You know what your problem is? You think this is personal. It is municipal.');
        await g.say('april', 'You are a rabbit in a cardigan.');
        await g.say('bunny', 'I am the rabbit in the cardigan. There is a difference.');
      }
      await g.say('bunny', 'Last chance. Turn around and I forget your face.');
      var c = await g.ask('april', 'The shoebox is right there.', ['Fight him', 'Show him the receipt', 'Leave']);
      if (c === 2) return;
      if (c === 1) {
        await g.say('april', 'I have a receipt. For every bag. For every bottle. For the fee. For the fence.');
        await g.say('bunny', '...Where did you get a receipt?');
        await g.say('april', 'Clyde. He writes them for fun.');
        await g.say('bunny', 'I hate documentation. I HATE IT.');
        await g.say('bunny', 'Put it away. Put it—');
        g.flag('receipt', 1);
        await g.toast('Bunny Man is rattled. He hits softer in round one.');
      }
      var r1 = await g.battle('bunny1', { boss: true, soft: g.f('receipt') });
      if (r1 !== 'win') { g.loseToBoss(); return; }
      await g.card('', 'PHASE TWO', 'The bunny gets a leaf blower');
      await g.say('bunny', 'You think that was me? That was the salesman. Now you get the landlord.');
      await g.say('april', 'That is not how bodies work.');
      await g.say('bunny', 'In Florida it is.');
      await g.healHalf();
      var r2 = await g.battle('bunny2', { boss: true });
      if (r2 !== 'win') { g.loseToBoss(); return; }
      await g.card('', 'PHASE THREE', 'It gets weird');
      await g.say(null, 'The Bunny Man reaches up and takes off the mask.');
      await g.say(null, 'It is a smaller mask.');
      await g.say('april', 'I am going to need a minute.');
      await g.say('bunny', 'Take your time. I have been wearing this since the park closed.');
      await g.healHalf();
      var r3 = await g.battle('bunny3', { boss: true });
      if (r3 !== 'win') { g.loseToBoss(); return; }
      g.flag('bossDown', 1);
      await g.say(null, 'The shoebox tips over. Money. Receipts. A photograph of the Sun N Fun sign, from when it had words.');
      await g.say('bunny', 'Take it. Take all of it. I am done with the county.');
      var back = Math.max(180, Math.round(g.S.stolen || 120)) + 180;
      g.cash(back);
      await g.say('april', 'That is more than you took.');
      await g.say('bunny', 'That is interest. Do not tell the IRS.');
      await g.say('bunny', 'Hey. April. Is he... is Leon okay?');
      await g.say('april', 'He called you a rabbit in a cardigan.');
      await g.say('bunny', '...That is fair.');
      await g.say(null, 'Mushroom sniffs the shoebox, then the Bunny Man, then decides they are friends. The Bunny Man cries a little.');
      g.obj('Take the bail money to the county jail.');
      await g.toast('The field is quiet. Take the money to Leon.');
      g.save();
    }
  };

  /* final flow helpers live on the engine, these are just labels */
  D.ending = async function (g) {
    await g.card('CHAPTER FIVE', 'BAIL MONEY', 'The county jail · sunrise');
    await g.say('officer', 'Five hundred dollars. Exact.');
    await g.say('april', 'I have exact. I have been carrying exact for two days.');
    await g.narrate('The deputy counts it twice. She counts it a third time because April is watching.');
    await g.say('officer', '...Sign here. And here. And initial here. This last one is for me.');
    await g.say('leon', 'APRIL.');
    await g.say('april', 'You are wearing the jumpsuit.');
    await g.say('leon', 'I am keeping the jumpsuit.');
    await g.say('mush', '(Mushroom loses his entire mind.)');
    await g.say('leon', 'Is that my dog? Is that MY DOG?');
    await g.say('april', 'He has been out here the whole time. He did not move.');
    await g.say('leon', 'Good boy. GOOD BOY.');
    await g.say('leon', 'So. How did you get five hundred dollars?');
    await g.say('april', 'Lettuce.');
    await g.say('leon', '...Lettuce.');
    await g.say('april', 'And warm Coca-Cola. And I fought a rabbit three times.');
    await g.say('leon', 'April. That is the best thing I have ever heard.');
    await g.say('april', 'Do not get used to it. We are not doing this again.');
    await g.narrate('A cruiser pulls up behind them. The window rolls down. It is Officer Darlene.');
    await g.say('officer', 'License and registration.');
    await g.say('leon', '...April?');
    await g.say('april', 'I am going to fake a faint.');
    await g.say('leon', 'Smart first. Then stupid.');
    await g.endingScreen();
  };

  /* per-zone entry scripts */
  D.enter = {
    shoulder: async function (g) {
      g.flag('zoneIntroShoulder', 1);
      if (!g.f('firstFight')) g.obj('Get to Walmart. Get minutes. Get Leon.');
    },
    walmart: async function (g) {
      if (!g.f('walmartHello')) {
        g.flag('walmartHello', 1);
        await g.say('april', 'Walmart. The last cathedral.');
        await g.say('april', 'If I stand here long enough, do I become a greeter?');
      }
      if (!g.f('phone')) g.obj('Go inside. Electronics is in the back.');
    },
    walmartin: async function (g) {
      if (!g.f('wmInHello')) {
        g.flag('wmInHello', 1);
        await g.say(null, 'The automatic doors open before April touches them. Cold air, fluorescent light, the smell of new tires.');
        await g.say('april', 'Air conditioning. This is the closest thing to church in this county.');
        await g.say('april', 'Electronics is in the back. It is always in the back.');
      }
      if (!g.f('phone')) g.obj('Walk to the electronics counter on the back wall.');
    },
    strip: async function (g) {
      if (!g.f('stripHello')) {
        g.flag('stripHello', 1);
        await g.say('april', 'The strip. Two blocks of Florida doing business with itself.');
        await g.say('april', 'I have four dollars and a dead phone. Time to be somebody.');
        g.flag('ch3', 1);
        g.obj('Find Ali at the motel bar.');
      }
    },
    gas: async function (g) {
      if (!g.f('gasHello')) {
        g.flag('gasHello', 1);
        await g.say('april', 'The Gas & Go. It smells like gasoline and a decision.');
      }
    },
    jail: async function (g) {
      if (!g.f('jailHello')) {
        g.flag('jailHello', 1);
        await g.say(null, 'The county jail is lit like a birthday party for nobody.');
        await g.say('april', 'Leon is in there. Probably making friends. Probably running something.');
      }
    },
    field: async function (g) {
      if (!g.f('fieldHello')) {
        g.flag('fieldHello', 1);
        await g.say(null, 'String lights. Lawn ornaments. A folding table with a shoebox. This is a headquarters.');
        await g.say('april', 'This is what a monopoly looks like in Florida.');
      }
    }
  };
})();
