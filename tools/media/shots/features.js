// features/: what there is to do in the city besides fighting: its ways and rides, its people and their stories, its shops, games and events.
MEDIA_SECTIONS.features = ['What there is to do', 'The ways through the city by hook, umbrella, lift and train; the side stories and the rooms one walks into; shops, food and small games; and what happens in the streets by itself.'];
const F = (id, title, setup, what, where, why, o = {}) => MEDIA_SHOTS.push({ id: 'features/' + id, title, ...o, setup, what, where, why });
/** he stands at a place, takes what is offered there, and so many seconds go by. o: him, look, words, secs, lens (behind him), then */
const at = (place, o = {}) => async (M, A) => {
  A.calm(true); if (o.him) MS.him(A, o.him); await MS.behind(M, A, place, { pitch: -9, zoom: 1.2, ...(o.look === undefined ? {} : { look: o.look }), ...(o.lens || {}) });
  if (o.words) { if (!(await MS.takes(M, A, o.words, o.wait ?? 15))) return; if (o.free) M.camFree(); }
  if (o.then) await o.then(M, A); await M.secs(o.secs ?? 1);
};
/** a step of a side story: the page opens in it. o: talk (goes on talking until the answers stand there), secs, lens, then */
const story = (from, o = {}) => ({ from, setup: async (M, A) => {
  if (o.lens) M.cam(typeof o.lens === 'function' ? o.lens(A) : o.lens); await M.secs(o.first ?? 2); await A.stand(M, { still: 15, most: 30 });
  if (o.asks) { const is = () => document.querySelectorAll('.asks .talk-reply').length > 0; if (!is() && !A.one.words?.talking) await MS.takes(M, A, /./, 8); if (!(await MS.talks(M, A, is, 90))) M.note('no answers to choose from'); await M.secs(0.6); }
  if (o.then) await o.then(M, A); await M.secs(o.secs ?? 0.5);
} });
const S = (id, title, from, o, what, where, why, x = {}) => { const s = story(from, o); MEDIA_SHOTS.push({ id: 'features/' + id, title, from: s.from, still: 10, most: 25, ...x, setup: s.setup, what, where, why }); };

// ---- ways and rides
F('hook', 'From hold to hold', (M, A) => MS.zips(M, A, [19.6, 263, 107, 45], [25.6, 273, 114.2], 0.35, [3.4, -1.2, -3.6]), 'The line has him by one arm and swings him up under an iron mast, over the roofs.', 'Over the roofs of Dragon Gate Square.', 'One press throws it, another lets go: whole streets are crossed so, without touching the ground.', { holds: true });
F('umbrella', 'Over the gorge', (M, A) => MS.glide(M, A, [-52, 262, 62, 180], 1.6, { zoom: 1.6, pitch: -22 }), 'He sinks under his umbrella past bridges and iron legs, with lit streets on every side and none under his feet.', 'Over the gorge, between Dragon Gate Square and the main tower.', 'Whoever has an umbrella never has to fear a fall here.', { holds: true });
F('wind', 'A rising wind', async (M, A) => { M.cam({ yaw: A.deg(250), pitch: -0.12, zoom: 1.5, p: { zoom: 1.2 } }); await A.go('kite-roofs/lip', M, { still: 20 }); await A.tap('jump', M, 6); await M.secs(0.35); A.press('jump', true); await MS.still(M, 2.4); M.note('he is ' + A.g.hero.st); }, 'The rising wind lifts him under his umbrella past the windows of the east cliff, with scraps of red paper in it.', 'The lip of Kite Roofs, on the east cliff.', 'Where kites stand still in the air, an umbrella goes up.', { holds: true });
F('tower-lift', 'The lift out of the deep', at('tower-lift/lift', { secs: 1.5 }), 'He stands before the open cage of the lift, on the wet stone of the round hall at the bottom.', 'The round hall in First Station, at the foot of the main tower.', 'There are 300 steps beside it for whoever doesn\'t trust it.');
F('gorge-lift', 'The bale lift', at('gorge-lift/lift', { secs: 1.5 }), 'The red gate of the lift between two stalls, its cage behind the bars, and its keeper beside it.', 'The Gorge Lift, between the river and the Dyers\' Hall.', 'He rides with the cloth, 147 m high.');
F('kite-lift', 'The kite lift', at('kite-lift/lift', { secs: 1.5 }), 'The gate of the lift stands open to the sky, lanterns over it, with the round tower and the bay behind.', 'The east cliff under Kite Roofs.', 'The quick way from the ring road into the wind.');
F('cable-car', 'The Lantern Car', at('sky-cable/tea', { secs: 2 }), 'The landing of the cable car, two lamps over its gate, its cable going out towards the pink sky.', 'The landing at the Tea Terraces.', 'One minute across, 400 m over the river.');
F('train', 'The ring line', at('station-road/travel', { look: 200, secs: 4, lens: { pitch: 8, zoom: 1.5 } }), 'The railway goes by over the road.', 'Station Road.', 'It runs by its own timetable, and one can stand on its roof.');
F('boat', 'The boat in the meadow', at('dam-meadow/boat', { words: /boat/i, secs: 1.5, free: true }), 'Old Kwan beside his boat, which lies on the grass under a tree, 250 m over the nearest water.', 'The Dam Meadow, 250 m up.', 'There is nothing to be won here. One sits in a boat.');
F('carousel', 'Once round', (M, A) => MS.lens(M, A, [35.4, 65.4, -42.2], [30, 66, -57], { him: [32, 64.05, -47, 200], fov: 50, p: { fov: 66 }, secs: 2 }), 'The carousel turns in its yard with a goose, a tiger and a fish to sit on.', 'The Carousel Yard by the river.', 'It stops for whoever wants to get on.');

