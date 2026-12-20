/* ALI'S OFF-GRID — The Silly Rabbit Job · game data */
(function () {
  'use strict';

  var SPEAKERS = {
    narr:  { name: '', img: null },
    ali:   { name: 'Ali', img: '/img/sun-n-fun/ali.jpg' },
    bunny: { name: 'Bunny Man', img: '/img/sun-n-fun/bunny-man.jpg' },
    leon:  { name: 'Leon', img: '/img/sun-n-fun/leon.jpg' },
    clyde: { name: 'Clyde', img: '/img/sun-n-fun/clyde.jpg' },
    april: { name: 'April', img: '/img/sun-n-fun/april.jpg' },
    courtney: { name: 'Courtney', img: '/img/sun-n-fun/courtney.jpg' },
    marcus: { name: 'Marcus', img: '/img/sun-n-fun/marcus.jpg' }
  };

  /* Build menu. Costs: s = scrap, w = water. */
  var BUILD = [
    { id: 'camper', name: 'Camper', icon: 'camper', cost: { s: 20, w: 0 }, hp: 95,
      desc: '+1 camper. Finds +1 scrap every 8 seconds.' },
    { id: 'dog', name: 'Watchdog', icon: 'dog', cost: { s: 22, w: 0 }, hp: 60,
      desc: 'A good dog on a 170px leash. Bites nearby creeps.' },
    { id: 'lantern', name: 'Lantern Tower', icon: 'lantern', cost: { s: 28, w: 5 }, hp: 70,
      desc: 'String lights and a slingshot. Shoots creeps within 190px.' },
    { id: 'wall', name: 'Scrap Wall', icon: 'wall', cost: { s: 8, w: 0 }, hp: 120,
      desc: 'Blocks the path. Creeps have to chew through it.' },
    { id: 'solar', name: 'Solar Rig', icon: 'solar', cost: { s: 26, w: 0 }, hp: 65,
      desc: 'Off-grid juice. Finds +1 scrap every 5 seconds.' },
    { id: 'trough', name: 'Water Trough', icon: 'trough', cost: { s: 16, w: 6 }, hp: 80,
      desc: '+3 corral space. +20% water. Dogs within 160px bite 25% harder.' }
  ];

  /* Creep types. atk = seconds between hits. */
  var CREEP = {
    peeper:  { name: 'Porch Peeper',  hp: 22, speed: 40, dmg: 4,  atk: 1.00, r: 12 },
    weirdo:  { name: 'Backroad Weirdo', hp: 40, speed: 34, dmg: 6, atk: 1.00, r: 13 },
    lurker:  { name: 'Mud Lurker',     hp: 32, speed: 54, dmg: 5, atk: 0.85, r: 12 },
    scrapper:{ name: 'Junk Scrapper',  hp: 74, speed: 26, dmg: 8, atk: 1.15, r: 15 },
    long:    { name: 'The Long Weirdo', hp: 560, speed: 23, dmg: 18, atk: 1.35, r: 24, boss: true }
  };

  /* Where creeps come from. */
  var LANES = {
    road:  { name: 'the road',  x: 46,  y: 390 },
    woods: { name: 'the woods', x: 560, y: 78 },
    creek: { name: 'the creek', x: 610, y: 802 }
  };

  var DIFFS = {
    cozy:   { label: 'Cozy',   hp: 0.78, dmg: 0.72, startBonus: 15, blurb: 'Smaller waves. Extra starting scrap.' },
    normal: { label: 'Normal', hp: 1.00, dmg: 1.00, startBonus: 0,  blurb: 'The camp as written.' },
    hard:   { label: 'Hard',   hp: 1.28, dmg: 1.15, startBonus: 0,  blurb: 'Bigger, meaner creeps. No mercy.' }
  };

  var START = { supplies: 55, water: 10, packCap: 55, buffaloCap: 4, hqHp: 100 };
  var STIPEND = { s: 28, w: 6 };
  var HP_MUL = [1, 1.12, 1.25, 1.4, 1.55];
  var DMG_MUL = [1, 1.03, 1.06, 1.10, 1.14];
  var CLEAR_BONUS = function (day) { return { s: 10 + day * 3, w: 3 }; };

  var INTRO = [
    { w: 'narr', t: 'Sun N Fun, Kentucky. Four nights after the war.' },
    { w: 'narr', t: 'The smoke is gone. The flags are down. The purple hearts are still on the mailboxes.' },
    { w: 'narr', t: 'Ali bought six acres on the far side of Ponderosa Road. No meter. No landlord. Just a pond, a trailer, and a fence line that needs building before dark.' },
    { w: 'ali', t: "Grid's down. Water's low. And something's been walking my tree line since midnight." },
    { w: 'narr', t: 'A knock at the porch. Not a polite one. A bunny-shaped one.' },
    { w: 'bunny', t: 'Dude. I brought a hammer. And an extension cord. And... okay, I brought a hammer.' },
    { w: 'ali', t: 'You here to help, or you here to hide?' },
    { w: 'bunny', t: "Both. I'm real good at both." },
    { w: 'ali', t: "Rule one: you work, you eat. Rule two: don't touch my tools." },
    { w: 'bunny', t: "Rule three: we need water. There's water buffalo down by the pond. Walk up slow, calm one, lead it back to that corral. They make water. Don't ask how I know." },
    { w: 'ali', t: 'They make water.' },
    { w: 'bunny', t: "They're very generous animals." },
    { w: 'ali', t: 'And the weirdos?' },
    { w: 'bunny', t: "Weirdos, creeps, porch peekers. They smell a lit window from three miles out. Build campers. Get some watchdogs. Put up lantern towers. I'll be right here. I ain't going anywhere." },
    { w: 'narr', t: 'He picks up a post. He actually helps. All day, every time a truck rolls past, he stops and watches the road.' }
  ];

  window.AOG_DATA = {
    SPEAKERS: SPEAKERS, BUILD: BUILD, CREEP: CREEP, LANES: LANES, DIFFS: DIFFS,
    START: START, STIPEND: STIPEND, HP_MUL: HP_MUL, DMG_MUL: DMG_MUL,
    CLEAR_BONUS: CLEAR_BONUS, INTRO: INTRO
  };
})();
