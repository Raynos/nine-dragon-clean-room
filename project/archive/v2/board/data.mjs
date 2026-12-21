// Everything the progress page says. Edit this, then run project/archive/v2/board/build.mjs.
// Picture paths are inside the published page; build.mjs lists where the new ones come from.
const SITE = 'https://raynos.github.io/nine-dragon-clean-room/';

export const updated = '19 December 2026';

// What runs side by side. state: now, next or wait.
export const lanes = [
  { id: 'square-one', title: 'The city goes back to square one', state: 'now', to: 'city', img: 'c/slice-west-market-09-delivery-chase.jpg',
    now: 'The sunny streets lost the walled city, so their layouts are dropped. All 60 views of levels 1 to 6 are painted again by day: the first mockups, with sun cut in.',
    next: 'A plan of how the six places stack, then one 40 metre street in the game beside its painting.' },
  { id: 'dead-drop', title: 'A new main story: Dead Drop', state: 'now', to: 'plan-story', img: 'c/slice-taiping-ward-09-blackout.jpg',
    now: 'Eight serious missions with three bosses, and about half the time spent fighting. It replaces the lantern and errand quests.',
    next: 'The first fights, on a plain test floor.' },
  { id: 'fight', title: 'Fights with weight', state: 'now', to: 'game', img: 'n/hawk.jpg',
    now: 'Being built: hits that stop you for a moment, parries, a stagger bar and finishers, learned from Cratefall.',
    next: 'Bigger fights in waves, and camps of enemies that come back.' },
  { id: 'screen', title: 'A new screen, and loot', state: 'now', to: 'game', img: 'n/eight-quests-run.jpg',
    now: 'Being built: the layout of Signal Dunes, which scored best: action bar, health orb, target, and a small map that is always on.',
    next: 'Bag, character, gear in four grades, and a board of contracts.' },
  { id: 'people', title: 'People and enemies', state: 'now', to: 'game', img: 'n/painted-faces.jpg',
    now: 'Being built: bodies that react to the side they are hit on, and fall in different ways.',
    next: 'The cast of the new story, and the case on your arm.' },
];

// The six steps every District goes through. 0 to do, 1 now, 2 done. Mockups are counted from the pictures.
export const steps = ['Mockups', 'Built in grey', 'Walked and passed', 'Painted over the grey', 'Real graphics', 'People and quests'];