// ---- the side stories
S('goddess', 'The goddess wants duck', 'the-goddess-wants-duck.choi', { asks: false, secs: 3 }, 'Somebody lives in the net over the temple, and speaks with a goddess\'s voice.', 'Temple Street. A side story of level 5.', 'It ends with an answer that only he can give.');
S('goddess-choice', 'What does he do with a thief?', 'the-goddess-wants-duck.thief', { asks: true }, 'Two answers under the talk, and no time that runs out.', 'In the net over the temple.', 'What one answers stays so, and people speak of it.');
S('seven-doors', 'Seven doors', 'seven-doors.bolt', { asks: true }, 'A door to be hung, with a bolt on the outside or without it.', 'Red Door, at Mr Fu\'s. A side story of level 2.', 'The smallest question of the game, and people have argued about it.');
S('tank', 'The man in the tank', 'the-man-in-the-tank.stair', { asks: true }, 'She asks what he has found in the water tank.', 'Kitchen Line. A side story of level 3.', 'He may tell her everything or a part of it.');
S('long-hour', 'The long hour', 'the-long-hour.strike', { secs: 2 }, 'He winds the great clock on by hand.', 'Behind the clock. A side story of level 3.', 'For one hour the light falls on the other stair.');
S('three-bows', 'Three bows', 'three-bows.door', { asks: true }, 'Hold the landing, or open the red paper door?', 'Above Dragon Gate Square. A side story of level 9.', 'Behind the door somebody is being married who doesn\'t want to be.');
S('wall', 'The wall', 'the-wall.bricks', { secs: 3 }, 'Somebody speaks to him through bricks.', 'The Well. A side story of level 7.', 'A flat was walled up, and those who live there were in it.');
S('twelve-a-minute', 'Twelve a minute', 'twelve-a-minute.bag', { secs: 2.5 }, 'He breathes for a sleeping man, twelve times a minute, by hand.', 'A flat over the White Wards. A side story of level 18.', 'The machine has no power: somebody has to press the bag.');
S('nine-misses', 'Nine misses', 'nine-misses.rifle', { asks: true }, 'What becomes of the rifle that has missed nine times?', 'The roofs of the east cliff. A side story of level 17.', 'He missed on purpose.');
S('other-pot', 'The other pot', 'the-other-pot.jars', { secs: 2.5 }, 'Twenty jars on a shelf, and three of them are her sister\'s soup.', 'A kitchen in Cloud Gardens. A side story of level 16.', 'One cooks by what one has been told.');
S('half-a-house', 'Half a house', 'half-a-house.tongs', { asks: true }, 'Two old people who speak through whoever comes by.', 'Under Goodnight Bridge. A side story of level 13.', 'He carries their messages, and may one day leave one out.');

