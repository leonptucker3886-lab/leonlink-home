/* ==========================================================================
   LIVE OR LET DIE — A Sun N Fun Story
   Six chapters. Six friends. One rabbit who planned all of it.
   ========================================================================== */
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const TAU = Math.PI * 2;
const easeOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeInOut = t => { t = clamp(t, 0, 1); return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function fmtTime(sec) { sec = Math.max(0, Math.ceil(sec)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
function rng(seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- save ---------- */
const SAVE_KEY = 'lld_save_v1';
function freshSave() { return { unlocked: 1, completed: [false, false, false, false, false, false], muted: false, endingSeen: false }; }
let save = freshSave();
try { const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (raw && raw.completed && raw.completed.length === 6) save = Object.assign(freshSave(), raw); } catch (e) { }
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { } }
function allDone() { return save.completed.every(Boolean); }
function completedCount() { return save.completed.filter(Boolean).length; }
function nextChapter() { for (let i = 0; i < 6; i++) if (!save.completed[i]) return i; return 0; }
function isUnlocked(i) { return i < save.unlocked; }

/* ---------- characters & chapters ---------- */
const CHARS = {
  clyde: { name: 'Clyde', role: 'The Shit Kicker', img: '/img/sun-n-fun/clyde.jpg' },
  ali: { name: 'Ali', role: 'The Engineer', img: '/img/sun-n-fun/ali.jpg' },
  courtney: { name: 'Courtney', role: 'The Marksman', img: '/img/sun-n-fun/courtney.jpg' },
  marcus: { name: 'Marcus', role: 'The Heavy', img: '/img/sun-n-fun/marcus.jpg' },
  april: { name: 'April', role: 'The Field Medic', img: '/img/sun-n-fun/april.jpg' },
  leon: { name: 'Leon', role: 'The One Who Ends It', img: '/img/sun-n-fun/leon.jpg' },
  bunny: { name: 'Bunny Man', role: 'The Rabbit', img: '/img/sun-n-fun/bunny-man.jpg' }
};
const BUNNY_IMG = CHARS.bunny.img;

const CHAPTERS = [
  /* ============================== I ============================== */
  {
    key: 'joust', numeral: 'I', char: 'clyde', title: 'Trailer Park Joust', gameTitle: 'Trailer Park Joust',
    art: 'art/ch1.jpg', blurb: 'Clyde versus the rabbit, mower to mower, down the main drag. First name on the list.',
    tip: 'His shield lane can switch at the last second. Watch it move.',
    hudPlayer: 'Health', hudBoss: 'Health',
    brief: {
      sub: 'Clyde\'s on a red riding mower with a broomstick. Bunny Man\'s on a black one with a trash-can lid. First one to empty the other\'s health wins.',
      how: [
        '<b>Read his shield.</b> Bunny Man guards one lane: HIGH, MID, or LOW. Pick a different lane so your lance has a clear shot.',
        '<b>Strike on gold.</b> When the mowers charge, the needle sweeps the timing bar slowly. Hit STRIKE while it is in the gold. The bright center is a perfect hit, and the gold is narrower than it looks.',
        '<b>Watch the feint.</b> Later in the fight he slides his shield to another lane mid-charge. You can still switch lanes before the hit.'
      ],
      keys: ['<b>Tap HIGH / MID / LOW</b> to pick a lane', '<b>Tap STRIKE</b> when the needle is on gold', { kb: '<b>W / S</b> or <b>Up / Down</b> switch lane &middot; <b>Space</b> strike' }]
    },
    pre: [
      { who: 'clyde', kicker: 'Six days after the war', title: 'The Main Drag', text: 'Ponderosa is beat. The beer is back in the fridge. For six whole days, Sun N Fun is quiet. Then Clyde walks out to his riding mower and finds a challenge nailed to the seat: a chalk line down the middle of the park, and Bunny Man already revving a black mower on the other side. <b>"You and me, old man. One pass to see who\'s still got it."</b>' },
      { who: 'bunny', kicker: 'Clyde', title: 'The Old Man Takes It', text: 'Clyde spits in the gravel. He has been kicking shit since before Bunny Man could reach the pedals. <b>"You want a joust, rabbit? I\'ll knock them ears clean off."</b> He ties a pool cue to the front of his mower, hands a neighbor a trash-can lid, and draws a line in the dust. Bunny Man just smiles under the mask. He does not look worried at all.' }
    ],
    post: [
      { who: 'bunny', kicker: 'Round over', title: 'Rabbit on His Back', text: 'Bunny Man lands in a pile of empties and throws his hands up. <b>"Alright! ALRIGHT! You got me, Clyde. It was just a joke."</b> A folded paper falls out of his overalls. Clyde picks it up. It is a hand-drawn flyer titled <b>THE MAIN EVENT</b>. Six nights. Six names. Clyde, Ali, Courtney, Marcus, April, Leon. His name is first. The ink is old.' },
      { who: 'clyde', kicker: 'What it means', title: 'A Joke With a Schedule', text: '<b>"A joke don\'t come with a schedule,"</b> Clyde says. He pins the flyer to the garage door. <b>"Rabbit\'s up to something bigger than a mower fight."</b> He turns around to grab the rabbit by the collar. Nobody there. The black mower is already gone down the road. Next stop: Ali\'s porch, where the dog pen is open.' }
    ],
    clue: { no: 'Exhibit A', title: 'The Main Event flyer', text: 'A hand-lettered flyer listing six nights and six names: Clyde, Ali, Courtney, Marcus, April, Leon. It was drawn days before the first challenge. Bunny Man was not improvising. He was following a script.', foot: 'Recovered after Chapter I' },
    winTitle: 'Clyde Unhorsed the Rabbit', winText: 'Clean passes and the rabbit eats gravel. Something folded falls out of his overalls.', loseHint: 'Pick a lane his shield is not guarding, then hit STRIKE while the needle is in the gold. If his shield slides, switch with it.'
  },
  /* ============================== II ============================== */
  {
    key: 'run', numeral: 'II', char: 'ali', title: 'Running of the Bulls*', gameTitle: 'Running of the Bulls* (*dogs)',
    art: 'art/ch2.jpg', blurb: 'Ali\'s morning run gets a lot louder. Jump the dogs, slide the clotheslines, and close the gap.',
    tip: 'He drops gates and lets the dogs out. Jump dogs and coolers. Slide under clotheslines.',
    hudPlayer: 'Hearts', hudBoss: 'Lead',
    brief: {
      sub: 'Bunny Man has a head start on his mower and a pack of pit bulls on the road. Every clean jump and slide closes the gap. Every hit lets him pull away.',
      how: [
        '<b>JUMP</b> over pit bulls, coolers, and hurdles. <b>SLIDE</b> under clotheslines.',
        '<b>Grab hot sauce.</b> Each bottle closes the gap a little more.',
        '<b>Catch him.</b> Close the whole gap before you run out of hearts. Four hits and the rabbit gets away. He also pulls away a little the whole time, so keep clearing.'
      ],
      keys: ['<b>Tap JUMP</b> or tap the left side of the road', '<b>Tap SLIDE</b> or tap the right side', { kb: '<b>Space / Up / W</b> jump &middot; <b>Down / S</b> slide' }]
    },
    pre: [
      { who: 'ali', kicker: 'Ali', title: 'The Open Gate', text: 'Ali wakes up to six pit bulls loose in the park and a note taped to her porch: <b>RUN.</b> Down the road, Bunny Man shakes a dog whistle on a riding mower. <b>"Nothing personal, Ali! I just need you out of the way for a few hours!"</b> Behind him, a gate swings open and two more dogs pour out.' },
      { who: 'ali', kicker: 'Running of the Bulls* (*dogs)', title: 'Pamplona, Kentucky', text: 'Ali ties her boots. She is not a runner. She is an engineer. But she can count. Six dogs, one road, one rabbit who thinks he is faster than he is. <b>"A few hours?"</b> she says, and takes off after him. <b>"I\'ll give you four minutes."</b>' }
    ],
    post: [
      { who: 'bunny', kicker: 'Round over', title: 'Caught by the Collar', text: 'She catches the mower\'s rear rack and yanks. Bunny rolls into a mud puddle, dogs everywhere licking his mask. <b>"Okay! Okay! Bad dogs! Who\'s a good—"</b> In his saddlebag: a map of Sun N Fun with six red pins. The dog pens. The pond. Marcus\'s garage. April\'s stage. All marked before today. <b>"I was gonna let \'em out anyway,"</b> he says. <b>"It\'s on the schedule."</b>' },
      { who: 'ali', kicker: 'What it means', title: 'Six Pins', text: 'Ali stares at the map, then at the empty dog pen. The latch did not break. It was oiled last night. <b>"You didn\'t let them out,"</b> she says. <b>"You planned it. You bought the collar with the broken clasp."</b> Bunny Man grins under the mask. <b>"Ain\'t I a stinker?"</b> By the time she looks up from the map, he is gone. The next pin is on the pond.' }
    ],
    clue: { no: 'Exhibit B', title: 'The map with six pins', text: 'A folded park map with six red pins: the main drag, the dog run, the pond, Marcus\'s garage, April\'s stage, and the old woods. Every location was chosen in advance. So was the loose dog collar in Bunny Man\'s saddlebag.', foot: 'Recovered after Chapter II' },
    winTitle: 'Ali Caught the Rabbit', winText: 'She runs him down in the dust and yanks him off the mower. The dogs all sit. Good dogs.', loseHint: 'Jump dogs and coolers. Slide under clotheslines. Chain clean clears together and grab hot sauce to close the gap faster.'
  },
  /* ============================== III ============================== */
  {
    key: 'navy', numeral: 'III', char: 'courtney', title: 'Pond Warfare: Navy Sink', gameTitle: 'Pond Warfare: Navy Sink',
    art: 'art/ch3.jpg', blurb: 'Courtney\'s grid versus Bunny Man\'s homemade navy. Find his boats, call the shots, and sink all three before he sinks your dock.',
    tip: 'Sonar first, then hunt the edges of the block. Every hit on his Flagship counts.',
    hudPlayer: 'Your dock', hudBoss: 'His navy',
    brief: {
      sub: 'Bunny Man hid three boats in the pond: a three-cell Flagship, a two-cell Gunboat, and a one-cell Minnow. Sink all three before he sinks your dock.',
      how: [
        '<b>Tap a square to fire</b> at Bunny Man\'s pond. He fires back after every shot you take, hit or miss, and he hunts around his hits.',
        '<b>Use SONAR</b> (three pings) to scan a 3×3 block. The number tells you how many hull pieces sit in that block. A ping is free: you still fire after it.',
        '<b>Every hit counts.</b> There is no shallow water to bail into: hit his Flagship and it takes the damage.'
      ],
      keys: ['<b>Tap a square</b> to fire', '<b>Tap SONAR</b>, then tap a square', { kb: '<b>Tab + Enter</b> fires from a keyboard' }]
    },
    pre: [
      { who: 'courtney', kicker: 'Courtney', title: 'The Pond Comes Up', text: 'Courtney wakes to water lapping at her porch steps. Somebody opened the pond levy in the night and set a fleet of homemade boats loose in it. The flagship is a white bathtub with rabbit ears and a lantern at the bow. Bunny Man stands on top in his mask, hollering through a megaphone: <b>"Courtney! You sunk my battleship! ... No, wait. I haven\'t sunk yours yet. Give me a minute!"</b>' },
      { who: 'courtney', kicker: 'Pond Warfare: Navy Sink', title: 'Call Your Shots', text: 'The pond is too deep to wade and too dark to see the bottom. Bunny\'s boats are hidden under the lilies, and he has a slingshot full of bottle rockets aimed at Courtney\'s dock. She picks up a flare and a walkie-talkie. <b>"He wants a navy? Fine. I\'ve got a grid and a bad attitude."</b>' }
    ],
    post: [
      { who: 'bunny', kicker: 'Round over', title: 'Flagship Down', text: 'The bathtub goes belly-up in a geyser of pond water. Bunny Man surfaces on a pool noodle, spitting lily pads. <b>"You sunk my flagship! Do you know how long that took to build? ... Three days. In advance. In a shed."</b> In the wreckage, Courtney hooks out a waterproof satchel. Inside: a receipt from the bait shop. Model-boat glue, dog collars, one jousting lance, one fake atomic bomb, and a stage rental. Paid in cash. Two weeks ago.' },
      { who: 'courtney', kicker: 'What it means', title: 'Two Weeks Ago', text: 'Courtney reads the receipt twice. <b>"Every bit of this was bought before the war even ended."</b> Bunny Man stops paddling. For one second the goofy voice drops. <b>"You\'re a good shot, Courtney. Always were. But you\'re aiming at the wrong pond."</b> Then he kicks across the water toward the bait shack. Courtney does not smile. She checks the next line on the receipt. It is for a card game.' }
    ],
    clue: { no: 'Exhibit C', title: 'The bait shop receipt', text: 'One receipt, one date two weeks before the war ended: a ride-on mower, dog collars, model-boat glue, a fake atomic bomb prop, and a rented flatbed stage. Every "accident" in Sun N Fun was bought and paid for in advance.', foot: 'Recovered after Chapter III' },
    winTitle: 'Bunny Man\'s Navy Is on the Bottom', winText: 'The bathtub flagship rolls belly-up in a geyser of pond water. He surfaces on a pool noodle with something waterproof in his hand.',     loseHint: 'Use SONAR (it is free) to narrow down where his boats hide, then work the edges of the block.'
  },
  /* ============================== IV ============================== */
  {
    key: 'rps', numeral: 'IV', char: 'marcus', title: 'Cockroach, Foot, Atomic Bomb', gameTitle: 'Cockroach, Foot, Atomic Bomb',
    art: 'art/ch4.jpg', blurb: 'A card-table classic with clout on the line. Roach survives the bomb. Bomb vaporizes the foot. Foot stomps the roach.',
    tip: 'His ears are only a hint. Still ears lean true. Twitching ears lean lie. He can still fool you.',
    hudPlayer: 'Nerve', hudBoss: 'Health',
    brief: {
      sub: 'Bunny Man wants a game of Cockroach, Foot, Atomic Bomb. Beat him down from 100 health, 34 points at a time. Every round you lose costs 34 nerve, and nerve does not come back. Do not let your own nerve run out.',
      how: [
        '<b>Know the cycle.</b> Cockroach beats Atomic Bomb (roaches survive). Atomic Bomb beats Foot (it vaporizes it). Foot beats Cockroach (stomp).',
        '<b>Read his ears, but do not trust them.</b> Still ears lean toward the truth. Twitching ears lean toward a lie. Hidden ears tell you nothing. He can still bluff you either way, so watch what he has been throwing.',
        '<b>Call it and throw.</b> First to drop the other to zero wins. Ties are replayed.'
      ],
      keys: ['<b>Tap a card</b> to play it', { kb: '<b>1</b> Cockroach &middot; <b>2</b> Foot &middot; <b>3</b> Atomic Bomb' }]
    },
    pre: [
      { who: 'marcus', kicker: 'Marcus', title: 'Somebody\'s Been in the Garage', text: 'Marcus keeps his tools in order. Somebody has been in his garage. The workbench is cleared off, the light is on, and Bunny Man is sitting at the card table like he pays rent. On the table: a giant cockroach in a jar, Marcus\'s old work boot, and a round cartoon bomb with a lit fuse. <b>"Sit down, Marcus. We\'re gonna settle this like gentlemen. Best game of Cockroach, Foot, Atomic Bomb wins."</b>' },
      { who: 'marcus', kicker: 'Cockroach, Foot, Atomic Bomb', title: 'The Rules Are Simple', text: '<b>"Cockroach survives the bomb. Bomb vaporizes the foot. Foot stomps the cockroach."</b> Marcus looks at the roach. The roach looks back. <b>"And if I win? You tell me what you\'re doing in my garage."</b> Bunny Man\'s ears go very still. <b>"If I win, you forget I was ever here."</b>' }
    ],
    post: [
      { who: 'bunny', kicker: 'Round over', title: 'Dead Roach, Dead Bomb, Dead Rabbit', text: 'The card table gives out before Bunny Man does. The jar rolls one way, the fake bomb the other. Under the table, Marcus picks up a rules card written in Bunny Man\'s own hand. On the back: a list of props, a budget, and the words <b>MAKE MARCUS LAUGH. KEEP HIM BUSY TILL APRIL\'S SHOW.</b> <b>"Busy?"</b> Marcus says. <b>"For what?"</b> Bunny Man is already backing out the garage door.' },
      { who: 'marcus', kicker: 'What it means', title: 'A List With a Purpose', text: 'Marcus holds up the card. The ink is the same as the flyer. The same as the six names. <b>"He\'s not just messing with us,"</b> Marcus says. <b>"He\'s keeping us busy. One at a time."</b> He reaches for his phone to call April. Across the park, the stage lights are already glowing. The bass is already thumping. And the whole crowd is already there.' }
    ],
    clue: { no: 'Exhibit D', title: 'The Game Night rules card', text: 'A laminated card in Bunny Man\'s handwriting: the rules of Cockroach, Foot, Atomic Bomb, a props budget, and one note in the margin: "Keep Marcus busy till April\'s show." Each challenge was not an end. It was a way to keep one more friend off the trail.', foot: 'Recovered after Chapter IV' },
    winTitle: 'Marcus Broke the Rabbit', winText: 'The card table folds under the pressure. Something handwritten slides out from under the roach jar.', loseHint: 'His ears only lean true or false, so they can still fool you. Still ears: usually his named move, so counter it. Twitching ears: usually something else. Hidden ears: a coin flip.'
  },
  /* ============================== V ============================== */
  {
    key: 'rap', numeral: 'V', char: 'april', title: 'Ain\'t Funny Man', gameTitle: 'Freestyle vs. Eee-rabbit',
    art: 'art/ch5.jpg', blurb: 'April versus the masked MC called Eee-rabbit. Keep the beat, land the punchline, and figure out what he is really doing on that stage.',
    tip: 'Cardboard speakers, a rented crowd, and a contract. Every bar buys him another second to get away.',
    hudPlayer: 'Flow', hudBoss: 'Clout',
    brief: {
      sub: 'Eee-rabbit (definitely not Bunny Man in a chain) has 92 clout. Four rounds. Tap the beat for your verses, then pick the punchline that ends him.',
      how: [
        '<b>Let him run his mouth.</b> Each round Eee-rabbit drops a verse. Then it is April\'s turn.',
        '<b>Tap the beat.</b> Notes slide toward the gold ring. Tap when a note hits the ring: PERFECT or GOOD scores. Mashing fumbles the next note, so tap on the beat, not at it.',
        '<b>Pick the punchline.</b> After each verse, choose the line that actually answers what he just said. A real punchline hits hard. A weak one barely lands.'
      ],
      keys: ['<b>Tap TAP</b> or the beat lane on the beat', '<b>Tap a punchline</b> when it is your turn', { kb: '<b>Space / Enter</b> tap the beat &middot; <b>1 / 2 / 3</b> punchline' }]
    },
    pre: [
      { who: 'april', kicker: 'April', title: 'The Show Must Go On', text: 'April\'s welcome-home show is supposed to be for the whole park. Halfway through her first song, the house lights go red and a man in a tilted cap, gold chain, and sunglasses struts onto the flatbed. He is wearing a white rabbit mask. <b>"Who\'s this?"</b> the crowd yells. <b>"EEEEE-RABBIT!"</b> he shouts, and the crowd goes wild. April knows that voice. She has patched that voice up after three separate fights.' },
      { who: 'april', kicker: 'Ain\'t Funny Man', title: 'Ain\'t Funny, Is It?', text: 'Eee-rabbit grabs the mic. <b>"April, baby. You got bars? \'Cause I got bunny ears and a lot of money."</b> Behind him, two stagehands are loading the speakers into a van. The speakers are cardboard. April narrows her eyes. <b>"You ain\'t no rapper. You\'re a rabbit in a chain. And this whole show is a front."</b> Eee-rabbit laughs. <b>"Then prove it. Freestyle. First one to lose the crowd loses."</b>' }
    ],
    post: [
      { who: 'april', kicker: 'Round over', title: 'Mic Drop', text: 'Eee-rabbit\'s last bar dies in his throat. The crowd is chanting April\'s name. She steps up, grabs his gold chain, and it comes off in her hand — plastic. <b>"I told you,"</b> she says. <b>"Ain\'t funny, man."</b> Bunny Man tips his sunglasses down. For a flash, his eyes behind the mask are not wild at all. They are calm. Relieved. <b>"No,"</b> he says. <b>"It ain\'t."</b> He flips the mic stand into the crowd, and by the time the lights come up, he is already through the trees behind the stage.' },
      { who: 'april', kicker: 'What it means', title: 'The Long Con', text: 'On the stage floor: a one-night contract signed <b>Eee-rabbit, a.k.a. B. Man.</b> Cash. No address. And a map with one pin left — the old woods behind the park. <b>"He planned every single one of us,"</b> April says. <b>"The flyer. The dogs. The boats. The card game. This show. He wasn\'t hiding from us. He was keeping us busy while he got ready to run."</b> A flashlight clicks on behind her. Leon. <b>"Where\'d he go?"</b> April points at the tree line. <b>"Into the woods."</b>' }
    ],
    clue: { no: 'Exhibit E', title: 'The Eee-rabbit contract', text: 'A one-night performance contract for "Eee-rabbit, a.k.a. B. Man," paid in cash. The crowd was mostly paid extras and borrowed mannequins. The rap battle was never about winning. It was a stage show to keep every eye in Sun N Fun on April while Bunny Man got ready to disappear into the old woods.', foot: 'Recovered after Chapter V' },
    winTitle: 'April Won the Battle. Eee-rabbit Ran.', winText: 'The crowd is chanting her name. Eee-rabbit\'s chain snaps off in her hand, and he is already through the trees behind the stage.', loseHint: 'Tap when the note hits the gold ring. Then pick the punchline that answers what he actually said. "Ain\'t funny, man" is the key.'
  },
  /* ============================== VI ============================== */
  {
    key: 'woods', numeral: 'VI', char: 'leon', title: 'Leon\'s Last Match', gameTitle: 'Push-Ups, Three Legs and Virtual Reality',
    art: 'art/ch6.jpg', blurb: 'A push-up contest becomes a three-legged race, then a chase in the dark. Then Bunny Man drags Leon into a virtual reality showdown: a street fight, an old-school car chase, and one last surprise.',
    tip: 'Every stage shows its own buttons. Read them and keep your feet under you.',
    hudPlayer: 'Health', hudBoss: 'Health',
    brief: {
      sub: 'This is the last one. Beat Bunny Man at push-ups, beat him in a three-legged race, catch him in the woods, then beat him inside a virtual reality game: one street fight and one old-school top-down car chase. Beat him there and he quits.',
      how: [
        '<b>Push-ups.</b> Alternate the LEFT ARM and RIGHT ARM buttons. First to 12 wins. Do not tap the same arm twice.',
        '<b>Three-legged race.</b> You are tied to the rabbit. Alternate LEFT FOOT and RIGHT FOOT to the tree line. Then hold LIGHT to close his lead, let go to recharge, and JUMP roots and junk to catch him in the woods.',
        '<b>Virtual reality.</b> In the street fight, tap BLOCK when he winds up and answer with PUNCH and KICK. In the car game, your car drives itself: steer LEFT and RIGHT, BRAKE to tighten a turn, and ram Bunny Man\'s purple car three times while you dodge the cops.'
      ],
      keys: ['<b>Tap the two buttons</b> shown on screen for push-ups and the race', '<b>Tap BLOCK / PUNCH / KICK</b> in the street fight', '<b>Hold LEFT / RIGHT</b> and use JUMP, LIGHT or BRAKE when the stage shows it']
    },
    pre: [
      { who: 'leon', kicker: 'Leon', title: 'The Rock at the Tree Line', text: 'Leon follows the tracks out of the woods to the flat rock at the tree line. Bunny Man is there, doing push-ups in the moonlight. He counts them out loud. <b>\"Forty-one... forty-two... Oh, hey, Leon. Push-up contest. First one to quit buys the other a tank of gas.\"</b>' },
      { who: 'bunny', kicker: 'Leon\'s Last Match', title: 'Double or Nothing', text: 'Leon drops and puts his hands on the rock. He gets to twelve. Bunny Man gets to seven and flops onto the grass. <b>\"Push-ups are boring anyway!\"</b> He pulls a rope out of his overalls and ties his ankle to Leon\'s. <b>\"Three-legged race. To the tree line. Double or nothing!\"</b>' },
      { who: 'bunny', kicker: 'Catch Me If You Can', title: 'The Rabbit Bolts', text: 'At the tree line Bunny Man yanks the rope loose and spins around. <b>\"Good race, Leon! Now catch me if you can!\"</b> He is gone between the pines before Leon can grab him. A low voice carries out of the dark, sing-song: <b>\"Run, rabbit, rabbit, run...\"</b> Leon picks up his flashlight and follows.' }
    ],
    post: [],
    clue: { no: 'Exhibit F', title: 'The mask on the wall', text: 'A cracked white rabbit mask with long ears, hung on one iron nail in Leon\'s living room. It has not moved since the night he walked out of the woods alone. No statement was given. No body was found. The file stays open. The mask stays on the wall.', foot: 'Recovered after Chapter VI' },
    winTitle: 'The Rabbit Called It Quits', winText: 'Bunny Man pulls off the headset and says the words Leon never expected. Then everything goes white, slow and bright, and someone wakes up in a tent.', loseHint: 'The woods are the only place to lose the chapter: hold LIGHT while the beam is on him, recharge the battery, and jump the roots and junk. In virtual reality he gives you a rematch.'
  }
];

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

/* ---------- ending script ---------- */
const ENDING_BEATS = [
  { bg: null, text: 'The screen goes white.' },
  { bg: 'camp', dark: false, text: 'The woods were a game. The mask was a game. The whole long night was a game.' },
  { bg: 'camp', dark: false, text: 'The white fades into canvas. A lantern. Bug spray and Doritos. Four boys in sleeping bags in a tent at summer camp.' },
  { bg: 'camp', dark: false, text: 'A teenager sits up, breathing hard. He just dreamed he was a rabbit. He just dreamed he beat all of them. He just dreamed Leon made him quit.' },
  { bg: 'camp', dark: false, text: 'Leon is already awake. So is Clyde. Marcus has the flashlight.' },
  { bg: 'camp', dark: false, text: '"You were dreaming again, man," Leon says. "Go to bed."' },
  { bg: 'camp', dark: false, text: '"Silly rabbit," Clyde mumbles, and pulls his sleeping bag over his head.' },
  { bg: 'camp', dark: false, text: 'The white rabbit mask stays on the tent floor. In the morning it is only paper and string. Nothing on the wall. Nothing in the woods. Just four friends, a long night, and one kid who needs to go to bed.' }
];

/* ==========================================================================
   SOUND: everything is built in with Web Audio. No files.
   ========================================================================== */
const Sound = (() => {
  let ctx = null, master = null, noiseBuf = null;
  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = save.muted ? 0 : .9;
      master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.2), ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; }
    return ctx;
  }
  function unlock() { const c = ensure(); if (c && c.state === 'suspended') { try { c.resume(); } catch (e) { } } return c; }
  function setMuted(m) {
    save.muted = !!m; persist();
    if (ctx && master) { try { master.gain.setTargetAtTime(save.muted ? 0 : .9, ctx.currentTime, .02); } catch (e) { master.gain.value = save.muted ? 0 : .9; } }
    const btn = $('#tb-sound'); if (btn) btn.classList.toggle('muted', save.muted);
  }
  function toneAt(when, o) {
    if (!ctx || save.muted) return;
    const t = Math.max(when, ctx.currentTime + .002);
    const dur = o.dur || .15, vol = o.vol === undefined ? .15 : o.vol;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(Math.max(20, o.f), t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + dur);
    const atk = o.attack === undefined ? .006 : o.attack;
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(.0002, vol), t + Math.min(atk, dur * .5));
    if (o.hold) { g.gain.setValueAtTime(Math.max(.0002, vol), t + dur * o.hold); }
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    osc.connect(g); g.connect(master);
    osc.start(t); osc.stop(t + dur + .04);
  }
  function noiseAt(when, o) {
    if (!ctx || save.muted) return;
    const t = Math.max(when, ctx.currentTime + .002);
    const dur = o.dur || .15, vol = o.vol === undefined ? .12 : o.vol;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.freq || 1200, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(Math.max(30, o.f2), t + dur);
    f.Q.value = o.q === undefined ? .8 : o.q;
    const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(.0002, vol), t + .006);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t, Math.random() * .5); src.stop(t + dur + .03);
  }
  function tone(o) { const c = unlock(); if (!c) return; toneAt(c.currentTime + (o.delay || 0), o); }
  function noise(o) { const c = unlock(); if (!c) return; noiseAt(c.currentTime + (o.delay || 0), o); }
  function play(name) {
    if (save.muted) return;
    const c = unlock(); if (!c) return;
    const t = c.currentTime + .001;
    switch (name) {
      case 'click': tone({ f: 640, f2: 420, dur: .055, type: 'triangle', vol: .1 }); break;
      case 'lane': tone({ f: 520 + Math.random() * 60, f2: 660, dur: .06, type: 'triangle', vol: .09 }); break;
      case 'page': noise({ dur: .09, vol: .06, freq: 2400, q: .6 }); break;
      case 'locked': tone({ f: 150, f2: 110, dur: .12, type: 'square', vol: .07 }); break;
      case 'whoosh': noise({ dur: .22, vol: .12, freq: 700, f2: 2200, q: 1.2 }); break;
      case 'jump': tone({ f: 300, f2: 690, dur: .16, type: 'sine', vol: .16 }); break;
      case 'slide': noise({ dur: .28, vol: .13, freq: 950, f2: 420, q: .7 }); break;
      case 'step': noise({ dur: .05, vol: .05, freq: 520, q: .7 }); break;
      case 'chili': tone({ f: 880, dur: .09, type: 'triangle', vol: .16 }); tone({ f: 1320, dur: .12, type: 'triangle', vol: .14, delay: .07 }); break;
      case 'clear': tone({ f: 660, f2: 990, dur: .1, type: 'triangle', vol: .12 }); noise({ dur: .08, vol: .06, freq: 2600, q: .7 }); break;
      case 'stumble': noise({ dur: .26, vol: .24, freq: 340, type: 'lowpass', q: .8 }); tone({ f: 170, f2: 70, dur: .26, type: 'sawtooth', vol: .14 }); break;
      case 'strikeHit': tone({ f: 150, f2: 48, dur: .22, type: 'square', vol: .22 }); noise({ dur: .16, vol: .2, freq: 850, q: .6 }); tone({ f: 520, f2: 240, dur: .1, type: 'triangle', vol: .12 }); break;
      case 'perfect': tone({ f: 880, dur: .12, type: 'triangle', vol: .17 }); tone({ f: 1174.7, dur: .14, type: 'triangle', vol: .15, delay: .06 }); tone({ f: 1760, dur: .22, type: 'triangle', vol: .13, delay: .12 }); noise({ dur: .12, vol: .08, freq: 3200, q: .8 }); break;
      case 'block': noise({ dur: .16, vol: .2, freq: 1900, q: 2.4 }); tone({ f: 230, f2: 120, dur: .16, type: 'square', vol: .15 }); break;
      case 'hurt': tone({ f: 240, f2: 85, dur: .24, type: 'sawtooth', vol: .15 }); noise({ dur: .16, vol: .16, freq: 420, type: 'lowpass', q: .8 }); break;
      case 'miss': tone({ f: 200, f2: 140, dur: .1, type: 'square', vol: .07 }); break;
      case 'splash': noise({ dur: .34, vol: .2, freq: 1200, f2: 320, q: .5 }); tone({ f: 180, f2: 70, dur: .2, type: 'sine', vol: .12 }); break;
      case 'boom': noise({ dur: .6, vol: .32, freq: 620, f2: 70, type: 'lowpass', q: .7 }); tone({ f: 110, f2: 34, dur: .55, type: 'sine', vol: .34 }); noise({ dur: .2, vol: .14, freq: 2600, q: .7, delay: .03 }); break;
      case 'sonar': tone({ f: 1318, dur: .11, type: 'sine', vol: .13 }); tone({ f: 1318, dur: .09, type: 'sine', vol: .06, delay: .16 }); tone({ f: 1318, dur: .08, type: 'sine', vol: .03, delay: .3 }); break;
      case 'tapGood': noise({ dur: .07, vol: .14, freq: 1900, q: .9 }); tone({ f: 392, dur: .06, type: 'triangle', vol: .07 }); break;
      case 'tapPerfect': noise({ dur: .08, vol: .17, freq: 2600, q: .9 }); tone({ f: 659.3, dur: .1, type: 'triangle', vol: .13 }); tone({ f: 987.8, dur: .14, type: 'triangle', vol: .11, delay: .04 }); break;
      case 'crowd': noise({ dur: .7, vol: .14, freq: 1100, q: .45 }); noise({ dur: .5, vol: .08, freq: 2400, q: .5, delay: .08 }); break;
      case 'crowdBig': noise({ dur: 1.1, vol: .2, freq: 1000, q: .4 }); noise({ dur: .8, vol: .1, freq: 2600, q: .5, delay: .12 }); tone({ f: 392, dur: .2, type: 'triangle', vol: .08, delay: .1 }); tone({ f: 523.3, dur: .3, type: 'triangle', vol: .08, delay: .2 }); break;
      case 'boo': tone({ f: 210, f2: 130, dur: .55, type: 'sawtooth', vol: .09 }); noise({ dur: .55, vol: .08, freq: 420, q: .6 }); break;
      case 'rpsWin': noise({ dur: .12, vol: .18, freq: 700, q: .6 }); tone({ f: 330, f2: 660, dur: .14, type: 'triangle', vol: .14 }); break;
      case 'rpsLose': noise({ dur: .16, vol: .18, freq: 360, type: 'lowpass', q: .8 }); tone({ f: 220, f2: 110, dur: .2, type: 'sawtooth', vol: .1 }); break;
      case 'rpsTie': tone({ f: 392, dur: .1, type: 'triangle', vol: .1 }); tone({ f: 392, dur: .1, type: 'triangle', vol: .1, delay: .11 }); break;
      case 'lightOn': tone({ f: 780, f2: 1100, dur: .05, type: 'square', vol: .05 }); break;
      case 'duck': tone({ f: 700, f2: 200, dur: .22, type: 'sine', vol: .1 }); noise({ dur: .2, vol: .08, freq: 500, q: .7 }); break;
      case 'thump': tone({ f: 120, f2: 46, dur: .14, type: 'sine', vol: .2 }); break;
      case 'win':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone({ f, dur: i === 3 ? .5 : .18, type: 'triangle', vol: .15, delay: i * .11 }));
        tone({ f: 261.6, dur: .55, type: 'sine', vol: .12, delay: .06 }); noise({ dur: .4, vol: .07, freq: 3000, q: .5, delay: .2 }); break;
      case 'lose':
        [329.6, 293.7, 261.6, 196].forEach((f, i) => tone({ f, dur: i === 3 ? .5 : .2, type: 'sawtooth', vol: .09, delay: i * .14 })); break;
      case 'final':
        [130.8, 196, 261.6, 392].forEach((f, i) => tone({ f, dur: 1.4, type: 'sine', vol: .12, delay: i * .18, attack: .15 })); noise({ dur: 1.4, vol: .07, freq: 500, q: .5, delay: .1 }); break;
    }
  }
  return { ensure, unlock, setMuted, tone, noise, play, toneAt, noiseAt, isReady: () => !!ctx && ctx.state === 'running' };
})();

/* ---------- built-in music ---------- */
const Music = (() => {
  let timer = null, step = 0, nextT = 0, track = null, name = '';
  const TRACKS = {
    title: { bpm: 72, vol: .8, kick: 'x...............', snare: '', hat: '....x.......x...', bass: [110, 0, 0, 0, 0, 0, 0, 0, 98, 0, 0, 0, 130.81, 0, 0, 0, 87.31, 0, 0, 0, 0, 0, 0, 0, 98, 0, 0, 0, 110, 0, 0, 0], lead: [0, 0, 0, 0, 329.63, 0, 0, 0, 0, 0, 0, 0, 392, 0, 0, 0, 0, 0, 0, 0, 293.66, 0, 0, 0, 0, 0, 0, 0, 329.63, 0, 0, 0], leadWave: 'sine', leadVol: .07, bassVol: .16 },
    joust: { bpm: 112, vol: .8, kick: 'x..x..x.x..x..x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', bass: [110, 0, 110, 0, 130.81, 0, 110, 0, 98, 0, 110, 130.81, 0, 146.83, 110, 0], bassWave: 'triangle', lead: [0, 0, 0, 440, 0, 0, 0, 0, 0, 0, 0, 392, 0, 0, 0, 0], leadWave: 'triangle', leadVol: .05 },
    run: { bpm: 128, vol: .85, kick: 'x...x...x..x.x..', snare: '....x.......x...', hat: 'xxxxxxxxxxxxxxxx', bass: [110, 0, 110, 0, 130.81, 0, 110, 0, 146.83, 0, 130.81, 0, 110, 98, 110, 0], bassWave: 'sawtooth', bassVol: .12, lead: [0, 0, 0, 0, 0, 0, 587.33, 0, 0, 0, 0, 0, 440, 0, 0, 0], leadWave: 'triangle', leadVol: .045 },
    navy: { bpm: 86, vol: .75, kick: 'x.......x.......', snare: '....x.......x...', hat: '..x...x...x...x.', bass: [87.31, 0, 0, 0, 98, 0, 0, 0, 110, 0, 0, 0, 87.31, 0, 98, 0], bassWave: 'triangle', lead: [0, 0, 440, 0, 0, 0, 523.25, 0, 0, 0, 440, 0, 392, 0, 0, 0], leadWave: 'sine', leadVol: .055 },
    rps: { bpm: 98, vol: .8, kick: 'x..x....x.x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', bass: [82.41, 0, 82.41, 0, 0, 98, 0, 0, 110, 0, 0, 82.41, 0, 73.42, 0, 98], bassWave: 'triangle' },
    rap: { bpm: 107, vol: .9, kick: 'x..x......x..x..', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', bass: [55, 0, 0, 55, 0, 0, 65.41, 0, 55, 0, 0, 55, 0, 49, 0, 55], bassWave: 'triangle', bassVol: .2, lead: [0, 0, 0, 0, 0, 0, 220, 0, 0, 0, 0, 196, 0, 0, 0, 0], leadWave: 'triangle', leadVol: .05 },
    woods: { bpm: 118, vol: .8, kick: 'x...x.x...x.x...', snare: '....x.......x...', hat: 'x.xxx.xxx.xxx.xx', bass: [65.41, 0, 65.41, 0, 73.42, 0, 65.41, 0, 82.41, 0, 73.42, 0, 65.41, 0, 55, 0], bassWave: 'sawtooth', bassVol: .11, lead: [0, 0, 0, 659.25, 0, 0, 0, 0, 0, 0, 0, 0, 587.33, 0, 0, 0], leadWave: 'triangle', leadVol: .04 }
  };
  function schedule(tr, s, t) {
    const v = tr.vol || .8;
    if (tr.kick && tr.kick[s % tr.kick.length] === 'x') { Sound.toneAt(t, { f: 128, f2: 43, dur: .15, type: 'sine', vol: .32 * v }); Sound.noiseAt(t, { dur: .06, vol: .06 * v, freq: 120, type: 'lowpass', q: .7 }); }
    if (tr.snare && tr.snare[s % tr.snare.length] === 'x') { Sound.noiseAt(t, { dur: .11, vol: .14 * v, freq: 1850, q: .8 }); Sound.toneAt(t, { f: 190, f2: 140, dur: .06, type: 'triangle', vol: .07 * v }); }
    if (tr.hat && tr.hat[s % tr.hat.length] === 'x') Sound.noiseAt(t, { dur: .028, vol: .045 * v, freq: 7600, type: 'highpass', q: .8 });
    if (tr.bass && tr.bass[s % tr.bass.length]) Sound.toneAt(t, { f: tr.bass[s % tr.bass.length], dur: .22, type: tr.bassWave || 'triangle', vol: (tr.bassVol || .15) * v, attack: .012, hold: .5 });
    if (tr.lead && tr.lead[s % tr.lead.length]) Sound.toneAt(t, { f: tr.lead[s % tr.lead.length], dur: .34, type: tr.leadWave || 'sine', vol: (tr.leadVol || .05) * v, attack: .02, hold: .4 });
  }
  function tick() {
    const c = Sound.ensure(); if (!c || !track) return;
    if (c.state !== 'running') { nextT = c.currentTime + .05; return; }
    if (nextT < c.currentTime - .2) nextT = c.currentTime + .05;
    const dur = 60 / track.bpm / 4;
    while (nextT < c.currentTime + .14) { if (!save.muted) schedule(track, step, nextT); step++; nextT += dur; }
  }
  function start(n) {
    if (name === n && timer) return;
    stop(); name = n; track = TRACKS[n]; if (!track) return; step = 0; const c = Sound.unlock(); nextT = c ? c.currentTime + .08 : 0;
    timer = setInterval(tick, 28);
  }
  function stop() { if (timer) clearInterval(timer); timer = null; track = null; name = ''; }
  return { start, stop, current: () => name };
})();

/* ==========================================================================
   SVG ART (inline, no emoji)
   ========================================================================== */
const SVG = {
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><circle cx="12" cy="16" r="1.3" fill="currentColor" stroke="none"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>'
};
const NAVY_ICONS = {
  miss: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.2c0 4-4.2 5.2-4.2 8.3a4.2 4.2 0 0 0 8.4 0c0-3.1-4.2-4.3-4.2-8.3z"/><path d="M3 19.2c1.6-1.1 2.7-1.1 4.2 0s2.7 1.1 4.2 0 2.7-1.1 4.2 0 2.7 1.1 4.2 0"/></svg>',
  hit: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.7 1.6c.7 4.2 5.2 5.8 5.2 11a5.9 5.9 0 0 1-11.8 0c0-2.1 1-3.6 2.3-4.7-.1 2.1.6 3.5 1.8 3.7-.3-3.5.2-7.2 2.5-10z"/><path d="M12 13.7c1.8 1.4 2.6 2.7 2.6 4.1a2.6 2.6 0 0 1-5.2 0c0-1.3.8-2.5 2.6-4.1z" fill="#ffe3a8" opacity=".85"/></svg>',
  dud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="8" cy="15" r="3"/><circle cx="15.2" cy="9" r="2.2"/><circle cx="16" cy="16.2" r="1.4"/></svg>'
};
const RPS_ICON = {
  roach: '<svg viewBox="0 0 120 120" aria-hidden="true"><defs><radialGradient id="lldRoach" cx="38%" cy="30%" r="78%"><stop offset="0" stop-color="#c27a43"/><stop offset=".55" stop-color="#7d401c"/><stop offset="1" stop-color="#35170a"/></radialGradient></defs><g fill="none" stroke="#190b06" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M47 53 C36 46 31 34 19 30 L12 42"/><path d="M44 66 C32 64 23 66 13 77 L24 84"/><path d="M48 78 C36 82 29 91 25 103 L38 103"/><path d="M73 53 C84 46 89 34 101 30 L108 42"/><path d="M76 66 C88 64 97 66 107 77 L96 84"/><path d="M72 78 C84 82 91 91 95 103 L82 103"/><path d="M53 40 C47 29 40 20 26 15" stroke-width="3.4"/><path d="M67 40 C73 29 80 20 94 15" stroke-width="3.4"/></g><ellipse cx="60" cy="70" rx="24" ry="33" fill="url(#lldRoach)" stroke="#190b06" stroke-width="4.5"/><path d="M37 61 Q60 71 83 61 M36 73 Q60 83 84 73 M40 85 Q60 93 80 85" fill="none" stroke="#2b1309" stroke-width="2.6" opacity=".72"/><ellipse cx="60" cy="39" rx="17" ry="14" fill="#5d2e15" stroke="#190b06" stroke-width="4.5"/><ellipse cx="53" cy="36" rx="3.6" ry="4.4" fill="#100704"/><ellipse cx="67" cy="36" rx="3.6" ry="4.4" fill="#100704"/><path d="M52 47 Q60 53 68 47" fill="none" stroke="#190b06" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="51" cy="57" rx="6" ry="12" fill="#fff" opacity=".17" transform="rotate(-20 51 57)"/><ellipse cx="65" cy="94" rx="3" ry="7" fill="#190b06" opacity=".5"/></svg>',
  foot: '<svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="lldBoot" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d08a4a"/><stop offset=".55" stop-color="#955221"/><stop offset="1" stop-color="#5e3015"/></linearGradient></defs><path d="M18 86 H104 V101 H18 Z" fill="#2a1b12" stroke="#150a05" stroke-width="4.5" stroke-linejoin="round"/><path d="M23 101 v8 h9 v-8 M38 101 v8 h9 v-8 M53 101 v8 h9 v-8 M68 101 v8 h9 v-8 M83 101 v8 h9 v-8 M96 101 v7 h8 v-7" fill="none" stroke="#150a05" stroke-width="4" stroke-linecap="round"/><path d="M27 25 h35 c3 0 5 2 5 5 l3 24 c1 6 7 8 15 10 c9 2 13 9 13 17 v5 H24 l-4-9 Z" fill="url(#lldBoot)" stroke="#190b05" stroke-width="4.5" stroke-linejoin="round"/><path d="M24 86 H96" fill="none" stroke="#190b05" stroke-width="3" opacity=".55"/><path d="M75 69 c7 2 15 5 19 11" fill="none" stroke="#f1b876" stroke-width="3" stroke-linecap="round" opacity=".6"/><g fill="none" stroke="#f4dfb7" stroke-width="3.2" stroke-linecap="round"><path d="M34 38 l23 5 M33 49 l24 5 M32 60 l24 5"/></g><g fill="#2a1b12"><circle cx="34" cy="38" r="2.5"/><circle cx="57" cy="43" r="2.5"/><circle cx="33" cy="49" r="2.5"/><circle cx="57" cy="54" r="2.5"/><circle cx="32" cy="60" r="2.5"/><circle cx="56" cy="65" r="2.5"/></g><path d="M34 31 l22 4" fill="none" stroke="#ffe1b0" stroke-width="2.6" stroke-linecap="round" opacity=".5"/></svg>',
  bomb: '<svg viewBox="0 0 120 120" aria-hidden="true"><defs><radialGradient id="lldBomb" cx="36%" cy="30%" r="78%"><stop offset="0" stop-color="#5b7c57"/><stop offset=".5" stop-color="#22362a"/><stop offset="1" stop-color="#0c1310"/></radialGradient></defs><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M68 33 C76 23 83 21 90 13" stroke="#d4ad72" stroke-width="4.5"/><path d="M90 13 l-7-7 M90 13 l3-10 M90 13 l9-5 M90 13 l10 3 M90 13 l-2 10" stroke="#ffd15c" stroke-width="3.4"/><rect x="49" y="25" width="27" height="13" rx="3" fill="#3c3c3c" stroke="#120d08" stroke-width="4.5" transform="rotate(22 62 31)"/><circle cx="56" cy="70" r="34" fill="url(#lldBomb)" stroke="#0c0a07" stroke-width="4.5"/></g><g transform="translate(56 70)" fill="#ffd447"><circle r="4.2"/><path d="M0-4.5 L-6.5-18.5 A19.5 19.5 0 0 1 10-17.5 Z" transform="rotate(0)"/><path d="M0-4.5 L-6.5-18.5 A19.5 19.5 0 0 1 10-17.5 Z" transform="rotate(120)"/><path d="M0-4.5 L-6.5-18.5 A19.5 19.5 0 0 1 10-17.5 Z" transform="rotate(240)"/></g><ellipse cx="45" cy="55" rx="8" ry="5" fill="#fff" opacity=".18" transform="rotate(-28 45 55)"/></svg>'
};

/* ==========================================================================
   APP SHELL: screens, title, chapter select, story, case file, ending
   ========================================================================== */
const App = { screen: 'title', caseReturn: 'title', story: null, ending: null, pending: null, endingActive: false };
const SCREEN_IDS = { title: 'screen-title', chapters: 'screen-chapters', story: 'screen-story', game: 'screen-game', casefile: 'screen-case', ending: 'screen-ending' };

function showScreen(name) {
  if (App.screen === 'title' && name !== 'title') TitleFx.stop();
  App.screen = name;
  $$('.screen').forEach(el => el.classList.toggle('is-active', el.id === SCREEN_IDS[name]));
  document.body.dataset.screen = name;
  const labels = { title: 'Chapters', chapters: 'Title', story: 'Chapters', game: 'Quit', casefile: App.caseReturn === 'title' ? 'Title' : 'Chapters', ending: 'Title' };
  $('#tb-back-label').textContent = labels[name] || 'Back';
  if (name === 'title') { TitleFx.start(); renderTitle(); }
  if (name === 'chapters') renderChapters();
  if (name === 'casefile') renderCase();
}

function showTitle() {
  stopStory(); Ending.stop(); App.endingActive = false;
  $('#ending-final').hidden = true;
  Music.start('title');
  showScreen('title');
}

function openCase(from) {
  App.caseReturn = from === 'ending' ? 'title' : from;
  Sound.play('page');
  showScreen('casefile');
}

function goBack() {
  Sound.play('click');
  if (App.screen === 'chapters') { showTitle(); return; }
  if (App.screen === 'story') { stopStory(); showScreen('chapters'); Music.start('title'); return; }
  if (App.screen === 'game') { quitGame(); showScreen('chapters'); Music.start('title'); return; }
  if (App.screen === 'casefile') { const r = App.caseReturn; if (r === 'chapters') { showScreen('chapters'); Music.start('title'); } else showTitle(); return; }
  if (App.screen === 'ending') { showTitle(); return; }
  showTitle();
}

/* ---------- title ---------- */
function renderTitle() {
  const btn = $('#btn-continue');
  if (completedCount() === 0) btn.textContent = 'Begin the Story';
  else if (allDone()) btn.textContent = 'Watch the Ending';
  else btn.textContent = 'Continue — Chapter ' + ROMAN[nextChapter()];
}
function titleContinue() {
  Sound.play('click');
  if (completedCount() === 0) startStory(0, 'pre');
  else if (allDone()) Ending.play();
  else startStory(nextChapter(), 'pre');
}

const TitleFx = (() => {
  let cv, cx, raf = 0, on = false, parts = [], W = 0, H = 0, last = 0, reduced = false;
  function resize() { if (!cv) return; const d = Math.min(2, window.devicePixelRatio || 1); W = window.innerWidth; H = window.innerHeight; cv.width = Math.round(W * d); cv.height = Math.round(H * d); cx.setTransform(d, 0, 0, d, 0, 0); }
  function spawn(init) { return { x: rnd(W * .08, W * .98), y: init ? rnd(H * .2, H) : rnd(H * .55, H * 1.02), r: rnd(.8, 2.6), vx: rnd(8, 28), vy: -rnd(6, 26), a: rnd(.2, .85), ph: rnd(TAU), sp: rnd(.5, 1.6) }; }
  function frame(t) {
    if (!on) return; raf = requestAnimationFrame(frame);
    if (!W || !H) resize();
    const dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
    cx.clearRect(0, 0, W, H);
    for (const p of parts) {
      if (!reduced) { p.x += p.vx * dt; p.y += p.vy * dt; p.ph += p.sp * dt; if (p.y < -10 || p.x > W + 10) Object.assign(p, spawn(false)); }
      const a = p.a * (.55 + .45 * Math.sin(p.ph * 1.7));
      cx.globalAlpha = Math.max(0, a);
      const g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5); g.addColorStop(0, 'rgba(255,205,120,.95)'); g.addColorStop(.35, 'rgba(255,170,70,.4)'); g.addColorStop(1, 'rgba(255,150,50,0)');
      cx.fillStyle = g; cx.beginPath(); cx.arc(p.x, p.y, p.r * 5, 0, TAU); cx.fill();
      cx.globalAlpha = Math.min(1, a * 1.5); cx.fillStyle = '#ffe6b0'; cx.beginPath(); cx.arc(p.x, p.y, p.r * .55, 0, TAU); cx.fill();
    }
    cx.globalAlpha = 1;
  }
  function start() {
    cv = $('#title-fx'); if (!cv) return; cx = cv.getContext('2d'); on = true; reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    resize(); if (!parts.length) { for (let i = 0; i < 46; i++) parts.push(spawn(true)); }
    cancelAnimationFrame(raf); last = 0; raf = requestAnimationFrame(frame);
  }
  function stop() { on = false; cancelAnimationFrame(raf); if (cx) { cx.clearRect(0, 0, W, H); } }
  return { start, stop, resize };
})();

/* ---------- chapters ---------- */
function renderChapters() {
  const grid = $('#chapter-grid');
  const done = completedCount();
  $('#chapter-progress').innerHTML = '<span>Rounds won</span><b>' + done + ' / 6</b>';
  grid.innerHTML = CHAPTERS.map((ch, i) => {
    const locked = !isUnlocked(i), won = !!save.completed[i];
    const char = CHARS[ch.char];
    return '<button class="chapter-card' + (locked ? ' locked' : '') + '" data-i="' + i + '" type="button" aria-label="Chapter ' + ch.numeral + ', ' + ch.title + (locked ? ', locked' : '') + '">' +
      '<div class="cc-art" style="background-image:url(\'' + ch.art + '\')">' +
      '<span class="cc-num">' + ch.numeral + '</span><span class="cc-char-tag">' + char.name + ' &middot; ' + char.role + '</span>' +
      '<img class="cc-portrait" src="' + char.img + '" alt="' + char.name + '" loading="lazy">' +
      '</div>' +
      '<div class="cc-body"><h3 class="cc-title">' + ch.title + '</h3><div class="cc-game">' + ch.gameTitle + '</div>' +
      '<p class="cc-desc">' + ch.blurb + '</p>' +
      '<div class="cc-foot"><span class="cc-pill' + (won ? ' won' : '') + '">' + (won ? SVG.check + ' Won' : locked ? 'Locked' : 'Ready') + '</span>' +
      '<span class="cc-play">' + (locked ? '' : (won ? 'Replay ' : 'Play ') + SVG.play) + '</span></div></div>' +
      (locked ? '<div class="cc-lock">' + SVG.lock + '<span>Locked</span><small>Beat Chapter ' + ROMAN[i - 1] + ' first</small></div>' : '') +
      '</button>';
  }).join('');
  grid.querySelectorAll('.chapter-card').forEach(card => {
    card.addEventListener('click', () => {
      const i = +card.dataset.i;
      if (!isUnlocked(i)) { card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); Sound.play('locked'); return; }
      Sound.play('click'); startStory(i, 'pre');
    });
  });
  let foot = '';
  if (allDone()) foot += '<button class="btn" id="ch-end" type="button">Watch the Ending Again</button>';
  foot += '<button class="btn ghost" id="ch-case" type="button">Open the Case File</button>';
  foot += '<a class="text-link" href="/games.html">All LeonLink games</a>';
  $('#chapters-foot').innerHTML = foot;
  const endBtn = $('#ch-end'); if (endBtn) endBtn.addEventListener('click', () => { Sound.play('click'); Ending.play(); });
  $('#ch-case').addEventListener('click', () => openCase('chapters'));
  const inner = $('.chapters-inner'); if (inner) inner.scrollTop = 0;
}

/* ---------- story ---------- */
const Story = { idx: 0, phase: 'pre', queue: [], i: 0, busy: false, timer: 0, bgOn: 0 };
$('#story-bg-a').style.backgroundImage = 'url(art/ch1.jpg)';
function stopStory() { clearTimeout(Story.timer); Story.busy = false; if (App.story) { App.story = null; } }
function startStory(idx, phase) {
  const ch = CHAPTERS[idx];
  const q = phase === 'pre' ? ch.pre : ch.post;
  if (!q || !q.length) { if (phase === 'post') { if (idx === 5) Ending.play(); else startStory(idx + 1, 'pre'); } return; }
  App.story = { idx, phase, queue: q, i: 0, busy: false, timer: 0 };
  $('#story-chapter').innerHTML = '<b>Chapter ' + ch.numeral + '</b> &middot; ' + ch.title;
  const dots = $('#story-dots'); dots.innerHTML = q.map((_, i) => '<i class="story-dot' + (i === 0 ? ' on' : '') + '"></i>').join('');
  $('#story-bg-a').classList.remove('on'); $('#story-bg-b').classList.remove('on'); Story.bgOn = 0;
  showScreen('story');
  Story.i = 0; setStoryBeat(0, true);
  try { $('#story-body').scrollIntoView; } catch (e) { }
}
function paintStoryBg(art) {
  const a = $('#story-bg-a'), b = $('#story-bg-b');
  const next = Story.bgOn === 0 ? b : a, cur = Story.bgOn === 0 ? a : b;
  next.style.backgroundImage = 'url(' + art + ')';
  next.style.opacity = '0'; next.classList.remove('on'); void next.offsetWidth;
  next.style.opacity = ''; next.classList.add('on'); cur.classList.remove('on');
  Story.bgOn = Story.bgOn === 0 ? 1 : 0;
}
function setStoryBeat(i, instant) {
  const st = App.story; if (!st) return;
  const ch = CHAPTERS[st.idx], beat = st.queue[i];
  const card = $('#story-card');
  const paint = () => {
    const who = CHARS[beat.who || ch.char] || CHARS[ch.char];
    $('#story-portrait-img').src = who.img; $('#story-portrait-img').alt = who.name;
    $('#story-kicker').textContent = beat.kicker;
    $('#story-title').textContent = beat.title;
    $('#story-body').innerHTML = beat.text;
    const last = i === st.queue.length - 1;
    $('#story-next').textContent = last ? (st.phase === 'pre' ? 'How to Play' : (st.idx < 5 ? 'Next: ' + CHAPTERS[st.idx + 1].title : 'Continue')) : 'Continue';
    $$('#story-dots .story-dot').forEach((d, k) => d.classList.toggle('on', k <= i));
    card.scrollTop = 0;
    card.classList.remove('leaving'); card.classList.remove('entering'); void card.offsetWidth; card.classList.add('entering');
  };
  if (instant) { paintStoryBg(ch.art); paint(); return; }
  card.classList.add('leaving');
  clearTimeout(st.timer);
  st.timer = setTimeout(() => { paint(); st.busy = false; }, 170);
  st.busy = true;
}
function nextStoryBeat() {
  const st = App.story; if (!st || st.busy) return;
  Sound.play('page');
  if (st.i < st.queue.length - 1) { st.i++; setStoryBeat(st.i, false); return; }
  if (st.phase === 'pre') { App.story = null; launchGame(st.idx); return; }
  const idx = st.idx; App.story = null; Music.stop();
  if (idx === 5) Ending.play(); else startStory(idx + 1, 'pre');
}

/* ---------- ending ---------- */
const Ending = { i: -1, busy: false, timer: 0, bgOn: 0, curBg: '', active: false, finalShown: false, token: 0 };
$('#ending-bg-a').style.backgroundImage = 'url(art/ending.jpg)';
function endingSetBg(kind, instant) {
  const screen = $('#screen-ending'), a = $('#ending-bg-a'), b = $('#ending-bg-b');
  if (kind === 'black') {
    screen.classList.add('is-black'); a.classList.remove('on'); b.classList.remove('on'); Ending.curBg = 'black'; return;
  }
  const art = kind === 'ch6' ? 'art/ch6.jpg' : kind === 'camp' ? 'art/ending-camp.jpg' : 'art/ending.jpg';
  screen.classList.remove('is-black');
  if (Ending.curBg === art && (a.classList.contains('on') || b.classList.contains('on'))) return;
  const next = Ending.bgOn === 0 ? b : a, cur = Ending.bgOn === 0 ? a : b;
  next.style.backgroundImage = 'url(' + art + ')';
  next.classList.remove('on'); void next.offsetWidth; next.classList.add('on'); cur.classList.remove('on');
  Ending.bgOn = Ending.bgOn === 0 ? 1 : 0; Ending.curBg = art;
}
function endingPaintCopy(text, instant) {
  const copy = $('#ending-copy'), wrap = $('#ending-copy-wrap');
  copy.classList.remove('on'); wrap.classList.remove('on');
  clearTimeout(Ending.timer);
  const set = () => { copy.textContent = text; copy.classList.add('on'); wrap.classList.add('on'); Ending.busy = false; };
  if (instant) set(); else { Ending.busy = true; Ending.timer = setTimeout(set, 380); }
}
function endingHideFinal() { $('#ending-final').hidden = true; $('#ending-copy-wrap').style.display = ''; Ending.finalShown = false; }
function EndingPlayStart() {
  App.endingActive = true;
  save.endingSeen = true; save.completed[5] = true; save.unlocked = 6; persist();
  stopGame(); stopStory();
  Music.stop();
  showScreen('ending');
  const screen = $('#screen-ending'); screen.classList.add('is-black'); screen.classList.remove('is-active'); void screen.offsetWidth; screen.classList.add('is-active');
  endingHideFinal(); $('#screen-ending').classList.add('is-black');
  $('#ending-bg-a').classList.remove('on'); $('#ending-bg-b').classList.remove('on'); Ending.curBg = 'black'; Ending.i = -1; Ending.busy = false; Ending.token++;
  setTimeout(() => { if (App.endingActive) EndingNext(); }, 600);
}
function EndingNext() {
  if (!App.endingActive || Ending.finalShown || Ending.busy) return;
  Ending.i++;
  if (Ending.i >= ENDING_BEATS.length) { EndingShowFinal(); return; }
  const b = ENDING_BEATS[Ending.i];
  if (Ending.i === 0) Sound.play('final');
  if (b.bg === null || b.dark) endingSetBg(b.bg === null ? 'black' : 'ch6');
  else endingSetBg('ending');
  if (b.bg === null) { $('#ending-copy').classList.remove('on'); $('#ending-copy-wrap').classList.remove('on'); clearTimeout(Ending.timer); Ending.busy = true; Ending.timer = setTimeout(() => endingPaintCopy(b.text, true), 430); }
  else endingPaintCopy(b.text, false);
}
function EndingShowFinal() {
  Ending.finalShown = true; Ending.busy = false; clearTimeout(Ending.timer);
  const screen = $('#screen-ending'); screen.classList.remove('is-black');
  endingSetBg('camp'); Ending.curBg = 'art/ending-camp.jpg';
  $('#ending-copy-wrap').style.display = 'none';
  $('#ending-final').hidden = false;
  save.endingSeen = true; persist();
  Music.start('title');
  Sound.play('final');
}
Ending.play = function () { EndingPlayStart(); };
Ending.next = function () { if (App.screen === 'ending' && App.endingActive) EndingNext(); };
Ending.stop = function () { App.endingActive = false; clearTimeout(Ending.timer); Ending.token++; };

/* ---------- case file ---------- */
function renderCase() {
  const grid = $('#case-grid');
  grid.innerHTML = CHAPTERS.map((ch, i) => {
    const found = !!save.completed[i];
    if (!found) return '<div class="exhibit locked">' + SVG.lock + '<b>' + ch.clue.no + ' &middot; Not Yet Recovered</b><span>Beat Chapter ' + ch.numeral + ' to add this evidence to the file.</span></div>';
    return '<article class="exhibit" style="--tilt:' + (i % 2 ? '.45deg' : '-.5deg') + '">' +
      '<div class="ex-head"><span>' + ch.clue.no + '</span><span>Recovered</span></div>' +
      '<h3 class="ex-title">' + ch.clue.title + '</h3><p class="ex-text">' + ch.clue.text + '</p>' +
      '<div class="ex-foot">' + ch.clue.foot + ' &middot; ' + CHARS[ch.char].name + '</div></article>';
  }).join('');
  const closing = $('#case-closing');
  if (allDone()) {
    closing.innerHTML = '<div class="case-summary"><div class="cs-k">CASE SUMMARY &middot; SUN N FUN COUNTY</div><h3>The rabbit planned all of it.</h3>' +
      '<p>Six challenges. Six friends kept busy, one at a time. A flyer, a map, a receipt, a rules card, and a one-night rap contract all point the same way: <b>Bunny Man built the whole week himself.</b> Every gate he left open, every boat he set loose, every card he dealt was there to keep Sun N Fun looking the wrong way while he got ready to disappear into the old woods.</p>' +
      '<p>Only one person went in after him. Only one person came out. He was carrying the mask. He has not said what happened in there, and this office has not been able to make him.</p>' +
      '<p>No body was recovered. No charges are pending. The mask hangs on Leon\'s living room wall, and it stays there. Whether that is the end of Bunny Man is a question this file cannot answer.</p>' +
      '<div class="sig">Case status: closed where the woods begin.</div></div>';
  } else {
    closing.innerHTML = '<p class="case-hint">' + (completedCount() === 0 ? 'Nothing in the file yet. Finish a chapter to recover the first piece of evidence.' : 'Evidence still missing. Finish the rest of the chapters to close the file.') + '</p>';
  }
  const inner = $('.case-inner'); if (inner) inner.scrollTop = 0;
}

/* ==========================================================================
   GAME STAGE: shared canvas, HUD, controls, timers, cleanup
   ========================================================================== */
function createStage(idx) {
  const screen = $('#screen-game'), wrap = $('#game-stage'), canvas = $('#fx'), ctx = canvas.getContext('2d');
  const dom = $('#dom-stage'), hudEl = $('#game-hud'), ctrlEl = $('#game-controls'), toastEl = $('#game-toast'), bgEl = $('#game-bg');
  const ch = CHAPTERS[idx], char = CHARS[ch.char];
  const S = { idx, canvas, ctx, dom, hudEl, ctrl: ctrlEl, W: 0, H: 0, k: 1, alive: true, rafId: 0, lastKey: 0 };
  const timers = new Set(), intervals = new Set(), listeners = [], resizeHooks = [], loops = [];
  bgEl.style.backgroundImage = 'url(' + ch.art + ')';
  dom.innerHTML = ''; ctrlEl.innerHTML = ''; toastEl.classList.remove('show');
  hudEl.innerHTML =
    '<div class="hud-side hud-left"><img class="hud-portrait" src="' + char.img + '" alt=""><div class="hud-info"><div class="hud-name">' + char.name + ' <small id="hud-p-label">' + ch.hudPlayer + '</small></div><div class="hud-bar"><i id="hud-p-bar"></i></div></div></div>' +
    '<div class="hud-center"><div class="hud-chapter">Chapter ' + ch.numeral + '</div><div class="hud-game">' + ch.gameTitle + '</div><div class="hud-extra" id="hud-extra"></div></div>' +
    '<div class="hud-side hud-right"><img class="hud-portrait" src="' + BUNNY_IMG + '" alt=""><div class="hud-info"><div class="hud-name"><span id="hud-b-name">Bunny Man</span> <small id="hud-b-label">' + ch.hudBoss + '</small></div><div class="hud-bar" id="hud-b-wrap"><i id="hud-b-bar"></i></div></div></div>';
  const pBar = $('#hud-p-bar', hudEl), bBar = $('#hud-b-bar', hudEl), bWrap = $('#hud-b-wrap', hudEl), extraEl = $('#hud-extra', hudEl);
  let toastTimer = 0;

  S.fit = function () {
    const r = wrap.getBoundingClientRect(); S.W = Math.max(1, Math.round(r.width)); S.H = Math.max(1, Math.round(r.height));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(S.W * dpr); canvas.height = Math.round(S.H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    resizeHooks.forEach(f => { try { f(S.W, S.H); } catch (e) { console.error(e); } });
  };
  S.onResize = fn => { resizeHooks.push(fn); };
  S.on = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); listeners.push([target, type, fn, opts]); };
  S.key = (fn, upFn) => {
    S.on(window, 'keydown', e => { if (e.repeat) return; fn(e, true); });
    S.on(window, 'keyup', e => { if (upFn) upFn(e, false); });
  };
  S.timeout = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (S.alive) fn(); }, ms); timers.add(id); return id; };
  S.clearTimeout = id => { clearTimeout(id); timers.delete(id); };
  S.interval = (fn, ms) => { const id = setInterval(() => { if (S.alive) fn(); }, ms); intervals.add(id); return id; };
  S.loop = fn => {
    cancelAnimationFrame(S.rafId); let last = 0;
    const tick = t => { if (!S.alive) return; S.rafId = requestAnimationFrame(tick); const dt = Math.min(.05, (t - (last || t)) / 1000); last = t; try { fn(dt, t); } catch (e) { console.error(e); } };
    S.rafId = requestAnimationFrame(tick);
  };
  S.stopLoop = () => { cancelAnimationFrame(S.rafId); S.rafId = 0; };
  S.setBars = (p, b) => { pBar.style.width = clamp(p, 0, 100) + '%'; bBar.style.width = clamp(b, 0, 100) + '%'; };
  S.setExtra = html => { extraEl.innerHTML = html; };
  S.setLabels = (p, b) => { const pl = $('#hud-p-label', hudEl), bl = $('#hud-b-label', hudEl); if (p !== null && pl) pl.textContent = p; if (b !== null && bl) bl.textContent = b; };
  S.setBossName = n => { const el = $('#hud-b-name', hudEl); if (el) el.textContent = n; };
  S.toast = (text, dur = 1500) => { toastEl.textContent = text; toastEl.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => { if (S.alive) toastEl.classList.remove('show'); }, dur); };
  S.domMode = on => { screen.classList.toggle('dom-mode', !!on); };
  S.setControls = html => { ctrlEl.innerHTML = html; };
  S.destroy = function () {
    S.alive = false; cancelAnimationFrame(S.rafId); clearTimeout(toastTimer);
    timers.forEach(clearTimeout); timers.clear(); intervals.forEach(clearInterval); intervals.clear();
    listeners.forEach(([t, ty, fn, o]) => { try { t.removeEventListener(ty, fn, o); } catch (e) { } }); listeners.length = 0;
    try { ctx.clearRect(0, 0, S.W, S.H); } catch (e) { }
    dom.innerHTML = ''; dom.scrollTop = 0; ctrlEl.innerHTML = ''; hudEl.innerHTML = ''; toastEl.classList.remove('show');
    screen.classList.remove('dom-mode');
  };

  S.on(ctrlEl, 'contextmenu', e => e.preventDefault());
  S.on(window, 'resize', () => S.fit());
  S.fit();
  return S;
}

/* ---------- global game flow ---------- */
function populateBrief(idx) {
  const ch = CHAPTERS[idx], char = CHARS[ch.char];
  $('#brief-art').style.backgroundImage = 'url(' + ch.art + ')';
  $('#brief-art-tag').textContent = char.name + '  \u00b7  ' + ch.gameTitle;
  $('#brief-kicker').textContent = 'Chapter ' + ch.numeral + '  \u00b7  Round ' + (idx + 1) + ' of 6';
  $('#brief-title').textContent = ch.title;
  $('#brief-sub').textContent = ch.brief.sub;
  $('#brief-how').innerHTML = ch.brief.how.map((h, i) => '<div class="how-item"><span class="hn">' + (i + 1) + '</span><span>' + h + '</span></div>').join('');
  const ev = window.LLCollection ? LLCollection.eventFor(ch.key) : null;
  if (ev) $('#brief-how').innerHTML += '<div class="how-item event-item"><span class="hn">!</span><span><b>Tonight: ' + ev.name + '.</b> ' + ev.desc + ' Win tonight to collect this chapter\'s event item.</span></div>';
  $('#brief-keys').innerHTML = ch.brief.keys.map(k => typeof k === 'string' ? '<span class="keycap">' + k + '</span>' : '<span class="keycap kb-only">' + k.kb + '</span>').join('');
  $('#brief-start').textContent = 'Start the Round';
  $('#brief-quit').textContent = 'Back to Chapters';
}
function launchGame(idx) {
  stopGame();
  $('#game-brief').classList.add('hidden'); $('#game-result').classList.add('hidden');
  Music.stop();
  showScreen('game');
  const stage = createStage(idx);
  App.game = { idx, stage, game: null, started: false };
  populateBrief(idx);
  $('#game-brief').classList.remove('hidden');
  setTimeout(() => { const b = $('#brief-start'); if (b && App.game) b.focus({ preventScroll: true }); }, 60);
}
function startRoundGame() {
  if (!App.game || App.game.started) return;
  const g = App.game, ch = CHAPTERS[g.idx];
  $('#game-brief').classList.add('hidden');
  Sound.unlock(); Sound.play('click');
  Music.stop(); Music.start(ch.key);
  g.started = true;
  g.event = window.LLCollection ? LLCollection.startRun(ch.key) : null;
  window.__lldFx = g.event ? g.event.fx : {};
  g.game = MiniGames[ch.key](g.stage);
  if (g.event) setTimeout(() => { if (App.game === g) g.stage.toast('TONIGHT: ' + g.event.name.toUpperCase(), 2200); }, 350);
  g.game.start();
}
function stopGame() {
  if (App.game) { try { App.game.stage.destroy(); } catch (e) { } App.game = null; }
}
function quitGame() {
  stopGame(); Music.stop();
  $('#game-brief').classList.add('hidden'); $('#game-result').classList.add('hidden');
  App.pending = null;
}
function finishGame(stage, won, stats) {
  if (!App.game || App.game.stage !== stage) return;
  const idx = App.game.idx, ch = CHAPTERS[idx], runEvent = App.game.event || null;
  stage.destroy(); App.game = null; Music.stop();
  Sound.play(won ? 'win' : 'lose');
  App.pending = { idx, won };
  const card = $('#game-result .result-card');
  card.classList.toggle('lose', !won);
  $('#result-stamp').textContent = won ? 'ROUND WON' : 'ROUND LOST';
  $('#result-kicker').textContent = 'Chapter ' + ch.numeral + '  \u00b7  ' + ch.gameTitle;
  $('#result-title').textContent = won ? ch.winTitle : 'The Rabbit Got Away';
  $('#result-text').textContent = won ? ch.winText : ch.loseHint;
  $('#result-stats').innerHTML = won && stats && stats.length ? stats.map(s => '<span class="stat-chip">' + s + '</span>').join('') : '';
  if (window.LLCollection) {
    if (won) LLCollection.recordWin(ch.key, runEvent).then(r => {
      const el = $('#result-stats'); if (!el || !App.pending) return;
      let h = '';
      r.items.forEach(i => { h += '<span class="stat-chip loot' + (i.rare ? ' rare' : '') + '">' + (i.rare ? 'Rare: ' : 'Collected: ') + i.name + '</span>'; });
      r.achievements.forEach(a => { h += '<span class="stat-chip ach">Achievement: ' + a.name + '</span>'; });
      if (r.glow > 0) h += '<span class="stat-chip glow">+' + r.glow + ' Glow</span>';
      else if (r.signedOut) h += '<span class="stat-chip">Sign in to earn Glow</span>';
      if (window.LLAvatar) { var _a = LLAvatar.cfg(); h += '<a class="stat-chip profile-link" href="/games/profile.html" style="display:inline-flex;align-items:center;gap:7px"><span style="width:26px;height:26px;display:inline-block">' + LLAvatar.render(_a) + '</span>' + (_a.name ? _a.name.replace(/[<>&"]/g,'') : 'Your shelf') + '</a>'; } else h += '<a class="stat-chip profile-link" href="/games/profile.html">Your shelf</a>';
      el.innerHTML += h;
    }).catch(() => {});
    else LLCollection.recordLoss();
  }
  $('#result-primary').textContent = won ? (idx === 5 ? 'Finish It' : 'Continue the Story') : 'Try Again';
  $('#result-secondary').textContent = won ? 'Replay Round' : 'Back to Chapters';
  $('#game-result').classList.remove('hidden');
  setTimeout(() => { const b = $('#result-primary'); if (b && App.pending) b.focus({ preventScroll: true }); }, 60);
}
function completeChapter(idx) {
  save.completed[idx] = true;
  save.unlocked = Math.max(save.unlocked, Math.min(6, idx + 2));
  persist();
}

/* ==========================================================================
   CANVAS DRAWING HELPERS
   ========================================================================== */
function rr(c, x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
}
function fillRR(c, x, y, w, h, r, fill, stroke, lw) {
  rr(c, x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.stroke(); }
}
function fillCircle(c, x, y, r, fill, stroke, lw) {
  c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.stroke(); }
}
function fillEllipse(c, x, y, rx, ry, rot, fill, stroke, lw) {
  c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot || 0, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.stroke(); }
}
function limb(c, x1, y1, x2, y2, w, color, outline, ol) {
  outline = outline || '#140c08'; ol = ol === undefined ? 3 : ol; c.lineCap = 'round';
  c.strokeStyle = outline; c.lineWidth = w + ol * 2; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
}
function bezLimb(c, x1, y1, cx1, cy1, cx2, cy2, x2, y2, w, color, outline, ol) {
  outline = outline || '#140c08'; ol = ol === undefined ? 3 : ol; c.lineCap = 'round';
  c.strokeStyle = outline; c.lineWidth = w + ol * 2; c.beginPath(); c.moveTo(x1, y1); c.bezierCurveTo(cx1, cy1, cx2, cy2, x2, y2); c.stroke();
  c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.bezierCurveTo(cx1, cy1, cx2, cy2, x2, y2); c.stroke();
}
function glow(c, x, y, r, color, alpha) {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color.replace('ALPHA', alpha === undefined ? '.85' : alpha)); g.addColorStop(1, color.replace('ALPHA', '0')); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}
function vgrad(c, x, y, w, h, stops) { const g = c.createLinearGradient(0, y, 0, y + h); stops.forEach(s => g.addColorStop(s[0], s[1])); c.fillStyle = g; c.fillRect(x, y, w, h); }
function txt(c, str, x, y, font, fill, align, stroke, lw) {
  c.font = font; c.textAlign = align || 'center'; c.textBaseline = 'middle';
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 4; c.lineJoin = 'round'; c.strokeText(str, x, y); }
  c.fillStyle = fill; c.fillText(str, x, y);
}
function drawStars(c, W, H, t, seed, count) {
  const r = rng(seed || 7);
  for (let i = 0; i < (count || 60); i++) {
    const x = r() * W, y = r() * H * .55, s = .6 + r() * 1.6, ph = r() * TAU;
    c.globalAlpha = .25 + .55 * Math.abs(Math.sin((t || 0) / 900 + ph)); c.fillStyle = i % 5 === 0 ? '#ffe2a8' : '#e8f0ff'; c.fillRect(x, y, s, s);
  }
  c.globalAlpha = 1;
}
function drawPine(c, x, baseY, h, color, snow) {
  c.fillStyle = color; const tiers = 5;
  c.fillRect(x - h * .02, baseY - h * .22, h * .04, h * .22);
  for (let i = 0; i < tiers; i++) {
    const ty = baseY - h * .14 - i * h * .17, w = h * (.24 - i * .032), th = h * .28;
    c.beginPath(); c.moveTo(x, ty - th); c.lineTo(x + w, ty); c.lineTo(x - w, ty); c.closePath(); c.fill();
  }
}
function drawStringLights(c, x1, y1, x2, y2, sag, n, t, color) {
  c.strokeStyle = 'rgba(12,10,8,.8)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2); c.stroke();
  for (let i = 1; i < n; i++) {
    const k = i / n, u = 1 - k;
    const x = u * u * x1 + 2 * u * k * (x1 + x2) / 2 + k * k * x2;
    const y = u * u * y1 + 2 * u * k * (Math.max(y1, y2) + sag) + k * k * y2;
    const fl = .75 + .25 * Math.sin(t / 360 + i * 1.9);
    glow(c, x, y + 7, 24, 'rgba(255,190,90,ALPHA)', .5 * fl);
    fillCircle(c, x, y + 6, 4.2, color || '#ffe2a0', 'rgba(60,30,10,.6)', 1.2);
  }
}

const MiniGames = {};
/* Random-event + upgrade effects for the current run (set in startRoundGame). */
const FX = () => (window.__lldFx || {});
const UP = id => !!(window.LLCollection && LLCollection.hasUpgrade(id));

/* ==========================================================================
   CHAPTER I — TRAILER PARK JOUST
   ========================================================================== */
MiniGames.joust = function (S) {
  const c = S.ctx;
  const LANES = [-132, -90, -48], LANE_NAMES = ['HIGH', 'MID', 'LOW'];
  let t = 0, phase = 'ready', pt = 0, pass = 1, hpP = 100, hpB = 170; const HPB_MAX = 170;
  let lane = 1, bLane = 1, feint = false, feintTo = 1, feintShown = false;
  let strikeQ = null, strikeLocked = false, lockedNeedle = 0, needle = 0, sweepDur = 2.2;
  let outcome = null, shake = 0, flash = 0, lunge = 0, finished = false, perfects = 0, cheer = 0, wheelRot = 0, guardY = LANES[1], prevGuardY = LANES[1];
  let laneY = LANES[1], chargeStart = 0, earlyFlash = 0;
  let readDur = 1.35, readyDur = .65, resolveDur = 1.15, chargeDur = 4.4;
  let sparks = [], dust = [], floats = [], bg = { w: 0, h: 0 };
  const clydeImg = CHARS.clyde.img;

  function layout() { const W = S.W, H = S.H; const k = clamp(Math.min(W / 1100, H / 700), .58, 1.15); return { W, H, k, roadTop: H * .665, baseY: H * .82 }; }
  function needleAt(elapsed) { const m = (elapsed / sweepDur) % 2; return m <= 1 ? m : 2 - m; }
  function updateExtra() { S.setExtra('<span class="tag">Pass ' + pass + '</span>'); }
  function syncLaneButtons() {
    $$('.gbtn.lane', S.ctrl).forEach((b, i) => b.classList.toggle('on', i === lane));
  }
  function setLane(i) {
    if (phase === 'won' || phase === 'lost' || finished) return;
    if (phase === 'charge' && strikeLocked) return;
    i = clamp(i, 0, 2); if (i === lane) return;
    lane = i; Sound.play('lane'); syncLaneButtons();
  }
  function strike(ev) {
    if (finished || phase === 'won' || phase === 'lost') return;
    if (phase !== 'charge') { // thumb landed early: answer it, don't feel dead
      if (earlyFlash <= 0) { const L = layout(); addFloat(L.W * .5, L.baseY - 170 * L.k, 'WAIT FOR THE CHARGE', '#ffd27a', 22); Sound.play('lane'); }
      earlyFlash = .45; return;
    }
    if (strikeLocked) return;
    // Judge the needle where it was at thumb contact (event time), not where
    // the last rendered frame left pt -- frame lag must not move the result.
    const at = (ev && ev.timeStamp && chargeStart) ? clamp((ev.timeStamp - chargeStart) / 1000, 0, chargeDur) : pt;
    const nv = needleAt(at); lockedNeedle = nv; needle = nv; strikeLocked = true;
    const d = Math.abs(nv - .5), L = layout();
    if (d <= .05 * (FX().gold || 1) * (UP('golden-lance') ? 1.1 : 1)) { strikeQ = 'perfect'; Sound.play('perfect'); addFloat(L.W * .5, L.baseY - 170 * L.k, 'PERFECT!', '#ffe08a', 26); }
    else if (d <= .12 * (FX().gold || 1) * (UP('golden-lance') ? 1.1 : 1)) { strikeQ = 'good'; Sound.play('tapPerfect'); addFloat(L.W * .5, L.baseY - 170 * L.k, 'GOOD!', '#ffd27a', 24); }
    else { strikeQ = 'miss'; Sound.play('miss'); addFloat(L.W * .34, L.baseY - 160 * L.k, 'OFF BEAT', '#ff9b88', 22); }
    // Contact NOW, not seconds later: fast-forward the charge so the lances
    // meet .38s after the thumb lands. A strike judged at gold but resolved
    // 3s later reads as not hitting right, however fair the math was.
    pt = Math.max(pt, chargeDur - .38); lunge = 1; flash = Math.max(flash, .18);
  }
  function addFloat(x, y, text, col, size) { floats.push({ x, y, text, col, size: size || 22, life: 0, max: 1.05 }); }
  function burstSparks(x, y, n, col) {
    for (let i = 0; i < n; i++) { const a = rnd(TAU), sp = rnd(120, 460); sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, life: 0, max: rnd(.35, .8), col: col || (Math.random() < .5 ? '#ffd27a' : '#ff9a3c'), size: rnd(1.6, 3.8) }); }
  }
  function addDust(x, y, n, k) { for (let i = 0; i < n; i++) dust.push({ x: x + rnd(-18, 18) * k, y: y - rnd(0, 8) * k, vx: rnd(-90, -20) * k, vy: rnd(-55, -10) * k, life: 0, max: rnd(.4, .9), size: rnd(5, 13) * k }); }

  function beginReady() {
    phase = 'ready'; pt = 0; readyDur = .65; strikeLocked = false; strikeQ = null; outcome = null; lunge = 0; feint = false; feintShown = false; prevGuardY = LANES[bLane]; guardY = LANES[bLane];
    updateExtra(); syncLaneButtons();
  }
  function beginRead() {
    phase = 'read'; pt = 0; readDur = 1.35; strikeLocked = false; strikeQ = null; outcome = null;
    let nb = ri(0, 2); if (pass > 1 && nb === bLane && Math.random() < .6) nb = (nb + 1 + ri(0, 1)) % 3;
    bLane = nb; feint = pass >= 2 && Math.random() < .8 * (FX().feint || 1); feintTo = feint ? (bLane + 1 + ri(0, 1)) % 3 : bLane; feintShown = false;
    prevGuardY = LANES[bLane]; guardY = LANES[bLane];
  }
  function beginCharge() {
    phase = 'charge'; pt = 0; chargeStart = performance.now(); sweepDur = Math.max(1.08, 1.38 - (pass - 1) * .04) * (FX().sweep || 1); chargeDur = sweepDur * 2; lockedNeedle = 0; needle = 0;
    Sound.play('whoosh');
    if (feint) { feintShown = true; prevGuardY = LANES[bLane]; guardY = LANES[feintTo]; S.toast('FEINT! SHIELD MOVED TO ' + LANE_NAMES[feintTo], 900); Sound.play('lane'); addFloat((layout().W * .73), layout().baseY - 180 * layout().k, 'HA!', '#ffb09a', 26); }
  }
  function resolvePass() {
    phase = 'resolve'; pt = 0; const L = layout(), k = L.k;
    const finalLane = feint ? feintTo : bLane; const cx = L.W * .5, cy = L.baseY + LANES[lane] * k;
    let hitB = false, blocked = false, early = false;
    if (strikeQ === 'miss') { early = true; hpP = Math.max(0, hpP - 34); addFloat(L.W * .5, L.baseY - 165 * k, 'HE GOT YOU!', '#ff927f', 24); Sound.play('hurt'); shake = 16 * k; flash = .35; S.setBars(hpP, hpB / HPB_MAX * 100); }
    else if (lane === finalLane) { blocked = true; hpP = Math.max(0, hpP - 28); addFloat(cx, L.baseY - 175 * k, 'BLOCKED!', '#ffd27a', 24); Sound.play('block'); shake = 11 * k; burstSparks(L.W * .63 - 52 * k, L.baseY + LANES[finalLane] * k, 20, '#ffe2a8'); S.setBars(hpP, hpB / HPB_MAX * 100); }
    else {
      hitB = true; const perfect = strikeQ === 'perfect'; const dmg = perfect ? 28 : 17; hpB = Math.max(0, hpB - dmg); if (perfect) perfects++;
      addFloat(cx, L.baseY - 178 * k, (perfect ? 'PERFECT HIT! ' : 'CLEAN HIT! ') + '-' + dmg, perfect ? '#fff0b8' : '#ffd88a', 26); Sound.play(perfect ? 'perfect' : 'strikeHit'); Sound.play('crowd'); shake = (perfect ? 20 : 14) * k; flash = perfect ? .4 : .22; cheer = 1; burstSparks(L.W * .63 - 14 * k, cy, perfect ? 36 : 24); addFloat(L.W * .73, L.baseY - 190 * k, perfect ? 'ARGH!' : 'HEY!', '#ffb09a', 23); S.setBars(hpP, hpB / HPB_MAX * 100);
    }
    outcome = { hitB, blocked, early, finalLane };
  }
  function afterResolve() {
    if (hpB <= 0) { phase = 'won'; pt = 0; Sound.play('crowdBig'); return; }
    if (hpP <= 0) { phase = 'lost'; pt = 0; return; }
    pass++; beginReady();
  }
  function finish(won) {
    if (finished) return; finished = true;
    finishGame(S, won, won ? ['Passes: ' + pass, 'Perfect hits: ' + perfects] : null);
  }

  function update(dt) {
    t += dt; pt += dt; wheelRot += dt * 14;
    if (phase === 'ready') { if (pt >= readyDur) beginRead(); }
    else if (phase === 'read') { if (pt >= readDur) beginCharge(); }
    else if (phase === 'charge') {
      if (!strikeLocked) needle = needleAt(chargeStart ? clamp((performance.now() - chargeStart) / 1000, 0, chargeDur) : pt);
      if (pt >= chargeDur) { if (!strikeLocked) { strikeLocked = true; strikeQ = strikeQ || 'miss'; lockedNeedle = needleAt(chargeDur); } if (pt >= chargeDur + .08) resolvePass(); }
    }
    else if (phase === 'resolve') { if (pt >= resolveDur) afterResolve(); }
    else if (phase === 'won') { if (pt >= 1.25) finish(true); }
    else if (phase === 'lost') { if (pt >= 1.15) finish(false); }
    if (phase === 'charge' && feint) guardY = lerp(prevGuardY, LANES[feintTo], easeOut(clamp(pt / .3, 0, 1)));
    laneY += (LANES[lane] - laneY) * Math.min(1, dt * 22); if (Math.abs(LANES[lane] - laneY) < .5) laneY = LANES[lane]; earlyFlash = Math.max(0, earlyFlash - dt);
    shake = Math.max(0, shake - dt * 46 * layout().k); flash = Math.max(0, flash - dt * 1.7); cheer = Math.max(0, cheer - dt * 1.1); lunge = Math.max(0, lunge - dt * 4);
    const L = layout();
    // exhaust + rolling dust
    if (phase === 'charge' && Math.random() < .55) { const e = easeInOut(clamp(pt / chargeDur, 0, 1)); const px = lerp(L.W * .215, L.W * .37, e), bx = lerp(L.W * .785, L.W * .63, e); addDust(px - 50 * L.k, L.baseY - 28 * L.k, 1, L.k); addDust(bx + 50 * L.k, L.baseY - 28 * L.k, 1, L.k); }
    for (const p of sparks) { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 700 * dt; p.vx *= .985; }
    sparks = sparks.filter(p => p.life < p.max);
    for (const p of dust) { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .96; p.vy *= .96; }
    dust = dust.filter(p => p.life < p.max);
    for (const f of floats) f.life += dt; floats = floats.filter(f => f.life < f.max);
  }

  function drawWheel(x, y, r, rot) {
    fillCircle(c, x, y, r, '#191614', '#0b0807', 4); fillCircle(c, x, y, r * .62, '#4b4139', '#0b0807', 2.5); fillCircle(c, x, y, r * .22, '#b8a789', '#0b0807', 2);
    c.save(); c.translate(x, y); c.rotate(rot); c.strokeStyle = 'rgba(18,12,9,.78)'; c.lineWidth = 2.6; for (let i = 0; i < 5; i++) { c.rotate(TAU / 5); c.beginPath(); c.moveTo(r * .28, 0); c.lineTo(r * .9, 0); c.stroke(); } c.restore();
  }
  function drawEar(x, y, lean, len, wid, tw) {
    c.save(); c.translate(x, y); c.rotate(lean + (tw || 0));
    fillEllipse(c, 0, -len * .52, wid, len * .55, 0, '#e9e0ce', '#140c08', 3.6); fillEllipse(c, 0, -len * .52, wid * .48, len * .37, 0, '#c89090', null); c.restore();
  }
  function drawJockey(wx, baseY, k, who, o) {
    o = o || {}; const dir = who === 'clyde' ? 1 : -1;
    c.save(); c.translate(wx, baseY + (o.yoff || 0)); c.scale(dir * k, k); if (o.rot) c.rotate(o.rot * dir); if (o.squash) c.scale(1 + o.squash, 1 - o.squash * .4);
    c.fillStyle = 'rgba(0,0,0,.36)'; c.beginPath(); c.ellipse(0, -2, 58, 9, 0, 0, TAU); c.fill();
    drawWheel(-32, -20, 21, wheelRot); drawWheel(34, -19, 18, wheelRot * 1.18);
    const main = who === 'clyde' ? '#b7322a' : '#24272e', main2 = who === 'clyde' ? '#df5435' : '#3b404b';
    fillRR(c, -44, -52, 86, 32, 11, main, '#170d0b', 4); fillRR(c, 14, -58, 33, 19, 6, main2, '#170d0b', 4); fillRR(c, -40, -61, 32, 12, 5, who === 'clyde' ? '#2b2522' : '#1b1d21', '#170d0b', 3.5);
    c.strokeStyle = 'rgba(20,10,8,.55)'; c.lineWidth = 2.2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(22 + i * 7, -53); c.lineTo(22 + i * 7, -43); c.stroke(); }
    fillRR(c, -53, -44, 10, 7, 2, '#6b6b70', '#170d0b', 2.4); glow(c, 50, -43, 24, 'rgba(255,220,140,ALPHA)', .5); fillCircle(c, 49, -43, 4.6, '#ffeab0', '#3a2414', 2);
    limb(c, 18, -56, 8, -92, 5, '#2a2320', '#170d0b', 2.5);
    if (who === 'clyde') {
      limb(c, -10, -64, -2, -48, 14, '#3b4654', '#140c08', 3.5);
      fillRR(c, -18, -110, 41, 54, 17, '#5c6b43', '#140c08', 4);
      c.strokeStyle = '#3c482d'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-6, -84); c.lineTo(13, -84); c.stroke();
      // hood behind neck
      fillEllipse(c, -7, -118, 15, 17, -.2, '#4a5737', '#140c08', 3.4);
      // head
      fillCircle(c, 8, -130, 16, '#d6a57e', '#140c08', 4);
      c.save(); c.beginPath(); c.arc(8, -130, 15.5, 0, TAU); c.clip(); c.fillStyle = '#b9b0a2'; c.fillRect(-10, -120, 40, 18); c.restore();
      c.strokeStyle = '#140c08'; c.lineWidth = 2.4; c.beginPath(); c.arc(8, -130, 16, .05, Math.PI - .05); c.stroke();
      fillCircle(c, -3, -127, 4.6, '#c99772', '#140c08', 2.4); fillCircle(c, 18, -131, 2.4, '#16202c'); c.strokeStyle = '#140c08'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(12, -137); c.lineTo(23, -135); c.stroke();
      c.strokeStyle = '#3a2118'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(15, -120); c.lineTo(22, -120); c.stroke();
      // arm
      limb(c, 4, -101, 26, -95, 14, '#53613d', '#140c08', 3.5); fillCircle(c, 29, -95, 7, '#d3a27c', '#140c08', 3);
      // cap
      c.fillStyle = '#1d2330'; c.beginPath(); c.ellipse(7, -141, 19, 12, 0, Math.PI, TAU); c.fill(); c.strokeStyle = '#140c08'; c.lineWidth = 3.5; c.stroke(); fillRR(c, 9, -143, 30, 7, 3.5, '#1d2330', '#140c08', 3.5);
    } else {
      limb(c, -12, -64, -4, -46, 16, '#526243', '#140c08', 3.5);
      // hood behind
      fillEllipse(c, -12, -116, 15, 22, .3, '#3f4b35', '#140c08', 3.6);
      // big torso
      fillRR(c, -24, -114, 50, 58, 19, '#5c6c48', '#140c08', 4);
      fillRR(c, -8, -112, 22, 47, 5, '#d9caa8', '#140c08', 3.2);
      limb(c, -12, -110, -3, -90, 5, '#49583a', '#140c08', 2.2); limb(c, 17, -110, 11, -90, 5, '#49583a', '#140c08', 2.2);
      // arm in cream sleeve
      limb(c, 8, -103, 27, -95, 15, '#d9caa8', '#140c08', 3.5); fillCircle(c, 30, -94, 8, '#d4a078', '#140c08', 3);
      // ears, mask, face
      drawEar(-2, -147, -.18, 46, 9.5, o.earTw); drawEar(17, -148, .2, 43, 9, o.earTw ? -o.earTw : 0);
      fillEllipse(c, 8, -127, 22, 23, 0, '#e8dfcd', '#140c08', 4);
      c.strokeStyle = '#4a3a2e'; c.lineWidth = 2; c.beginPath(); c.moveTo(3, -148); c.lineTo(9, -137); c.lineTo(3, -131); c.lineTo(8, -124); c.stroke(); c.beginPath(); c.moveTo(20, -141); c.lineTo(16, -134); c.lineTo(22, -130); c.stroke();
      fillEllipse(c, 2, -131, 6.4, 7.8, -.15, '#0a0605'); fillEllipse(c, 19, -130, 6.2, 7.6, .15, '#0a0605');
      c.fillStyle = '#3c2c24'; c.beginPath(); c.moveTo(8, -120); c.lineTo(15, -120); c.lineTo(11.5, -116); c.closePath(); c.fill();
      c.strokeStyle = '#3a2a22'; c.lineWidth = 2; c.beginPath(); c.moveTo(11.5, -116); c.lineTo(11.5, -111); c.moveTo(11.5, -111); c.quadraticCurveTo(6, -107, 3, -112); c.moveTo(11.5, -111); c.quadraticCurveTo(17, -107, 20, -112); c.stroke();
      c.fillStyle = '#7c5c42'; c.beginPath(); c.ellipse(11, -102, 17, 12, 0, 0, Math.PI); c.fill(); c.strokeStyle = '#140c08'; c.lineWidth = 3; c.stroke();
    }
    c.restore();
  }
  function drawTrailer(tr, time) {
    const k = layout().k, x = tr.x, w = tr.w, h = tr.h, y = tr.baseY;
    c.fillStyle = 'rgba(8,6,8,.35)'; c.beginPath(); c.ellipse(x + w / 2, y + 3 * k, w * .55, 6 * k, 0, 0, TAU); c.fill();
    fillRR(c, x, y - h, w, h, 5 * k, tr.col, '#2a1a16', 2.4 * k);
    fillRR(c, x - 3 * k, y - h - 4 * k, w + 6 * k, 7 * k, 3 * k, tr.roof, '#2a1a16', 2 * k);
    c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x + 4 * k, y - h + 4 * k, w - 8 * k, 2 * k);
    const n = tr.windows, ww = Math.min(22 * k, w / (n + 1.6)), gap = (w - n * ww) / (n + 1);
    for (let i = 0; i < n; i++) {
      const wx = x + gap + i * (ww + gap), wy = y - h + h * .26, wh = h * .3;
      if (tr.door && i === tr.door - 1) { fillRR(c, wx - 2 * k, y - h + h * .18, ww + 4 * k, h - h * .18 - 4 * k, 2 * k, '#4b3a30', '#2a1a16', 2 * k); fillCircle(c, wx + ww - 2 * k, y - h * .45, 1.6 * k, '#e2c27a'); }
      else { fillRR(c, wx, wy, ww, wh, 2 * k, tr.lit ? '#ffd27a' : '#2c3340', '#2a1a16', 1.8 * k); if (tr.lit) { c.fillStyle = 'rgba(255,240,190,.55)'; c.fillRect(wx + ww * .48, wy, 1.2 * k, wh); glow(c, wx + ww / 2, wy + wh / 2, 18 * k, 'rgba(255,196,100,ALPHA)', .26 + .05 * Math.sin(time / 700 + i)); } }
    }
    fillCircle(c, x + w * .2, y, 8 * k, '#1a1414', '#080606', 2.4 * k); fillCircle(c, x + w * .2, y, 3.2 * k, '#8f8677'); fillCircle(c, x + w * .8, y, 8 * k, '#1a1414', '#080606', 2.4 * k); fillCircle(c, x + w * .8, y, 3.2 * k, '#8f8677');
    if (tr.awn) { c.fillStyle = tr.awn; c.beginPath(); c.moveTo(x + w * .16, y - h - 4 * k); c.lineTo(x + w * .48, y - h - 4 * k); c.lineTo(x + w * .42, y - h + 10 * k); c.lineTo(x + w * .08, y - h + 10 * k); c.closePath(); c.fill(); c.strokeStyle = '#2a1a16'; c.lineWidth = 2 * k; c.stroke(); }
  }
  function drawCrowdPerson(p, time) {
    const k = layout().k, bob = (Math.abs(Math.sin(time / 210 + p.ph)) * 4 * k) * (.5 + cheer); const x = p.x, y = p.y - bob, s = p.s;
    c.fillStyle = p.col; fillRR(c, x - s * .16, y - s * .72, s * .32, s * .72, s * .12, p.col, '#120b09', 2.2 * k);
    fillCircle(c, x, y - s * .86, s * .15, '#b98462', '#120b09', 2.2 * k);
    if (p.hat) { fillRR(c, x - s * .17, y - s * 1.02, s * .34, s * .1, s * .04, p.hatc, '#120b09', 2 * k); fillRR(c, x - s * .02, y - s * .98, s * .26, s * .05, s * .02, p.hatc, '#120b09', 1.8 * k); }
    limb(c, x - s * .1, y - s * .62, x - s * .26, y - s * .9 - bob * .4, s * .1, p.col, '#120b09', 1.8 * k); limb(c, x + s * .1, y - s * .62, x + s * .28, y - s * .86 - bob * .5, s * .1, p.col, '#120b09', 1.8 * k);
  }
  function ensureBg() {
    const L = layout(), W = L.W, H = L.H, k = L.k, r = rng(4711), roadTop = L.roadTop;
    if (bg.w === W && bg.h === H) return;
    bg = { w: W, h: H, stars: [], clouds: [], pines: [], trailers: [], crowd: [], gravel: [], grass: [] };
    for (let i = 0; i < 46; i++) bg.stars.push({ x: r() * W, y: r() * H * .38, s: .6 + r() * 1.5, ph: r() * TAU });
    for (let i = 0; i < 6; i++) bg.clouds.push({ x: r() * W, y: H * (.12 + r() * .2), w: (110 + r() * 160) * k, h: (18 + r() * 22) * k, a: .16 + r() * .2, sp: (2 + r() * 5) });
    for (let x = -30; x < W + 50; x += (22 + r() * 26) * k) bg.pines.push({ x, base: roadTop + 4 * k, h: (80 + r() * 75) * k, c: r() < .5 ? '#1a2230' : '#222c3b' });
    const cols = [['#cdbfa6', '#8a3e32'], ['#d9b7b0', '#7a3a36'], ['#a9b8b4', '#3e4a4e'], ['#d5c6a8', '#8a5a2f'], ['#bfc6cd', '#495468'], ['#e0d2b8', '#a35238']];
    let tx = -34 * k; while (tx < W + 10) {
      const w = (96 + r() * 58) * k * 1.15, h = (48 + r() * 20) * k, col = cols[Math.floor(r() * cols.length)];
      bg.trailers.push({ x: tx, w, h, baseY: roadTop + (9 + r() * 4) * k, col: col[0], roof: col[1], lit: r() < .82, windows: Math.max(2, Math.round(w / (42 * k))), door: r() < .6 ? 1 + Math.floor(r() * 3) : 0, awn: r() < .35 ? (r() < .5 ? '#a84a35' : '#3f5b62') : null });
      tx += w + (5 + r() * 10) * k;
    }
    const hats = ['#2a2230', '#1f2833', '#33261f', '#243027', '#3a2a22'];
    for (let i = 0; i < 20; i++) {
      let x = i < 10 ? r() * W * .3 : W - r() * W * .3;
      const side = x < W / 2 ? -1 : 1; if (Math.abs(x - W / 2) < W * .17) x = W / 2 + side * (W * .2 + r() * W * .1);
      bg.crowd.push({ x, y: roadTop + (20 + r() * 12) * k, s: (42 + r() * 22) * k, col: pick(hats), hat: r() < .5, hatc: pick(['#7b3a2b', '#2d3c4e', '#3d4630', '#1b1b1d']), ph: r() * TAU, z: r() });
    }
    for (let i = 0; i < 150; i++) { const yy = roadTop + r() * (H - roadTop); bg.gravel.push({ x: r() * W, y: yy, s: (.8 + r() * 2.2) * k, a: .08 + r() * .18 }); }
    for (let i = 0; i < 38; i++) { const side = i % 2; bg.grass.push({ x: side ? W - r() * 70 * k : r() * 70 * k, y: roadTop + (r() * 20 + 18) * k, h: (8 + r() * 14) * k, n: 3 + Math.floor(r() * 3) }); }
  }

  function draw(now) {
    ensureBg(); const L = layout(), W = L.W, H = L.H, k = L.k, baseY = L.baseY, roadTop = L.roadTop;
    c.save(); if (shake > .2) c.translate(rnd(-shake, shake), rnd(-shake, shake) * .6);
    // sky
    vgrad(c, -30, -30, W + 60, H + 60, [[0, '#0c1426'], [.28, '#272b46'], [.52, '#7d4345'], [.66, '#e28648'], [.78, '#f3ac58'], [1, '#1a1410']]);
    for (const s of bg.stars) { c.globalAlpha = .25 + .5 * Math.abs(Math.sin(now / 900 + s.ph)); c.fillStyle = '#e8eefc'; c.fillRect(s.x, s.y, s.s, s.s); } c.globalAlpha = 1;
    const sx = W * .5, sy = H * .452, sr = Math.min(W, H) * .195;
    glow(c, sx, sy, sr * 2.6, 'rgba(255,170,80,ALPHA)', .5); fillCircle(c, sx, sy, sr, '#ffd17e'); fillCircle(c, sx, sy, sr * .8, '#ffb050');
    c.save(); c.beginPath(); c.arc(sx, sy, sr * .8, 0, TAU); c.clip(); for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(200,90,50,' + (.06 + i * .025) + ')'; c.fillRect(sx - sr, sy + sr * .1 + i * sr * .15, sr * 2, sr * .05); } c.restore();
    for (const cl of bg.clouds) { const cx = ((cl.x + now / 1000 * cl.sp) % (W + 300) + W + 300) % (W + 300) - 150; c.fillStyle = 'rgba(42,30,52,' + cl.a + ')'; c.beginPath(); c.ellipse(cx, cl.y, cl.w, cl.h, 0, 0, TAU); c.ellipse(cx - cl.w * .45, cl.y + cl.h * .3, cl.w * .55, cl.h * .75, 0, 0, TAU); c.ellipse(cx + cl.w * .5, cl.y + cl.h * .25, cl.w * .5, cl.h * .7, 0, 0, TAU); c.fill(); }
    for (const p of bg.pines) drawPine(c, p.x, p.base, p.h, p.c);
    // warm haze at horizon
    const hz = c.createLinearGradient(0, roadTop - 90 * k, 0, roadTop + 10 * k); hz.addColorStop(0, 'rgba(255,170,90,0)'); hz.addColorStop(1, 'rgba(255,160,80,.22)'); c.fillStyle = hz; c.fillRect(0, roadTop - 90 * k, W, 100 * k);
    for (const tr of bg.trailers) drawTrailer(tr, now);
    // road
    vgrad(c, 0, roadTop - 6 * k, W, H - roadTop + 20, [[0, '#6a4a35'], [.1, '#493528'], [.5, '#2b211c'], [1, '#120d0c']]);
    c.fillStyle = 'rgba(255,190,120,.22)'; c.fillRect(0, roadTop - 7 * k, W, 3 * k);
    c.strokeStyle = 'rgba(255,210,150,.22)'; c.lineWidth = 2 * k; c.setLineDash([26 * k, 22 * k]); c.beginPath(); c.moveTo(0, roadTop + (baseY - roadTop) * .55); c.lineTo(W, roadTop + (baseY - roadTop) * .55); c.stroke(); c.setLineDash([]);
    for (const g of bg.gravel) { c.globalAlpha = g.a; c.fillStyle = g.y > baseY - 20 * k ? '#e7c59a' : '#a48366'; c.fillRect(g.x, g.y, g.s * 2.2, g.s); } c.globalAlpha = 1;
    // crowd on the shoulder
    bg.crowd.slice().sort((a, b) => a.z - b.z).forEach(p => drawCrowdPerson(p, now));
    // grass shoulder
    c.strokeStyle = '#20261c'; c.lineCap = 'round'; for (const g of bg.grass) { for (let i = 0; i < g.n; i++) { c.lineWidth = 2.2 * k; c.beginPath(); c.moveTo(g.x + i * 3 * k, g.y); c.quadraticCurveTo(g.x + i * 3 * k - 3 * k, g.y - g.h * .6, g.x + i * 3 * k - 6 * k + i * 3 * k, g.y - g.h); c.stroke(); } }
    // string lights across the top
    drawStringLights(c, -16, 64, W * .52, 76, 34 * k + 20, 9, now); drawStringLights(c, W * .48, 76, W + 16, 58, 36 * k + 20, 10, now);
    // poles
    c.fillStyle = '#15110f'; c.fillRect(W * .02 - 4 * k, 50, 8 * k, H * .3); c.fillRect(W * .98 - 4 * k, 50, 8 * k, H * .3);

    // rider positions
    let e = 0;
    if (phase === 'charge') e = easeInOut(clamp(pt / chargeDur, 0, 1)); else if (phase === 'resolve' || phase === 'won' || phase === 'lost') e = 1;
    let px = lerp(W * .215, W * .37, e), bx = lerp(W * .785, W * .63, e);
    let pRot = 0, bRot = 0, pOff = 0, bOff = 0, pSquash = 0, bSquash = 0;
    if (phase === 'charge' && strikeLocked && strikeQ !== 'miss') { const lx = clamp((pt - (chargeDur - .34)) / .22, 0, 1); px += 12 * k * lx; bx -= 3 * k * lx; }
    if (phase === 'resolve') {
      const jolt = Math.sin(clamp(pt / .25, 0, 1) * Math.PI);
      if (outcome && outcome.hitB) { bx += 26 * k * jolt; bRot = -.14 * jolt; if (hpB <= 0) { bx += easeOut(pt / .6) * 230 * k; bOff = -Math.sin(clamp(pt / .85, 0, 1) * Math.PI) * 120 * k; bRot = -Math.min(6, pt * 8); } }
      else if (outcome && outcome.blocked) { px -= 16 * k * jolt; bx += 12 * k * jolt; c.strokeStyle = 'rgba(255,230,170,.8)'; }
      else { px -= 22 * k * jolt; pRot = .13 * jolt; if (hpP <= 0) { px -= easeOut(pt / .6) * 210 * k; pOff = -Math.sin(clamp(pt / .85, 0, 1) * Math.PI) * 105 * k; pRot = Math.min(6, pt * 8); } }
    }
    if (phase === 'won') { bx = W * .63 + 230 * k + pt * 70 * k; bOff = -60 * k + pt * pt * 180 * k; bRot = -6 - pt * 5; px = W * .37; }
    if (phase === 'lost') { px = W * .37 - 210 * k - pt * 60 * k; pOff = -55 * k + pt * pt * 170 * k; pRot = 6 + pt * 5; bx = W * .63; }

    // lances behind riders? draw riders first, lances on top
    drawJockey(px, baseY, k, 'clyde', { rot: pRot, yoff: pOff, squash: pSquash, earTw: 0 });
    drawJockey(bx, baseY, k, 'bunny', { rot: bRot, yoff: bOff, squash: bSquash, earTw: feint && (phase === 'charge' || phase === 'read') ? Math.sin(now / 35) * .25 : 0 });

    // Clyde's broomstick lance
    if (phase !== 'lost') {
      const handX = px + 30 * k, handY = baseY - 94 * k;
      const gLane = feint ? feintTo : bLane;
      const fullReach = Math.max(64 * k, (W * .63 - (lane === gLane ? 52 : 10) * k) - (W * .37 + 30 * k));
      let len, ex = 0;
      if (phase === 'charge') { len = lerp(64 * k, fullReach, easeInOut(clamp(pt / (chargeDur * .92), 0, 1))); if (strikeLocked && strikeQ !== 'miss') ex = 8 * k * easeOut(clamp((pt - (chargeDur - .36)) / .2, 0, 1)); }
      else if (phase === 'resolve' || phase === 'won') { len = Math.max(64 * k, (W * .63 - ((outcome && outcome.blocked) ? 52 : 10) * k) - handX); if (outcome && outcome.hitB) ex = 8 * k * Math.sin(clamp(pt / .3, 0, 1) * Math.PI); }
      else len = 64 * k;
      const tipX = handX + len + ex, tipY = baseY + laneY * k - (strikeLocked && strikeQ !== 'miss' ? 4 * k * Math.sin(clamp(pt / .3, 0, 1) * Math.PI) : 0);
      const ang = Math.atan2(tipY - handY, tipX - handX);
      c.lineCap = 'round'; c.strokeStyle = '#140c08'; c.lineWidth = 10 * k; c.beginPath(); c.moveTo(handX - 8 * k, handY - 4 * k); c.lineTo(tipX, tipY); c.stroke();
      c.strokeStyle = '#c99658'; c.lineWidth = 5.5 * k; c.beginPath(); c.moveTo(handX - 8 * k, handY - 4 * k); c.lineTo(tipX, tipY); c.stroke();
      fillCircle(c, handX, handY, 8 * k, '#d3a27c', '#140c08', 3 * k);
      c.save(); c.translate(tipX, tipY); c.rotate(ang);
      c.fillStyle = '#d9ae64'; c.strokeStyle = '#140c08'; c.lineWidth = 2.6 * k; c.beginPath(); c.moveTo(-5 * k, -6 * k); c.lineTo(21 * k, -15 * k); c.lineTo(28 * k, 0); c.lineTo(21 * k, 15 * k); c.lineTo(-5 * k, 6 * k); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(82,52,22,.65)'; c.lineWidth = 1.6 * k; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(2 * k, -3 * k + i * 2.2 * k); c.lineTo(23 * k, -11 * k + i * 6.4 * k); c.stroke(); }
      c.fillStyle = '#7a2e22'; c.fillRect(-7 * k, -7 * k, 5 * k, 14 * k); c.restore();
    }

    // Bunny Man's pool-cue lance and shield
    if (phase !== 'won') {
      const handX = bx - 30 * k, handY = baseY - 94 * k;
      const fullLen = Math.max(64 * k, (W * .63 - 30 * k) - (W * .37 + 30 * k));
      let len, ex = 0;
      if (phase === 'charge') { len = lerp(64 * k, fullLen, easeInOut(clamp(pt / (chargeDur * .92), 0, 1))); }
      else if (phase === 'resolve' || phase === 'lost') { len = Math.max(64 * k, handX - (W * .37 + 30 * k)); if (outcome && outcome.blocked) ex = 6 * k * Math.sin(clamp(pt / .3, 0, 1) * Math.PI); }
      else len = 64 * k;
      const tipX = handX - len - ex, tipY = baseY + (feint && (phase === 'charge' || phase === 'resolve') ? LANES[feintTo] : LANES[bLane]) * k;
      c.lineCap = 'round'; c.strokeStyle = '#140c08'; c.lineWidth = 10 * k; c.beginPath(); c.moveTo(handX + 8 * k, handY - 4 * k); c.lineTo(tipX, tipY); c.stroke();
      c.strokeStyle = '#8a5a34'; c.lineWidth = 5.5 * k; c.beginPath(); c.moveTo(handX + 8 * k, handY - 4 * k); c.lineTo(tipX, tipY); c.stroke();
      fillCircle(c, tipX, tipY, 4.6 * k, '#4c86b6', '#140c08', 2.2 * k);
      fillCircle(c, handX, handY, 8.5 * k, '#d4a078', '#140c08', 3 * k);
      // trash-can lid shield at the guarded lane
      const shX = bx - 42 * k, shY = baseY + guardY * k; const R = 25 * k;
      const gx = shX - (W * .5 - 40 * k) * .0; glow(c, shX, shY, R * 2.1, 'rgba(255,200,110,ALPHA)', .34 + .12 * Math.sin(now / 140));
      fillCircle(c, shX, shY, R, '#8f969e', '#140c08', 3.4 * k); fillCircle(c, shX, shY, R * .8, '#b7bec5', '#2a2c30', 2 * k); fillCircle(c, shX, shY, R * .52, '#8f969e', '#2a2c30', 1.8 * k); fillCircle(c, shX, shY, R * .16, '#4d5258', '#140c08', 2 * k);
      c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2.2 * k; c.beginPath(); c.arc(shX, shY, R * .66, -2.5, -1.1); c.stroke();
      c.strokeStyle = '#2a2c30'; c.lineWidth = 2 * k; c.beginPath(); c.moveTo(shX - R * .9, shY - R * .25); c.lineTo(shX - R * 1.15, shY - R * .25); c.lineTo(shX - R * 1.15, shY + R * .25); c.lineTo(shX - R * .9, shY + R * .25); c.stroke();
    }

    // lane guides: guarded lane red, open lanes green, your lane bright
    if (phase === 'read' || phase === 'charge') {
      const gl2 = feint && phase === 'charge' ? feintTo : bLane;
      for (let i = 0; i < 3; i++) {
        const gy = baseY + LANES[i] * k;
        c.save(); c.setLineDash([7 * k, 9 * k]); c.lineWidth = (i === lane ? 3.4 : 2) * k;
        c.strokeStyle = i === gl2 ? 'rgba(255,110,90,.75)' : (i === lane ? 'rgba(140,255,170,.95)' : 'rgba(140,255,170,.4)');
        c.beginPath(); c.moveTo(px + 86 * k, gy); c.lineTo(bx - 74 * k, gy); c.stroke(); c.restore();
        txt(c, LANE_NAMES[i] + (i === gl2 ? ' GUARDED' : ' OPEN'), px + 92 * k, gy - 8 * k, '800 ' + clamp(13 * k, 10, 15) + 'px Barlow Condensed, sans-serif', i === gl2 ? '#ff9b88' : '#a8ffc0', 'left', 'rgba(5,8,12,.85)', 4);
      }
    }
    // particles
    for (const p of dust) { const a = (1 - p.life / p.max) * .35; c.fillStyle = 'rgba(214,178,134,' + a.toFixed(3) + ')'; c.beginPath(); c.arc(p.x, p.y, p.size * (.6 + p.life * 2), 0, TAU); c.fill(); }
    for (const p of sparks) { const a = 1 - p.life / p.max; c.globalAlpha = Math.max(0, a); c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.size * (.6 + a * .6), 0, TAU); c.fill(); }
    c.globalAlpha = 1;

    // banner + timing bar
    if (phase === 'ready') { txt(c, 'PASS ' + pass + ' \u2014 GET READY', W / 2, H * .155, '800 ' + clamp(W * .026, 16, 28) + 'px Barlow Condensed, sans-serif', '#ffe3ad', 'center', 'rgba(5,8,12,.85)', 5); }
    else if (phase === 'read') {
      txt(c, 'BUNNY GUARDS ' + LANE_NAMES[bLane] + ' \u2014 PICK ANOTHER LANE', W / 2, H * .155, '800 ' + clamp(W * .024, 14, 26) + 'px Barlow Condensed, sans-serif', bLane === lane ? '#ffb09a' : '#ffe3ad', 'center', 'rgba(5,8,12,.88)', 5);
    }
    else if (phase === 'charge') {
      const gl = feint ? feintTo : bLane; const moved = feint && pt < .75;
      txt(c, moved ? 'FEINT! SHIELD MOVED TO ' + LANE_NAMES[gl] + '!' : (lane === gl ? 'HE IS GUARDING YOUR LANE \u2014 SWITCH!' : 'STRIKE WHEN THE NEEDLE HITS GOLD'), W / 2, H * .155, '800 ' + clamp(W * .024, 14, 26) + 'px Barlow Condensed, sans-serif', moved ? '#ff9b88' : (lane === gl ? '#ffb09a' : '#ffe3ad'), 'center', 'rgba(5,8,12,.88)', 5);
    }
    if (phase === 'charge') drawTimingBar(W, H, k);

    // floating texts
    for (const f of floats) { const u = f.life / f.max; c.globalAlpha = Math.max(0, 1 - u * u); txt(c, f.text, f.x, f.y - u * 44, '900 ' + clamp(f.size * k * 1.15, 16, 34) + 'px Barlow Condensed, sans-serif', f.col, 'center', 'rgba(5,8,12,.9)', 5); }
    c.globalAlpha = 1;
    // vignette
    const vg = c.createRadialGradient(W / 2, H * .48, Math.min(W, H) * .3, W / 2, H * .48, Math.max(W, H) * .78); vg.addColorStop(0, 'rgba(4,6,10,0)'); vg.addColorStop(1, 'rgba(4,6,10,.62)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
    if (flash > 0) { c.fillStyle = 'rgba(255,240,205,' + clamp(flash, 0, .6) + ')'; c.fillRect(0, 0, W, H); }
    c.restore();
  }
  function drawTimingBar(W, H, k) {
    const bw = Math.min(W * .74, 470), bh = 24 * Math.max(.85, k), x0 = W / 2 - bw / 2, y0 = Math.min(H - 140, H - (S.ctrl ? S.ctrl.offsetHeight : 0) - 34);
    fillRR(c, x0 - 12, y0 - 25, bw + 24, bh + 46, 10, 'rgba(5,8,12,.8)', 'rgba(255,182,72,.4)', 1.5);
    fillRR(c, x0, y0, bw, bh, 6, 'rgba(17,23,32,.95)', 'rgba(243,232,210,.35)', 1.5);
    fillRR(c, x0 + bw * (.5 - .12), y0 + 2, bw * .24, bh - 4, 4, 'rgba(255,140,60,.45)', null);
    fillRR(c, x0 + bw * (.5 - .05), y0 + 2, bw * .10, bh - 4, 4, 'rgba(255,196,64,.98)', '#fff3cf', 1.5);
    c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 1; i < 8; i++) c.fillRect(x0 + bw * i / 8 - .5, y0 + 3, 1, bh - 6);
    const nx = x0 + clamp(needle, 0, 1) * bw; c.fillStyle = '#fff6da'; c.strokeStyle = '#140c08'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(nx, y0 - 9); c.lineTo(nx + 7, y0 - 18); c.lineTo(nx - 7, y0 - 18); c.closePath(); c.fill(); c.stroke();
    c.fillRect(nx - 2.6, y0 - 6, 5.2, bh + 12); c.strokeRect(nx - 2.6, y0 - 6, 5.2, bh + 12);
    const label = strikeLocked ? (strikeQ === 'perfect' ? 'PERFECT!' : strikeQ === 'good' ? 'GOOD!' : 'OFF BEAT') : 'STRIKE ON GOLD';
    txt(c, label, W / 2, y0 - 30, '800 ' + clamp(W * .019, 12, 17) + 'px Barlow Condensed, sans-serif', strikeLocked ? (strikeQ === 'miss' ? '#ff9b88' : '#ffe3ad') : 'rgba(243,232,210,.82)', 'center', null, 0);
  }

  function start() {
    S.setControls('<div class="ctrl-row ctrl-joust"><button class="gbtn lane" type="button" data-lane="0">High</button><button class="gbtn lane" type="button" data-lane="1">Mid</button><button class="gbtn lane" type="button" data-lane="2">Low</button><button class="gbtn primary big" type="button" id="j-strike">Strike <span class="kb">Space</span></button></div><div class="ctrl-hint">Pick a lane his shield is not guarding &middot; slide thumb on scene &middot; tap STRIKE on gold</div>');
    const tapBind = (el, fn) => {
      el.addEventListener('pointerdown', e => { if (e.button && e.button !== 0) return; e.preventDefault(); el.classList.add('is-down'); fn(e); });
      const up = () => el.classList.remove('is-down');
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
      el.addEventListener('click', e => { if (e.detail === 0) fn(e); });
    };
    S.ctrl.querySelectorAll('.gbtn.lane').forEach(b => tapBind(b, () => setLane(+b.dataset.lane)));
    tapBind($('#j-strike', S.ctrl), strike);
    // Thumb on the scene itself: lane follows thumb height 1:1, on contact
    // and while sliding, so the lance is where the thumb says it is.
    let thumbPtr = null;
    const laneFromThumb = e => {
      const r = S.canvas.getBoundingClientRect(), L = layout();
      const y = (e.clientY - r.top - L.baseY) / L.k;
      let best = 0; for (let i = 1; i < 3; i++) if (Math.abs(y - LANES[i]) < Math.abs(y - LANES[best])) best = i;
      setLane(best);
    };
    S.on(S.canvas, 'pointerdown', e => { e.preventDefault(); thumbPtr = e.pointerId; try { S.canvas.setPointerCapture(e.pointerId); } catch (err) { } laneFromThumb(e); });
    S.on(S.canvas, 'pointermove', e => { if (thumbPtr === e.pointerId) laneFromThumb(e); });
    const thumbUp = e => { if (thumbPtr === e.pointerId) thumbPtr = null; };
    S.on(window, 'pointerup', thumbUp); S.on(window, 'pointercancel', thumbUp);
    S.key((e, down) => {
      if (!down) return; const k = e.key;
      if (k === 'ArrowUp' || k === 'w' || k === 'W') { e.preventDefault(); setLane(lane - 1); }
      else if (k === 'ArrowDown' || k === 's' || k === 'S') { e.preventDefault(); setLane(lane + 1); }
      else if (k === ' ' || k === 'Enter') { e.preventDefault(); strike(e); }
    });
    S.setBars(hpP, hpB / HPB_MAX * 100); updateExtra(); syncLaneButtons();
    beginReady();
    S.loop((dt) => { update(dt); draw(performance.now()); });
  }
  return { start };
};

/* ==========================================================================
   CHAPTER II — RUNNING OF THE BULLS* (*DOGS)
   ========================================================================== */
MiniGames.run = function (S) {
  const c = S.ctx;
  const START_GAP = 36, MAX_GAP = 52;
  let t = 0, phase = 'ready', pt = 0, gap = START_GAP, hearts = 4, invuln = 0, scroll = 0, speedMul = 1;
  let ali = { y: 0, vy: 0, onGround: true, slide: 0 };
  let ents = [], nextHazard = 0, nextChili = 0, combo = 0, clears = 0, chilis = 0, shake = 0, flash = 0, flashCol = '255,120,90';
  let particles = [], floats = [], finished = false, taunt = '', tauntT = 0, nextTaunt = 1.6, dustT = 0, bg = { w: 0, h: 0 };
  const rand = rng(90210);
  const TAUNTS = ['SIC \'EM!', 'RUN, ALI, RUN!', 'CAN\'T CATCH ME!', 'NICE SHOES!', 'WHO LET THE DOGS OUT? ...ME!', 'TOO SLOW!'];

  function layout() { const W = S.W, H = S.H; const k = clamp(Math.min(W, H * 1.8) / 800, .62, 1.05); const groundY = H * .785; return { W, H, k, groundY, roadTop: groundY - 14 * k, aliX: W * .25 }; }
  function bossPct() { return clamp(gap / START_GAP * 100, 0, 100); }
  function updateHud() {
    S.setBars(hearts / 4 * 100, bossPct());
    const tag = phase === 'caught' ? 'Caught him!' : 'Lead ' + Math.max(0, Math.ceil(gap)) + ' yd';
    S.setExtra('<span class="tag">' + tag + '</span>');
  }
  function addFloat(x, y, text, col, size) { floats.push({ x, y, text, col, size: size || 22, life: 0, max: 1.0 }); }
  function dustPuff(x, y, n, k, col) { for (let i = 0; i < n; i++) particles.push({ kind: 'dust', x: x + rnd(-10, 10) * k, y: y - rnd(0, 12) * k, vx: rnd(-120, -20) * k, vy: rnd(-55, -5) * k, life: 0, max: rnd(.35, .8), size: rnd(5, 13) * k, col: col || '214,178,134' }); }
  function confetti(x, y, n) { const cols = ['#ffd27a', '#ff9a3c', '#ff6044', '#f4e8d2', '#8fc070', '#6ad9ff']; for (let i = 0; i < n; i++) { const a = rnd(-Math.PI, 0), sp = rnd(120, 520); particles.push({ kind: 'confetti', x: x + rnd(-20, 20), y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: rnd(.7, 1.5), size: rnd(3, 7), col: pick(cols), rot: rnd(TAU), vr: rnd(-12, 12) }); } }

  function begin() { phase = 'ready'; pt = 0; gap = START_GAP + (FX().gap || 0) - (UP('running-shoes') ? 3 : 0); hearts = 4; invuln = 0; ali = { y: 0, vy: 0, onGround: true, slide: 0 }; ents = []; nextHazard = 1.15; nextChili = 2.2; combo = 0; clears = 0; chilis = 0; tauntT = 0; updateHud(); }
  function jump() {
    if (phase !== 'run') return;
    if (ali.onGround && ali.slide <= 0) { const k = layout().k; ali.vy = 900 * k; ali.onGround = false; Sound.play('jump'); dustPuff(layout().aliX, layout().groundY, 4, k); }
  }
  function slide() {
    if (phase !== 'run') return;
    if (ali.onGround) { if (ali.slide <= 0) { ali.slide = .52; Sound.play('slide'); dustPuff(layout().aliX, layout().groundY, 6, layout().k); } }
  }
  function spawnHazard() {
    const L = layout(), r = Math.random();
    let type = r < .34 ? 'dog' : r < .6 ? 'cooler' : r < .82 ? 'clothesline' : 'flamingo';
    if (type === 'clothesline' && ents.length && ents[ents.length - 1].type === 'clothesline') type = 'cooler';
    ents.push({ type, x: L.W + 90 * L.k, tested: false, hit: false, cleared: false, ph: rnd(TAU) });
  }
  function spawnChili() { const L = layout(); ents.push({ type: 'chili', x: L.W + 60 * L.k, y: L.groundY - (78 + rnd(0, 46)) * L.k, collected: false, ph: rnd(TAU), tested: false }); }
  function applyHit(ent) {
    if (invuln > 0) { ent.hit = true; return; }
    const L = layout(), k = L.k; hearts--; invuln = 1.25; gap = Math.min(MAX_GAP, gap + 9); combo = 0; ali.slide = 0; shake = 14 * k; flash = .32; flashCol = '255,96,70';
    Sound.play('stumble'); addFloat(L.aliX, L.groundY - 160 * k, 'STUMBLE! +9 yd', '#ff9b88', 24); dustPuff(L.aliX, L.groundY, 12, k, '231,196,150'); updateHud();
    if (hearts <= 0) { phase = 'lost'; pt = 0; Sound.play('boo'); }
  }
  function awardClear(ent) {
    const L = layout(), k = L.k; clears++; combo++; const amount = (combo % 3 === 0 ? 5.5 : 4) * (FX().clear || 1); gap = Math.max(0, gap - amount); Sound.play(combo % 3 === 0 ? 'chili' : 'clear'); addFloat(L.aliX + 30 * k, L.groundY - (155 + rnd(0, 20)) * k, combo % 3 === 0 ? 'STYLE! -5.5 yd' : 'CLEAN! -4 yd', combo % 3 === 0 ? '#ffe08a' : '#d8f0c0', 22); updateHud();
    if (gap <= 0) startCatch();
  }
  function collect(ent) {
    const L = layout(), k = L.k; ent.collected = true; chilis++; gap = Math.max(0, gap - 2.5); Sound.play('chili'); addFloat(ent.x, ent.y - 26 * k, 'HOT SAUCE! -2.5 yd', '#ffcf86', 21); updateHud();
    if (gap <= 0) startCatch();
  }
  function startCatch() { if (phase !== 'run') return; phase = 'caught'; pt = 0; Sound.play('stumble'); Sound.play('crowdBig'); addFloat(layout().W * .5, layout().groundY - 230 * layout().k, 'GOTCHA!', '#ffe08a', 40); confetti(layout().W * .62, layout().groundY - 120 * layout().k, 70); updateHud(); }

  function update(dt) {
    t += dt; pt += dt; const L = layout(), k = L.k, W = L.W, H = L.H, groundY = L.groundY, aliX = L.aliX;
    shake = Math.max(0, shake - dt * 46 * k); flash = Math.max(0, flash - dt * 1.6); tauntT = Math.max(0, tauntT - dt); invuln = Math.max(0, invuln - dt);
    if (phase === 'ready') {
      if (pt >= 1.05) { phase = 'run'; pt = 0; Sound.play('whoosh'); }
      scroll += 240 * k * dt;
    } else if (phase === 'run') {
      speedMul = 1 + Math.min(.18, combo * .018); scroll += 430 * k * speedMul * dt; gap = Math.min(MAX_GAP, gap + 1.25 * dt);
      // physics
      if (!ali.onGround) { ali.y += ali.vy * dt; ali.vy -= 3600 * k * dt; if (ali.y <= 0) { ali.y = 0; ali.vy = 0; ali.onGround = true; ali.slide = 0; dustPuff(aliX, groundY, 4, k); Sound.play('step'); } }
      if (ali.slide > 0) { ali.slide -= dt; }
      dustT -= dt; if (ali.onGround && dustT <= 0) { dustT = .09; dustPuff(aliX - 8 * k, groundY, 1, k); }
      nextHazard -= dt; if (nextHazard <= 0) { spawnHazard(); nextHazard = rnd(.85, 1.15) / Math.min(1.25, speedMul) / (FX().hazard || 1); }
      nextChili -= dt; if (nextChili <= 0) { spawnChili(); nextChili = rnd(2.3, 3.6) / (FX().chili || 1); }
      nextTaunt -= dt; if (nextTaunt <= 0) { taunt = pick(TAUNTS); tauntT = 1.5; nextTaunt = rnd(2.8, 4.6); }
      for (const ent of ents) {
        ent.x -= 430 * k * speedMul * dt;
        if (ent.type === 'chili') {
          if (!ent.collected && Math.abs(ent.x - aliX) < 36 * k) { const cy = groundY - ali.y - (ali.slide > 0 ? 34 : 62) * k; if (Math.abs(cy - ent.y) < 62 * k) collect(ent); }
        } else {
          if (!ent.tested && ent.x < aliX + 36 * k && ent.x > aliX - 30 * k) {
            ent.tested = true;
            let safe;
            if (ent.type === 'clothesline') safe = ali.slide > 0;
            else safe = ali.y > 36 * k;
            if (!safe) { ent.hit = true; applyHit(ent); if (phase !== 'run') break; }
            else if (ent.x > aliX - 20 * k) { /* still overlapping; clear is rewarded when past */ }
          }
          if (!ent.hit && !ent.cleared && ent.tested && ent.x < aliX - 32 * k) { ent.cleared = true; awardClear(ent); if (phase !== 'run') break; }
        }
      }
      ents = ents.filter(e => e.x > -180 * k && !e.collected);
      if (phase === 'caught') { Sound.play('crowdBig'); }
    } else if (phase === 'caught') {
      scroll += Math.max(0, 300 * k * (1 - pt / .5)) * dt;
      if (pt >= .28 && pt - dt < .28) { Sound.play('stumble'); confetti(W * .6, groundY - 150 * k, 50); }
      if (pt >= 1.55) { if (!finished) { finished = true; finishGame(S, true, ['Time: ' + t.toFixed(1) + 's', 'Clean clears: ' + clears, 'Hot sauce: ' + chilis]); } }
    } else if (phase === 'lost') {
      scroll += 120 * k * dt * Math.max(0, 1 - pt);
      if (pt >= 1.2) { if (!finished) { finished = true; finishGame(S, false, null); } }
    }
    for (const p of particles) { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.kind === 'confetti') { p.vy += 520 * dt; p.vx *= .985; p.rot += p.vr * dt; } else { p.vx *= .95; p.vy *= .95; } }
    particles = particles.filter(p => p.life < p.max);
    for (const f of floats) f.life += dt; floats = floats.filter(f => f.life < f.max);
    if (phase === 'caught' && Math.random() < .4) { /* extra confetti pop */ }
  }

  /* ---------- drawing ---------- */
  function ensureBg() {
    const L = layout(), W = L.W, H = L.H, k = L.k, groundY = L.groundY, r = rng(1337);
    if (bg.w === W && bg.h === H) return;
    const span = W + 520 * k + 320;
    bg = { w: W, h: H, span, stars: [], clouds: [], farPines: [], trailers: [], poles: [], crowd: [], gravel: [], tufts: [] };
    for (let i = 0; i < 40; i++) bg.stars.push({ x: r() * W, y: r() * H * .34, s: .6 + r() * 1.4, ph: r() * TAU });
    for (let i = 0; i < 6; i++) bg.clouds.push({ x: r() * W, y: H * (.12 + r() * .2), w: (110 + r() * 150) * k, h: (16 + r() * 22) * k, a: .14 + r() * .2, sp: (3 + r() * 6) });
    for (let x = 0; x < span; x += (20 + r() * 22) * k) bg.farPines.push({ x, base: groundY - 38 * k, h: (90 + r() * 95) * k, c: r() < .5 ? '#2a2c42' : '#34324c' });
    const cols = [['#d8c3a5', '#8a3e32'], ['#d7a8a1', '#7a3a36'], ['#a8bab6', '#3e4a4e'], ['#dccbaa', '#8a5a2f'], ['#b4bcc6', '#495468'], ['#e6d6b8', '#a35238']];
    let tx = 40 * k; while (tx < span - 200 * k) { const w = (150 + r() * 90) * k, h = (68 + r() * 28) * k, col = cols[Math.floor(r() * cols.length)]; bg.trailers.push({ x: tx, w, h, baseY: groundY - 22 * k, col: col[0], roof: col[1], lit: r() < .8, windows: 3 + Math.floor(r() * 3), door: r() < .7 ? 1 + Math.floor(r() * 2) : 0, awn: r() < .4 ? (r() < .5 ? '#a84a35' : '#3f5b62') : null }); tx += w + (40 + r() * 70) * k; }
    for (let x = 80 * k; x < span - 60; x += (230 + r() * 80) * k) bg.poles.push({ x, h: (150 + r() * 40) * k });
    for (let i = 0; i < 10; i++) bg.crowd.push({ x: r() * span, y: groundY - 14 * k, s: (56 + r() * 26) * k, col: pick(['#2a2230', '#1f2833', '#33261f', '#243027', '#3a2a22']), hat: r() < .5, hatc: pick(['#7b3a2b', '#2d3c4e', '#3d4630', '#1b1b1d']), ph: r() * TAU });
    for (let i = 0; i < 120; i++) bg.gravel.push({ x: r() * W, y: groundY + r() * (H - groundY), s: (.8 + r() * 2.2) * k, a: .07 + r() * .16 });
    for (let i = 0; i < 30; i++) bg.tufts.push({ x: r() * span, y: groundY - 12 * k + r() * 8 * k, h: (9 + r() * 16) * k, n: 3 + Math.floor(r() * 3) });
  }
  function wrapX(x, off, span, margin) { return ((((x - off) % span) + span) % span) - margin; }
  function drawTrailerRun(tr, k, t) {
    const x = tr.x, w = tr.w, h = tr.h, y = tr.baseY;
    fillRR(c, x, y - h, w, h, 5 * k, tr.col, '#2a1a16', 2.4 * k); fillRR(c, x - 3 * k, y - h - 4 * k, w + 6 * k, 7 * k, 3 * k, tr.roof, '#2a1a16', 2 * k);
    const n = tr.windows, ww = Math.min(24 * k, w / (n + 1.4)), gapW = (w - n * ww) / (n + 1), wy = y - h + h * .26, wh = h * .3;
    for (let i = 0; i < n; i++) { const wx = x + gapW + i * (ww + gapW); if (tr.door && i === tr.door - 1) { fillRR(c, wx - 2 * k, y - h + h * .16, ww + 4 * k, h - h * .16 - 4 * k, 2 * k, '#4b3a30', '#2a1a16', 2 * k); } else { fillRR(c, wx, wy, ww, wh, 2 * k, tr.lit ? '#ffd27a' : '#2c3340', '#2a1a16', 1.8 * k); if (tr.lit) { c.fillStyle = 'rgba(255,240,190,.5)'; c.fillRect(wx + ww * .48, wy, 1.2 * k, wh); glow(c, wx + ww / 2, wy + wh / 2, 20 * k, 'rgba(255,196,100,ALPHA)', .25); } } }
    fillCircle(c, x + w * .2, y, 8 * k, '#1a1414', '#080606', 2.4 * k); fillCircle(c, x + w * .2, y, 3.2 * k, '#8f8677'); fillCircle(c, x + w * .8, y, 8 * k, '#1a1414', '#080606', 2.4 * k); fillCircle(c, x + w * .8, y, 3.2 * k, '#8f8677');
    if (tr.awn) { c.fillStyle = tr.awn; c.beginPath(); c.moveTo(x + w * .16, y - h - 4 * k); c.lineTo(x + w * .5, y - h - 4 * k); c.lineTo(x + w * .44, y - h + 10 * k); c.lineTo(x + w * .08, y - h + 10 * k); c.closePath(); c.fill(); c.strokeStyle = '#2a1a16'; c.lineWidth = 2 * k; c.stroke(); }
    c.strokeStyle = '#2a1a16'; c.lineWidth = 2 * k; c.beginPath(); c.moveTo(x + w * .72, y - h - 3 * k); c.lineTo(x + w * .72, y - h - 15 * k); c.stroke();
  }

  /* Ali: side view, facing right. Origin at her feet. */
  function drawAli(x, groundY, k, o) {
    const run = t * 13.5, sliding = o.slide > 0, air = !o.onGround;
    c.save(); c.translate(x, groundY + 1 * k); c.scale(k, k);
    if (sliding) { c.translate(0, -3); c.rotate(-1.02); }
    if (o.invuln > 0 && Math.floor(t * 18) % 2 === 0) c.globalAlpha = .72;
    const bob = air ? 0 : Math.abs(Math.sin(run)) * 3.5;
    c.translate(0, -o.y / k - bob);
    // leg angles
    let th1, th2, kn1, kn2, arm1, arm2;
    if (air) { th1 = .95; kn1 = .4; th2 = -.55; kn2 = -.85; arm1 = 1.1; arm2 = -.9; }
    else { th1 = Math.sin(run) * .95; kn1 = Math.max(0, Math.sin(run + 1.2)) * .95; th2 = Math.sin(run + Math.PI) * .95; kn2 = Math.max(0, Math.sin(run + Math.PI + 1.2)) * .95; arm1 = Math.sin(run + Math.PI) * 1.05; arm2 = Math.sin(run) * 1.05; }
    const hipX = 0, hipY = -76;
    // hair behind
    bezLimb(c, -6, -136, -24, -132, -34 + Math.sin(run * .5) * 5, -112, -48 + Math.sin(run * .5) * 6, -104, 15, '#141317', '#0b0808', 3);
    bezLimb(c, -3, -128, -20, -112, -34 + Math.sin(run * .5 + 1) * 5, -96, -44 + Math.sin(run * .5 + 1) * 6, -80, 13, '#18161b', '#0b0808', 3);
    // back arm
    function drawArm(a, col, sleeve) {
      const sx = 3, sy = -112, ex = sx + Math.sin(a) * 24 + 8, ey = sy + Math.cos(a) * 18 + 12;
      limb(c, sx, sy, ex, ey, 8, '#c99570', '#140c08', 3); fillCircle(c, ex, ey, 5.4, '#d8a27a', '#140c08', 2.8);
    }
    function drawLeg(th, kn, colShoe) {
      const kx = hipX + Math.sin(th) * 36, ky = hipY + Math.cos(th) * 36; const fx = kx + Math.sin(th - kn) * 36, fy = ky + Math.cos(th - kn) * 36;
      limb(c, hipX, hipY, kx, ky, 14, '#d5a078', '#140c08', 3.5);
      limb(c, kx, ky, fx, fy, 11, '#c8946e', '#140c08', 3.5);
      // shorts on upper thigh
      limb(c, hipX, hipY, lerp(hipX, kx, .55), lerp(hipY, ky, .55), 16, '#51627a', '#140c08', 3.5);
      // boot
      c.save(); c.translate(fx, fy); c.rotate((th - kn) * .6); fillRR(c, -7, -5, 25, 11, 4, '#39281e', '#140c08', 3.2); fillRR(c, -7, 4, 25, 4, 2, '#1a1210', '#140c08', 2); c.restore();
    }
    drawArm(arm1); drawLeg(th2, kn2); drawLeg(th1, kn1);
    // torso (black tank) and denim shorts
    fillRR(c, -13, -122, 27, 48, 12, '#18181c', '#0b0808', 3.8);
    fillRR(c, -15, -82, 30, 17, 7, '#51627a', '#140c08', 3.5);
    c.fillStyle = '#c99570'; c.fillRect(-8, -121, 17, 8);
    c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-9, -114); c.lineTo(-4, -94); c.stroke();
    // neck + head
    fillRR(c, 1, -132, 9, 14, 4, '#c99570', '#140c08', 3);
    fillCircle(c, 7, -144, 13.5, '#d8a27a', '#140c08', 3.8);
    // face details facing right
    fillCircle(c, 13, -147, 1.8, '#151219'); c.strokeStyle = '#140c08'; c.lineWidth = 2; c.beginPath(); c.moveTo(9, -151); c.lineTo(16, -151); c.stroke();
    c.strokeStyle = '#7a2e29'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(12, -141); c.quadraticCurveTo(16, -138, 19, -141); c.stroke();
    fillCircle(c, 17, -140, 1.6, '#9aa2a8'); fillCircle(c, 22, -143, 1, '#151219');
    // star mark
    c.fillStyle = '#1a1414'; c.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; c.lineTo(8 + Math.cos(a) * 2.4, -139 + Math.sin(a) * 2.4); c.lineTo(8 + Math.cos(a + TAU / 10) * 1.1, -139 + Math.sin(a + TAU / 10) * 1.1); } c.closePath(); c.fill();
    // front hair
    fillCircle(c, 2, -151, 10, '#141317', '#0b0808', 3); c.beginPath(); c.ellipse(5, -150, 11, 8, -.35, Math.PI * .95, Math.PI * 1.95); c.fillStyle = '#141317'; c.fill();
    bezLimb(c, 0, -148, -8, -136, -16, -128, -10, -116, 6, '#151318', '#0b0808', 2.2);
    // front arm
    drawArm(arm2);
    c.restore();
  }

  /* Bunny Man on the mower, seen from behind/side, facing right, looking back sometimes */
  function drawBunnyMower(x, y, k, ang, o) {
    o = o || {};
    c.save(); c.translate(x, y); c.scale(k * .86, k * .86); if (ang) c.rotate(ang);
    const wob = Math.sin(t * 16) * 2.2;
    // shadow
    c.fillStyle = 'rgba(0,0,0,.32)'; c.beginPath(); c.ellipse(0, 0, 58, 8, 0, 0, TAU); c.fill();
    function wheel(wx, wy, r, rot) { fillCircle(c, wx, wy, r, '#171513', '#0b0807', 4); fillCircle(c, wx, wy, r * .6, '#443c35', '#0b0807', 2.6); c.save(); c.translate(wx, wy); c.rotate(rot); c.strokeStyle = 'rgba(15,11,8,.8)'; c.lineWidth = 2.6; for (let i = 0; i < 5; i++) { c.rotate(TAU / 5); c.beginPath(); c.moveTo(r * .28, 0); c.lineTo(r * .9, 0); c.stroke(); } c.restore(); }
    wheel(-34, -18, 20, t * 16); wheel(34, -16, 16, t * 19);
    fillRR(c, -46, -48, 92, 30, 11, '#252930', '#120c0a', 4); fillRR(c, 14, -55, 36, 19, 7, '#383e49', '#120c0a', 4); fillRR(c, -42, -60, 34, 13, 6, '#5e2a22', '#120c0a', 3.5);
    c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 2; c.beginPath(); c.moveTo(18, -51); c.lineTo(42, -51); c.stroke();
    glow(c, 50, -40, 22, 'rgba(255,220,140,ALPHA)', .5); fillCircle(c, 50, -40, 4.4, '#ffeab0', '#3a2414', 2);
    fillRR(c, -54, -40, 10, 7, 2, '#6a6a70', '#120c0a', 2.4);
    // exhaust smoke puffs
    for (let i = 0; i < 3; i++) { const q = (t * 1.4 + i * .33) % 1; fillCircle(c, -62 - q * 24, -42 - q * 26, (5 + q * 10), 'rgba(190,184,172,' + (.24 * (1 - q)).toFixed(3) + ')'); }
    limb(c, 18, -53, 8, -88, 5, '#241f1c', '#120c0a', 2.5);
    // rider bunny
    c.save(); c.translate(0, wob * .3);
    limb(c, -10, -64, -4, -46, 15, '#536243', '#140c08', 3.5);
    fillEllipse(c, 0, -112, 17, 20, .25, '#3f4b35', '#140c08', 3.6);
    fillRR(c, -20, -108, 44, 54, 18, '#5c6c48', '#140c08', 4);
    limb(c, 6, -98, 25, -90, 14, '#d9caa8', '#140c08', 3.5); fillCircle(c, 29, -89, 7, '#d4a078', '#140c08', 3);
    // ears
    c.save(); c.translate(0, -140); c.rotate(-.12 + Math.sin(t * 9) * .06); fillEllipse(c, 0, -23, 9, 24, 0, '#e9e0ce', '#140c08', 3.6); fillEllipse(c, 0, -23, 4.2, 16, 0, '#c89090'); c.restore();
    c.save(); c.translate(15, -140); c.rotate(.16 - Math.sin(t * 9) * .06); fillEllipse(c, 0, -22, 8.6, 22, 0, '#e9e0ce', '#140c08', 3.6); fillEllipse(c, 0, -22, 4, 15, 0, '#c89090'); c.restore();
    // mask turned slightly back
    fillEllipse(c, 4, -120, 21, 22, -.1, '#e8dfcd', '#140c08', 4);
    c.strokeStyle = '#4a3a2e'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -140); c.lineTo(5, -130); c.lineTo(-1, -125); c.stroke();
    fillEllipse(c, -4, -125, 6, 7.5, -.15, '#0a0605'); fillEllipse(c, 12, -123, 5.4, 7, .15, '#0a0605');
    c.fillStyle = '#7c5c42'; c.beginPath(); c.ellipse(7, -97, 16, 11, 0, 0, Math.PI); c.fill(); c.strokeStyle = '#140c08'; c.lineWidth = 3; c.stroke();
    c.restore();
    c.restore();
  }

  function drawDog(ent, x, y, k) {
    c.save(); c.translate(x, y); c.scale(k, k);
    const run = t * 18 + ent.ph, bob = Math.abs(Math.sin(run)) * 3;
    c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0, 2, 40, 7, 0, 0, TAU); c.fill();
    // legs
    const legs = [[-20, .0], [-12, Math.PI], [16, Math.PI * .9], [25, Math.PI * .1]];
    legs.forEach(([lx, ph]) => { const sw = Math.sin(run + ph) * 11; limb(c, lx, -26, lx + sw, -2 - Math.max(0, Math.cos(run + ph)) * 5 - bob * .3, 8.5, '#b98252', '#150c08', 3.2); fillRR(c, lx + sw - 6, -7, 13, 8, 3, '#e6d6bf', '#150c08', 2.4); });
    // body
    fillEllipse(c, 0, -34 - bob * .4, 37, 20, -.05, '#c28a58', '#150c08', 4);
    fillEllipse(c, 7, -27 - bob * .4, 28, 11, .05, '#eadbc5', null);
    // tail
    bezLimb(c, 32, -44 - bob * .4, 46, -54, 46, -64 + Math.sin(run) * 5, 38, -68 + Math.sin(run) * 5, 8, '#c28a58', '#150c08', 3.2);
    // collar
    fillRR(c, -24, -49 - bob * .4, 9, 24, 4, '#b52e2a', '#150c08', 2.6); fillCircle(c, -20, -24 - bob * .4, 2.6, '#ffd27a');
    // head
    c.save(); c.translate(-34, -48 - bob * .4); c.rotate(-.06);
    fillEllipse(c, 0, 0, 19, 17, 0, '#c28a58', '#150c08', 4);
    fillEllipse(c, -20, 7, 15, 9, .08, '#eadbc5', '#150c08', 3.6);
    fillEllipse(c, -35, 4, 5, 4.4, 0, '#17100c');
    // open jaw
    c.fillStyle = '#6f1d18'; c.beginPath(); c.moveTo(-30, 12); c.lineTo(-10, 14); c.lineTo(-18, 24); c.closePath(); c.fill(); c.strokeStyle = '#150c08'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#fff6e6'; c.beginPath(); c.moveTo(-29, 12.5); c.lineTo(-24, 20); c.lineTo(-21, 12.8); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-17, 13.4); c.lineTo(-15, 20); c.lineTo(-11, 13.8); c.closePath(); c.fill();
    // ear
    c.fillStyle = '#a26f44'; c.beginPath(); c.moveTo(2, -14); c.lineTo(10, -28); c.lineTo(15, -10); c.closePath(); c.fill(); c.strokeStyle = '#150c08'; c.lineWidth = 3; c.stroke();
    // eye
    fillCircle(c, -9, -4, 2.8, '#140d09'); c.strokeStyle = '#150c08'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-15, -9); c.lineTo(-4, -7); c.stroke();
    c.restore();
    c.restore();
  }
  function drawCooler(x, y, k) {
    c.save(); c.translate(x, y); c.scale(k, k);
    c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0, 2, 34, 7, 0, 0, TAU); c.fill();
    fillRR(c, -28, -40, 56, 36, 6, '#c9452f', '#150c08', 3.8); fillRR(c, -31, -48, 62, 12, 5, '#f2e6d0', '#150c08', 3.8);
    fillRR(c, -20, -27, 40, 4, 2, 'rgba(255,255,255,.25)', null);
    c.strokeStyle = '#150c08'; c.lineWidth = 3.2; c.beginPath(); c.moveTo(-18, -49); c.quadraticCurveTo(0, -60, 18, -49); c.stroke();
    fillRR(c, -7, -44, 14, 5, 2, '#d8c9ad', '#150c08', 2);
    // snowflake mark
    c.save(); c.translate(0, -16); c.strokeStyle = '#f6ecd8'; c.lineWidth = 2.2; for (let i = 0; i < 3; i++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(-7, 0); c.lineTo(7, 0); c.stroke(); } c.restore();
    c.restore();
  }
  function drawFlamingo(x, y, k) {
    c.save(); c.translate(x, y); c.scale(k, k);
    c.fillStyle = 'rgba(0,0,0,.26)'; c.beginPath(); c.ellipse(0, 2, 24, 6, 0, 0, TAU); c.fill();
    c.strokeStyle = '#d9677a'; c.lineWidth = 4.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-2, -6); c.lineTo(0, -44); c.stroke();
    c.strokeStyle = '#150c08'; c.lineWidth = 7; c.beginPath(); c.moveTo(-2, -6); c.lineTo(0, -44); c.stroke(); c.strokeStyle = '#e27a8c'; c.lineWidth = 3.6; c.beginPath(); c.moveTo(-2, -6); c.lineTo(0, -44); c.stroke();
    c.strokeStyle = '#150c08'; c.lineWidth = 3.2; c.beginPath(); c.moveTo(0, -44); c.quadraticCurveTo(4, -62, -8, -66); c.stroke();
    fillEllipse(c, 0, -45, 19, 12, -.25, '#ef8a9c', '#150c08', 3.6); fillEllipse(c, -8, -68, 8, 7, 0, '#f29aab', '#150c08', 3.4);
    c.fillStyle = '#2a1b16'; c.beginPath(); c.moveTo(-15, -68); c.lineTo(-27, -63); c.lineTo(-14, -62); c.closePath(); c.fill(); c.strokeStyle = '#150c08'; c.lineWidth = 2.4; c.stroke();
    fillCircle(c, -9, -70, 1.7, '#150c08');
    c.restore();
  }
  function drawClothesline(ent, x, y, k) {
    c.save(); c.translate(x, y); c.scale(k, k);
    const H = -92, fl = Math.sin(t * 7 + ent.ph) * 4;
    // far pole
    fillRR(c, 82, H - 34, 7, 34 + 20, 3, '#4a3628', '#150c08', 3);
    // rope
    c.strokeStyle = '#150c08'; c.lineWidth = 4; c.beginPath(); c.moveTo(-86, H - 6); c.quadraticCurveTo(0, H + 14, 86, H - 6); c.stroke();
    c.strokeStyle = '#d8c8a8'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-86, H - 6); c.quadraticCurveTo(0, H + 14, 86, H - 6); c.stroke();
    // hanging laundry
    function sheet(sx, w, len, col, stripe) { const yy = H + 2 - (sx + 86) * (sx - 86) * -.0009; c.fillStyle = col; c.beginPath(); c.moveTo(sx - w / 2, yy); c.lineTo(sx + w / 2, yy); c.quadraticCurveTo(sx + w / 2 + fl, yy + len * .6, sx + w / 2 + fl * 1.6, yy + len); c.lineTo(sx - w / 2 + fl * 1.5, yy + len); c.quadraticCurveTo(sx - w / 2 + fl, yy + len * .5, sx - w / 2, yy); c.closePath(); c.fill(); c.strokeStyle = '#150c08'; c.lineWidth = 3; c.stroke(); if (stripe) { c.strokeStyle = stripe; c.lineWidth = 3.2; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(sx - w / 2 + w * i / 4, yy + 4); c.lineTo(sx - w / 2 + w * i / 4 + fl * 1.4, yy + len - 3); c.stroke(); } } }
    sheet(-48, 34, 48, '#f0e4cc', '#b5493a'); sheet(-6, 26, 40, '#6f8fb0', null); sheet(34, 38, 44, '#f4ead8', '#c9793d');
    // pegs
    [-65, -31, 3, 15, 53].forEach(px => fillRR(c, px - 3, H - 5 + (1 - (px / 86) * (px / 86)) * 5, 6, 12, 2, '#c99a5e', '#150c08', 2));
    c.restore();
  }
  function drawChili(ent, x, y, k) {
    const yy = y + Math.sin(t * 3.6 + ent.ph) * 5 * k;
    c.save(); c.translate(x, yy); c.scale(k, k);
    glow(c, 0, 0, 40, 'rgba(255,150,80,ALPHA)', .55);
    c.rotate(-.35 + Math.sin(t * 2 + ent.ph) * .12);
    c.fillStyle = '#d5322a'; c.strokeStyle = '#2a0b08'; c.lineWidth = 4; c.beginPath(); c.moveTo(6, -18); c.quadraticCurveTo(16, -4, 10, 12); c.quadraticCurveTo(4, 26, -8, 24); c.quadraticCurveTo(-14, 12, -6, -2); c.quadraticCurveTo(0, -12, -2, -20); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.ellipse(2, 2, 3, 10, -.35, 0, TAU); c.fill();
    c.fillStyle = '#5d8a4a'; c.beginPath(); c.moveTo(-2, -19); c.quadraticCurveTo(-6, -30, 4, -32); c.quadraticCurveTo(8, -25, 6, -18); c.closePath(); c.fill(); c.strokeStyle = '#1b130b'; c.lineWidth = 3; c.stroke();
    c.restore();
  }

  function draw(now) {
    ensureBg(); const L = layout(), W = L.W, H = L.H, k = L.k, groundY = L.groundY, roadTop = L.roadTop, aliX = L.aliX, span = bg.span, margin = 160 * k;
    c.save(); if (shake > .2) c.translate(rnd(-shake, shake), rnd(-shake, shake) * .6);
    // sky
    vgrad(c, -30, -30, W + 60, H + 60, [[0, '#141e38'], [.24, '#3f3356'], [.46, '#b85648'], [.6, '#f0954e'], [.72, '#ffc06a'], [1, '#1a1410']]);
    for (const s of bg.stars) { c.globalAlpha = .2 + .45 * Math.abs(Math.sin(now / 900 + s.ph)); c.fillStyle = '#f4eedf'; c.fillRect(s.x, s.y, s.s, s.s); } c.globalAlpha = 1;
    const sx = W * .68, sy = H * .37, sr = Math.min(W, H) * .16;
    glow(c, sx, sy, sr * 2.8, 'rgba(255,170,80,ALPHA)', .5); fillCircle(c, sx, sy, sr, '#ffe09a'); fillCircle(c, sx, sy, sr * .82, '#ffbd5e');
    for (const cl of bg.clouds) { const cx = ((cl.x + now / 1000 * cl.sp) % (W + 300) + W + 300) % (W + 300) - 150; c.fillStyle = 'rgba(54,34,58,' + cl.a + ')'; c.beginPath(); c.ellipse(cx, cl.y, cl.w, cl.h, 0, 0, TAU); c.ellipse(cx - cl.w * .45, cl.y + cl.h * .3, cl.w * .55, cl.h * .75, 0, 0, TAU); c.ellipse(cx + cl.w * .5, cl.y + cl.h * .25, cl.w * .5, cl.h * .7, 0, 0, TAU); c.fill(); }
    // far pines
    const xf = (scroll * .12) % span; for (const p of bg.farPines) { const x = wrapX(p.x, xf, span, margin); if (x > -150 * k && x < W + 150 * k) drawPine(c, x, p.base, p.h, p.c); }
    // trailers
    const xt = (scroll * .5) % span; for (const tr of bg.trailers) { const x = wrapX(tr.x, xt, span, margin); if (x < W + 80 * k && x + tr.w > -80 * k) { const save = tr.x; tr.x = x; drawTrailerRun(tr, k, now); tr.x = save; } }
    // poles and wires
    const xp = (scroll * .62) % span; let prev = null;
    for (const p of bg.poles) { const x = wrapX(p.x, xp, span, margin); if (x < W + 100 && x > -300) { c.strokeStyle = '#1a1310'; c.lineWidth = 5 * k; c.beginPath(); c.moveTo(x, groundY - 18 * k); c.lineTo(x, groundY - 18 * k - p.h); c.stroke(); c.lineWidth = 3 * k; c.beginPath(); c.moveTo(x - 16 * k, groundY - 18 * k - p.h + 14 * k); c.lineTo(x + 16 * k, groundY - 18 * k - p.h + 14 * k); c.stroke(); } if (prev !== null) { const x1 = prev.x, y1 = prev.y, x2 = x, y2 = groundY - 18 * k - p.h + 12 * k; if (Math.abs(x2 - x1) < 420 * k && Math.abs(x2 - x1) > 20 * k) { c.strokeStyle = 'rgba(18,12,9,.85)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + 34 * k, x2, y2); c.stroke(); for (let i = 1; i < 4; i++) { const u = i / 4, xx = u * u * x1 + 2 * u * (1 - u) * (x1 + x2) / 2 + u * u * x2, yy = (1 - u) * (1 - u) * y1 + 2 * u * (1 - u) * (Math.max(y1, y2) + 34 * k) + u * u * y2 + 6 * k; glow(c, xx, yy, 15 * k, 'rgba(255,190,90,ALPHA)', .45); fillCircle(c, xx, yy, 3 * k, '#ffe2a0', 'rgba(60,30,10,.6)', 1.1); } } } prev = { x, y: groundY - 18 * k - p.h + 12 * k }; }
    // haze
    const hz = c.createLinearGradient(0, groundY - 160 * k, 0, groundY); hz.addColorStop(0, 'rgba(255,170,90,0)'); hz.addColorStop(1, 'rgba(255,160,80,.2)'); c.fillStyle = hz; c.fillRect(0, groundY - 160 * k, W, 160 * k);
    // road
    vgrad(c, 0, roadTop, W, H - roadTop + 10, [[0, '#6b4a36'], [.1, '#4d3729'], [.55, '#2e231d'], [1, '#130e0c']]);
    c.fillStyle = 'rgba(255,196,130,.28)'; c.fillRect(0, roadTop, W, 3 * k);
    // crowd behind road
    const xc = (scroll * .78) % span; for (const p of bg.crowd) { const x = wrapX(p.x, xc, span, margin); if (x < W + 60 * k && x > -60 * k) { c.save(); c.translate(x, p.y - 6 * k); const bob = Math.abs(Math.sin(now / 200 + p.ph)) * 4 * k; c.fillStyle = p.col; fillRR(c, -p.s * .16, -p.s * .72 - bob, p.s * .32, p.s * .72, p.s * .12, p.col, '#120b09', 2.4 * k); fillCircle(c, 0, -p.s * .86 - bob, p.s * .15, '#b98462', '#120b09', 2.4 * k); if (p.hat) { fillRR(c, -p.s * .17, -p.s * 1.02 - bob, p.s * .34, p.s * .1, p.s * .04, p.hatc, '#120b09', 2 * k); } limb(c, -p.s * .1, -p.s * .62 - bob, -p.s * .3, -p.s * .98 - bob, p.s * .1, p.col, '#120b09', 2 * k); limb(c, p.s * .1, -p.s * .62 - bob, p.s * .28, -p.s * .92 - bob, p.s * .1, p.col, '#120b09', 2 * k); c.restore(); } }
    // road markings and gravel
    c.strokeStyle = 'rgba(255,220,160,.18)'; c.lineWidth = 4 * k; c.setLineDash([34 * k, 30 * k]); c.lineDashOffset = scroll; c.beginPath(); c.moveTo(0, groundY + 30 * k); c.lineTo(W, groundY + 30 * k); c.stroke(); c.setLineDash([]);
    for (const g of bg.gravel) { c.globalAlpha = g.a; c.fillStyle = '#e7c59a'; c.fillRect((g.x - scroll) % W + (g.x - scroll < 0 ? W : 0) * 0, g.y, g.s * 2.1, g.s); } c.globalAlpha = 1;
    // foreground tufts on the shoulder
    for (const tf of bg.tufts) { const x = wrapX(tf.x, scroll * 1.05, span, margin); if (x > -30 && x < W + 30) { c.strokeStyle = '#20261c'; c.lineWidth = 2.4 * k; for (let i = 0; i < tf.n; i++) { c.beginPath(); c.moveTo(x + i * 3 * k, tf.y + 10 * k); c.quadraticCurveTo(x + i * 3 * k - 3 * k, tf.y, x + i * 3 * k - 6 * k + i * 2.4 * k, tf.y - tf.h); c.stroke(); } } }

    // entities
    for (const ent of ents) {
      if (ent.type === 'chili') { if (!ent.collected) drawChili(ent, ent.x, ent.y, k); continue; }
      if (ent.x < -200 * k || ent.x > W + 300 * k) continue;
      if (ent.type === 'dog') drawDog(ent, ent.x, groundY, k);
      else if (ent.type === 'cooler') drawCooler(ent.x, groundY, k);
      else if (ent.type === 'flamingo') drawFlamingo(ent.x, groundY, k);
      else if (ent.type === 'clothesline') drawClothesline(ent, ent.x, groundY, k);
    }

    // Bunny Man ahead
    let bx = W * .72 + clamp(gap / START_GAP, 0, 1) * W * .07, bAng = 0, by = groundY;
    if (phase === 'caught') {
      if (pt > .28) { const u = clamp((pt - .28) / .7, 0, 1); bx = lerp(W * .62, W * .9, easeOut(u)); by = groundY - Math.sin(u * Math.PI) * 120 * k - u * 40 * k; bAng = u * 5.5; }
      else { bx = lerp(W * .72 + W * .07, W * .62, easeOut(clamp(pt / .28, 0, 1))); }
    } else if (phase === 'lost') { bx += easeOut(pt / 1.1) * W * .25; }
    const bMowAlpha = phase === 'caught' && pt > .28 ? 1 : 1;
    drawBunnyMower(bx, by, k, bAng, {});
    if (phase === 'caught' && pt > .28) { /* bonus flash behind bunny */ glow(c, bx, by - 60 * k, 150 * k, 'rgba(255,210,130,ALPHA)', .45 * clamp(1 - pt / 1.4, 0, 1)); }
    // taunt bubble
    if (tauntT > 0 && phase === 'run') {
      const label = taunt, bw = Math.max(98 * k, label.length * 10 * k + 26 * k), bh = 31 * k, bxx = clamp(bx, bw / 2 + 8, W - bw / 2 - 8), byy = groundY - 172 * k;
      fillRR(c, bxx - bw / 2, byy - bh, bw, bh, 9 * k, 'rgba(244,234,216,.95)', '#1a110c', 3 * k); c.beginPath(); c.moveTo(bxx - 8 * k, byy - 1); c.lineTo(bxx + 2 * k, byy + 13 * k); c.lineTo(bxx + 9 * k, byy - 1); c.closePath(); c.fillStyle = 'rgba(244,234,216,.95)'; c.fill(); c.strokeStyle = '#1a110c'; c.lineWidth = 3 * k; c.stroke();
      txt(c, label, bxx, byy - bh / 2 + 1, '800 ' + clamp(15 * k + 3, 13, 20) + 'px Barlow Condensed, sans-serif', '#1a1411', 'center');
    }

    // Ali
    let aliDrawX = aliX;
    if (phase === 'caught') { aliDrawX = lerp(aliX, W * .66, easeOut(clamp(pt / .28, 0, 1))); }
    drawAli(aliDrawX, groundY, k, { y: phase === 'caught' ? Math.sin(clamp(pt / .3, 0, 1) * Math.PI) * 42 * k : ali.y, slide: phase === 'caught' ? 0 : ali.slide, onGround: phase === 'caught' ? false : ali.onGround, invuln: invuln });
    if (phase === 'caught' && pt > .2 && pt < .36) { for (let i = 0; i < 6; i++) { const a = -Math.PI * .5 + (i - 2.5) * .32; c.strokeStyle = '#ffe3ad'; c.lineWidth = 4 * k; c.beginPath(); c.moveTo(aliDrawX + 40 * k + Math.cos(a) * 20 * k, groundY - 90 * k + Math.sin(a) * 20 * k); c.lineTo(aliDrawX + 40 * k + Math.cos(a) * 62 * k, groundY - 90 * k + Math.sin(a) * 62 * k); c.stroke(); } }

    // particles
    for (const p of particles) {
      const a = Math.max(0, 1 - p.life / p.max);
      if (p.kind === 'dust') { c.fillStyle = 'rgba(' + p.col + ',' + (a * .36).toFixed(3) + ')'; c.beginPath(); c.arc(p.x, p.y, p.size * (.6 + p.life * 2), 0, TAU); c.fill(); }
      else { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = a; c.fillStyle = p.col; c.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 1.7); c.restore(); }
    }
    c.globalAlpha = 1;

    // screen text
    if (phase === 'ready') { const a = clamp(pt / .25, 0, 1) * clamp((1.05 - pt) / .2, 0, 1); c.globalAlpha = a; txt(c, 'RUN!', W / 2, H * .3, '900 ' + clamp(W * .1, 54, 110) + 'px Rye, Georgia, serif', '#ffe3ad', 'center', 'rgba(12,8,8,.9)', 9); c.globalAlpha = 1; }
    if (phase === 'caught') { const a = clamp((pt - .1) / .15, 0, 1); c.globalAlpha = a; txt(c, 'BUNNY MAN WIPED OUT!', W / 2, H * .3, '900 ' + clamp(W * .048, 26, 52) + 'px Barlow Condensed, sans-serif', '#fff0c4', 'center', 'rgba(12,8,8,.92)', 8); c.globalAlpha = 1; }
    // floating texts
    for (const f of floats) { const u = f.life / f.max; c.globalAlpha = Math.max(0, 1 - u * u); txt(c, f.text, clamp(f.x, 90, W - 90), f.y - u * 46, '900 ' + clamp(f.size * k * 1.1 + 2, 16, 34) + 'px Barlow Condensed, sans-serif', f.col, 'center', 'rgba(8,6,8,.9)', 5); }
    c.globalAlpha = 1;
    // vignette + flash
    const vg = c.createRadialGradient(W / 2, H * .48, Math.min(W, H) * .32, W / 2, H * .48, Math.max(W, H) * .78); vg.addColorStop(0, 'rgba(4,6,10,0)'); vg.addColorStop(1, 'rgba(4,6,10,.58)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
    if (flash > 0) { c.fillStyle = 'rgba(' + flashCol + ',' + clamp(flash, 0, .5) + ')'; c.fillRect(0, 0, W, H); }
    c.restore();
  }

  function start() {
    S.setControls('<div class="ctrl-row ctrl-pair"><button class="gbtn big" type="button" id="r-slide">Slide <span class="kb">Down</span></button><button class="gbtn primary big" type="button" id="r-jump">Jump <span class="kb">Space</span></button></div><div class="ctrl-hint">Tap JUMP for dogs and coolers &middot; tap SLIDE for clotheslines &middot; grab the hot sauce</div>');
    $('#r-jump', S.ctrl).addEventListener('pointerdown', e => { e.preventDefault(); jump(); });
    $('#r-slide', S.ctrl).addEventListener('pointerdown', e => { e.preventDefault(); slide(); });
    S.on(S.canvas, 'pointerdown', e => { const r = S.canvas.getBoundingClientRect(); if (e.clientX - r.left < r.width / 2) jump(); else slide(); });
    S.key((e, down) => {
      if (!down) return; const key = e.key;
      if (key === ' ' || key === 'ArrowUp' || key === 'w' || key === 'W' || key === 'Enter') { e.preventDefault(); jump(); }
      else if (key === 'ArrowDown' || key === 's' || key === 'S') { e.preventDefault(); slide(); }
    });
    begin();
    S.loop(dt => { update(dt); draw(performance.now()); });
  }
  return { start };
};

/* ==========================================================================
   CHAPTER III — POND WARFARE: NAVY SINK
   ========================================================================== */
MiniGames.navy = function (S) {
  S.domMode(true);
  const ENEMY_DEFS = [{ name: 'Flagship', size: 3 }, { name: 'Gunboat', size: 2 }, { name: 'Minnow', size: 1 }];
  const OWN_DEFS = [{ name: 'Work Barge', size: 3 }, { name: 'Cooler Boat', size: 2 }, { name: 'Minnow', size: 1 }];
  const cellId = (x, y) => String.fromCharCode(65 + x) + (y + 1);
  let E, P, turn = 'player', over = false, locked = false, sonarMode = false, pings = 2, fogShots = 0, shotsFired = 0, hitsLanded = 0;
  let eCells = [], oCells = [], msgEl = null, sonarBtn = null, hintEl = null, gridEl = null;

  function makeSide(n, defs) {
    for (let tries = 0; tries < 400; tries++) {
      const map = Array.from({ length: n }, () => Array(n).fill(-1));
      const boats = []; let ok = true;
      defs.forEach((d, bi) => {
        let placed = false;
        for (let a = 0; a < 90 && !placed; a++) {
          const horiz = Math.random() < .5, len = d.size;
          const x0 = ri(0, n - (horiz ? len : 1)), y0 = ri(0, n - (horiz ? 1 : len));
          let free = true;
          for (let j = 0; j < len; j++) { const x = x0 + (horiz ? j : 0), y = y0 + (horiz ? 0 : j); if (map[y][x] !== -1) free = false; }
          if (!free) continue;
          const cells = [];
          for (let j = 0; j < len; j++) { const x = x0 + (horiz ? j : 0), y = y0 + (horiz ? 0 : j); map[y][x] = bi; cells.push([x, y]); }
          boats.push({ name: d.name, size: len, cells, hits: 0, sunk: false }); placed = true;
        }
        if (!placed) ok = false;
      });
      if (ok) return { n, map, boats, shots: Array.from({ length: n }, () => Array(n).fill(null)), sonar: Array.from({ length: n }, () => Array(n).fill(null)) };
    }
    return null;
  }

  function gridHTML(n, own) {
    let h = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const id = cellId(x, y);
      h += own ? '<div class="ncell" data-own="1" data-x="' + x + '" data-y="' + y + '" aria-hidden="true"></div>'
        : '<button class="ncell" type="button" data-x="' + x + '" data-y="' + y + '" aria-label="Fire at ' + id + '"></button>';
    }
    return h;
  }

  function fleetPills(side) {
    return side.boats.map(b => {
      const cls = b.sunk ? ' sunk' : b.hits > 0 ? ' hit' : '';
      const txt = b.sunk ? 'Sunk' : b.hits > 0 ? b.hits + '/' + b.size : 'Afloat';
      return '<span class="fpill' + cls + '">' + b.name + ' &middot; ' + txt + '</span>';
    }).join('');
  }

  function rawHull(side) { return side.boats.reduce((s, b) => s + (b.sunk ? 0 : b.size), 0); }

  function updateBars() {
    S.setBars(rawHull(P) / 6 * 100, rawHull(E) / 6 * 100);
    const bWrap = $('#hud-b-wrap'); if (bWrap) bWrap.classList.toggle('low', rawHull(E) <= 2);
  }
  function updateHud() {
    const t = over ? '&mdash;' : turn === 'player' ? 'Your turn' : 'His turn';
    S.setExtra('<span class="tag' + (turn === 'bunny' && !over ? ' bunny' : '') + '">' + t + '</span>');
  }
  function setMessage(html, who) {
    if (!msgEl) return;
    msgEl.innerHTML = (who ? '<span class="navy-turn' + (who === 'bunny' ? ' bunny' : '') + '">' + (who === 'bunny' ? 'Bunny Man' : 'Your turn') + '</span>' : '') + '<span>' + html + '</span>';
  }

  function paintEnemy(x, y) {
    const el = eCells[y] && eCells[y][x]; if (!el) return;
    const shot = E.shots[y][x], sc = E.sonar[y][x], bi = E.map[y][x];
    let cls = 'ncell', html = '';
    if (shot === 'miss') { cls += ' miss'; html = '<span class="mark">' + NAVY_ICONS.miss + '</span>'; }
    else if (shot === 'hit') { cls += ' hit'; if (bi >= 0 && E.boats[bi].sunk) cls += ' sunk'; html = '<span class="mark">' + NAVY_ICONS.hit + '</span>'; }
    else if (shot === 'dud') { cls += ' dud'; html = '<span class="mark">' + NAVY_ICONS.dud + '</span>'; }
    else if (sc !== null) { cls += ' sonar'; html = '<span class="mark">' + sc + '</span>'; }
    el.className = cls; el.innerHTML = html;
    const id = cellId(x, y);
    el.setAttribute('aria-label', shot ? id + ' — ' + (shot === 'hit' ? 'hit' : 'miss') : sc !== null ? id + ' — sonar ' + sc + ' hull' : 'Fire at ' + id);
  }
  function paintEnemyBoat(boat) { boat.cells.forEach(([x, y]) => paintEnemy(x, y)); }
  function paintOwn(x, y) {
    const el = oCells[y] && oCells[y][x]; if (!el) return;
    const shot = P.shots[y][x], bi = P.map[y][x];
    let cls = 'ncell';
    if (bi >= 0) { cls += ' ship'; if (P.boats[bi].sunk) cls += ' sunk'; }
    if (shot === 'hit') cls += ' hit'; else if (shot === 'miss') cls += ' miss';
    let html = '';
    if (shot === 'hit') html = '<span class="mark">' + NAVY_ICONS.hit + '</span>';
    else if (shot === 'miss') html = '<span class="mark">' + NAVY_ICONS.miss + '</span>';
    el.className = cls; el.innerHTML = html;
  }
  function paintOwnBoat(boat) { boat.cells.forEach(([x, y]) => paintOwn(x, y)); }
  function refreshEnemyCells() {
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { const el = eCells[y][x]; if (el) { const fired = E.shots[y][x] && E.shots[y][x] !== 'dud'; el.disabled = over || locked || turn !== 'player' || fired; } }
  }
  function refreshFleets() {
    const ef = $('#nv-efleet'), of = $('#nv-ofleet'); if (ef) ef.innerHTML = fleetPills(E); if (of) of.innerHTML = fleetPills(P);
  }
  function cellBurst(x, y, own, kind) {
    const el = (own ? oCells : eCells)[y] && (own ? oCells : eCells)[y][x]; if (!el) return;
    const old = el.querySelector('.cell-fx'); if (old) old.remove();
    const fx = document.createElement('i'); fx.className = 'cell-fx fx-' + kind; el.appendChild(fx);
  }
  function updateControls() {
    if (!sonarBtn) return;
    sonarBtn.disabled = over || locked || turn !== 'player' || pings <= 0 || sonarMode;
    sonarBtn.classList.toggle('on', sonarMode);
    sonarBtn.innerHTML = (sonarMode ? 'Cancel Sonar' : 'Sonar') + ' <span class="ct">' + pings + ' left</span>';
    hintEl.textContent = over ? '' : sonarMode ? 'Tap an unshot square to scan its 3×3 block' : turn === 'player' ? 'Tap his pond to fire. He fires back every time.' : 'Bunny Man is aiming...';
  }
  function endPlayerTurn() {
    if (over) return;
    turn = 'bunny'; locked = true; sonarMode = false;
    updateHud(); updateControls(); refreshEnemyCells();
    S.timeout(bunnyShoot, 780);
  }

  function toggleSonar() {
    if (over || locked || turn !== 'player' || pings <= 0) return;
    sonarMode = !sonarMode; Sound.play('click');
    setMessage(sonarMode ? 'Sonar ready. Pick an unshot square and I\'ll count the hull in the 3×3 block around it. A ping is free: you still fire after it.' : 'Sonar off. Pick a square on his pond to fire.', 'you');
    if (sonarMode) S.toast('SONAR READY — TAP A SQUARE', 1100);
    updateControls(); refreshEnemyCells();
  }

  function pingSonar(x, y) {
    let count = 0;
    for (let yy = Math.max(0, y - 1); yy <= Math.min(5, y + 1); yy++) for (let xx = Math.max(0, x - 1); xx <= Math.min(5, x + 1); xx++) if (E.map[yy][xx] >= 0) count++;
    E.sonar[y][x] = count; pings--; sonarMode = false;
    paintEnemy(x, y); Sound.play('sonar');
    const mark = eCells[y][x].querySelector('.mark'); if (mark) mark.classList.add('scan-to');
    setMessage('Sonar ping on <b>' + cellId(x, y) + '</b>: <b>' + count + '</b> hull piece' + (count === 1 ? '' : 's') + ' in that 3×3 block. Now fire at a square.', 'you');
    S.toast('SONAR: ' + count + ' HULL IN THE BLOCK', 1100);
    updateControls(); refreshEnemyCells(); updateHud();
  }

  function winSequence() {
    over = true; locked = true; turn = 'over';
    Sound.play('boom'); Sound.play('crowdBig');
    S.toast("BUNNY MAN'S NAVY IS ON THE BOTTOM", 1500);
    setMessage('That is all three. The bathtub flagship rolls belly-up and the pond goes quiet.', 'you');
    updateHud(); updateControls(); refreshEnemyCells(); refreshFleets(); updateBars();
    S.timeout(() => finishGame(S, true, ['Shots fired: ' + shotsFired, 'Hits landed: ' + hitsLanded, 'Sonar left: ' + pings]), 1250);
  }

  function fireAt(x, y) {
    if (over || locked || turn !== 'player') return;
    if (E.shots[y][x] && E.shots[y][x] !== 'dud') { setMessage('You already fired at <b>' + cellId(x, y) + '</b>. Pick a fresh square.', 'you'); return; }
    const id = cellId(x, y), bi = E.map[y][x];
    shotsFired++; sonarMode = false;
    if (bi < 0) {
      E.shots[y][x] = 'miss'; paintEnemy(x, y); cellBurst(x, y, false, 'splash'); Sound.play('splash');
      setMessage('You fired at <b>' + id + '</b>: splash. Nothing under the lily pads. Bunny Man takes his shot.', 'you');
      refreshFleets(); updateBars(); endPlayerTurn(); return;
    }
    const boat = E.boats[bi];
    E.shots[y][x] = 'hit'; boat.hits++; hitsLanded++; paintEnemy(x, y);
    if (boat.hits >= boat.size) {
      boat.sunk = true; paintEnemyBoat(boat); cellBurst(x, y, false, 'boom'); Sound.play('boom');
      S.toast(boat.name.toUpperCase() + ' SUNK!', 1300);
      setMessage('Direct hit on <b>' + id + '</b>! You sunk his <b>' + boat.name + '</b>!', 'you');
    } else {
      cellBurst(x, y, false, 'boom'); Sound.play('strikeHit');
      setMessage('Direct hit on <b>' + id + '</b>! The ' + boat.name + ' is taking on water. He fires back.', 'you');
    }
    refreshFleets(); updateBars();
    if (E.boats.every(b => b.sunk)) { winSequence(); return; }
    refreshFleets(); updateBars(); endPlayerTurn();
  }

  function bunnyShoot() {
    if (over) return;
    const open = [];
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) if (!P.shots[y][x]) open.push([x, y]);
    if (!open.length) { endBunnyTurn(); return; }
    let target = null;
    if (Math.random() < .90) {
      const near = [];
      for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
        if (P.shots[y][x] !== 'hit') continue;
        const bi = P.map[y][x]; if (bi >= 0 && P.boats[bi].sunk) continue;
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const nx = x + dx, ny = y + dy; if (nx >= 0 && nx < 6 && ny >= 0 && ny < 6 && !P.shots[ny][nx]) near.push([nx, ny]); });
      }
      if (near.length) target = pick(near);
    }
    if (!target) { const par = open.filter(([px, py]) => (px + py) % 2 === 0); target = (par.length && Math.random() < .7) ? pick(par) : pick(open); }
    const [x, y] = target, id = cellId(x, y); let bi = P.map[y][x];
    if (fogShots > 0 && bi >= 0) {
      // Fog: the shot goes wide and the square stays unshot. (Marking it a
      // miss would make that boat unsinkable and the round unwinnable for him.)
      fogShots--; S.toast('FOG — HIS SHOT GOES WIDE', 1200);
      setMessage('Bunny Man fires at <b>' + id + '</b>: the fog takes it wide. Your turn.', 'bunny');
      refreshFleets(); updateBars(); endBunnyTurn(); return;
    }
    if (bi < 0) {
      P.shots[y][x] = 'miss'; paintOwn(x, y); cellBurst(x, y, true, 'splash'); Sound.play('splash');
      setMessage('Bunny Man fires at <b>' + id + '</b>: splash. Your turn.', 'bunny');
    } else {
      const boat = P.boats[bi]; P.shots[y][x] = 'hit'; boat.hits++; paintOwn(x, y);
      if (boat.hits >= boat.size) {
        boat.sunk = true; paintOwnBoat(boat); cellBurst(x, y, true, 'boom'); Sound.play('boom');
        S.toast('YOUR ' + boat.name.toUpperCase() + ' IS SUNK', 1300);
        setMessage('Bunny Man fires at <b>' + id + '</b>: direct hit! Your <b>' + boat.name + '</b> is sunk.', 'bunny');
      } else {
        cellBurst(x, y, true, 'boom'); Sound.play('hurt');
        S.toast('YOUR ' + boat.name.toUpperCase() + ' WAS HIT', 1200);
        setMessage('Bunny Man fires at <b>' + id + '</b>: direct hit! Your ' + boat.name + ' is hit.', 'bunny');
      }
    }
    refreshFleets(); updateBars();
    if (P.boats.every(b => b.sunk)) {
      over = true; locked = true; turn = 'over';
      updateHud(); updateControls(); refreshEnemyCells();
      S.toast('YOUR DOCK IS UNDERWATER', 1500);
      S.timeout(() => finishGame(S, false, null), 1200); return;
    }
    endBunnyTurn();
  }
  function endBunnyTurn() {
    if (over) return;
    S.timeout(() => {
      if (over) return;
      turn = 'player'; locked = false;
      updateHud(); updateControls(); refreshEnemyCells();
      setMessage('Your turn. Fire at a new square on his pond.', 'you');
    }, 650);
  }

  function begin() {
    E = makeSide(6, ENEMY_DEFS); P = makeSide(6, OWN_DEFS);
    turn = 'player'; over = false; locked = false; sonarMode = false; pings = 3 + (FX().pings || 0) + (UP('sonar-buoy') ? 1 : 0); fogShots = FX().fog || 0; shotsFired = 0; hitsLanded = 0; eCells = []; oCells = [];
    S.dom.innerHTML = '<div class="navy-wrap"><div class="navy-inner">' +
      '<div class="navy-msg" id="nv-msg" aria-live="polite"></div>' +
      '<div class="navy-boards">' +
      '<section class="board-card"><div class="board-head">Bunny Man\'s Pond <small>6 × 6 · tap to fire</small></div><div class="ngrid enemy" id="nv-egrid">' + gridHTML(6, false) + '</div><div class="fleet-status" id="nv-efleet"></div></section>' +
      '<section class="board-card"><div class="board-head">Your Dock <small>6 × 6</small></div><div class="ngrid own" id="nv-ogrid">' + gridHTML(6, true) + '</div><div class="fleet-status" id="nv-ofleet"></div></section>' +
      '</div></div></div>';
    gridEl = $('#nv-egrid', S.dom); msgEl = $('#nv-msg', S.dom);
    for (let y = 0; y < 6; y++) { eCells[y] = []; for (let x = 0; x < 6; x++) eCells[y][x] = gridEl.querySelector('[data-x="' + x + '"][data-y="' + y + '"]'); }
    const og = $('#nv-ogrid', S.dom);
    for (let y = 0; y < 6; y++) { oCells[y] = []; for (let x = 0; x < 6; x++) oCells[y][x] = og.querySelector('[data-x="' + x + '"][data-y="' + y + '"]'); }
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) paintEnemy(x, y);
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) paintOwn(x, y);
    refreshFleets(); updateBars(); updateHud(); updateControls();
    setMessage('Fire at his pond. He fires back after every shot, hit or miss.', 'you');
    Sound.play('page');
  }

  function onDomClick(e) {
    const b = e.target.closest ? e.target.closest('.ncell') : null;
    if (!b || b.dataset.own) return;
    if (over || locked || turn !== 'player') return;
    const x = +b.dataset.x, y = +b.dataset.y;
    if (sonarMode) pingSonar(x, y); else fireAt(x, y);
  }

  function start() {
    S.setControls('<div class="ctrl-row ctrl-single"><button class="gbtn" type="button" id="nv-sonar">Sonar</button></div><div class="ctrl-hint" id="nv-hint"></div>');
    sonarBtn = $('#nv-sonar', S.ctrl); hintEl = $('#nv-hint', S.ctrl);
    S.on(sonarBtn, 'click', toggleSonar);
    S.on(S.dom, 'click', onDomClick);
    begin();
  }
  return { start };
};

/* ==========================================================================
   CHAPTER IV — COCKROACH, FOOT, ATOMIC BOMB
   ========================================================================== */
MiniGames.rps = function (S) {
  S.domMode(true);
  const MOVES = [
    { key: 'roach', name: 'Cockroach', beats: 'bomb', small: 'Survives the bomb' },
    { key: 'foot', name: 'Foot', beats: 'roach', small: 'Stomps the roach' },
    { key: 'bomb', name: 'Bomb', beats: 'foot', small: 'Vaporizes the foot' }
  ];
  const BY = { roach: MOVES[0], foot: MOVES[1], bomb: MOVES[2] };
  const NAME = { roach: 'Cockroach', foot: 'Foot', bomb: 'Atomic Bomb' };
  const COUNTER = { roach: 'foot', foot: 'bomb', bomb: 'roach' };
  const BEAT_LINE = { roach: 'the cockroach survives the bomb', foot: 'the foot stomps the cockroach', bomb: 'the atomic bomb vaporizes the foot' };
  const TAUNTS = {
    roach: ["I'm throwing the cockroach. It'll outlive us both.", 'Cockroach, Marcus. It was here before the trailers were.', "Roach. You can't stomp what you can't catch.", "I'm going with the cockroach. He's been on my side all night."],
    foot: ["I'm throwing the foot. Size thirteen. Yours.", 'The foot, Marcus. I have seen you limp.', "I'm going with the foot. It is the only thing around here that fits you.", 'Foot. Somebody has to keep you humble.'],
    bomb: ["Atomic bomb. I built it myself. Mostly cardboard.", 'Bomb, Marcus. Big boom. Very impressed with myself.', "I'm dropping the atomic bomb. Duck.", 'Atomic bomb. It goes with everything.']
  };
  let hp = 100, nerve = 100, round = 0, wins = 0, losses = 0, ties = 0, over = false, phase = 'idle', bag = [];
  let el = {};

  const moveKeys = ['roach', 'foot', 'bomb'];
  const outcomeOf = (p, e) => p === e ? 'tie' : BY[p].beats === e ? 'win' : 'lose';
  function refillBag() { bag = FX().hidden ? ['still', 'still', 'twitch', 'twitch', 'still', 'twitch', 'hidden'] : ['still', 'still', 'twitch', 'twitch', 'hidden', 'hidden', 'hidden']; shuffle(bag); }
  function drawTell() { if (!bag.length) refillBag(); return bag.pop(); }

  function updateBars() { S.setBars(nerve, hp); const bw = $('#hud-b-wrap'); if (bw) bw.classList.toggle('low', hp <= 20); }
  function updateHud() { S.setExtra('<span class="tag">Round ' + Math.max(1, round) + '</span>'); }

  function resetClash() {
    el.clash.classList.remove('reveal');
    [el.pSide, el.bSide].forEach(s => { s.className = 'clash-side'; });
    el.pIcon.className = 'clash-icon q'; el.pIcon.innerHTML = '?';
    el.bIcon.className = 'clash-icon q'; el.bIcon.innerHTML = '?';
    el.pLabel.textContent = 'You'; el.bLabel.textContent = 'Bunny Man';
  }

  function newRound() {
    if (over) return;
    round++; phase = 'choose';
    resetClash();
    el.result.className = 'rps-result'; el.result.innerHTML = '';
    el.cards.classList.remove('off');
    $$('.rps-card', el.wrap).forEach(b => { b.disabled = false; });
    const tell = drawTell();
    const tauntMove = pick(moveKeys);
    const others = moveKeys.filter(k => k !== tauntMove);
    let actual;
    if (tell === 'still') actual = Math.random() < .75 ? tauntMove : pick(others);
    else if (tell === 'twitch') actual = Math.random() < .72 ? pick(others) : tauntMove;
    else actual = pick(moveKeys);
    el.tell.className = 'rps-tell ' + tell;
    el.tellTxt.textContent = tell === 'still' ? 'Ears still' : tell === 'twitch' ? 'Ears twitching' : 'Ears hidden';
    el.bubble.textContent = pick(TAUNTS[tauntMove]);
    el.pending = { tell, tauntMove, actual };
    updateHud();
    Sound.play('page');
  }

  function choose(move) {
    if (over || phase !== 'choose') return;
    phase = 'wait';
    const info = el.pending, actual = info.actual, res = outcomeOf(move, actual);
    $$('.rps-card', el.wrap).forEach(b => { b.disabled = true; });
    el.cards.classList.add('off');
    el.pIcon.className = 'clash-icon'; el.pIcon.innerHTML = RPS_ICON[move];
    el.bIcon.className = 'clash-icon'; el.bIcon.innerHTML = RPS_ICON[actual];
    el.pLabel.textContent = 'You \u2014 ' + NAME[move]; el.bLabel.textContent = 'Bunny Man \u2014 ' + NAME[actual];
    el.clash.classList.add('reveal');
    el.pSide.classList.add(res === 'win' ? 'win' : res === 'lose' ? 'lose' : 'tie');
    el.bSide.classList.add(res === 'lose' ? 'win' : res === 'win' ? 'lose' : 'tie');
    let line, tellNote;
    if (info.tell === 'still') tellNote = 'His ears were still. He named the ' + NAME[info.tauntMove] + ' and threw the ' + NAME[actual] + '.';
    else if (info.tell === 'twitch') tellNote = 'His ears were twitching. He named the ' + NAME[info.tauntMove] + ' and threw the ' + NAME[actual] + '.';
    else tellNote = 'His ears were hidden. No tell that time: he could have thrown anything.';
    if (res === 'win') {
      wins++; hp = Math.max(0, hp - (FX().dmg || 34));
      line = 'You take the round! ' + cap(BEAT_LINE[move]) + '.';
      el.result.className = 'rps-result';
      Sound.play('rpsWin');
    } else if (res === 'lose') {
      losses++; nerve = Math.max(0, nerve - 34) /* symmetric with player damage: first to 3 rounds either way */;
      line = 'He takes the round. ' + cap(BEAT_LINE[actual]) + '.';
      el.result.className = 'rps-result bad';
      Sound.play('rpsLose');
    } else {
      ties++;
      line = 'Tie. ' + NAME[move] + ' against ' + NAME[actual] + '. Nothing lands. Run it back.';
      el.result.className = 'rps-result tie';
      Sound.play('rpsTie');
    }
    el.result.innerHTML = '<span>' + line + '</span><small>' + tellNote + '</small>';
    updateBars();
    if (hp <= 0) {
      over = true; phase = 'over'; updateHud();
      S.toast('THE RABBIT IS OUT OF LUCK', 1400); Sound.play('crowd');
      S.timeout(() => finishGame(S, true, ['Rounds won: ' + wins, 'Nerve left: ' + Math.max(0, nerve)]), 1400);
    } else if (nerve <= 0) {
      over = true; phase = 'over'; updateHud();
      S.toast('YOUR NERVE GAVE OUT', 1400); Sound.play('boo');
      S.timeout(() => finishGame(S, false, null), 1300);
    } else {
      S.timeout(newRound, res === 'tie' ? 1500 : 1850);
    }
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function begin() {
    hp = 100; nerve = 100 + (FX().nerve || 0) + (UP('poker-face') ? 15 : 0); round = 0; wins = 0; losses = 0; ties = 0; over = false; phase = 'idle'; bag = [];
    const cards = MOVES.map((m, i) => '<button class="rps-card" type="button" data-move="' + m.key + '" aria-label="' + m.name + ' \u2014 ' + m.small + '"><span class="ci">' + RPS_ICON[m.key] + '</span><b>' + (m.key === 'bomb' ? 'Atomic Bomb' : m.name) + '</b><small>' + m.small + '</small><span class="key">' + (i + 1) + '</span></button>').join('');
    S.dom.innerHTML = '<div class="rps-wrap"><div class="rps-inner">' +
      '<div class="rps-top">' +
      '<div class="rps-who"><img src="' + BUNNY_IMG + '" alt="Bunny Man"><div><b>Bunny Man</b><small>Card shark</small></div></div>' +
      '<div class="rps-tell hidden" id="rps-tell"><span class="ears"><i class="ear"></i><i class="ear"></i></span><span id="rps-tell-txt"></span></div>' +
      '<div class="rps-bubble" id="rps-bubble" aria-live="polite"></div>' +
      '</div>' +
      '<div class="rps-rule"><span><b>Cockroach</b> beats <b>Atomic Bomb</b></span><span><b>Atomic Bomb</b> beats <b>Foot</b></span><span><b>Foot</b> beats <b>Cockroach</b></span></div>' +
      '<div class="rps-clash" id="rps-clash">' +
      '<div class="clash-side" id="rps-p-side"><span class="clash-label" id="rps-p-label">You</span><div class="clash-icon q" id="rps-p-icon">?</div></div>' +
      '<div class="clash-vs">VS</div>' +
      '<div class="clash-side" id="rps-b-side"><span class="clash-label" id="rps-b-label">Bunny Man</span><div class="clash-icon q" id="rps-b-icon">?</div></div>' +
      '</div>' +
      '<div class="rps-result" id="rps-result" aria-live="polite"></div>' +
      '<div class="rps-cards" id="rps-cards">' + cards + '</div>' +
      '</div></div>';
    const wrap = $('.rps-wrap', S.dom);
    el = {
      wrap, clash: $('#rps-clash', wrap), pSide: $('#rps-p-side', wrap), bSide: $('#rps-b-side', wrap), pIcon: $('#rps-p-icon', wrap), bIcon: $('#rps-b-icon', wrap),
      pLabel: $('#rps-p-label', wrap), bLabel: $('#rps-b-label', wrap), tell: $('#rps-tell', wrap), tellTxt: $('#rps-tell-txt', wrap), bubble: $('#rps-bubble', wrap),
      result: $('#rps-result', wrap), cards: $('#rps-cards', wrap), pending: null
    };
    $$('.rps-card', wrap).forEach(btn => S.on(btn, 'click', () => choose(btn.dataset.move)));
    updateBars(); updateHud();
    newRound();
  }

  function start() {
    S.setControls('');
    S.key(e => {
      if (phase !== 'choose' || over) return;
      const k = e.key;
      const map = { '1': 'roach', '2': 'foot', '3': 'bomb', 'a': 'roach', 'A': 'roach', 's': 'foot', 'S': 'foot', 'd': 'bomb', 'D': 'bomb' };
      if (map[k]) { e.preventDefault(); choose(map[k]); }
    });
    begin();
  }
  return { start };
};

/* ==========================================================================
   CHAPTER V — AIN'T FUNNY MAN (FREESTYLE VS. EEE-RABBIT)
   ========================================================================== */
MiniGames.rap = function (S) {
  S.domMode(true);
  S.setBossName('Eee-rabbit');
  const TAP_DELAY = 1.55, NOTE_GAP = .5, TRAVEL = 1.45, WIN_PERFECT = .07 + ((FX().window || 0) + (UP('gold-chain') ? 10 : 0)) / 1000, WIN_GOOD = .16 + ((FX().window || 0) + (UP('gold-chain') ? 10 : 0)) / 1000, MISS_WIN = .16, NOTES_N = 10;
  const ROUNDS = [
    {
      eee: ["Eee-rabbit on the mic! Gold chain, brand new cap!", "I'm the hottest thing in Sun N Fun, and that's a fact!", "Got a rented flatbed and a crowd that's paid \u2014", "Step up, little medic, or go home and get played!"],
      apr: ["Your chain is plastic and your crowd is paid.", "Your speakers are cardboard, your beats are homemade.", "Cap and fact don't rhyme, and that's not a flow.", "I stitch up this park, boy \u2014 I already know."],
      punch: [
        { text: "Ain't funny, man. The mask is slipping and the whole crowd can see it.", type: 'right' },
        { text: "You're not scary, rabbit. I've stitched up worse than you.", type: 'weak' },
        { text: "April's the name, and I'm here all week \u2014 tip your waitress!", type: 'wrong' }
      ],
      react: { right: 'The crowd oohs and turns toward the stage. For the first time tonight, Eee-rabbit does not have a comeback.', weak: 'A few people clap. Eee-rabbit grins and keeps the mic.', wrong: 'The crowd goes quiet, then laughs at you. Eee-rabbit takes the moment right back.' }
    },
    {
      eee: ["Heard this park's a joke, and I'm the punchline!", "Bunny? Never met him. Eee-rabbit's doing fine!", "I don't hide in the woods \u2014 I hide in plain sight!", "White mask, long ears? Nah, that's just my stage light!"],
      apr: ["You said Bunny so fast that your whiskers twitched.", "That chain came from a gumball machine, and your mask still itches.", "You keep saying Eee like that's a disguise.", "I've stitched up that face three times. I know those eyes."],
      punch: [
        { text: "I know that voice. I stitched that lip last spring. Eee-rabbit is Bunny Man \u2014 and it ain't funny, man.", type: 'right' },
        { text: "You're hiding in plain sight, rabbit, but I still see you.", type: 'weak' },
        { text: "I'm the best field medic in Sun N Fun, and I've got a song too!", type: 'wrong' }
      ],
      react: { right: 'His sunglasses slip down his nose. Under the lights, the whole front row sees the face from Ponderosa.', weak: 'A couple of heads nod. Eee-rabbit laughs it off and leans back on the mic.', wrong: 'The crowd shrugs. Eee-rabbit points at you and mouths, She is not wrong.' }
    },
    {
      eee: ["This show's just a favor, a gig for the pay!", "I'll be out of this park by the end of the day!", "One pin left on the map, and it's right through those trees!", "So keep clapping, everybody \u2014 I'm gone with the breeze!"],
      apr: ["You keep checking your watch every time that you rhyme.", "One foot out the door, boy \u2014 I see the signs.", "A gig for the pay, then you're gone down the track.", "You're not chasing a crown. You built a runway out back."],
      punch: [
        { text: "You're not a star, you're a rabbit in a hurry. This stage is a getaway car, and it ain't funny, man.", type: 'right' },
        { text: "You're leaving so soon? I thought you loved the spotlight!", type: 'weak' },
        { text: "Trees are real nice this time of year. You should try a cardigan.", type: 'wrong' }
      ],
      react: { right: 'The crowd stops clapping. Somebody in the back yells, That is Bunny Man! Two stagehands freeze by the van.', weak: 'A few people clap politely. Eee-rabbit taps his wrist like a watch and smirks.', wrong: 'The crowd laughs at the wrong moment. Eee-rabbit spreads his arms like a king.' }
    },
    {
      eee: ["Alright, April, you're sharp \u2014 I'll give you your due!", "But the mask is my face now, and the ears are new!", "I made the dogs run! Made the pond overflow!", "Set every trap here just to put on a show!"],
      apr: ["You set every trap so the park would look wrong.", "Kept six friends busy while you ran along.", "The dogs and the boats and the cards were a play.", "But I see the rabbit behind the shades."],
      punch: [
        { text: "Ain't funny, man. You built the whole mess \u2014 and the mask is coming off.", type: 'right' },
        { text: "You made the dogs run, but your shoes are still ugly.", type: 'weak' },
        { text: "You're right, you're a self-made man \u2014 a real success story!", type: 'wrong' }
      ],
      react: { right: "The crowd starts to chant: APRIL. APRIL. Eee-rabbit's last bar dies in his throat. His chain snaps in April's hand, and he is already looking at the trees.", weak: 'Some of the crowd claps for you. Eee-rabbit is still standing, and the exit is still right behind him.', wrong: "The crowd buys it. Eee-rabbit bows, and the van's engine turns over behind the stage." }
    }
  ];
  const CLOUT_MAX = 92;
  let clout = CLOUT_MAX, roundIdx = 0, phase = 'idle', over = false, tapT = 0, endTime = 0;
  let notes = [], floats = [], lineOn = [], ringFlash = 0;
  let perfects = 0, goods = 0, missed = 0, punchRight = 0, hitsTotal = 0;
  let el = {};

  function updateBars() { S.setBars((CLOUT_MAX - clout) / CLOUT_MAX * 100, clout / CLOUT_MAX * 100); const bw = $('#hud-b-wrap'); if (bw) bw.classList.toggle('low', clout <= 25); }
  function updateHud() { S.setExtra(''); }
  function setHint(t) { if (el.hint) el.hint.textContent = t; }
  function rk() { return clamp(Math.min(S.W / 1100, S.H / 760), .62, 1.05); }
  function addFloat(text, col, x, y, size) {
    const W = S.W, H = S.H, laneY = H - Math.max(clamp(H * .13, 96, 150), (S.ctrl ? S.ctrl.offsetHeight : 0) + 52);
    floats.push({ text, col, x: x === undefined ? clamp(W * .2, 62, 150) + 8 : x, y: y === undefined ? laneY - clamp(22 + 10 * rk(), 20, 34) - 36 : y, life: .85, max: .85, size: size || 16 });
  }
  function clearFloats() { floats = []; }

  function buildLyrics(r) {
    el.eeeLines.innerHTML = r.eee.map((l, i) => '<p class="rap-line" data-i="' + i + '">' + l + '</p>').join('');
    el.aprLines.innerHTML = r.apr.map((l, i) => '<p class="rap-line" data-i="' + i + '">' + l + '</p>').join('');
    el.eeeLinesEls = $$('.rap-line', el.eeeLines); el.aprLinesEls = $$('.rap-line', el.aprLines);
  }
  function showEeeLine(i) {
    if (phase !== 'eee' || !el.eeeLinesEls) return;
    el.eeeLinesEls.forEach((p, k) => { p.classList.toggle('show', k <= i); p.classList.toggle('now', k === i); });
  }

  function startRound(r) {
    roundIdx = r; phase = 'eee';
    clearFloats(); notes = []; lineOn = []; ringFlash = 0; tapT = 0;
    el.round.textContent = 'Round ' + (r + 1) + ' of 4';
    el.punch.classList.remove('show'); el.punch.innerHTML = '';
    const data = ROUNDS[r]; buildLyrics(data);
    updateHud(); updateBars();
    if (el.tapBtn) el.tapBtn.disabled = true;
    setHint('Eee-rabbit has the mic...');
    Sound.play('page');
    for (let i = 0; i < 4; i++) {
      S.timeout(() => { if (phase === 'eee' && roundIdx === r) { showEeeLine(i); Sound.play('tapGood'); } }, 420 + i * 650);
    }
    S.timeout(() => { if (phase === 'eee' && roundIdx === r) startTap(); }, 420 + 3 * 650 + 1350);
  }

  function startTap() {
    phase = 'tap'; tapT = 0;
    el.eeeLinesEls.forEach(p => p.classList.remove('now'));
    clearFloats(); notes = [];
    for (let i = 0; i < NOTES_N; i++) notes.push({ i, hitTime: TAP_DELAY + i * NOTE_GAP, state: 'pending' });
    endTime = TAP_DELAY + (NOTES_N - 1) * NOTE_GAP + .64;
    lineOn = [false, false, false, false];
    if (el.tapBtn) el.tapBtn.disabled = false;
    setHint('Tap when a note hits the gold ring');
    S.toast('DROP THE BEAT', 900);
  }

  function tapInput() {
    if (phase !== 'tap' || over) return;
    let best = null, bestD = 1e9;
    for (const n of notes) { if (n.state !== 'pending') continue; const d = tapT - n.hitTime; if (Math.abs(d) < Math.abs(bestD)) { bestD = d; best = n; } }
    if (!best || Math.abs(bestD) > WIN_GOOD) {
      // Mashing fumbles the nearest note: blind tapping cannot farm perfects.
      if (best) { best.state = 'miss'; missed++; }
      addFloat('FUMBLED', '#ff9c88', undefined, undefined, 14); Sound.play('miss'); return;
    }
    const perfect = Math.abs(bestD) <= WIN_PERFECT;
    best.state = perfect ? 'perfect' : 'good';
    hitsTotal++;
    let dmg; if (perfect) { perfects++; dmg = 2; } else { goods++; dmg = 1; }
    clout = Math.max(0, clout - dmg); updateBars();
    ringFlash = 1;
    addFloat(perfect ? 'PERFECT  -2' : 'GOOD  -1', perfect ? '#ffe08a' : '#ffd0a0', undefined, undefined, perfect ? 17 : 15);
    Sound.play(perfect ? 'tapPerfect' : 'tapGood');
  }

  function endTap() {
    if (phase !== 'tap') return;
    notes = [];
    el.aprLinesEls.forEach(p => p.classList.remove('now'));
    showPunch();
  }

  function showPunch() {
    phase = 'punch';
    if (el.tapBtn) el.tapBtn.disabled = true;
    setHint('');
    const data = ROUNDS[roundIdx], opts = shuffle(data.punch.slice());
    el.punchOpts = opts;
    el.punch.innerHTML = '<div class="rap-punch-title">Pick the punchline that ends him</div>' +
      opts.map((o, i) => '<button class="punch-opt" type="button" data-i="' + i + '"><span class="pl">' + (i + 1) + '</span><span>' + o.text + '</span></button>').join('') +
      '<div class="rap-punch-result" id="rap-punch-result" aria-live="polite"></div>';
    el.punch.classList.add('show'); el.punch.scrollTop = 0;
    $$('.punch-opt', el.punch).forEach(b => S.on(b, 'click', () => choosePunch(+b.dataset.i)));
    el.punchResult = $('#rap-punch-result', el.punch);
  }

  function choosePunch(i) {
    if (phase !== 'punch' || over) return;
    const opt = el.punchOpts[i]; if (!opt) return;
    phase = 'reveal';
    $$('.punch-opt', el.punch).forEach((b, k) => { b.disabled = true; if (k === i) b.classList.add('picked'); });
    const dmg = Math.round((opt.type === 'right' ? 11 : opt.type === 'weak' ? 6 : 0) * (FX().punch || 1));
    if (opt.type === 'right') punchRight++;
    clout = Math.max(0, clout - dmg); updateBars();
    el.punchResult.className = 'rap-punch-result' + (opt.type === 'right' ? '' : ' bad');
    el.punchResult.innerHTML = '<b>' + (opt.type === 'right' ? 'Punchline landed! -' + dmg + ' clout. ' : opt.type === 'weak' ? 'Weak line. -' + dmg + ' clout. ' : 'No damage. ') + '</b>' + ROUNDS[roundIdx].react[opt.type];
    S.toast(opt.type === 'right' ? 'PUNCHLINE LANDED  -' + dmg + ' CLOUT' : opt.type === 'weak' ? 'WEAK LINE  -' + dmg + ' CLOUT' : 'THE CROWD SHRUGS', 1500);
    Sound.play(opt.type === 'right' ? 'crowdBig' : opt.type === 'weak' ? 'rpsTie' : 'boo');
    const r = roundIdx;
    S.timeout(() => {
      if (over) return;
      if (clout <= 0) winGame();
      else if (r >= 3) loseGame();
      else startRound(r + 1);
    }, 2500);
  }

  function winGame() {
    if (over) return; over = true; phase = 'over';
    el.punch.classList.remove('show'); if (el.tapBtn) el.tapBtn.disabled = true; setHint('');
    S.toast('THE CROWD IS CHANTING APRIL', 1600); Sound.play('crowdBig');
    S.setBars(100, 0);
    S.timeout(() => finishGame(S, true, ['Crowd share: 100%', 'Perfect taps: ' + perfects, 'Punchlines landed: ' + punchRight + '/' + (roundIdx + 1)]), 1500);
  }
  function loseGame() {
    if (over) return; over = true; phase = 'over';
    el.punch.classList.remove('show'); if (el.tapBtn) el.tapBtn.disabled = true; setHint('');
    S.toast('EEE-RABBIT KEPT THE CROWD', 1600); Sound.play('boo');
    S.timeout(() => finishGame(S, false, null), 1500);
  }

  function update(dt) {
    ringFlash = Math.max(0, ringFlash - dt * 4.2);
    for (const f of floats) f.life -= dt;
    floats = floats.filter(f => f.life > 0);
    if (phase === 'tap') {
      tapT += dt;
      for (let i = 0; i < 4; i++) {
        if (!lineOn[i] && tapT >= TAP_DELAY + i * 2 * NOTE_GAP - .16) {
          lineOn[i] = true;
          el.aprLinesEls.forEach((p, k) => { p.classList.toggle('show', k <= i); p.classList.toggle('now', k === i); });
        }
      }
      for (const n of notes) {
        if (n.state === 'pending' && tapT > n.hitTime + MISS_WIN) { n.state = 'miss'; missed++; addFloat('MISS', '#ff9c88', undefined, undefined, 14); Sound.play('miss'); }
      }
      if (tapT >= endTime && !over) endTap();
    }
  }

  function draw(time) {
    const c = S.ctx, W = S.W, H = S.H, k = rk();
    c.clearRect(0, 0, W, H);
    if (phase !== 'tap' && !floats.length) return;
    const laneY = H - Math.max(clamp(H * .13, 96, 150), (S.ctrl ? S.ctrl.offsetHeight : 0) + 52);
    const ringR = clamp(22 + 10 * k, 20, 34);
    const ringX = clamp(W * .2, 62, 150);
    const span = W - ringX + 34;
    if (phase === 'tap') {
      const bandH = ringR * 2 + 34;
      const g = c.createLinearGradient(0, laneY - bandH / 2, 0, laneY + bandH / 2);
      g.addColorStop(0, 'rgba(5,8,13,.42)'); g.addColorStop(.5, 'rgba(5,8,13,.8)'); g.addColorStop(1, 'rgba(5,8,13,.42)');
      fillRR(c, 14, laneY - bandH / 2, W - 28, bandH, 20, g, 'rgba(255,182,72,.22)', 1);
      const rg = c.createLinearGradient(24, 0, W - 24, 0); rg.addColorStop(0, 'rgba(255,182,72,.06)'); rg.addColorStop(.32, 'rgba(255,216,142,.6)'); rg.addColorStop(1, 'rgba(255,182,72,.14)');
      c.strokeStyle = rg; c.lineWidth = Math.max(2, 3 * k); c.lineCap = 'round';
      c.beginPath(); c.moveTo(30, laneY); c.lineTo(W - 26, laneY); c.stroke();
      for (let i = -4; i <= 10; i++) {
        const ht = TAP_DELAY + i * NOTE_GAP, x = ringX + span * ((ht - tapT) / TRAVEL);
        if (x < ringX - 14 || x > W - 18) continue;
        const near = clamp(1 - Math.abs(ht - tapT) / .55, 0, 1);
        c.globalAlpha = .16 + near * .55; c.strokeStyle = '#ffe2a8'; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(x, laneY - 6 - near * 4); c.lineTo(x, laneY + 6 + near * 4); c.stroke();
      }
      c.globalAlpha = 1;
      glow(c, ringX, laneY, ringR * 2.7, 'rgba(255,182,72,ALPHA)', .3);
      const pulse = 1 + .05 * Math.sin(time / 140);
      c.beginPath(); c.arc(ringX, laneY, ringR * pulse, 0, TAU); c.fillStyle = 'rgba(8,12,18,.8)'; c.fill();
      c.strokeStyle = ringFlash > 0 ? '#fff3d6' : '#ffcf7d'; c.lineWidth = (3 + ringFlash * 2.5) * Math.max(.8, k); c.stroke();
      c.beginPath(); c.arc(ringX, laneY, ringR * .42, 0, TAU); c.fillStyle = ringFlash > 0 ? 'rgba(255,236,190,.95)' : 'rgba(255,182,72,.45)'; c.fill();
      if (ringFlash > 0) { c.beginPath(); c.arc(ringX, laneY, ringR * (1.2 + (1 - ringFlash) * .8), 0, TAU); c.strokeStyle = 'rgba(255,224,160,' + (ringFlash * .8).toFixed(2) + ')'; c.lineWidth = 2; c.stroke(); }
      const nr = clamp(11 + 5 * k, 10, 16);
      for (const n of notes) {
        if (n.state === 'hit' || n.state === 'perfect' || n.state === 'good') continue;
        const dtH = n.hitTime - tapT;
        if (dtH > TRAVEL + .05 || dtH < -.5) continue;
        const x = ringX + span * (dtH / TRAVEL);
        if (x < ringX - 60 || x > W + 30) continue;
        let a = 1;
        if (dtH < 0) a = clamp(1 + dtH / .4, 0, 1);
        else if (dtH > TRAVEL - .08) a = clamp((TRAVEL + .05 - dtH) / .13, 0, 1);
        const dead = n.state === 'miss';
        c.globalAlpha = a * (dead ? .45 : 1);
        glow(c, x, laneY, nr * 2.4, dead ? 'rgba(170,170,170,ALPHA)' : 'rgba(255,190,90,ALPHA)', .5);
        fillCircle(c, x, laneY, nr, dead ? '#5a5146' : '#ffcf74', dead ? '#2a2420' : '#3a2108', 2.5);
        if (!dead) {
          fillCircle(c, x - nr * .28, laneY - nr * .32, nr * .34, 'rgba(255,255,255,.65)');
          fillCircle(c, x, laneY, nr * .36, 'rgba(70,36,6,.55)');
        } else {
          c.strokeStyle = '#2a2420'; c.lineWidth = 2;
          c.beginPath(); c.moveTo(x - nr * .38, laneY - nr * .38); c.lineTo(x + nr * .38, laneY + nr * .38); c.moveTo(x + nr * .38, laneY - nr * .38); c.lineTo(x - nr * .38, laneY + nr * .38); c.stroke();
        }
        c.globalAlpha = 1;
      }
    }
    for (const f of floats) {
      const u = f.life / f.max; c.globalAlpha = clamp(1 - u * u, 0, 1);
      txt(c, f.text, clamp(f.x, 64, W - 64), f.y - u * 26, '900 ' + clamp(f.size * k + 4, 15, 26) + 'px Barlow Condensed, sans-serif', f.col, 'center', 'rgba(5,8,12,.92)', 5);
    }
    c.globalAlpha = 1;
  }

  function begin() {
    clout = CLOUT_MAX; roundIdx = 0; phase = 'idle'; over = false; notes = []; floats = []; lineOn = []; ringFlash = 0;
    perfects = 0; goods = 0; missed = 0; punchRight = 0; hitsTotal = 0;
    S.dom.innerHTML = '<div class="rap-wrap">' +
      '<div class="rap-round" id="rap-round">Round 1 of 4</div>' +
      '<div class="rap-lyrics" id="rap-lyrics">' +
      '<div class="rap-side eee"><div class="rap-tag">Eee-rabbit <span>Clout 92</span></div><div class="rap-lines" id="rap-eee-lines"></div></div>' +
      '<div class="rap-side apr"><div class="rap-tag">April <span>Field medic</span></div><div class="rap-lines" id="rap-apr-lines"></div></div>' +
      '</div></div>' +
      '<div class="rap-punch" id="rap-punch" role="dialog" aria-label="Pick a punchline"></div>';
    const wrap = $('.rap-wrap', S.dom);
    el = {
      wrap, round: $('#rap-round', wrap), eeeLines: $('#rap-eee-lines', wrap), aprLines: $('#rap-apr-lines', wrap),
      punch: $('#rap-punch', S.dom), punchOpts: null, punchResult: null,
      tapBtn: $('#rap-tap', S.ctrl), hint: $('#rap-hint', S.ctrl), eeeLinesEls: null, aprLinesEls: null
    };
    updateBars(); updateHud();
    startRound(0);
  }

  function start() {
    S.setControls('<div class="ctrl-row ctrl-single"><button class="gbtn primary big" type="button" id="rap-tap">Tap <span class="kb">Space</span></button></div><div class="ctrl-hint" id="rap-hint"></div>');
    S.on(S.ctrl, 'pointerdown', e => { if (e.target.closest && e.target.closest('#rap-tap')) { e.preventDefault(); tapInput(); } });
    S.on(S.dom, 'pointerdown', e => {
      if (phase !== 'tap' || over) return;
      if (e.target.closest && e.target.closest('.rap-punch')) return;
      e.preventDefault(); tapInput();
    });
    S.key(e => {
      if (over) return; const k = e.key;
      if ((k === ' ' || k === 'Enter') && phase === 'tap') { e.preventDefault(); tapInput(); return; }
      if (phase === 'punch' && (k === '1' || k === '2' || k === '3')) { e.preventDefault(); choosePunch(+k - 1); return; }
      if (phase === 'punch' && /^[a-cA-C]$/.test(k)) { e.preventDefault(); choosePunch(k.toLowerCase().charCodeAt(0) - 97); }
    });
    begin();
    S.loop(dt => { update(dt); draw(performance.now()); });
  }
  return { start };
};

/* ==========================================================================
   CHAPTER VI — RUN RABBIT, RABBIT RUN
   ========================================================================== */
MiniGames._chase = function (S, onDone) {
  const c = S.ctx;
  const TIME_TOTAL = 52, BAT_MAX = 100, DRAIN = 30, RECHARGE = 16, CLOSE_RATE = 16.5, REGAIN = 3.0, HIDE_DUR = 1.4, JUMP_K = 34;
  let phase = 'ready', pt = 0, t = 0, timeLeft = TIME_TOTAL, lead = 100, battery = BAT_MAX, lit = false, lightLock = false;
  let leon = { y: 0, vy: 0, onGround: true, groundT: 9 };
  let keyLight = false, ptrLight = false; const lightPtrs = new Set();
  let hazards = [], particles = [], floats = [], scroll = 0, shake = 0, flash = 0, flashCol = '255,96,70', invuln = 0;
  let nextHazard = 1.45, jukeStage = 0, hiding = 0, jukeCount = 0, stumbles = 0, clears = 0, litTime = 0, lastOnSound = -1, lastExtra = '', finished = false, catchBurst = false, loseToast = false;
  let bg = { w: 0, h: 0 }, lightBtn = null;

  function layout() { const W = S.W, H = S.H; const k = clamp(Math.min(W / 520, H / 800), .6, 1.1); const groundY = H * .79; return { W, H, k, groundY, leonX: W * .24 }; }
  function bunnyX(L, lv) { const gapMin = 52 * L.k + 16, farX = L.W - 56 * L.k; return L.leonX + gapMin + (farX - L.leonX - gapMin) * clamp(lv / 100, 0, 1); }
  function wrapX(x, off, span, margin) { return ((((x - off) % span) + span) % span) - margin; }

  function updateExtra() {
    const tx = phase === 'ready' ? 'Get ready' : phase === 'catch' ? 'Caught him!' : phase === 'lose' ? 'Lost him' : 'Time ' + fmtTime(timeLeft);
    if (tx !== lastExtra) { lastExtra = tx; S.setExtra('<span class="tag">' + tx + '</span>'); }
  }
  function updateHud() {
    S.setBars(battery, lead);
    const bw = $('#hud-b-wrap'); if (bw) bw.classList.toggle('low', lead <= 25 && phase === 'run');
    updateExtra();
  }
  function addFloat(x, y, text, col, size) { floats.push({ x, y, text, col, size: size || 16, life: 0, max: 1.0 }); }
  function dust(x, y, n, k, col) { for (let i = 0; i < n; i++) particles.push({ kind: 'dust', x: x + rnd(-10, 10) * k, y: y - rnd(0, 10) * k, vx: rnd(-130, -20) * k, vy: rnd(-60, -5) * k, life: 0, max: rnd(.3, .75), size: rnd(5, 13) * k, col: col || '196,178,146' }); }
  function leavesAt(L, x, y, n) {
    const cols = ['#c2762f', '#9a4a24', '#d9a13f', '#6f7a3a', '#b85a2a'];
    for (let i = 0; i < n; i++) particles.push({ kind: 'leaf', x: x + rnd(-16, 16) * L.k, y: y + rnd(-12, 12) * L.k, vx: rnd(-170, 70) * L.k, vy: rnd(-190, -30) * L.k, life: 0, max: rnd(.6, 1.2), size: rnd(4, 8) * L.k, col: pick(cols), rot: rnd(TAU), vr: rnd(-11, 11) });
  }

  function jump() {
    if (phase !== 'run' || !leon.onGround || leon.groundT < .35) return; // feet plant: no jump-spam
    const L = layout(), k = L.k;
    leon.vy = 960 * k; leon.onGround = false;
    Sound.play('jump'); dust(L.leonX, L.groundY, 5, k); leavesAt(L, L.leonX, L.groundY - 6 * k, 2);
  }
  function spawnHazard(L) {
    const r = Math.random(), type = r < .38 ? 'root' : r < .7 ? 'log' : 'can';
    if (type === 'can' && hazards.length && hazards[hazards.length - 1].type === 'can') return spawnHazard(L);
    hazards.push({ type, x: L.W + 76 * L.k, ph: rnd(TAU), tested: false, hit: false, cleared: false, v: Math.random() });
  }
  function startJuke(L, n) {
    jukeStage = n; hiding = HIDE_DUR; jukeCount++;
    Sound.play('whoosh');
    S.toast(n === 1 ? 'HE DUCKED INTO THE TREES!' : 'HE IS TRYING TO LOSE YOU IN THE DARK!', 1200);
    leavesAt(L, bunnyX(L, lead), L.groundY - 70 * L.k, 12); dust(bunnyX(L, lead), L.groundY, 6, L.k, '150,170,185');
  }
  function stumble(h, L) {
    if (invuln > 0) return;
    const k = L.k; stumbles++; invuln = .64; lead = Math.min(100, lead + 10); shake = 13 * k; flash = .3; flashCol = '255,96,70';
    Sound.play('stumble');
    addFloat(L.leonX, L.groundY - 136 * k - leon.y, 'STUMBLE! +10 LEAD', '#ff9b88', 16);
    dust(L.leonX, L.groundY, 10, k, '222,186,140'); leavesAt(L, L.leonX, L.groundY - 12 * k, 5);
  }
  function clearHurdle(h, L) {
    const k = L.k; clears++; if (hiding <= 0) lead = Math.max(0, lead - 1.5);
    Sound.play('clear'); addFloat(L.leonX + 14 * k, L.groundY - 130 * k - leon.y, 'CLEAN  -1.5', '#d8f0c0', 14);
  }
  function startCatch(L) {
    if (phase !== 'run') return;
    phase = 'catch'; pt = 0; catchBurst = false; hiding = 0;
    Sound.play('whoosh');
    S.toast('GOT HIM!', 1400);
    updateHud();
  }
  function startLose(L) {
    if (phase !== 'run') return;
    phase = 'lose'; pt = 0; loseToast = true; Sound.play('boo');
    S.toast('THE WOODS SWALLOWED HIM', 1500);
    updateHud();
  }

  function begin() {
    phase = 'ready'; pt = 0; timeLeft = TIME_TOTAL; lead = 100 * (FX().lead || 1); battery = BAT_MAX; lit = false; lightLock = false;
    leon = { y: 0, vy: 0, onGround: true, groundT: 9 }; keyLight = false; ptrLight = false; lightPtrs.clear(); if (lightBtn) lightBtn.classList.remove('is-down');
    hazards = []; particles = []; floats = []; scroll = 0; shake = 0; flash = 0; invuln = 0;
    nextHazard = 1.45; jukeStage = 0; hiding = 0; jukeCount = 0; stumbles = 0; clears = 0; litTime = 0; lastOnSound = -1; lastExtra = ''; finished = false; catchBurst = false; loseToast = false;
    updateHud();
    S.toast('HOLD LIGHT — CLOSE THE LEAD', 1200);
  }

  function update(dt) {
    t += dt; pt += dt;
    const L = layout(), k = L.k, W = L.W, H = L.H, groundY = L.groundY, leonX = L.leonX;
    shake = Math.max(0, shake - dt * 46 * k); flash = Math.max(0, flash - dt * 1.6); invuln = Math.max(0, invuln - dt);
    if (phase === 'ready') {
      scroll += 150 * k * dt;
      if (pt >= 1.05) { phase = 'run'; pt = 0; Sound.play('whoosh'); }
    } else if (phase === 'run') {
      timeLeft = Math.max(0, timeLeft - dt);
      scroll += 330 * k * dt;
      // leon physics
      if (leon.onGround) leon.groundT += dt;
      if (!leon.onGround) {
        leon.y += leon.vy * dt; leon.vy -= 2600 * k * dt;
        if (leon.y <= 0) { leon.y = 0; leon.vy = 0; leon.onGround = true; leon.groundT = 0; dust(leonX, groundY, 5, k); Sound.play('step'); }
      }
      // flashlight + battery
      const want = keyLight || ptrLight;
      const nowLit = want && battery > 0 && !lightLock;
      if (nowLit && !lit && t - lastOnSound > .18) { lastOnSound = t; Sound.play('lightOn'); }
      lit = nowLit;
      if (lit) {
        battery = Math.max(0, battery - DRAIN * (FX().drain || 1) * (UP('big-lantern') ? .9 : 1) * dt); litTime += dt;
        if (battery <= 0) { lightLock = true; lit = false; S.toast('BATTERY DEAD — LET IT RECHARGE', 1300); Sound.play('miss'); }
      } else {
        battery = Math.min(BAT_MAX, battery + RECHARGE * dt);
        if (lightLock && battery >= 40) lightLock = false;
      }
      // juke / hide
      if (hiding > 0) {
        hiding -= dt;
        if (hiding <= 0) { hiding = 0; Sound.play('whoosh'); leavesAt(L, bunnyX(L, lead), groundY - 60 * k, 8); }
      }
      // lead
      if (lit && hiding <= 0) lead = Math.max(0, lead - CLOSE_RATE * (.6 + .4 * battery / BAT_MAX) * dt); // bright beam closes fastest
      else lead = Math.min(100, lead + (hiding > 0 ? 3.2 : REGAIN) * dt);
      if (hiding <= 0) {
        if (jukeStage === 0 && lead <= 68) startJuke(L, 1);
        else if (jukeStage === 1 && lead <= 33 && !FX().hide) startJuke(L, 2);
      }
      // hazards
      nextHazard -= dt;
      if (nextHazard <= 0) { spawnHazard(L); nextHazard = rnd(1.05, 1.55); }
      for (const h of hazards) {
        h.x -= 330 * k * (h.type === 'can' ? 1.22 : 1) * dt;
        if (!h.tested && h.x < leonX + 34 * k && h.x > leonX - 26 * k) {
          h.tested = true;
          if (leon.y <= JUMP_K * k) { h.hit = true; stumble(h, L); }
        }
        if (h.tested && !h.hit && !h.cleared && h.x < leonX - 36 * k) { h.cleared = true; clearHurdle(h, L); }
      }
      hazards = hazards.filter(h => h.x > -120 * k);
      if (lead <= 0 && hiding <= 0) startCatch(L);
      else if (timeLeft <= 0) startLose(L);
      updateHud();
    } else if (phase === 'catch') {
      scroll += Math.max(0, 190 * k * (1 - pt / .9)) * dt;
      if (!catchBurst && pt >= .28) { catchBurst = true; Sound.play('thump'); Sound.play('stumble'); leavesAt(L, bunnyX(L, 0) + 8 * k, groundY - 60 * k, 22); dust(leonX + 30 * k, groundY, 8, k); shake = 9 * k; }
      if (pt >= 2.05 && !finished) { finished = true; const st = ['Time left: ' + fmtTime(timeLeft), 'Clean hurdles: ' + clears, 'Stumbles: ' + stumbles]; if (onDone) onDone(true, st); else finishGame(S, true, st); }
    } else if (phase === 'lose') {
      scroll += 80 * k * dt * Math.max(0, 1 - pt);
      if (pt >= 1.5 && !finished) { finished = true; if (onDone) onDone(false, null); else finishGame(S, false, null); }
    }
    for (const p of particles) {
      p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'leaf') { p.vy += 430 * dt; p.vx *= .985; p.rot += p.vr * dt; } else { p.vx *= .94; p.vy *= .94; }
    }
    particles = particles.filter(p => p.life < p.max);
    for (const f of floats) f.life += dt; floats = floats.filter(f => f.life < f.max);
  }

  /* ---------- background cache ---------- */
  function ensureBg(L) {
    const W = L.W, H = L.H, k = L.k, groundY = L.groundY, r = rng(4242);
    if (bg.w === W && bg.h === H) return;
    const span = W + 300 * k + 280;
    bg = { w: W, h: H, span, moon: { x: W * .78, y: H * .17, r: 30 * k }, stars: [], farPines: [], midTrees: [], trunks: [], tufts: [], stones: [], flies: [], ferns: [] };
    for (let i = 0; i < 70; i++) bg.stars.push({ x: r() * W, y: r() * H * .44, s: .6 + r() * 1.5, ph: r() * TAU });
    for (let x = 0; x < span; x += (24 + r() * 22) * k) bg.farPines.push({ x, base: groundY - 24 * k, h: (130 + r() * 150) * k, c: pick(['#13223a', '#172a44', '#1a304c']) });
    for (let x = 0; x < span; x += (74 + r() * 60) * k) bg.midTrees.push({ x, base: groundY - 4 * k, h: (215 + r() * 140) * k, c: r() < .5 ? '#0b1725' : '#0e1e2e' });
    for (let x = 0; x < span; x += (190 + r() * 170) * k) bg.trunks.push({ x, base: groundY + 8 * k, h: (280 + r() * 190) * k, w: (28 + r() * 24) * k, c: r() < .5 ? '#08101a' : '#0b141e' });
    for (let i = 0; i < 30; i++) bg.tufts.push({ x: r() * span, y: groundY + r() * 12 * k, h: (8 + r() * 18) * k, n: 3 + Math.floor(r() * 4), c: pick(['#1e3a2c', '#274a35', '#182e26', '#2f4d33']) });
    for (let i = 0; i < 46; i++) bg.stones.push({ x: r() * span, y: groundY + (4 + r() * 20) * k, rx: (6 + r() * 16) * k, ry: (2.5 + r() * 5) * k, a: .08 + r() * .18 });
    for (let i = 0; i < 22; i++) bg.flies.push({ x: r() * W, y: groundY * .28 + r() * groundY * .62, ph: r() * TAU, sp: rnd(.25, .7), r: (1.4 + r() * 1.9) * k });
    for (let i = 0; i < 16; i++) bg.ferns.push({ x: r() * span, h: (34 + r() * 36) * k, c: pick(['#0c1f18', '#102a20', '#0a1a14']), n: 4 + Math.floor(r() * 3) });
  }

  /* ---------- world pieces ---------- */
  function drawTrunk(x, tr, k) {
    const w = tr.w, base = tr.base, top = base - tr.h;
    c.fillStyle = tr.c; c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2;
    fillRR(c, x - w / 2, top, w, tr.h, w * .38, tr.c, 'rgba(2,5,8,.6)', 2);
    limb(c, x, base - tr.h * .72, x - tr.h * .26, base - tr.h * .94, w * .24, tr.c, tr.c, 2);
    limb(c, x, base - tr.h * .58, x + tr.h * .22, base - tr.h * .8, w * .18, tr.c, tr.c, 2);
    fillEllipse(c, x, base, w * 1.05, w * .3, 0, tr.c);
    c.strokeStyle = 'rgba(90,120,140,.16)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x - w * .22, top + 20); c.quadraticCurveTo(x - w * .34, base - tr.h * .5, x - w * .2, base - 10); c.stroke();
  }
  function drawTuft(x, y, h, n, col) {
    c.strokeStyle = col; c.lineWidth = Math.max(1.4, h * .11); c.lineCap = 'round';
    for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * 1.1; c.beginPath(); c.moveTo(x + (i - n / 2) * h * .14, y); c.quadraticCurveTo(x + a * h * .5, y - h * .7, x + a * h * 1.05, y - h * (0.75 + (i % 2) * .22)); c.stroke(); }
  }
  function drawHazard(h, L, time) {
    const k = L.k, groundY = L.groundY;
    if (h.type === 'root') {
      c.save(); c.translate(h.x, groundY); c.scale(k, k);
      c.save(); c.scale(1, .3); fillEllipse(c, 0, 3, 34, 11, 0, 'rgba(2,5,8,.5)'); c.restore();
      bezLimb(c, -30, 2, -24, -18, -12, -24, 2, -20, 7, '#4b3625', '#120c08', 2.4);
      bezLimb(c, 26, 2, 22, -14, 14, -22, 4, -24, 7, '#563e2a', '#120c08', 2.4);
      bezLimb(c, -4, 2, -8, -12, -4, -20, 6, -30, 6.5, '#3f2d1f', '#120c08', 2.4);
      bezLimb(c, -14, -19, -20, -26, -26, -24, -30, -30, 4, '#5c432e', '#120c08', 2);
      c.strokeStyle = 'rgba(190,150,100,.35)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-22, -12); c.quadraticCurveTo(-10, -20, 0, -18); c.stroke();
      c.restore();
    } else if (h.type === 'log') {
      c.save(); c.translate(h.x, groundY); c.scale(k, k);
      c.save(); c.scale(1, .3); fillEllipse(c, 0, 3, 42, 12, 0, 'rgba(2,5,8,.5)'); c.restore();
      fillRR(c, -34, -28, 66, 28, 12, '#4a3423', '#120c08', 2.6);
      c.beginPath(); c.ellipse(31, -14, 8.5, 14, 0, 0, TAU); c.fillStyle = '#8a6844'; c.fill(); c.strokeStyle = '#120c08'; c.lineWidth = 2.2; c.stroke();
      c.beginPath(); c.ellipse(31, -14, 4.6, 8, 0, 0, TAU); c.strokeStyle = 'rgba(40,26,14,.65)'; c.lineWidth = 1.6; c.stroke();
      c.beginPath(); c.ellipse(31, -14, 1.8, 3.2, 0, 0, TAU); c.stroke();
      fillRR(c, -28, -31, 44, 6, 3, '#4d6b3d', null);
      fillEllipse(c, -16, -32, 5, 2.4, .3, '#3f5b33'); fillEllipse(c, 8, -33, 4.5, 2.2, -.4, '#6a8340');
      c.restore();
    } else {
      const bounce = Math.abs(Math.sin(h.ph + time / 1000 * 9)) * 13 * k;
      c.save(); c.translate(h.x, groundY); c.scale(k, k);
      c.save(); c.scale(1, .3); fillEllipse(c, 0, 3, 14, 5, 0, 'rgba(2,5,8,.4)'); c.restore();
      c.translate(0, -13 - bounce / k); c.rotate(time / 1000 * 7 + h.ph);
      c.strokeStyle = 'rgba(255,220,170,.3)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-16, -4); c.lineTo(-30, -7); c.moveTo(-15, 3); c.lineTo(-27, 6); c.stroke();
      fillRR(c, -8.5, -12, 17, 24, 5, '#c8d1d4', '#0e1114', 2.3);
      fillRR(c, -8.5, -4, 17, 9, 1.5, h.v < .5 ? '#c8442e' : '#3e6f8a', '#0e1114', 1.6);
      fillEllipse(c, 0, -12, 8.5, 3, 0, '#e6ecee', '#0e1114', 1.8);
      c.restore();
    }
  }

  /* ---------- characters ---------- */
  function drawLeon(x, feetY, k, time, o) {
    const cyc = time / 1000 * 12.5;
    c.save();
    if (o.invuln > 0 && Math.floor(time / 70) % 2 === 0) c.globalAlpha = .55;
    c.translate(x, feetY); c.scale(k, k);
    c.save(); c.scale(1, .3); fillEllipse(c, 0, 4, 25, 9, 0, 'rgba(2,5,8,.55)'); c.restore();
    c.rotate(o.lean || 0);
    const out = '#0b0d10', pant = '#1b2a3c', boot = '#2c1c13', skin = '#b9764b';
    if (!o.air) {
      for (let i = 0; i < 2; i++) {
        const a = cyc + i * Math.PI, sw = Math.sin(a), lift = Math.max(0, Math.cos(a));
        const kx = sw * 14, ky = -27 - lift * 9, fx = sw * 24, fy = -4 - lift * 20;
        limb(c, 0, -54, kx, ky, 9.5, pant, out, 2.4); limb(c, kx, ky, fx, fy, 8.5, pant, out, 2.4);
        fillRR(c, fx - 9, fy - 5, 20, 10, 4, boot, out, 2.2);
        if (i === 1) { c.strokeStyle = 'rgba(120,160,200,.3)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(kx - 2, ky + 2); c.lineTo(fx - 2, fy - 2); c.stroke(); }
      }
    } else {
      limb(c, 0, -54, -20, -44, 9.5, pant, out, 2.4); limb(c, -20, -44, -17, -24, 8.5, pant, out, 2.4); fillRR(c, -27, -28, 20, 10, 4, boot, out, 2.2);
      limb(c, 0, -54, 17, -40, 9.5, pant, out, 2.4); limb(c, 17, -40, 9, -22, 8.5, pant, out, 2.4); fillRR(c, -1, -26, 20, 10, 4, boot, out, 2.2);
    }
    // bandana tails
    const flap = Math.sin(cyc * 2) * 5;
    bezLimb(c, -6, -88, -26, -93 + flap, -38, -81 - flap, -53, -87 + flap * .6, 6, '#c22a22', out, 2);
    bezLimb(c, -6, -88, -24, -84 - flap, -34, -75 + flap, -47, -70 - flap * .5, 5.5, '#a8221d', out, 2);
    // torso: white tee + brown flannel
    fillRR(c, -13, -95, 28, 45, 9, '#cdd3d6', out, 2.6);
    fillRR(c, -14, -96, 12, 45, 6, '#8a4a2c', out, 2.2);
    fillRR(c, 6, -96, 12, 45, 6, '#8a4a2c', out, 2.2);
    c.strokeStyle = 'rgba(35,18,10,.45)'; c.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-13, -86 + i * 11); c.lineTo(-3, -86 + i * 11); c.moveTo(7, -86 + i * 11); c.lineTo(17, -86 + i * 11); c.stroke(); }
    fillRR(c, -11, -97, 24, 10, 4, '#c22a22', out, 2);
    // back arm
    const swA = o.air ? -0.9 : Math.sin(cyc + Math.PI) * .85;
    const elx = 9 + Math.sin(swA) * 14, ely = -66 - Math.abs(Math.cos(swA)) * 4;
    const hdx = elx + Math.sin(swA) * 12 + 4, hdy = ely + 14;
    limb(c, 9, -86, elx, ely, 8, skin, out, 2.2); limb(c, elx, ely, hdx, hdy, 7, skin, out, 2.2);
    c.strokeStyle = 'rgba(25,20,22,.55)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(elx - 2, ely + 2); c.lineTo(elx + 3, ely + 7); c.moveTo(elx + 3, ely + 1); c.lineTo(elx - 2, ely + 8); c.stroke();
    // neck + head
    fillRR(c, -5, -102, 10, 10, 4, '#9c623c', out, 2);
    fillCircle(c, 1, -113, 12.5, skin, out, 2.6);
    fillEllipse(c, -8, -113, 3.4, 5, 0, '#a1633c', out, 1.8);
    fillEllipse(c, 5, -111, 8.5, 6, .12, 'rgba(70,36,18,.3)');
    // face
    fillEllipse(c, 7.5, -115.5, 2.1, 1.7, 0, '#17110d');
    c.strokeStyle = '#2a1a10'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(3.5, -118.6); c.lineTo(10.5, -117.4); c.stroke();
    c.beginPath(); c.moveTo(6, -107); c.lineTo(10, -107.8); c.stroke();
    // backwards cap
    fillEllipse(c, 0, -121, 13.5, 8.5, 0, '#343944', out, 2.4);
    fillRR(c, -26, -122.5, 24, 7, 3.2, '#262a32', out, 2.2);
    c.strokeStyle = 'rgba(200,210,220,.18)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-5, -126); c.quadraticCurveTo(0, -128, 6, -126); c.stroke();
    // front arm + flashlight
    const bob = o.air ? -2 : Math.sin(cyc) * 1.6;
    limb(c, 10, -84, 18, -78 + bob, 8, skin, out, 2.2);
    fillCircle(c, 22, -78 + bob, 5.2, skin, out, 2.2);
    fillRR(c, 20, -82 + bob, 17, 7, 2.6, o.lit ? '#cfd6db' : '#565c64', out, 2);
    fillRR(c, 35, -84.5 + bob, 5.5, 12, 2.4, o.lit ? '#ffe4a3' : '#3a3f45', out, 2);
    if (o.lit) { glow(c, 41, -78 + bob, 20, 'rgba(255,236,170,ALPHA)', .85); }
    c.restore();
  }

  function drawBunny(x, feetY, k, time, isLit, alpha) {
    if (alpha <= .01) return;
    const cyc = time / 1000 * 12.5;
    c.save(); c.globalAlpha = alpha; c.translate(x, feetY); c.scale(k, k);
    c.save(); c.scale(1, .3); fillEllipse(c, 0, 4, 25, 9, 0, 'rgba(2,5,8,.5)'); c.restore();
    c.rotate(isLit ? .15 : .12);
    const out = '#070a0d', ov = isLit ? '#527847' : '#273a38', ovD = isLit ? '#3c5c37' : '#1b2c2c';
    const shirt = isLit ? '#8d765a' : '#37444f', mask = isLit ? '#f5eddc' : '#8fa3b5', earIn = isLit ? '#e4a09a' : '#556a7d', boot = isLit ? '#33251a' : '#182026';
    // legs in overalls
    for (let i = 0; i < 2; i++) {
      const a = cyc + i * Math.PI, sw = Math.sin(a), lift = Math.max(0, Math.cos(a));
      const kx = sw * 15, ky = -27 - lift * 9, fx = sw * 26, fy = -4 - lift * 21;
      limb(c, 0, -54, kx, ky, 10, ov, out, 2.5); limb(c, kx, ky, fx, fy, 9, ov, out, 2.5);
      fillRR(c, fx - 9, fy - 5, 21, 10, 4, boot, out, 2.2);
    }
    // torso: shirt + overalls bib
    fillRR(c, -13, -96, 28, 45, 9, shirt, out, 2.6);
    fillRR(c, -10, -79, 23, 28, 5, ov, out, 2.4);
    fillRR(c, -11, -98, 7, 23, 3, ovD, out, 2); fillRR(c, 5, -98, 7, 23, 3, ovD, out, 2);
    fillRR(c, 2, -69, 9, 8, 2, ovD, out, 1.8);
    c.fillStyle = isLit ? '#f0cf7a' : '#7a7460'; c.beginPath(); c.arc(-7.5, -80, 1.8, 0, TAU); c.fill(); c.beginPath(); c.arc(8.5, -80, 1.8, 0, TAU); c.fill();
    // arms
    const swA = Math.sin(cyc + Math.PI) * .95;
    const elx = 9 + Math.sin(swA) * 15, ely = -66 - Math.abs(Math.cos(swA)) * 4;
    const hdx = elx + Math.sin(swA) * 13 + 5, hdy = ely + 13;
    limb(c, 9, -86, elx, ely, 8.5, shirt, out, 2.3); limb(c, elx, ely, hdx, hdy, 7.5, mask, out, 2.3);
    // ears trailing back
    for (let i = 0; i < 2; i++) {
      c.save(); c.translate(1 - i * 7, -121 + i * 2); c.rotate(-.62 - i * .14 + Math.sin(cyc + i * 1.4) * .13);
      fillEllipse(c, 0, -27, 6.6, 28, 0, mask, out, 2.5);
      fillEllipse(c, 0, -26, 3, 18, 0, earIn, null);
      c.restore();
    }
    // mask head
    fillCircle(c, 1, -112, 13.2, mask, out, 2.8);
    fillEllipse(c, 3, -106, 8, 6, .1, 'rgba(40,30,30,.16)');
    // eye holes
    fillEllipse(c, 7, -114, 3.6, 4.8, .12, '#09090c'); fillEllipse(c, -2.5, -114.6, 3.1, 4.3, -.12, '#09090c');
    if (isLit) { fillCircle(c, 8, -115.4, .9, 'rgba(255,220,150,.85)'); fillCircle(c, -1.6, -115.9, .8, 'rgba(255,220,150,.8)'); }
    // nose + stitched grin + cracks
    c.fillStyle = '#1a0f12'; c.beginPath(); c.moveTo(2, -109); c.lineTo(5.4, -107.4); c.lineTo(2, -106.4); c.closePath(); c.fill();
    c.strokeStyle = '#25141a'; c.lineWidth = 2; c.lineCap = 'round';
    c.beginPath(); c.arc(2, -105.5, 6.6, .3, 1.5); c.stroke();
    c.lineWidth = 1.4; for (let i = 0; i < 3; i++) { const a = .55 + i * .32; c.beginPath(); c.moveTo(2 + Math.cos(a) * 6.6, -105.5 + Math.sin(a) * 6.6); c.lineTo(2 + Math.cos(a) * 9.2, -105.5 + Math.sin(a) * 9.2); c.stroke(); }
    c.strokeStyle = 'rgba(22,18,22,.72)'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(-3, -124); c.lineTo(1, -119); c.lineTo(-2, -116); c.lineTo(2, -111); c.stroke();
    c.beginPath(); c.moveTo(10, -122); c.lineTo(8, -118.6); c.lineTo(11, -116); c.stroke();
    c.beginPath(); c.moveTo(-8, -110); c.lineTo(-5, -106.5); c.stroke();
    c.restore();
  }

  function drawFern(x, baseY, k, f) {
    c.save(); c.translate(x, baseY); c.strokeStyle = f.c; c.fillStyle = f.c; c.lineCap = 'round';
    for (let i = 0; i < f.n; i++) {
      const a = -Math.PI / 2 + (i / (f.n - 1) - .5) * 1.5; const len = f.h * (0.72 + (i % 2) * .26);
      const ex = Math.cos(a) * len, ey = Math.sin(a) * len;
      c.lineWidth = Math.max(1.8, 2.6 * k); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(ex * .45, ey * .75, ex, ey); c.stroke();
      for (let j = 1; j <= 4; j++) {
        const u = j / 5, px = ex * u + (ex * .45 - ex * .5) * 0, py = ey * u;
        const lx = Math.cos(a + 1.3) * 7 * k * (1 - u * .5), ly = Math.sin(a + 1.3) * 7 * k * (1 - u * .5);
        c.beginPath(); c.ellipse(ex * u * .98, ey * u * .92, 5.2 * k * (1 - u * .45), 2.2 * k, a + 1.2, 0, TAU); c.fill();
        c.beginPath(); c.ellipse(ex * u * .98, ey * u * .92, 5.2 * k * (1 - u * .45), 2.2 * k, a - 1.2, 0, TAU); c.fill();
      }
    }
    c.restore();
  }

  /* ---------- draw ---------- */
  function draw(time) {
    const L = layout(), W = L.W, H = L.H, k = L.k, groundY = L.groundY, leonX = L.leonX;
    ensureBg(L);
    const span = bg.span;
    const sx = shake > 0 ? rnd(-shake, shake) : 0, sy = shake > 0 ? rnd(-shake, shake) * .6 : 0;
    c.save(); c.translate(sx, sy);
    // sky
    vgrad(c, -30, -30, W + 60, H + 60, [[0, '#050b15'], [.3, '#0c1b2e'], [.62, '#16304a'], [.8, '#0d181a'], [1, '#070b0a']]);
    for (const s of bg.stars) { c.globalAlpha = .22 + .55 * Math.abs(Math.sin(time / 900 + s.ph)); c.fillStyle = s.s > 1.4 ? '#ffe2a8' : '#e8f0ff'; c.fillRect(s.x, s.y, s.s, s.s); }
    c.globalAlpha = 1;
    // moon
    const mx = bg.moon.x, my = bg.moon.y, mr = bg.moon.r;
    glow(c, mx, my, mr * 6.5, 'rgba(188,220,255,ALPHA)', .24);
    fillCircle(c, mx, my, mr, '#e6edf2');
    fillCircle(c, mx - mr * .34, my - mr * .28, mr * .2, '#cdd8e0'); fillCircle(c, mx - mr * .12, my + mr * .3, mr * .15, '#cdd8e0'); fillCircle(c, mx - mr * .54, my + mr * .1, mr * .09, '#cdd8e0');
    c.save(); c.globalAlpha = .34; fillCircle(c, mx + mr * .42, my - mr * .16, mr * .92, '#060d18'); c.restore();
    // far pines
    for (const p of bg.farPines) { const x = wrapX(p.x, scroll * .12, span, 150 * k); if (x < -130 * k || x > W + 130 * k) continue; drawPine(c, x, p.base, p.h, p.c, false); }
    // low mist
    vgrad(c, -30, groundY - 150 * k, W + 60, 160 * k, [[0, 'rgba(126,162,192,0)'], [.62, 'rgba(126,162,192,.11)'], [1, 'rgba(126,162,192,.22)']]);
    // mid pines
    for (const p of bg.midTrees) { const x = wrapX(p.x, scroll * .26, span, 200 * k); if (x < -170 * k || x > W + 170 * k) continue; drawPine(c, x, p.base, p.h, p.c, false); }
    // near trunks
    for (const tr of bg.trunks) { const x = wrapX(tr.x, scroll * .48, span, 220 * k); if (x < -110 * k || x > W + 110 * k) continue; drawTrunk(x, tr, k); }
    // ground
    vgrad(c, -30, groundY, W + 60, H - groundY + 40, [[0, '#0c1511'], [.26, '#0a120e'], [1, '#040706']]);
    vgrad(c, -30, groundY, W + 60, 22 * k, [[0, 'rgba(86,70,46,.5)'], [1, 'rgba(20,18,12,0)']]);
    c.strokeStyle = 'rgba(150,180,150,.2)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, groundY + .5); c.lineTo(W, groundY + .5); c.stroke();
    for (const s of bg.stones) { const x = wrapX(s.x, scroll, span, 50 * k); if (x < -50 || x > W + 50) continue; fillEllipse(c, x, s.y, s.rx, s.ry, 0, 'rgba(176,176,152,' + s.a.toFixed(2) + ')'); }
    for (const tft of bg.tufts) { const x = wrapX(tft.x, scroll, span, 60 * k); if (x < -40 || x > W + 40) continue; drawTuft(x, tft.y, tft.h, tft.n, tft.c); }
    // beam
    const feetY = groundY - leon.y;
    const lensX = leonX + 38 * k, lensY = feetY - 78 * k;
    const dispLead = phase === 'catch' ? Math.max(0, 100 * (1 - pt * 3.2)) : lead;
    const bx = bunnyX(L, dispLead);
    const beamPhase = phase === 'run' ? 1 : phase === 'catch' ? Math.max(0, 1 - pt * 2.2) : phase === 'lose' ? Math.max(0, 1 - pt * 2.5) : 0;
    let beamA = lit && battery > 0 ? beamPhase * (hiding > 0 ? .5 : 1) : 0;
    if (beamA > 0 && battery < 20) beamA *= .7 + .3 * (Math.sin(time / 38) > 0 ? 1 : .35);
    if (beamA > .01) {
      const tx = hiding > 0 ? W * .84 : bx + 4 * k, ty = groundY - 58 * k;
      const grad = c.createLinearGradient(lensX, lensY, W + 20, ty);
      grad.addColorStop(0, 'rgba(255,236,180,' + (.46 * beamA).toFixed(3) + ')');
      grad.addColorStop(.55, 'rgba(255,214,130,' + (.2 * beamA).toFixed(3) + ')');
      grad.addColorStop(1, 'rgba(255,196,96,' + (.04 * beamA).toFixed(3) + ')');
      c.fillStyle = grad; c.beginPath(); c.moveTo(lensX - 3 * k, lensY - 5 * k); c.lineTo(W + 30, ty - 108 * k); c.lineTo(W + 30, ty + 112 * k); c.lineTo(lensX - 1 * k, lensY + 6 * k); c.closePath(); c.fill();
      const g2 = c.createLinearGradient(lensX, lensY, W + 20, ty);
      g2.addColorStop(0, 'rgba(255,248,214,' + (.5 * beamA).toFixed(3) + ')');
      g2.addColorStop(.5, 'rgba(255,228,163,' + (.2 * beamA).toFixed(3) + ')');
      g2.addColorStop(1, 'rgba(255,214,130,0)');
      c.fillStyle = g2; c.beginPath(); c.moveTo(lensX, lensY - 2 * k); c.lineTo(W + 20, ty - 34 * k); c.lineTo(W + 20, ty + 36 * k); c.lineTo(lensX, lensY + 3 * k); c.closePath(); c.fill();
      if (hiding <= 0 || phase !== 'run') glow(c, bx + 2 * k, ty + 2 * k, 96 * k, 'rgba(255,214,140,ALPHA)', .34 * beamA);
    }
    // hazards
    for (const h of hazards) drawHazard(h, L, time);
    // bunny
    const bVisible = phase !== 'lose' || pt < .55;
    if (bVisible) {
      let bAlpha = 1, bOffX = 0, bYoff = 0;
      if (phase === 'catch') bAlpha = Math.max(0, 1 - Math.max(0, pt - .38) / .5);
      if (phase === 'lose') bAlpha = clamp(1 - pt / .5, 0, 1);
      let hideFade = 1;
      if (hiding > 0 && phase === 'run') { hideFade = clamp(Math.min(hiding, .22) / .22, 0, 1); bAlpha = hideFade; bOffX = (1 - hideFade) * 48 * k; bYoff = (1 - hideFade) * 26 * k; }
      const bunnyLit = lit && battery > 0 && hiding <= 0 && (phase === 'run' || phase === 'catch');
      if (bAlpha > .01) drawBunny(bx + bOffX, groundY - bYoff, k, time, bunnyLit, bAlpha);
    }
    // leon
    const lunge = phase === 'catch' ? clamp(pt * 80, 0, 34) * k : 0;
    drawLeon(leonX + lunge, feetY, k, time, { air: !leon.onGround, lit: lit && battery > 0, lean: phase === 'catch' ? .22 : leon.onGround ? .1 : -.08, invuln });
    // foreground ferns
    for (const f of bg.ferns) { const x = wrapX(f.x, scroll * 1.3, span, 120 * k); if (x < -120 * k || x > W + 120 * k) continue; drawFern(x, H + 14 * k, k, f); }
    // fireflies
    for (const f of bg.flies) {
      const fx = wrapX(f.x, scroll * .5, W + 80, 40) + Math.sin(time / 1000 * f.sp * 1.7 + f.ph) * 22 * k;
      const fy = f.y + Math.cos(time / 1000 * f.sp * 1.3 + f.ph * 1.7) * 16 * k;
      const a = .35 + .55 * Math.abs(Math.sin(time / 1000 * f.sp * 2.2 + f.ph));
      glow(c, fx, fy, f.r * 6, 'rgba(214,255,140,ALPHA)', .45 * a);
      c.globalAlpha = a; fillCircle(c, fx, fy, f.r * .75, '#f2ffc4'); c.globalAlpha = 1;
    }
    // particles
    for (const p of particles) {
      const u = p.life / p.max, a = clamp(1 - u, 0, 1);
      if (p.kind === 'leaf') { c.save(); c.globalAlpha = a; c.translate(p.x, p.y); c.rotate(p.rot); fillEllipse(c, 0, 0, p.size, p.size * .5, 0, p.col); c.restore(); }
      else { c.globalAlpha = a * .42; fillCircle(c, p.x, p.y, p.size * (1 - u * .35), 'rgb(' + p.col + ')'); c.globalAlpha = 1; }
    }
    c.globalAlpha = 1;
    // floats
    for (const f of floats) { const u = f.life / f.max; c.globalAlpha = clamp(1 - u * u, 0, 1); txt(c, f.text, clamp(f.x, 76, W - 76), f.y - u * 30, '900 ' + clamp(f.size * k + 4, 14, 26) + 'px Barlow Condensed, sans-serif', f.col, 'center', 'rgba(4,7,10,.92)', 5); }
    c.globalAlpha = 1;
    // flash
    if (flash > 0) { c.fillStyle = 'rgba(' + flashCol + ',' + clamp(flash * 1.1, 0, .45).toFixed(3) + ')'; c.fillRect(-30, -30, W + 60, H + 60); }
    // vignette
    const vg = c.createRadialGradient(W / 2, H * .46, Math.min(W, H) * .3, W / 2, H * .5, Math.max(W, H) * .8);
    vg.addColorStop(0, 'rgba(2,4,8,0)'); vg.addColorStop(1, 'rgba(2,4,8,.68)'); c.fillStyle = vg; c.fillRect(-30, -30, W + 60, H + 60);
    if (phase === 'run' && battery < 20 && !lightLock) { c.fillStyle = 'rgba(255,90,60,' + (.05 + .04 * Math.sin(time / 140)).toFixed(3) + ')'; c.fillRect(-30, -30, W + 60, H + 60); }
    // catch / lose overlays
    if (phase === 'catch') {
      const a = clamp((pt - .35) / .85, 0, 1) * .97;
      if (a > 0) { c.fillStyle = 'rgba(2,3,5,' + a.toFixed(3) + ')'; c.fillRect(-30, -30, W + 60, H + 60); }
    }
    c.restore();
  }

  function start() {
    S.setControls('<div class="ctrl-row ctrl-pair"><button class="gbtn big" type="button" id="w-light">Light <span class="kb">Hold</span></button><button class="gbtn primary big" type="button" id="w-jump">Jump <span class="kb">Space</span></button></div><div class="ctrl-hint">Hold LIGHT to close his lead &middot; let go to recharge &middot; tap JUMP for roots and junk</div>');
    lightBtn = $('#w-light', S.ctrl); const jumpBtn = $('#w-jump', S.ctrl);
    const setPtrLight = (id, on) => { if (on) lightPtrs.add(id); else lightPtrs.delete(id); ptrLight = lightPtrs.size > 0; if (lightBtn) lightBtn.classList.toggle('is-down', ptrLight); };
    const releasePtr = e => { if (lightPtrs.has(e.pointerId)) setPtrLight(e.pointerId, false); };
    S.on(lightBtn, 'pointerdown', e => { e.preventDefault(); try { lightBtn.setPointerCapture(e.pointerId); } catch (err) { } setPtrLight(e.pointerId, true); });
    S.on(jumpBtn, 'pointerdown', e => { e.preventDefault(); jump(); });
    S.on(window, 'pointerup', releasePtr); S.on(window, 'pointercancel', releasePtr);
    S.on(window, 'blur', () => { lightPtrs.clear(); ptrLight = false; if (lightBtn) lightBtn.classList.remove('is-down'); keyLight = false; });
    S.on(S.canvas, 'pointerdown', e => { e.preventDefault(); const r = S.canvas.getBoundingClientRect(); if ((e.clientX - r.left) < r.width * .55) jump(); else { try { S.canvas.setPointerCapture(e.pointerId); } catch (err) { } setPtrLight(e.pointerId, true); } });
    S.key((e, down) => {
      if (!down) return; const key = e.key;
      if (key === ' ' || key === 'ArrowUp' || key === 'w' || key === 'W' || key === 'Enter') { e.preventDefault(); jump(); }
      else if (key === 'Shift' || key === 'f' || key === 'F' || key === 'l' || key === 'L') { e.preventDefault(); keyLight = true; }
    }, e => { const key = e.key; if (key === 'Shift' || key === 'f' || key === 'F' || key === 'l' || key === 'L') keyLight = false; });
    begin();
    S.loop(dt => { update(dt); draw(performance.now()); });
  }
  return { start };
};

/* ==========================================================================
   CHAPTER VI — LEON'S LAST MATCH
   Push-ups -> three-legged race -> chase -> virtual reality (street fighter,
   old-school top-down car chase) -> "I quit" -> wakes up in a tent.
   ========================================================================== */
MiniGames.woods = function (S) {
  const c = S.ctx;
  let cur = null, active = 0;
  const stats = { reps: 0, race: 'lost', chase: [], sfTries: 0, gtaTries: 0 };

  function stop() { active++; cur = null; S.stopLoop(); }
  function beginStage() { stop(); active++; S.dom.innerHTML = ''; return active; }
  function addF(list, x, y, text, col, size) { list.push({ x, y, text, col, size: size || 20, life: 0, max: 1.05 }); }
  function stepF(list, dt) { for (const f of list) f.life += dt; for (let i = list.length - 1; i >= 0; i--) if (list[i].life >= list[i].max) list.splice(i, 1); }
  function drawF(list) { for (const f of list) { const u = f.life / f.max; c.globalAlpha = Math.max(0, 1 - u * u); txt(c, f.text, clamp(f.x, 80, S.W - 80), f.y - u * 40, '900 ' + clamp(f.size * 1.1, 15, 34) + 'px Barlow Condensed, sans-serif', f.col, 'center', 'rgba(5,8,12,.9)', 5); } c.globalAlpha = 1; }
  function tapBind(el, fn) {
    if (!el) return;
    el.addEventListener('pointerdown', e => { if (e.button && e.button !== 0) return; e.preventDefault(); fn(); });
    el.addEventListener('click', e => { if (e.detail === 0) fn(); });
  }
  S.on(S.canvas, 'pointerdown', e => { if (cur && cur.tap) { e.preventDefault(); cur.tap(e); } });
  S.key((e) => { if (cur && cur.down) cur.down(e); }, e => { if (cur && cur.up) cur.up(e); });

  function interlude(o, next) {
    stop(); S.setControls('');
    const mine = active;
    S.dom.innerHTML = '<div class="fin-wrap"><div class="fin-card' + (o.arcade ? ' arcade' : '') + '"><div class="fin-kicker">' + o.kicker + '</div><h3 class="fin-title">' + o.title + '</h3><p class="fin-text">' + o.text + '</p><button class="btn primary" type="button" id="fin-go">' + (o.cta || 'Continue') + '</button></div></div>';
    let done = false;
    const go = () => { if (done || active !== mine) return; done = true; Sound.play('click'); S.dom.innerHTML = ''; next(); };
    const b = $('#fin-go', S.dom);
    if (b) { b.addEventListener('click', go); try { b.focus({ preventScroll: true }); } catch (err) { } }
    cur = { down: e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (document.activeElement === b) return; go(); } } };
  }

  function groundLayout() {
    const W = S.W, H = S.H, ctrlH = S.ctrl ? S.ctrl.offsetHeight : 96;
    const k = clamp(Math.min(W / 820, H / 720), .55, 1.05);
    return { W, H, k, ctrlH, groundY: H - ctrlH - 28 * k };
  }
  function nightBg(W, H, k, horizon, time, seed) {
    vgrad(c, -30, -30, W + 60, H + 60, [[0, '#050b15'], [.3, '#0c1b2e'], [.55, '#17314b'], [.72, '#0f1c22'], [1, '#070b0a']]);
    const r = rng(seed || 31);
    for (let i = 0; i < 50; i++) { const x = r() * W, y = r() * horizon * .9, s = .6 + r() * 1.5, ph = r() * TAU; c.globalAlpha = .22 + .5 * Math.abs(Math.sin(time / 900 + ph)); c.fillStyle = '#e8f0ff'; c.fillRect(x, y, s, s); } c.globalAlpha = 1;
    const mx = W * .76, my = horizon * .34, mr = 26 * k;
    glow(c, mx, my, mr * 6, 'rgba(188,220,255,ALPHA)', .22); fillCircle(c, mx, my, mr, '#e6edf2');
    for (let x = -20; x < W + 30; x += (20 + r() * 24) * k) drawPine(c, x, horizon + 8, (70 + r() * 90) * k, r() < .5 ? '#13223a' : '#172a44', false);
  }

  /* ====================== STAGE 1: PUSH-UP CONTEST ====================== */
  function pushStage() {
    const mine = beginStage();
    S.setLabels('Reps', 'Reps'); S.setBars(0, 0); S.setExtra('<span class="tag">Push-ups</span>');
    S.setControls('<div class="ctrl-row ctrl-pair"><button class="gbtn big" type="button" id="p-left">Left Arm</button><button class="gbtn primary big" type="button" id="p-right">Right Arm</button></div><div class="ctrl-hint">Alternate LEFT ARM and RIGHT ARM &middot; first to 12 wins</div>');
    const TARGET = 12, TIME = 16;
    let t = 0, pt = 0, reps = 0, bReps = 0, last = -1, lastB = 0, phase = 'go', phaseT = 0, pDip = 0, bDip = 0, shake = 0, flash = 0, done = false;
    const floats = [];
    function tap(side) {
      if (phase !== 'go' || active !== mine) return;
      if (side === last) { Sound.play('miss'); addF(floats, S.W * .5, S.H * .3, 'SAME ARM!', '#ff9b88', 22); return; }
      last = side; reps++; pDip = 1; Sound.play('thump');
      addF(floats, S.W * .28, S.H * .34, 'REP ' + reps, '#ffe08a', 21);
      S.setBars(reps / TARGET * 100, bReps / TARGET * 100);
      if (reps >= TARGET) end(true);
    }
    function end(win) { if (phase !== 'go') return; phase = win ? 'won' : 'bunny'; phaseT = 0; stats.reps = reps; Sound.play(win ? 'crowd' : 'boo'); addF(floats, S.W * .5, S.H * .30, win ? 'TWELVE! LEON WINS!' : 'TIME! BUNNY WINS!', win ? '#ffe08a' : '#ffb09a', 30); }
    function nextStage() {
      const txtWin = 'Leon hits twelve first. Bunny Man flops onto the grass, panting. "Push-ups are boring anyway. Let\'s make it interesting." He pulls a rope from his overalls and ties his ankle to Leon\'s. "Three-legged race. To the tree line. Go!"';
      const txtLose = 'Bunny Man pounds his chest and cackles. "Push-ups are boring anyway! Let\'s make it interesting." He pulls a rope from his overalls and ties his ankle to Leon\'s. "Three-legged race. To the tree line. Go!"';
      interlude({ kicker: 'Push-Up Contest', title: 'Double or Nothing', text: phase === 'won' ? txtWin : txtLose, cta: 'Tie the Knot' }, raceStage);
    }
    tapBind($('#p-left', S.ctrl), () => tap(0)); tapBind($('#p-right', S.ctrl), () => tap(1));
    cur = { down: e => { const k = e.key; if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); tap(0); } else if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault(); tap(1); } } };
    function update(dt) {
      if (active !== mine) return;
      t += dt; pt += dt; pDip = Math.max(0, pDip - dt * 5); bDip = Math.max(0, bDip - dt * 5); shake = Math.max(0, shake - dt * 40); flash = Math.max(0, flash - dt * 1.8);
      stepF(floats, dt);
      if (phase === 'go') {
        if (pt >= TIME) { end(false); return; }
        const nb = Math.min(TARGET - 1, Math.floor(pt / TIME * 11));
        if (nb !== bReps) { bReps = nb; bDip = 1; Sound.play('step'); }
        S.setBars(reps / TARGET * 100, bReps / TARGET * 100);
      } else {
        phaseT += dt;
        if (phaseT >= 1.05 && !done) { done = true; nextStage(); }
      }
    }
    function draw(time) {
      if (active !== mine) return;
      const L = groundLayout(), W = L.W, H = L.H, k = L.k, gy = L.groundY, horizon = H * .56;
      c.save(); if (shake > .2) c.translate(rnd(-shake, shake), rnd(-shake, shake) * .5);
      nightBg(W, H, k, horizon, time, 515);
      vgrad(c, -30, horizon, W + 60, H - horizon + 40, [[0, '#16261c'], [.3, '#101b15'], [1, '#070b08']]);
      c.strokeStyle = 'rgba(150,180,150,.18)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, horizon + .5); c.lineTo(W, horizon + .5); c.stroke();
      const r = rng(99);
      for (let i = 0; i < 40; i++) { const x = r() * W, y = horizon + r() * (gy - horizon), s = (.6 + r() * 2) * k; fillEllipse(c, x, y, s * 2.2, s, 0, 'rgba(170,166,140,.1)'); }
      drawPlank(W * .27, gy, k * 1.05, 'leon', pDip);
      drawPlank(W * .73, gy, k * 1.05, 'bunny', bDip);
      // count + timer
      const y0 = Math.max(82, H * .115);
      const bw = Math.min(W * .7, 430), bh = 16 * k, bx = W / 2 - bw / 2;
      fillRR(c, bx - 8, y0 - 8, bw + 16, bh + 16, 9, 'rgba(5,8,12,.78)', 'rgba(255,182,72,.36)', 1.5);
      fillRR(c, bx, y0, bw * clamp(1 - pt / TIME, 0, 1), bh, 5, 'rgba(255,182,72,.85)', null);
      txt(c, 'LEON  ' + reps, W * .27, y0 + 44 * k, '900 ' + clamp(30 * k, 22, 42) + 'px Barlow Condensed, sans-serif', '#ffe08a', 'center', 'rgba(5,8,12,.9)', 5);
      txt(c, 'BUNNY  ' + bReps, W * .73, y0 + 44 * k, '900 ' + clamp(30 * k, 22, 42) + 'px Barlow Condensed, sans-serif', '#ffb09a', 'center', 'rgba(5,8,12,.9)', 5);
      drawF(floats);
      if (flash > 0) { c.fillStyle = 'rgba(255,240,205,' + clamp(flash, 0, .5) + ')'; c.fillRect(-30, -30, W + 60, H + 60); }
      const vg = c.createRadialGradient(W / 2, H * .46, Math.min(W, H) * .3, W / 2, H * .5, Math.max(W, H) * .8); vg.addColorStop(0, 'rgba(2,4,8,0)'); vg.addColorStop(1, 'rgba(2,4,8,.66)'); c.fillStyle = vg; c.fillRect(-30, -30, W + 60, H + 60);
      c.restore();
    }
    S.loop(dt => { update(dt); draw(performance.now()); });
  }
  function drawPlank(x, gy, s, who, dip) {
    c.save(); c.translate(x, gy); c.scale(s * (who === 'bunny' ? -1 : 1), s);
    c.save(); c.scale(1, .26); fillEllipse(c, -6, 4, 84, 28, 0, 'rgba(0,0,0,.34)'); c.restore();
    const sy = -70 + dip * 30, hy = sy - 22, out = '#140c08', bunny = who === 'bunny';
    limb(c, -50, -30 + dip * 10, -78, -8, 15, bunny ? '#4f6a3f' : '#3b4654', out, 3.4);
    fillRR(c, -98, -17, 32, 15, 6, '#2a1c14', out, 3.2);
    limb(c, -50, -28 + dip * 10, 24, sy, 30, bunny ? '#5c6c48' : '#b9472f', out, 4);
    if (bunny) fillRR(c, -6, sy - 12, 26, 24, 6, '#d9caa8', out, 2.6);
    else { c.strokeStyle = 'rgba(30,14,10,.4)'; c.lineWidth = 2; for (let i = 0; i < 2; i++) { c.beginPath(); c.moveTo(-26 - i * 12, -46 + dip * 16); c.lineTo(-16 - i * 12, sy + 2); c.stroke(); } }
    limb(c, 22, sy + 2, 30, -4, 11, '#c99570', out, 3.2); limb(c, 38, sy + 2, 46, -4, 11, '#c99570', out, 3.2);
    fillCircle(c, 30, -3, 6, '#d3a27c', out, 2.6); fillCircle(c, 46, -3, 6, '#d3a27c', out, 2.6);
    if (bunny) {
      fillEllipse(c, 38, hy - 26, 8, 24, -.25, '#e9e0ce', out, 3.2); fillEllipse(c, 38, hy - 26, 3.8, 17, -.25, '#c89090', null);
      fillCircle(c, 42, hy, 19, '#e8dfcd', out, 3.8);
      fillEllipse(c, 50, hy - 2, 5, 6.4, .1, '#09090c'); fillEllipse(c, 38, hy - 2, 5, 6.4, -.1, '#09090c');
      c.strokeStyle = '#25141a'; c.lineWidth = 2.4; c.beginPath(); c.arc(44, hy + 8, 8, .2, Math.PI - .2); c.stroke();
    } else {
      fillCircle(c, 42, hy, 18, '#c08a62', out, 3.8);
      c.strokeStyle = '#2a1a10'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(48, hy - 4); c.lineTo(56, hy - 3); c.stroke();
      c.fillStyle = '#c22a22'; c.beginPath(); c.moveTo(28, hy - 10); c.quadraticCurveTo(18, hy - 16, 8, hy - 8); c.quadraticCurveTo(20, hy - 4, 28, hy - 4); c.closePath(); c.fill(); c.strokeStyle = out; c.lineWidth = 2.2; c.stroke();
      fillEllipse(c, 40, hy - 13, 19, 9, 0, '#343944', out, 3); fillRR(c, 52, hy - 16, 22, 7, 3, '#262a32', out, 2.4);
    }
    c.restore();
  }

  /* ====================== STAGE 2: THREE-LEGGED RACE ====================== */
  function raceStage() {
    const mine = beginStage();
    S.setLabels('Leon', 'Bunny'); S.setBars(0, 0); S.setExtra('<span class="tag">To the tree line</span>');
    S.setControls('<div class="ctrl-row ctrl-pair"><button class="gbtn big" type="button" id="r-left">Left Foot</button><button class="gbtn primary big" type="button" id="r-right">Right Foot</button></div><div class="ctrl-hint">Alternate LEFT FOOT and RIGHT FOOT &middot; do not step twice on the same foot</div>');
    const TIME = 17, TARGET = 100;
    let t = 0, pt = 0, prog = 0, last = -1, cyc = 0, hopPh = 0, phase = 'go', phaseT = 0, shake = 0, flash = 0, done = false, combo = 0;
    const floats = [];
    function tap(side) {
      if (phase !== 'go' || active !== mine) return;
      if (side === last) { prog = Math.max(0, prog - 2.2); combo = 0; shake = 7; Sound.play('stumble'); addF(floats, S.W * .4, S.H * .32, 'TRIP!', '#ff9b88', 21); return; }
      last = side; cyc += 1.15; hopPh = 1; combo++; prog = Math.min(TARGET, prog + 4.7 + (combo % 4 === 0 ? 1.4 : 0));
      Sound.play(combo % 4 === 0 ? 'chili' : 'tapGood');
      if (prog >= TARGET) end(true);
    }
    function end(win) { if (phase !== 'go') return; phase = win ? 'won' : 'bunny'; phaseT = 0; stats.race = win ? 'won' : 'lost'; Sound.play(win ? 'crowdBig' : 'boo'); addF(floats, S.W * .5, S.H * .30, win ? 'TREE LINE! LEON WINS!' : 'BUNNY WINS THE RACE!', win ? '#ffe08a' : '#ffb09a', 30); }
    function nextStage() {
      stop();
      interlude({ kicker: 'Catch Me If You Can', title: 'The Rabbit Bolts', text: 'At the tree line Bunny Man yanks the rope loose and spins around. "Good race, Leon! Now catch me if you can!" He is gone between the pines before Leon can grab him. Somewhere out in the dark, a sing-song voice: "Run, rabbit, rabbit, run..."', cta: 'Into the Woods' }, chaseStage);
    }
    tapBind($('#r-left', S.ctrl), () => tap(0)); tapBind($('#r-right', S.ctrl), () => tap(1));
    cur = { down: e => { const k = e.key; if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); tap(0); } else if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault(); tap(1); } } };
    function update(dt) {
      if (active !== mine) return;
      t += dt; pt += dt; hopPh = Math.max(0, hopPh - dt * 4); shake = Math.max(0, shake - dt * 40); flash = Math.max(0, flash - dt * 1.8);
      stepF(floats, dt);
      if (phase === 'go') {
        if (pt >= TIME) { end(false); return; }
        S.setBars(prog, clamp(pt / TIME * 100, 0, 100));
      } else {
        phaseT += dt;
        if (phaseT >= 1.05 && !done) { done = true; nextStage(); }
      }
    }
    function draw(time) {
      if (active !== mine) return;
      const L = groundLayout(), W = L.W, H = L.H, k = L.k, gy = L.groundY, horizon = H * .56;
      c.save(); if (shake > .2) c.translate(rnd(-shake, shake), rnd(-shake, shake) * .5);
      nightBg(W, H, k, horizon, time, 707);
      vgrad(c, -30, horizon, W + 60, H - horizon + 40, [[0, '#16261c'], [.3, '#101b15'], [1, '#070b08']]);
      // scrolling tree line + ground dashes
      const r = rng(313);
      for (let i = 0; i < 14; i++) { const bx = ((i * 96 + r() * 40 - prog * 7) % (W + 160) + W + 160) % (W + 160) - 80; drawPine(c, bx, horizon + 8 * k, (60 + r() * 70) * k, i % 2 ? '#13223a' : '#172a44', false); }
      for (let i = 0; i < 12; i++) { const dx = ((i * 110 - prog * 11) % (W + 140) + W + 140) % (W + 140) - 70; fillEllipse(c, dx, gy + 8 * k + (i % 3) * 6 * k, 26 * k, 6 * k, 0, 'rgba(150,146,120,.14)'); }
      // tree line finish posts
      const fx = W * .84;
      fillRR(c, fx - 4 * k, gy - 120 * k, 8 * k, 120 * k, 3, '#4a3628', '#150c08', 3);
      c.fillStyle = '#c8442e'; c.beginPath(); c.moveTo(fx + 4 * k, gy - 116 * k); c.lineTo(fx + 58 * k, gy - 102 * k); c.lineTo(fx + 4 * k, gy - 88 * k); c.closePath(); c.fill(); c.strokeStyle = '#150c08'; c.lineWidth = 3; c.stroke();
      txt(c, 'TREE LINE', fx - 30 * k, gy - 146 * k, '800 ' + clamp(17 * k, 13, 22) + 'px Barlow Condensed, sans-serif', '#ffe3ad', 'center', 'rgba(5,8,12,.9)', 4);
      // the tied pair
      const bProg = clamp(pt / TIME * 100, 0, 100);
      const pairX = W * .18 + (W * .5) * (prog / 100), hop = hopPh * 14 * k;
      const cycNow = cyc * 2.2;
      drawTinyRunner(pairX + 44 * k, gy, k * 1.06, 'bunny', cycNow + .5, hop);
      drawTinyRunner(pairX, gy, k * 1.06, 'leon', cycNow, hop);
      c.strokeStyle = '#d9c8a8'; c.lineWidth = 4.2 * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(pairX + 12 * k, gy - 9 * k - hop); c.quadraticCurveTo(pairX + 28 * k, gy - 2 * k - hop, pairX + 40 * k, gy - 9 * k - hop); c.stroke();
      // progress markers
      const y0 = Math.max(84, H * .115);
      txt(c, 'LEON ' + Math.round(prog) + '%', W * .27, y0, '900 ' + clamp(28 * k, 20, 38) + 'px Barlow Condensed, sans-serif', '#ffe08a', 'center', 'rgba(5,8,12,.9)', 5);
      txt(c, 'BUNNY ' + Math.round(Math.min(100, bProg)) + '%', W * .73, y0, '900 ' + clamp(28 * k, 20, 38) + 'px Barlow Condensed, sans-serif', '#ffb09a', 'center', 'rgba(5,8,12,.9)', 5);
      drawF(floats);
      if (flash > 0) { c.fillStyle = 'rgba(255,240,205,' + clamp(flash, 0, .5) + ')'; c.fillRect(-30, -30, W + 60, H + 60); }
      const vg = c.createRadialGradient(W / 2, H * .46, Math.min(W, H) * .3, W / 2, H * .5, Math.max(W, H) * .8); vg.addColorStop(0, 'rgba(2,4,8,0)'); vg.addColorStop(1, 'rgba(2,4,8,.66)'); c.fillStyle = vg; c.fillRect(-30, -30, W + 60, H + 60);
      c.restore();
    }
    S.loop(dt => { update(dt); draw(performance.now()); });
  }
  function drawTinyRunner(x, gy, s, who, cyc, hop) {
    c.save(); c.translate(x, gy - hop); c.scale(s, s);
    c.save(); c.scale(1, .3); fillEllipse(c, 0, hop / s + 4, 30, 10, 0, 'rgba(2,5,8,.5)'); c.restore();
    const bunny = who === 'bunny', out = '#140c08';
    const pants = bunny ? '#4f6a3f' : '#2b3a52', skin = bunny ? '#e8dfcd' : '#c08a62';
    const l1 = Math.sin(cyc) * 28, l2 = Math.sin(cyc + Math.PI) * 28, k1 = Math.max(0, Math.cos(cyc)) * 10, k2 = Math.max(0, Math.cos(cyc + Math.PI)) * 10;
    limb(c, 0, -52, l1, -24 - k1, 11, pants, out, 3.2); limb(c, l1, -24 - k1, l1 * 1.15, -4, 10, pants, out, 3); fillRR(c, l1 * 1.15 - 9, -11, 25, 11, 4, '#2c1c13', out, 3);
    limb(c, 0, -52, l2, -24 - k2, 11, pants, out, 3.2); limb(c, l2, -24 - k2, l2 * 1.15, -4, 10, pants, out, 3); fillRR(c, l2 * 1.15 - 9, -11, 25, 11, 4, '#2c1c13', out, 3);
    fillRR(c, -16, -98, 32, 50, 12, bunny ? '#5c6c48' : '#b9472f', out, 3.6);
    if (bunny) fillRR(c, -8, -92, 16, 40, 4, '#d9caa8', out, 2.4);
    const a1 = Math.sin(cyc + Math.PI) * 1.1, a2 = Math.sin(cyc) * 1.1;
    limb(c, -12, -90, -12 + Math.sin(a1) * 26, -70 + Math.cos(a1) * 14, 9, bunny ? '#d9caa8' : '#b9472f', out, 2.8);
    limb(c, 12, -90, 12 + Math.sin(a2) * 26, -70 + Math.cos(a2) * 14, 9, bunny ? '#d9caa8' : '#b9472f', out, 2.8);
    if (bunny) {
      c.save(); c.translate(-4, -136); c.rotate(-.2); fillEllipse(c, 0, -22, 8, 24, 0, '#e9e0ce', out, 3.2); fillEllipse(c, 0, -21, 3.8, 16, 0, '#c89090'); c.restore();
      c.save(); c.translate(10, -136); c.rotate(.16); fillEllipse(c, 0, -22, 8, 24, 0, '#e9e0ce', out, 3.2); fillEllipse(c, 0, -21, 3.8, 16, 0, '#c89090'); c.restore();
      fillCircle(c, 2, -114, 16, '#e8dfcd', out, 3.6);
      fillEllipse(c, 8, -116, 4.4, 5.6, .1, '#09090c'); fillEllipse(c, -4, -116, 3.8, 5.2, -.1, '#09090c');
      c.strokeStyle = '#25141a'; c.lineWidth = 2.2; c.beginPath(); c.arc(4, -108, 7, .2, Math.PI - .2); c.stroke();
    } else {
      fillCircle(c, 2, -114, 15, skin, out, 3.6);
      fillEllipse(c, 9, -116, 2.6, 3.6, 0, '#17110d'); c.strokeStyle = '#2a1a10'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(5, -121); c.lineTo(12, -120); c.stroke();
      c.strokeStyle = '#5a2c22'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(7, -107); c.lineTo(13, -107.5); c.stroke();
      c.fillStyle = '#c22a22'; c.beginPath(); c.moveTo(-10, -120); c.quadraticCurveTo(-24, -124, -34, -114); c.quadraticCurveTo(-22, -110, -10, -112); c.closePath(); c.fill(); c.strokeStyle = out; c.lineWidth = 2.2; c.stroke();
      fillEllipse(c, 0, -125, 17, 9, 0, '#343944', out, 3.2); fillRR(c, -26, -128, 24, 7, 3, '#262a32', out, 2.4);
    }
    c.restore();
  }

  /* ====================== STAGE 3: THE CHASE (woods mini-game) ====================== */
  function chaseStage() {
    stop(); active++;
    S.setLabels('Battery', 'Lead');
    MiniGames._chase(S, (won, st) => {
      if (!won) { finishGame(S, false, null); return; }
      stats.chase = st || [];
      stop();
      interlude({ kicker: 'Catch Me If You Can', title: 'One More Game', text: 'Leon grabs the rabbit by the overalls. Bunny Man laughs, out of breath. "Okay! Okay! You\'re fast. So let\'s play something where speed doesn\'t matter." He pulls two wired headsets out of his overalls and points at a blanket on the ground. "Virtual reality. One match each. Winner takes the mask."', cta: 'Put on the Headset' }, vrDropStage);
    }).start();
  }

  /* ====================== STAGE 4: DROP INTO THE SIMULATION ====================== */
  function vrDropStage() {
    const mine = beginStage();
    S.setControls('<div class="ctrl-row ctrl-single"><button class="gbtn primary big" type="button" id="vr-go">Drop In <span class="kb">Space</span></button></div><div class="ctrl-hint">Both players are under. The simulation is loading.</div>');
    S.setLabels('Synced', 'Synced'); S.setBars(100, 100); S.setExtra('<span class="tag">Virtual reality</span>');
    let t = 0, done = false;
    const go = () => { if (done || active !== mine) return; done = true; Sound.play('click'); sfStage(); };
    tapBind($('#vr-go', S.ctrl), go);
    cur = { down: e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); go(); } }, tap: go };
    function update(dt) { if (active !== mine) return; t += dt; if (t >= 4.2 && !done) go(); }
    function draw(time) {
      if (active !== mine) return;
      const W = S.W, H = S.H, k = clamp(Math.min(W / 820, H / 700), .55, 1.05);
      c.save();
      // dim shed
      vgrad(c, 0, 0, W, H, [[0, '#070c16'], [.5, '#0d1a2a'], [1, '#05070c']]);
      const gl = (Math.sin(time / 300) > 0 ? 1 : .72);
      glow(c, W * .24, H * .34, Math.min(W, H) * .5, 'rgba(60,150,255,ALPHA)', .16 * gl); glow(c, W * .76, H * .34, Math.min(W, H) * .5, 'rgba(255,90,90,ALPHA)', .14 * gl);
      // floor
      vgrad(c, 0, H * .62, W, H * .38, [[0, '#0c1119'], [1, '#03050a']]);
      // two tables
      const ty = H * .47, tw = W * .36, th = 20 * k;
      fillRR(c, W * .06, ty, tw, th, 5, '#3a3229', '#0b0806', 3.4); fillRR(c, W * .94 - tw, ty, tw, th, 5, '#3a3229', '#0b0806', 3.4);
      fillRR(c, W * .09, ty + th, 12 * k, H * .17, 3, '#2a241d', '#0b0806', 3); fillRR(c, W * .06 + tw - 12 * k, ty + th, 12 * k, H * .17, 3, '#2a241d', '#0b0806', 3);
      fillRR(c, W * .91 - tw, ty + th, 12 * k, H * .17, 3, '#2a241d', '#0b0806', 3); fillRR(c, W * .94 - tw + tw - 12 * k, ty + th, 12 * k, H * .17, 3, '#2a241d', '#0b0806', 3);
      // bodies lying on tables
      drawLying(W * .24, ty + 2 * k, k, 'leon', time); drawLying(W * .76, ty + 2 * k, k, 'bunny', time);
      // visors + cables
      drawVisor(W * .24 - 6 * k, ty - 38 * k, k, '#22e6ff'); drawVisor(W * .76 + 6 * k, ty - 38 * k, k, '#ff5d6a');
      c.strokeStyle = '#1b2c44'; c.lineWidth = 3.4 * k; c.beginPath(); c.moveTo(W * .24, ty - 4 * k); c.quadraticCurveTo(W * .3, H * .7, W * .5, H * .68); c.quadraticCurveTo(W * .7, H * .7, W * .76, ty - 4 * k); c.stroke();
      // console box
      fillRR(c, W * .44, H * .66, W * .12, H * .07, 6, '#131c2c', '#0a0f18', 3); glow(c, W * .5, H * .695, 46 * k, 'rgba(60,220,255,ALPHA)', .5 * gl); fillCircle(c, W * .5, H * .695, 5 * k, gl > .8 ? '#9df3ff' : '#3a8ba0');
      // scanline glitch
      for (let i = 0; i < 7; i++) { const yy = ((time / 9 + i * 137) % (H + 80)) - 40; c.fillStyle = 'rgba(150,230,255,' + (.04 + .04 * Math.sin(time / 120 + i)).toFixed(3) + ')'; c.fillRect(0, yy, W, 2 + (i % 3)); }
      // titles
      txt(c, 'IN-SIMULATION', W / 2, H * .135, '800 ' + clamp(W * .04, 14, 24) + 'px Barlow Condensed, sans-serif', 'rgba(160,236,255,.9)', 'center', null, 0);
      txt(c, 'THEY ARE BOTH OUT COLD', W / 2, H * .175, '400 ' + clamp(W * .048, 18, 30) + 'px Rye, Georgia, serif', '#f1e6d2', 'center', 'rgba(2,3,5,.9)', 6);
      if (Math.sin(time / 420) > -.3) txt(c, 'LOADING: ROUND ONE', W / 2, H * .56, '900 ' + clamp(W * .044, 18, 30) + 'px Barlow Condensed, sans-serif', '#ffe3ad', 'center', 'rgba(5,8,12,.92)', 6);
      const vg = c.createRadialGradient(W / 2, H * .46, Math.min(W, H) * .3, W / 2, H * .5, Math.max(W, H) * .8); vg.addColorStop(0, 'rgba(2,4,8,0)'); vg.addColorStop(1, 'rgba(2,4,8,.72)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
      c.restore();
    }
    S.loop(dt => { update(dt); draw(performance.now()); });
  }
  function drawLying(x, y, k, who, time) {
    c.save(); c.translate(x, y); c.scale(k, k);
    const bunny = who === 'bunny';
    c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(0, 0, 110, 14, 0, 0, TAU); c.fill();
    // legs + torso (lying on back, head to the right)
    fillRR(c, -104, -30, 78, 26, 10, bunny ? '#4f6a3f' : '#2b3a52', '#0a0806', 3.4);
    fillRR(c, -35, -38, 110, 42, 16, bunny ? '#5c6c48' : '#b9472f', '#0a0806', 3.6);
    if (bunny) fillRR(c, -8, -34, 46, 15, 5, '#d9caa8', '#0a0806', 2.4);
    // arms at sides
    limb(c, -22, -12, 46, 4, 13, bunny ? '#d9caa8' : '#b9472f', '#0a0806', 3.2); fillCircle(c, 52, 5, 8, '#c99570', '#0a0806', 2.8);
    // sleeping tools belt
    fillRR(c, 74, -36, 20, 38, 8, bunny ? '#d9caa8' : '#cdd3d6', '#0a0806', 3);
    // head to the right
    fillCircle(c, 92, -16, 19, bunny ? '#e8dfcd' : '#c08a62', '#0a0806', 3.6);
    if (bunny) { fillEllipse(c, 82, -40, 8, 22, -.7, '#e9e0ce', '#0a0806', 3); fillEllipse(c, 96, -44, 8, 22, -.2, '#e9e0ce', '#0a0806', 3); }
    else { fillEllipse(c, 92, -28, 19, 9, 0, '#343944', '#0a0806', 3); }
    c.restore();
  }
  function drawVisor(x, y, k, glowCol) {
    c.save(); c.translate(x, y); c.scale(k, k);
    fillRR(c, -30, -16, 60, 24, 9, '#20242c', '#07090c', 3.4);
    fillRR(c, -24, -13, 48, 12, 5, glowCol, '#07090c', 2); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-18, -11, 22, 3);
    c.strokeStyle = '#111418'; c.lineWidth = 4; c.beginPath(); c.moveTo(-30, -6); c.lineTo(30, -6); c.stroke();
    glow(c, 0, -6, 46, 'rgba(80,220,255,ALPHA)', .34);
    c.restore();
  }

  /* ====================== STAGE 5: STREET FIGHTER (ONE MATCH) ====================== */
  function sfStage() {
    const mine = beginStage();
    S.setLabels('Health', 'Health'); S.setExtra('<span class="tag">Street Brawler</span>');
    S.setControls('<div class="ctrl-row ctrl-three"><button class="gbtn" type="button" id="s-block">Block</button><button class="gbtn primary big" type="button" id="s-punch">Punch</button><button class="gbtn" type="button" id="s-kick">Kick</button></div><div class="ctrl-hint">PUNCH interrupts &middot; he catches KICK mid-wind-up and reads repeats &middot; BLOCK the purple wind-up</div>');
    let t = 0, hpP = 100, hpB = 100, timeLeft = 60, over = false, won = false, overT = 0, ko = 0;
    let bState = 'idle', bT = 0, bNext = 1.5, bType = 'punch', bDmg = 12, bArmored = false, bArmorNext = false, lastAtk = '';
    let pState = 'idle', pT = 0, pCD = 0, blockT = 0, shake = 0, flash = 0, msg = '', msgT = 0, hitStop = 0;
    let floats = [];
    function say(text) { msg = text; msgT = .85; }
    function resetSF() {
      t = 0; hpP = 100; hpB = 100; timeLeft = 60; over = false; won = false; overT = 0; ko = 0; bState = 'idle'; bT = 0; bNext = 1.6; bArmored = false; bArmorNext = false; lastAtk = ''; pState = 'idle'; pT = 0; pCD = 0; blockT = 0; shake = 0; flash = 0; msg = ''; msgT = 0; hitStop = 0; floats = [];
      S.setBars(100, 100); S.setExtra('<span class="tag">Street Brawler</span>');
    }
    function pPunch() { if (over || pCD > 0 || pState === 'hurt' || active !== mine) return; pState = 'punch'; pT = 0; pCD = .34; Sound.play('tapGood'); resolveHit(9, false); }
    function pKick() { if (over || pCD > 0 || pState === 'hurt' || active !== mine) return; pState = 'kick'; pT = 0; pCD = .9; Sound.play('whoosh'); resolveHit(15, true); }
    function pBlock() { if (over || pCD > 0 || pState === 'hurt' || active !== mine) return; blockT = .5; pState = 'block'; pT = 0; pCD = .24; Sound.play('block'); }
    function resolveHit(dmg, isKick) {
      if (bState === 'ko') return;
      const repeat = (isKick ? 'kick' : 'punch') === lastAtk;
      lastAtk = isKick ? 'kick' : 'punch';
      const L = groundLayout(), W = L.W, H = L.H;
      if (bState === 'wind' && isKick) {
        // He catches a kick thrown into his wind-up: no damage, no interrupt,
        // and Leon is left open. Kick-spam walks straight into the strike.
        say('KICK CAUGHT! BLOCK!'); addF(floats, W * .64, H * .4, 'CAUGHT', '#ffb09a', 20); Sound.play('block'); pCD = Math.max(pCD, .55);
      } else if (bState === 'wind' && bArmored) {
        // The wind-up after an interrupt cannot be interrupted again.
        const chip = Math.ceil(dmg / 2); hpB = Math.max(0, hpB - chip);
        say('HE POWERS THROUGH! -' + chip); addF(floats, W * .68, H * .36, '-' + chip, '#ffd88a', 22); Sound.play('strikeHit'); shake = 6;
      } else if (bState === 'wind') {
        hpB = Math.max(0, hpB - dmg); bState = 'hurt'; bT = .55; bNext = rnd(.6, 1.0); bArmorNext = true;
        say('INTERRUPTED! -' + dmg); addF(floats, W * .68, H * .36, '-' + dmg, '#ffe08a', 26); Sound.play('strikeHit'); shake = 9; flash = .2; pState = 'idle'; pCD = Math.min(pCD, .26);
      } else if (Math.random() < .5 + (repeat ? .35 : 0)) {
        say(repeat ? 'HE READ IT!' : 'BLOCKED!'); Sound.play('block'); bNext = Math.min(bNext, .45); addF(floats, W * .64, H * .4, 'BLOCK', '#ffd27a', 18);
      } else {
        if (bState === 'hurt') dmg = Math.ceil(dmg / 2); /* no juggling a hurt rabbit for full damage */
        hpB = Math.max(0, hpB - dmg); bState = 'hurt'; bT = isKick ? .44 : .26;
        say(isKick ? 'KICK! -' + dmg : 'PUNCH! -' + dmg); addF(floats, W * .68, H * .36, '-' + dmg, isKick ? '#fff0b8' : '#ffd88a', isKick ? 28 : 22); Sound.play('strikeHit'); shake = 7; flash = .16;
      }
      S.setBars(hpP, hpB);
      if (hpB <= 0) { over = true; won = true; overT = 0; bState = 'ko'; pState = 'idle'; ko = 0; Sound.play('crowdBig'); }
    }
    function afterWin() { stop(); stats.sfTries++; gtaIntro(); }
    function update(dt) {
      if (active !== mine) return;
      t += dt; msgT = Math.max(0, msgT - dt); shake = Math.max(0, shake - dt * 46); flash = Math.max(0, flash - dt * 1.8); stepF(floats, dt);
      if (over) {
        overT += dt; ko += dt;
        if (won) { if (overT >= 1.6) afterWin(); }
        else if (overT >= 2.0) { stats.sfTries++; resetSF(); S.toast('REMATCH!', 1100); }
        return;
      }
      timeLeft = Math.max(0, timeLeft - dt);
      pCD = Math.max(0, pCD - dt); blockT = Math.max(0, blockT - dt); pT += dt; bT += dt;
      if (pState !== 'idle' && pState !== 'hurt' && pT > .34) pState = 'idle';
      if (pState === 'hurt' && pT > .46) pState = 'idle';
      if (bState === 'idle') {
        bNext -= dt;
        if (bNext <= 0) { bState = 'wind'; bT = 0; bArmored = bArmorNext; bArmorNext = false; bType = pick(['punch', 'kick']); bDmg = bType === 'kick' ? 15 : 11; say(bArmored ? 'BUNNY WINDS UP — BLOCK!' : 'BUNNY WINDS UP!'); Sound.play('whoosh'); }
      } else if (bState === 'wind') {
        const windDur = hpB < 45 ? .56 : .76;
        if (bT >= windDur) {
          bT = 0; const wasArmored = bArmored; bArmored = false;
          if (blockT > 0) { hpP = Math.max(0, hpP - 2); bState = 'hurt'; bT = .62; bArmorNext = false; say('BLOCKED!'); Sound.play('block'); flash = .1; pState = 'idle'; pCD = Math.min(pCD, .2); }
          else { hpP = Math.max(0, hpP - bDmg); bState = 'strike'; pState = 'hurt'; pT = 0; pCD = Math.max(pCD, .32); if (wasArmored) bArmorNext = true; say('OUCH! -' + bDmg); addF(floats, S.W * .34, S.H * .38, '-' + bDmg, '#ff9b88', 24); Sound.play('hurt'); shake = 13; flash = .26; }
          S.setBars(hpP, hpB);
          if (hpP <= 0) { over = true; won = false; overT = 0; pState = 'ko'; ko = 0; Sound.play('boo'); }
        }
      } else if (bState === 'hurt' || bState === 'strike') {
        const dur = bState === 'strike' ? .34 : .5;
        if (bT >= dur) { bState = 'idle'; bT = 0; bNext = hpB < 40 ? rnd(.55, .95) : rnd(.85, 1.3); }
      }
      if (!over && timeLeft <= 0) { over = true; won = hpP > hpB; overT = 0; if (hpP <= hpB) pState = 'ko'; else bState = 'ko'; }
      const tag = 'Time ' + fmtTime(timeLeft);
      S.setExtra('<span class="tag">Street Brawler &middot; ' + tag + '</span>');
    }
    function draw(time) {
      if (active !== mine) return;
      const L = groundLayout(), W = L.W, H = L.H, k = L.k, gy = H - L.ctrlH - 18 * k;
      const fs = clamp(Math.min(W / 560, H / 880) * 1.3, .72, 1.35);
      c.save(); if (shake > .3) c.translate(rnd(-shake, shake), rnd(-shake, shake) * .5);
      // arcade sunset stage
      vgrad(c, 0, 0, W, H, [[0, '#1a0b34'], [.32, '#5b1d5a'], [.55, '#c43a55'], [.72, '#ff8a4a'], [1, '#1a0f12']]);
      const sx = W * .5, sy = gy - 210 * k, sr = Math.min(W, H) * .17;
      glow(c, sx, sy, sr * 2.6, 'rgba(255,190,90,ALPHA)', .5); fillCircle(c, sx, sy, sr, '#ffd27f'); fillCircle(c, sx, sy, sr * .85, '#ffb050');
      c.save(); c.beginPath(); c.arc(sx, sy, sr * .85, 0, TAU); c.clip(); for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(190,70,80,' + (.1 + i * .03) + ')'; c.fillRect(sx - sr, sy + sr * .05 + i * sr * .15, sr * 2, sr * .07); } c.restore();
      // skyline
      const r = rng(808);
      for (let x = -10; x < W + 20;) { const bw = (26 + r() * 44) * k, bh = (40 + r() * 110) * k; fillRR(c, x, gy - 132 * k - bh, bw, bh + 10, 2, r() < .5 ? '#2a1738' : '#22122e', null); c.fillStyle = 'rgba(255,214,130,.5)'; for (let wy = gy - 124 * k - bh + 12 * k; wy < gy - 140 * k; wy += 22 * k) for (let wx = x + 6 * k; wx < x + bw - 8 * k; wx += 13 * k) if (r() < .45) c.fillRect(wx, wy, 5 * k, 8 * k); x += bw + 4 * k; }
      // crowd silhouettes
      for (let i = 0; i < 22; i++) { const x = (i + .5) / 22 * W + rnd(-8, 8), hh = (20 + r() * 22) * k, bob = Math.sin(time / 240 + i * 1.7) * 3 * k; fillCircle(c, x, gy - 118 * k - hh + bob, 8 * k, '#140b18'); fillRR(c, x - 11 * k, gy - 112 * k - hh + bob, 22 * k, 26 * k, 8 * k, '#140b18', null); }
      // dojo floor
      vgrad(c, 0, gy - 128 * k, W, H - gy + 128 * k, [[0, '#3a2030'], [.15, '#2a1722'], [1, '#120a10']]);
      c.strokeStyle = 'rgba(255,170,110,.22)'; c.lineWidth = 3 * k; c.beginPath(); c.moveTo(0, gy - 128 * k); c.lineTo(W, gy - 128 * k); c.stroke();
      c.strokeStyle = 'rgba(255,170,110,.08)'; c.lineWidth = 2 * k; for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(W * i / 8, gy - 128 * k); c.lineTo(W * (i - .5) / 8 + (i - 4) * W * .03, H); c.stroke(); }
      // fighters
      const poseB = bState === 'strike' ? 'strike' : bState, poseL = pState;
      const bobL = poseL === 'idle' ? Math.sin(time / 260) * 3 * k : 0, bobB = poseB === 'idle' ? Math.sin(time / 240 + 1) * 3 * k : 0;
      drawFighter(W * .34, gy + bobL, fs * k * 1.28, false, poseL, time);
      if (bState === 'wind') glow(c, W * .66, gy - 100 * k, bArmored ? 150 * k : 110 * k, bArmored ? 'rgba(190,90,255,ALPHA)' : 'rgba(255,90,70,ALPHA)', .3 + .15 * Math.sin(time / 60));
      drawFighter(W * .66, gy + bobB, fs * k * 1.28, true, poseB, time);
      if (blockT > 0) { c.strokeStyle = 'rgba(120,220,255,.75)'; c.lineWidth = 5 * k; c.beginPath(); c.arc(W * .34 + 40 * k, gy - 105 * k, 62 * k, -Math.PI * .42, Math.PI * .42); c.stroke(); }
      // arcade HUD
      const hy = Math.max(76, H * .1), bw = Math.min(W * .34, 310), bh = 16 * k;
      const lx = W * .06, rx = W * .94 - bw;
      fillRR(c, lx - 4, hy - 4, bw + 8, bh + 8, 6, 'rgba(5,8,12,.82)', 'rgba(255,182,72,.5)', 1.6);
      fillRR(c, rx - 4, hy - 4, bw + 8, bh + 8, 6, 'rgba(5,8,12,.82)', 'rgba(255,110,90,.5)', 1.6);
      fillRR(c, lx, hy, bw * clamp(hpP / 100, 0, 1), bh, 4, hpP > 35 ? 'rgba(120,220,120,.92)' : 'rgba(255,110,80,.95)', null);
      fillRR(c, rx + bw * (1 - clamp(hpB / 100, 0, 1)), hy, bw * clamp(hpB / 100, 0, 1), bh, 4, 'rgba(255,196,64,.95)', null);
      txt(c, 'LEON', lx, hy + bh + 14 * k, '900 ' + clamp(15 * k + 2, 12, 20) + 'px Barlow Condensed, sans-serif', '#ffe8c2', 'left', 'rgba(5,8,12,.9)', 4);
      txt(c, 'BUNNY MAN', rx + bw, hy + bh + 14 * k, '900 ' + clamp(15 * k + 2, 12, 20) + 'px Barlow Condensed, sans-serif', '#ffd0b8', 'right', 'rgba(5,8,12,.9)', 4);
      txt(c, fmtTime(timeLeft), W / 2, hy + bh * .5, '900 ' + clamp(20 * k + 2, 16, 28) + 'px Barlow Condensed, sans-serif', '#fff0c8', 'center', 'rgba(5,8,12,.9)', 4);
      if (msgT > 0 && msg) txt(c, msg, W / 2, H * .30, '900 ' + clamp(W * .046, 20, 36) + 'px Barlow Condensed, sans-serif', /OUCH/.test(msg) ? '#ff9b88' : '#ffe3ad', 'center', 'rgba(5,8,12,.92)', 6);
      drawF(floats);
      if (over) {
        const a = clamp(overT / .4, 0, 1);
        txt(c, won ? 'K.O.!' : 'K.O.!', W / 2, H * .40, '400 ' + clamp(W * .16, 54, 110) + 'px Rye, Georgia, serif', won ? '#ffe3ad' : '#ff9b88', 'center', 'rgba(5,8,12,.92)', 8);
        if (overT > .7) txt(c, won ? 'LEON TAKES THE MATCH' : 'ROUND LOST \u2014 INSERT COIN', W / 2, H * .50, '900 ' + clamp(W * .04, 17, 28) + 'px Barlow Condensed, sans-serif', '#ffe8c2', 'center', 'rgba(5,8,12,.92)', 5);
        if (a > 0 && !won) { c.fillStyle = 'rgba(4,6,10,' + (a * .3).toFixed(3) + ')'; c.fillRect(0, 0, W, H); }
      }
      if (flash > 0) { c.fillStyle = 'rgba(255,240,205,' + clamp(flash, 0, .5) + ')'; c.fillRect(0, 0, W, H); }
      const vg = c.createRadialGradient(W / 2, H * .46, Math.min(W, H) * .32, W / 2, H * .5, Math.max(W, H) * .8); vg.addColorStop(0, 'rgba(2,4,8,0)'); vg.addColorStop(1, 'rgba(2,4,8,.6)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
      c.restore();
    }
    tapBind($('#s-punch', S.ctrl), pPunch); tapBind($('#s-kick', S.ctrl), pKick); tapBind($('#s-block', S.ctrl), pBlock);
    cur = { down: e => { const k = e.key; if (k === 'Enter' || k === 'z' || k === 'Z') { e.preventDefault(); pPunch(); } else if (k === 'x' || k === 'X') { e.preventDefault(); pKick(); } else if (k === ' ' || k === 'ArrowDown' || k === 's' || k === 'S') { e.preventDefault(); pBlock(); } } };
    resetSF();
    S.loop(dt => { update(dt); draw(performance.now()); });
  }
  function drawFighter(x, gy, s, bunny, pose, tf) {
    c.save(); c.translate(x, gy); c.scale(s * (bunny ? -1 : 1), s);
    const out = '#140c08';
    const shirt = bunny ? '#e7d9b9' : '#cdd3d6', pants = bunny ? '#4f6a3f' : '#2b3a52', skin = bunny ? '#e8dfcd' : '#c08a62';
    const crouch = pose === 'block' ? 14 : 0;
    c.save(); c.scale(1, .3); fillEllipse(c, 0, 4, 48, 13, 0, 'rgba(0,0,0,.4)'); c.restore();
    if (pose === 'ko') c.rotate(-1.35);
    if (pose === 'hurt') c.rotate(-.18);
    c.translate(0, crouch);
    let f1 = -26, f2 = 24;
    if (pose === 'kick') f1 = 66;
    limb(c, 0, -78, f1 * .55, -40, 17, pants, out, 3.6); limb(c, f1 * .55, -40, f1, -4, 15, pants, out, 3.4); fillRR(c, f1 - 10, -12, 29, 12, 5, '#2c1c13', out, 3);
    limb(c, 0, -78, f2 * .55, -40, 17, pants, out, 3.6); limb(c, f2 * .55, -40, f2, -4, 15, pants, out, 3.4); fillRR(c, f2 - 10, -12, 29, 12, 5, '#2c1c13', out, 3);
    fillRR(c, -22, -142, 46, 68, 16, bunny ? '#5c6c48' : shirt, out, 4);
    if (bunny) { fillRR(c, -14, -136, 16, 58, 6, shirt, out, 2.6); fillRR(c, 8, -136, 16, 58, 6, shirt, out, 2.6); fillRR(c, -12, -112, 26, 38, 6, '#5c6c48', out, 2.6); c.fillStyle = '#f0cf7a'; c.beginPath(); c.arc(-9, -114, 3, 0, TAU); c.fill(); c.beginPath(); c.arc(10, -114, 3, 0, TAU); c.fill(); }
    else { fillRR(c, -22, -140, 12, 62, 6, '#8a4a2c', out, 2.6); fillRR(c, 10, -140, 12, 62, 6, '#8a4a2c', out, 2.6); fillRR(c, -16, -144, 34, 13, 6, '#c22a22', out, 2.6); }
    const armCol = bunny ? shirt : skin;
    if (pose === 'punch' || pose === 'strike') { limb(c, 14, -128, 52, -122, 15, armCol, out, 3.4); limb(c, 52, -122, 84, -122, 13, skin, out, 3.2); fillCircle(c, 90, -122, 10, bunny ? '#f5eddc' : skin, out, 3.2); }
    else if (pose === 'block') { limb(c, 12, -128, 34, -108, 15, skin, out, 3.4); limb(c, 34, -108, 48, -140, 13, skin, out, 3.2); limb(c, 8, -116, 30, -98, 14, skin, out, 3.4); limb(c, 30, -98, 44, -128, 12, skin, out, 3.2); }
    else if (pose === 'wind') { limb(c, -10, -128, -36, -140 + Math.sin(tf / 30) * 4, 15, armCol, out, 3.4); limb(c, -36, -140, -48, -158, 13, skin, out, 3.2); fillCircle(c, -52, -162, 11, bunny ? '#f5eddc' : skin, out, 3.2); }
    else if (pose === 'hurt') { limb(c, 10, -128, 28, -150, 15, armCol, out, 3.4); limb(c, 28, -150, 46, -142, 13, skin, out, 3.2); limb(c, -8, -120, -26, -100, 14, armCol, out, 3.4); }
    else if (pose !== 'ko') { limb(c, 12, -128, 34, -108, 15, armCol, out, 3.4); limb(c, 34, -108, 44, -128, 13, skin, out, 3.2); fillCircle(c, 46, -130, 9, bunny ? '#f5eddc' : skin, out, 3); limb(c, -10, -124, -24, -106, 14, armCol, out, 3.2); }
    if (bunny) {
      c.save(); c.translate(-2, -168); c.rotate(-.15 + Math.sin(tf / 200) * .06); fillEllipse(c, 0, -24, 9, 27, 0, '#f0e7d6', out, 3.4); fillEllipse(c, 0, -23, 4.2, 18, 0, '#d59a96'); c.restore();
      c.save(); c.translate(14, -168); c.rotate(.18 - Math.sin(tf / 200) * .06); fillEllipse(c, 0, -24, 9, 27, 0, '#f0e7d6', out, 3.4); fillEllipse(c, 0, -23, 4.2, 18, 0, '#d59a96'); c.restore();
      fillCircle(c, 6, -166, 20, '#f5eddc', out, 3.8);
      fillEllipse(c, 15, -168, 5, 7, .1, '#09090c'); fillEllipse(c, 0, -168, 5, 7, -.1, '#09090c');
      c.fillStyle = '#3a2a24'; c.beginPath(); c.moveTo(4, -162); c.lineTo(13, -162); c.lineTo(8.5, -158); c.closePath(); c.fill();
      c.strokeStyle = '#25141a'; c.lineWidth = 2.4; c.beginPath(); c.arc(8, -155, 9, .2, Math.PI - .2); c.stroke();
    } else {
      fillCircle(c, 4, -164, 19, skin, out, 3.8);
      fillEllipse(c, 14, -166, 3, 4.4, 0, '#17110d'); c.strokeStyle = '#2a1a10'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(8, -172); c.lineTo(18, -170); c.stroke(); c.beginPath(); c.moveTo(12, -157); c.lineTo(19, -158); c.stroke();
      fillRR(c, -16, -178, 40, 11, 5, '#c22a22', out, 3); bezLimb(c, -14, -172, -34, -168, -44, -156, -58, -160, 7, '#c22a22', out, 2.4);
      fillEllipse(c, 0, -184, 20, 10, 0, '#343944', out, 3.2); fillRR(c, -36, -187, 34, 9, 4, '#262a32', out, 2.8);
    }
    c.restore();
  }

  /* ====================== STAGE 6: OLD-SCHOOL TOP-DOWN CAR CHASE ====================== */
  function gtaIntro() {
    stop();
    interlude({ kicker: 'Drop-In Two', title: 'OLD SCHOOL', text: 'The fighters flicker. The whole world reloads: top-down, blocky, a little bit illegal. Bunny Man is already in a purple car with three duffel bags of Leon\'s money. "Old-school rules, Leon! Catch me, bump me three times, take your bags back. And mind the cops."', cta: 'Load Game', arcade: true }, gtaStage);
  }
  function gtaStage() {
    const mine = beginStage();
    const RX = [90, 310, 530, 750, 970], RY = [90, 310, 530, 750, 970], WORLD_W = 1060, WORLD_H = 1060;
    const WPS = [{ x: 970, y: 750 }, { x: 970, y: 90 }, { x: 90, y: 90 }, { x: 90, y: 970 }, { x: 310, y: 970 }, { x: 310, y: 750 }];
    const CORNERS = [{ x: 90, y: 90 }, { x: 970, y: 90 }, { x: 90, y: 970 }, { x: 970, y: 970 }];
    const buildings = [];
    (function () { const r = rng(7331), cols = ['#7a3b34', '#4b5a6a', '#8a6a3f', '#5c4a6e', '#3f5b52', '#7a5a44']; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) buildings.push({ x: RX[i] + 46, y: RY[j] + 46, w: 128, h: 128, col: cols[Math.floor(r() * cols.length)], ac: r() < .5 }); })();
    S.setLabels('Stars', 'Bags'); S.setExtra('<span class="tag">Wanted</span>');
    S.setControls('<div class="ctrl-row ctrl-three"><button class="gbtn" type="button" id="g-left" aria-label="Steer left">Left <span class="kb">A</span></button><button class="gbtn primary big" type="button" id="g-brake" aria-label="Brake">Brake <span class="kb">S</span></button><button class="gbtn" type="button" id="g-right" aria-label="Steer right">Right <span class="kb">D</span></button></div><div class="ctrl-hint">Your car drives itself &middot; steer LEFT / RIGHT &middot; BRAKE to tighten a turn</div>');
    let px, py, pa, keyDir = 0, brake = false; const ptrDir = new Map();
    let bunny, cops, bags, stars, invuln, ramCD, timeLeft, over, won, overT, t, shake, flash, floats, done;
    function resetGta() {
      px = 530; py = 750; pa = 0; keyDir = 0; brake = false; ptrDir.clear();
      bunny = { x: 970, y: 750, a: -Math.PI / 2, wp: 1, boost: 0 }; cops = []; bags = 3; stars = 3; invuln = 0; ramCD = 0; timeLeft = 80; over = false; won = false; overT = 0; t = 0; shake = 0; flash = 0; floats = []; done = false;
      S.setBars(100, 100); S.setExtra('<span class="tag">Bags left 3 &middot; Wanted 3</span>');
    }
    function currentSteer() { if (keyDir) return keyDir; let d = 0; for (const v of ptrDir.values()) d += v; return clamp(d, -1, 1); }
    function hitsBuilding(x, y) { for (const b of buildings) if (x + 14 > b.x && x - 14 < b.x + b.w && y + 14 > b.y && y - 14 < b.y + b.h) return true; return false; }
    function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; }
    function updateHud() { S.setBars(stars / 3 * 100, bags / 3 * 100); S.setExtra('<span class="tag">Bags left ' + bags + ' &middot; Wanted ' + stars + '</span>'); }
    function onWin() { stop(); stats.gtaTries++; quitInterlude(); }
    function update(dt) {
      if (active !== mine) return;
      t += dt; shake = Math.max(0, shake - dt * 46); flash = Math.max(0, flash - dt * 1.8); stepF(floats, dt);
      if (over) {
        overT += dt;
        if (overT >= (won ? 1.6 : 1.9)) { if (won) { if (!done) { done = true; onWin(); } } else { stats.gtaTries++; resetGta(); S.toast('RELOADING... TRY AGAIN', 1200); } }
        return;
      }
      timeLeft = Math.max(0, timeLeft - dt); invuln = Math.max(0, invuln - dt); ramCD = Math.max(0, ramCD - dt); bunny.boost = Math.max(0, bunny.boost - dt);
      const steer = currentSteer(), spd = brake ? 55 : 174;
      pa += steer * 3.0 * dt * (brake ? .85 : 1);
      const nx = px + Math.cos(pa) * spd * dt, ny = py + Math.sin(pa) * spd * dt;
      if (!hitsBuilding(nx, ny)) { px = nx; py = ny; }
      else if (!hitsBuilding(nx, py)) { px = nx; shake = 6; }
      else if (!hitsBuilding(px, ny)) { py = ny; shake = 6; }
      else { shake = 9; }
      px = clamp(px, 22, WORLD_W - 22); py = clamp(py, 22, WORLD_H - 22);
      // Bunny Man drives the loop
      const wp = WPS[bunny.wp], tgt = Math.atan2(wp.y - bunny.y, wp.x - bunny.x), diff = angDiff(tgt, bunny.a);
      bunny.a += clamp(diff, -2.9 * dt, 2.9 * dt);
      const bSpd = bunny.boost > 0 ? 196 : 132, slow = Math.abs(angDiff(tgt, bunny.a)) > .5 ? .5 : 1;
      bunny.x += Math.cos(bunny.a) * bSpd * slow * dt; bunny.y += Math.sin(bunny.a) * bSpd * slow * dt;
      if (Math.hypot(wp.x - bunny.x, wp.y - bunny.y) < 26) bunny.wp = (bunny.wp + 1) % WPS.length;
      // cops
      for (const cp of cops) {
        const tt = Math.atan2(py - cp.y, px - cp.x); cp.a += clamp(angDiff(tt, cp.a), -2.2 * dt, 2.2 * dt);
        const cs = 112, cx2 = cp.x + Math.cos(cp.a) * cs * dt, cy2 = cp.y + Math.sin(cp.a) * cs * dt;
        if (!hitsBuilding(cx2, cy2)) { cp.x = cx2; cp.y = cy2; }
        else if (!hitsBuilding(cx2, cp.y)) cp.x = cx2;
        else if (!hitsBuilding(cp.x, cy2)) cp.y = cy2;
        else cp.a += dt * 2.4;
      }
      // ram Bunny
      if (ramCD <= 0 && bags > 0 && Math.hypot(bunny.x - px, bunny.y - py) < 36) {
        bags--; ramCD = 1.6; invuln = Math.max(invuln, .8); bunny.boost = 1.25; flash = .24; shake = 14;
        Sound.play('strikeHit'); Sound.play('crowd');
        addF(floats, px, py - 44, bags > 0 ? 'BAG GRABBED! ' + bags + ' LEFT' : 'LAST BAG!', '#ffe08a', 24);
        if (cops.length < 3) { let best = CORNERS[0], bd = -1; for (const cr of CORNERS) { const d = Math.hypot(cr.x - px, cr.y - py); if (d > bd) { bd = d; best = cr; } } cops.push({ x: best.x, y: best.y, a: 0 }); }
        updateHud();
        if (bags <= 0) { over = true; won = true; overT = 0; Sound.play('crowdBig'); }
      }
      // cop bust
      if (!over && invuln <= 0) {
        for (const cp of cops) {
          if (Math.hypot(cp.x - px, cp.y - py) < 29) {
            stars--; invuln = 1.6; flash = .34; shake = 15; Sound.play('hurt');
            addF(floats, px, py - 44, stars > 0 ? 'BUSTED! ' + stars + ' STARS LEFT' : 'BUSTED!', '#ff9b88', 24);
            updateHud();
            if (stars <= 0) { over = true; won = false; overT = 0; Sound.play('boo'); }
            break;
          }
        }
      }
      if (!over && timeLeft <= 0) { over = true; won = false; overT = 0; }
      if (!over) S.setExtra('<span class="tag">Bags left ' + bags + ' &middot; Wanted ' + stars + ' &middot; ' + fmtTime(timeLeft) + '</span>');
    }
    function carTop(x, y, a, body, trim, cop, time) {
      c.save(); c.translate(x, y); c.rotate(a);
      c.fillStyle = 'rgba(0,0,0,.35)'; fillRR(c, -22, -12, 46, 27, 8, 'rgba(0,0,0,.35)', null);
      fillRR(c, -23, -14, 13, 8, 3, '#0e0d0c', null); fillRR(c, -23, 6, 13, 8, 3, '#0e0d0c', null); fillRR(c, 11, -14, 13, 8, 3, '#0e0d0c', null); fillRR(c, 11, 6, 13, 8, 3, '#0e0d0c', null);
      fillRR(c, -22, -11, 44, 22, 7, body, '#07090c', 2.6);
      if (cop) { fillRR(c, -6, -11, 13, 22, 2, '#e8ecf2', null); fillRR(c, 8, -11, 6, 22, 2, '#e8ecf2', null); }
      fillRR(c, -8, -9, 16, 18, 4, '#20262f', '#07090c', 1.8); fillRR(c, -12, -8, 6, 16, 2, trim, '#07090c', 1.4);
      fillRR(c, 17, -7, 4, 5, 2, '#ffe9a8', null); fillRR(c, 17, 2, 4, 5, 2, '#ffe9a8', null);
      fillRR(c, -22, -7, 3, 5, 1, '#ff5a4a', null); fillRR(c, -22, 2, 3, 5, 1, '#ff5a4a', null);
      if (cop) { const fl = Math.sin(time / 90) > 0; glow(c, -2, 0, 26, fl ? 'rgba(255,60,60,ALPHA)' : 'rgba(70,130,255,ALPHA)', .7); fillRR(c, -5, -3, 10, 6, 2, fl ? '#ff5a5a' : '#5a8aff', null); }
      c.restore();
    }
    function draw(time) {
      if (active !== mine) return;
      const L = groundLayout(), W = L.W, H = L.H, ctrlH = L.ctrlH;
      const z = clamp(Math.min(W / 640, H / 900), .52, .92), visW = W / z, visH = H / z;
      const camX = WORLD_W > visW ? clamp(px - visW / 2, 0, WORLD_W - visW) : (WORLD_W - visW) / 2;
      const camY = WORLD_H > visH ? clamp(py - visH / 2, 0, WORLD_H - visH) : (WORLD_H - visH) / 2;
      c.save(); if (shake > .3) c.translate(rnd(-shake, shake), rnd(-shake, shake) * .5);
      // outside world
      c.fillStyle = '#0c1310'; c.fillRect(-40, -40, W + 80, H + 80);
      c.save(); c.scale(z, z); c.translate(-camX, -camY);
      c.fillStyle = '#1c2a22'; c.fillRect(0, 0, WORLD_W, WORLD_H);
      // roads
      c.fillStyle = '#34373e';
      for (const x of RX) c.fillRect(x - 46, 0, 92, WORLD_H);
      for (const y of RY) c.fillRect(0, y - 46, WORLD_W, 92);
      c.strokeStyle = 'rgba(210,206,190,.35)'; c.lineWidth = 2.4;
      for (const x of RX) { c.beginPath(); c.moveTo(x - 44, 0); c.lineTo(x - 44, WORLD_H); c.moveTo(x + 44, 0); c.lineTo(x + 44, WORLD_H); c.stroke(); }
      for (const y of RY) { c.beginPath(); c.moveTo(0, y - 44); c.lineTo(WORLD_W, y - 44); c.moveTo(0, y + 44); c.lineTo(WORLD_W, y + 44); c.stroke(); }
      c.strokeStyle = '#d9b24a'; c.lineWidth = 3; c.setLineDash([20, 18]);
      for (const x of RX) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, WORLD_H); c.stroke(); }
      for (const y of RY) { c.beginPath(); c.moveTo(0, y); c.lineTo(WORLD_W, y); c.stroke(); }
      c.setLineDash([]);
      // buildings
      for (const b of buildings) {
        fillRR(c, b.x + 5, b.y + 6, b.w, b.h, 4, 'rgba(0,0,0,.35)', null);
        fillRR(c, b.x, b.y, b.w, b.h, 4, b.col, '#0a0c10', 3);
        fillRR(c, b.x + 10, b.y + 10, b.w - 20, b.h - 20, 3, 'rgba(255,255,255,.07)', 'rgba(0,0,0,.3)', 2);
        if (b.ac) { fillRR(c, b.x + 22, b.y + 22, 26, 20, 3, '#b9b3a4', '#0a0c10', 2); c.fillStyle = '#4a463e'; for (let i = 0; i < 3; i++) c.fillRect(b.x + 26, b.y + 26 + i * 5, 18, 2); }
        fillRR(c, b.x + b.w - 44, b.y + b.h - 40, 24, 24, 3, '#2a2c33', '#0a0c10', 2);
      }
      // aim arrow on Bunny
      const bpulse = .5 + .5 * Math.sin(time / 150);
      glow(c, bunny.x, bunny.y, 46, 'rgba(255,190,80,ALPHA)', .35 + .2 * bpulse);
      c.save(); c.translate(bunny.x, bunny.y); c.rotate(bunny.a); c.fillStyle = '#ffd27a'; c.beginPath(); c.moveTo(26, 0); c.lineTo(12, -8); c.lineTo(12, 8); c.closePath(); c.fill(); c.strokeStyle = '#120b06'; c.lineWidth = 2; c.stroke(); c.restore();
      carTop(bunny.x, bunny.y, bunny.a, '#6a3fb0', '#2a1a3a', false, time);
      for (const cp of cops) carTop(cp.x, cp.y, cp.a, '#1b1f2a', '#111520', true, time);
      const blink = invuln > 0 && Math.floor(t * 18) % 2 === 0;
      if (!blink) carTop(px, py, pa, '#c7352b', '#e8e0d2', false, time);
      for (const f of floats) { const u = f.life / f.max; c.globalAlpha = Math.max(0, 1 - u * u); txt(c, f.text, f.x, f.y - u * 40, '900 ' + (f.size / z * .9) + 'px Barlow Condensed, sans-serif', f.col, 'center', 'rgba(5,8,12,.92)', 6); } c.globalAlpha = 1;
      c.restore();
      // compass to Bunny Man
      const bx = (bunny.x - camX) * z, by = (bunny.y - camY) * z;
      const off = bx < 20 || bx > W - 20 || by < 66 || by > H - ctrlH - 20;
      const hcx = W / 2, hcy = Math.max(96, H * .15);
      const ang = Math.atan2(bunny.y - py, bunny.x - px);
      c.save(); c.translate(hcx, hcy); c.rotate(ang);
      glow(c, 0, 0, 40, 'rgba(255,190,80,ALPHA)', .35); fillCircle(c, 0, 0, 20, 'rgba(8,12,18,.82)', 'rgba(255,182,72,.6)', 1.6);
      c.fillStyle = '#ffd27a'; c.beginPath(); c.moveTo(13, 0); c.lineTo(-6, -8); c.lineTo(-2, 0); c.lineTo(-6, 8); c.closePath(); c.fill(); c.strokeStyle = '#120b06'; c.lineWidth = 1.8; c.stroke();
      c.restore();
      txt(c, 'BUNNY ' + Math.round(Math.hypot(bunny.x - px, bunny.y - py) / 4) + ' YD', hcx, hcy + 30, '800 ' + clamp(W * .026, 12, 17) + 'px Barlow Condensed, sans-serif', '#ffe3ad', 'center', 'rgba(5,8,12,.9)', 4);
      if (off) { const sx2 = clamp(bx, 24, W - 24), sy2 = clamp(by, 70, H - ctrlH - 24); glow(c, sx2, sy2, 34, 'rgba(255,170,70,ALPHA)', .5); }
      if (over) {
        txt(c, won ? 'BAGS RECOVERED!' : 'BUSTED!', W / 2, H * .40, '900 ' + clamp(W * .12, 42, 88) + 'px Barlow Condensed, sans-serif', won ? '#ffe3ad' : '#ff9b88', 'center', 'rgba(5,8,12,.94)', 8);
        if (overT > .7) txt(c, won ? 'BUNNY MAN SPINS OUT' : 'RELOADING...', W / 2, H * .47, '800 ' + clamp(W * .036, 16, 26) + 'px Barlow Condensed, sans-serif', '#ffe8c2', 'center', 'rgba(5,8,12,.92)', 5);
        c.fillStyle = 'rgba(4,6,10,' + clamp(overT / .5, 0, .35).toFixed(3) + ')'; c.fillRect(0, 0, W, H);
      }
      if (flash > 0) { c.fillStyle = 'rgba(255,240,205,' + clamp(flash, 0, .45) + ')'; c.fillRect(0, 0, W, H); }
      const vg = c.createRadialGradient(W / 2, H * .48, Math.min(W, H) * .34, W / 2, H * .5, Math.max(W, H) * .82); vg.addColorStop(0, 'rgba(2,4,8,0)'); vg.addColorStop(1, 'rgba(2,4,8,.58)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
      c.restore();
    }
    const lBtn = $('#g-left', S.ctrl), rBtn = $('#g-right', S.ctrl), bBtn = $('#g-brake', S.ctrl);
    const hold = (el, d) => {
      el.addEventListener('pointerdown', e => { if (e.button && e.button !== 0) return; e.preventDefault(); ptrDir.set(e.pointerId, d); el.classList.add('is-down'); try { el.setPointerCapture(e.pointerId); } catch (err) { } });
      const rel = e => { if (ptrDir.has(e.pointerId)) { ptrDir.delete(e.pointerId); el.classList.remove('is-down'); } };
      el.addEventListener('pointerup', rel); el.addEventListener('pointercancel', rel); el.addEventListener('lostpointercapture', rel);
    };
    hold(lBtn, -1); hold(rBtn, 1);
    const bDown = e => { if (e.button && e.button !== 0) return; e.preventDefault(); brake = true; bBtn.classList.add('is-down'); try { bBtn.setPointerCapture(e.pointerId); } catch (err) { } };
    const bUp = e => { brake = false; bBtn.classList.remove('is-down'); };
    bBtn.addEventListener('pointerdown', bDown); bBtn.addEventListener('pointerup', bUp); bBtn.addEventListener('pointercancel', bUp); bBtn.addEventListener('lostpointercapture', bUp);
    S.on(window, 'blur', () => { ptrDir.clear(); keyDir = 0; brake = false; lBtn.classList.remove('is-down'); rBtn.classList.remove('is-down'); bBtn.classList.remove('is-down'); });
    cur = { down: e => { const k = e.key; if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); keyDir = -1; } else if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault(); keyDir = 1; } else if (k === 'ArrowDown' || k === 's' || k === 'S' || k === ' ') { e.preventDefault(); brake = true; } }, up: e => { const k = e.key; if ((k === 'ArrowLeft' || k === 'a' || k === 'A') && keyDir === -1) keyDir = 0; else if ((k === 'ArrowRight' || k === 'd' || k === 'D') && keyDir === 1) keyDir = 0; else if (k === 'ArrowDown' || k === 's' || k === 'S' || k === ' ') brake = false; } };
    resetGta();
    S.loop(dt => { update(dt); draw(performance.now()); });
  }
  function quitInterlude() {
    interlude({ kicker: 'Virtual Reality', title: '"I QUIT."', text: 'The cars freeze. Bunny Man sits up and pulls the visor off his face. "I quit. You win. The mask is yours. I\'m done." Leon stares at him. "You\'re quitting?" "I quit," Bunny Man says again, and he is smiling. Then the room begins to flicker. Slow. White. Like a TV turning off in a dream.', cta: 'Wake Up' }, wakeStage);
  }

  /* ====================== STAGE 7: WAKE UP IN THE TENT ====================== */
  function wakeStage() {
    const mine = beginStage();
    S.setControls(''); S.setLabels('Awake', 'Awake'); S.setBars(0, 0); S.setExtra('<span class="tag">Summer camp</span>');
    let wt = 0, line = 0, done = false;
    const LINES = [
      { k: 'The screen goes white', t: 'The world flickers. White. Slow. Then: canvas. A lantern. Bug spray and Doritos. A sleeping bag.' },
      { k: 'Summer camp', t: 'A teenager sits up in the dark. The white rabbit mask lies on the tent floor beside him, where he dropped it.' },
      { k: 'Bunny Man, age 15', t: '"I beat him... I made him quit... I was the champion of everything..."' },
      { k: 'Leon, age 15', t: '"You were dreaming again, man. You woke the whole tent."' },
      { k: 'Clyde, age 15', t: '"It was a game, bro. Go to bed."' },
      { k: 'Marcus, age 15', t: '"Go to bed, man."' },
      { k: 'The narrator', t: 'Silly rabbit.' }
    ];
    function nextLine() {
      if (done || active !== mine) return;
      if (line >= LINES.length - 1) { done = true; Sound.play('click'); finishGame(S, true, statsList()); return; }
      line++; Sound.play('page'); renderLine();
    }
    function renderLine() {
      const ln = LINES[line];
      S.dom.innerHTML = '<div class="fin-dialog"><div class="fin-dialog-in"><div class="fin-dialog-kicker">' + ln.k + '</div><p class="fin-dialog-text">' + ln.t + '</p><button class="btn primary" type="button" id="fin-go">' + (line >= LINES.length - 1 ? 'Good night' : 'Next') + '</button></div></div>';
      const b = $('#fin-go', S.dom);
      if (b) b.addEventListener('click', nextLine);
    }
    cur = { tap: nextLine, down: e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (document.activeElement && document.activeElement.id === 'fin-go') return; nextLine(); } } };
    renderLine();
    function update(dt) { if (active !== mine) return; wt += dt; }
    function draw(time) {
      if (active !== mine) return;
      const L = groundLayout(), W = L.W, H = L.H, k = L.k;
      const floorY = H * .66;
      c.save();
      // tent interior
      vgrad(c, 0, 0, W, H, [[0, '#262a24'], [.45, '#3b3930'], [.72, '#2e2a20'], [1, '#17130e']]);
      c.strokeStyle = 'rgba(12,11,8,.5)'; c.lineWidth = 3; for (let i = 1; i < 7; i++) { c.beginPath(); c.moveTo(W * i / 7, 0); c.quadraticCurveTo(W * (i / 7) + 14, H * .42, W * (i / 7) - 8, H * .74); c.stroke(); }
      // dark doorway/zip
      c.beginPath(); c.moveTo(W * .46, H * .14); c.lineTo(W * .54, H * .14); c.lineTo(W * .58, floorY - 10); c.lineTo(W * .42, floorY - 10); c.closePath(); c.fillStyle = '#16221a'; c.fill(); c.strokeStyle = 'rgba(10,10,8,.8)'; c.lineWidth = 3; c.stroke();
      // tent floor
      c.save(); c.beginPath(); c.ellipse(W * .5, floorY + 18 * k, W * .64, H * .2, 0, 0, TAU); c.fillStyle = '#4a4535'; c.fill(); c.strokeStyle = 'rgba(14,12,8,.7)'; c.lineWidth = 3; c.stroke(); c.restore();
      // lantern
      const lx = W * .5, ly = H * .12;
      c.strokeStyle = '#11100d'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(lx, 0); c.lineTo(lx, ly - 20 * k); c.stroke();
      glow(c, lx, ly + 10 * k, 250 * k, 'rgba(255,196,96,ALPHA)', .5 + .04 * Math.sin(time / 300));
      fillRR(c, lx - 14 * k, ly - 18 * k, 28 * k, 38 * k, 9 * k, '#d9ad5a', '#1a130c', 3); fillRR(c, lx - 8 * k, ly - 11 * k, 16 * k, 24 * k, 5 * k, '#fff0b8', null);
      // sleeping bags + boys
      const s = k * 1.06;
      fillEllipse(c, W * .17, floorY + 26 * s, 88 * s, 36 * s, 0, '#3f5a45', '#12100c', 3.6);
      fillEllipse(c, W * .83, floorY + 26 * s, 88 * s, 36 * s, 0, '#5e4a2c', '#12100c', 3.6);
      fillEllipse(c, W * .64, floorY + 28 * s, 80 * s, 33 * s, 0, '#5a3f5e', '#12100c', 3.6);
      fillEllipse(c, W * .40, floorY + 28 * s, 84 * s, 34 * s, 0, '#3d5a7a', '#12100c', 3.6);
      drawTeen(W * .17, floorY, s, 'marcus', time);
      drawTeen(W * .83, floorY, s, 'clyde', time);
      drawTeen(W * .64, floorY, s, 'leon', time);
      drawTeen(W * .40, floorY, s, 'bunny', time);
      // the dropped mask on the tent floor
      c.save(); c.translate(W * .515, floorY + 34 * s); c.rotate(.28);
      fillEllipse(c, 30, 0, 22 * s, 12 * s, -.25, '#e9e0ce', '#140c08', 3.2); fillEllipse(c, 46, -4, 19 * s, 8 * s, -.25, '#e9e0ce', '#140c08', 3.2);
      fillEllipse(c, 6, 0, 20 * s, 28 * s, 0, '#f0e7d6', '#140c08', 3.6);
      fillEllipse(c, 0, -4, 5 * s, 7 * s, -.1, '#0a0605'); fillEllipse(c, 14, 0, 5 * s, 7 * s, .1, '#0a0605');
      c.strokeStyle = '#4a3a2e'; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(7, -22 * s); c.lineTo(10, -10 * s); c.lineTo(5, -2 * s); c.stroke();
      c.restore();
      // slow white flashes out of the simulation
      if (wt < 2.8) { const f = clamp(1 - wt / 2.8, 0, 1), pulse = .55 + .45 * Math.max(0, Math.sin(wt * 6.2)); c.fillStyle = 'rgba(250,247,238,' + clamp(f * pulse, 0, 1).toFixed(3) + ')'; c.fillRect(0, 0, W, H); }
      const vg = c.createRadialGradient(W / 2, H * .44, Math.min(W, H) * .3, W / 2, H * .5, Math.max(W, H) * .82); vg.addColorStop(0, 'rgba(2,3,5,0)'); vg.addColorStop(1, 'rgba(2,3,5,.66)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
      c.restore();
    }
    S.loop(dt => { update(dt); draw(performance.now()); });
  }
  function drawTeen(x, gy, s, who, time) {
    c.save(); c.translate(x, gy); c.scale(s, s);
    const out = '#140c08';
    const col = who === 'bunny' ? { shirt: '#c9a25c', skin: '#e3b48d', hair: '#5a3a24' } : who === 'leon' ? { shirt: '#cdd3d6', skin: '#a87048', hair: '#2a1c14' } : who === 'clyde' ? { shirt: '#5c6b43', skin: '#d6a98a', hair: '#8a4a2c' } : { shirt: '#b9472f', skin: '#7a4a2f', hair: '#17110f' };
    fillRR(c, -30, -66, 60, 74, 22, col.shirt, out, 4);
    if (who === 'bunny') fillRR(c, -8, -62, 16, 62, 5, '#e7d9b9', out, 2.6);
    if (who === 'leon') { fillRR(c, -30, -66, 13, 62, 7, '#8a4a2c', out, 2.6); fillRR(c, 17, -66, 13, 62, 7, '#8a4a2c', out, 2.6); fillRR(c, -16, -70, 32, 12, 5, '#c22a22', out, 2.6); }
    const hy = -92 + (who === 'bunny' ? Math.sin(time / 500) * 1.5 : 0);
    fillCircle(c, 0, hy, 22, col.skin, out, 4);
    if (who === 'bunny') { c.fillStyle = col.hair; c.beginPath(); c.arc(0, hy - 4, 23, Math.PI * 1.02, Math.PI * 1.98); c.lineTo(17, hy - 10); c.lineTo(10, hy - 20); c.lineTo(2, hy - 12); c.lineTo(-6, hy - 22); c.lineTo(-13, hy - 12); c.lineTo(-20, hy - 18); c.closePath(); c.fill(); c.strokeStyle = out; c.lineWidth = 3; c.stroke(); }
    else if (who === 'leon') { fillEllipse(c, 0, hy - 15, 24, 12, 0, '#343944', out, 3.4); fillRR(c, -44, hy - 18, 40, 10, 5, '#262a32', out, 3); }
    else { c.fillStyle = col.hair; c.beginPath(); c.arc(0, hy - 3, 23, Math.PI, TAU); c.closePath(); c.fill(); c.strokeStyle = out; c.lineWidth = 3; c.stroke(); if (who === 'clyde') { c.strokeStyle = '#3a2515'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-12, hy + 13); c.lineTo(12, hy + 13); c.stroke(); } }
    const look = who === 'bunny' ? 0 : who === 'leon' ? -5 : who === 'clyde' ? -6 : -7;
    const blink = ((time / 1000 + who.length * .7) % 3.4) < .14;
    if (!blink) { fillCircle(c, -8 + look, hy + 1, 3, '#17110d'); fillCircle(c, 8 + look, hy + 1, 3, '#17110d'); }
    else { c.strokeStyle = '#17110d'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-12 + look, hy + 1); c.lineTo(-5 + look, hy + 1); c.moveTo(5 + look, hy + 1); c.lineTo(12 + look, hy + 1); c.stroke(); }
    if (who === 'bunny') { c.fillStyle = '#6f2a22'; c.beginPath(); c.ellipse(0, hy + 11, 6, 4.5, 0, 0, TAU); c.fill(); c.strokeStyle = out; c.lineWidth = 2; c.stroke(); c.strokeStyle = '#2a1a10'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-9, hy - 8); c.lineTo(-3, hy - 10); c.moveTo(3, hy - 10); c.lineTo(9, hy - 8); c.stroke(); }
    else { c.strokeStyle = '#5a2c22'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-5 + look, hy + 11); c.lineTo(5 + look, hy + 11); c.stroke(); }
    if (who === 'marcus') { limb(c, 16, -40, 44, -30, 13, col.skin, out, 3.4); fillRR(c, 40, -42, 26, 14, 5, '#d9c08a', out, 3); fillRR(c, 64, -46, 8, 22, 3, '#ffe6a8', out, 2.6); glow(c, 84, -35, 84, 'rgba(255,230,160,ALPHA)', .4); }
    if (who === 'bunny') { c.fillStyle = '#2a1a10'; c.beginPath(); c.ellipse(0, hy + 13, 5.5, 3.6, 0, 0, TAU); c.fill(); }
    c.restore();
  }
  function statsList() {
    const out = [];
    out.push('Push-ups: ' + stats.reps);
    out.push(stats.race === 'won' ? 'Three-legged race: won' : 'Three-legged race: lost');
    out.push('Chase: caught him');
    out.push('Street fighter: won' + (stats.sfTries ? ' (' + stats.sfTries + ' rematch' + (stats.sfTries > 1 ? 'es' : '') + ')' : ''));
    out.push('Car chase: 3 bags' + (stats.gtaTries ? ' (' + stats.gtaTries + ' reload' + (stats.gtaTries > 1 ? 's' : '') + ')' : ''));
    return out;
  }

  function start() {
    S.setLabels('Reps', 'Reps'); S.setBars(0, 0);
    interlude({ kicker: 'Chapter VI &middot; The Last Match', title: 'Push-Up Contest', text: 'Leon finds Bunny Man at the tree line, doing push-ups on a flat rock. "Push-ups," Bunny Man says. "First one to quit buys the other a tank of gas."', cta: 'Get Down and Give Me Twelve' }, pushStage);
  }
  return { start };
};

/* ==========================================================================
   BOOT & GLOBAL WIRING
   ========================================================================== */
(function bootApp() {
  const on = (sel, ev, fn) => { const el = $(sel); if (el) el.addEventListener(ev, fn); };

  // top bar
  on('#tb-back', 'click', goBack);
  on('#tb-brand', 'click', () => {
    Sound.play('click');
    if (App.screen === 'game') quitGame();
    stopStory();
    showTitle();
  });
  on('#tb-case', 'click', () => { if (App.screen === 'chapters') openCase('chapters'); });
  on('#tb-sound', 'click', () => { Sound.unlock(); Sound.setMuted(!save.muted); if (!save.muted) Sound.play('click'); });
  $('#tb-sound').classList.toggle('muted', !!save.muted);

  // title
  on('#btn-continue', 'click', titleContinue);
  on('#btn-chapters', 'click', () => { Sound.play('click'); showScreen('chapters'); });
  on('#btn-case-title', 'click', () => openCase('title'));

  // story
  on('#story-card', 'click', () => { if (App.screen === 'story') nextStoryBeat(); });
  on('#story-next', 'click', e => { e.stopPropagation(); if (App.screen === 'story') nextStoryBeat(); });

  // ending
  on('#screen-ending', 'click', e => {
    if (App.screen !== 'ending' || !App.endingActive) return;
    if (e.target.closest('button') || e.target.closest('#ending-final')) return;
    if (Ending.finalShown) return;
    Ending.next();
  });
  on('#ending-title', 'click', e => { e.stopPropagation(); Sound.play('click'); showTitle(); });
  on('#ending-case', 'click', e => { e.stopPropagation(); openCase('ending'); });
  on('#ending-replay', 'click', e => { e.stopPropagation(); Sound.play('click'); Ending.stop(); App.endingActive = false; showScreen('chapters'); Music.start('title'); });

  // game brief + result
  on('#brief-start', 'click', () => { if (App.game && !App.game.started) startRoundGame(); });
  on('#brief-quit', 'click', () => { Sound.play('click'); quitGame(); showScreen('chapters'); Music.start('title'); });
  on('#result-primary', 'click', () => {
    const p = App.pending; if (!p) return;
    App.pending = null; Sound.play('click');
    $('#game-result').classList.add('hidden');
    if (p.won) {
      completeChapter(p.idx);
      if (p.idx === 5) Ending.play();
      else startStory(p.idx, 'post');
    } else launchGame(p.idx);
  });
  on('#result-secondary', 'click', () => {
    const p = App.pending; if (!p) return;
    App.pending = null; Sound.play('click');
    $('#game-result').classList.add('hidden');
    if (p.won) launchGame(p.idx);
    else { showScreen('chapters'); Music.start('title'); }
  });

  // global keys for story / ending
  window.addEventListener('keydown', e => {
    if (e.repeat) return;
    const k = e.key;
    const onBtn = document.activeElement && document.activeElement.tagName === 'BUTTON';
    if (App.screen === 'story') {
      if (k === 'Escape') { goBack(); return; }
      if (k === ' ' || k === 'Enter' || k === 'ArrowRight') {
        if (onBtn && (k === ' ' || k === 'Enter')) return;
        e.preventDefault(); nextStoryBeat();
      }
    } else if (App.screen === 'ending' && App.endingActive) {
      if (k === ' ' || k === 'Enter' || k === 'ArrowRight') {
        if (onBtn && (k === ' ' || k === 'Enter')) return;
        if (Ending.finalShown) return;
        e.preventDefault(); Ending.next();
      }
    }
  });

  window.addEventListener('resize', () => { try { TitleFx.resize(); } catch (e) { } });

  showTitle();
})();

