// The story, kept as data so the engine stays testable and the prose stays in
// one place. Canon follows joustline/docs (Story Bible v0.4, locked):
// Lord Bart Sheen, Tancrede, the Baron of Vaudrecourt and his ledger, the
// burned inn on the Loire road, "a Charles Horse", and Jack.
//
// House rules from those notes:
//  - comedy and tragedy in the same breath, puns never explained;
//  - no narrator explains a reference, a backstory or a twist;
//  - the squire speaks only to Bart — and, once, at the very end of the game;
//  - Bart is never named as anything but Lord Bart Sheen.

export const PROLOGUE = [
  {
    kicker: 'Montrésor, 1515',
    title: 'The boy who held the horse',
    text:
      'A coaching inn burned on the Loire road six winters ago. Everyone ran. A soaked knight on the wrong road found the only one who did not: a boy with both hands on a panicking bridle, waiting for the smoke to decide.',
  },
  {
    kicker: 'Montrésor',
    title: 'Won at dice',
    text:
      'Lord Bart Sheen tells the court he won the boy at dice. He tells it louder the more he drinks. Nobody asks why he bought the horse the next morning with money he did not have.',
  },
  {
    kicker: 'Chapter One',
    title: 'Jack',
    text:
      'You are sixteen. Bart calls you Jack \u2014 he gave you the name, and never asked whether you wanted another. You hand up lances, tighten straps, rub the knot out of a knight\u2019s leg before a crowd, and keep Tancrede from biting the steward. Bart wins. Bart takes the credit. You keep the horse calm.',
  },
  {
    kicker: 'Chapter One',
    title: 'Tourney day at Amboise',
    text:
      'The bell is already ringing. Bart is asleep across the bed with his boots on, a goblet in one hand and two ladies of the court snoring in harmony beside him. The tent pole is papered with IOUs. His title is very old. His money is very gone.',
  },
];

// Kept as the readable spine of the chapter; the game itself plays these beats
// as cutscenes in js/scenes.js.
const CHAPTER_BEATS = [
  {
    kicker: 'The Lists',
    title: 'A real one',
    text:
      'Third pass. Bart is winning and telling the stands about it. Then his leg seizes \u2014 not the dinner kind, the real kind \u2014 and the best lance in France goes over the barrier into the hay.',
  },
  {
    kicker: 'The Tent',
    title: 'A Charles Horse',
    text:
      '\u201cYou may never walk again,\u201d says the Baron\u2019s doctor, arriving before anyone sent for him. \u201cA Charles Horse, this severe.\u201d From the doorway: \u201cYou called?\u201d Nobody looks up.',
  },
  {
    kicker: 'The Tent',
    title: 'Is that ale?',
    text:
      'Bart gets up. Bart walks to the ale. Two servants pin him down and the doctor wraps the leg twice as tight. In the shadows the Baron turns a page in a small black ledger. It says PAID. It has said PAID for years.',
  },
  {
    kicker: 'The Trick',
    title: 'One condition',
    text:
      'Paris has the only surgeon who can save the leg. The Baron will pay for everything \u2014 the surgeons, the journey, the debts \u2014 on one condition. Bart argues until he is too weak to argue. \u201cGo to my cousin,\u201d he says at last, through his teeth. \u201cHe\u2019ll look after you, my boy.\u201d',
  },
  {
    kicker: 'The Lists',
    title: 'No knight, no lance',
    text:
      'A cart rolls away down the road to Paris, Bart in the bed of it, waving his goblet. The marshal spreads his hands. \u201cUnless his house sends another.\u201d The Baron smiles and calls it a forfeit. Jack steps forward with Bart\u2019s lance. \u201cI carry his lance.\u201d',
  },
  {
    kicker: 'The Lists',
    title: 'Six riders',
    text:
      'The armour is too big. The helm turns round when you nod. Tancrede knows the way and does not need you to steer. Six riders stand between this house and its honour. Put them in the sand and the court will have to learn your name \u2014 not his.',
  },
];

// Chapter One closes on the canon end beat (docs/scenes/CH1_JACK_FINALE.md):
// the borrowed armour, the clean hit, and the marshal's last line.
export const FINALE_BEATS = [
  {
    kicker: 'The Lists',
    title: 'The Baron\u2019s champion',
    text:
      'The last rider goes into the sand in the Baron\u2019s own colours. The stands are quiet. The Baron\u2019s goblet stops halfway to his mouth, then finishes the journey, because a Baron never wastes wine.',
  },
  {
    kicker: 'The Ledger',
    title: 'Squire: received',
    text:
      'A page slips out of the small black ledger and lies in the dirt: \u201cSurgeons, Paris: paid. Squire: received.\u201d You read it twice. You put it in your glove. You say nothing, because there is no one to say it to.',
  },
  {
    kicker: 'The Lists',
    title: 'Wedged in the saddle',
    text:
      'Tancrede stops at the far end. You do not move, because the armour is wedged in the saddle. The helm slowly turns backward. The crowd waits.',
  },
  {
    kicker: 'The Herald',
    title: 'A clean hit',
    text:
      '\u201cA hit! A clean hit for the house of Bartholomew!\u201d You tip sideways, stuck, hanging off the horse at an angle. The marshal shouts the last line of the chapter: \u201cSomebody please help Jack off the horse!\u201d',
  },
];

