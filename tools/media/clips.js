// The clip list for docs/media/clips, in the kit's format (tools/media/README.md): id, title, secs, views, what, where, why.
//
// PLANNED, nothing recorded: the takes come after the V3 remaster. `spot` is a named spot of a district's card.ts (district/spot), `plan` says what
// is staged and what happens on camera. A clip gets its setup(M, A) and act(M, A) when it is staged with the adapter; one without them throws, so
// that no empty take can pass for a finished one. Silent, 30 fps, 10 s at most. Views: p portrait phone, l landscape phone, d desktop.
const PLAN = (name, title, secs, views, spot, plan, why) => ({
  id: 'clips/' + name, title, secs, views, spot, plan, what: title + '.', where: spot, why,
  async setup() { throw new Error(`clips/${name} is planned, not staged: ${plan}`); },
});

const MEDIA_CLIPS = [
  // the city from the air
  PLAN('over-the-city', 'Flying over the whole city', 10, ['l', 'd'], 'dragon-gate/start', 'Flies up from the square and out over the towers, one long turn.', 'One open cube, 500 m each way.'),
  PLAN('top-to-bottom', 'From the light to the dark', 10, ['p', 'l'], 'cloud-gardens/view', 'Flies from the gardens straight down past street after street to the river.', 'Open and bright above, dark below.'),
  PLAN('through-the-well', 'Flying through The Well', 8, ['l', 'd'], 'the-well/view', 'Spirals up between the rings, streets on every side.', 'Streets stand over streets.'),
  // moving
  PLAN('hook-chain', 'A chain of hooks', 8, ['p', 'l'], 'the-well/bridge', 'Four hooks in a row, each thrown out of the swing before.', 'The hook is the quickest way up.'),
  PLAN('umbrella-glide', 'Under the umbrella', 8, ['p', 'l'], 'hum-street/overlook', 'Steps off, opens the umbrella, glides over the roofs and lands.', 'Every ledge is a way down.'),
  PLAN('wind-column', 'Up on the wind', 8, ['p'], 'kite-roofs/lip', 'Leaps into a column of wind and is carried up under the umbrella.', 'The wind of the roofs carries him.'),
  PLAN('dash-and-wall', 'Dash and wall run', 8, ['p', 'l'], 'kite-roofs/lane', 'Runs, dashes, leaps, runs along a wall and lands running.', 'He never has to stop.'),
  PLAN('race-of-hoops', 'A race through the lantern hoops', 10, ['l'], 'coffin-row/climb', 'Three hoops against the clock, the next one burning.', 'Races with three medals.'),
  // fighting
  PLAN('the-jian', 'The blade', 8, ['p', 'l'], 'drowned-market/fight', 'Two men: parry, three light cuts, a heavy blow.', 'Every blow has its answer.'),
  PLAN('the-crossbow', 'The crossbow', 8, ['p', 'l'], 'the-arches/camp', 'Aims, two bolts, puts it away and finishes with the blade.', 'Blade and bow in one fight.'),
  PLAN('lantern-sweep', 'Lantern Sweep and Nine Dragons', 8, ['p', 'l'], 'riverside/quay', 'Four men close in: the sweep, then the shockwave.', 'Techniques learned by level.'),
  PLAN('from-above', 'Down on a camp', 8, ['l'], 'foundry-stair/camp', 'Glides over a camp, drops among them, fights the first two.', 'A camp can be taken from any side.'),
  PLAN('guards-and-shields', 'A shield and a rifle', 8, ['p'], 'kitchen-line/patrol', 'Hook Reversal past the shield, then the rifle.', 'Each kind of enemy asks something else.'),
  // bosses
  PLAN('boss-luk', 'Luk of the stair porters', 8, ['p', 'l'], 'west-market/luk', 'Two swings of the pole parried, then the Yoke.', 'Every district has its head.'),
  PLAN('boss-tsang', 'Tsang in the ring', 8, ['p', 'l'], 'station-road/tsang', 'Left and right dodged, Rise lifts him.', 'He teaches his own blow when beaten.'),
  PLAN('boss-szeto', 'Szeto and her rivets', 8, ['p', 'l'], 'sparrow-town/szeto', 'Hot rivets out of the dark, one turned back at her.', 'What she throws is the only light.'),
  PLAN('boss-kwok', 'Kwok in the swinging kitchen', 10, ['l', 'd'], 'golden-carp/kwok', 'Two cleavers; at half his health the cable is cut and the house swings.', 'The room fights too.'),
  PLAN('boss-yeung', 'Yeung in the long gallery', 8, ['l'], 'four-towers/yeung', 'He puts the cup down; three passes along the gallery.', 'A duel of half steps.'),
  // the life of the city
  PLAN('night-market', 'The Night Market at work', 10, ['p', 'l', 'd'], 'night-market/stop', 'A slow walk down the aisle: cooks, steam, the band, the wet floor.', 'The city lives without him.'),
  PLAN('paper-dragon', 'The paper dragon on the square', 10, ['l', 'd'], 'dragon-gate/start', 'The dragon goes once round over everybody and bows to him.', 'It gave the gate its name.'),
  PLAN('iron-flower', 'The iron flower', 8, ['p', 'l'], 'yard-stair/yard', 'The founder flings the melted iron, it opens and rains down.', 'Bring him old iron and he does it again.'),
  PLAN('a-bowl-of-noodles', 'A bowl of noodles', 8, ['p'], 'night-market/noodles', 'Sits down at the counter, is served, eats.', 'Food strengthens for a while.'),
  PLAN('a-new-coat', 'At the tailor', 8, ['p', 'd'], 'dragon-gate/tailor', 'Opens the shop, looks at two coats, buys one, stands there in it.', 'What he wears is seen on him.'),
  // things to do
  PLAN('kite-fight', 'Line over line', 10, ['p', 'l'], 'kite-makers/line', 'Steers his kite over a rival line and cuts it.', 'Three rivals, three medals.'),
  PLAN('dice-table', 'A table of dice', 8, ['p'], 'night-market/table', 'Sits down, stakes, one throw.', 'Cards, dice and beads for small stakes.'),
  PLAN('carousel', 'The carousel', 8, ['l'], 'carousel-yard/round', 'It turns with people on it, he walks round it.', 'Places with no task in them.'),
  PLAN('work-board', 'Taking a contract', 8, ['p'], 'dragon-gate/start', 'Reads the board, takes a job, the mark appears, he sets off.', 'Hundreds of small jobs.'),
  // travel
  PLAN('cable-car', 'The cable car over the gorge', 10, ['l', 'd'], 'dragon-gate/lens', 'Mission 1: in the car, the city passing on both sides.', 'The first ride of the story.'),
  PLAN('train-roof', 'On the roof of the 6:10', 10, ['l'], 'station-road/travel', 'Mission 2: runs along the roof, leaps a gap, meets the Rail King.', 'The train is a road too.'),
  PLAN('travel-stop', 'From stop to stop', 8, ['p'], 'west-market/stop', 'Opens the map at the stop, picks another, stands there.', 'Every stop he has found is a way.'),
  // stories
  PLAN('side-story', 'Seven Doors', 10, ['p', 'l'], 'red-door/door', 'A talk of the side story, both faces lit, one answer chosen.', 'Thirty side stories with voices.'),
  PLAN('zhen-lands', 'Zhen comes down', 8, ['l', 'd'], 'dragon-gate/lens', 'Mission 1: her landing and the first look, without the ending.', 'Told in the game itself.'),
  // on the phone
  PLAN('phone-upright', 'Played upright', 10, ['p'], 'dragon-gate/start', 'Thumbs shown: walks, leaps, opens the umbrella, HUD on.', 'The whole game under two thumbs.'),
  PLAN('phone-wide', 'Played wide', 10, ['l'], 'drowned-market/fight', 'Thumbs shown: a fight with parry and dodge, HUD on.', 'The same city on a phone.'),
];
