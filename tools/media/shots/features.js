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
  // (the save stands at that step, and he on the square: he goes where the tracker sends him)
  await M.secs(1.5); const { mmo } = A.one, on = mmo.quests.find((q) => q.id === mmo.followed), to = on && on.at; if (!to) { M.note('the step has no place'); return; }
  await A.go([to.x, to.y + 0.05, to.z, o.face ?? 0], M, { most: 60 }); if (o.lens) M.cam(typeof o.lens === 'function' ? o.lens(A) : o.lens); else M.camFree(); await M.secs(1);
  if (!o.asks && !o.leaves) await MS.takes(M, A, /./, 4);
  if (o.asks) { const is = () => document.querySelectorAll('.talk-reply').length > 0; if (!is() && !A.one.words?.talking) await MS.takes(M, A, /./, 8); if (!(await MS.talks(M, A, is, 90))) M.note('no answers to choose from'); await M.secs(0.6); }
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
F('train', 'On the 6:10', at([140, 285.3, -0.7, -90], { secs: 1.5, lens: { pitch: -10, zoom: 1.6 } }), 'He stands on the roof of the 6:10, nine coaches long, with a lamp far down the line and the whole gorge beside it.', 'The platform over Station Road, 278 m up.', 'It is the train of the second mission: here it waits, and whoever can climb may walk along it.');
F('boat', 'The boat in the meadow', at('dam-meadow/boat', { words: /boat/i, secs: 1.5, free: true }), 'Old Kwan beside his boat, which lies on the grass under a tree, 250 m over the nearest water.', 'The Dam Meadow, 250 m up.', 'There is nothing to be won here. One sits in a boat.');
F('carousel', 'Once round', (M, A) => MS.lens(M, A, [35.4, 65.4, -42.2], [30, 66, -57], { him: [32, 64.05, -47, 200], fov: 50, p: { fov: 66 }, secs: 2 }), 'The carousel turns under its striped roof, a goose, a tiger and a rabbit on its poles, and children who look on.', 'The Carousel Yard by the river.', 'It stops for whoever wants to get on.');

// ---- the side stories
S('goddess', 'The goddess wants duck', 'the-goddess-wants-duck.choi', { asks: false, secs: 3 }, 'A side story sends him up the well by the temple. Before its red doors a lion\'s head and a drum wait for the festival.', 'Dragon Gate Square, before the temple. A side story of level 5.', 'Somebody lives in the net over the temple, and speaks with a goddess\'s voice.');
S('seven-doors', 'Seven doors', 'seven-doors.bolt', { asks: true }, 'Miss Fu asks for a bolt on the outside of her father\'s door or none, and two answers wait to be held down.', 'Red Door, at Mr Fu\'s. A side story of level 2.', 'No clock runs while one thinks. It is the smallest question of the game, and it stays answered.');
S('tank', 'The man in the tank', 'the-man-in-the-tank.stair', { asks: true }, 'A woman with a kettle asks which door it was, and he may say it or keep it to himself.', 'Kitchen Line. A side story of level 3.', 'He may tell her everything or a part of it.');
S('twelve-a-minute', 'Twelve a minute', 'twelve-a-minute.bag', { secs: 2.5 }, 'He presses a bag of air with his hand for a man who sleeps sitting up in bed.', 'A flat over the White Wards. A side story of level 18.', 'The machine has no power: somebody has to press the bag.');
S('nine-misses', 'Nine misses', 'nine-misses.rifle', { secs: 1.5 }, 'A marksman kneels beside him with a rifle, on a roof among awnings and chimneys, and the story sends him across.', 'The roofs of the east cliff. A side story of level 17.', 'He missed on purpose.');
S('half-a-house', 'Half a house', 'half-a-house.tongs', { asks: true }, 'He has carried their words from one half of the room to the other, and now two answers wait, both his own.', 'Under Goodnight Bridge. A side story of level 13.', 'He carries their messages, and may one day leave one out.');

// ---- rooms one walks into
const R = (id, title, door, faces, words, what, where, why, side = 0) => F(id, title, async (M, A) => {
  MS.him(A, { level: 6, coins: 100 }); await A.go([...door, (faces * 180) / Math.PI], M); if (!(await MS.takes(M, A, /Go in/, 15))) return;
  await M.until(() => window.__city.dress.indoors.room, 400); await M.secs(1.5); if (side) M.cam({ yaw: A.g.hero.facing, pitch: -0.2, zoom: 0.9, side }); else M.camFree(); await A.stand(M, { still: 20, most: 20 }); await M.secs(0.5);
}, what, where, why);
R('room-drawers', 'A hundred drawers', [-232.42, 250.1, 217.06], 4.68, /Open drawers/, 'A herbalist\'s green room: walls of small drawers, jars under glass, and an old woman who waits on her stool.', 'A room in West Market.', 'Beside every door that opens hangs a small lit sign. No other door in the city has one.');
R('room-tea', 'The tasting room', [-233.31, 250.1, 238.36], 4.7, /Pour/, 'The taster pours at his table under a bulb, three cups before him, tea chests and a brass urn round the walls.', 'A room in West Market.', 'Each room has one thing for the hands to do in it.',0.5);
R('room-darkroom', 'The darkroom', [-227.55, 250.1, 156.35], 4.58, /Rock the tray/, 'A red lamp, two lines of wet prints, and the photographer over his trays.', 'A photographer\'s room in West Market.', 'What comes up in the tray is the street outside.');
R('room-crickets', 'The cricket seller', [-220.33, 250.1, 123.57], 4.41, /Listen/, 'A small room under one bulb, cages on a bar, and the seller on his bench, who listens.', 'A room by the west cliff.', 'One finds it by listening.');