export const districts = [
  { id: 'dragon-gate-square', name: 'Dragon Gate Square', levels: '1 to 2', at: [0, 0, 0, 0, 0],
    idea: 'The square you arrive in, and the places round it.',
    see: 'play/?place=dragon-gate-square&dress=1',
    cover: 'p/2026-12-18-look-desktop.jpg',
    grey: [['p/2026-12-18-city-square.jpg', 'The square today, in the engine']],
    shots: [
      ['01-covered-road', 'The covered road', 'The first thing you see in the game.'],
      ['02-the-square', 'The square', 'Looking back from the temple.'],
      ['03-temple-court', 'The Temple Court', 'Incense under a tower’s belly.'],
      ['04-teahouse-gallery', 'Auntie Seven’s', 'One level up, over the stalls.'],
      ['05-the-rim', 'The Rim', 'The drop, the nets and the opera below.'],
      ['06-lift-hall', 'The Lift Hall', 'Cages up and down the canyon.'],
      ['07-underdeck', 'The Underdeck', 'Beneath the square.'],
      ['08-stair-to-roofs', 'The shut way up', 'Red shutter, kites behind it.'],
      ['09-kite-ledge', 'Kite Village from below', 'The pocket you visit at level 3.'],
      ['10-quiet-hour', 'A quiet hour', 'Slow exercises before the stalls open.'],
    ] },
  { id: 'through-tower-station', name: 'Through-Tower Station', levels: '1 to 2', at: [0, 0, 0, 0, 0],
    idea: 'The train runs through the middle of a tower of homes.',
    see: 'play/?place=through-tower-station&dress=1',
    shots: [
      ['01-platform', 'The Platform', 'Inside the tower.'],
      ['02-train-arrives', 'The train comes in', 'Out of the rain, through the wall.'],
      ['03-concourse', 'The Concourse', 'Under the track.'],
      ['04-inner-balconies', 'The inner balconies', 'Homes look onto the trains.'],
      ['05-tower-yard', 'The Tower Yard', 'The Golden Carp Boys.'],
      ['06-track-edge', 'The Track Edge', 'Outside, beside the beam.'],
      ['07-hole-from-below', 'The hole from below', 'The landmark.'],
      ['08-on-the-train-roof', 'On the train’s roof', 'Riding through the city.'],
      ['09-conductors-office', 'Pang’s office', 'The door that sticks.'],
      ['10-roof-stair', 'The shut way up', 'The upper city behind a chained gate.'],
    ] },
  { id: 'west-market', name: 'West Market', levels: '2 to 3', at: [0, 0, 0, 0, 0],
    idea: 'A night market that took over an old car park.',
    see: 'play/?place=west-market&dress=1',
    shots: [
      ['01-gate-hall', 'The Gate Hall', 'The way in, under the turning sign.'],
      ['02-the-ramp', 'The Ramp', 'Stalls all the way up.'],
      ['03-food-deck', 'The Food Deck', 'Grills, smoke and shared tables.'],
      ['04-open-middle', 'The open middle', 'Five levels of market round one lantern.'],
      ['05-lantern-loft', 'Yee’s lantern loft', 'Every lantern leans.'],
      ['06-chop-shop', 'The Chop Shop', 'The Red Pole’s floor.'],
      ['07-goldfish-steps', 'Goldfish Steps', 'The quiet place.'],
      ['08-cloth-way', 'The cloth way', 'Toward Dragon Vein.'],
      ['09-delivery-chase', 'The chase', 'Down the ramp at full crowd.'],
      ['10-from-the-train-stop', 'From the train stop', 'The whole market across the gap.'],
    ] },
  { id: 'eighteen-steps', name: 'Eighteen Steps', levels: '3 to 4', at: [0, 0, 0, 0, 0],
    idea: 'A stair street made of rooms, with houses built across it again and again.',
    see: 'play/?place=eighteen-steps&dress=1',
    shots: [
      ['01-head-of-stairs', 'The Head of the Stairs', 'Looking down the whole street.'],
      ['02-barbers-landing', 'The Barber’s Landing', 'Shaves, chess, and the stair going on.'],
      ['03-bridge-house', 'The Bridge House', 'You walk under somebody’s home.'],
      ['04-long-landing', 'The Long Landing', 'Level ground to fight on, beside the first crack.'],
      ['05-rain-river', 'Rain on the stair', 'The first ambush.'],
      ['06-goods-funicular', 'The goods funicular', 'It runs up its own slot beside the stair.'],
      ['07-herbalists-court', 'The Herbalist’s Court', 'A quiet yard with the only tree.'],
      ['08-look-back-up', 'Looking back up', 'Where you came from.'],
      ['09-over-the-stair', 'Over the stair', 'Through the upper floors of the houses.'],
      ['10-the-foot', 'The Foot', 'Taiping Ward starts behind the water tank.'],
    ] },
  { id: 'taiping-ward', name: 'Taiping Ward', levels: '4 to 5', at: [0, 0, 0, 0, 0],
    idea: 'Everyone lives round Mr. Ho’s noodle pot. Streets, flats and washing lines are stacked on every side of one tall court.',
    see: 'play/?place=taiping-ward&dress=1',
    built: { round: 'Round 2: painted over the real grey', text: 'Left is the real model. Right is the same screenshot, painted. All ten show one building, because every wall, window and stair comes from the model. They also show what the grey still lacks: the floors are too wide and empty, the light is too brown, and the view from the bridge is badly framed. Nobody has walked it yet.', from: 'n/taiping-grey-', paint: 'n/taiping-over-' },
    greyTitle: 'The plan it is being built from', grey: [['n/taiping-section.jpg', 'The builder’s drawing: the plan from above, two cuts through it, and what each room is for']],
    shots: [
      ['01-water-gate', 'The Water Gate', 'The way in from Eighteen Steps above.'],
      ['02-dentist-row', 'Dentist Row', 'The main street, roofed over by homes.'],
      ['03-noodle-court', 'The Noodle Court', 'The heart. Ten storeys of homes round one noodle counter.'],
      ['04-court-from-above', 'The court from a bridge', 'The same room, four floors up.'],
      ['05-cut-flats', 'The Cut Flats', 'The street runs through people’s front rooms.'],
      ['06-laundry-deck', 'The Laundry Deck', 'A roof under the belly of the next block.'],
      ['07-light-shaft-down', 'The Light Shaft, down', 'Temple Street glows at the bottom.'],
      ['08-light-shaft-up', 'The Light Shaft, up', 'Eighteen Steps shows at the top.'],
      ['09-blackout', 'The blackout', 'The fight when the power dies.'],
      ['10-edge-to-the-vein', 'The edge', 'Dragon Vein’s red pipes are right across the gap.'],
    ] },
  { id: 'dragon-vein', name: 'Dragon Vein', levels: '5 to 6', at: [0, 0, 0, 0, 0],
    idea: 'The city’s great red pipes, and the families who live between them.',
    see: 'play/?place=dragon-vein&dress=1',
    shots: [
      ['01-pipe-gate', 'The Pipe Gate', 'The way in from the market.'],
      ['02-trunk-shaft-up', 'The Trunk Shaft, up', 'Three pipes and the walkways round them.'],
      ['03-trunk-shaft-down', 'The Trunk Shaft, down', 'The undercity glows at the bottom.'],
      ['04-warm-row', 'Warm Row', 'Homes on top of a warm pipe.'],
      ['05-valve-floor', 'The Valve Floor', 'The round room for the big fight.'],
      ['06-on-the-pipe', 'On the pipe', 'The street is the top of a pipe.'],
      ['07-repair-shop', 'The repair shop', 'Lineman Chow’s place.'],
      ['08-gauge-yard', 'The Gauge Yard', 'Where Ma tests her line.'],
      ['09-rats-climbing', 'Rats go up', 'Valves blow behind you as you climb.'],
      ['10-neon-hawk', 'The Neon Hawk', 'The duel.'],
    ] },
];

