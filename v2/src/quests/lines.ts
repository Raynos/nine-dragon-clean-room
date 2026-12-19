// Every spoken line of the first slice's quests, in the form of audio/voices/lines.ts: [notes for the actor] are
// not spoken. They are recorded: a changed word or id makes its recording stale. English, short, said by somebody
// to somebody. Who says what when is in main.ts and sides.ts beside this.
// The Courier is "they" in every text. Nobody says aloud that two of the clues belong together (docs/v2/QUESTS.md).

/** `voice`: for whoever invents or casts it */
export const VOICES = {
  courier: { name: 'Courier', voice: 'Early twenties, could be anyone; low, dry and unhurried. Speaks little, means it. Light city accent.' },
  yeung: { name: 'Old Yeung', voice: 'Late seventies, thin and gravelly, a cough in it. Slow, proud, precise about stairs. Hong Kong accented English.' },
  ling: { name: 'Siu Ling', voice: 'A girl of about fourteen, bright, quick and cheeky, always half out of breath. Very sure of herself.' },
  ma: { name: 'Chief Engineer Ma', voice: 'Mid fifties, warm alto, calm as a good doctor. Tired underneath. Never raises her voice; pauses before hard things.' },
  seven: { name: 'Auntie Seven', voice: 'Sixties, smoky, flat and quick. Gruff on top, soft below. Says kind things as if they were complaints.' },
  pang: { name: 'Conductor Pang', voice: 'Fifties, round tenor, station-announcement diction that cracks when he is nervous. Dignified and easily alarmed.' },
  yee: { name: 'Lantern-maker Yee', voice: 'Seventies, soft and papery, gentle. Leaves gaps. Sounds as if he is holding something breakable.' },
  ho: { name: 'Mr. Ho', voice: 'Fifties, big chest voice, talks over a boiling kitchen. Laughs easily; when he stops, you notice.' },
  chow: { name: 'Lineman Chow', voice: 'Forties, hoarse from shouting over steam. Cheerful about danger. Clipped, workmanlike.' },
  lau: { name: 'Mr. Lau', voice: 'Man, late seventies. Light, courteous, unhurried. Perfectly content; you slowly see what it cost.' },
  mrs: { name: 'Mrs. Lau', voice: 'Woman, seventies. Brisk and exact, talks to timetables. The briskness breaks easily.' },
  ping: { name: 'Ping', voice: 'Woman, thirties. Fast, warm, proud of her cooking and easily hurt about it. Always working as she talks.' },
  guo: { name: 'Mr. Guo', voice: 'Man, sixties. Low, careful, tidy. No self-pity at all. A rare laugh that surprises him.' },
  fei: { name: 'Cobbler Fei', voice: 'Man, sixties. Dry and amused, tacks between his lips. Fond of everybody, admits nothing.' },
  bo: { name: 'Bo', voice: 'Man, fifties, the elder. Stiff, proud, formal. Minds more than he says.' },
  jun: { name: 'Jun', voice: 'Man, late forties, the younger. Quick and light, pretends not to care, badly.' },
  fong: { name: 'Dr. Fong', voice: 'Woman, forties. Crisp professional charm, a little too fast when she is unsure.' },
  tam: { name: 'Mr. Tam', voice: 'Man, forties. Nervous whisper with a sore jaw; grows cheerful once he has decided to enjoy it.' },
  lan: { name: 'Mrs. Lan', voice: 'Woman, thirties. Tired, kind, quiet so as not to wake or worry anybody.' },
  dou: { name: 'Little Dou', voice: 'A boy of about six. Loud, joyful, completely serious about baths.' },
  boy: { name: 'Golden Carp Boy', voice: 'Seventeen, nasal, acting tougher than he is.' },
  pole: { name: 'Red Pole', voice: 'Forties, very deep, slow and polite. Never needs to hurry.' },
  visor: { name: 'Neon Visor', voice: 'Twenties, flat and bored, through a cheap helmet speaker.' },
  mask: { name: 'Painted Face', voice: 'Thirties, silky stage voice, muffled by a mask. Relishes each word.' },
  porter: { name: 'Porter', voice: 'Man, sixties. High, cracked and breathless, a street seller\'s carry gone thin; a wheeze between words. Everything is a catastrophe, then suddenly tender.' },
  onlooker: { name: 'Onlooker', voice: 'Woman, fifties. Broad, lazy drawl with a toothpick in it; enjoys other people\'s trouble.' },
  hawk: { name: 'Neon Hawk', voice: 'Mid twenties woman, cold through the helmet; without it, suddenly young and tired.' },
} as const;
export type VoiceId = keyof typeof VOICES;