export const STORY = {
  sorel: {
    intro: [
      {
        kicker: 'I',
        title: 'Guillaume Sorel',
        text:
          'Champion of the Montrésor fair three years running, and the loudest man in the shire. He has never been unhorsed. He has also never ridden anyone who was not already drunk.',
      },
      {
        kicker: 'I',
        title: 'The goblet',
        text:
          '\u201cA farmer with a long stick,\u201d says Sorel, from behind a goblet he was told not to bring to the lists. Behind him, the Baron\u2019s man is already opening his ledger.',
      },
    ],
    win:
      'Sorel goes over the barrier backwards and lands sitting up, still complaining. The fair learns a new name before anyone can finish saying it was Bart\u2019s idea.',
    loss:
      'Sorel takes the purse and the story. Somewhere in the stands, a page turns.',
  },

  isabeau: {
    intro: [
      {
        kicker: 'II',
        title: 'Isabeau de Loches',
        text:
          'A rival squire with a lance of her own and better boots than yours. She has been taking circuit purses since she was fourteen, while you were holding somebody else\u2019s bridle.',
      },
      {
        kicker: 'II',
        title: 'A reason',
        text:
          '\u201cThey gave you a horse,\u201d she says, eyeing Tancrede. \u201cDid they give you a reason?\u201d You do not answer. You never do. She nods anyway, as though that settled something.',
      },
    ],
    win:
      'She picks herself up, spits sand, and grins at you with nothing actually lost. \u201cAgain. Next fair. Same terms.\u201d Something that will keep you alive for years starts here.',
    loss:
      'Isabeau puts you in the dirt with the calm of someone doing arithmetic. \u201cCome back when your knight is not the one drinking,\u201d she says, and means it kindly.',
  },

  bonnivet: {
    intro: [
      {
        kicker: 'III',
        title: 'Bonnivet',
        text:
          'The admiral keeps riders the way a man keeps hawks: hooded, expensive, and pointed at whatever he wants taken. He has heard Bayard speak well of you, which is exactly why he wants you broken.',
      },
      {
        kicker: 'III',
        title: 'A small book',
        text:
          '\u201cSentiment is a poor shield,\u201d he says, and does not raise his hand to the stands.',
      },
    ],
    win:
      'The admiral\u2019s rider is down and the admiral is already looking past you at the next name on his list. Court men remember who beat them. That is worth more than the purse.',
    loss:
      'Bonnivet does not gloat. He writes something in a small book instead, and you have been entered in it, which is worse than being shouted at.',
  },

  brandon: {
    intro: [
      {
        kicker: 'IV',
        title: 'Charles Brandon',
        text:
          'The English have come with pavilions of silk and a duke who jousts like a war. He looks at your horse, then at you, and decides you are a boy in borrowed steel. He is not wrong about the steel.',
      },
      {
        kicker: 'IV',
        title: 'A sketchbook',
        text:
          '\u201cThey send me a squire,\u201d he says. Behind him a lanky man with a sketchbook is drawing everyone in the stands with enormous overbites.',
      },
    ],
    win:
      'Brandon comes off at the second pass and laughs about it, which is somehow worse than if he had not. He offers you his hand. The man with the sketchbook draws you with a slingshot.',
    loss:
      'Brandon unhorses you politely and helps you up. Old Gaspard, narrating, gets the year wrong, and Bayard corrects him from three tents away.',
  },

  bourbon: {
    intro: [
      {
        kicker: 'V',
        title: 'The Duke of Bourbon',
        text:
          'A colour that changes hands. He rides in a field he chose, for men who pay in promises, and he offers the one thing nobody else will: a future that is not the Baron\u2019s.',
      },
      {
        kicker: 'V',
        title: 'A luxury',
        text:
          '\u201cLoyalty is a luxury of the well-fed,\u201d he says. \u201cAsk your cousin what he has eaten lately.\u201d He does not say whose cousin, and does not need to.',
      },
    ],
    win:
      'The duke\u2019s banner goes down and the field goes quiet. Somewhere behind you the Baron is already working out how to sell this.',
    loss:
      'Bourbon unhorses you and rides on without looking back. A servant hands you a letter you cannot place, sealed with a stamp you will see again on every page of a ledger.',
  },

  guichard: {
    intro: [
      {
        kicker: 'VI',
        title: 'Sir Guichard',
        text:
          'The Baron\u2019s own champion, in the Baron\u2019s own colours, on a horse the Baron bought. He has been riding bought lances since before you could hold one, and he does not need the purse. He needs the receipt.',
      },
      {
        kicker: 'VI',
        title: 'His regards',
        text:
          '\u201cThe Baron sends his regards,\u201d Guichard says. \u201cAnd his receipt.\u201d Behind him, the Baron is already turning to the next page.',
      },
    ],
    win:
      'The Baron\u2019s colours go into the sand and a folded page goes with them. Guichard does not get up quickly. The stands are quiet enough to hear a ledger close.',
    loss:
      'Guichard puts you down and rides back to the Baron\u2019s side without a word. The ledger stays open. It always stays open.',
  },
};

