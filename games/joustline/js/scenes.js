// Cutscenes: painted miniature plates with slow camera moves, crossfades, dust
// and a parchment caption. Tap to advance, skip always there.
//
// Canon: docs/STORY_BIBLE.md v0.4 §4, docs/scenes/CH1_JACK_FINALE.md, and
// docs/CH2_PARIS.md (forced knighthood; the inn where Charles de Wierd finds
// Bart). The squire is Jacques, called Jack.

import { Sfx, unlock } from './audio.js';

const ART = './assets/scenes/';

export const SCENES = {
  fall: {
    id: 'fall',
    shots: [
      {
        img: 'fall-lists.jpg',
        d: 5.2,
        sfx: 'crowdSwell',
        cap: 'Third pass. Bart has not missed all morning.',
      },
      {
        img: 'fall-seize.jpg',
        d: 5.0,
        cap: 'He is telling the stands about it when his leg seizes.',
      },
      {
        img: 'fall-impact.jpg',
        d: 5.2,
        sfx: 'thump',
        cap: 'Not the dinner kind. The real kind.',
      },
      {
        img: 'fall-hay.jpg',
        d: 5.6,
        cap: 'The best lance in France goes over the barrier into the hay.',
      },
    ],
  },

  doctor: {
    id: 'doctor',
    shots: [
      {
        img: 'doctor-arrive.jpg',
        d: 5.4,
        cap: 'A doctor arrives before anyone has sent for one. Black velvet. The Baron\u2019s own man.',
      },
      {
        img: 'doctor-line.jpg',
        d: 5.6,
        who: 'The Baron\u2019s Doctor',
        cap: '\u201cMy lord\u2026 I must be honest with you. You may never walk again.\u201d',
      },
      {
        img: 'doctor-ale.jpg',
        d: 4.8,
        who: 'Bart',
        cap: '\u201cMm. Mm-hm. Terrible.\u2026 Is that ale?\u201d',
      },
      {
        img: 'doctor-ale.jpg',
        d: 4.6,
        who: 'The Baron\u2019s Doctor',
        cap: '\u201cGET. BACK. DOWN!\u201d',
      },
      {
        img: 'doctor-line.jpg',
        d: 5.0,
        sfx: 'slide',
        who: 'The Baron\u2019s Doctor',
        cap: '\u201cA Charles Horse.\u201d Nobody explains the joke.',
      },
      {
        img: 'doctor-charles.jpg',
        d: 5.2,
        sfx: 'harpCut',
        who: 'Charles de Wierd',
        cap: '\u201cYou called?\u201d \u2014 Nobody looks up.',
      },
      {
        img: 'ledger.jpg',
        d: 5.4,
        cap: 'The leg is wrapped twice as tight. The Baron\u2019s man writes nothing down, and remembers everything.',
      },
    ],
  },

  trick: {
    id: 'trick',
    shots: [
      {
        img: 'baron.jpg',
        d: 5.0,
        who: 'The Baron',
        cap: '\u201cCousin. The doctor tells me the worst.\u201d',
      },
      {
        img: 'baron.jpg',
        d: 5.6,
        who: 'The Baron',
        cap: '\u201cParis has the only surgeon who can save the leg. And your debts\u2026 we\u2019ll speak of them later.\u201d',
      },
      {
        img: 'ledger.jpg',
        d: 4.8,
        cap: '\u201cI still owe you?\u201d \u201cOh, terribly.\u201d',
      },
      {
        img: 'ledger.jpg',
        d: 5.2,
        cap: 'The Baron pays for everything. The surgeons. The journey. The debts. On one condition.',
      },
      {
        img: 'doctor-line.jpg',
        d: 5.2,
        who: 'Bart',
        cap: '\u201cGo to my cousin. He\u2019ll look after you, my boy.\u201d',
      },
      {
        img: 'cart.jpg',
        d: 5.2,
        sfx: 'crowdMurmur',
        cap: 'They carry him out, bed and all. In the cart he waves his goblet at the road.',
      },
      {
        img: 'corridor.jpg',
        d: 5.6,
        cap: 'In the corridor, Jack watches. No expression. He is holding the lance.',
      },
    ],
  },

  jack: {
    id: 'jack',
    shots: [
      {
        img: 'herald.jpg',
        d: 4.8,
        sfx: 'trumpet',
        who: 'The Herald',
        cap: '\u201cSir Bartholomew is called to the lance!\u201d',
      },
      {
        img: 'stand.jpg',
        d: 5.0,
        who: 'The Baron',
        cap: '\u201cA forfeit, surely. Such a shame.\u201d',
      },
      {
        img: 'jack-steps.jpg',
        d: 4.8,
        who: 'The Marshal',
        cap: '\u201cNo knight, no lance. Unless his house sends another.\u201d',
      },
      {
        img: 'jack-steps.jpg',
        d: 5.2,
        who: 'Jack',
        cap: '\u201cI carry his lance.\u201d',
      },
      {
        img: 'mounted.jpg',
        d: 5.8,
        cap: 'Two grooms lift him into Bart\u2019s saddle. The armour is far too big. The helm spins when he nods.',
      },
    ],
  },

  training: {
    id: 'training',
    shots: [
      {
        img: 'training-yard.jpg',
        d: 4.4,
        sfx: 'crowdMurmur',
        who: 'The practice yard',
        cap: 'Behind the inn: a pell, a split-rail fence, and a lane of packed sand that belongs to nobody.',
      },
      {
        img: 'practice-pell.jpg',
        d: 4.6,
        who: 'The master-at-arms',
        cap: 'Three taps make a pass. Gallop, aim, strike. The pell keeps no score, and no one writes down how you do.',
      },
    ],
  },

  knighthood: {
    id: 'knighthood',
    shots: [
      {
        img: 'ch2-hall.jpg',
        d: 5.0,
        sfx: 'crowdMurmur',
        cap: 'Vaudrecourt, 1516. A sword, a cushion, and a Baron who has just thought of something.',
      },
      {
        img: 'ch2-hall.jpg',
        d: 5.6,
        who: 'The Baron',
        cap: '\u201cKneel, squire.\u201d The flat of Bart\u2019s own blade, on both shoulders. \u201cSir Jacques of Montr\u00e9sor.\u201d',
      },
      {
        img: 'ch2-hall.jpg',
        d: 5.4,
        sfx: 'trumpet',
        cap: 'The hall applauds a knight wearing another man\u2019s armour and another man\u2019s name. Nobody laughs. That is worse.',
      },
      {
        img: 'ch2-armour.jpg',
        d: 5.2,
        sfx: 'thump',
        cap: 'The helm turns round when he nods. Mildahouse sighs, and lets him climb up her neck anyway.',
      },
      {
        img: 'ch2-armour.jpg',
        d: 5.4,
        who: 'The Baron',
        cap: '\u201cYour pay. Half, for the household.\u201d Counted out on the steps, in front of the grooms, where everyone can see it is fair.',
      },
    ],
  },

  inn: {
    id: 'inn',
    shots: [
      {
        img: 'ch2-inn.jpg',
        d: 5.4,
        sfx: 'crowdMurmur',
        cap: 'The inn by the Paris gate. A candle, a bill, and a sword across his knees.',
      },
      {
        img: 'ch2-inn.jpg',
        d: 5.2,
        cap: 'He is nobody\u2019s squire now. He is still carrying somebody else\u2019s steel.',
      },
      {
        img: 'ch2-charles.jpg',
        d: 4.6,
        sfx: 'harpCut',
        who: 'Charles de Wierd',
        cap: '\u201cI FOUND HIM!\u201d The door bangs. \u201cBart! Heading for the castle! Tonight!\u201d',
      },
      {
        img: 'ch2-charles.jpg',
        d: 5.0,
        cap: 'Nobody in the taproom looks up. Charles is very used to this.',
      },
      {
        img: 'ch2-dawn.jpg',
        d: 5.8,
        sfx: 'harp',
        cap: 'The sword goes back in its sheath. In the morning there is a road, and the Baron\u2019s half of everything waiting at the end of it.',
      },
    ],
  },

  // Chapter Three: the Field of the Cloth of Gold, 1520. Canon: docs/PLOT.md
  // (the squire beats Charles Brandon and sets out to reach Bart); docs/COMEDY.md
  // (the Tourist and the Influencer at the Cloth of Gold).
  cloth: {
    id: 'cloth',
    shots: [
      {
        img: 'ch3-field.jpg',
        d: 5.0,
        sfx: 'crowdMurmur',
        cap: 'Near Calais, June 1520. Two kings, one field, and enough gold cloth to roof a cathedral.',
      },
      {
        img: 'ch3-field.jpg',
        d: 5.4,
        cap: 'The English have built a palace of canvas. The French have built a bigger one out of spite. Bayard walks the lists and pretends not to be impressed.',
      },
      {
        img: 'ch3-field.jpg',
        d: 5.6,
        cap: 'A man in outlandish short clothes explains the whole tournament to a woman holding a small glowing slab at the sky. Nobody at court can see them. She has no signal. She keeps filming.',
      },
      {
        img: 'ch3-duke.jpg',
        d: 5.0,
        who: 'Bayard',
        cap: '\u201cThe English duke is the one to watch. Do not try to be clever with him. You are not built for clever.\u201d',
      },
      {
        img: 'ch3-duke.jpg',
        d: 5.2,
        who: 'Charles Brandon',
        cap: '\u201cAmboise,\u201d says the English duke. \u201cI remember the armour. I remember the boy inside it, too.\u201d',
      },
    ],
  },

  clothEnd: {
    id: 'clothEnd',
    shots: [
      {
        img: 'ch3-duke.jpg',
        d: 5.2,
        cap: 'The English duke sits in the sand of the Cloth of Gold and laughs until he has to lean on his sword. Then he points south, where the road runs to Paris, and beyond it to Italy.',
      },
      {
        img: 'ch3-road.jpg',
        d: 5.4,
        who: 'Bayard',
        cap: '\u201cYou ride with me,\u201d says Bayard. \u201cThe king goes to war, and I go where the king goes. Keep your lance dry and your mouth shut.\u201d',
      },
      {
        img: 'ch3-road.jpg',
        d: 5.6,
        cap: 'South of the silk, the road is just a road again. Bart\u2019s goblet is in the saddlebag. Jack has not drunk from it.',
      },
    ],
  },

  // Chapter Four: Pavia, 1524\u201326. Canon: docs/PLOT.md (Bayard dies, the king is
  // captured, the fake-death knight and Charles de Wierd), docs/CH2_PARIS.md
  // (the paid knight and the open question of what he knows).
  pavia: {
    id: 'pavia',
    shots: [
      {
        img: 'ch4-pavia.jpg',
        d: 5.2,
        sfx: 'thump',
        cap: 'Italy, 1524. A hand-gun finds Bayard on a road, and the bravest knight in France dies in the mud with his men around him.',
      },
      {
        img: 'ch4-pavia.jpg',
        d: 5.2,
        cap: 'Pavia, the next spring. The king fights on foot among the walls and is taken alive. The court will spend a year learning the word \u201cransom\u201d.',
      },
      {
        img: 'ch4-pavia.jpg',
        d: 5.6,
        cap: 'The squire who followed Bayard south is a knight with a company of his own now, in Bart\u2019s old harness let out at the shoulders. The lists at Pavia are still standing when the smoke clears.',
      },
    ],
  },

  fakedeath: {
    id: 'fakedeath',
    shots: [
      {
        img: 'ch4-pavia.jpg',
        d: 5.2,
        cap: 'The last rider goes into the sand and the lists go quiet. He does not reach for his sword. He reaches into his saddlebag, takes out a folded letter, and says the thing he was paid to say: \u201cLord Bart Sheen is dead.\u201d',
      },
      {
        img: 'ch4-sword.jpg',
        d: 5.4,
        cap: 'The room is small, the candle short. The sword comes out of its sheath and lies across his knees. It is not the Baron\u2019s. It was never the Baron\u2019s.',
      },
      {
        img: 'ch4-charles.jpg',
        d: 4.8,
        sfx: 'harpCut',
        who: 'Charles de Wierd',
        cap: '\u201cI FOUND HIM!\u201d The door bangs. \u201cAlive! At Sampsonne! Bart is ALIVE!\u201d',
      },
      {
        img: 'ch4-charles.jpg',
        d: 5.2,
        cap: 'In the whole of Italy there is nobody to hear Charles de Wierd except the one person in the room. Charles does not notice that either.',
      },
      {
        img: 'ch4-road.jpg',
        d: 5.8,
        sfx: 'harp',
        cap: 'The sword goes back in its sheath. The candle is still burning when the door closes. In the morning there is a road to Ch\u00e2teau de Sampsonne, and Jack is on it.',
      },
    ],
  },

  // Chapter Five: Fontainebleau, the 1530s, and the crowning at Chateau de
  // Sampsonne. Canon: docs/PLOT.md (court factions, Catherine's favour, pursuit
  // to Sampsonne, Bart King by being "just there", the crown he keeps offering
  // the Baron who never hears), docs/CH2_PARIS.md (the king chokes on a piece of
  // chicken; Jack in the box; the "just there" family stills), docs/SQUIRE_STYLE.md
  // (the Historian learns to relax), docs/CHARACTERS.md (Cellini's Montresor tilt).
  fontaine: {
    id: 'fontaine',
    shots: [
      {
        img: 'ch5-fontaine.jpg',
        d: 5.2,
        sfx: 'crowdMurmur',
        cap: 'Fontainebleau, the 1530s. The king has built a palace with a forest on one side and a court on the other, and the court has factions the way a forest has wolves.',
      },
      {
        img: 'ch5-fontaine.jpg',
        d: 5.6,
        cap: 'The squire is a knight with a company of his own now, in Bart\u2019s old harness let out at the shoulders. He has followed every rumour of Bart from Italy to this courtyard. The lists at Fontainebleau open for the king\u2019s favourites.',
      },
      {
        img: 'ch5-court.jpg',
        d: 5.4,
        cap: 'A woman in black watches from the gallery and misses nothing. Catherine de\u2019 Medici keeps a patient, dangerous favour for those who are worth it. Behind the stands a goldsmith is casting a plain belt buckle in gold and calling it \u201cthe Montr\u00e9sor tilt\u201d.',
      },
      {
        img: 'ch5-court.jpg',
        d: 4.8,
        sfx: 'harpCut',
        who: 'The Historian',
        cap: '\u201cWhatever you do,\u201d says a man in a plain coat, waving both arms at the fence, \u201cdo NOT change 1559!\u201d Nobody at court can see him. Jack calmly keeps polishing his lance. The man lowers his arms, and takes a proper breath for the first time in years.',
      },
      {
        img: 'ch5-fontaine.jpg',
        d: 5.0,
        who: 'Henri',
        cap: '\u201cMy father says you never speak,\u201d says the king\u2019s son from the royal stand. \u201cI have never liked a loud opponent.\u201d',
      },
    ],
  },

  crown: {
    id: 'crown',
    shots: [
      {
        img: 'ch5-road.jpg',
        d: 5.4,
        cap: 'The road south from Fontainebleau runs through the forest and ends at the walls of Ch\u00e2teau de Sampsonne. A king is visiting the castle this week, and the gate is shut to everyone else.',
      },
      {
        img: 'ch5-road.jpg',
        d: 5.2,
        cap: 'At dinner in the great hall the visiting king laughs at the wrong moment, and a piece of chicken does what no lance could. The castle needs a royal in the room, at once.',
      },
      {
        img: 'ch5-chest.jpg',
        d: 5.4,
        cap: 'There is a chest by the cart at the castle gate, exactly the size of a quiet knight. The lid shuts. The chest is carried inside, past two guards, and nobody looks at it twice.',
      },
      {
        img: 'ch5-chest.jpg',
        d: 5.2,
        cap: 'The family is consulted. The stills come out one by one: the Old King (\u201cThe Crusades. And wine.\u201d). His son, a prince with no titles (\u201cWas in the room.\u201d). Bart\u2019s father, no rank (\u201cAlso in the room.\u201d). Lord Bart (\u201cAsleep in the room.\u201d).',
      },
      {
        img: 'ch5-chest.jpg',
        d: 5.0,
        cap: 'The other branch is laid beside them: the Duchess, the King\u2019s Mistress, the Uncle Duke who married his niece, the Duke\u2019s son, and the Boy King, who is seven.',
      },
      {
        img: 'ch5-chest.jpg',
        d: 5.2,
        sfx: 'thump',
        cap: 'The chest pops open at the worst possible moment, in the middle of the crowning. Nobody looks at the knight in the chest. They are all looking at the crown, which has just been lowered onto the head of Lord Bart Sheen, who woke up in time to be just there.',
      },
      {
        img: 'ch5-chest.jpg',
        d: 5.6,
        cap: 'Bart tries to hand the crown to his cousin. \u201cHere. You take it.\u201d The Baron of Vaudrecourt is explaining, loudly, why the crown is rightfully his, and does not hear a word. Bart tries again. The Baron is still explaining.',
      },
      {
        img: 'ch5-road.jpg',
        d: 5.0,
        sfx: 'harpCut',
        who: 'Charles de Wierd',
        cap: 'Charles de Wierd stands by the throne, ready to congratulate the new king. Nobody has ever seen him. He waits for his moment.',
      },
      {
        img: 'ch5-road.jpg',
        d: 5.6,
        cap: 'The Baron leaves Sampsonne with his ledger under one arm and a list of champions to hire under the other. Behind him, the new king is already trying to give the crown to a passing footman.',
      },
    ],
  },

  // Chapter Six: 1559. Canon: docs/PLOT.md and docs/FINAL_JOUST.md (saving
  // Henri II with Leonardo's helm and Catherine's favour feeds into the battle;
  // the Baron gathers champions; the Final Joust against Bart and its three
  // outcomes: win, lose, yield).
  paris1559: {
    id: 'paris1559',
    shots: [
      {
        img: 'ch6-paris.jpg',
        d: 5.2,
        sfx: 'crowdMurmur',
        cap: 'Paris, rue Saint-Antoine, June 1559. The king rides in the lists to mark a peace and a wedding. The king is Henri, who was once a rival at Fontainebleau, and who has been a friend ever since.',
      },
      {
        img: 'ch6-paris.jpg',
        d: 4.8,
        sfx: 'harpCut',
        who: 'The Historian',
        cap: '\u201cDo NOT change 1559!\u201d A man in a plain coat is jumping up and down at the barrier. Nobody at court can see him. Jack calmly keeps polishing his lance. The man slows down, takes a breath, and lets out a long sigh.',
      },
      {
        img: 'ch6-paris.jpg',
        d: 5.6,
        cap: 'The Scots Guard rides at the king in the last pass. The lance comes in low and fast where no lance should be. Jack is already moving. The little brass wing on Leonardo\u2019s helm takes the splinters, and the king sits up in the royal box, alive.',
      },
      {
        img: 'ch6-paris.jpg',
        d: 5.2,
        cap: 'In the front row a man in outlandish short clothes is eating an apple. He opens his mouth to say something about Pavia, looks at Jack, and closes it again. Nobody at court can see him either.',
      },
      {
        img: 'ch6-battle.jpg',
        d: 5.6,
        cap: 'That night the news comes from Sampsonne. The Baron of Vaudrecourt has gathered champions and a weak claim, and the lists below the castle wall are the battlefield now. The road from Paris is not long. The last rider on them is the one Jack has been looking for since 1515.',
      },
    ],
  },

  finalWin: {
    id: 'finalWin',
    shots: [
      {
        img: 'ch6-final.jpg',
        d: 5.4,
        sfx: 'crowdMurmur',
        cap: 'The last pass of the last tilt. Lord Bart Sheen is healed and sober and rides at his true best \u2014 luck is no longer needed. Then his feet leave the stirrups, and he lands in the sand at Sampsonne with a sound like an old friend come home.',
      },
      {
        img: 'ch6-final.jpg',
        d: 5.2,
        sfx: 'harp',
        who: 'Bart',
        cap: '\u201cThe sun was in my goblet,\u201d says Bart, sitting up in the sand and laughing. Then, quieter, so only the lists can hear: \u201cI knew you would come, my boy.\u201d',
      },
      {
        img: 'ch6-road.jpg',
        d: 5.8,
        sfx: 'harp',
        cap: 'The Baron\u2019s claim folds with the last lance. Bart hands his cousin a purse and tells him to go home, and the Baron does not hear it. The knight and the squire ride out together. There is a goblet in the saddlebag, and the road goes anywhere.',
      },
    ],
  },

  finalLose: {
    id: 'finalLose',
    shots: [
      {
        img: 'ch6-final.jpg',
        d: 5.4,
        sfx: 'thump',
        cap: 'The last pass of the last tilt comes back faster than any lance Jack has ever met. He lands in the sand at Sampsonne. Above him, Lord Bart Sheen sits straight in the saddle, healed and sober and unbeaten.',
      },
      {
        img: 'ch6-final.jpg',
        d: 5.6,
        who: 'Bart',
        cap: 'Bart rides back slowly, looking down at the boy he knocked down \u2014 at every pass the boy got through, at how hard he fought. Then he turns his horse to face the Baron\u2019s stand. \u201cThe boy has paid,\u201d he says. \u201cAll of it. The debt is mine.\u201d',
      },
      {
        img: 'ch6-road.jpg',
        d: 5.8,
        sfx: 'harp',
        cap: 'The Baron is still asking where his champion is going. Bart leans down from the saddle and lifts his visor to the knight in the dust. \u201cWell, my boy,\u201d he says. \u201cYou look like you could use a drink.\u201d',
      },
    ],
  },

  finalYield: {
    id: 'finalYield',
    shots: [
      {
        img: 'ch6-final.jpg',
        d: 5.4,
        cap: 'The last pass of the last tilt. The squire reins in before the distance closes. He walks his horse to the barrier, lifts his visor, and speaks \u2014 not to Bart, but to the Baron of Vaudrecourt. It is the first time he has spoken to anyone but his knight.',
      },
      {
        img: 'ch6-final.jpg',
        d: 5.8,
        who: 'The Squire',
        cap: '\u201cSurgeons, Paris: paid,\u201d he says. \u201cSquire: received.\u201d He reads the ledger aloud, every line, to the whole lists. The Baron\u2019s steward goes pale. The nobles turn. The champions ask about back pay.',
      },
      {
        img: 'ch6-road.jpg',
        d: 5.8,
        sfx: 'harp',
        cap: 'The Baron is exposed, the claim is in the sand, and the crown is being handed by Bart to a passing footman who does not know what to do with it. Bart looks at his squire and grins. \u201cYou can talk?\u201d he says. \u201cNow and then,\u201d says the squire, and the lists will never be quiet about it.',
      },
    ],
  },

  // The other endings (docs/STORY_BIBLE.md \u00a78b\u20138c). They reuse the painted
  // plates already in the book: the throne room, the ledger, the herald, the
  // road out of Sampsonne.
  alt1: {
    id: 'alt1',
    shots: [
      {
        img: 'ch5-chest.jpg',
        d: 5.2,
        sfx: 'crowdSwell',
        cap: 'The last pass of the last tilt. The squire puts the Baron\u2019s champion in the sand, and the claim goes into the sand with him. At the high table above the lists, Lord Bart Sheen has not looked up from his plate.',
      },
      {
        img: 'ch5-chest.jpg',
        d: 5.2,
        cap: 'The crown is found on the chair where Bart left it. He hands it to the five-year-old heir, the only royal in the room with clean hands, and names the squire protector of the realm. The boy is already bored.',
      },
      {
        img: 'ch6-road.jpg',
        d: 5.6,
        sfx: 'harp',
        cap: 'The feast starts again before the dust has settled. The squire fills a goblet from the jug \u2014 water, not wine \u2014 and hands it to his knight. Bart drinks it anyway, and calls for a song.',
      },
    ],
  },

  alt2: {
    id: 'alt2',
    shots: [
      {
        img: 'ch5-chest.jpg',
        d: 5.2,
        sfx: 'crowdMurmur',
        cap: 'The Baron\u2019s champion wins the last pass. The Baron of Vaudrecourt is crowned at Sampsonne before the dust has settled. It is the first time anyone has seen him smile, and the smile does not last.',
      },
      {
        img: 'herald.jpg',
        d: 5.8,
        cap: 'The herald reads the old charter in a voice that carries: whoever takes the crown by force takes the family name with it, and the curse that goes with the name. The Baron asks who is talking. Then he asks who is listening. Then he stops asking and starts watching the doors.',
      },
      {
        img: 'ch6-road.jpg',
        d: 5.6,
        sfx: 'harp',
        cap: 'By evening he has locked himself in the royal chamber and is counting the guards twice. Bart and the squire ride out through the gate, past Charles de Wierd, who waves. Nobody waves back.',
      },
    ],
  },

  alt3: {
    id: 'alt3',
    shots: [
      {
        img: 'ledger.jpg',
        d: 5.2,
        cap: 'Before the last tilt, the squire rides to the Baron\u2019s stand and speaks. It is the first time he has spoken to anyone but his knight. \u201cThe Baron keeps a ledger. I ask for an audit.\u201d',
      },
      {
        img: 'ledger.jpg',
        d: 5.8,
        cap: 'He reads it out, line by line. Lord Bart Sheen\u2019s debts: paid, years ago. Beside them, in a neat hand: \u201cSquire: received.\u201d The nobles turn. The champions ask about back pay. The steward goes pale and looks at the gate.',
      },
      {
        img: 'ch6-road.jpg',
        d: 5.6,
        sfx: 'harp',
        who: 'Bart',
        cap: '\u201cSo I\u2019m rich?\u201d says Bart, reading over the squire\u2019s shoulder. \u201cNo. Sober.\u201d \u201c\u2026That\u2019s a close one.\u201d',
      },
    ],
  },

  altA: {
    id: 'altA',
    shots: [
      {
        img: 'ch5-chest.jpg',
        d: 5.2,
        cap: 'The battle is won and the lists are quiet. The Baron has gone off to count the wages he owes his champions, which will take him a while. The throne room at Sampsonne is empty except for the dust and Lord Bart Sheen, who is not sitting on the throne because he is looking for a cushion.',
      },
      {
        img: 'ch5-chest.jpg',
        d: 5.4,
        cap: 'The door opens. The five-year-old heir is looking for his ball. It has rolled behind the throne. He is the only royal in the room, so the crown goes on the nearest head, and the nearest head is his.',
      },
      {
        img: 'ch5-chest.jpg',
        d: 5.6,
        sfx: 'harp',
        cap: 'The boy-king knights the squire on the spot. The sword is too long for him, so Bart holds it too. The squire gives the smallest nod \u2014 the first crack in his calm all game \u2014 and Bart cheers loudest.',
      },
    ],
  },

  altB: {
    id: 'altB',
    shots: [
      {
        img: 'ch5-chest.jpg',
        d: 5.2,
        cap: 'Bart sits under the crown at Sampsonne and tries to hand it to the Baron. The Baron is shouting \u201cGive me the crown!\u201d at the top of his voice and does not hear a word. Bart tries again. Nothing.',
      },
      {
        img: 'ch5-chest.jpg',
        d: 5.4,
        who: 'Charles de Wierd',
        cap: 'Charles de Wierd is the only man in the hall who is listening. Bart turns round, sees a friendly face for the first time in years, and hands him the crown by accident. \u201cYou called?\u201d says Charles.',
      },
      {
        img: 'ch6-road.jpg',
        d: 5.6,
        sfx: 'harp',
        cap: 'King Charles\u2019s first decree is a holiday in his own honour. Nobody comes. Bart and the squire ride out through the gate while the Baron is still shouting. Behind them, Charles waves at the horses.',
      },
    ],
  },

  jokeTourist: {
    id: 'jokeTourist',
    shots: [
      {
        img: 'ch6-paris.jpg',
        d: 5.2,
        sfx: 'crowdMurmur',
        cap: 'A man in outlandish short clothes steps out of the crowd at Sampsonne \u2014 the same Tourist who was in the front row at the Cloth of Gold and at Paris \u2014 holding a glowing slab. \u201cSelfie with the king?\u201d he asks, and turns the slab round to show Bart\u2019s face in it.',
      },
      {
        img: 'ch5-chest.jpg',
        d: 5.2,
        cap: 'Bart thinks it is a magic mirror. He toasts it. He knights it, tapping it once on each shoulder. The Tourist looks at the squire for help. Nobody looks at the Tourist.',
      },
      {
        img: 'ch5-chest.jpg',
        d: 5.4,
        sfx: 'harp',
        cap: 'The squire takes the slab, calmly, and puts it in the saddlebag. The Tourist is left holding the apple he brought.',
      },
    ],
  },

  jokeInspector: {
    id: 'jokeInspector',
    shots: [
      {
        img: 'ch5-court.jpg',
        d: 5.2,
        cap: 'A man in a hard hat walks into the throne room at Sampsonne holding a clipboard. The court has never seen him. The man condemns the castle on the spot: \u201cZero fire exits.\u201d',
      },
      {
        img: 'ch5-chest.jpg',
        d: 5.4,
        sfx: 'crowdSwell',
        cap: 'Bart is sorry to see the castle go. That night he throws a farewell party in the courtyard, with a band, three courses, and a toast to the building.',
      },
      {
        img: 'ch6-road.jpg',
        d: 5.4,
        sfx: 'harp',
        cap: 'In the morning the notice is nailed to the gate with the Baron\u2019s name on it. The Baron reads it twice and looks for someone to shout at. The man in the hard hat is already on the road.',
      },
    ],
  },

  jokeShorts: {
    id: 'jokeShorts',
    shots: [
      {
        img: 'ch6-road.jpg',
        d: 5.0,
        cap: 'A time traveller in a plain coat stops the squire by the stable at Sampsonne. \u201cHistory remembers you for one thing,\u201d he says. He does not get to finish.',
      },
      {
        img: 'fall-hay.jpg',
        d: 5.4,
        sfx: 'thump',
        cap: 'Cut to Tancrede the horse, who has found a small boy with a great deal of hair and has taken a firm hold on his shorts. \u00ab Monsieur ! Le cheval ! Il a mang\u00e9 mon short ! \u00bb \u201cSir! The horse! He ate my shorts!\u201d',
      },
      {
        img: 'ch6-road.jpg',
        d: 5.6,
        sfx: 'harp',
        who: 'Bart',
        cap: 'Bart looks at the boy, then at the horse, then at the goblet in his hand. \u201c\u2026Is that ale?\u201d Roll credits.',
      },
    ],
  },
};