// Same camera: grey from the engine, then painted.
export const pairs = [
  ['n/pair-west-market', 'West Market'],
  ['n/pair-station', 'Through-Tower Station'],
  ['n/pair-taiping', 'Taiping Ward'],
];

export const bar = [
  ['m/arrival-square-d.jpg', 'The arrival square'],
  ['n/bar-canyon.jpg', 'Up a canyon'],
  ['n/bar-alley.jpg', 'A covered alley'],
  ['n/bar-throat.jpg', 'Down the Throat'],
];

export const upper = [
  ['Kite Village', 'Level 3', 'In the first slice'],
  ['Tea Terraces', 'Level 7', 'Later'],
  ['Cloud Terrace', 'Level 10', 'Later'],
];

export const play = {
  main: [SITE + 'play/?city=1&new=1', 'Play the game', 'Levels 1 to 6: eight quests over six streets, from the market road to the lift over the Throat. This link starts a new game and wipes the old save.'],
  more: [
    [SITE + 'play/?city=1', 'Go on where you stopped', 'It saves by itself.'],
    [SITE + 'play/?place=dragon-gate-square&dress=1', 'Walk the square on your own', 'Just the street: no people, no quests.'],
    [SITE + 'play/?scene=dont-go', 'Watch the first scene in the game', 'Turn the sound on.'],
    [SITE + 'play/?arena=1', 'Fight in the grey arena', 'Thirteen kinds of foe and three weapons.'],
    [SITE + 'play/?course=1', 'Try the movement course', 'Run, double jump, glide and hook.'],
    [SITE, 'All the links', 'The game’s own start page.'],
  ],
  beats: [
    ['Arrive by the covered road', 1], ['First quest', 1], ['First cutscene', 1], ['First foes', 1], ['First real fight', 1],
    ['First level up', 1], ['First coins and shop', 1], ['Second quest begins', 1],
  ],
};

export const scenes = [
  { id: 'dont-go', title: '“Don’t go up there”', kind: 'Framed, 26 seconds', state: 'now',
    text: 'Old Yeung warns you off the stairs. Siu Ling drops in, teases him and takes you anyway.',
    rounds: [
      { name: 'Round 3', text: 'The torn jacket is mostly fixed. Still wrong: a bare black set, a bald patch in the old man’s hair, uneven blinks, waxy faces and stiff hands. It moves into the real square next.', clips: [['n/scene3-tall.mp4', 'Upright'], ['n/scene3-wide.mp4', 'Sideways']] },
      { name: 'Round 2', text: 'Three people who look like three people. It also plays inside the game, with a skip button.', clips: [['p/2026-12-18-scene2-tall.mp4', 'Upright'], ['p/2026-12-18-scene2-wide.mp4', 'Sideways']] },
      { name: 'Round 1', text: 'First voices, first staging. The kid looks like an adult and the hair sits like a helmet.', clips: [['p/2026-12-18-scene-tall.mp4', 'Upright'], ['p/2026-12-18-scene-wide.mp4', 'Sideways']] },
    ] },
  { id: 'arrival', title: 'Arrival', kind: 'Around you, 45 seconds', state: 'next', text: 'The covered road opens on the square. A calm voice reads a notice over the lift speaker.' },
  { id: 'plumb-line', title: 'The plumb line', kind: 'Framed, 70 seconds', state: 'now', text: 'You hand Chief Engineer Ma her parcel. It does not hang straight.' },
  { id: 'lift-sticks', title: 'The lift sticks', kind: 'Around you, 40 seconds', state: 'now', text: 'Cups slide, a crack runs across the paving, and everyone looks up.' },
];