// Chapter Two: the ring at Paris, 1516. Jack is a knight now, in Bart's armour,
// riding for half a wage in a circuit of hired lances. The Baron's ledger keeps
// opening; Bart is somewhere on the road, following a butterfly.
export const STORY2 = {
  vau: {
    intro: [
      {
        kicker: 'The Circuit',
        title: 'The Ringer of Blois',
        text:
          'A fair outside Blois, a purse already agreed, and a man who has been paid to lose it. He has decided, between the payment and the trumpet, that he would rather not.',
      },
      {
        kicker: 'The Circuit',
        title: 'A bigger boy',
        text:
          '\u201cThey told me a boy was riding in his master\u2019s armour,\u201d he says, looking you up and down. \u201cI was expecting a bigger boy.\u201d Behind him, the Baron\u2019s steward is writing the half he has not paid yet.',
      },
    ],
    win:
      'The ringer goes into the sand and stays there, laughing at the sky. \u201cWorth it,\u201d he says, to nobody. The steward closes the purse and does not look at you.',
    loss:
      'He puts you down, collects the purse he was paid to lose, and buys you a drink with it. The Baron hears about this before you have got your helm off.',
  },

  pilgrim: {
    intro: [
      {
        kicker: 'The Circuit',
        title: 'The Pilgrim',
        text:
          'He rides with a vow stitched inside his collar and a hangover the size of a cathedral. The vow, as far as anyone can work out, forbids striking a man below the head.',
      },
      {
        kicker: 'The Circuit',
        title: 'Pious, at the time',
        text:
          '\u201cI swore it at Compostela,\u201d he says cheerfully. \u201cIt seemed pious at the time.\u201d He lowers his lance, which is the longest on the circuit, and points it at your helm.',
      },
    ],
    win:
      'He comes off at the second pass, sits up in the sand, and asks whether the vow counts if he was unhorsed first. A priest in the crowd tells him it does not. He looks relieved.',
    loss:
      'His lance finds the helm and the world goes white and then very quiet. He helps you up afterwards and apologises twice, which is somehow the worst part.',
  },

  widow: {
    intro: [
      {
        kicker: 'The Circuit',
        title: 'The Widow\u2019s Man',
        text:
          'A fast rider in borrowed purple, sent by a widow who is owed money by a knight who is not here. The debt has been carried down the road for two years. It has arrived at you.',
      },
      {
        kicker: 'The Circuit',
        title: 'You will do',
        text:
          '\u201cYour master owes my mistress money,\u201d he says. \u201cYou will do until he is well enough to be unhorsed.\u201d He does not say it unkindly, which is the only cruel thing about it.',
      },
    ],
    win:
      'He goes down clean, gets up clean, and bows to you before he bows to the stands. \u201cI will tell her the squire paid part of it,\u201d he says. You do not correct him about the word squire.',
    loss:
      'He takes you off at the chest with a hit you never see. Riding back, he leans over: \u201cTell your master the interest is running.\u201d The ledger, somewhere, turns a page.',
  },

  otherlance: {
    intro: [
      {
        kicker: 'The Circuit',
        title: 'The Baron\u2019s other lance',
        text:
          'The last rider of the season wears the Baron\u2019s own colours, on the Baron\u2019s own horse, with the Baron\u2019s own signature on the purse. He is what the Baron would have bought if he had thought of it sooner.',
      },
      {
        kicker: 'The Circuit',
        title: 'In case',
        text:
          '\u201cThe Baron sends his regards,\u201d he says. \u201cHe also sends me, in case the regards are not enough.\u201d He watches the way you hold the lance, and starts working out where you will put it.',
      },
    ],
    win:
      'The Baron\u2019s other lance goes into the sand next to the Baron\u2019s other colours, and for a moment the whole ring is quiet enough to hear a steward doing arithmetic.',
    loss:
      'He unhorses you with the shot you always use, which is his entire point. \u201cHe knows your line,\u201d he says, riding past. \u201cHe has known it for years.\u201d',
  },
};

/** The end of Chapter One. Shown on the champion screen. */
export const FINALE = {
  kicker: 'Chapter One',
  title: 'The First Lance',
  text:
    'Every knight in the realm has heard a squire\u2019s name. The Baron\u2019s ledger is still open on the table, \u201cSurgeons, Paris: paid\u201d written in a neat hand, and the next line is not finished yet.',
};

/** The end of Chapter Two, shown on the chapter end card. */
export const CH2_FINALE = {
  kicker: 'End of Chapter Two',
  title: 'The Ringer',
  text:
    'A season of borrowed armour, half a wage, and four hired lances in the sand. Bart is on the road with a mule and a story about his leg; the Baron is at his ledger; and a sword that is not yours is back in its sheath.',
  nextTitle: 'Chapter Three \u2014 The Cloth of Gold',
  nextText: 'Silk pavilions, an English duke, and the road to Bart. Summer, 1520.',
  nextLabel: 'To the Cloth of Gold',
};

