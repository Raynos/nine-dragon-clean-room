// The people of Nine Dragon Stack. The first dialogue node is the root; `rootByQuest` swaps it while a quest is available / active.
// Voice: terse, dry, a little wuxia. Running jokes: Sergeant Lam's umbrellas, the Seer's small prophecies,
// the pawnbroker's appraisals, and everyone assuming the Courier's parcel is for them.

import type { NpcDef } from '../types';

const BYE = { text: 'Goodbye.' };

export const NPCS: NpcDef[] = [
  // ================================================================ L5 Taiping Ward
  {
    id: 'granny_mei', name: 'Granny Mei', zh: '梅婆婆', title: 'Keeper of the Jade Rabbit', place: 'teahouse', dx: 2, dz: 3, look: 'granny', pose: 'sit', shop: 'shop_jade_rabbit',
    rootByQuest: { mq01_courier: 'mq01', mq02_rats: 'mq02', mq03_heart: 'mq03' },
    dialogue: [
      { id: 'root', lines: ['Sit. Drink. You look like a courier who forgot to eat.', 'The city is louder than it was. Louder is not the same as alive.'], choices: [
        { text: 'What can I buy?', action: { type: 'shop', shop: 'shop_jade_rabbit' } },
        { text: 'Tell me about Jiulong.', next: 'jiulong' },
        { text: 'You were a courier once.', next: 'courier' },
        BYE,
      ] },
      { id: 'jiulong', lines: ['Nine dragons, one for each street. Light, water, air. When I was a girl you could hear them humming in the pipes.', 'Now you hear the pipes.'], choices: [{ text: 'And the seals?', next: 'seals' }, BYE] },
      { id: 'seals', lines: ['A seal on every level keeps its dragon awake. Somebody has been putting them to sleep. With a crowbar.'] },
      { id: 'courier', lines: ['Forty years ago. I carried the jade seal in, the same as you. Nobody asked me to carry it out again.', 'That is how you know a delivery went well.'] },
      { id: 'mq01', lines: ['Is that my seal? Give it here. Three days, the tea went cold twice.'], choices: [{ text: 'Hand over the jade seal.' }] },
      { id: 'mq02', lines: ['Rat Alley. East of the Throat. Practise with the hook on the way; the balconies here are sturdier than they look.', 'Except the green ones.'], choices: [{ text: 'Which ones are the green ones?', next: 'green' }, BYE] },
      { id: 'green', lines: ['You will know.'] },
      { id: 'mq03', lines: ['The Heart Pavilion hangs in the middle of the Throat. Four red bridges. Pick one; they all go to the same place, like most choices.'], choices: [BYE] },
    ],
  },
  {
    id: 'sergeant_lam', name: 'Sergeant Lam', zh: '林沙展', title: 'Ward Watch', place: 'square', dx: 6, dz: 30, look: 'guard', pose: 'stand',
    rootByQuest: { mq01_courier: 'mq01' },
    dialogue: [
      { id: 'root', lines: ['South arch. Everything that comes up the road from the South Gate walks under it, and I look at all of it. Mostly couriers.', 'You have not seen a black umbrella? Bamboo handle? That is my ninth this year.'], choices: [
        { text: 'Ninth?', next: 'umbrellas' },
        { text: 'What is out there?', next: 'road' },
        BYE,
      ] },
      { id: 'umbrellas', lines: ['Eight lost, one stolen, and one I lent to Granny Mei in 1998 that she says she returned.', 'That is ten. I said nine. I am being generous to her.'] },
      { id: 'road', lines: ['Down the avenue, the South Gate. Past that, more world. Other zones, they say. I have never been. Somebody has to stand here.'] },
      { id: 'mq01', lines: ['Papers. ...Courier, delivery to the Jade Rabbit. Granny Mei has been out to this arch every morning asking.', 'Do not lend anyone your umbrella.'], choices: [{ text: 'I do not have an umbrella.' }] },
    ],
  },
  {
    id: 'clerk_wong', name: 'Clerk Wong', zh: '黃文員', title: 'Bounty Clerk', place: 'bounty_wall', dx: -3, dz: 3, look: 'merchant', pose: 'stand',
    dialogue: [
      { id: 'root', lines: ['Bounties are on the wall. Proof of completion to me. Payment from me. Complaints to the wall.', 'I stamp things. It is a calling.'], choices: [
        { text: 'How does it work?', next: 'how' },
        { text: 'Who posts them?', next: 'who' },
        BYE,
      ] },
      { id: 'how', lines: ['Read a notice. Do the thing. Come back alive. Two out of three gets you nothing.'] },
      { id: 'who', lines: ['Ward councils, guilds, the Rail Authority, a stilt village that pays in pearls. And one anonymous donor whose notes smell of fish.', 'I do not ask. I stamp.'] },
    ],
  },
  {
    id: 'dr_fong', name: 'Dr. Fong', zh: '方醫師', title: 'Bonesetter', place: 'bonesetter', dx: 2, dz: 2, look: 'doctor', pose: 'stand', shop: 'shop_bonesetter',
    dialogue: [
      { id: 'root', lines: ['Sit down. You are bent in three places. Two of them are interesting.'], choices: [
        { text: 'Set my bones. (Heal)', action: { type: 'heal' } },
        { text: 'Sell me some tonics.', action: { type: 'shop', shop: 'shop_bonesetter' } },
        { text: 'Any advice?', next: 'advice' },
        BYE,
      ] },
      { id: 'advice', lines: ['Roll away from the hammer, not towards it. You would be amazed how many people roll towards it.', 'Also: rub the liniment in. Do not drink it. Everybody drinks it.'] },
    ],
  },
  {
    id: 'pawnbroker_ho', name: 'Mr. Ho', zh: '何老闆', title: 'Pawnbroker', place: 'pawnshop', dx: 0, dz: -3, look: 'merchant', pose: 'stand', shop: 'shop_pawn',
    dialogue: [
      { id: 'root', lines: ['Buying? Selling? Whatever you have, it is worth less than you think.'], choices: [
        { text: 'Show me your stock.', action: { type: 'shop', shop: 'shop_pawn' } },
        { text: 'What is my parcel worth?', next: 'parcel' },
        { text: 'What is this sword worth?', next: 'sword' },
        BYE,
      ] },
      { id: 'parcel', lines: ['Jade? Hm. Old. Carved. Hums. ...Forty cash. And I am being kind because you have an honest face, which is also worth very little.'] },
      { id: 'sword', lines: ['A neon jian. Very pretty. Less than you think.', 'It is always less than you think. That is the business.'] },
    ],
  },
  {
    id: 'keeper_tam', name: 'Keeper Tam', zh: '譚廟祝', title: 'Tin Hau Shrine', place: 'shrine', dx: -3, dz: 2, look: 'priest', pose: 'sweep',
    rootByQuest: { sq_tin_hau_purse: 'q' },
    dialogue: [
      { id: 'root', lines: ['Tin Hau watches over sailors. This is a city, so she watches over people who fall off things.', 'Light a stick. She notices.'], choices: [{ text: 'Does she answer?', next: 'answer' }, BYE] },
      { id: 'answer', lines: ['Not in words. But the people who pray here tend to land on their feet. Coincidence is a kind of answer.'] },
      { id: 'q', lines: ['The offering purse is gone. Rats, from the alley. They even left a thank-you note. Spelled wrong.', 'Bring it back. Tin Hau is patient. I am the other kind.'], choices: [
        { text: 'I will get it back.', action: { type: 'accept', quest: 'sq_tin_hau_purse' } },
        { text: 'Not now.' },
      ] },
    ],
  },
  {
    id: 'little_pearl', name: 'Little Pearl', zh: '珠珠', place: 'wishing_tree', dx: 3, dz: -2, look: 'child', pose: 'wave',
    rootByQuest: { sq_wishing_ribbon: 'q' },
    dialogue: [
      { id: 'root', lines: ['Is that parcel for me? It is not for me. Nobody ever has a parcel for me.', 'The banyan has four thousand ribbons. I counted. Then I lost count, so it might be four thousand and one.'], choices: [{ text: 'What did you wish for?', next: 'wish' }, BYE] },
      { id: 'wish', lines: ['If I tell you it does not come true. That is the rule. Uncle Bo made it up but it is still the rule.'] },
      { id: 'q', lines: ['A sweeper ate my wish ribbon! It reached up and ate it, right off the low branch, and rolled away to the yard.', 'Can you get it back? It has a wish on it. A good one.'], choices: [
        { text: 'I will get your ribbon back.', action: { type: 'accept', quest: 'sq_wishing_ribbon' } },
        { text: 'Not now.' },
      ] },
    ],
  },
  {
    id: 'uncle_bo', name: 'Uncle Bo', zh: '寶叔', title: 'Retired Sweeper Mechanic', place: 'sweeper_yard', dx: 8, dz: 10, look: 'worker', pose: 'stand',
    rootByQuest: { sq_bok_bok: 'q' },
    dialogue: [
      { id: 'root', lines: ['Forty years I kept these sweepers rolling. Now they roll at people.', 'Not their fault. Somebody put something in them.'], choices: [{ text: 'Who would do that?', next: 'who' }, BYE] },
      { id: 'who', lines: ['Somebody who wanted the streets swept of people instead of litter. Visors, if you ask Pearl. Pearl says a lot.'] },
      { id: 'q', lines: ['My Bok-Bok is in there. Number 31. Dent on the left, sings when it turns corners.', 'Do not scrap him. There is a reset button under the brush. Hold it and he forgets everything. Lucky Bok-Bok.'], choices: [
        { text: 'I will reset Bok-Bok.', action: { type: 'accept', quest: 'sq_bok_bok' } },
        { text: 'Not now.' },
      ] },
    ],
  },
  {
    id: 'jiulong', name: 'Jiulong', zh: '九龍', title: 'The Lantern Child', place: 'heart_pavilion', dx: 0, dz: 4, look: 'child', pose: 'stand',
    dialogue: [
      { id: 'root', lines: ['Courier.', 'I am in the water in the pipes and the light in the signs and the air in the vents. This shape is just so you have something to talk to.'], choices: [
        { text: 'What are you?', next: 'what' },
        { text: 'Who is stealing the seals?', next: 'who' },
        BYE,
      ] },
      { id: 'what', lines: ['The city\'s keeper. Nine keepers. We were built that way so no one voice could rule it.', 'Someone thinks that was a mistake.'] },
      { id: 'who', lines: ['Hands in neon visors. Above the hands, gold. Above the gold, wires. I cannot see the top of it. It is too high, or too close.'] },
    ],
  },

  // ================================================================ L4 Lantern Market
  {
    id: 'auntie_seven', name: 'Auntie Seven', zh: '七姑', title: 'Noodle Stall', place: 'noodle', dx: 0, dz: 2, look: 'granny', pose: 'stand', shop: 'shop_noodle',
    rootByQuest: { mq04_market: 'mq04', sq_broth: 'q' },
    dialogue: [
      { id: 'root', lines: ['Sit. Eat. Talk if you must, but eat first.', 'Everything said in this market gets said over my counter eventually. Mostly with soup on it.'], choices: [
        { text: 'A bowl, please.', action: { type: 'shop', shop: 'shop_noodle' } },
        { text: 'Any gossip?', next: 'gossip' },
        BYE,
      ] },
      { id: 'gossip', lines: ['Fat Cheung\'s parlour has more triads than tiles. The Seer was right about the rain again. And the Lantern Line dock is running for nobody.', 'Also my nephew is getting married. To a girl from Level 8. We are all very calm about it.'] },
      { id: 'mq04', lines: ['Granny Mei sent you? Then you get the good chilli oil.', 'You want the crate-carriers. Sit. I will tell you while it cools.'], choices: [{ text: 'Tell me.' }] },
      { id: 'q', lines: ['My husband\'s broth book. Thirty years of his writing. The Visors took it for "insurance" against my rent.', 'It is in the den on the west rim. If you are going there anyway. Which you are. I can see it in your shoulders.'], choices: [
        { text: 'I will bring it back.', action: { type: 'accept', quest: 'sq_broth' } },
        { text: 'Not now.' },
      ] },
    ],
  },
  {
    id: 'blind_seer', name: 'The Blind Seer', zh: '盲公', title: 'Fortunes Told', place: 'fortune', dx: 0, dz: -2, look: 'elder', pose: 'sit',
    rootByQuest: { mq04_market: 'mq04' },
    dialogue: [
      { id: 'root', lines: ['Your fortune? Sit.', 'The abacus says you will find a coin in an unlikely place, be betrayed by a careful hand, and step in a puddle in the next ten breaths.'], choices: [
        { text: 'Betrayed by whom?', next: 'betray' },
        { text: 'Is the abacus ever wrong?', next: 'wrong' },
        BYE,
      ] },
      { id: 'betray', lines: ['The abacus is good with small things. Big things it only counts.'] },
      { id: 'wrong', lines: ['About the big things, sometimes. About the puddles, never.', '...There. Your left foot. You are welcome.'] },
      { id: 'mq04', lines: ['Ah. The one with the jade on their back. Sit, sit. I heard you coming down the stairs.', 'Let me count.'], choices: [{ text: 'Count.' }] },
    ],
  },
  {
    id: 'fat_cheung', name: 'Fat Cheung', zh: '肥張', title: 'Parlour Owner', place: 'mahjong', dx: -2, dz: 3, look: 'merchant', pose: 'sit',
    rootByQuest: { mq04_market: 'mq04' },
    dialogue: [
      { id: 'root', lines: ['Thirteen Orphans. The rarest hand in mahjong. Also my name for the regulars.', 'You want a seat? Seat costs. Losing costs extra.'], choices: [{ text: 'Who really owns this place?', next: 'owns' }, BYE] },
      { id: 'owns', lines: ['I own it. On paper. The paper is owned by somebody else. Most paper in this city is.'] },
      { id: 'mq04', lines: ['I do not know anything about any safe. Or ledger. Or the safe the ledger is in.', 'Put that crossbow away, it is making the tiles nervous.'], choices: [{ text: 'Read me the ledger.' }] },
    ],
  },
  {
    id: 'dock_ling', name: 'Dockmistress Ling', zh: '凌碼頭', title: 'Dragon Line Dock', place: 'dock_4', dx: -3, dz: 2, look: 'ferryman', pose: 'stand',
    dialogue: [
      { id: 'root', lines: ['Dragon Line dock. The lantern-dragon swims the Throat, up and down, nine docks.', 'Or it did. Lately it only comes when it is called by the right voice.'], choices: [
        { text: 'Call the dragon. (Travel)', action: { type: 'travel' }, if: 'ability:dragonLine' },
        { text: 'What is the Dragon Line?', next: 'line' },
        BYE,
      ] },
      { id: 'line', lines: ['Paper lanterns strung on Jiulong\'s own breath. You stand on its back and it carries you. Nobody falls off.', 'Nearly nobody.'] },
    ],
  },
  {
    id: 'bookie_sung', name: 'Bookie Sung', zh: '宋馬伕', title: 'Cricket Pit Bookmaker', place: 'cricket_pit', dx: 6, dz: -6, look: 'merchant', pose: 'wave',
    rootByQuest: { sq_cricket: 'q' },
    dialogue: [
      { id: 'root', lines: ['Crickets, men, a robot once. If it fights in a pit, I take bets on it.', 'House always wins. I am the house. It is a small house.'], choices: [{ text: 'Who is champion?', next: 'champ' }, BYE] },
      { id: 'champ', lines: ['Iron Cricket Ma. Undefeated since Tuesday. Before Tuesday, he lost every fight for six years. Something changed. Nobody knows what.'] },
      { id: 'q', lines: ['The fights are too short. Nobody bets on a fight that ends before the drink arrives.', 'Go in. Win four. Make it look difficult.'], choices: [
        { text: 'Put my name down.', action: { type: 'accept', quest: 'sq_cricket' } },
        { text: 'Not now.' },
      ] },
    ],
  },
  {
    id: 'lantern_yee', name: 'Lantern-maker Yee', zh: '易燈師', title: 'Lantern Maker', place: 'market_cross', dx: 6, dz: 4, look: 'worker', pose: 'hammer',
    rootByQuest: { sq_lanterns: 'q' },
    dialogue: [
      { id: 'root', lines: ['Every lantern on this roof, I hung. Eleven thousand. Some twice.', 'When the seal went dark they went dark. I thought it was me. It is never me.'], choices: [BYE] },
      { id: 'q', lines: ['I am short of tubes. The Visors take them for their visors. Tubes, visors. Visors, tubes.', 'Bring me three and I will light a corner of the roof for you.'], choices: [
        { text: 'Three tubes. Done.', action: { type: 'accept', quest: 'sq_lanterns' } },
        { text: 'Not now.' },
      ] },
    ],
  },

  // ================================================================ L6 Teahouse Terraces
  {
    id: 'tea_master_lu', name: 'Tea Master Lu', zh: '陸茶師', title: 'Cloud-Mist Teahouse', place: 'cloud_mist', dx: 2, dz: -2, look: 'elder', pose: 'sit',
    rootByQuest: { mq08_umbrella: 'mq08' },
    dialogue: [
      { id: 'root', lines: ['Tea first. Then talk. Then more tea.', 'Do you know why the umbrella is oil-paper? Because silk is for people who never fall.'], choices: [
        { text: 'Teach me something.', next: 'teach' },
        { text: 'Why the terraces?', next: 'terraces' },
        BYE,
      ] },
      { id: 'teach', lines: ['When you fall, do not hurry. The ground is not going anywhere. Neither are you, if you open late enough.'] },
      { id: 'terraces', lines: ['Up here the noise of the market arrives as music. Distance is a kind of tea strainer.'] },
      { id: 'mq08', lines: ['You want the umbrella. Everybody wants the umbrella. Nobody wants the lessons.', 'Sit. No. Stand. We are going up.'], choices: [{ text: 'Teach me.' }] },
    ],
  },
  {
    id: 'master_yuen', name: 'Master Yuen', zh: '袁墨師', title: 'Seal-Carver', place: 'calligrapher', dx: -2, dz: 2, look: 'elder', pose: 'sit',
    rootByQuest: { mq06_terraces: 'mq06', sq_ink_debts: 'q' },
    dialogue: [
      { id: 'root', lines: ['Ink, stone, knife. Every seal in this city has a face, and most of the faces are mine.', 'Do not touch the drying sheets.'], choices: [
        { text: 'How do you read a seal?', next: 'read' },
        { text: 'You look tired.', next: 'tired' },
        BYE,
      ] },
      { id: 'read', lines: ['Like a face. Where it is worn, where it was pressed hard, where someone hesitated.', 'Everyone hesitates somewhere.'] },
      { id: 'tired', lines: ['I have a granddaughter on the lower decks of a very expensive restaurant. It makes for long nights.'] },
      { id: 'mq06', lines: ['A courier. With Granny Mei\'s jade. Let me see it. ...Let me see it.', 'Mm.'], choices: [{ text: 'Show him the seal.' }] },
      { id: 'q', lines: ['You know. Of course you know. The priest burns everything that is true.', 'Madam Xu holds my granddaughter\'s indenture. The Visors keep the papers at the roost. I sold your seat for a chance at it. I would sell it again.', 'I have no right to ask you.'], choices: [
        { text: 'Ask anyway. I will find the paper.', action: { type: 'accept', quest: 'sq_ink_debts' } },
        { text: 'No.' },
      ] },
    ],
  },
  {
    id: 'madam_plum', name: 'Madam Plum', zh: '梅花艷', title: 'Leading Lady', place: 'opera', dx: -6, dz: 8, look: 'dancer', pose: 'stand',
    rootByQuest: { mq07_opera: 'mq07', sq_plumes: 'q' },
    dialogue: [
      { id: 'root', lines: ['Darling. You are standing in my light.', 'Forty years I have died on this stage. Twice a night, three times on festivals. Tonight I would like to live, if the audience allows.'], choices: [
        { text: 'What is tonight\'s opera?', next: 'show' },
        BYE,
      ] },
      { id: 'show', lines: ['"The Dragon Returns the Pearl". A dragon loses its pearl and a brave fool gets it back.', 'The fool dies. It is opera. The fool always dies, darling. Except when the audience riots.'] },
      { id: 'mq07', lines: ['A front-row ticket from the seal-carver? How generous of him. He has never bought a ticket in his life.', 'Sit. Third gong.'], choices: [{ text: 'Third gong.' }] },
      { id: 'q', lines: ['The painted faces wore my company\'s helmets. My pheasant plumes. Stolen from wardrobe.', 'Bring them back, darling, and I will teach you how to bow.'], choices: [
        { text: 'I will find your plumes.', action: { type: 'accept', quest: 'sq_plumes' } },
        { text: 'Not now.' },
      ] },
    ],
  },
  {
    id: 'old_kwok', name: 'Old Kwok', zh: '郭伯', title: 'Bird Walker', place: 'bird_garden', dx: 4, dz: -3, look: 'elder', pose: 'sit',
    rootByQuest: { sq_songbird: 'q' },
    dialogue: [
      { id: 'root', lines: ['Every morning we bring the birds out so they can hear each other.', 'The robot ones learn from the real ones. The real ones are learning from the robots. Nobody is sure who is winning.'], choices: [BYE] },
      { id: 'q', lines: ['My Little Jade is gone. White-eye. Clockwork. Sings flat on the third note.', 'The Visors on the roost took her. I heard her. They do not deserve that third note.'], choices: [
        { text: 'I will bring her home.', action: { type: 'accept', quest: 'sq_songbird' } },
        { text: 'Not now.' },
      ] },
    ],
  },
  {
    id: 'operator_fung', name: 'Operator Fung', zh: '馮司機', title: 'Cable Car Station', place: 'cablecar_6', dx: -3, dz: 2, look: 'worker', pose: 'stand',
    dialogue: [
      { id: 'root', lines: ['Cable car to the Lantern Market. Straight across the Throat. Do not open the door to wave at people.', 'People open the door to wave at people.'], choices: [{ text: 'How old is this thing?', next: 'old' }, BYE] },
      { id: 'old', lines: ['The cable is new. The car is old. The man who maintains it is older. You see where this is going.'] },
    ],
  },

  // ================================================================ L3 Ghost Alleys
  {
    id: 'priest_shek', name: 'Priest Shek', zh: '石道長', title: 'Cyber-Priest', place: 'priest', dx: -2, dz: 2, look: 'priest', pose: 'pray', shop: 'shop_talisman',
    rootByQuest: { mq10_blackout: 'mq10' },
    dialogue: [
      { id: 'root', lines: ['Talismans, inked with cinnabar and solder. Burn one before you hit something. Burn two if it hits back.', 'The dead here are not evil. They are just wired wrong.'], choices: [
        { text: 'Show me your talismans.', action: { type: 'shop', shop: 'shop_talisman' } },
        { text: 'Why do jiangshi hop?', next: 'hop' },
        BYE,
      ] },
      { id: 'hop', lines: ['The old ones hopped because rigor mortis is stubborn. These ones hop because someone ran a copper spine through them and the firmware only knows one gait.', 'Death keeps its customs. Even when it is upgraded.'] },
      { id: 'mq10', lines: ['You fell a long way to get here. Most people who fall that far land in my care professionally.'], choices: [{ text: 'I need your help.' }] },
    ],
  },
  {
    id: 'dr_lin', name: 'Dr. Lin', zh: '林醫生', title: 'Black Lotus Surgeon', place: 'black_clinic', dx: 2, dz: -2, look: 'doctor', pose: 'stand', shop: 'shop_black_lotus',
    rootByQuest: { sq_wire_spines: 'q' },
    dialogue: [
      { id: 'root', lines: ['Black Lotus Clinic. No names, no questions, no refunds.', 'Charms, implants, minor resurrections. Mind the chair.'], choices: [
        { text: 'Show me the charms.', action: { type: 'shop', shop: 'shop_black_lotus' } },
        { text: 'Why does the chair need minding?', next: 'chair' },
        BYE,
      ] },
      { id: 'chair', lines: ['It bites. Old jiangshi part in the hinge. I keep meaning to fix it. I keep not meaning it enough.'] },
      { id: 'q', lines: ['I need two jiangshi wire spines. Intact. Twitching is fine. Twitching is preferable.', 'For research. Do not make that face; it is a very ethical sort of research.'], choices: [
        { text: 'Two spines. Fine.', action: { type: 'accept', quest: 'sq_wire_spines' } },
        { text: 'Not now.' },
      ] },
    ],
  },
  {
    id: 'paper_choi', name: 'Paper-maker Choi', zh: '蔡紙紮', title: 'Joss-Paper Craftsman', place: 'paper_street', dx: 4, dz: -3, look: 'merchant', pose: 'sit',
    rootByQuest: { sq_paper_car: 'q' },
    dialogue: [
      { id: 'root', lines: ['Paper houses, paper servants, paper phones with paper chargers. Burn it and it arrives on the other side.', 'Delivery is guaranteed. Complaints are rare.'], choices: [{ text: 'Do the dead ever complain?', next: 'complain' }, BYE] },
      { id: 'complain', lines: ['Once. A man came back in a dream and said the paper mansion had no bathroom. I made him a bathroom. He has not been back.', 'Satisfied customer.'] },
      { id: 'q', lines: ['Special order: a paper sports car. Client insists on working headlamps. Client has been dead a week and is getting impatient.', 'Neon tubes for the lamps, and some spent jiangshi tags. The ink holds the light.'], choices: [
        { text: 'I will find your parts.', action: { type: 'accept', quest: 'sq_paper_car' } },
        { text: 'Not now.' },
      ] },
    ],
  },
  {
    id: 'widow_kam', name: 'Widow Kam', zh: '甘寡婦', place: 'coffin_row', dx: 6, dz: -2, look: 'granny', pose: 'sit',
    rootByQuest: { sq_widow_kam: 'q' },
    dialogue: [
      { id: 'root', lines: ['Coffin homes. Cheap, quiet, and the neighbours keep to themselves.', 'Mostly.'], choices: [BYE] },
      { id: 'q', lines: ['My husband is out walking again. Fifty-one years married, he always went for a walk after dinner.', 'Now he goes with the others, and he hops. Put him back in his drawer, child. Gently. He has bad knees.'], choices: [
        { text: 'I will bring him home.', action: { type: 'accept', quest: 'sq_widow_kam' } },
        { text: 'Not now.' },
      ] },
    ],
  },

  // ================================================================ L7 Rail City
  {
    id: 'conductor_pang', name: 'Conductor Pang', zh: '彭車長', title: 'Southern Cross Station', place: 'station_south', dx: 3, dz: -2, look: 'guard', pose: 'stand',
    rootByQuest: { mq12_monorail: 'mq12', sq_fare_dodgers: 'q' },
    dialogue: [
      { id: 'root', lines: ['Southern Cross. Trains every nine minutes, unless someone is on the roof.', 'Someone is always on the roof.'], choices: [
        { text: 'Tell me about the line.', next: 'line' },
        BYE,
      ] },
      { id: 'line', lines: ['One loop. Twenty stations. Straight through the Needle Tower, because the tower was there first and nobody would move.', 'My grandfather punched the first ticket. I will punch the last one, at this rate.'] },
      { id: 'mq12', lines: ['You are the one who came down the Throat with an umbrella. The platform still talks about it.', 'You want the 9:40.'], choices: [{ text: 'I want the 9:40.' }] },
      { id: 'q', lines: ['The Iron Rail cutters have never once paid a fare. Not once. I keep a list.', 'Ride the loop. Fine them. Use whatever currency they understand.'], choices: [
        { text: 'Tickets, please.', action: { type: 'accept', quest: 'sq_fare_dodgers' } },
        { text: 'Not now.' },
      ] },
    ],
  },
  {
    id: 'signalman_yau', name: 'Signalman Yau', zh: '邱信號', title: 'Signal Tower', place: 'signal_tower', dx: -4, dz: 12, look: 'worker', pose: 'stand',
    rootByQuest: { mq13_dragon_line: 'mq13', sq_signal_jam: 'q' },
    dialogue: [
      { id: 'root', lines: ['Red, green, amber. Three colours and the whole city depends on me getting the order right.', 'I have not slept since the drones moved in.'], choices: [BYE] },
      { id: 'mq13', lines: ['Do not touch the brass lever. Do not touch it. Why are you looking at it like that?'], choices: [{ text: 'I need to touch it.' }] },
      { id: 'q', lines: ['Signal drones. Jamming my board. Two trains met in the Needle Tower this morning. Gently. Very gently. Still.', 'Swat them, then clear the board. I will hold the trains. I will try to hold the trains.'], choices: [
        { text: 'Leave the drones to me.', action: { type: 'accept', quest: 'sq_signal_jam' } },
        { text: 'Not now.' },
      ] },
    ],
  },
  {
    id: 'spanner', name: 'Spanner', zh: '士巴拿', title: 'Rail Rat', place: 'station_north', dx: 4, dz: 3, look: 'child', pose: 'wave',
    rootByQuest: { sq_rail_rat: 'q' },
    dialogue: [
      { id: 'root', lines: ['Is that parcel for me? It is never for me. Is it for the conductor? He gets everything.', 'I know every train on the loop by its squeak.'], choices: [{ text: 'Where are your parents?', next: 'parents' }, BYE] },
      { id: 'parents', lines: ['Dad drives the 6:15. Mum drives the 6:16. They wave. It is romantic. Disgusting, but romantic.'] },
      { id: 'q', lines: ['You want to be a Rail Rat? Everybody wants to be a Rail Rat.', 'Rules: ride the whole loop three times. Touch the Needle. Then come back and swear. Not the oath, I mean actually swear, it is part of it.'], choices: [
        { text: 'I want to be a Rail Rat.', action: { type: 'accept', quest: 'sq_rail_rat' } },
        { text: 'Not now.' },
      ] },
    ],
  },

  // ================================================================ L2 Rust Foundry
  {
    id: 'old_tie', name: 'Old Tie', zh: '鐵叔', title: 'Weaponsmith', place: 'smith', dx: 0, dz: 3, look: 'smith', pose: 'hammer',
    rootByQuest: { mq14_foundry: 'mq14' },
    dialogue: [
      { id: 'root', lines: ['Bring me scrap, tubes, jade, scale. I bring you something that cuts better.', 'Do not touch the anvil. It is hot. It is always hot. That is the point of it.'], choices: [
        { text: 'Upgrade my weapons.', action: { type: 'upgrade' } },
        { text: 'What do you need?', next: 'needs' },
        BYE,
      ] },
      { id: 'needs', lines: ['Scrap for a first fold. Neon tube for the second. Jade chip for the third. Dragon scale for the fourth.', 'Fifth fold, you bring me a better smith.'] },
      { id: 'mq14', lines: ['Granny Mei\'s courier. I can tell by the way you are standing like you are about to be asked for something.', 'Come in. I have a kettle she owes me for.'], choices: [{ text: 'About the kettle...' }] },
    ],
  },
  {
    id: 'engineer_ma', name: 'Chief Engineer Ma', zh: '馬總工', title: 'Pump Hall', place: 'pump_hall', dx: -4, dz: 4, look: 'worker', pose: 'stand',
    rootByQuest: { mq15_furnace: 'mq15', sq_pressure: 'q' },
    dialogue: [
      { id: 'root', lines: ['These pumps hold the black water down. If they stop, the Sump comes up to visit.', 'The Sump is not a good guest.'], choices: [{ text: 'How long would it take?', next: 'long' }, BYE] },
      { id: 'long', lines: ['To flood Level 2? Four hours. Level 3? A day. Up to the market? Let us not do that sum.'] },
      { id: 'mq15', lines: ['You are the one Jiulong talks to. Good. Talk to it about my furnace.'], choices: [{ text: 'Tell me about the furnace.' }] },
      { id: 'q', lines: ['Three pressure valves. Turned by hand, because the automatic ones were sold for scrap in 1987.', 'The welders keep turning them back. I do not know why. I do not think they know why.'], choices: [
        { text: 'I will turn the valves.', action: { type: 'accept', quest: 'sq_pressure' } },
        { text: 'Not now.' },
      ] },
    ],
  },
  {
    id: 'magpie', name: 'Magpie', zh: '喜鵲', title: 'Scavenger', place: 'scrapyard', dx: 6, dz: -8, look: 'hooded', pose: 'stand', shop: 'shop_magpie',
    rootByQuest: { sq_magpie: 'q' },
    dialogue: [
      { id: 'root', lines: ['Everything here was something. Now it is my thing.', 'Buying? I sell scrap, tubes, the occasional jade. Nobody asks where. That is what makes it occasional.'], choices: [
        { text: 'Show me what you have.', action: { type: 'shop', shop: 'shop_magpie' } },
        BYE,
      ] },
      { id: 'q', lines: ['Slag glass. The people on Level 8 buy it as art. Green-black, with bubbles. They hang it in windows.', 'Get me five. Knock down some smelter drones while you are at it; they eat the good pieces.'], choices: [
        { text: 'Five pieces of art.', action: { type: 'accept', quest: 'sq_magpie' } },
        { text: 'Not now.' },
      ] },
    ],
  },
  {
    id: 'stoker_lo', name: 'Stoker Lo', zh: '老盧', title: 'Furnace Stoker', place: 'great_furnace', dx: 12, dz: -6, look: 'worker', pose: 'hammer',
    rootByQuest: { sq_furnace_god: 'q' },
    dialogue: [
      { id: 'root', lines: ['Shovel, throw, step back. Shovel, throw, step back. Thirty years.', 'The furnace does not care who feeds it. That is why I like it.'], choices: [BYE] },
      { id: 'q', lines: ['The enforcers take a cut of every shift. From people who shovel ash for a living.', 'Break them. Then put some ash on the Furnace God\'s shrine. Do it properly. He notices.'], choices: [
        { text: 'Consider it done.', action: { type: 'accept', quest: 'sq_furnace_god' } },
        { text: 'Not now.' },
      ] },
    ],
  },

  // ================================================================ L8 Cloud Pavilions
  {
    id: 'keeper_yan', name: 'Keeper Yan', zh: '嚴館長', title: 'Hall of Records', place: 'archive', dx: -3, dz: 2, look: 'elder', pose: 'stand',
    rootByQuest: { mq16_archive: 'mq16' },
    dialogue: [
      { id: 'root', lines: ['Every deed, lease and debt in the city. Filed, cross-filed, and occasionally eaten by silverfish.', 'Paper outlives everyone. That is not a comfort; it is a warning.'], choices: [{ text: 'Who owns the city?', next: 'owns' }, BYE] },
      { id: 'owns', lines: ['Officially: nine ward councils. Actually: whoever holds the most paper. This decade, that is a woman on a boat.'] },
      { id: 'mq16', lines: ['You have the look of someone about to ask for a file. Everyone has that look. Most of them leave with a different look.'], choices: [{ text: 'The Golden Carp.' }] },
    ],
  },
  {
    id: 'lady_bai', name: 'Lady Bai', zh: '白夫人', title: 'Glass Teahouse', place: 'glass_teahouse', dx: 2, dz: 3, look: 'noble', pose: 'sit', shop: 'shop_glass',
    rootByQuest: { mq16_archive: 'mq16', mq17_porcelain: 'mq17', sq_hairpin: 'q' },
    dialogue: [
      { id: 'root', lines: ['A courier in the Glass Teahouse. How refreshing. Mind the floor, it was very expensive and it is very clear how far down it goes.'], choices: [
        { text: 'What do you serve?', action: { type: 'shop', shop: 'shop_glass' } },
        { text: 'Tell me about Level 8.', next: 'level8' },
        BYE,
      ] },
      { id: 'level8', lines: ['Glass, lacquer, people who have never been below Level 6 and describe it as "vibrant".', 'I was born on Level 2. Nobody here knows. You will not tell them.'] },
      { id: 'mq16', lines: ['Keeper Yan sent you. He sends me everyone with a question he does not want to answer.'], choices: [{ text: 'Madam Xu.' }] },
      { id: 'mq17', lines: ['Have you spoken to my captain yet? Small words, I said.'], choices: [BYE] },
      { id: 'q', lines: ['I lost my grandmother\'s hairpin at cards to Captain Bai of the porcelain guard.', 'He does not play cards. He is porcelain. And yet. Fetch it from his footlocker, would you?'], choices: [
        { text: 'I will fetch it.', action: { type: 'accept', quest: 'sq_hairpin' } },
        { text: 'Not now.' },
      ] },
    ],
  },
  {
    id: 'astronomer_hui', name: 'Astronomer Hui', zh: '許天官', title: 'Star Observatory', place: 'observatory', dx: -3, dz: 3, look: 'elder', pose: 'stand',
    rootByQuest: { sq_starchart: 'q' },
    dialogue: [
      { id: 'root', lines: ['The aurora screen shows the sky as it was the night the city was founded. I chart it anyway.', 'It has not changed in nine hundred years. It is very relaxing.'], choices: [{ text: 'Is there a real sky?', next: 'real' }, BYE] },
      { id: 'real', lines: ['On the crown, they say. Wind, rain, actual stars. I went once. It was cold. I came back down.'] },
      { id: 'q', lines: ['Crane drones nest in my dome. They knocked the armillary out of true. The Yellow Dragon is sitting over the pawnshop.', 'Clear them out. Then turn the rings until the dragon is over the Throat again.'], choices: [
        { text: 'I will fix your sky.', action: { type: 'accept', quest: 'sq_starchart' } },
        { text: 'Not now.' },
      ] },
    ],
  },
  {
    id: 'gardener_mok', name: 'Gardener Mok', zh: '莫園丁', title: 'Jade Garden', place: 'jade_garden', dx: 12, dz: -2, look: 'worker', pose: 'sweep',
    rootByQuest: { sq_koi: 'q' },
    dialogue: [
      { id: 'root', lines: ['Three hundred koi in the pond. Each one has a name. Each one has opinions.'], choices: [BYE] },
      { id: 'q', lines: ['The crane drones scoop my koi out of the pond and blow glass around them. For decoration.', 'Bring me three back. Prosperity, Longevity and Gary. Gary bites.'], choices: [
        { text: 'I will bring them home.', action: { type: 'accept', quest: 'sq_koi' } },
        { text: 'Not now.' },
      ] },
    ],
  },

  // ================================================================ L1 The Sump
  {
    id: 'ferryman', name: 'The Ferryman', zh: '擺渡人', place: 'ferryman', dx: 0, dz: 2, look: 'ferryman', pose: 'stand',
    rootByQuest: { mq18_sump: 'mq18', sq_ferry_toll: 'q' },
    dialogue: [
      { id: 'root', lines: ['Fare is one coin. The living pay on the way over. The others pay however they can.', 'I have a lot of shoes.'], choices: [
        { text: 'How long have you been down here?', next: 'long' },
        BYE,
      ] },
      { id: 'long', lines: ['Since before the restaurant. After the fort. Somewhere in between, I stopped counting.'] },
      { id: 'mq18', lines: ['A courier. Rare down here. Most things that come down the Throat are not delivering.'], choices: [{ text: 'I need a crossing.' }] },
      { id: 'q', lines: ['The drowned around the stilts have stopped paying. They climb aboard, ride across, and climb off.', 'Collect their fare. Firmly.'], choices: [
        { text: 'I will collect.', action: { type: 'accept', quest: 'sq_ferry_toll' } },
        { text: 'Not now.' },
      ] },
    ],
  },
  {
    id: 'grandmother_sha', name: 'Grandmother Sha', zh: '沙婆', title: 'Stilt Village', place: 'shanty', dx: -4, dz: 3, look: 'granny', pose: 'sit', shop: 'shop_stilt',
    rootByQuest: { mq20_golden_carp: 'mq20', sq_rain_widow: 'q' },
    dialogue: [
      { id: 'root', lines: ['Congee, snake wine, and whatever the nets bring up. Buy something or stop dripping on my floor.'], choices: [
        { text: 'What are you selling?', action: { type: 'shop', shop: 'shop_stilt' } },
        { text: 'Tell me about Madam Xu.', next: 'xu' },
        BYE,
      ] },
      { id: 'xu', lines: ['Little Xu. Sold fish heads off a plank, there, by the third stilt. Clever girl. Hungry girl.', 'Hunger is fine. It is what you feed it that matters.'] },
      { id: 'mq20', lines: ['You want to go aboard the Carp. I can see it on you. Everybody who wants that has the same look: like dinner.'], choices: [{ text: 'I need an invitation.' }] },
      { id: 'q', lines: ['My daughter drowned at the shrine under the Rain Well. Years ago.', 'Something stands in the rain there now, with her face. Let her rest. I cannot do it. I tried.'], choices: [
        { text: 'I will let her rest.', action: { type: 'accept', quest: 'sq_rain_widow' } },
        { text: 'Not now.' },
      ] },
    ],
  },
  {
    id: 'fisher_lau', name: 'Fisher Lau', zh: '劉漁翁', place: 'sump_dock', dx: 5, dz: -3, look: 'worker', pose: 'stand',
    rootByQuest: { sq_pearls: 'q' },
    dialogue: [
      { id: 'root', lines: ['Nothing bites down here any more. Well. Nothing I want biting.'], choices: [BYE] },
      { id: 'q', lines: ['The pearls grow on the drowned now. Black ones. The Golden Carp pays for them; puts them in the soup.', 'Bring me five. I take a cut. You take a cut. Nobody orders the soup.'], choices: [
        { text: 'Five pearls.', action: { type: 'accept', quest: 'sq_pearls' } },
        { text: 'Not now.' },
      ] },
    ],
  },
  {
    id: 'monk_yat', name: 'Brother Yat', zh: '一法師', title: 'Keeper of the Drowned Shrine', place: 'drowned_shrine', dx: 6, dz: -4, look: 'monk', pose: 'pray',
    dialogue: [
      { id: 'root', lines: ['It has rained in this one place for three hundred years. I came to find out why.', 'I am still finding out.'], choices: [
        { text: 'Bless me. (Heal)', action: { type: 'heal' } },
        { text: 'Why does it rain here?', next: 'rain' },
        BYE,
      ] },
      { id: 'rain', lines: ['The Rain Well drips through five cities. Every leak, every spill, every tear, it ends up here.', 'Someone has to sit under it. It might as well be someone with an umbrella.'] },
    ],
  },

  // ================================================================ L9 The Crown
  {
    id: 'hermit_lei', name: 'Hermit Lei', zh: '雷隱士', title: 'Storm Monk', place: 'storm_temple', dx: 4, dz: 6, look: 'monk', pose: 'pray',
    rootByQuest: { mq21_pagoda: 'mq21', sq_bells: 'q' },
    dialogue: [
      { id: 'root', lines: ['Up here the city ends and the sky begins, and they argue about it every afternoon.', 'I pray to the storm. The storm does not answer. That is the arrangement.'], choices: [
        { text: 'What happened to the monks?', next: 'monks' },
        BYE,
      ] },
      { id: 'monks', lines: ['The Abbot offered them an answer. Most of them took it.', 'An answered prayer is the most dangerous thing in the world, Courier.'] },
      { id: 'mq21', lines: ['You came up through every city. I could hear the seals waking one by one. Like bells.'], choices: [{ text: 'Where is the Abbot?' }] },
      { id: 'q', lines: ['Three bells: in the Antenna Forest, here at the temple, and at the Typhoon Wall.', 'Ring them, so the storm knows somebody still lives up here.'], choices: [
        { text: 'I will ring them.', action: { type: 'accept', quest: 'sq_bells' } },
        { text: 'Not now.' },
      ] },
    ],
  },
  {
    id: 'lineman_chow', name: 'Lineman Chow', zh: '周綫工', title: 'Crown Relay', place: 'crown_landing', dx: -4, dz: -3, look: 'worker', pose: 'stand', shop: 'shop_lineman',
    rootByQuest: { sq_lineman: 'q' },
    dialogue: [
      { id: 'root', lines: ['Last mile of cable in the city. Everything you have ever heard on a radio came through these masts.', 'Want something? I keep a locker. Pills, tonics, scales. Do not ask where the scales are from.'], choices: [
        { text: 'Open the locker.', action: { type: 'shop', shop: 'shop_lineman' } },
        BYE,
      ] },
      { id: 'q', lines: ['Crown hornets nested in the relay. The whole crown is going deaf.', 'Swat them, then reset the mast. Hold on to something while you do. Something not metal.'], choices: [
        { text: 'I will reset the relay.', action: { type: 'accept', quest: 'sq_lineman' } },
        { text: 'Not now.' },
      ] },
    ],
  },
  {
    id: 'kite_siu', name: 'Kite-maker Siu', zh: '蕭紙鳶', place: 'typhoon_vista', dx: -6, dz: -4, look: 'hooded', pose: 'stand',
    rootByQuest: { sq_last_kite: 'q' },
    dialogue: [
      { id: 'root', lines: ['You can see the edge of the world from here. It is a wall of cloud.', 'Every year I let one kite go into it. For the ones who went first.'], choices: [BYE] },
      { id: 'q', lines: ['This year\'s kite is ready. A carp, painted. The elders will not let me near the wall; the lightning has got into them.', 'Clear the way, and carry it to the edge with me.'], choices: [
        { text: 'Let us go.', action: { type: 'accept', quest: 'sq_last_kite' } },
        { text: 'Not now.' },
      ] },
    ],
  },
];
