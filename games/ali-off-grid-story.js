/* ALI'S OFF-GRID — story: five nights, crew scenes, case notes, ending */
(function () {
  'use strict';

  var DAYS = [];
  DAYS.push({
    title: 'First Light',
    blurb: 'Build it. Gather it. Hold it until sunrise.',
    hint: 'Tap the ground to move. Grab scrap caches, unload at the trailer, and lead a buffalo to the corral.',
    goals: [{ type: 'campers', n: 2 }, { type: 'dogs', n: 1 }, { type: 'buffalo', n: 1 }],
    reward: { s: 20, w: 10 },
    waves: [
      [ { type: 'peeper', count: 4, lane: 'road', interval: 1.05 } ],
      [ { type: 'peeper', count: 5, lane: 'road', interval: 0.9, delay: 0.4 }, { type: 'weirdo', count: 2, lane: 'woods', interval: 1.5, delay: 2.0 } ]
    ],
    pre: [],
    clues: [0],
    post: [
      { w: 'narr', t: 'Night one. The fence holds. The dogs stop barking. The dark goes quiet.' },
      { w: 'ali', t: "We're still here." },
      { w: 'bunny', t: 'Course we are. Say, Ali... you seen a lawn rabbit around here?' },
      { w: 'ali', t: 'A what?' },
      { w: 'bunny', t: "Concrete rabbit. Three feet tall. One ear's got a chip. It sat on Ponderosa's lawn since before I was born." },
      { w: 'ali', t: 'Why would Ponderosa have a lawn rabbit?' },
      { w: 'bunny', t: "Long story. I went by the old clubhouse after the war. There's a clean circle in the weeds where it used to be. Nothing there now." },
      { w: 'ali', t: "I haven't seen it." },
      { w: 'bunny', t: '...Yeah. Okay.' },
      { w: 'narr', t: 'He looks at the road for a long time. Then he picks his hammer back up.' }
    ]
  });
  DAYS.push({
    title: 'The Crew Drops By',
    blurb: 'The crew brings scrap and questions. Bunny Man keeps asking about a rabbit.',
    hint: 'Campers and Solar Rigs make scrap. Lantern Towers shoot. Troughs hold +3 buffalo, make +20% water, and toughen nearby dogs.',
    goals: [{ type: 'campers', n: 3 }, { type: 'dogs', n: 2 }, { type: 'lanterns', n: 1 }, { type: 'buffalo', n: 2 }],
    reward: { s: 25, w: 12 },
    waves: [
      [ { type: 'peeper', count: 6, lane: 'road', interval: 0.9 }, { type: 'lurker', count: 2, lane: 'creek', interval: 1.3, delay: 1.8 } ],
      [ { type: 'weirdo', count: 4, lane: 'woods', interval: 1.05 }, { type: 'peeper', count: 4, lane: 'road', interval: 0.85, delay: 1.2 } ],
      [ { type: 'scrapper', count: 2, lane: 'road', interval: 1.6, delay: 0.4 }, { type: 'peeper', count: 5, lane: 'road', interval: 0.85, delay: 1.6 }, { type: 'lurker', count: 3, lane: 'creek', interval: 1.0, delay: 0.8 } ]
    ],
    clues: [1],
    pre: [
      { w: 'narr', t: 'Morning two. The dogs are asleep on the porch. Bunny Man is already hammering something.' },
      { w: 'bunny', t: "One night down. They'll come back with friends. Campers find spare scrap. Solar rigs pull more. More buffalo means more water for towers and troughs." },
      { w: 'ali', t: "You're good at this." },
      { w: 'bunny', t: "I'm good at being left alone. This is the same thing, with fencing." },
      { w: 'narr', t: "A little after noon, Leon's truck rolls up the lane. Clyde, April, Courtney and Marcus pile out with scrap and cold drinks." },
      { w: 'leon', t: "We brought supplies. We also brought a question. Bunny Man's been calling everybody about a concrete rabbit." },
      { w: 'bunny', t: "I haven't been calling everybody. I've been calling six people. Repeatedly." },
      { w: 'ali', t: 'Then grab a hammer, all of you. We can talk while we work.' }
    ],
    post: [
      { w: 'narr', t: 'The second night breaks. The crew stays for a fire. Bunny Man stays standing.' },
      { w: 'bunny', t: 'Somebody here took it. I want it back.' },
      { w: 'leon', t: 'Slow down, man. Took what?' },
      { w: 'bunny', t: "The silly rabbit. A three-foot concrete lawn rabbit. One ear chipped. Ponderosa had it on the clubhouse lawn." },
      { w: 'april', t: 'A lawn ornament?' },
      { w: 'bunny', t: "It wasn't just a lawn ornament. That night in '94, that rabbit was the only thing in the woods that didn't move. The man in the rabbit head left pictures leaned up against it. 'Ponderosa Road. Come play.' I saw the statue and I knew I wasn't crazy." },
      { w: 'marcus', t: 'Damn.' },
      { w: 'clyde', t: "Danny... I didn't know you could even see the clubhouse lawn from the road." },
      { w: 'bunny', t: "I went back after the war. The Duke's double-wide. The clubhouse. Big Daryl's junkyard. Nothing. Somebody moved three hundred pounds of concrete. Somebody with a truck. Somebody in this group." },
      { w: 'courtney', t: 'I stole eighteen flamingos. I did not steal a lawn rabbit.' },
      { w: 'marcus', t: 'I was on the west fence all night.' },
      { w: 'ali', t: "I didn't take your rabbit, Bunny Man." },
      { w: 'bunny', t: "Y'all got real quiet when I said it." },
      { w: 'leon', t: "Because we don't know what you're talking about, dude." },
      { w: 'bunny', t: "Sure. Okay. Nobody knows anything. Then y'all won't mind if I keep asking." },
      { w: 'narr', t: "He doesn't raise his voice. He doesn't raise a fist. He just looks at every face around the fire, one at a time." },
      { w: 'ali', t: 'He helped us all day. Why does he care so much about a concrete rabbit?' },
      { w: 'clyde', t: "Because he's the only one who ever had to look at the thing that broke him." },
      { w: 'narr', t: "Later, Leon finds a yellowed paper in the Duke's office and reads it by the fire." },
      { w: 'leon', t: "'Ponderosa Swim Club. One concrete lawn rabbit. Three feet. One ear pieced. Three hundred and ten pounds. Delivered June 1974.' It's older than all of us." },
      { w: 'ali', t: 'The Silly Rabbit was a swim club mascot?' },
      { w: 'leon', t: 'Looks like it. Somebody painted a bow tie on it. The name stuck.' }
    ]
  });
  DAYS.push({
    title: 'Something in the Scrap',
    blurb: 'Bunny Man has a lead. The weirdos have a bigger one.',
    hint: 'Tap FLASH at night to stun every creep around Ali. Save it for a crowd.',
    goals: [{ type: 'campers', n: 4 }, { type: 'dogs', n: 2 }, { type: 'lanterns', n: 2 }, { type: 'buffalo', n: 3 }],
    reward: { s: 30, w: 15 },
    waves: [
      [ { type: 'lurker', count: 4, lane: 'woods', interval: 0.95 }, { type: 'peeper', count: 6, lane: 'road', interval: 0.85, delay: 1.0 } ],
      [ { type: 'scrapper', count: 3, lane: 'road', interval: 1.3 }, { type: 'weirdo', count: 5, lane: 'creek', interval: 1.0, delay: 1.2 } ],
      [ { type: 'lurker', count: 6, lane: 'creek', interval: 0.72 }, { type: 'weirdo', count: 4, lane: 'woods', interval: 1.0, delay: 1.6 } ],
      [ { type: 'scrapper', count: 3, lane: 'road', interval: 1.35, delay: 0.4 }, { type: 'weirdo', count: 6, lane: 'road', interval: 0.9, delay: 1.4 }, { type: 'peeper', count: 4, lane: 'woods', interval: 0.85, delay: 2.2 } ]
    ],
    clues: [2],
    pre: [
      { w: 'narr', t: 'Morning three. Bunny Man is on the porch before the coffee is ready.' },
      { w: 'bunny', t: "Leon found a weigh ticket in the Duke's office. A rabbit that size had to go somewhere on a truck. Trucks leave paper." },
      { w: 'ali', t: 'So we follow the paper.' },
      { w: 'bunny', t: 'We follow the paper. And tonight we hold the fence while we do it.' },
      { w: 'ali', t: "Deal. But you don't get to stand guard alone out here all day. Eat something." },
      { w: 'bunny', t: "I ate. I ate a thing. It had protein in it." }
    ],
    post: [
      { w: 'narr', t: 'Night three. The last weirdo goes down in the garden. Ali is checking the scrap pile when she finds a Polaroid stuck in an old crate.' },
      { w: 'ali', t: 'Bunny Man. Come look at this.' },
      { w: 'narr', t: 'A Polaroid, water-stained at one corner. Two boys beside a concrete rabbit. Behind them, a tall shape at the edge of the trees.', img: '/img/ali-off-grid/silly-rabbit-concrete.jpg', alt: 'The concrete Silly Rabbit statue, one ear chipped, with a faded blue bow tie.' },
      { w: 'bunny', t: "That's it. That's the silly rabbit. And that's the night. I was fifteen. Clyde bet me five bucks to walk past the pond." },
      { w: 'ali', t: 'This was in with the Ponderosa scrap?' },
      { w: 'bunny', t: 'He kept it. The Duke kept a picture of the thing that scared me. He probably laughed at it every morning.' },
      { w: 'ali', t: 'Bunny Man...' },
      { w: 'bunny', t: "I'm fine. I'm gonna go fix your gatepost." },
      { w: 'narr', t: "He walks off before she can say anything else. On the back of the Polaroid, in pencil: 'We got the rabbit now.'" }
    ]
  });
  DAYS.push({
    title: 'Porch Lights',
    blurb: 'One more night before the big one. Check every side of the fence.',
    hint: 'Creeps come from the road, the woods, and the creek. Watch the camp map and plug the gaps.',
    goals: [{ type: 'campers', n: 5 }, { type: 'dogs', n: 3 }, { type: 'lanterns', n: 2 }, { type: 'buffalo', n: 4 }, { type: 'troughs', n: 1 }],
    reward: { s: 40, w: 18 },
    waves: [
      [ { type: 'weirdo', count: 6, lane: 'woods', interval: 0.9 }, { type: 'peeper', count: 5, lane: 'road', interval: 0.8, delay: 1.0 } ],
      [ { type: 'scrapper', count: 4, lane: 'road', interval: 1.2 }, { type: 'lurker', count: 6, lane: 'creek', interval: 0.7, delay: 1.2 } ],
      [ { type: 'weirdo', count: 5, lane: 'creek', interval: 0.9 }, { type: 'scrapper', count: 3, lane: 'woods', interval: 1.3, delay: 1.0 }, { type: 'peeper', count: 5, lane: 'road', interval: 0.75, delay: 1.6 } ],
      [ { type: 'scrapper', count: 4, lane: 'road', interval: 1.15 }, { type: 'weirdo', count: 6, lane: 'woods', interval: 0.85, delay: 1.0 }, { type: 'lurker', count: 5, lane: 'creek', interval: 0.7, delay: 2.0 }, { type: 'peeper', count: 5, lane: 'road', interval: 0.75, delay: 2.4 } ]
    ],
    clues: [],
    pre: [
      { w: 'narr', t: 'Morning four. The crew works the fence line in silence. Every so often somebody looks at the gatepost.' },
      { w: 'april', t: "He's been out there since dawn. He won't come in for coffee." },
      { w: 'ali', t: 'He thinks we took it.' },
      { w: 'courtney', t: 'Did we?' },
      { w: 'ali', t: "I don't know anymore. I know I didn't." },
      { w: 'bunny', t: "I can hear y'all. I'm outside, not deaf. Also there's a big one coming tonight. Bigger than the others. A long weirdo." },
      { w: 'ali', t: 'A long weirdo.' },
      { w: 'bunny', t: "You'll know him when you see him. He walks like a fence gate in a windstorm." },
      { w: 'ali', t: 'Then we build for a windstorm.' }
    ],
    post: [
      { w: 'narr', t: 'Night four ends with the dogs barking at nothing. The wind smells like rain.' },
      { w: 'bunny', t: "One more night. Then I'll find it myself." },
      { w: 'ali', t: "You don't have to do it alone." },
      { w: 'bunny', t: "I've been doing it alone since 1994, Ali." },
      { w: 'narr', t: 'He fixes the porch light without being asked. Then he sits on the step and watches the road until morning.' }
    ]
  });
  DAYS.push({
    title: 'The Long Weirdo',
    blurb: 'Last night. Whatever comes up that road, the porch light stays on.',
    hint: 'Last night. Three Lantern Towers, three Watchdogs, and a full corral will help. Keep FLASH ready for the boss.',
    goals: [{ type: 'campers', n: 6 }, { type: 'dogs', n: 3 }, { type: 'lanterns', n: 3 }, { type: 'buffalo', n: 5 }, { type: 'troughs', n: 1 }],
    reward: { s: 50, w: 25 },
    waves: [
      [ { type: 'lurker', count: 6, lane: 'creek', interval: 0.72 }, { type: 'peeper', count: 5, lane: 'road', interval: 0.85, delay: 1.2 } ],
      [ { type: 'scrapper', count: 4, lane: 'road', interval: 1.15 }, { type: 'weirdo', count: 5, lane: 'woods', interval: 0.9, delay: 1.2 } ],
      [ { type: 'lurker', count: 6, lane: 'woods', interval: 0.65 }, { type: 'peeper', count: 5, lane: 'creek', interval: 0.75, delay: 1.0 }, { type: 'weirdo', count: 4, lane: 'road', interval: 0.95, delay: 1.8 } ],
      [ { type: 'long', count: 1, lane: 'road', delay: 0.8 }, { type: 'weirdo', count: 6, lane: 'road', interval: 0.9, delay: 2.8 }, { type: 'scrapper', count: 4, lane: 'woods', interval: 1.2, delay: 3.4 }, { type: 'lurker', count: 3, lane: 'creek', interval: 0.9, delay: 4.0 } ]
    ],
    clues: [3, 4],
    pre: [
      { w: 'narr', t: "Night five. The last night. Ali's fence is strung with bulbs. The corral smells like rain and buffalo." },
      { w: 'bunny', t: "They're coming from the road. The long one's with them. I can hear him stepping on his own shadow." },
      { w: 'ali', t: 'We hold the line, Bunny Man.' },
      { w: 'bunny', t: "We hold the line. Then you're gonna tell me the truth about my rabbit." },
      { w: 'ali', t: 'I already did.' },
      { w: 'bunny', t: 'Then it should be easy to say again.' },
      { w: 'narr', t: 'The dogs stand up. Every bulb on the fence flickers at once.' }
    ],
    post: [
      { w: 'narr', t: "Dawn. The Long Weirdo is face-down in the gravel, snoring like a tractor. The crew comes out to count heads and sweep up broken glass." },
      { w: 'narr', t: "Bunny Man doesn't celebrate. He walks up to Ali with a scrap of paper in his hand. It fell out of the big one's sack." },
      { w: 'bunny', t: "Weigh ticket. Picked up at the Ponderosa clubhouse. One lawn ornament, concrete rabbit, three hundred and ten pounds. Hauled to: Ali's six acres, lot four." },
      { w: 'ali', t: 'What?' },
      { w: 'bunny', t: "It was in your scrap load. The one y'all hauled out of the clubhouse. You took it." },
      { w: 'ali', t: "Bunny Man, I swear I didn't know. Nobody looked inside that load." },
      { w: 'bunny', t: "You knew I was looking. All week. You let me build your fence. You fed me. You let me sit by your fire, and you knew." },
      { w: 'leon', t: "Dude, we can find it. We'll tear the whole lot apart." },
      { w: 'bunny', t: "Don't bother. I know where every one of you lives." },
      { w: 'narr', t: "He throws his hammer down in the dirt. He looks at Ali. Then he looks at the road." },
      { w: 'bunny', t: "This ain't over!" },
      { w: 'narr', t: "He runs. Long, hopping strides, down the lane and past the gate. The dogs don't bark. They just watch him go." },
      { w: 'ali', t: 'Bunny Man!' },
      { w: 'narr', t: "He's gone before the echo comes back." }
    ]
  });

  var CLUES = [
    { id: 'empty-circle', title: 'The Empty Circle', kicker: 'Case 001 · After Night 1',
      text: "Ponderosa's old clubhouse lawn held a three-foot concrete lawn rabbit for fifty years. Bunny Man calls it the silly rabbit. One ear chipped. It is gone. There is a clean circle in the weeds where it stood. He does not say who he thinks took it. He does not have to.", img: null },
    { id: 'swim-club', title: 'Ponderosa Swim Club, 1974', kicker: 'Case 002 · After Night 2',
      text: 'An order slip from the Duke\'s office: "One concrete lawn rabbit, three feet, one ear pieced with an iron rod. Three hundred and ten pounds. Delivered June 1974." Ponderosa was a swim club before it was a trailer park. The rabbit was its mascot. The name "Silly Rabbit" is older than Bunny Man.', img: null },
    { id: 'polaroid', title: 'Polaroid, October 1994', kicker: 'Case 003 · After Night 3',
      text: 'A water-stained Polaroid: two boys beside the concrete rabbit, a tall figure in the trees behind them. On the back, in pencil: "We got the rabbit now." Bunny Man says the boy on the left is him. He was fifteen. The rabbit was the only thing from that night that stayed still.', img: '/img/ali-off-grid/silly-rabbit-concrete.jpg' },
    { id: 'weigh-ticket', title: 'The Weigh Ticket', kicker: 'Case 004 · End of Chapter One',
      text: '"Picked up: Ponderosa clubhouse. One lawn ornament, concrete rabbit, three hundred and ten pounds. Hauled to: Ali\'s six acres, lot four." It came out of the Long Weirdo\'s sack. It was delivered with Ali\'s scrap load. Nobody checked inside. Bunny Man never gave Ali the chance to explain.', img: null },
    { id: 'gatepost', title: 'The Gatepost', kicker: 'Case 005 · The Truth',
      text: 'Ali bolted her new camp sign to a painted-over chunk of concrete from the first scrap load. Under the paint, the welds, and the name of the place: three feet of concrete rabbit, one chipped ear, a faded blue bow tie. The Silly Rabbit was holding up her gate all along. Bunny Man helped build the camp that buried it. He does not know yet.', img: '/img/ali-off-grid/silly-rabbit-concrete.jpg' }
  ];

  var ENDING = {
    kicker: 'END OF CHAPTER ONE',
    title: 'THE SILLY RABBIT JOB',
    sub: 'The rabbit was at the gate the whole time.',
    paragraphs: [
      'Dawn comes up gold over Ali\'s six acres. The new gate sign hangs from the post she bolted on day one. A paint chip has flaked off overnight. Under the teal paint there is grey concrete. Under the grey there is one long ear, a bow tie, and the word RABBIT cut into a metal plate.',
      'She kneels in the dirt and stares at it. Three hundred and ten pounds of Ponderosa history. The only thing from that night in 1994 that stayed still. The soccer-mascot lawn rabbit that Danny turned into a monster, and then into a shield, and then back into a mystery.',
      'Bunny Man helped her set the post. He hammered the sign. He ate at her fire. All week he asked, and all week the answer was right here, holding up her gate.',
      'He does not know. He thinks the crew took it and hid it from him. He ran off promising it was not over. The mask comes next.',
      'Ali looks down the empty road. "Oh, hell," she says.'
    ],
    caption: 'Three feet of concrete. One chipped ear. Ali\'s gatepost.',
    nextLabel: 'Next: Live or Let Die'
  };

  window.AOG_STORY = { DAYS: DAYS, CLUES: CLUES, ENDING: ENDING };
})();