// ---- rooms one walks into
const R = (id, title, door, faces, words, what, where, why) => F(id, title, async (M, A) => {
  MS.him(A, { level: 6, coins: 100 }); await A.go([...door, (faces * 180) / Math.PI], M); if (!(await MS.takes(M, A, /Go in/, 15))) return;
  await M.until(() => window.__city.dress.indoors.room, 400); await M.secs(1.5); M.camFree(); await A.stand(M, { still: 20, most: 20 }); await M.secs(0.5);
}, what, where, why);
R('room-drawers', 'A hundred drawers', [-232.42, 250.1, 217.06], 4.68, /Open drawers/, 'A herbalist\'s wall of drawers, and an old woman who can\'t reach the upper ones.', 'A room in West Market.', 'Beside every door that opens hangs a small lit sign. No other door in the city has one.');
R('room-tea', 'The tasting room', [-233.31, 250.1, 238.36], 4.7, /Pour/, 'Tea is tasted here, one cup after the other.', 'A room in West Market.', 'Each room has one thing for the hands to do in it.');
R('room-darkroom', 'The darkroom', [-227.55, 250.1, 156.35], 4.58, /Rock the tray/, 'A red lamp, wet prints on a line, and a tray to be rocked.', 'A photographer\'s room in West Market.', 'What comes up in the tray is the street outside.');
R('room-crickets', 'The cricket seller', [-220.33, 250.1, 123.57], 4.41, /Listen/, 'Cages the size of a fist, and one cricket in them that sings.', 'A room by the west cliff.', 'One finds it by listening.');

// ---- shops and food
F('smith', 'The smith', at('dragon-gate/smith', { secs: 1.5, him: { level: 6, coins: 320 } }), 'The smith at his counter, with what he has for sale behind him.', 'Dragon Gate Square.', 'He buys whatever one brings him, and says when new goods come.');
F('tailor', 'The tailor', at('dragon-gate/tailor', { secs: 1.5, him: { level: 6, coins: 320 } }), 'The tailor among his cloth.', 'Dragon Gate Square.', 'He dyes the coat one has: it is still the same coat.');
F('noodles', 'A bowl of noodles', at('dragon-gate/noodles', { secs: 1.5, him: { level: 6, coins: 320 } }), 'Steam over the counter, and a stool that is free.', 'Dragon Gate Square.', 'One eats standing, and it helps for some minutes.');

// ---- games
F('dice', 'Dice', at('dragon-gate/dice', { words: /dice/i, free: true, secs: 2, him: { level: 6, coins: 320 } }), 'Three dice under a cup, and what one may bet on.', 'The tables of Dragon Gate Square.', 'The odds stand on the table.');
F('cards', 'Three cards', at('dragon-gate/cards', { words: /cards/i, free: true, secs: 2, him: { level: 6, coins: 320 } }), 'Three cards each, one stake, and a raise that may be a lie.', 'The tables of Dragon Gate Square.', 'Whoever sits across touches his ear when he lies. Mostly.');
F('kite-fight', 'A kite fight', at([180.8, 395.13, -233.8, -90], { words: /line/i, free: true, him: { level: 17 }, then: async (M, A) => { await M.secs(1); for (const e of document.querySelectorAll('.menu button, .menu [tabindex]')) if (/begin|start|fly|take/i.test(e.textContent)) { e.click(); break; } await M.secs(6); } }), 'Two kites over the bay, and their lines about to cross.', 'The cliff of the kite makers.', 'One steers over the other\'s line and pulls. Three flyers, each better than the last.');
F('race', 'Through the hoops', at('kite-roofs/top', { look: 315, secs: 1.5 }), 'The first hoop of lanterns, and the next ones over the roofs.', 'Kite Roofs.', 'By hook and under the umbrella against the clock: bronze, silver, gold.');
F('bowls', 'Bowls for the train', at('kitchen-line/bowls-up', { words: /bowls/i, free: true, him: { level: 3 }, secs: 2 }), 'He pulls a tray up its rope to a window of the train.', 'The roofs of Kitchen Line.', 'One lets go before it is there: soup stops soon, buns fly.');
F('rivets', 'The bad rivet', at([-57.6, 7.3, -30, 90], { words: /rivet/i, free: true, him: { level: 12 }, secs: 2 }), 'He taps along a row of rivets: one of them doesn\'t ring.', 'First Station, under the river.', 'One hears it, and whoever plays without sound sees it shiver.');
F('sorting', 'The post', at('letter-walk/letters', { words: /Sort/i, free: true, him: { level: 17 }, secs: 2.5 }), 'Nine boxes with nine drawings, and a letter that lies upside down.', 'Letter Walk, in the New Tower.', 'Against the clock, and the drawings are others each time.');
F('breaths', 'Twelve breaths', at('white-wards/bag', { words: /bag/i, free: true, him: { level: 14 }, secs: 2.5 }), 'A machine has stopped, and he presses the bag on the click of the street.', 'The White Wards.', 'One hears that click all through the district, and here one learns what it is.');