// ---- shops and food
F('smith', 'The smith', at('dragon-gate/smith', { secs: 1.5, him: { level: 6, coins: 320 } }), 'Blades on the wall, a hat and a pair of boots on the counter, coals in the forge, and the smith behind it all.', 'Dragon Gate Square.', 'He buys whatever one brings him, and says when new goods come.');
F('tailor', 'The tailor', at('dragon-gate/tailor', { secs: 1.5, him: { level: 6, coins: 320 } }), 'Coats and bales of cloth in a pink-lit shop front, tea and lemons at the next one, and the word Clothes over him.', 'Dragon Gate Square.', 'He dyes the coat one has: it is still the same coat.');
F('noodles', 'A bowl of noodles', at('dragon-gate/noodles', { secs: 1.5, him: { level: 6, coins: 320 } }), 'Steam and hanging pans behind a striped awning, a bowl painted on the sign, and the word Eat.', 'Dragon Gate Square.', 'One eats standing, and it helps for some minutes.');

// ---- games
F('dice', 'Dice', async (M, A) => { MS.him(A, { level: 6, coins: 320 }); await MS.sits(M, A, 'dragon-gate/start', /^Dice/, /dice/i); M.camFree(); await M.secs(3); }, 'Three dice on a red plate, two players and the dealer round the green table, and three bets to choose from with what each pays.', 'The tables of Dragon Gate Square.', 'The house stops him by itself: one night costs a fifth of his coins at most.');
F('cards', 'Three cards', async (M, A) => { MS.him(A, { level: 6, coins: 320 }); await MS.sits(M, A, 'drowned-market/contract', /Card|Three/i, /card/i); M.camFree(); await M.secs(3); }, 'A green table under a lamp, his hat at its corner, and the stake he may set before the cards are dealt.', 'The yard of the Drowned Market.', 'Whoever sits across touches his ear when he lies. Mostly.');
F('kite-fight', 'A kite fight', at([180.8, 395.13, -233.8, -90], { words: /line/i, free: true, him: { level: 17 }, then: async (M, A) => { await M.secs(1); for (const e of document.querySelectorAll('.menu button, .menu [tabindex]')) if (/begin|start|fly|take/i.test(e.textContent)) { e.click(); break; } await M.secs(6); } }), 'His kite with its red tail hangs in the dusk beside a tower, the other man\'s line runs across it, and the moment has come to pull.', 'The cliff of the kite makers.', 'One steers over the other\'s line and pulls. Three flyers, each better than the last.');
F('race', 'Through the hoops', at('kite-roofs/top', { look: 315, secs: 1.5 }), 'A hoop as high as two men, hung with red lanterns: the first gate of a race over the roofs.', 'Kite Roofs, under the wind engines.', 'By hook and under the umbrella against the clock: bronze, silver, gold.');
F('bowls', 'Bowls for the train', async (M, A) => { MS.him(A, { level: 3 }); await MS.sits(M, A, 'kitchen-line/station', /Bowls for the train/, /bowls/i); M.camFree(); await M.secs(3); }, 'He stands at the rope by the cooks\' table with a tray of rice, and the windows of the train wait above.', 'The cooks\' roofs of Kitchen Line, under the ring railway.', 'One lets go before it is there: soup stops soon, buns fly.');
F('rivets', 'The bad rivet', at([-57.6, 7.3, -30, 90], { words: /rivet/i, free: true, him: { level: 12 }, secs: 2 }), 'Before a board of old switches he taps along a row of rivets, listens for the loose ones, and marks three.', 'First Station, under the river.', 'One hears it, and whoever plays without sound sees it shiver.');
F('sorting', 'Letters for upstairs', at('letter-walk/letters', { words: /Sort/i, free: true, him: { level: 17 }, secs: 2.5 }), 'The letter office behind its counter: a wall of boxes, sacks of post, and a clerk whose letters he may sort against the clock.', 'Letter Walk, in the New Tower.', 'Against the clock, and the drawings are others each time.');
F('breaths', 'Twelve breaths', at('white-wards/bag', { words: /bag/i, free: true, him: { level: 14 }, secs: 2.5 }), 'A ring closes in the click of the street, and when it shuts he presses the bag: twelve breaths for the bed in front of him.', 'The White Wards.', 'One hears that click all through the district, and here one learns what it is.');