// Chapter Three: the Field of the Cloth of Gold, near Calais, 1520. Canon
// (docs/PLOT.md): the squire sets out to reach Bart and beats Charles Brandon.
// The time travelers show up here: the Tourist in his 1520 tour shirt, and the
// Influencer filming a tournament with no signal. Nobody at court sees them.
export const STORY3 = {
  henchman: {
    intro: [
      {
        kicker: 'The Cloth of Gold',
        title: 'A page with a long lance',
        text:
          'Near Calais, June 1520. Two kings have built a town of silk in a field, and every tent is trying to out-gold the next. The English lists open with a henchman: a palace page with a grown man\u2019s lance and a great deal to prove.',
      },
      {
        kicker: 'The Cloth of Gold',
        title: 'Cloth of Gold, 1520 Tour',
        text:
          'A man in outlandish short clothes and a shirt that reads CLOTH OF GOLD 1520 TOUR is explaining the whole tournament to a woman holding a glowing slab at the sky. Nobody at court can see either of them. She has no signal. She keeps filming.',
      },
    ],
    win: 'The henchman goes over the barrier in a heap of English red and gold. He sits up, straightens his cap, and bows to the stands as though that had been the plan.',
    loss: 'The page puts you in the sand and rides a slow circle to enjoy it. Bayard watches from the French tents and says nothing, which is worse than a lecture.',
  },

  carew: {
    intro: [
      {
        kicker: 'The Cloth of Gold',
        title: 'Sir Nicholas Carew',
        text:
          'The English king\u2019s best lance, and he knows it. Carew rides straight and fast, and the crowd goes quiet when he comes down the lists because they are busy watching where his point will land.',
      },
      {
        kicker: 'The Cloth of Gold',
        title: 'Another man\u2019s steel',
        text:
          '\u201cYou carry another man\u2019s steel well,\u201d he says, looking at the edges of Bart\u2019s old harness. \u201cLet us see whether it carries you.\u201d',
      },
    ],
    win: 'Carew\u2019s shield splits and he goes down with it. He gets up laughing, which in England is a compliment.',
    loss: 'Carew takes you off clean, and the English gallants cheer as though they had done it themselves. He nods to your helm on the way back.',
  },

  fleuranges: {
    intro: [
      {
        kicker: 'The Cloth of Gold',
        title: 'Fleuranges',
        text:
          'A French courtier with a horse\u2019s shoulders and a memoirist\u2019s eye. He has been writing down everything that happens at the Field of the Cloth of Gold, and he would very much like a good chapter.',
      },
      {
        kicker: 'The Cloth of Gold',
        title: 'Somewhere memorable',
        text: '\u201cI am writing all of this down,\u201d he says. \u201cTry to fall somewhere memorable.\u201d',
      },
    ],
    win: 'Fleuranges goes into the sand with a sound like a tent collapsing. He lies there a moment, then takes out a small book and writes one line.',
    loss: 'He puts you down hard and writes for a long time. When he shuts the book he looks pleased. You have become a chapter.',
  },

  montmorency: {
    intro: [
      {
        kicker: 'The Cloth of Gold',
        title: 'Anne de Montmorency',
        text:
          'The French king\u2019s oldest friend, and a man who rides with his shield up and his lance low, as though the whole field were a problem to be survived politely.',
      },
      {
        kicker: 'The Cloth of Gold',
        title: 'Watching',
        text: '\u201cThe king is watching,\u201d he says, without turning his head. \u201cHe will not remember your name either way.\u201d',
      },
    ],
    win: 'Montmorency\u2019s guard breaks and he goes into the sand with his shield still up. He gets to his feet, brushes the gold dust off, and looks at you twice.',
    loss: 'He wears you down behind the shield and tips you out at the end of the list. He bows to the king, then to you, in the same order.',
  },

  brandon: {
    intro: [
      {
        kicker: 'The Cloth of Gold',
        title: 'Charles Brandon',
        text:
          'The English party is in purple and gold today, and the English party is in person. Charles Brandon rides out under a banner the size of a sail, and the whole field leans in to watch.',
      },
      {
        kicker: 'The Cloth of Gold',
        title: 'Amboise',
        text: '\u201cAmboise,\u201d he says, and smiles. \u201cI remember the borrowed armour. I remember the boy inside it, too.\u201d',
      },
    ],
    win: 'Brandon sits in the sand of the Cloth of Gold and laughs until he has to lean on his sword. Then he gets up, puts out his hand, and points with it toward the road south.',
    loss: 'Brandon unhorses you and helps you to your feet, all in one motion. \u201cCome back when the armour fits,\u201d he says, not unkindly. \u201cOr when you have found the man it belonged to.\u201d',
  },
};