// ---- work and finds
F('work', 'Something to carry', async (M, A) => { MS.him(A, { level: 6, coins: 90 }); await MS.behind(M, A, 'the-well/contract', { pitch: -8, zoom: 1.2 }); await M.secs(1); }, 'The board where work hangs, and people who read it.', 'The Well.', 'Beat them, carry it, find it, be quick: every district has seven or eight such jobs.');
F('viewpoint', 'Looking out', at('mill-roofs/city', { look: 260, words: /Look out/i, free: true, him: { level: 16 }, secs: 2 }), 'He looks out over the city from its highest roof.', 'The Mill Roofs, 454 m up.', 'There are viewpoints in every district, and each shows him what lies round it.');

// ---- what happens by itself
F('paper-dragon', 'The paper dragon', async (M, A) => { await A.go([-1.5, 250.05, 133, 180], M); M.cam({ yaw: Math.PI, pitch: -0.05, zoom: 1.4, p: { zoom: 1.1 } }); await M.secs(9); }, 'Twenty metres of lit paper on nine poles, after a pearl, once round the square.', 'Dragon Gate Square.', 'The gate has its name from it. The people carry it for themselves, not for him.');
F('rain', 'Rain', async (M, A) => { await MS.behind(M, A, 'west-market/stop', { pitch: -6, zoom: 1.3 }); await M.secs(1); }, 'A shower: whoever has no umbrella stands under the awnings.', 'West Market.', 'It comes over the open streets for two minutes, and the stone shines for a while after it.', { weather: 'rain' });
F('sky-lantern', 'A lantern let go', at([-52.2, 164.05, 151.2, 0], { secs: 1.5, him: { level: 7 } }), 'Paper lanterns that people light and let go into the gorge.', 'The lantern hoist, half-way down the gorge.', 'Each has a name on it that nobody reads out.');
F('bench', 'Sitting down', at('rain-garden/listen', { look: 315, words: /Sit/i, free: true, him: { level: 16 }, secs: 2.5 }), 'He sits on the bench and listens to the drops.', 'The rain garden under the Tea Terraces.', 'There are such benches all over the city, and nothing comes of them.');

// ---- the rest of it
F('iron-flower', 'The iron flower', async (M, A) => {
  await A.go([-162.2, 64.05, 228.4, 220], M, { most: 60 }); M.cam({ pos: [-165.6, 64.9, 233], at: [-161, 67.1, 225.4], fov: 60, p: { fov: 74 } }); const f = await STAGE.flower(M); await M.secs(1); f.next(1.2); await MS.still(M, 2.6);
}, 'A founder flings a ladle of melted iron up, and it comes down over the yard as sparks.', 'The yard under the iron stair, in the Foundry.', 'Whoever brings the founders old pans sees it five times in a row.', { holds: true });
F('dive', 'Head first', async (M, A) => {
  M.cam({ yaw: A.deg(200), pitch: -0.5, zoom: 1.5, p: { zoom: 1.2 } }); await A.go([-52, 264, 62, 180], M, { flies: true, still: 25 }); A.stay(null); A.g.hero.fly(false); STAGE.drop('dive', 8); await MS.still(M, 1.3); M.note('he is ' + A.g.hero.st);
}, 'He falls head first between the towers, with the lit streets far under him.', 'The western gorge, from the height of the start square.', 'It is the quickest way down, and the umbrella opens at the end of it.', { holds: true });
F('wall-run', 'Up the wall', async (M, A) => {
  await MS.behind(M, A, 'west-market/stop', { look: 180, pitch: 0, zoom: 1.4 }); MS.steer(A, 0, 1); A.press('sprint', true); await M.until(() => Math.hypot(A.g.hero.vel.x, A.g.hero.vel.z) < 0.6 && A.g.hero.st !== 'idle', 150); await M.frames(4);
  A.press('jump', true); await M.until(() => A.g.hero.st === 'wallrun', 90); if (A.g.hero.st !== 'wallrun') M.note('he does not run: ' + A.g.hero.st); await MS.still(M, 0.25);
}, 'He runs straight up a wall for as long as his breath lasts.', 'West Market.', 'Up a wall, or along it: with the hook and the umbrella it makes a way of every house.', { holds: true });
F('find', 'Something hidden', at('kite-makers/find 1', { words: /Open/i, free: true, him: { level: 16 }, secs: 1.2 }), 'A chest that nobody has opened, on a roof that no stair leads to.', 'Over the kite makers\' yard, 401 m up.', 'A lookout shows the hidden things round it on the map: getting there is his affair.');
