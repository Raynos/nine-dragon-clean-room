// The clip list for docs/media/clips: same shape as shots.js plus secs, act(M, A) (runs while
// recording, two simulation frames per video frame at 30 fps) and poster. shots.js is loaded
// first in the same scope, so MS, HS, CS, FS and BOSS come from there.
//
// Clips let the game's own camera follow (M.camFree) unless they hold one. Everything runs on
// the stepped clock, the game's own setTimeout timers included (the adapter moves them onto it).

/** a clip: `setup` stages, `act` runs on camera; cap [what, where, why] */
const CL = (name, title, secs, setup, act, cap, o = {}) => ({
  id: 'clips/' + name, title, secs, views: o.views ?? ['p'], poster: o.poster, keep: o.keep ?? true, weather: o.weather,
  async setup(M, A) { await setup(M, A); },
  act,
  what: cap[0], where: cap[1], why: cap[2],
});
/** `n` rounds of a three-hit combo then a dodge */
const combo = (n) => async (M, A) => {
  for (let i = 0; i < n; i++) { await HS.swing(M, A, 3, 12); await A.tap('dodge', M, 2); await M.secs(0.35); }
};

const MEDIA_CLIPS = [
  // ---------------------------------------------------------------- the streets
  CL('square-walk', 'A walk across Nine Dragon Square', 8, async (M, A) => {
    A.clear(); A.story('mq02_rats'); A.natural(true);
    await A.go(5, -14, 132, Math.PI * 0.9);
    M.camFree();
    await M.secs(1.5);
  }, async (M, A) => { A.stick({ x: 0, y: 1 }); await M.secs(8); A.stick(null); },
  ['Eight seconds walking north across Nine Dragon Square in the drizzle: lantern lines overhead, the wet stone throwing back their light, the ward\'s towers and the Throat\'s railing ahead, the game\'s camera following.', 'Nine Dragon Square, level 5, walking north toward the Throat.', 'The first street a new game shows (SPAWN in src/core/constants.ts).']),
  CL('market-in-the-rain', 'Through the Lantern Market in a downpour', 8, async (M, A) => {
    A.clear(); A.story('mq05_red_pole'); A.natural(true);
    await A.go(4, 0, -58, Math.PI);
    M.camFree();
    await M.secs(1.5);
  }, async (M, A) => { A.stick({ x: 0, y: 1 }); await M.secs(8); A.stick(null); },
  ['Running up the Lantern Market in a downpour, under rows of red lanterns and past the stalls, the banner 燈籠夜市 LANTERN MARKET coming up as the area is found.', 'The Lantern Market, level 4, running north up the market street from (0, -58).', '"Weather with weight" (ZONE-DESCRIPTION.md); the downpour is one of the Weather kinds (src/core/weather.ts).'], { weather: 'downpour' }),
  // ---------------------------------------------------------------- getting around
  CL('grapple-up', 'Grappling up the square', 7, async (M, A) => {
    A.clear(); A.story('mq04_market');
    await A.go(5, -20, 130, Math.PI);
    M.cam({ yaw: 0, pitch: 0.28, zoom: 1.2 });
    await M.secs(1);
  }, async (M, A) => {
    for (let i = 0; i < 3; i++) { await A.tap('grapple', M, 2); await M.secs(1.6); }
    await M.secs(2);
  }, ['Three grapple zips off the square: up toward the canopy, across to the Wishing Banyan (its banner 許願樹 comes up) and on, the cable flashing out each time.', 'Nine Dragon Square, level 5, from the stone up toward the canopy and the Wishing Banyan.', '"The wrist grapple: hook any sign, mast or balcony" (ZONE-DESCRIPTION.md); Player.startZip in src/actors/player.ts.']),
  CL('glide-over-the-throat', 'The umbrella glide over the Throat', 7, async (M, A) => {
    const yaw = MS.ang(-30, -30, 30, 10);
    const p = await FS.air(M, A, 6, -30, -30, yaw, 22, 'mq09_dive');
    p.startGlide();
    M.cam({ yaw: yaw + Math.PI + 0.4, pitch: -0.12, zoom: 1.3 });
  }, async (M, A) => { A.stick({ x: 0, y: 1 }); await M.secs(7); A.stick(null); },
  ['The red umbrella opens off the Leap and the Courier drifts down over the terraces\' red railings and roofs toward the Throat\'s far side.', 'Off the Leap on the Teahouse Terraces, level 6 (-30, -30), out over the Throat.', '"The umbrella glide: open it to drift down" (ZONE-DESCRIPTION.md); Player.tickGlide.']),
  CL('freefall', 'The freefall: diving down the Throat', 6, async (M, A) => {
    const p = await FS.air(M, A, 8, 8, 8, 0, 6, 'mq09_dive');
    p.teleport(8, A.floorY(8) - 4, 8, 0);
    p.startDive();
    M.cam({ yaw: Math.PI, pitch: -0.9, zoom: 1.4 });
  }, async (M) => { await M.secs(6); },
  ['A head-first dive down the Throat: level after level streams past, Taiping Ward\'s banner 太平坊 on the way down, until the Courier lands on a bridge in the Lantern Market under its 夜市 banner.', 'The Dragon\'s Throat from under the Cloud Pavilions (8) down to a bridge in the Lantern Market (4).', '"The freefall: dive a well through level after level" (ZONE-DESCRIPTION.md). Each level is built as the hero falls into it (Game.update, level streaming by altitude); its yields run on the stepped clock here.']),
  CL('monorail', 'The monorail into Southern Cross', 9, async (M, A) => {
    A.clear(); A.story('mq12_monorail');
    await A.goTo('station_south', 6, 5, -Math.PI / 2);
    FS.train(A, -110);
    const f = A.floorY(7) + 14;
    M.cam({ pos: [16, f + 4, 104], at: [-12, f + 1.5, 92], fov: 70 });
    await M.secs(0.3);
  }, async (M) => { await M.secs(9); },
  ['The monorail running in along the loop and braking into Southern Cross, Conductor Pang waiting on the lit deck.', 'Southern Cross Station, level 7, on the deck.', 'The Rail City monorail loop (RAIL and RAIL_STATIONS in src/world/rail.ts; Train in src/core/rides.ts).']),
  CL('monorail-roof', 'Riding the monorail\'s roof', 8, async (M, A) => {
    A.clear(); A.story('mq12_monorail');
    await A.go(7, 0, 92, Math.PI / 2, { dy: 14 });
    const t = FS.train(A, -120);
    await M.frames(4);
    const v = new A.g.player.pos.constructor();
    t.roofPoint(1, 0, 0, v);
    A.g.player.teleport(v.x, v.y + 0.1, v.z, Math.PI / 2);
    M.camFree();
    await M.secs(0.5);
  }, async (M) => { await M.secs(8); },
  ['Riding the middle car\'s roof into Southern Cross, its neon trim under the Courier\'s feet, the station\'s banner 南十字站 up and Rail City\'s towers sliding past.', 'On the middle car\'s roof, level 7, along the loop.', '"Ride it, or fight on its roof" (ZONE-DESCRIPTION.md); the roof is a moving physics platform (Train in src/core/rides.ts).']),
  CL('cable-car', 'The cable car down the Throat', 10, async (M, A) => {
    A.clear(); A.story('mq06_terraces');
    await A.go(6, 2, 40.6, Math.PI);
    M.cam({ yaw: 0.9, pitch: -0.1, zoom: 1.6 });
    await M.secs(0.5);
  }, async (M, A) => { A.g.rides.cable.board(0); await M.secs(10); },
  ['The cable car from the Teahouse Terraces down through the Throat: Taiping Ward\'s banner 太平坊 as it passes level 5, then the Lantern Market\'s 夜市 as it arrives.', 'From the Teahouse Terraces rim (6) into the Throat toward the Lantern Market (4).', 'CABLE in src/world/rail.ts; CableCar in src/core/rides.ts.']),
  CL('crown-lift', 'Up the vein to the Dragon Crown', 8, async (M, A) => {
    A.clear(); A.story('mq22_nine_coils');
    await A.go(9, 10.9, -4, Math.PI);
    M.cam({ yaw: 0.6, pitch: 0.15, zoom: 1.5 });
    await M.secs(0.5);
  }, async (M, A) => { A.g.rides.lift.board(); await M.secs(8); },
  ['The lift\'s violet disc carrying the Courier up the vein to the Dragon Crown, sparks falling, the banner 龍冠臺 DRAGON CROWN at the top.', 'The pagoda hub, level 9, up to the Dragon Crown 34 m above.', 'The last climb before the final boss (Lift in src/core/rides.ts).']),
  CL('dragon-line', 'Taking the Dragon Line', 6, async (M, A) => {
    A.clear(); A.story('mq14_foundry');
    const d = A.at('dock_5');
    await A.go(5, d.x + 2.5, d.z + 2.5, MS.ang(d.x + 2.5, d.z + 2.5, d.x, d.z));
    M.cam({ pos: [d.x + 9, d.y + 5, d.z + 9], at: [d.x, d.y + 2, d.z], fov: 62 });
    await M.secs(0.6);
  }, async (M, A) => {
    await M.secs(0.8); A.g.travel(2); await M.secs(1.2);
    const f = A.g.player.facing;
    M.cam({ yaw: f + Math.PI + 0.5, pitch: -0.35, zoom: 1.6 });
    await M.secs(4);
  },
  ['Weak: the Dragon Line called at the level 5 dock: the green burst, the fade, and the arrival at the Rust Foundry under its banner 鏽爐; at the arrival a stall\'s awning stands between the camera and the Courier.', 'From the level 5 dock (38, -38) to the Rust Foundry\'s (level 2).', '"The Dragon Line: fast travel between the levels you have found" (ZONE-DESCRIPTION.md); Game.travel. Its fade timer runs on the stepped clock here.']),
  // ---------------------------------------------------------------- fights
  CL('jian-fight', 'A street fight with the jian', 8, async (M, A) => {
    await CS.fight(M, A, 5, ['rat_tough', 'rat_shiv', 'rat_tough', 'sweeper_bot'], { r: 5, wait: 0.3 });
    M.camFree();
  }, combo(4),
  ['Four rounds of jian combos and dodges through Rat Gang thugs and a sweeper: blade arcs, damage numbers, the loot feed counting kills.', 'Taiping Ward, level 5 (0, 112), against Rat Gang thugs and a sweeper.', '"Every swing ... is juicy, with real weight" (README.md, The bar); the jian\'s combo is in src/actors/player.ts.']),
  CL('guandao-fight', 'The guandao against the foundry\'s welders', 8, async (M, A) => {
    await CS.fight(M, A, 2, ['rust_welder', 'scrap_mech', 'rust_welder'], { melee: 'guandao', r: 4.5, wait: 0.3 });
    M.camFree();
  }, async (M, A) => { await combo(2)(M, A); await A.tap('heavy', M, 3); await M.secs(1.5); },
  ['Weak: guandao sweeps and the hook against welders and a mech; the welders\' torch flames flare white over much of the frame, and the fight drifts by the Dragon Line dock.', 'The Rust Foundry, level 2 (40, -40).', 'The guandao hits a wide arc and its skill hooks (src/game/data/weapons.ts; src/actors/player.ts).']),
  CL('crossbow', 'First person with the crossbow', 7, async (M, A) => {
    await CS.fight(M, A, 8, ['porcelain_guard', 'glaze_lancer', 'porcelain_guard'], { ranged: 'crossbow', draw: 'ranged', r: 12, spread: 0.2, turn: 0, pitch: 0, wait: 0.3 });
    M.cam({ yaw: Math.PI + Math.PI, pitch: 0 });
  }, async (M, A) => {
    A.hold('aim', true); await M.secs(0.6);
    A.hold('fire', true); await M.secs(2); A.hold('fire', false);
    await M.secs(0.8); await A.tap('fire', M, 2); await M.secs(3.4); A.hold('aim', false);
  }, ['First person: aim down the crossbow, a ten-bolt volley that drops the porcelain guards, then a reload.', 'The Jade Garden, level 8 (0, 142), against porcelain guards.', '"With a ranged weapon in hand the game goes first person, like PUBG Mobile" (README.md, Camera); src/combat/gun.ts.']),
  CL('fireworks', 'The firework launcher in the market', 7, async (M, A) => {
    await CS.fight(M, A, 4, ['market_tough', 'market_tough', 'market_tough', 'visor_gunner'], { ranged: 'firework', draw: 'ranged', r: 14, spread: 0.16, turn: 0, pitch: 0, wait: 0.3 });
  }, async (M, A) => { for (let i = 0; i < 4; i++) { await A.tap('fire', M, 2); await M.secs(1.2); } await M.secs(1.8); },
  ['Four rockets from the firework launcher down the market street at the toughs under the 夜市 arch.', 'The Lantern Market, level 4 (0, -62).', '"Rockets weave down a crowded alley, then burst in gold and cinnabar" (ZONE-DESCRIPTION.md).']),
  CL('boss-drowned-general', 'The Drowned General', 9, async (M, A) => {
    await BOSS.drowned(M, A);
  }, async (M, A) => {
    await M.secs(3);
    for (let i = 0; i < 6; i++) { BOSS.face(M, A); await HS.swing(M, A, 3, 12); await A.tap('dodge', M, 2); await M.secs(0.2); }
  }, ['The Drowned General\'s entrance card, then the fight: the General crossing his hall to the Courier, jian combos and dodges, his bar dropping.', 'The Drowned General\'s hall in the drowned fort, level 1 (-98, -148).', 'The first mini dungeon\'s boss: its entrance card and its bar (DEFS in src/core/dungeons.ts).']),
  CL('dragon', 'The Dragon of Nine Coils rises', 10, async (M, A) => {
    await BOSS.dragon(M, A);
  }, async (M, A) => {
    for (let i = 0; i < 300; i++) { BOSS.face(M, A, { pitch: 0.3, zoom: 1.7 }); await M.frames(2); }
  }, ['The Dragon of Nine Coils rising out of the Throat onto the Crown in the typhoon, its card 九龍 DRAGON OF NINE COILS, "Cut it apart", as it coils past the Courier.', 'The Dragon Crown, level 9, in the typhoon.', 'The final boss rises out of the Throat and circles the ring once before it fights (mq22_nine_coils; the \'rise\' mode in src/core/dragon.ts).'], { views: ['p', 'l'] }),
  // ---------------------------------------------------------------- the world's life
  CL('blackout', 'The blackout kills the neon', 7, async (M, A) => {
    A.clear(); A.story('mq11_ossuary'); A.god(true);
    await A.go(3, 0, 124, Math.PI);
    M.cam({ yaw: 0, pitch: 0.1, zoom: 1.4 });
    await M.secs(0.5);
  }, async (M, A) => { await M.secs(1); A.g.startHappening('blackout'); await M.secs(6); },
  ['The Blackout falling on Paper Offering Street: the street lamps die, the card 停電 BLACKOUT, "Every sign on the level dies at once", and the jiangshi coming in out of the dark.', 'Paper Offering Street, level 3.', '"A blackout that kills the neon" (ZONE-DESCRIPTION.md, Quests; blackout in src/game/data/happenings.ts).']),
  CL('typhoon', 'The typhoon on the Crown', 7, async (M, A) => {
    A.clear(); A.story('mq21_pagoda'); A.god(true);
    await A.go(9, -90, 104, Math.PI);
    await A.weather('typhoon');
    M.camFree();
    await M.secs(0.5);
  }, async (M, A) => { A.stick({ x: 0, y: 1 }); await M.secs(7); A.stick(null); },
  ['Walking north through the Antenna Forest in the typhoon, rain driven sideways, the banner 天線林 ANTENNA FOREST as the area is found.', 'The Antenna Forest, level 9, walking north into the storm.', '"Typhoons that take your glide" (ZONE-DESCRIPTION.md); Weather\'s typhoon (src/core/weather.ts).']),
  CL('conversation', 'A conversation with Granny Mei', 7, async (M, A) => {
    A.clear(); A.story('mq01_courier');
    await HS.talk(M, A, 5, 'granny_mei', { x: -40, z: 96, secs: 0.1 });
  }, async (M) => { await M.secs(7); },
  ['Granny Mei at her teahouse: the camera closes in on her, her line types out ("Is that my seal? Give it here...") and the choice comes up.', 'Granny Mei at the Jade Rabbit Teahouse, level 5.', 'Conversations frame the speaker and type their lines out with a blip per letter group (src/ui/dialogue.ts).']),
];