/* ------------------------------------------------- painted interludes */

// Every chapter has its own painted plates. Rival introductions and the pass
// after a tilt are cutscenes now: they auto-advance like the chapter scenes,
// instead of asking the player to click through a stack of text cards.
const CHAPTER_PLATES = {
  1: ['stand.jpg', 'mounted.jpg', 'fall-lists.jpg', 'herald.jpg', 'ledger.jpg'],
  2: ['ch2-dawn.jpg', 'ch2-inn.jpg', 'ch2-hall.jpg', 'ch2-armour.jpg', 'ch2-charles.jpg'],
  3: ['ch3-field.jpg', 'ch3-road.jpg', 'ch3-duke.jpg'],
  4: ['ch4-pavia.jpg', 'ch4-road.jpg', 'ch4-charles.jpg', 'ch4-sword.jpg'],
  5: ['ch5-court.jpg', 'ch5-road.jpg', 'ch5-fontaine.jpg', 'ch5-chest.jpg'],
  6: ['ch6-paris.jpg', 'ch6-road.jpg', 'ch6-battle.jpg', 'ch6-final.jpg'],
};

const shotTime = (text, min = 3.4, max = 6.4) => Math.max(min, Math.min(max, 0.9 + String(text || '').length / 34));

/** Turn a rival's story panels into a painted, auto-advancing cutscene. */
export function storyScene(panels, chapterN, id = 'story') {
  const pool = CHAPTER_PLATES[chapterN] || CHAPTER_PLATES[1];
  const shots = (panels || []).map((p, i) => ({
    img: pool[i % pool.length],
    d: shotTime(p.text),
    who: p.title || p.kicker || '',
    cap: p.text || '',
  }));
  return { id, shots };
}

