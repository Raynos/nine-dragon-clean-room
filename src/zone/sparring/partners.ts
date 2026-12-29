// Each bench has its own three-beat call. The letters stand for moves the
// partner actually makes, in order. The reply is heard after winning here.
export type Beat = 'T' | 'W' | 'H' | 'L';
type Rhythm = `${Beat}${Beat}${Beat}`;
export type Style = 'baton' | 'cleaver' | 'spear' | 'knives' | 'docker';
export interface Partner {
  name: string;
  style: Style;
  rhythm: Rhythm;
  /** Which way they circle and, in seconds, their pause before committing. */
  side: number;
  pause: number;
  hello: string;
  reply: string;
}
/** Each win moves the opening along by one and swaps the lead foot in
 * the clean round. Keep the same order on a retry so it can be learnt. */
export function rematch(p: Partner, wins: number): Partner {
  const turn = wins % 3;
  const rhythm = (p.rhythm.slice(turn) + p.rhythm.slice(0, turn)) as Rhythm;
  return { ...p, rhythm, side: wins % 2 ? -p.side : p.side };
}

type Call = readonly [name: string, style: Style, rhythm: Rhythm, side: -1 | 1, pause: number, hello: string, reply: string];

const calls: Record<string, Call> = {
  'tongue-court-cotton': ['Ah Lun', 'baton', 'TWT', 1, .42,
    'The cotton goes round twice. Hold out your wrist. There, we can both go home with ten fingers.',
    'You left a crease in the cotton. That counts.'],
  'tongue-court-oilcloth': ['Cheuk', 'knives', 'WTH', -1, .38,
    'Mind the slick side. That last cut goes straight down the fold.',
    'A clean fold. I could sell that at the gate.'],
  'tongue-court-bamboo': ['Kai Po', 'spear', 'TLT', 1, .48,
    'This pole carried a lion head all morning. Jump when I run it under your heels.',
    'Good feet. Come carry the tail next year.'],
  'tongue-court-cobbler': ['Lam Six', 'docker', 'HTT', -1, .47,
    'One hard pull to stretch a sole. Two little taps to bed the nails.',
    'Both soles still on. My best work.'],
  'tongue-court-rattan': ['Wai', 'spear', 'WWL', -1, .34,
    'My father bent this cane round a hot pipe. See how far round it comes?',
    'You were over it before it came round.'],
  'tongue-court-amber': ['Pak Yan', 'knives', 'THW', 1, .53,
    'My best bead has a fly inside. Stand still on the second cut and you will know how it feels.',
    'Too quick for amber.'],
  'tongue-court-drums': ['Old Kit', 'baton', 'WWH', -1, .28,
    'Two on the rim. One on the hide. The whole street knows that call.',
    'You lead. I will bring the drum.'],

  'lamp-cellars-fire-pit': ['Sing Jai', 'spear', 'HLW', 1, .44,
    'When the coals fall, lift your feet. That rake goes under both of them.',
    'No scorch marks on those boots.'],
  'lamp-cellars-cleaver': ['Fat Chiu', 'cleaver', 'THH', -1, .32,
    'My grandmother gave me the flat of this blade for stealing pork. You get the flat too.',
    'I owe you a slice off the good end.'],
  'lamp-cellars-night-bell': ['Chor', 'baton', 'THT', 1, .6,
    'The bell wakes the night cooks. Listen for the space between strokes.',
    'Right in the space. Even the cooks slept through.'],
  'lamp-cellars-charcoal': ['Hung', 'docker', 'HWW', 1, .52,
    'A sack on each arm. Give my shoulders room or you will wear half the load.',
    'Clean shirt. I will have to carry both.'],
  'lamp-cellars-rookery': ['Little Lok', 'knives', 'TTW', -1, .24,
    'The birds come two at a time. The last one spreads both wings.',
    'You could catch them barehanded.'],
  'dish-run-green-scale': ['Mak', 'cleaver', 'WHT', 1, .4,
    'The scale sticks unless you tap the pan. I tap with the back of the cleaver.',
    'Dead level. No thumb on the pan.'],
  'dish-run-thumbprint': ['Fei Suk', 'docker', 'WTW', -1, .36,
    'See the thumbprint in the glaze? That is where you hold a dish in a crush.',
    'Never lost your grip. Good.'],

  'spout-court-pinwheel': ['Yung', 'baton', 'WLW', 1, .3,
    'I turn with the little wheel. Once round your shoulders, once round your ankles.',
    'Wind changed. I missed it.'],
  'spout-court-downpour': ['Wing Ho', 'cleaver', 'HHT', -1, .55,
    'Two heavy drops before the gutter clears. Let them pass.',
    'Dry as the day we laid the tiles.'],
  'spout-court-rinse': ['Kam', 'spear', 'LWT', -1, .41,
    'Lift your feet for the first rinse. I send the next one wide.',
    'Now do that with two full buckets.'],
  'pressure-hall-turbine': ['Tai Man', 'knives', 'WTW', 1, .22,
    'The wheel speeds up when the baths open. My hands keep pace.',
    'You found the gap between blades.'],
  'pressure-hall-shutoff': ['Sun', 'baton', 'HTH', -1, .5,
    'Step clear of the long handle. It kicks back after the little knock.',
    'Three turns. I can hear the water stopping.'],
  'pressure-hall-handle': ['Ho Kei', 'docker', 'TWH', 1, .46,
    'Put your shoulder under the handle. Step aside when I put mine in.',
    'That would shift a rusted gate.'],
  'pressure-hall-intake': ['Cho', 'spear', 'LTL', 1, .35,
    'My hook skims the drain twice. Up on your toes.',
    'Not a single heel in the grate.'],

  'coil-houses-small-hours': ['Man Kee', 'baton', 'TTW', -1, .59,
    'Light hands, please. The night crew sleep on the other side of that wall.',
    'Still snoring next door.'],
  'winding-rooms-bellows': ['Sau', 'docker', 'WHT', 1, .57,
    'Spread the arms, bear down, let the bellows breathe.',
    'A steady draught at last.'],
  'winding-rooms-regulator': ['Ah Yu', 'baton', 'TWW', -1, .26,
    'One small turn, two broad ones. I can set the governor in my sleep.',
    'That hum is right on pitch.'],
  'winding-rooms-relay': ['Hing', 'knives', 'THT', 1, .29,
    'A click, a long pull, a click. Do not touch me on the long pull.',
    'The lamp came on just in time.'],
  'winding-rooms-flywheel': ['Shan', 'spear', 'WHL', 1, .27,
    'Take your weight off the belt when it comes by your shins.',
    'You gave the wheel a whole turn.'],
  'winding-rooms-contact': ['Foon', 'knives', 'HTW', -1, .31,
    'See the little black dots on my cuffs? That is what a late hand costs.',
    'No sparks. The inspector would be happy.'],
  'winding-rooms-dial': ['Ming', 'baton', 'LTT', 1, .5,
    'The needle starts low. Then two little ticks before the gauge settles.',
    'There. Back on the white line.'],

  'linen-walk-kitchens-1-3': ['Tong', 'cleaver', 'TWT', 1, .33,
    'My chopping block wobbles. I use the short side, the long side, the short side.',
    'Three cuts and it never rocked.'],
  'linen-walk-kitchens-2-2': ['Po Lam', 'docker', 'THT', 1, .44,
    'Tap the lid, lift the pot, tap again. Give the steam somewhere to go.',
    'You could lift a lid without fogging the glass.'],
  'linen-walk-kitchens-2-7': ['Yan Keung', 'spear', 'TTW', -1, .39,
    'Two skewers, then the long ladle. Watch which end I hold.',
    'All the broth stayed in the pot.'],
  'linen-walk-kitchens-3-5': ['Wong', 'cleaver', 'HTW', -1, .49,
    'First split the melon. Then quarters. Slide them all across the board.',
    'You can have the sweet end.'],
  'linen-walk-kitchens-4-1': ['Lai Kun', 'knives', 'WWH', 1, .43,
    'Both sides of the fish, then the head. The cuts go wide first.',
    'Left me the bones and nothing else.'],
  'linen-walk-kitchens-4-7': ['Sum', 'baton', 'HLT', -1, .55,
    'The oven door swings down. Then mind the peel under your feet.',
    'I might let you turn the bread.'],
  'linen-walk-kitchens-5-4': ['Pui On', 'cleaver', 'WTT', 1, .25,
    'Sweep the scraps, knock twice for service. Never let them hear the first bit.',
    'Another quiet supper upstairs.'],
  'linen-walk-linen-1-5': ['Cheung', 'spear', 'WLL', -1, .45,
    'Spread the sheet. Two little hops over the line as it comes round.',
    'Never touched the wet tiles.'],
  'linen-walk-linen-2-2': ['Kiu', 'docker', 'TTW', 1, .35,
    'Feel for both corners before you shake out a quilt.',
    'Perfectly square. I checked.'],
  'linen-walk-linen-2-7': ['Chan To', 'baton', 'WLT', 1, .36,
    'I start at the shoulder. Then the hem, then the button.',
    'You kept your last button.'],
  'linen-walk-linen-3-6': ['Kit Ying', 'knives', 'HWT', -1, .45,
    'Follow the scissors down the seam. Move before the cut.',
    'A clean edge on both sides.'],
  'linen-walk-linen-4-2': ['Tak', 'spear', 'HTL', 1, .37,
    'I hang the good silk high. The old cord trails at your feet.',
    'No snags. Good silk for you.'],
  'linen-walk-linen-4-8': ['Mui', 'baton', 'TLW', -1, .32,
    'A tap for lint. A sweep for a dropped pin. Then shake the whole thing out.',
    'Nobody stepped on a pin today.'],
  'linen-walk-linen-5-5': ['Chun', 'docker', 'WHW', -1, .54,
    'A bundled sheet takes both arms to swing. Stand clear of the middle.',
    'All folded before the dinner bell.'],

  'wheel-sheds-pawl': ['Chak', 'baton', 'HTW', 1, .48,
    'When the pawl drops, step aside. Listen for the little click before it swings free.',
    'You caught the first tooth.'],
  'wheel-sheds-crank': ['Kwan', 'docker', 'WTH', -1, .41,
    'A broad turn and a nudge. Watch for the crank jumping back.',
    'That hand would still have all its fingers.'],
  'wheel-sheds-flywheel': ['Fan', 'spear', 'LHW', 1, .3,
    'Hop the belt and sidestep the spindle. I take the long way round after.',
    'You kept your feet under a running wheel.'],
  'wheel-sheds-ratchet': ['Tsang On', 'knives', 'TTH', -1, .25,
    'Two clicks. Then let go or the whole ratchet comes down.',
    'You heard it the first time.'],
  'wheel-sheds-spring': ['Ah Yau', 'baton', 'LLT', -1, .51,
    'Two loops on the floor. I wind them tight and snap the end up.',
    'Neither loop got your ankle.'],
  'fire-roofs-bellow': ['Chun Fat', 'docker', 'HHW', 1, .48,
    'Two hard pushes for the furnace. Keep clear until I open my arms.',
    'Look at that fire go.'],
  'fire-roofs-winding': ['Kai', 'spear', 'TWL', -1, .23,
    'A finger on the pin. A turn of the arm. Step over the cable.',
    'Three calls and a taut line.'],
  'ferry-lockers-daggerboard': ['Mo Sau', 'spear', 'HWT', 1, .33,
    'Sink the board. Turn across the wind. Tap the pin in. Ready to try?',
    'You can steer her out past the shoal.'],
  'ferry-lockers-kingfish': ['Lee Kei', 'knives', 'LTT', -1, .41,
    'The kingfish goes under the line and comes up twice. Keep both feet clear.',
    'That one got away with my best hook.'],
  'river-clay-coil': ['So Kin', 'baton', 'WWL', 1, .44,
    'Two great loops of rope on the quay. Mind the last one going round your boots.',
    'A tidy coil. Leave it on the dry side.'],
  'river-clay-pole': ['Kiu', 'spear', 'THT', -1, .39,
    'Feel the bed with the pole, lean on it, feel again. Try to send me back.',
    'That bank is solid. Will you take the next boat?'],
  'river-clay-eel-net': ['Po Ling', 'docker', 'WLH', 1, .46,
    'The net goes wide, my heels take the lead line and down comes the lid.',
    'Quick as an eel. I will find a better lid.'],
  'sampan-steps-kickboard': ['Hoi Man', 'baton', 'TLW', -1, .31,
    'Knock the board loose. It wants your ankles before it swings out.',
    'Across with dry socks. Good.'],
  'sampan-steps-tow-knot': ['Tsui Luk', 'spear', 'LWH', 1, .53,
    'Step over the tow, duck round the bight, get clear of the old spar.',
    'Quick hands. That line never touched the water.'],
  'ladle-steps-slag-glass': ['Ah Yue', 'cleaver', 'WHT', -1, .34,
    'Give the hot glass room. One hard stroke, then a tap to split it.',
    'Look how clean the edge is.'],
  'ladle-steps-warm-sand': ['Chi Ming', 'docker', 'THL', 1, .52,
    'Touch the sand, drop the flask, sweep the bench. Want a turn?',
    'Good. I can set the next one right there.'],
  'return-flue-skin': ['Lan Ho', 'knives', 'TTW', -1, .29,
    'First I nick the skin twice. Then I peel the whole strip free.',
    'You caught the edge before I could lift it.'],
  'return-flue-tongs': ['Fung Tin', 'cleaver', 'HHL', 1, .49,
    'The jaws close twice. When the tongs go low, jump.',
    'Still got every toe. Your turn to hold these.'],
  'return-flue-stop-pin': ['Sin Nga', 'baton', 'TWH', -1, .43,
    'Tap the pin out, swing the catch, let the weight drop.',
    'Just in time. The arm is back in its cradle.'],
  'return-flue-sprue': ['Tong Wai', 'spear', 'HTL', 1, .38,
    'One blow to break the sprue. One tap to test it. Mind the sweepings.',
    'Clean break, and you kept your feet.'],
  'return-flue-cold-bed': ['Bo Ching', 'docker', 'LWT', -1, .55,
    'Rake the cold bed low, spread the sand wide, pat down the corner.',
    'No footprints. You can leave the rake by the stair.'],
};

export function partner(id: string): Partner {
  // A newly opened floor is playable on its very first visit, even before
  // its house sends a named teacher. Keep the order stable across streaming.
  let call = calls[id];
  if (!call) {
    let seed = 0;
    for (const c of id) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0;
    const beats = 'TWHL';
    const sequence = [0, 2, 4].map(n => beats[(seed >>> n) & 3]).join('') as Rhythm;
    const trade = id.split('-').slice(-2).join(' ');
    call = [['Hau', 'Bo', 'Lin', 'Tai'][(seed >>> 6) % 4], (seed & 256) ? 'baton' : 'spear', sequence,
      (seed & 512) ? -1 : 1, .25 + ((seed >>> 10) % 36) / 100,
      'We meet by the ' + trade + ' after the shift. Care for three touches?', 'I will keep a place for you tomorrow.'];
  }
  const [name, style, rhythm, side, pause, hello, reply] = call;
  return { name, style, rhythm, side, pause, hello, reply };
}