// Chapter Four: Pavia, 1524\u201326. Canon (docs/PLOT.md, docs/CH2_PARIS.md):
// Bayard dies, the king is captured, and the Baron's paid knight convinces Jack
// that Bart is dead. About to fall on his sword, Charles de Wierd walks in and
// spills the truth. The paid knight stays unnamed, and the story never says
// whether he knows the message is false.
export const STORY4 = {
  blackband: {
    intro: [
      {
        kicker: 'Italy, 1524',
        title: 'The Black Band\u2019s Captain',
        text:
          'Italy, 1524. Bayard is dead, and the road where he fell is already being called a victory by men who were not on it. The lists at Pavia are full of men who fought for whoever paid them.',
      },
      {
        kicker: 'Italy, 1524',
        title: 'Whoever paid',
        text:
          '\u201cWe fought for whoever paid,\u201d says the captain of the Black Band. \u201cToday, that is not you.\u201d Behind him a soldier is mending a black armband with a needle and thread.',
      },
    ],
    win: 'The captain goes down in a clatter of black plate. He gets up, shrugs at his men, and says, \u201cTomorrow it may be you,\u201d as though that were a friendly thing to say.',
    loss: 'He puts you down and helps you up with one hand, already looking at the next rider. \u201cSend someone who can pay,\u201d he says.',
  },

  imperial: {
    intro: [
      {
        kicker: 'Italy, 1524',
        title: 'The Emperor\u2019s Rider',
        text:
          'The Emperor\u2019s colours run through the Italian lists like a rumour. This one rides for Charles V, and he rides as though the war were already decided.',
      },
      {
        kicker: 'Italy, 1524',
        title: 'A cell',
        text: '\u201cThe king of France is in a cell,\u201d he says. \u201cYou are only in my way.\u201d',
      },
    ],
    win: 'The Emperor\u2019s rider goes into the mud. The golden banner dips once over the Imperial tents and is pulled straight again.',
    loss: 'He takes you at the chest and rides on without a word. The Imperial camp cheers, then stops cheering because the next rider is already at the barrier.',
  },

  bourbon: {
    intro: [
      {
        kicker: 'Italy, 1524',
        title: 'The Duke of Bourbon',
        text:
          'A colour that has changed hands. The man who was Constable of France wears the Emperor\u2019s red now, and he rides these lists as though he had never seen your armour at Amboise. He rides well. He has always ridden well.',
      },
      {
        kicker: 'Italy, 1524',
        title: 'Still hungry',
        text: '\u201cLoyalty is a luxury of the well-fed,\u201d he says. \u201cYou are still hungry.\u201d',
      },
    ],
    win: 'The Duke goes into the sand, and for a moment he lies there staring at the banners as though counting them. Then he gets up and laughs. \u201cAsk your cousin what he paid me,\u201d he says.',
    loss: 'Bourbon puts you down with the same unhurried skill he showed at Amboise. Riding past, he leans down: \u201cThe Baron is paying good money for a message these days.\u201d',
  },

  payknight: {
    intro: [
      {
        kicker: 'Italy, 1524',
        title: 'The Baron\u2019s paid knight',
        text:
          'The last rider on the lists wears the Baron\u2019s colours, on a horse the Baron bought, in armour the Baron paid for. He is a decent knight who has been poor a long time, and he rides like a man with one more job to do.',
      },
      {
        kicker: 'Italy, 1524',
        title: 'One more job',
        text:
          '\u201cThe Baron paid for my horse and my armour,\u201d he says. \u201cHe paid for a message, too. One thing at a time.\u201d',
      },
    ],
    win: 'He goes into the sand, gets up slowly, and does not reach for his sword. He reaches into his saddlebag instead, takes out a folded letter, and pays himself the rest of what the Baron promised: \u201cLord Bart Sheen is dead.\u201d',
    loss: 'He puts you in the sand and delivers his message on the way past, quietly, the way a man reads out a bill: \u201cThe Baron\u2019s physicians did what they could. Lord Bart Sheen is dead.\u201d',
  },
};

/** The end of Chapter Three, shown on the chapter end card. */
export const CH3_FINALE = {
  kicker: 'End of Chapter Three',
  title: 'The Cloth of Gold',
  text:
    'The silk is coming down and the English duke is in the sand. Bayard rides south with the king, and Jack rides south with Bayard. Somewhere beyond the Alps a war is waiting to make a knight of him.',
  nextTitle: 'Chapter Four \u2014 The Fake Death',
  nextText: 'The mentor falls, the king is taken, and a paid knight brings news that stops the world. Italy, 1524.',
  nextLabel: 'To Pavia',
};

/** The end of Chapter Four, shown on the chapter end card. */
export const CH4_FINALE = {
  kicker: 'End of Chapter Four',
  title: 'The Fake Death',
  text:
    'The sword goes back in its sheath. The truth was spilled by the one man nobody listens to, and Bart is alive at Ch\u00e2teau de Sampsonne. The candle is still burning as the door closes.',
  nextTitle: 'Chapter Five \u2014 Fontainebleau',
  nextText: 'Court factions, a crooked buckle, and a king who was just there. The 1530s.',
  nextLabel: 'To Fontainebleau',
};