export const quests = [
  ['Dead Drop', '1', 'The noodle house and the roofs'], ['Price on Your Arm', '1 to 2', 'On the moving train'],
  ['Red Pole', '2 to 3', 'Boss: Iron Han'], ['Eighteen Floors Down', '3 to 4', 'Down the great stair under fire'],
  ['The Surgeon', '4 to 5', 'Boss: Red Mask'], ['Hawk', '5 to 6', 'Boss: Neon Hawk'],
  ['The Engineer', '6', 'Hold the gauge yard'], ['Forty Thousand', '6', 'Out through falling streets'],
];

export const game = [
  { id: 'look', title: 'The look', text: 'The square is the first place with real graphics: wet stone, neon, rain and the temple. It is still too dark in the far corners, and too empty.', shots: [['p/2026-12-18-city-square.jpg', 'The square from four sides, in the real city'], ['p/2026-12-18-look-desktop-r10.jpg', 'The square on its own, round 10'], ['p/2026-12-18-look-up.jpg', 'Looking up'], ['p/2026-12-18-look-phone.jpg', 'On a phone']], clip: ['p/2026-12-18-square-r10.mp4', 'A slow move through the square'] },
  { id: 'courier', title: 'The Courier', text: 'A full body made in code, with a coat and scarf that swing. The coat no longer cuts through the legs when walking or running. Hands and skin are next.', shots: [['p/2026-12-18-courier-back.jpg', 'From behind'], ['p/2026-12-18-courier-face.jpg', 'Close up']] },
  { id: 'people', title: 'People of the city', text: '57 people live in the square. They bow at the temple, stroll, step out of your way, shelter from rain, look up when you fall and run from fights. They speak 45 lines of Mandarin.', shots: [['n/people.jpg', 'People lined up to bow at the temple. The light on them is far too dark']] },
  { id: 'fights', title: 'Fights', text: 'Thirteen kinds of foe and three weapons, playable by thumb. The bodies are still grey shapes, and the camera near walls is being fixed.', shots: [['p/2026-12-18-fight-alley.jpg', 'Marks on the ground show where a hit will land'], ['p/2026-12-18-fight-crossbow.jpg', 'Aiming the crossbow']] },
  { id: 'moving', title: 'Moving', text: 'Run, double jump, glide and one hook button, by thumb or keyboard. There are lifts and a monorail to ride.', shots: [['p/2026-12-18-course.jpg', 'The movement course'], ['p/2026-12-18-touch-landscape.jpg', 'Phone, sideways'], ['p/2026-12-18-touch-portrait.jpg', 'Phone, upright']] },
  { id: 'menus', title: 'Title, menus and shop', text: 'Not designed yet. The workings come first: title, loading, pause, settings, bag, map and shop. Then they get one look, with its own layout for phone and for desktop.', shots: [] },
  { id: 'speed', title: 'Speed on the phone', text: 'A small test street held 60 frames a second on your iPhone. The real city has not been tested on it yet.', shots: [['p/2026-12-18-spike-phone.jpg', 'The test street']] },
];