/** The short painted interlude after a tilt, win or lose. */
export function resultScene({ chapterN, rival, win, text }) {
  const pool = CHAPTER_PLATES[chapterN] || CHAPTER_PLATES[1];
  const img = win ? pool[0] : pool[Math.min(1, pool.length - 1)];
  const cap = text || (win
    ? 'You put ' + rival.name + ' in the sand. The purse is counted out before the dust settles.'
    : 'You hit the sand. ' + rival.name + ' rides on, and the next pass is still yours to win.');
  return {
    id: 'result',
    shots: [
      {
        img,
        d: shotTime(cap, 4.0, 6.6),
        sfx: win ? 'crowdSwell' : 'thump',
        who: rival.name,
        cap,
      },
    ],
  };
}

/** The training yard opens with its own two painted plates. */
export function trainingScene() {
  return SCENES.training;
}

/* --------------------------------------------------------------- plates */

const plates = new Map();

function plate(file) {
  let img = plates.get(file);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = ART + file;
    plates.set(file, img);
  }
  return img;
}

function drawPlate(g, img, W, SH, zoom, dir, alpha) {
  if (!img.complete || !img.naturalWidth) return false;
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const scale = Math.max(W / iw, SH / ih) * zoom;
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = (W - dw) / 2 + dir * W * 0.012;
  const dy = (SH - dh) / 2;
  g.globalAlpha = alpha;
  g.drawImage(img, dx, dy, dw, dh);
  g.globalAlpha = 1;
  return true;
}