export interface QuestLine {
  who: VoiceId; lang: 'en'; kind: 'story'; text: string; takes: readonly string[];
  /** what it is heard through. The game adds that sound; the recording is clean. Left out: nothing */
  through?: 'speaker' | 'helmet' | 'mask';
}

/** the recordings, beside the others under ~/.cache/nine-dragon-voices */
const two = (id: string) => [`quests/${id}__t1`, `quests/${id}__t2`] as const;

export const QUEST_LINES = {
  // ---- 1. The Covered Road
  'ma.morning': { who: 'ma', lang: 'en', kind: 'story', text: '[over a station speaker; warm, practised, a little tired] This is Chief Engineer Ma. Good morning, Dragon Gate.', takes: two('ma.morning'), through: 'speaker' },
  'ma.walk': { who: 'ma', lang: 'en', kind: 'story', text: '[over a station speaker; the same calm she always uses] The stairs are quite safe. Please walk.', takes: two('ma.walk'), through: 'speaker' },
  'ling.who-for': { who: 'ling', lang: 'en', kind: 'story', text: "[walking backwards, nosy] You're a courier! Who's it for?", takes: two('ling.who-for') },
  'courier.by-hand': { who: 'courier', lang: 'en', kind: 'story', text: '[plain, a job is a job] Chief Engineer Ma. By hand.', takes: two('courier.by-hand') },
  'ling.everyone': { who: 'ling', lang: 'en', kind: 'story', text: '[rolling her eyes] Everyone wants her. Auntie Seven will know.', takes: two('ling.everyone') },
  'ling.hook': { who: 'ling', lang: 'en', kind: 'story', text: '[pointing across the square, delighted] Under the striped roof! Not the long way. Throw your hook. Everybody does.', takes: two('ling.hook') },
  'seven.weather': { who: 'seven', lang: 'en', kind: 'story', text: '[wiping a counter that is already clean] Sit. You look like weather.', takes: two('seven.weather') },
  'seven.cup': { who: 'seven', lang: 'en', kind: 'story', text: '[stops a sliding cup with one finger, not looking] It does that now.', takes: two('seven.cup') },
  'courier.level': { who: 'courier', lang: 'en', kind: 'story', text: '[eyeing the cup] Is the table level?', takes: two('courier.level') },
  'seven.level': { who: 'seven', lang: 'en', kind: 'story', text: '[offended, then less sure] I bought it level.', takes: two('seven.level') },
  'courier.maker': { who: 'courier', lang: 'en', kind: 'story', text: '[getting on with it] I need Engineer Ma.', takes: two('courier.maker') },
  'seven.half': { who: 'seven', lang: 'en', kind: 'story', text: '[fond, a bit worried] Pays for two teas. Drinks half of one.', takes: two('seven.half') },
  'seven.office': { who: 'seven', lang: 'en', kind: 'story', text: '[a nod across the square] Her office is at the broken clock, at the mouth of Train Street.', takes: two('seven.office') },
  'seven.company': { who: 'seven', lang: 'en', kind: 'story', text: '[not turning round, drying a cup] Company. Mind my cups.', takes: two('seven.company') },
  'boy.tea': { who: 'boy', lang: 'en', kind: 'story', text: '[swaggering, very pleased with himself] Tea money, Auntie. Now. And you, sit down.', takes: two('boy.tea') },
  'seven.first': { who: 'seven', lang: 'en', kind: 'story', text: '[pouring, as if nothing happened] Sit. That one is on the house.', takes: two('seven.first') },
  'seven.till': { who: 'seven', lang: 'en', kind: 'story', text: '[sliding coins over, gruff] Their tea money. Earned, I think. Spend it here.', takes: two('seven.till') },
  'seven.again': { who: 'seven', lang: 'en', kind: 'story', text: '[without looking up] Back in one piece. Buying?', takes: two('seven.again') },
  'courier.gone': { who: 'courier', lang: 'en', kind: 'story', text: '[reading a note on a door, flat] "Gone to look at a door." Of course.', takes: two('courier.gone') },
  'ling.train': { who: 'ling', lang: 'en', kind: 'story', text: "[popping up beside you] A door? That's Conductor Pang. Follow the trains, to the tower!", takes: two('ling.train') },
  'ling.home': { who: 'ling', lang: 'en', kind: 'story', text: "[already leaving, kind] I'm walking Grandpa home. Eighteen Steps. Come and see us!", takes: two('ling.home') },

  // ---- 2. Doors That Stick
  'pang.mind': { who: 'pang', lang: 'en', kind: 'story', text: '[official, then giving up] Mind the gap. Mind the door. Mind... all of it.', takes: two('pang.mind') },
  'pang.thinking': { who: 'pang', lang: 'en', kind: 'story', text: '[proud, through his teeth, shoulder to the door] It is not stuck. It is thinking.', takes: two('pang.thinking') },
  'courier.ma-door': { who: 'courier', lang: 'en', kind: 'story', text: '[looking along the frame] Did Engineer Ma see this?', takes: two('courier.ma-door') },
  'pang.quiet': { who: 'pang', lang: 'en', kind: 'story', text: '[lowered voice] She held a ruler to it and went quiet.', takes: two('pang.quiet') },
  'pang.crowbar': { who: 'pang', lang: 'en', kind: 'story', text: '[ashamed] My crowbar would help. The Carp Boys have my crowbar.', takes: two('pang.crowbar') },
  'pang.yard': { who: 'pang', lang: 'en', kind: 'story', text: '[indignant] They sit in the tower yard and sell people the way out.', takes: two('pang.yard') },
  'courier.ask': { who: 'courier', lang: 'en', kind: 'story', text: "[dry] I'll ask nicely.", takes: two('courier.ask') },
  'pang.distance': { who: 'pang', lang: 'en', kind: 'story', text: '[sincere advice] Ask from a distance.', takes: two('pang.distance') },
  'courier.many': { who: 'courier', lang: 'en', kind: 'story', text: '[practical] How many of them?', takes: two('courier.many') },
  'pang.counted': { who: 'pang', lang: 'en', kind: 'story', text: '[after thinking about it] More than one. I stopped there.', takes: two('pang.counted') },
  'pang.step': { who: 'pang', lang: 'en', kind: 'story', text: '[calling after you] When they shout, step aside! That is what I do!', takes: two('pang.step') },
  'boy.yard': { who: 'boy', lang: 'en', kind: 'story', text: '[shouting across a yard, young, cocky] Oi! This yard is ours! Walking costs money!', takes: two('boy.yard') },
  'boy.toll': { who: 'boy', lang: 'en', kind: 'story', text: '[young, swaggering, enjoying it] Two coins in. Four coins out.', takes: two('boy.toll') },
  'pang.here': { who: 'pang', lang: 'en', kind: 'story', text: '[calling out, waving, hopeful] Over here! Under the tracks! Did you get it?', takes: two('pang.here') },
  'pang.three': { who: 'pang', lang: 'en', kind: 'story', text: '[straining] On three. One... [amazed] It shut. It shut!', takes: two('pang.three') },
  'pang.frame': { who: 'pang', lang: 'en', kind: 'story', text: "[pats the door, then frowns, honest] Forty years, this door. It's the frame that moved.", takes: two('pang.frame') },
  'pang.lanterns': { who: 'pang', lang: 'en', kind: 'story', text: '[helpful again] She took the West Market train. Something about lanterns.', takes: two('pang.lanterns') },

  // ---- 3. Every Lantern Leans
  'yee.calls': { who: 'yee', lang: 'en', kind: 'story', text: '[calling out over a busy market, tired and warm] Lanterns! Hung straight! I think. Lanterns!', takes: two('yee.calls') },
  'yee.row': { who: 'yee', lang: 'en', kind: 'story', text: '[quiet, not wanting it to be true] Look along the row. Tell me they hang straight.', takes: two('yee.row') },
  'courier.straight': { who: 'courier', lang: 'en', kind: 'story', text: '[a kind lie] They look straight.', takes: two('courier.straight') },
  'yee.kind': { who: 'yee', lang: 'en', kind: 'story', text: '[gently] You are kind. Look again.', takes: two('yee.kind') },
  'courier.lean': { who: 'courier', lang: 'en', kind: 'story', text: '[plain] They all lean.', takes: two('courier.lean') },
  'yee.same': { who: 'yee', lang: 'en', kind: 'story', text: "[nods, unhappy] A hand's width. Every one. The same way.", takes: two('yee.same') },
  'yee.hung': { who: 'yee', lang: 'en', kind: 'story', text: '[to himself] I hung them straight. I hang them all straight.', takes: two('yee.hung') },
  'yee.wind': { who: 'yee', lang: 'en', kind: 'story', text: '[puzzled, not accusing] Engineer Ma said it was the wind. Indoors.', takes: two('yee.wind') },
  'yee.carry': { who: 'yee', lang: 'en', kind: 'story', text: "[holding out a lit lantern like a child] Take one up to Goldfish Steps. Prove I'm only old.", takes: two('yee.carry') },
  'yee.twice': { who: 'yee', lang: 'en', kind: 'story', text: "[brightening] Up the stairs, or over the red roofs. Jump, then jump again. She won't spill.", takes: two('yee.twice') },
  'pole.rent': { who: 'pole', lang: 'en', kind: 'story', text: '[big, slow, pleasant] Pretty lamp. This month the rent is a pretty lamp.', takes: two('pole.rent') },
  'courier.more': { who: 'courier', lang: 'en', kind: 'story', text: '[low, to themself, holding the lantern up] It leans more up here.', takes: two('courier.more') },
  'yee.not-old': { who: 'yee', lang: 'en', kind: 'story', text: '[out of breath, a small laugh that stops] So. Not old, then.', takes: two('yee.not-old') },
  'yee.leave': { who: 'yee', lang: 'en', kind: 'story', text: '[looking up at it] Leave it there. People should have something to look at.', takes: two('yee.leave') },
  'yee.counting': { who: 'yee', lang: 'en', kind: 'story', text: '[remembering] She went to Eighteen Steps. A man there is counting stairs.', takes: two('yee.counting') },

  // ---- 4. The Nineteenth Step
  'yeung.aloud': { who: 'yeung', lang: 'en', kind: 'story', text: '[counting out loud as he climbs, for anybody to hear] Thirteen! Fourteen! Fifteen!', takes: two('yeung.aloud') },
  'yeung.count': { who: 'yeung', lang: 'en', kind: 'story', text: '[counting under his breath, a step at a time] Sixteen. Seventeen. Eighteen.', takes: two('yeung.count') },
  'yeung.nineteen': { who: 'yeung', lang: 'en', kind: 'story', text: '[stops, one foot in the air] ...Nineteen.', takes: two('yeung.nineteen') },
  'yeung.sixty': { who: 'yeung', lang: 'en', kind: 'story', text: '[sore at himself] Eighteen steps, sixty years. Have I gone soft, or has the stair?', takes: two('yeung.sixty') },
  'yeung.mine': { who: 'yeung', lang: 'en', kind: 'story', text: '[quiet, he has said this before] It was my own stair first. Then the one in the square.', takes: two('yeung.mine') },
  'ling.believe': { who: 'ling', lang: 'en', kind: 'story', text: "[low, so he won't hear] I counted too. I told him I got eighteen.", takes: two('ling.believe') },
  'ling.glass': { who: 'ling', lang: 'en', kind: 'story', text: '[proud to know it] Engineer Ma glues glass on cracks. If it snaps, the wall moved.', takes: two('ling.glass') },
  'courier.snap': { who: 'courier', lang: 'en', kind: 'story', text: '[careful] Did it snap?', takes: two('courier.snap') },
  'ling.somebody': { who: 'ling', lang: 'en', kind: 'story', text: "[angry] No! Somebody's smashing them!", takes: two('ling.somebody') },
  'courier.know': { who: 'courier', lang: 'en', kind: 'story', text: "[working it out] Then we'd know.", takes: two('courier.know') },
  'ling.said': { who: 'ling', lang: 'en', kind: 'story', text: "[vindicated] That's what I said! So why are they smashing them?", takes: two('ling.said') },
  'ling.run': { who: 'ling', lang: 'en', kind: 'story', text: "[shouting, pointing down the stairs] There! Visors! They're going for the long landing. Run!", takes: two('ling.run') },
  'visor.no-crack': { who: 'visor', lang: 'en', kind: 'story', text: '[bored, through a helmet] No glass, no crack. No crack, no problem.', takes: two('visor.no-crack'), through: 'helmet' },
  'courier.whole': { who: 'courier', lang: 'en', kind: 'story', text: '[out of breath, relieved] Last one. Still whole.', takes: two('courier.whole') },
  'yeung.tomorrow': { who: 'yeung', lang: 'en', kind: 'story', text: '[dignified] Good. Then tomorrow I count again.', takes: two('yeung.tomorrow') },
  'ling.well': { who: 'ling', lang: 'en', kind: 'story', text: "[hopeful] She's down in Taiping Ward. You could open your umbrella and... go?", takes: two('ling.well') },
  'yeung.walk': { who: 'yeung', lang: 'en', kind: 'story', text: '[dry] They could also take the stairs.', takes: two('yeung.walk') },

  // ---- 5. Weighing the Kitchen
  'ho.sit': { who: 'ho', lang: 'en', kind: 'story', text: "[booming welcome] Sit, sit! Anywhere the Masks aren't.", takes: two('ho.sit') },
  'ho.pork': { who: 'ho', lang: 'en', kind: 'story', text: '[cheerful, reading his own door] Four hundred and twelve. What am I, a pork shop?', takes: two('ho.pork') },
  'ho.weighs': { who: 'ho', lang: 'en', kind: 'story', text: '[the smile goes] ...Who weighs a kitchen?', takes: two('ho.weighs') },
  'ho.chalk': { who: 'ho', lang: 'en', kind: 'story', text: '[lowering his voice] Somebody came at night with chalk. Wiped their feet, too.', takes: two('ho.chalk') },
  'ho.move': { who: 'ho', lang: 'en', kind: 'story', text: '[waving a ladle] And these painted boys say: out by New Year.', takes: two('ho.move') },
  'courier.want': { who: 'courier', lang: 'en', kind: 'story', text: '[gentle] Do you want to go?', takes: two('courier.want') },
  'ho.pot': { who: 'ho', lang: 'en', kind: 'story', text: '[simple pride] My father lit that pot. No.', takes: two('ho.pot') },
  'courier.where': { who: 'courier', lang: 'en', kind: 'story', text: '[practical] Where would you go?', takes: two('courier.where') },
  'ho.up': { who: 'ho', lang: 'en', kind: 'story', text: '[a short laugh] They said, up. With what money?', takes: two('ho.up') },
  'mask.closed': { who: 'mask', lang: 'en', kind: 'story', text: '[soft, theatrical, behind a mask] This kitchen is closed. So is this street.', takes: two('mask.closed'), through: 'mask' },
  'ho.eat': { who: 'ho', lang: 'en', kind: 'story', text: '[putting a bowl in your hands] Eat. No, eat. Fighting is not food.', takes: two('ho.eat') },
  'ho.boots': { who: 'ho', lang: 'en', kind: 'story', text: '[pointing with the ladle] Engineer Ma? Went down the Vein. Big boots, small lamp.', takes: two('ho.boots') },
  'ho.heavy': { who: 'ho', lang: 'en', kind: 'story', text: '[joking, not quite joking] If you meet whoever did my door... ask them. Am I heavy?', takes: two('ho.heavy') },
  'courier.cot': { who: 'courier', lang: 'en', kind: 'story', text: "[reading chalk off a wall, slowly] Nineteen. [a beat, quieter] That's a child's bed.", takes: two('courier.cot') },

  // ---- 6. Rats Go Up
  'chow.rats': { who: 'chow', lang: 'en', kind: 'story', text: '[staring upward, cap pushed back] See that? Every rat in the Vein. Going up.', takes: two('chow.rats') },
  'chow.agree': { who: 'chow', lang: 'en', kind: 'story', text: '[almost admiring] Nine years down here. Never saw them agree on anything.', takes: two('chow.agree') },
  'chow.valves': { who: 'chow', lang: 'en', kind: 'story', text: "[brisk] Trunk's split. Two red wheels. Shut them, or we all get steamed.", takes: two('chow.valves') },
  'courier.where-ma': { who: 'courier', lang: 'en', kind: 'story', text: "[patient] I'm looking for Engineer Ma.", takes: two('courier.where-ma') },
  'chow.needle': { who: 'chow', lang: 'en', kind: 'story', text: '[snorts] In the gauge yard, arguing with a needle.', takes: two('chow.needle') },
  'courier.safe': { who: 'courier', lang: 'en', kind: 'story', text: '[looking at the pipe] Is this safe?', takes: two('courier.safe') },
  'chow.ask': { who: 'chow', lang: 'en', kind: 'story', text: '[cheerful] So far. Ask me again in a minute.', takes: two('chow.ask') },
  'chow.one': { who: 'chow', lang: 'en', kind: 'story', text: "[shouting over steam] That's one! Mind the hiss!", takes: two('chow.one') },
  'chow.two': { who: 'chow', lang: 'en', kind: 'story', text: "[shouting, relieved] That's two! She's holding!", takes: two('chow.two') },
  'chow.man': { who: 'chow', lang: 'en', kind: 'story', text: "[sharp] Hey. Somebody's up on the gas main, breaking her glass.", takes: two('chow.man') },
  'chow.climb': { who: 'chow', lang: 'en', kind: 'story', text: '[urgent] Climb the trunks! The rats do!', takes: two('chow.climb') },
  'hawk.nothing': { who: 'hawk', lang: 'en', kind: 'story', text: '[cool, amplified] Nothing is wrong up here. Walk away.', takes: two('hawk.nothing'), through: 'helmet' },
  'hawk.paid': { who: 'hawk', lang: 'en', kind: 'story', text: "[helmet cracked, winded, younger than you thought] I'm paid by the crack. Nobody said what they were.", takes: two('hawk.paid') },
  'chow.rat': { who: 'chow', lang: 'en', kind: 'story', text: "[grinning] You climb like a rat. Today that's praise.", takes: two('chow.rat') },

  // ---- 7. The Plumb Line
  'ma.edge': { who: 'ma', lang: 'en', kind: 'story', text: '[not turning round, kind] Careful there. That edge was a floor last week.', takes: two('ma.edge') },
  'courier.parcel': { who: 'courier', lang: 'en', kind: 'story', text: '[holding it out] Chief Engineer Ma? Parcel. By hand.', takes: two('courier.parcel') },
  'ma.guess': { who: 'ma', lang: 'en', kind: 'story', text: '[relieved, rueful] Good. I was starting to have to guess.', takes: two('ma.guess') },
  'ma.hold': { who: 'ma', lang: 'en', kind: 'story', text: '[close, quiet, teaching] Hold the top. Let it settle.', takes: two('ma.hold') },
  'ma.settle': { who: 'ma', lang: 'en', kind: 'story', text: '[watching the brass swing; too quiet] ...No. Give it a moment.', takes: two('ma.settle') },
  'ma.straight': { who: 'ma', lang: 'en', kind: 'story', text: "[almost to herself] The line is straight. It's the wall.", takes: two('ma.straight') },
  'ma.carries': { who: 'ma', lang: 'en', kind: 'story', text: '[a hand flat on the crack] Every floor they add, the bottom carries.', takes: two('ma.carries') },
  'courier.bad': { who: 'courier', lang: 'en', kind: 'story', text: '[direct] How bad is it?', takes: two('courier.bad') },
  'ma.paper': { who: 'ma', lang: 'en', kind: 'story', text: "[light, practised] I've seen worse. On paper.", takes: two('ma.paper') },
  'courier.surprised': { who: 'courier', lang: 'en', kind: 'story', text: "[watching her] You don't sound surprised.", takes: two('courier.surprised') },
  'ma.running': { who: 'ma', lang: 'en', kind: 'story', text: "[a beat too long] Numbers don't frighten me. People running frightens me.", takes: two('ma.running') },
  'ma.word': { who: 'ma', lang: 'en', kind: 'story', text: '[warm, and it is an order] So not a word yet. A stair only holds so many.', takes: two('ma.word') },
  'ma.once-more': { who: 'ma', lang: 'en', kind: 'story', text: '[giving the line back] Hang it once more. At the rim, in the square.', takes: two('ma.once-more') },
  'courier.leans': { who: 'courier', lang: 'en', kind: 'story', text: '[taking it] And if it leans?', takes: two('courier.leans') },
  'ma.tell-me': { who: 'ma', lang: 'en', kind: 'story', text: "[smiles; it doesn't reach her eyes] Then come and tell me it doesn't.", takes: two('ma.tell-me') },

  // ---- on the way (game/moments.ts): nobody's quest
  'porter.stop-him': { who: 'porter', lang: 'en', kind: 'story', text: '[shouting after a thief, already running, outraged] My parcel! Stop him! Somebody stop him!', takes: two('porter.stop-him') },
  'porter.up-there': { who: 'porter', lang: 'en', kind: 'story', text: "[shouting, pointing up at a roof] That's him! Up there, with my parcel!", takes: two('porter.up-there') },
  'porter.hook': { who: 'porter', lang: 'en', kind: 'story', text: "[out of breath, then a sly hope] I can't climb. You've got a hook, haven't you?", takes: two('porter.hook') },
  'porter.thanks': { who: 'porter', lang: 'en', kind: 'story', text: '[laughing out loud, amazed, still out of breath, to the whole street] Forty years and nobody ever brought one back.', takes: two('porter.thanks') },
  'onlooker.noodles': { who: 'onlooker', lang: 'en', kind: 'story', text: '[to a friend, over a street fight, delighted] Two bowls of noodles on the tall one.', takes: two('onlooker.noodles') },
  'boy.private': { who: 'boy', lang: 'en', kind: 'story', text: "[turning round, put out] This is private. [a grin] Now it's about you.", takes: two('boy.private') },

  // ---- 8. Everyone Looks Up
  'pang.door': { who: 'pang', lang: 'en', kind: 'story', text: "[beaming] Conductor's friend rides free! Do not touch the door.", takes: two('pang.door') },
  'seven.less': { who: 'seven', lang: 'en', kind: 'story', text: '[gruff, pleased] You again. Sit. You look less like weather.', takes: two('seven.less') },
  'courier.throat': { who: 'courier', lang: 'en', kind: 'story', text: '[very quiet, following the line down] It points down the Throat.', takes: two('courier.throat') },
  'seven.doesnt-stop': { who: 'seven', lang: 'en', kind: 'story', text: "[cups sliding all at once; afraid for the first time] It isn't stopping.", takes: two('seven.doesnt-stop') },
  'ma.please': { who: 'ma', lang: 'en', kind: 'story', text: '[over a station speaker, the old recording; it cuts off mid-word] The stairs are quite safe. Please w...', takes: two('ma.please'), through: 'speaker' },
  'pang.people': { who: 'pang', lang: 'en', kind: 'story', text: '[cap off, hoarse] There are people in that lift. [louder] There are people in that lift!', takes: two('pang.people') },
  'ling.right': { who: 'ling', lang: 'en', kind: 'story', text: "[not joking for once] Grandpa's stairs. He was right, wasn't he?", takes: two('ling.right') },
  'yeung.wrong': { who: 'yeung', lang: 'en', kind: 'story', text: '[tired] I would have liked to be wrong.', takes: two('yeung.wrong') },
  'seven.winch': { who: 'seven', lang: 'en', kind: 'story', text: "[steady again, deciding] There's a hand winch. Pear Garden, under the opera.", takes: two('seven.winch') },
  'courier.go': { who: 'courier', lang: 'en', kind: 'story', text: "[already moving] I'll go.", takes: two('courier.go') },
  'yeung.down-there': { who: 'yeung', lang: 'en', kind: 'story', text: '[takes your sleeve; low and serious, as the first time] Young one. Down there... [he lets go] be quick.', takes: two('yeung.down-there') },
  'ling.come-back': { who: 'ling', lang: 'en', kind: 'story', text: '[calling after you, holding his hand] Come back up!', takes: two('ling.come-back') },
} as const satisfies Record<string, QuestLine>;
export type QuestLineId = keyof typeof QUEST_LINES;