// ---- work and finds
F('viewpoint', 'Looking out', at('mill-roofs/city', { look: 260, words: /Look out/i, free: true, him: { level: 16 }, secs: 2 }), 'A telescope and a shaft of light mark the lookout, and behind the rail stands the whole lit city over the bay.', 'The Mill Roofs, 454 m up.', 'There are viewpoints in every district, and each shows him what lies round it.');

// ---- what happens by itself
F('paper-dragon', 'The paper dragon', async (M, A) => {
  await A.go([13.6, 250.05, 108, 200], M); STAGE.dragon.t = 105; await M.secs(4); const p = STAGE.dragon.head.pos; M.cam({ pos: [p.x + 4.2, 251.9, p.z - 0.6], at: [p.x - 0.6, 252, p.z], fov: 58, l: { pos: [p.x + 5, 251.5, p.z - 2.6], fov: 52 }, p: { pos: [p.x + 6.4, 251.4, p.z - 3.3], at: [p.x - 0.2, 252.1, p.z], fov: 66 } }); await M.frames(3); await MS.still(M, 0.1);
}, 'A dragon of lit paper goes through the square on its poles after a shining pearl, and people on the benches turn to look.', 'Dragon Gate Square.', 'The gate has its name from it. The people carry it for themselves, not for him.', { holds: true });
F('rain', 'Rain', async (M, A) => { await MS.behind(M, A, 'west-market/stop', { pitch: -6, zoom: 1.3 }); await M.secs(1); }, 'Rain on West Market: the paving shines, the drops stand in the lamplight, and the traders stay under their awnings.', 'West Market.', 'It comes over the open streets for two minutes, and the stone shines for a while after it.', { weather: 'rain' });
F('bench', 'Sitting down', at('rain-garden/listen', { look: 315, words: /Sit/i, free: true, him: { level: 16 }, secs: 2.5 }), 'He sits on a bench among the stone jars and listens to the drops.', 'The rain garden under the Tea Terraces.', 'There are such benches all over the city, and nothing comes of them.');

// ---- the rest of it
F('iron-flower', 'The iron flower', async (M, A) => {
  await A.go([-162.2, 64.05, 228.4, 220], M, { most: 60 }); M.cam({ pos: [-165.6, 64.9, 233], at: [-161, 67.1, 225.4], fov: 60, p: { fov: 74 } }); const f = await STAGE.flower(M); await M.secs(1); f.next(1.2); await MS.still(M, 2.6);
}, 'Melted iron thrown over the yard comes down as sparks round him, between the brick houses and the iron stair.', 'The yard under the iron stair, in the Foundry.', 'Whoever brings the founders old pans sees it five times in a row.', { holds: true });
F('dive', 'Head first', async (M, A) => {
  M.cam({ yaw: A.deg(245), pitch: -0.5, zoom: 1.2, p: { zoom: 1.1 } }); await A.go([-52, 264, 62, 180], M, { flies: true, still: 25 }); A.stay(null); A.g.hero.fly(false); STAGE.drop('dive', 8); await MS.still(M, 1.75); M.note('he is ' + A.g.hero.st);
}, 'He falls head first between the towers, with the lit streets far under him.', 'The western gorge, from the height of the start square.', 'It is the quickest way down, and the umbrella opens at the end of it.', { holds: true });
F('wall-run', 'Up the wall', async (M, A) => {
  await MS.behind(M, A, 'west-market/stop', { look: 180, pitch: 0, zoom: 1.4 }); MS.steer(A, 0, 1); A.press('sprint', true); await M.until(() => Math.hypot(A.g.hero.vel.x, A.g.hero.vel.z) < 0.6 && A.g.hero.st !== 'idle', 150); await M.frames(4);
  A.press('jump', true); await M.until(() => A.g.hero.st === 'wallrun', 90); if (A.g.hero.st !== 'wallrun') M.note('he does not run: ' + A.g.hero.st); const h = A.g.hero.pos, yaw = A.g.hero.facing ?? Math.PI, bx = -Math.sin(yaw), bz = -Math.cos(yaw); M.cam({ pos: [h.x + bx * 4.6 + bz * 2.6, h.y + 0.6, h.z + bz * 4.6 - bx * 2.6], at: [h.x, h.y + 1.9, h.z], fov: 58, p: { fov: 74 } }); await MS.still(M, 0.25);
}, 'He runs up a house front past balconies, plants and washing, with the lamps of the market beside him.', 'West Market.', 'Up a wall, or along it: with the hook and the umbrella it makes a way of every house.', { holds: true });
F('find', 'Something hidden', at('chess-yard/find 1', { look: 200, lens: { zoom: 1.6, pitch: -34, side: -1, p: { side: -0.5 } }, him: { level: 8 }, secs: 6 }), 'A shaft of light and a gold ring stand on a satchel that somebody left behind the benches, and the word is Open.', 'Behind the benches of the Chess Yard.', 'A lookout shows the hidden things round it on the map: getting there is his affair.');