// Chapter Five: Fontainebleau, the 1530s. Canon (docs/PLOT.md,
// docs/CHARACTERS.md, docs/SQUIRE_STYLE.md, docs/CH2_PARIS.md): a court of
// factions, Catherine de' Medici's patient favour, the Historian who begs you
// not to change 1559, and the road to Chateau de Sampsonne, where Bart is King
// because he was "just there" and keeps offering the crown to a cousin who
// never hears. The squire still speaks only to Bart.
export const STORY5 = {
  pouffe: {
    intro: [
      {
        kicker: 'Fontainebleau',
        title: 'A court of factions',
        text:
          'Fontainebleau, the 1530s. The king has built a palace with a forest on one side and a court on the other, and the court has factions the way the forest has wolves. The lists are full of men riding for a favourite, or against one.',
      },
      {
        kicker: 'Fontainebleau',
        title: 'Baron Pouffe',
        text:
          '\u201cThe king is dining at Fontainebleau this week,\u201d says Baron Pouffe, adjusting a very good sleeve. \u201cTry not to embarrass his table.\u201d',
      },
    ],
    win: 'Baron Pouffe goes over the barrier with a silk sleeve torn at the seam. He sits in the sand looking at the rent as though it were a wound, and his tailor reaches him before his squire does.',
    loss: 'He puts you in the sand and rides back to his faction\u2019s stand at a walk, waving as though the whole thing had been arranged. Somewhere in the gallery, money changes hands.',
  },

  marot: {
    intro: [
      {
        kicker: 'Fontainebleau',
        title: 'The king\u2019s poet',
        text:
          'Cl\u00e9ment Marot has written verses for the king, verses for the queen, and at least one verse about another poet\u2019s dinner. He also has, to everyone\u2019s surprise, a very quick lance.',
      },
      {
        kicker: 'Fontainebleau',
        title: 'A ballad for the sand',
        text: '\u201cI wrote a ballad about your last tilt,\u201d he says. \u201cIt is mostly about the sand.\u201d',
      },
    ],
    win: 'Marot goes down and sits up grinning. \u201cI will need a new ending,\u201d he says. \u201cDo not help.\u201d By evening the new ballad is going round the gallery, and the ending is very kind to you.',
    loss: 'His lance slips past yours and he is already declaiming the verse before you hit the ground. It has a rhyme for \u201csquire\u201d. It is not a good rhyme, and it is not a kind one.',
  },

  chataigneraie: {
    intro: [
      {
        kicker: 'Fontainebleau',
        title: 'The king\u2019s favourite lance',
        text:
          'La Ch\u00e2taigneraie has been the king\u2019s best lance for years, and he has never once let anyone forget it. He waits by the barrier with his shield high and his lance low, like a door that is closed.',
      },
      {
        kicker: 'Fontainebleau',
        title: 'The quiet one',
        text: '\u201cThey say you are the quiet one,\u201d he says. \u201cThe sand will be loud enough for both of us.\u201d',
      },
    ],
    win: 'The king\u2019s favourite lance goes into the sand, and the barrier is suddenly very quiet. He gets up slowly, finds his feet, and salutes you properly \u2014 the first salute he has given anyone at this court.',
    loss: 'He takes you at the shield, then at the shield again, and rides you out of the tilt. \u201cQuiet is not the same as good,\u201d he says, not unkindly, on the way back.',
  },

  porcelet: {
    intro: [
      {
        kicker: 'Fontainebleau',
        title: 'A duke of great appetite',
        text:
          'The Duke Porcelet eats first at every feast, and rides like it. He is shaped like a barrel, hits like one, and always swings at the helm.',
      },
      {
        kicker: 'Fontainebleau',
        title: 'For the lunch',
        text: '\u201cA duke does not ride for money,\u201d he says. \u201cA duke rides for the lunch afterwards.\u201d',
      },
    ],
    win: 'Duke Porcelet comes down like a wardrobe falling down the stairs. He sits in the sand, laughs, and calls for lunch to be brought to him right there.',
    loss: 'He catches you at the helm and you go down into the sand. He waits until you are up, then nods toward the castle kitchens. \u201cLunch,\u201d he says. \u201cYou have earned the bread, at least.\u201d',
  },

  henri: {
    intro: [
      {
        kicker: 'Fontainebleau',
        title: 'Henri, the king\u2019s son',
        text:
          'The king\u2019s son Henri is young, careful, and better with a lance than his father thinks. He watches from the royal stand until his turn comes, and then he watches only you.',
      },
      {
        kicker: 'Fontainebleau',
        title: 'First, a rival',
        text: '\u201cMy father\u2019s court says you never speak,\u201d he says. \u201cGood. I have never liked a loud opponent.\u201d',
      },
    ],
    win: 'Henri goes into the sand, and for a moment he simply lies there looking at the sky. Then he laughs, gets up, and walks over to your horse \u2014 the first man at this court to do it without being paid. \u201cYou ride like a man with somewhere to be,\u201d he says. \u201cWhen you get there, send for me.\u201d',
    loss: 'Henri reads your line before you have finished riding it, and puts you in the sand with a lance that was never late. Then he leans down. \u201cNearly,\u201d he says. \u201cCome back tomorrow. I will show you what I did.\u201d',
  },
};

// Chapter Six: 1559. Canon (docs/PLOT.md, docs/FINAL_JOUST.md,
// docs/STORY_BIBLE.md section 8): saving Henri II, Leonardo's helm and
// Catherine's favour feed into the battle; the Baron gathers champions and
// pushes his weak claim; the last champion is Lord Bart Sheen, healed and
// sober, still believing his debts are owed. Win, lose or yield: every path
// reunites knight and squire. The squire speaks only to Bart, except once.
export const STORY6 = {
  montgomery: {
    intro: [
      {
        kicker: '1559',
        title: 'The Scots Guard',
        text:
          'Gabriel de Montgomery, captain of the Scots Guard, has ridden south with the Baron\u2019s champions. He is not a cruel man. He is only very good with a lance.',
      },
      {
        kicker: '1559',
        title: 'The year runs',
        text: '\u201cStand aside,\u201d he says, \u201cand let the year run.\u201d',
      },
    ],
    win: 'The captain goes into the sand with his Scots plaid over his face. He gets up, straightens it, and looks at the quiet knight with something like respect. \u201cThen the year is yours,\u201d he says.',
    loss: 'Montgomery puts you down before you can get inside his lance. He rides back past the royal stand and does not look at the king. The year is still his.',
  },

  jarnac: {
    intro: [
      {
        kicker: '1559',
        title: 'The low stroke',
        text:
          'Jarnac is famous for one pass: the eye on the thigh, the lance low and quick, and a stroke that has carried his name ever since. The Baron has hired him to be clever at Sampsonne.',
      },
      {
        kicker: '1559',
        title: 'A clever stroke',
        text: '\u201cThey will tell you it is not fair,\u201d says Jarnac. \u201cIt is not. It is only the same stroke every time.\u201d',
      },
    ],
    win: 'Jarnac tries the low, clever stroke and finds the squire\u2019s shield already waiting for it. He sits in the sand and laughs at his own hand. \u201cSomebody has read my ballad,\u201d he says.',
    loss: 'The low, clever stroke lands exactly as it has landed for everyone else, and the sand comes up to meet you. Jarnac rides on, looking faintly disappointed that it was that easy.',
  },

  porcelet: {
    intro: [
      {
        kicker: '1559',
        title: 'The Baron\u2019s best-paid friend',
        text:
          'Duke Porcelet has grown older, rounder, and no slower. He has eaten his way through every feast at Fontainebleau, and now he has followed the Baron to Sampsonne, where the food is said to be better.',
      },
      {
        kicker: '1559',
        title: 'Still for the lunch',
        text: '\u201cStill riding for the lunch,\u201d he says cheerfully. \u201cThis castle does an excellent goose.\u201d',
      },
    ],
    win: 'Duke Porcelet goes down like a feasting hall falling down the stairs. From the sand he calls for a plate \u2014 and the castle kitchens, which have watched him win before, send one out.',
    loss: 'He takes you at the helm like a man helping himself to the last slice, and down you go. The Duke does not even look back. The goose is getting cold.',
  },

  bart: {
    intro: [
      {
        kicker: '1559',
        title: 'The Baron\u2019s last champion',
        text:
          'The last rider on the lists at Sampsonne wears the Baron\u2019s colours, on a horse the Baron bought, in armour the Baron paid for. He sits straight in the saddle. He is healed, and sober, and he has not had a cramp in years. He still believes the debt is owed. The herald reads the last rule of the lists: a knight may win, may lose, or may yield.',
      },
      {
        kicker: '1559',
        title: 'Lord Bart Sheen',
        text:
          '\u201cSorry about this, my boy,\u201d says Bart. \u201cThe Baron says I owe him.\u201d He raises his goblet to you across the lists, the way he used to. Then he hands it to his squire, and takes up his lance with both hands.',
      },
    ],
    win: 'The last pass. Bart\u2019s feet leave the stirrups and he lands in the sand at Sampsonne with a sound like an old friend come home. He sits up, looks at the sky, and laughs. \u201cThe sun was in my goblet,\u201d he says. Then, quieter: \u201cI knew you would come.\u201d',
    loss: 'The last pass comes back at you faster than any lance you have ever met. You land in the sand, and Bart rides back slowly, looking down at the boy he knocked down \u2014 and at how hard the boy fought. Then he turns his horse toward the Baron\u2019s stand.',
  },
};