// Newest round of every room, read 18 December after pulling all eight. [room, round, look, world, play, animation, screen, polish, overall, what it does best]
export const rooms = [
  ['Signal Dunes', 'round 2', 7.33, 7.33, 7.00, 7.25, 7.20, 6.50, 7.10, 'The mountain you see in the first second is the boss you climb at the end.'],
  ['Cratefall', 'round 3', 7.17, 7.42, 7.17, 6.75, 7.10, 6.50, 7.02, 'One idea carried through everything, even the loading screen.'],
  ['Mossgate', 'round 3', 7.17, 7.25, 7.17, 6.88, 7.20, 6.00, 6.94, 'Light wakes the land as you go, and the last boss makes you defend a fire.'],
  ['Sky Reach', 'round 2', 7.17, 7.25, 6.75, 6.88, 6.90, 6.00, 6.82, 'Getting about is the fun part, and the town itself flies.'],
  ['Brasscap', 'round 2', 7.00, 7.42, 6.83, 6.62, 6.70, 6.33, 6.82, 'A boss on a moving train, and every menu in one style.'],
  ['Driftwood', 'round 2', 7.00, 6.92, 7.00, 6.50, 7.00, 5.67, 6.68, 'Your own boat inside five minutes, and a chat that reacts to you.'],
  ['Nalati', 'round 2', 6.33, 7.17, 6.25, 6.00, 6.00, 5.83, 6.26, 'You tame and name a horse, and the ending card names it back.'],
  ['Pine Hollow', 'round 4, early', 6.33, 6.33, 5.73, 4.88, 7.00, 5.86, 6.07, 'Continue never fails, and townspeople’s rumours are true.'],
  ['Nine Dragon, old game', 'round 1', 6.50, 6.92, 6.25, 6.00, 5.70, 5.50, 6.14, 'What we are replacing. The target now is 8 in everything.'],
];

export const faults = [
  ['The camera', 'Inside walls, trees and bosses, or the foe is hidden behind the hero. Every room has this.'],
  ['Unfair starts', 'Three or four attackers at level 1. Driftwood killed both testers about five times in 15 minutes.'],
  ['Getting stuck', 'Posts, ledges and banks stop you dead. Signal Dunes’ camel sticks on a wall until the quest fails.'],
  ['A crowded screen', 'Messages, banners and bars pile up in the middle of a fight.'],
  ['Markers that lie', 'Arrows that loop, quest givers you cannot reach, counts that are wrong.'],
  ['People who are props', 'No daily life, the same faces, nothing to say about what just happened.'],
  ['Falling into the wrong place', 'One jump in Mossgate drops a level 3 hero among level 18 foes with the exit shut.'],
  ['Endings that don’t work', 'Driftwood’s last two bosses beat almost everyone. In Nalati nobody ever dies, so nothing matters.'],
  ['Fighting prompts', 'You press Mount and get small talk. You say goodbye and start a race.'],
  ['Desktop gets the phone layout', 'The same big buttons, stretched.'],
];

export const checks = [
  ['Camera', ['Never inside a wall, body or roof', 'Hero and attacker both in view in 95% of a fight', 'The speaker’s face is always clear in a talk']],
  ['Moving', ['Any wall slides you along; nothing stops you for over half a second', 'Every drop has a way back up, and no fall lands you among much stronger foes', 'Feet do not slide; landings have weight']],
  ['Fights', ['One attacker at a time until level 3, then two at most', 'A warning before any hit from off screen', 'Every hit is felt at once: a pause, a sound, a spark, a body that reacts', 'Bosses fall to a fair player within three tries']],
  ['People', ['Own face, shape and trade, readable from ten metres', 'Three places to be each day', 'They step aside, shelter, and talk about what just happened']],
  ['Talk, quests and shops', ['One prompt at a time; goodbye comes first', 'Every marker, count and name is true', 'The shop always has something you want, and it shows on you']],
  ['The screen', ['Phone: seven thumb buttons at most, middle kept clear', 'Desktop: its own layout, with keys shown', 'One message at a time, never over a face or a boss']],
  ['Round the game', ['Title with the city alive behind it, and Continue first', 'Loading screen that belongs to the world', 'Settings that save and apply at once; pause really pauses', 'An ending card when the slice ends']],
  ['Every metre', ['Stand anywhere and turn right round: no bare wall, no repeat, no back of a sign']],
];

// Open decisions. Keep each id forever: saved picks are keyed by it. use: the option built meanwhile.
export const asks = [
  { id: 'scene-acting', q: 'Would you act a few lines to your phone camera?', why: 'We have no motion capture, so faces in cutscenes are animated by hand. Filming a real face for the ten or so biggest lines would look more natural. It needs a small free face-tracking model. The film would stay on your machines and never go in the game.', use: 'A', opts: [['A', 'No, animate by hand', 'Nothing needed from you.'], ['B', 'Yes, I’ll do it', 'A few minutes of pulling faces. I send the lines.'], ['C', 'Decide after a few more rounds', 'See how far the hand-made faces get first.']] },
  { id: 'look-mist', q: 'How misty should the city be?', why: 'Same spot, same rain. Thin mist gives darker shadows and sharper signs. Heavy mist hides the far walls.', use: 'A', opts: [['A', 'Thin', 'Crisp and dark, closest to the painting.', 'p/2026-12-18-mist-A.jpg'], ['B', 'Middling', 'Softer, with some glow in the air.', 'p/2026-12-18-mist-B.jpg'], ['C', 'Heavy', 'Pale and quiet. Towers fade away.', 'p/2026-12-18-mist-C.jpg']] },
];