/* --------------------------------------------------------------- player */

export function playScene(scene, onDone) {
  unlock();
  scene.shots.forEach((s) => plate(s.img));

  const wrap = document.createElement('div');
  wrap.id = 'scene';
  wrap.dataset.scene = scene.id || '';
  wrap.innerHTML =
    '<canvas></canvas>' +
    '<div class="scene-cap"><b></b><p></p><span class="scene-hint">tap to continue</span></div>' +
    '<button class="scene-skip">Skip \u203a</button>';
  document.body.appendChild(wrap);

  const cv = wrap.querySelector('canvas');
  const g = cv.getContext('2d');
  const capB = wrap.querySelector('.scene-cap b');
  const capP = wrap.querySelector('.scene-cap p');
  let W = 1;
  let H = 1;
  let vignette = null;

  const motes = Array.from({ length: 22 }, (_, i) => ({
    x: ((i * 977) % 1000) / 1000,
    y: ((i * 613) % 1000) / 1000,
    r: 0.6 + ((i * 37) % 10) / 10,
    sp: 0.004 + ((i * 13) % 10) / 1600,
  }));

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, W <= 560 ? 1.5 : 2);
    W = window.innerWidth;
    H = window.innerHeight;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sh = H * 0.75;
    vignette = g.createRadialGradient(W / 2, sh * 0.46, Math.min(W, sh) * 0.24, W / 2, sh * 0.46, Math.max(W, sh) * 0.76);
    vignette.addColorStop(0, 'rgba(58,42,18,0)');
    vignette.addColorStop(0.72, 'rgba(58,42,18,0.06)');
    vignette.addColorStop(1, 'rgba(58,42,18,0.34)');
  }
  fit();
  window.addEventListener('resize', fit);

  let index = 0;
  let t0 = performance.now();
  let prevIndex = -1;
  let prevAt = 0;
  let raf = 0;
  let done = false;

  function current() {
    return scene.shots[index];
  }

  function show() {
    const s = current();
    capB.textContent = s.who || '';
    capB.style.display = s.who ? 'block' : 'none';
    capP.textContent = s.cap || '';
    if (s.sfx && Sfx[s.sfx]) Sfx[s.sfx]();
    t0 = performance.now();
  }

  function finish() {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', fit);
    wrap.remove();
    if (onDone) onDone();
  }

  function next() {
    if (done) return;
    if (index >= scene.shots.length - 1) {
      finish();
      return;
    }
    prevIndex = index;
    prevAt = performance.now();
    index += 1;
    show();
  }

  wrap.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.scene-skip')) return;
    next();
  });
  wrap.querySelector('.scene-skip').addEventListener('click', (e) => {
    e.stopPropagation();
    finish();
  });

  function frame(now) {
    if (done) return;
    const s = current();
    const since = (now - t0) / 1000;
    if (since > s.d) {
      next();
      if (done) return;
    }
    const shot = current();
    const k = Math.min(1, (now - t0) / 1000 / shot.d);
    const sh = H * 0.75;
    const dir = index % 2 ? -1 : 1;
    const zoom = 1.03 + k * 0.07;

    g.clearRect(0, 0, W, H);
    g.fillStyle = '#efe2c1';
    g.fillRect(0, 0, W, H);

    // crossfade from the outgoing plate
    let faded = false;
    if (prevIndex >= 0) {
      const out = 1 - Math.min(1, (now - prevAt) / 420);
      if (out > 0) {
        const p = scene.shots[prevIndex];
        drawPlate(g, plate(p.img), W, sh, 1.1, prevIndex % 2 ? -1 : 1, out);
      }
    }
    faded = drawPlate(g, plate(shot.img), W, sh, zoom, dir, 1);

    if (!faded) {
      // still loading: a plain parchment leaf
      const leaf = g.createLinearGradient(0, 0, 0, sh);
      leaf.addColorStop(0, '#f2e6c8');
      leaf.addColorStop(1, '#d9c08a');
      g.fillStyle = leaf;
      g.fillRect(0, 0, W, sh);
    }

    // light and dust over the plate
    g.fillStyle = vignette;
    g.fillRect(0, 0, W, sh);
    g.fillStyle = 'rgba(255,240,196,0.5)';
    for (const m of motes) {
      const x = (m.x * W + now / 1000 * m.sp * W * 0.4) % W;
      const y = (m.y * sh + Math.sin(now / 900 + m.x * 9) * 6 + sh - now / 1000 * m.sp * sh * 0.5) % sh;
      g.beginPath();
      g.arc(x, y, m.r, 0, 7);
      g.fill();
    }

    // gilt frame and a thin progress rule
    g.strokeStyle = 'rgba(201,162,39,0.45)';
    g.lineWidth = 1.4;
    g.strokeRect(9.5, 9.5, W - 19, sh - 19);
    g.strokeStyle = 'rgba(255,248,226,0.3)';
    g.lineWidth = 1;
    g.strokeRect(13.5, 13.5, W - 27, sh - 27);
    g.fillStyle = 'rgba(201,162,39,0.55)';
    g.fillRect(0, 0, W * ((index + k) / scene.shots.length), 2.5);

    raf = requestAnimationFrame(frame);
  }

  show();
  raf = requestAnimationFrame(frame);
}