/** The end of Chapter Five, shown on the chapter end card. */
export const CH5_FINALE = {
  kicker: 'End of Chapter Five',
  title: 'Fontainebleau',
  text:
    'The crown sits on Bart\u2019s head, and he has been trying to give it away all evening. The Baron leaves Sampsonne with a ledger and a list of champions. In Paris, a king is about to ride in the lists on the rue Saint-Antoine. The year is 1559.',
  nextTitle: 'Chapter Six \u2014 The Final Joust',
  nextText: 'Saving Henri II, Leonardo\u2019s helm and Catherine\u2019s favour feed into the battle. Sampsonne, 1559.',
  nextLabel: 'To 1559',
};

/** The end of Chapter Six: one card for each way the Final Joust can end. */
export const CH6_ENDINGS = {
  win: {
    kicker: 'End of Chapter Six',
    title: 'The Final Joust',
    text:
      'Unhorsed, unbound. Bart is free, the claim has folded, and the knight and the squire ride out of Sampsonne together. The debt was paid years ago. It is only now that anyone has stopped paying it.',
    nextTitle: '',
    nextText: '',
  },
  lose: {
    kicker: 'End of Chapter Six',
    title: 'The Final Joust',
    text:
      'Switching sides. Bart saw how hard the boy fought, and turned his horse on the Baron. The debt is paid, and the knight and the squire ride out of Sampsonne together.',
    nextTitle: '',
    nextText: '',
  },
  yield: {
    kicker: 'End of Chapter Six',
    title: 'The Final Joust',
    text:
      'Squire: received. For the first time in his life the squire spoke to someone other than his knight, and the ledger did the rest. The Baron is exposed, the claim is in the sand, and the knight and the squire ride out of Sampsonne together.',
    nextTitle: '',
    nextText: '',
  },
};

/** The plain final card, for any caller that does not know the path yet. */
export const CH6_FINALE = CH6_ENDINGS.win;