export const decided = [
  ['Look', 'The first mockups, by day. The sun is cut into the walled city; buildings are never cleared away for it.'],
  ['Main story', 'Dead Drop: serious, voiced, with about half the time fighting.'],
  ['Size', '31 Districts: 3 at the start, 14 below and 14 above. The upper side may be up to 20% smaller. Nothing below is merged.'],
  ['An MMO zone', 'A map that is always on, camps to grind, elites, rares, loot and contracts in every District.'],
  ['One progress page', 'Everything about this game goes here, and nowhere else.'],
  ['Polish', 'Nothing counts as done until it passes its checks on phone and desktop.'],
  ['City', 'Never paint the whole city. Design one District at a time: mockups, grey, mockups over the grey, again.'],
  ['Upper city', 'Locked, with small pockets you can reach at about levels 3, 7 and 10.'],
  ['Languages', 'Cutscenes and quests in English. Mandarin for the street and fights.'],
  ['Lift home', 'Broken after the old fort until you have climbed out once.'],
  ['The 9:40 train', 'A ride you keep. Once fixed, it runs for good.'],
  ['Chief Engineer Ma', 'You choose whether to spare her, so there are two endings.'],
];

// Newest first: [day, title, text, pictures]. Append at the top, never rewrite.
export const diary = [
  ['19 December', 'Back to square one', 'Jake played it on a phone: nothing in the city was cyberpunk or a walled city any more. True: to let the sun in, the buildings had been cleared away. The target is the first mockups again, and all 60 are now painted by day. The old streets stay online until the new ones replace them.', ['c/slice-dragon-gate-square-02-the-square.jpg', 'c/slice-west-market-09-delivery-chase.jpg', 'c/slice-dragon-vein-06-on-the-pipe.jpg']],
  ['19 December', 'The main story starts over', 'The old quests were too soft. The new story is Dead Drop: a delivery goes wrong, the case locks on to your arm, and every gang in the city wants you.', ['c/slice-taiping-ward-09-blackout.jpg']],
  ['19 December', 'The first real score: 5.0', 'A fresh reviewer played the slice on the same 56 point sheet as the other rooms. World 5.5, graphics 5.7, characters 5.4, play 4.8, interface 3.7, polish 5.0. Best: the open train, the writing, the glide and the crowded streets. Worst: the last boss can vanish, there is no map or bag, and effects are flat. Every fault now has an owner.', []],
  ['19 December', 'One strong thing in every street', 'A train through a lit hole in the tower, a lion dancing at the temple, a giant fish tank, a lit teahouse in a bridge, a glowing tooth, a huge gauge. Also leafy trees, real lanterns and a second train high over the temple.', ['n/look-r22.jpg', 'n/look-r22-board.jpg']],
  ['19 December', 'Newcomers find their way', 'Three fresh AI viewers looked at 58 spots over the whole story with the marker hidden. They chose right 54, 54 and 55 times, or 94 in 100. At the 30 places where you have to turn, they were right 28, 27 and 28 times. The bar was 9 in 10. Still weak: the top and foot of the red stair.', ['n/strangers-21.jpg']],
  ['19 December', 'Every enemy has a body, and a chase on a train roof', 'The Lookout, the Neon Hawk and the Hopper were the last plain capsules. In quest 4 you can now chase the parcel thief along the roof of the moving train.', ['n/hawk.jpg']],
  ['19 December', 'All eight quests are in', 'The story of levels 1 to 6 now plays to its written ending, through Taiping Ward and Dragon Vein. A bot played nine and a half minutes from a new game, into quest 7, with one slow frame. House fronts and far towers are new too.', ['n/eight-quests-run.jpg']],
  ['19 December', 'The third gang, and settings', 'The Painted Faces have bodies: black silk, white masks, one strong colour each. New settings: left-handed touch, your own keys, captions, five sound levels, camera and shake. If the picture is lost, the game says so and opens again.', ['n/painted-faces.jpg', 'n/scene8.jpg']],
  ['19 December', 'Can a newcomer find the way?', 'Three fresh AI viewers, who knew nothing about the game, looked at 28 places with the marker hidden and said which way they would walk. They were right 25, 24 and 25 times, or 88 in 100. The bar is 9 in 10. Most of the misses come from three spots, and those are being fixed.', ['n/strangers-05.jpg']],
  ['19 December', 'Deeper light, and a first scene with faces', 'The picture is no longer pale: dark wet stone, real shade, warm sun. Every line in the first scene now shows a face. Loading takes about a third less time, and the train now goes where the quest sends you.', ['n/deeper-light-run.jpg', 'n/scene6.jpg']],
  ['19 December', 'Dragon Vein stands in grey', 'The one dark street in this part of the game. You follow a red pipe as thick as a house, from daylight to daylight. All six streets of the first slice are now built by hand.', ['n/dragon-vein-grey.jpg']],
  ['19 December', 'Quest 4 is in: Eighteen Steps', 'A bot plays four quests in a row, and the stutter on the way into West Market is gone. Still wrong: the train to Eighteen Steps carries you back toward the square first, and posts hide much of the view.', ['n/four-quests-run.jpg']],
  ['19 December', 'A cleaner city', 'No more rust by day, open rails, a real clock tower, tea stall and trees. The painting is above, the game below: still about 5 out of 10.', ['n/look-r17-board.jpg']],
  ['19 December', 'Quest 3 is in: the train to West Market', 'You ride an open train from the Station over the square to West Market, find the lantern-maker and face the rent collector. The quest 3 enemies have real bodies now. Bicycles go up the road, and crowds gather at fights. The view stutters for a few seconds on the way into West Market on a slowed-down test.', ['n/three-quests-run.jpg', 'n/red-pole.jpg']],
  ['19 December', 'Eighteen Steps stands in grey', 'One great stair from the train down to the gate, with a green ring at the top that shows the way home. Not in the game yet.', ['n/eighteen-steps-grey.jpg']],
  ['19 December', 'Taiping Ward stands in grey', 'One wide stair down to one open court, with an orange awning in the middle that you see from the gate. Not in the game yet: quests 3 and 4 come first.', ['n/taiping-grey.jpg']],
  ['19 December', 'A thief, kites and real enemies', 'A thief takes a porter\'s parcel on the road in, and turns up again on the roofs of Train Street. Kites fly over the square and pigeons go up when you run at them. The Golden Carp Boys have real bodies, but some in the tower yard still show as capsules; that is being fixed.', ['n/thief-kites-run.jpg', 'n/carp-boys.jpg']],
  ['19 December', 'The new streets in sunlight, online', 'Real materials, wet stone, a green-roofed temple and sun through the cloth. At least 30 people in view from the gate. About 5 out of 10 against the painting: still too rusty, and Train Street is too dark.', ['n/look-sunny-wide.jpg', 'n/look-bot-run.jpg']],
  ['19 December', 'West Market stands in grey', 'Straight on from the square through the lantern arcade, with its turning sign in sight from the first step. Not in the game yet.', ['n/west-market-grey.jpg']],
  ['19 December', 'The new streets are online', 'Quests 1 and 2, from the market road to the tower, in plain colours. On the iPhone simulator it held 30 frames a second. No person has played it yet. The old maze is gone from the game.', ['n/first-ten-bot.jpg', 'n/iphone-new-streets.jpg']],
  ['19 December', 'The game runs on the new streets', 'You can see where to go: the gate, then the temple, then the stairs. 68 people live in the square and the road. In a minute of play on a Mac at phone size, no frame was slow. Still in plain colours, and not online yet.', ['n/new-streets-play.jpg', 'n/new-streets-scene.jpg']],
  ['19 December', 'Train Street and the Station stand in grey', 'One wide street with the train line over it, and the tower the train goes through at its end.', ['n/train-street-grey.jpg', 'n/square-above-grey.jpg']],
  ['18 December', 'Jake: the first ten minutes are still the old maze', 'True. The game still ran on the old generated city while the new one was being drawn. New order: the covered road, the square, Train Street and the station are built by hand first, with one rule: you can read the way by looking.', ['n/square-north-grey.jpg', 'n/city-open.jpg']],
  ['18 December', 'First test on a real iPhone: it failed', 'A black screen, buttons showing too early, and heavy stutter. The worst stutter came from building the same graphics programs again and again; that is fixed. A proper title and loading screen is being checked.', []],
  ['18 December', 'First rough daylight in the game', 'The sun and shadows match the painting. The walls do not yet.', ['n/day-rough.jpg']],
  ['18 December', 'Two plans: the whole game, and levels 1 to 6 at nine out of ten', 'They are in the Plan tab. They put the sunny square first and say what nine means, area by area.', ['n/day-c.jpg']],
  ['18 December', 'The city turns to daylight', 'Jake: it was far too dark. Now it is open and sunny where you start and brighter going up. Only the undercity stays dark. All the earlier mockups here are still night ones.', ['n/day-night.jpg', 'n/day-c.jpg']],
  ['18 December', 'The first ten minutes run from start to end', 'Arrive, meet Siu Ling, get the hook, fight, level up, buy something, ride the train, finish quest 2. Only a bot has played it so far.', ['n/ten-square.jpg', 'n/ten-scene.jpg']],
  ['18 December', 'All sixty first mockups are in', 'Ten views for each of the first six Districts.', ['c/slice-through-tower-station-07-hole-from-below.jpg']],
  ['18 December', 'The first mockups painted over the real model', 'Ten views of Taiping Ward, each painted on top of a screenshot from the game. For the first time the backgrounds agree with each other.', ['n/taiping-over-03.jpg', 'n/taiping-over-02.jpg', 'n/taiping-over-08.jpg']],
  ['18 December', 'Taiping Ward stands in grey, built by hand', 'The first District made the new way. Five places stacked round one tall noodle court, with real doorways to Eighteen Steps, Dragon Vein and Temple Street.', ['n/taiping-grey-03.jpg', 'n/taiping-grey-02.jpg']],
  ['18 December', 'A new way of building the city', 'The generated city was a maze, so each District is now designed one at a time. Mockups for the first ones are in, and Taiping Ward is being built by hand.', ['c/slice-taiping-ward-03-noodle-court.jpg']],
  ['18 December', 'The square has people', '57 of them, with 45 spoken lines. They are not in the playable game yet.', ['n/people.jpg']],
  ['18 December', 'The cutscene, third try', 'The torn jacket is mostly fixed. The set, hair, faces and hands still are not good enough.', ['n/scene3.jpg']],
  ['18 December', 'The real city, with graphics and the Courier', 'No more blue capsule when you walk the city with graphics on. The square is the furthest along.', ['p/2026-12-18-city-square.jpg', 'p/2026-12-18-six-areas.jpg']],
  ['18 December', 'The cutscene, second try', 'A thin, bent old man, a small kid in a yellow hood, and the Courier.', []],
  ['18 December', 'The first cutscene, with voices', '26 seconds, played live by the game and recorded.', []],
  ['18 December', 'The square, four rounds later', 'Deeper shadows, signs piled onto the walls, food on the stalls and long reflections.', ['p/2026-12-18-city-dressed.jpg']],
  ['18 December', 'Meet the Courier', 'The first full body, made in code.', ['p/2026-12-18-courier-back.jpg', 'p/2026-12-18-courier-face.jpg']],
  ['18 December', 'The whole city in grey, generated', 'All 24 Districts stood and loaded as you walked. This is the version you called a maze, and it is being replaced.', ['p/2026-12-18-city-up.jpg', 'p/2026-12-18-city-steps.jpg']],
  ['18 December', 'The arrival square has its first real graphics', 'A temple, food stalls, neon, rain, and a floor that mirrors it all.', ['p/2026-12-18-look-desktop.jpg', 'p/2026-12-18-look-up.jpg']],
  ['18 December', 'You can fight, in grey', 'Thirteen kinds of foe, three weapons, and a hook that yanks foes towards you.', ['p/2026-12-18-fight-alley.jpg', 'p/2026-12-18-fight-crossbow.jpg']],
  ['18 December', 'Playable with your thumbs', 'A stick, jump, dodge and one hook button, upright or sideways.', ['p/2026-12-18-touch-landscape.jpg']],
  ['18 December', 'The first 3D plan of the city', 'A slice from north to south, with the dark shaft of Dragon’s Throat.', ['p/2026-12-18-section.jpg']],
  ['18 December', 'Run, jump, glide and hook', 'A plain test course, with a capsule standing in for the Courier.', ['p/2026-12-18-course.jpg']],
  ['18 December', 'The test street holds 60 frames a second on the iPhone', 'Twice the 30 the phone needs. The real city will be much heavier.', ['p/2026-12-18-spike-desktop.jpg']],
];
