/* ============================================================
   SUN N FUN: RIDE THE SCHISM — game data
   Two kingdoms. Six generals. One crack in the park.
   ============================================================ */
(function () {
  'use strict';

  var SNS = window.SNS = {};

  SNS.WORLD = { w: 2600, h: 1900, left: 110, right: 110, top: 200, bottom: 150 };
  SNS.RIDE_TIME = 8.0;

  SNS.TEAMS = {
    leon: {
      id: 'leon', name: 'Team Leon', short: 'LEON', leader: 'leon',
      motto: 'The park stays open.',
      color: '#ffd05a', color2: '#35d0c0', dark: '#0e3b3a', ink: '#1d1404',
      emblem: 'hammer'
    },
    marcus: {
      id: 'marcus', name: 'Team Marcus', short: 'MARCUS', leader: 'marcus',
      motto: 'The rabbit says so.',
      color: '#ff5a4e', color2: '#b46cff', dark: '#3a1230', ink: '#200606',
      emblem: 'ears'
    }
  };

  SNS.PALETTES = {
    leon: { main: '#e3b34c', alt: '#33c4b5', dark: '#17423e', cloth: '#354238', glow: '#ffe08a', ring: '#ffd05a', odd: '#a85a2d' },
    marcus: { main: '#e04a43', alt: '#a766e8', dark: '#42142c', cloth: '#3b222c', glow: '#ff9276', ring: '#ff5a4e', odd: '#6d3c7d' }
  };

  SNS.DIFFS = {
    easy: { id: 'easy', name: 'Squabble', tag: 'Easy', ehp: 0.8, edmg: 0.72, note: 'Softer hordes. Same story.' },
    normal: { id: 'normal', name: 'All-Out War', tag: 'Normal', ehp: 1.0, edmg: 1.0, note: 'The war as intended.' },
    hard: { id: 'hard', name: 'Carnage', tag: 'Hard', ehp: 1.22, edmg: 1.22, note: 'Everyone has gone completely mad.' }
  };
  SNS.DIFF_ORDER = ['easy', 'normal', 'hard'];

  /* ------------------------------------------------------------
     THE SIX GENERALS
     ------------------------------------------------------------ */
  SNS.GENERALS = {
    leon: {
      id: 'leon', name: 'Leon', faction: 'leon', role: 'The Forge', title: 'Blacksmith King',
      img: '/img/sun-n-fun/leon.jpg', weapon: 'Twin Forge Blades', weaponShort: 'Twin Blades',
      style: 'melee', difficulty: 2,
      atk: 1.08, hp: 1.0, speed: 1.06, rateMul: 0.86, reachMul: 1.0, armor: 0.02, regen: 0,
      tags: ['Fast hands', 'Twin blades', 'Wide sweeps'],
      blurb: 'The blacksmith who says the park stays open. Swings two blades faster than anybody can complain about them.',
      quote: 'I built half this park. I can take it back the same way.',
      kit: 'Fast four-hit combos. Anvil Spin clears a crowd. Quench Drop slams the ground like a falling anvil.',
      skill1: { id: 'spin', key: 'Q', name: 'Anvil Spin', short: 'SPIN', cd: 5.5, desc: 'A full spin that throws back everything nearby.' },
      skill2: { id: 'slam', key: 'E', name: 'Quench Drop', short: 'SLAM', cd: 9.0, desc: 'A heavy ground slam ahead. Stuns and scatters a crowd.' },
      schism: { name: 'FORGEBREAK', line: 'The crack runs hot when Leon rides it.' },
      look: { main: '#2e2922', alt: '#b3232a', hair: '#6b5a48', skin: '#c99670', gear: 'capBandana', pants: '#1e1c20' },
      combo: [
        { dmg: 1.0, reach: 162, half: 1.25, knock: 120, stun: 0.08, lunge: 24, cdMul: 1.0 },
        { dmg: 1.0, reach: 166, half: 1.3, knock: 120, stun: 0.08, lunge: 24, cdMul: 1.0 },
        { dmg: 1.1, reach: 174, half: 1.4, knock: 150, stun: 0.1, lunge: 26, cdMul: 1.02 },
        { dmg: 1.58, reach: 205, half: 1.95, knock: 400, stun: 0.38, lunge: 32, cdMul: 1.12 }
      ],
      attackCd: 0.35,
      banter: {
        start: 'Stay close. We take one outpost at a time, and nobody touches my forge.',
        ride: 'That is it. Ride the split. Make it ring.',
        capture: 'Outpost is ours. Keep the pressure on.',
        boss: 'There is the other side. Bring them home.',
        low: 'Not yet. I have not finished the sign.'
      },
      ending: 'Leon hangs both blades back on the wall. Then he hangs up a new sign: THE PARK IS OPEN. NO RABBITS AT THE COUNTER.'
    },
    ali: {
      id: 'ali', name: 'Ali', faction: 'leon', role: 'The Quartermaster', title: 'Supply Queen',
      img: '/img/sun-n-fun/ali.jpg', weapon: 'Grim Reaper Blade', weaponShort: 'Reaper Blade',
      style: 'melee', difficulty: 3,
      atk: 0.98, hp: 1.08, speed: 1.0, rateMul: 1.0, reachMul: 1.18, armor: 0.02, regen: 0,
      tags: ['Long reach', 'Crate drops', 'Line charge'],
      blurb: 'Runs the supply lines. If the park is split in two, Ali already has a truck on both sides and a crate over your head.',
      quote: 'Crate is coming. Try to be standing where it lands.',
      kit: 'Long reaper sweeps. Supply Line drops crates on enemies and patches you up. Long Haul cuts a whole lane with her.',
      skill1: { id: 'supply', key: 'Q', name: 'Supply Line', short: 'DROP', cd: 8.5, desc: 'Four crates land on nearby enemies and heal you.' },
      skill2: { id: 'hook', key: 'E', name: 'Long Haul', short: 'REAP', cd: 6.0, desc: 'A hard line charge with the grim reaper blade. Cuts a whole lane.' },
      schism: { name: 'AIR MAIL', line: 'Ali rides the crack like a highway.' },
      look: { main: '#141318', alt: '#b3232a', hair: '#15121a', skin: '#e3b596', gear: 'longWavy', pants: '#1c1a22' },
      combo: [
        { dmg: 1.0, reach: 198, half: 1.05, knock: 110, stun: 0.08, lunge: 22, cdMul: 1.0 },
        { dmg: 0.96, reach: 202, half: 1.05, knock: 110, stun: 0.08, lunge: 22, cdMul: 1.0 },
        { dmg: 1.06, reach: 210, half: 1.15, knock: 140, stun: 0.1, lunge: 24, cdMul: 1.02 },
        { dmg: 1.45, reach: 238, half: 1.55, knock: 360, stun: 0.34, lunge: 30, cdMul: 1.12 }
      ],
      attackCd: 0.36,
      banter: {
        start: 'I packed extra crates. Try not to waste them.',
        ride: 'Ride it clean. I will bill the park for the damages.',
        capture: 'Good. That is one more place I can park a truck.',
        boss: 'Big one on the field. Watch your feet.',
        low: 'Hold on. I am not carrying you AND the crates.'
      },
      ending: 'Ali reopens the supply line before the dust settles. Both sides get invoices. Both sides pay, because Ali is the only one who knows where the toilet paper is.'
    },
    courtney: {
      id: 'courtney', name: 'Courtney', faction: 'leon', role: 'The Star Thrower', title: 'Star Thrower of the Park',
      img: '/img/sun-n-fun/courtney.jpg', weapon: 'Giant War Fan', weaponShort: 'War Fan',
      style: 'ranged', difficulty: 3,
      atk: 1.0, hp: 0.93, speed: 1.1, rateMul: 0.92, reachMul: 1.0, armor: 0, regen: 0,
      tags: ['Ranged', 'Giant war fan', 'Ninja stars'],
      blurb: 'Opens her giant war fan and throws ninja stars across the whole field. She narrates every hit.',
      quote: 'I have the angle. I always have the angle.',
      kit: 'Throws ninja stars from range. Fan Sweep launches nine stars in a wide fan. Starfall calls six star bursts down the field.',
      skill1: { id: 'fan', key: 'Q', name: 'Fan Sweep', short: 'FAN', cd: 5.5, desc: 'A giant fan sweep. Nine piercing ninja stars fly out in a fan.' },
      skill2: { id: 'barrage', key: 'E', name: 'Starfall', short: 'STARS', cd: 9.5, desc: 'Six bursts of ninja stars land on the enemy line.' },
      schism: { name: 'CRUSADE', line: 'Courtney rides the crack and throws her stars from the top of it.' },
      look: { main: '#17161a', alt: '#f0c35c', hair: '#1b1412', skin: '#d9a67f', gear: 'undercut', pants: '#22242c' },
      combo: [
        { shots: 1, spread: 0.03, dmg: 0.96, pierce: 0, cdMul: 1.0, lunge: 0 },
        { shots: 1, spread: 0.03, dmg: 0.96, pierce: 0, cdMul: 1.0, lunge: 0 },
        { shots: 3, spread: 0.36, dmg: 0.64, pierce: 0, cdMul: 1.05, lunge: 0 },
        { shots: 1, spread: 0.01, dmg: 2.05, pierce: 3, cdMul: 1.3, lunge: 0 }
      ],
      attackCd: 0.30,
      banter: {
        start: 'I will cover the lane. Try to stay in front of me.',
        ride: 'Now that is a target rich environment.',
        capture: 'Outpost clear. I had every angle on it.',
        boss: 'Officer on the field. I will mark my stars.',
        low: 'I am fine. I am behind a rock. Do not check on me.'
      },
      ending: 'Courtney claims the roof of the rec center as her throne. She does not come down. She says she can see everything from up there. She is right.'
    },
    marcus: {
      id: 'marcus', name: 'Marcus', faction: 'marcus', role: 'The Heavy', title: 'Mask Bearer',
      img: '/img/sun-n-fun/marcus.jpg', weapon: 'Fire Axe', weaponShort: 'Fire Axe',
      style: 'melee', difficulty: 1,
      atk: 1.26, hp: 1.14, speed: 0.95, rateMul: 1.16, reachMul: 1.12, armor: 0.05, regen: 0,
      tags: ['Hardest hits', 'Fire axe', 'Beloved Rabbit'],
      blurb: 'Carries the Bunny Man mask on a stick and calls it Beloved Rabbit. When he is fighting, the fire axe comes down.',
      quote: 'Beloved Rabbit says you picked the wrong side. I just carry him.',
      kit: 'Slow, huge axe swings. Roughhouse blasts a crowd away. Beloved Rabbit lands like judgement from above.',
      skill1: { id: 'roar', key: 'Q', name: 'Roughhouse', short: 'ROUGH', cd: 6.5, desc: 'A giant swing that throws everyone off you.' },
      skill2: { id: 'rabbit', key: 'E', name: "Beloved Rabbit's Judgement", short: 'RABBIT', cd: 10.5, desc: 'Beloved Rabbit comes down ahead. Massive damage and stun.' },
      schism: { name: 'MASKFALL', line: 'Beloved Rabbit rides with him. He does not ask permission.' },
      look: { main: '#d7a17a', alt: '#e7b25c', hair: '#5a3a22', skin: '#d7a17a', gear: 'shortHair', pants: '#262126', bare: true },
      combo: [
        { dmg: 1.1, reach: 192, half: 1.42, knock: 160, stun: 0.12, lunge: 28, cdMul: 1.0 },
        { dmg: 1.02, reach: 196, half: 1.45, knock: 150, stun: 0.12, lunge: 28, cdMul: 1.0 },
        { dmg: 1.2, reach: 206, half: 1.55, knock: 190, stun: 0.14, lunge: 30, cdMul: 1.03 },
        { dmg: 1.74, reach: 246, half: 2.2, knock: 480, stun: 0.45, lunge: 36, cdMul: 1.14 }
      ],
      attackCd: 0.42,
      banter: {
        start: 'Beloved Rabbit says this is our park. I agree with him.',
        ride: 'Look at that. The park opened up for us.',
        capture: 'Outpost is ours. Beloved Rabbit likes it here.',
        boss: 'There is the other side. They are between us and the pond.',
        low: 'Beloved Rabbit says walk it off.'
      },
      ending: 'Marcus plants Beloved Rabbit in the middle of the park and declares the whole place holy ground. He also declares the crack closed. Nobody argues with a man holding a mask on a stick.'
    },
    clyde: {
      id: 'clyde', name: 'Clyde', faction: 'marcus', role: 'The Wall', title: 'Gatekeeper',
      img: '/img/sun-n-fun/clyde.jpg', weapon: 'Sledgehammer', weaponShort: 'Sledgehammer',
      style: 'melee', difficulty: 2,
      atk: 0.95, hp: 1.28, speed: 0.96, rateMul: 1.04, reachMul: 1.06, armor: 0.18, regen: 0,
      tags: ['Tank', 'Shield', 'Truck charge'],
      blurb: 'A wall with a truck behind it. When he raises the tailgate, the rest of the park hides behind it too.',
      quote: 'This is as far as you go. I brought a tailgate.',
      kit: 'Toughest general in the park. Swings a sledgehammer. Tailgate Up shrugs off damage. Bumper Slam hits like a truck, because it is one.',
      skill1: { id: 'shield', key: 'Q', name: 'Tailgate Up', short: 'SHIELD', cd: 8.5, desc: 'A hard shield for four seconds and a shove for everyone close.' },
      skill2: { id: 'charge', key: 'E', name: 'Bumper Slam', short: 'CHARGE', cd: 7.5, desc: 'A truck-fast charge that sends the line flying.' },
      schism: { name: 'ROAD RAGE', line: 'Clyde rides the crack. It is the only road wide enough.' },
      look: { main: '#55603c', alt: '#d1a85a', hair: '#8a7f72', skin: '#c99b78', gear: 'cap', pants: '#23251f' },
      combo: [
        { dmg: 1.0, reach: 180, half: 1.35, knock: 140, stun: 0.1, lunge: 24, cdMul: 1.0 },
        { dmg: 0.96, reach: 184, half: 1.38, knock: 130, stun: 0.1, lunge: 24, cdMul: 1.0 },
        { dmg: 1.08, reach: 192, half: 1.45, knock: 170, stun: 0.12, lunge: 26, cdMul: 1.02 },
        { dmg: 1.5, reach: 224, half: 1.95, knock: 410, stun: 0.4, lunge: 30, cdMul: 1.12 }
      ],
      attackCd: 0.39,
      banter: {
        start: 'Stay behind me. I will hold the middle.',
        ride: 'Go on. I will keep the road behind you open.',
        capture: 'Outpost is ours. Nobody gets past the bumper.',
        boss: 'Big one. Let them swing first.',
        low: 'That is fine. I have been hit by worse trucks.'
      },
      ending: 'Clyde parks his truck across the old line and drops the tailgate. Both armies sit down and eat. The war does not end because of a treaty. It ends because Clyde brought food.'
    },
    april: {
      id: 'april', name: 'April', faction: 'marcus', role: 'The Field Medic', title: 'The Kind Scalpel',
      img: '/img/sun-n-fun/april.jpg', weapon: 'Medic Crowbar', weaponShort: 'Medic Crowbar',
      style: 'melee', difficulty: 3,
      atk: 0.94, hp: 1.02, speed: 1.04, rateMul: 0.95, reachMul: 1.0, armor: 0.02, regen: 2.2,
      tags: ['Healer', 'Sturdy', 'Crowd control'],
      blurb: 'Keeps Team Marcus standing. She patches wounds, breaks up fights, and sends everybody home with a bill.',
      quote: 'Hold still. This will hurt, and then I will charge you for the bandages.',
      kit: 'Heals slowly and often. Triage restores a big chunk of health and pushes enemies back. Code Red stuns the whole ring.',
      skill1: { id: 'triage', key: 'Q', name: 'Triage', short: 'TRIAGE', cd: 8.0, desc: 'Heals a big chunk of health and shoves the crowd.' },
      skill2: { id: 'codeRed', key: 'E', name: 'Code Red', short: 'CODE RED', cd: 9.5, desc: 'A wide shock ring that stuns everyone in it and heals you a little.' },
      schism: { name: 'FLATLINE', line: 'April rides the crack and takes everyone else off the chart.' },
      look: { main: '#d9776a', alt: '#f3d9a4', hair: '#7a3320', skin: '#e6b696', gear: 'longWavy', pants: '#2a2028' },
      combo: [
        { dmg: 1.0, reach: 166, half: 1.18, knock: 110, stun: 0.08, lunge: 22, cdMul: 1.0 },
        { dmg: 0.96, reach: 170, half: 1.2, knock: 110, stun: 0.08, lunge: 22, cdMul: 1.0 },
        { dmg: 1.06, reach: 176, half: 1.3, knock: 140, stun: 0.1, lunge: 24, cdMul: 1.02 },
        { dmg: 1.46, reach: 206, half: 1.8, knock: 360, stun: 0.34, lunge: 28, cdMul: 1.12 }
      ],
      attackCd: 0.36,
      banter: {
        start: 'Stay near me. I can only patch what I can reach.',
        ride: 'Ride it. I will fix what is left when you are done.',
        capture: 'Good. That is one more safe place to put the wounded.',
        boss: 'Big one. Dodge the red circles. I mean it.',
        low: 'I am still standing. That is the whole trick.'
      },
      ending: 'April sets up her clinic in the middle of the old battlefield and treats both sides. She charges Team Leon double. She charges Team Marcus triple. The park has never been healthier or poorer.'
    }
  };

  SNS.TEAM_ROSTER = {
    leon: ['leon', 'ali', 'courtney'],
    marcus: ['marcus', 'clyde', 'april']
  };
  SNS.GENERAL_ORDER = ['leon', 'ali', 'courtney', 'marcus', 'clyde', 'april'];
  SNS.GENERAL_IDS = ['leon', 'ali', 'courtney', 'marcus', 'clyde', 'april'];

  /* Ordered enemy lieutenants for each side, then the leader. */
  SNS.ENEMY_ROSTER = {
    leon: { lieutenants: ['clyde', 'april'], leader: 'marcus' },
    marcus: { lieutenants: ['courtney', 'ali'], leader: 'leon' }
  };

  SNS.VANGUARDS = {
    leon: { name: 'Dell "Backgate" Rourke', title: 'Vanguard Captain of Team Leon', look: { main: '#8c5b22', alt: '#ffd05a', hair: '#3b2a1b', skin: '#c99b78', gear: 'cap' } },
    marcus: { name: 'Hollis "Two-Cup" Dane', title: 'Vanguard Captain of Team Marcus', look: { main: '#7a2030', alt: '#ff5a4e', hair: '#2c1f18', skin: '#d0a07c', gear: 'bald' } }
  };

  /* ------------------------------------------------------------
     BOSS TAUNTS (when a general is the enemy officer)
     ------------------------------------------------------------ */
  SNS.TAUNTS = {
    leon: {
      spawn: 'I forged this park. I can un-forge you.',
      phase2: 'The forge goes white-hot. Stand clear of the sparks.',
      down: 'Good hit. Put the blades back on the wall.'
    },
    ali: {
      spawn: 'You are standing in my drop zone. Crate is incoming.',
      phase2: 'Air mail. All of it.',
      down: 'Fine. I will invoice you for the damages.'
    },
    courtney: {
      spawn: 'I have the high ground. I always have the high ground.',
      phase2: 'Stars out. You should probably run.',
      down: 'Nice throw. I hate that it was nice.'
    },
    marcus: {
      spawn: 'Beloved Rabbit says you lose.',
      phase2: 'Beloved Rabbit wakes up. The axe comes down.',
      down: 'Fine. Take the mask. Beloved Rabbit needs a nap anyway.'
    },
    clyde: {
      spawn: 'This is as far as you go. I brought a tailgate.',
      phase2: 'Tailgate is up. Nobody gets through.',
      down: 'All right. You got past the bumper.'
    },
    april: {
      spawn: 'Hold still. This will hurt, and then I will bill you.',
      phase2: 'Triage is over. I am prescribing a beating.',
      down: 'Fine. But I am still billing you.'
    }
  };

  SNS.VANGUARD_TAUNTS = {
    spawn: 'This creek belongs to the other side. Turn around.',
    phase2: 'You want the creek? Come and take it!',
    down: 'All right, all right. I only work here.'
  };

  /* ------------------------------------------------------------
     THE FIVE BATTLES
     Outpost and start coordinates are given for Team Leon (left).
     For Team Marcus they are mirrored across the park.
     ------------------------------------------------------------ */
  SNS.STAGES = [
    {
      id: 'creek', num: 1, theme: 'creek',
      title: 'The Line at Skunk Creek', place: 'Skunk Creek Crossing',
      lore: 'The creek froze in summer. That was the first sign. Now the park is two armies, and the crack down the middle is humming.',
      orders: 'Rout the enemy vanguard and take both creek outposts. Then break their captain.',
      koGoal: 32, bossSet: 'vanguard', bossHp: 1050, bossDmg: 0.92, spawnTarget: 48, allyTarget: 22, par: 120,
      bossPoint: { x: 1370, y: 800 }, start: { x: 360, y: 1600 },
      outposts: [{ x: 950, y: 1120, name: 'Skunk Creek Bridge' }, { x: 1690, y: 730, name: 'The Creek Lot' }],
      allies: 'Leon, Ali and Courtney are on the field with you. Capture an outpost to heal and refill some Schism.',
      resultLine: 'The creek is quiet. The crack is not.'
    },
    {
      id: 'pines', num: 2, theme: 'pines',
      title: 'The Pines Have Ears', place: 'Ponderosa Pines',
      lore: 'The pines lean in to listen. At night the needles sound like a crowd counting to ten. The other side has taken the trailer row.',
      orders: 'Take the pine camp and the trailer row. Break their general when they show themselves.',
      koGoal: 48, bossSet: 'hand', bossHp: 1850, bossDmg: 1.0, spawnTarget: 54, allyTarget: 24, par: 150,
      bossPoint: { x: 1500, y: 770 }, start: { x: 350, y: 1600 },
      outposts: [{ x: 840, y: 770, name: 'North Pine Camp' }, { x: 1660, y: 1160, name: 'The Trailer Row' }],
      allies: 'The pines are thick. Keep moving and do not let the horde box you in.',
      resultLine: 'The pines stop whispering. For now.'
    },
    {
      id: 'yard', num: 3, theme: 'yard',
      title: 'Beloved Rabbit', place: 'The Supply Yard',
      lore: 'Crates stacked to the sky. Somebody painted bunny ears on every one of them. Marcus says Beloved Rabbit blessed the yard. Leon says it is a mask on a stick.',
      orders: 'Take the Crate Yard and the Fuel Depot. Then beat whoever the other side sends to hold them.',
      koGoal: 62, bossSet: 'heart', bossHp: 2350, bossDmg: 1.03, spawnTarget: 58, allyTarget: 25, par: 175,
      bossPoint: { x: 1460, y: 870 }, start: { x: 330, y: 1610 },
      outposts: [{ x: 960, y: 680, name: 'Crate Yard' }, { x: 1710, y: 970, name: 'Fuel Depot' }],
      allies: 'The supply yard is full of tight lanes. Skills clear space better than swinging alone.',
      resultLine: 'The yard is yours. Half the crates are on fire. The other half are labeled.'
    },
    {
      id: 'fair', num: 4, theme: 'fair',
      title: 'The Hand and the Heart', place: 'The Festival Grounds',
      lore: 'The string lights are still up from the last Sun N Fun. Nobody took them down. Now they light two armies tearing the midway apart.',
      orders: 'Take the Lantern Gate and the Main Stage. Then defeat both enemy generals.',
      koGoal: 74, bossSet: 'both', bossHp: 1950, bossDmg: 1.05, spawnTarget: 60, allyTarget: 26, par: 195,
      bossPoint: { x: 1340, y: 800 }, start: { x: 350, y: 1620 },
      outposts: [{ x: 840, y: 1100, name: 'Lantern Gate' }, { x: 1630, y: 720, name: 'Main Stage' }],
      allies: 'Two enemy generals will come at once. Keep moving, use your Ride, and let your allies draw some swings.',
      resultLine: 'The midway goes dark. Two generals are down. One leader is left.'
    },
    {
      id: 'pond', num: 5, theme: 'pond',
      title: 'Judgement at the Pond', place: 'The Pond',
      lore: 'Everybody ends up at the pond. The moon sits on the water like it is waiting for somebody to say something. The other leader is already there.',
      orders: 'Take the west and east banks. Then face the enemy leader. They have a second wind. So do you.',
      koGoal: 88, bossSet: 'leader', bossHp: 4700, bossDmg: 1.1, spawnTarget: 62, allyTarget: 27, par: 240,
      bossPoint: { x: 1320, y: 770 }, start: { x: 350, y: 1620 },
      outposts: [{ x: 930, y: 1070, name: 'West Bank' }, { x: 1730, y: 1030, name: 'East Bank' }],
      allies: 'Final battle. Break the banks, then break the leader. Dodge the red circles. Ride the Schism when it is full.',
      resultLine: 'The pond goes still. The crack closes. Everybody looks at the mask.'
    }
  ];

  SNS.THEMES = {
    creek: {
      leftA: '#2b3a26', leftB: '#6e5a2d', rightA: '#342438', rightB: '#6b2d3f',
      grassL: '#6f7f3d', grassR: '#7a4a6e', dirt: '#6a4b2e', dirtLight: '#9a7447',
      waterA: '#1e6b7c', waterB: '#49b4b0', glow: '#ffe39a', fog: '#5b7f62'
    },
    pines: {
      leftA: '#172d27', leftB: '#3d4c26', rightA: '#281b39', rightB: '#4a2142',
      grassL: '#486a45', grassR: '#5e3f70', dirt: '#5b452c', dirtLight: '#876b45',
      waterA: '#1b5568', waterB: '#3aa1a8', glow: '#ffd684', fog: '#3e6a63'
    },
    yard: {
      leftA: '#353128', leftB: '#6e532b', rightA: '#322331', rightB: '#642b3b',
      grassL: '#827143', grassR: '#7a4a5e', dirt: '#5e4a35', dirtLight: '#927957',
      waterA: '#1c5c6e', waterB: '#3f9aa0', glow: '#ffd27a', fog: '#6f664f'
    },
    fair: {
      leftA: '#292936', leftB: '#704b2c', rightA: '#2a1e42', rightB: '#652b49',
      grassL: '#70673f', grassR: '#714b70', dirt: '#67503b', dirtLight: '#9b7a5c',
      waterA: '#245b7d', waterB: '#4ba4c0', glow: '#ffe7a6', fog: '#5e5c85'
    },
    pond: {
      leftA: '#172a34', leftB: '#3d5142', rightA: '#1b1c3a', rightB: '#462652',
      grassL: '#4a6a57', grassR: '#5c4677', dirt: '#4e473c', dirtLight: '#7e7660',
      waterA: '#143d61', waterB: '#5fa2cc', glow: '#fff0c2', fog: '#3f5c7d'
    }
  };

  SNS.BOSS_SKILL_COLORS = {
    leon: '#ffb347', ali: '#7fe3c4', courtney: '#ffd76a', marcus: '#ffe9d2', clyde: '#8fd6c7', april: '#ff9dba'
  };

  SNS.ENDINGS = {
    leon: {
      kicker: 'THE PARK STAYS OPEN',
      title: 'The Rabbit Hits the Water',
      lines: [
        'The last general goes down at the edge of the pond. The crack in the middle of Sun N Fun shudders, spits one last spark, and closes like a zipper.',
        'Marcus lays Beloved Rabbit down on the bank. The mask stares up at the moon. Nobody fishes it out. Leon says the park stays open. For once, nobody argues.',
        'Everybody at Sun N Fun is still a little mad. But the park is whole, the sign is repainted, and the coffee at the garage is hot.'
      ]
    },
    marcus: {
      kicker: 'THE RABBIT REIGNS',
      title: 'Beloved Rabbit Takes the Park',
      lines: [
        'The last general goes down at the edge of the pond. Marcus plants the Bunny Man mask on its stick in the middle of the old battlefield and declares the whole park holy ground.',
        'The crack in the ground purrs and seals shut beneath it. Clyde asks who feeds Beloved Rabbit. April asks who cleans up after it. Nobody has an answer.',
        'Everybody at Sun N Fun is still a little mad. But the rabbit is in charge now, the banners are red, and the coffee at the garage is still hot.'
      ]
    }
  };

  SNS.RIDE_WORDS = ['RIDE THE SCHISM', 'THE PARK SPLITS', 'FAULT LINE'];

})();