// The other endings (STORY_BIBLE \u00a78b\u20138c, PLOT "Endings"). The Final Joust
// has three ways out: win, lose or yield. Once one of those has been seen, the
// five alternate endings and the three joke endings open on the Endings screen.
// Each one has its own closing scene and its own end card.
export const ENDINGS = [
  {
    id: 'win',
    kind: 'main',
    name: 'Win \u2014 Unhorsed, Unbound',
    kicker: 'Ending 3 \u00b7 The Final Joust',
    blurb: 'Unhorse Lord Bart Sheen in the last tilt. Bart is free.',
    scene: 'finalWin',
    card: CH6_ENDINGS.win,
  },
  {
    id: 'lose',
    kind: 'main',
    name: 'Lose \u2014 Switching Sides',
    kicker: 'Ending 3 \u00b7 The Final Joust',
    blurb: 'Fall to Bart in the last tilt. He sees how hard you fought.',
    scene: 'finalLose',
    card: CH6_ENDINGS.lose,
  },
  {
    id: 'yield',
    kind: 'main',
    name: 'Yield \u2014 Squire: Received',
    kicker: 'Ending 3 \u00b7 The Final Joust',
    blurb: 'Halt the last tilt and read the ledger aloud.',
    scene: 'finalYield',
    card: CH6_ENDINGS.yield,
  },
  {
    id: 'alt1',
    kind: 'alt',
    name: 'Alt 1 \u2014 The Crown Nobody Wants',
    kicker: 'An Alternate Ending',
    blurb: 'Bart feasts while the claim collapses. The crown goes to the heir; the goblet holds water.',
    scene: 'alt1',
    card: {
      kicker: 'An Alternate Ending',
      title: 'The Crown Nobody Wants',
      text:
        'The claim collapses while Bart is still at the table. The throne goes to the five-year-old heir, the squire is named protector, and the knight goes back to his feast. The goblet is water. He drinks it anyway.',
      nextTitle: '',
      nextText: '',
    },
  },
  {
    id: 'alt2',
    kind: 'alt',
    name: 'Alt 2 \u2014 The Curse Turns',
    kicker: 'An Alternate Ending',
    blurb: 'The Baron takes the crown by force, and the old charter takes him.',
    scene: 'alt2',
    card: {
      kicker: 'An Alternate Ending',
      title: 'The Curse Turns',
      text:
        'The Baron seizes the crown and the old charter seizes him back: the family name, and the curse that comes with it. Paranoia does the rest. Bart and the squire ride out; Charles de Wierd waves; nobody waves back.',
      nextTitle: '',
      nextText: '',
    },
  },
  {
    id: 'alt3',
    kind: 'alt',
    name: 'Alt 3 \u2014 The Ledger Joust',
    kicker: 'An Alternate Ending',
    blurb: 'The squire speaks to the Baron and asks for an audit.',
    scene: 'alt3',
    card: {
      kicker: 'An Alternate Ending',
      title: 'The Ledger Joust',
      text:
        'The ledger is read aloud, and the debts were paid years ago. The nobles turn, the champions ask about their back pay, and the Baron\u2019s claim is audited out of existence. \u201cSo I\u2019m rich?\u201d \u201cNo. Sober.\u201d \u201c\u2026That\u2019s a close one.\u201d',
      nextTitle: '',
      nextText: '',
    },
  },
  {
    id: 'altA',
    kind: 'alt',
    name: 'Alt A \u2014 Just There',
    kicker: 'An Alternate Ending',
    blurb: 'The battle is won, and the only royal in the room is five.',
    scene: 'altA',
    card: {
      kicker: 'An Alternate Ending',
      title: 'Just There',
      text:
        'The battle is won, the Baron is counting wages, and the only royal in the room is five years old and looking for his ball. He is crowned on the spot, and knights the squire before anyone can stop him. The smallest nod in the game.',
      nextTitle: '',
      nextText: '',
    },
  },
  {
    id: 'altB',
    kind: 'alt',
    name: 'Alt B \u2014 The Crown Nobody Hears',
    kicker: 'An Alternate Ending',
    blurb: 'Bart gives the crown to the only man who was listening.',
    scene: 'altB',
    card: {
      kicker: 'An Alternate Ending',
      title: 'The Crown Nobody Hears',
      text:
        'Bart tries to give the crown to a cousin who never hears, and gives it to the only man who was listening. King Charles\u2019s first decree is a holiday in his own honour. Nobody comes.',
      nextTitle: '',
      nextText: '',
    },
  },
  {
    id: 'jokeTourist',
    kind: 'joke',
    name: 'The Tourist',
    kicker: 'A Joke Ending',
    blurb: '\u201cSelfie with the king?\u201d',
    scene: 'jokeTourist',
    card: {
      kicker: 'A Joke Ending',
      title: 'The Tourist',
      text:
        'A visitor from the future asks for a selfie with the king. Bart toasts the magic mirror and knights it. The squire calmly confiscates it, and the Tourist is left holding his apple.',
      nextTitle: '',
      nextText: '',
    },
  },
  {
    id: 'jokeInspector',
    kind: 'joke',
    name: 'The Inspector',
    kicker: 'A Joke Ending',
    blurb: '\u201cZero fire exits.\u201d',
    scene: 'jokeInspector',
    card: {
      kicker: 'A Joke Ending',
      title: 'The Inspector',
      text:
        'A man in a hard hat condemns Ch\u00e2teau de Sampsonne for having zero fire exits. Bart throws a farewell party in the courtyard. The eviction notice goes to the Baron.',
      nextTitle: '',
      nextText: '',
    },
  },
  {
    id: 'jokeShorts',
    kind: 'joke',
    name: 'The Shorts',
    kicker: 'A Joke Ending',
    blurb: 'History remembers the squire for one thing.',
    scene: 'jokeShorts',
    card: {
      kicker: 'A Joke Ending',
      title: 'The Shorts',
      text:
        '“History remembers you for one thing.” Cut to Tancrede the horse, who has eaten a small boy\u2019s shorts. « Monsieur ! Le cheval ! Il a mangé mon short ! » \u201c\u2026Is that ale?\u201d Roll credits.',
      nextTitle: '',
      nextText: '',
    },
  },
];

// Look up a rival's story in its own chapter only: Chapter One and Chapter Three
// both have a Charles Brandon, and they are not the same meeting.
const STORY_BOOKS = { 1: STORY, 2: STORY2, 3: STORY3, 4: STORY4, 5: STORY5, 6: STORY6 };

export function storyFor(chapterN, id) {
  const book = STORY_BOOKS[chapterN] || STORY;
  return book[id] || null;
}

/** Where a rival's intro-seen flag lives (Chapters One and Two keep the old keys). */
export function storyKey(chapterN, id) {
  return chapterN <= 2 ? id : chapterN + ':' + id;
}
