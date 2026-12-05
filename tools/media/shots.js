// The still shot list for docs/media (see shoot.mjs and readme.mjs). Staged
// through adapter.js; the conventions (axes, yaws, camera holds) are written
// at its top. Captions: what is in the frame, where it is, and why.

/** the story stage a player is at on each level (the main quest that brings them there) */
const STAGE = { 1: 'mq19_fort', 2: 'mq15_furnace', 3: 'mq11_ossuary', 4: 'mq05_red_pole', 5: 'mq02_rats', 6: 'mq07_opera', 7: 'mq12_monorail', 8: 'mq17_porcelain', 9: 'mq21_pagoda' };
const LEVEL_NAME = { 1: 'The Sump', 2: 'Rust Foundry', 3: 'Ghost Alleys', 4: 'Lantern Market', 5: 'Taiping Ward', 6: 'Teahouse Terraces', 7: 'Rail City', 8: 'Cloud Pavilions', 9: 'The Crown' };

/**
 * staging helpers shared by shots.js and clips.js. Every still is shot in
 * portrait, landscape and desktop; any helper option may be overridden for
 * one view under p, l or d (resolved by M.lens), e.g.
 * { pitch: 0.1, l: { pitch: -0.1 }, d: { pitch: -0.1 } }.
 */
const MS = {
  /** facing from (x, z) toward (tx, tz) */
  ang(x, z, tx, tz) { return Math.atan2(tx - x, tz - z); },
  /**
   * The hero on `level` at (x, z), facing (tx, tz), the game's camera behind.
   * o: stand ([x, z] in place of x, z, say for one view), story (main quest id),
   * dy (height of the deck above the floor), pitch,
   * zoom, turn (camera yaw offset), secs, keepFoes, natural.
   */
  async stand(M, A, level, x, z, tx, tz, o = {}) {
    o = M.lens(o);
    if (o.stand) [x, z] = o.stand;
    if (!o.keepFoes) A.clear();
    A.story(o.story ?? STAGE[level]);
    if (o.natural) A.natural(true);
    const yaw = MS.ang(x, z, tx, tz);
    await A.go(level, x, z, yaw, { dy: o.dy ?? 0, from: o.from });
    if (o.weather) await A.weather(o.weather);
    M.cam({ yaw: yaw + Math.PI + (o.turn ?? 0), pitch: o.pitch ?? -0.06, zoom: o.zoom ?? 1.3, fov: o.fov });
    await M.secs(o.secs ?? 1.5);
    A.hideClutter();
  },
  /** the hero at named place `id` offset (dx, dz), facing the place (or o.face), camera behind */
  async spot(M, A, id, dx, dz, o = {}) {
    o = M.lens(o);
    const p = PLACE[id];
    const tx = o.at ? o.at[0] : p.x, tz = o.at ? o.at[1] : p.z;
    await MS.stand(M, A, p.level, p.x + dx, p.z + dz, tx, tz, { dy: p.dy, ...o });
  },
  /**
   * A fixed lens on `level` from pos to at (world points; y given as height
   * above that level's floor), the hero standing at o.hero [x, z] facing o.face.
   */
  async lens(M, A, level, pos, at, o = {}) {
    o = M.lens(o); pos = o.pos ?? pos; at = o.at ?? at;
    if (!o.keepFoes) A.clear();
    A.story(o.story ?? STAGE[level]);
    const h = o.hero ?? [at[0], at[2]];
    await A.go(level, h[0], h[1], o.face ?? MS.ang(h[0], h[1], pos[0], pos[2]), { dy: o.dy ?? 0 });
    if (o.weather) await A.weather(o.weather);
    const f = A.floorY(level);
    M.cam({ pos: [pos[0], pos[1] + f, pos[2]], at: [at[0], at[1] + f, at[2]], fov: o.fov });
    await M.secs(o.secs ?? 1.5);
    A.hideClutter();
  },
};

/** the named places (src/game/data/places.ts): level, x, z, and dy for a raised deck */
const PLACE = {
  square: { level: 5, x: 0, z: 92 }, bounty_wall: { level: 5, x: 38, z: 96 }, teahouse: { level: 5, x: -49, z: 89 }, shrine: { level: 5, x: 48, z: 77 },
  wishing_tree: { level: 5, x: -22, z: 92 }, heart_pavilion: { level: 5, x: 0, z: 0 }, gate_south: { level: 5, x: 0, z: 229 }, bonesetter: { level: 5, x: -120, z: 60 },
  rat_alley: { level: 5, x: 120, z: -60 }, pawnshop: { level: 5, x: 70, z: 150 }, sweeper_yard: { level: 5, x: -110, z: -110 },
  market_cross: { level: 4, x: 0, z: -95 }, mahjong: { level: 4, x: -80, z: 86 }, cricket_pit: { level: 4, x: 140, z: 70 }, noodle: { level: 4, x: -46, z: -22 },
  red_pole_den: { level: 4, x: -195, z: 101 }, fortune: { level: 4, x: 40, z: 150 }, cablecar_4: { level: 4, x: -46, z: -7 }, dock_4: { level: 4, x: 38, z: -38 },
  opera: { level: 6, x: 0, z: -110 }, bird_garden: { level: 6, x: -140, z: 60 }, cablecar_6: { level: 6, x: 4, z: 48 }, cloud_mist: { level: 6, x: 110, z: -40 },
  calligrapher: { level: 6, x: -60, z: -150 }, throat_leap: { level: 6, x: -31, z: -31 }, visor_roost: { level: 6, x: 180, z: -170, dy: 16 },
  paper_street: { level: 3, x: 0, z: 100 }, coffin_row: { level: 3, x: -110, z: -40 }, priest: { level: 3, x: 74, z: -72 }, black_clinic: { level: 3, x: 150, z: 64 },
  ossuary: { level: 3, x: -170, z: 80 }, ink_pool: { level: 3, x: -146, z: -124 },
  station_south: { level: 7, x: 0, z: 97.5, dy: 14 }, station_north: { level: 7, x: 0, z: -97.5, dy: 14 }, needle_tower: { level: 7, x: 92, z: -92, dy: 14 },
  depot: { level: 7, x: -160, z: 152 }, signal_tower: { level: 7, x: 170, z: -56 }, iron_rail_hq: { level: 7, x: 62, z: -166 },
  great_furnace: { level: 2, x: -106, z: -60 }, pump_hall: { level: 2, x: 120, z: 76 }, scrapyard: { level: 2, x: -60, z: 150 }, smith: { level: 2, x: 40, z: -60 },
  coolant_canal: { level: 2, x: 150, z: -40 }, slag_pit: { level: 2, x: -180, z: -170 },
  jade_garden: { level: 8, x: 0, z: 116 }, glass_teahouse: { level: 8, x: -100, z: 48 }, observatory: { level: 8, x: 114, z: -112 }, barracks: { level: 8, x: -170, z: -40 },
  archive: { level: 8, x: 150, z: 60 }, pagoda_root: { level: 8, x: 0, z: 46 },
  sump_dock: { level: 1, x: 0, z: 70 }, ferryman: { level: 1, x: 30, z: 62 }, fort_gate: { level: 1, x: -58, z: -133 }, fort_breach: { level: 1, x: -207, z: -133 },
  gangway: { level: 1, x: 112, z: 112 }, shanty: { level: 1, x: 140, z: -42 }, drowned_shrine: { level: 1, x: -152, z: 142 },
  crown_landing: { level: 9, x: 134, z: 110 }, antenna_forest: { level: 9, x: -100, z: 80 }, storm_temple: { level: 9, x: 110, z: -100 }, pagoda_roof: { level: 9, x: 0, z: 7 },
  typhoon_vista: { level: 9, x: -200, z: -200 }, dragon_crown: { level: 9, x: 0, z: 0, dy: 34 },
};

const MEDIA_SECTIONS = {
  zone: ['The zone, level by level', 'Every level of the Stack, from the black water of the Sump (level 1) to the Crown (level 9), in portrait, landscape and desktop with each layout\'s HUD on. The light is blue hour always (ZONE-DESCRIPTION.md, Look), so the levels change by their own palettes, the rain (drizzle by default; dry, downpour and the typhoon where a title says so) and the blackout happening instead of a clock. Coordinates are game metres: x west to east, z north to south, y up from the black water; level L\'s floor is at 6 + (L - 1) x 54 (src/core/constants.ts). The HUD\'s level and quest are the ones a player holds when they first reach that level.'],
  golden: ['Golden frames', 'Fixed lenses, HUD off, that every look change is measured against, each in portrait, landscape and desktop. The game has no painted targets and no day cycle, so this is the "now" column only: one lens per level and per set piece, all at blue hour in the default drizzle unless the title says otherwise.'],
  hud: ['The HUD', 'The HUD in its contexts and every panel, in portrait and landscape (touch) and desktop (mouse and keyboard). Layouts are src/ui/hud.ts, hud.css, menus.ts and dialogue.ts.'],
  combat: ['Combat', 'Melee, ranged, the grapple, enemies of every band, rares, elites and bosses, staged with the hero kept alive (health never below 85%), natural spawns off and the camera held. Each in portrait, landscape and desktop.'],
  features: ['Features', 'One showcase per system: getting around, the rides, the story, the world\'s life and the RPG.'],
  clips: ['Clips', 'Short gameplay videos, each 10 s or less, H.264 at 30 fps with no sound, frame-stepped on a fixed clock: the game is frozen, stepped two 60 Hz frames, and captured, for every video frame.'],
};

/** a zone still: cap is [what, where, why] */
const Z = (name, title, setup, cap, o = {}) => ({
  id: 'zone/' + name, title, weather: o.weather, async setup(M, A) { await setup(M, A); },
  what: cap[0], where: cap[1], why: cap[2],
});

const MEDIA_SHOTS = [
  // ============================================================ zone: level 5, Taiping Ward (street level)
  Z('square', 'Nine Dragon Square', (M, A) => MS.spot(M, A, 'square', 0, 26, { pitch: 0.02, zoom: 1.4 }),
    ['The Courier on the pale stone of Nine Dragon Square, the lantern canopy\'s rim overhead, red lanterns strung across and the ward\'s lit towers beyond, in drizzle.', 'Nine Dragon Square, level 5 (0, 92); a new game starts here.', '"You start on a peaceful square at street level" (ZONE-DESCRIPTION.md, In the zone); SPAWN in src/core/constants.ts.']),
  Z('square-canopy', 'The square under its lantern canopy', (M, A) => MS.spot(M, A, 'square', 14, 4, { at: [-10, 70], pitch: 0.22, zoom: 1.1 }),
    ['Looking up from the square: the canopy ring floats over the street, neon shopfronts and lanterns under it, the rain catching their light on the stone.', 'Nine Dragon Square, level 5, looking north-west under the canopy.', 'Each level "feels like the ground: a real street, a sky screen overhead" (ZONE-DESCRIPTION.md, Shape).']),
  Z('teahouse', 'The Jade Rabbit Teahouse', (M, A) => MS.spot(M, A, 'teahouse', 14, 8, { zoom: 1.2 }),
    ['The Jade Rabbit Teahouse\'s two lit storeys of lattice windows and red lanterns, Granny Mei\'s name plate over the door.', 'Jade Rabbit Teahouse, west side of the square, level 5 (-49, 89). Granny Mei keeps it.', 'Life on every level: teahouses (ZONE-DESCRIPTION.md); the first main quest ends here (mq01_courier in src/game/data/quests.ts).']),
  Z('wishing-tree', 'The Wishing Banyan', (M, A) => MS.spot(M, A, 'wishing_tree', 6, 12, { pitch: 0.12 }),
    ['The Wishing Banyan\'s dark crown over a bench, a grapple marker on its trunk, the full moon of the sky screen behind it and Little Pearl at its foot.', 'The Wishing Banyan, level 5 (-22, 92).', 'A small landmark with a side quest (sq_wishing_ribbon, src/game/data/quests.ts).']),
  Z('heart-pavilion', 'The Heart Pavilion over the Dragon\'s Throat', (M, A) => MS.stand(M, A, 5, 0, 36, 0, 0, { pitch: 0.0, zoom: 1.3 }),
    ['The red-railed south bridge running out over the Throat to the Heart Pavilion, its tiered roof and gold finial lit at the centre of the city.', 'The south bridge to the Heart Pavilion, level 5 (0, 36) looking north to (0, 0).', 'The wells: "great shafts drop through every level, crossed by bridges" (ZONE-DESCRIPTION.md); THROAT_BRIDGES in src/core/constants.ts.']),
  Z('south-gate', 'The South Gate and the road out', (M, A) => MS.spot(M, A, 'gate_south', 0, -22, { pitch: 0.04 }),
    ['The South Gate\'s lit arch and its 九龍疊城 neon sign at the end of the avenue, the cube\'s wall of windows above it.', 'The South Gate, level 5 (0, 229), facing south off the cube.', '"Four streets enter at the middle of the cube\'s four sides, halfway up" (ZONE-DESCRIPTION.md, Shape).']),
  Z('rat-alley', 'Rat Alley', (M, A) => MS.spot(M, A, 'rat_alley', 10, 10, { pitch: -0.1, zoom: 1.4 }),
    ['Rat Alley: a narrow lane of pale tenements, a pink-lit shop and a lantern bracket on the wall, a Courier\'s width between the walls.', 'Rat Alley, level 5, from 14 m south-east of (120, -60), looking up the lane.', 'The level 1-3 band\'s turf (LEVELS in src/core/constants.ts; spawns in src/game/data/spawns.ts).']),

  // ============================================================ level 4, Lantern Market
  Z('lantern-market', 'The Lantern Market', (M, A) => MS.spot(M, A, 'market_cross', 0, 24, { pitch: 0.16, zoom: 1.2 }),
    ['Rows of red and gold lanterns hung across the market street on wires, the 夜市 neon arch and a stall\'s awning on the right.', 'The Lantern Market, level 4 (0, -95), looking north up the market street.', 'Night markets on every level (ZONE-DESCRIPTION.md, In the zone); "The night market that never closes" (LEVELS, src/core/constants.ts).']),
  Z('lantern-market-downpour', 'The Lantern Market in a downpour', (M, A) => MS.spot(M, A, 'market_cross', 4, 6, { at: [0, -130], pitch: 0.1, zoom: 1.2, weather: 'downpour' }),
    ['The same market in a downpour: heavier rain streaks, the lanterns blurred, Lantern-maker Yee at his stall with a Talk prompt up.', 'The Lantern Market, level 4 (4, -89), facing north, in a downpour.', '"Weather with weight: drizzle..." (ZONE-DESCRIPTION.md); the downpour is one of the Weather kinds in src/core/weather.ts.'], { weather: 'downpour' }),
  Z('mahjong', 'The Thirteen Orphans mahjong parlour', (M, A) => MS.spot(M, A, 'mahjong', 10, 14),
    ['The Thirteen Orphans Parlour, a two-storey red and lattice hall with a lit door, wires cutting across the sky above it.', 'Thirteen Orphans Parlour, level 4 (-80, 86).', 'Mahjong parlours are on the brief\'s list of life on every level (ZONE-DESCRIPTION.md).']),
  Z('cricket-pit', 'The Cricket Pit', (M, A) => MS.spot(M, A, 'cricket_pit', -8, 18, { pitch: -0.18, zoom: 1.4 }),
    ['The Cricket Pit\'s low ring wall in the middle of the street, neon signs and the lantern lines stacked up the buildings behind.', 'The Cricket Pit, level 4 (140, 70).', 'A sunken arena for the pit fights side quest (sq_cricket, src/game/data/quests.ts).']),
  Z('noodle-stall', 'Auntie Seven\'s noodle stall on the Throat rim', (M, A) => MS.spot(M, A, 'noodle', -6, 14),
    ['Auntie Seven\'s noodle stall: a two-storey lattice shophouse with stools out front, her name tag over the counter.', 'Auntie Seven\'s Noodles, level 4 (-46, -22), by the Throat rim.', 'A shop and a quest giver (shop_noodle in src/game/data/shops.ts; auntie_seven in npcs.ts).']),

  // ============================================================ level 6, Teahouse Terraces
  Z('opera-stage', 'The Opera Stage', (M, A) => MS.spot(M, A, 'opera', 0, 22, { pitch: 0.06, zoom: 1.3 }),
    ['The Opera Stage: a red and gold proscenium with a neon title board, Madam Plum\'s tag at its left wing.', 'The Opera Stage, level 6 (0, -110).', 'A set-piece fight is staged on it (mq07_opera, src/game/data/quests.ts).']),
  Z('songbird-garden', 'The Songbird Garden', (M, A) => MS.spot(M, A, 'bird_garden', 10, 14),
    ['The Songbird Garden: round-crowned trees and low stone tables on a wet terrace, cages lit among the branches.', 'The Songbird Garden, level 6 (-140, 60).', '"Opera, songbirds and tea above the noise" (LEVELS, src/core/constants.ts).']),
  Z('cloud-mist-teahouse', 'The Cloud-Mist Teahouse, dry', (M, A) => MS.spot(M, A, 'cloud_mist', -12, 10, { weather: 'dry' }),
    ['The Cloud-Mist Teahouse terrace with the rain held off: big parasols over the tables and a long lit tea hall behind.', 'Cloud-Mist Teahouse, level 6 (110, -40), with the rain held off.', 'Tea Master Lu teaches the umbrella glide here (mq08_umbrella); dry is the lightest Weather kind (src/core/weather.ts).'], { weather: 'dry' }),
  Z('the-leap', 'The Leap, a plank over the Throat', (M, A) => MS.stand(M, A, 6, -42, -42, 0, 0, { pitch: -0.25, zoom: 1.3, l: { stand: [-37, -37] }, d: { stand: [-37, -37] } }),
    ['The Leap: a red and white plank sticking out over the Throat\'s rim, the terrace\'s red railings and the far side of the well across the gap.', 'The Leap, level 6, from (-42, -42) looking toward the Throat\'s centre.', '"The freefall: dive a well through level after level" (ZONE-DESCRIPTION.md); the dive starts here in mq09_dive.']),
  Z('calligrapher', 'The Calligrapher\'s Studio', (M, A) => MS.spot(M, A, 'calligrapher', 8, 16),
    ['The Calligrapher\'s Studio, a low red-pillared house with paper screens, and a grapple marker on its roof.', 'The Calligrapher\'s Studio, level 6 (-60, -150).', 'The seal-carver who reads the dragon seals (src/game/data/places.ts).']),

  // ============================================================ level 3, Ghost Alleys
  Z('paper-offering-street', 'Paper Offering Street', (M, A) => MS.spot(M, A, 'paper_street', 0, 24, { pitch: 0.08 }),
    ['Paper Offering Street in its green light: rows of round paper lanterns hung low over the street and their reflections in the wet stone.', 'Paper Offering Street, level 3 (0, 100).', '"Paper offerings, dead panels and things that hop" (LEVELS, src/core/constants.ts).']),
  Z('coffin-row', 'Coffin Row', (M, A) => MS.spot(M, A, 'coffin_row', 12, 12, { pitch: 0.12 }),
    ['Coffin Row: a wall of coffin homes stacked like drawers, each lit square a home, Widow Kam waiting with a quest mark.', 'Coffin Row, level 3 (-110, -40).', 'Coffin homes stacked like drawers, where jiangshi hop (src/game/data/places.ts).']),
  Z('altar-of-wires', 'The Altar of Wires', (M, A) => MS.spot(M, A, 'priest', 0, 14, { pitch: -0.08, zoom: 1.4 }),
    ['Priest Shek\'s altar under a tangle of wires, a green flame on a stand beside the Courier and the street\'s green-lit shrines behind.', 'The Altar of Wires, level 3 (74, -72).', 'A Taoist cyber-priest\'s altar: shop and quest giver (shop_talisman, src/game/data/shops.ts).']),
  Z('ossuary', 'The Ossuary', (M, A) => MS.spot(M, A, 'ossuary', -14, 0, { pitch: -0.1, zoom: 1.4 }),
    ['The Ossuary\'s courtyard: low tiered walls of niches round a green-lit pool, a street of dim signs running off behind it.', 'The Ossuary, level 3, from 14 m west of (-170, 80).', 'Lair of the elite Elder of the Ossuary (mq11_ossuary).']),
  Z('ink-pool', 'The Ink Pool at the foot of the Inkwell', (M, A) => MS.spot(M, A, 'ink_pool', 0, 14, { pitch: 0.08, zoom: 1.4 }),
    ['The Ink Pool shrine under its sweeping dark roof, red pillars and a lantern pair, the Inkwell\'s black shaft rising behind.', 'The Ink Pool, level 3 (-146, -124): the bottom of the Inkwell.', 'Five wells pierce the levels (WELLS in src/core/constants.ts); the Inkwell runs from level 3 up to 8.']),

  // ============================================================ level 7, Rail City
  Z('southern-cross-station', 'Southern Cross Station', (M, A) => MS.spot(M, A, 'station_south', 0, 8, { at: [0, 60], pitch: 0.02 }),
    ['Southern Cross Station\'s deck: blue-lit platforms under the rail beam, cyan neon signs and the rail city\'s towers in the rain.', 'Southern Cross Station, level 7 (0, 97.5), on its deck 14 m above the street.', '"The monorail runs through a tower: ride it, or fight on its roof" (ZONE-DESCRIPTION.md).']),
  Z('needle-tower', 'The Needle Tower', (M, A) => MS.spot(M, A, 'needle_tower', 0, 14, { pitch: 0.3, zoom: 1.4, l: { fov: 74, pitch: 0.42 }, d: { fov: 74, pitch: 0.42 } }),
    ['The Needle Tower\'s blue wall of lit windows rising straight up from the deck, the monorail beam crossing it in red light.', 'On the deck below the Needle Tower, level 7, 14 m south of (92, -92).', '"Climbing like Chongqing, where a monorail runs through a tower" (ZONE-DESCRIPTION.md).']),
  Z('rail-depot', 'The Rail Depot', (M, A) => MS.spot(M, A, 'depot', 12, -14),
    ['The Rail Depot yard: a long cyan-edged platform, a signal lamp and the depot shed in blue light.', 'The Rail Depot, level 7 (-160, 152).', 'Iron Rail gang turf, level 8-9 (src/game/data/places.ts).']),
  Z('signal-tower', 'The Signal Tower', (M, A) => MS.spot(M, A, 'signal_tower', -14, 8, { pitch: 0.2 }),
    ['The Signal Tower\'s lit lamps over a stair and gantry, an Iron Rail guard standing at its foot.', 'The Signal Tower, level 7 (170, -56).', 'Its brass lever halts the monorail in the main quest (lever_signal, mq12_monorail).']),

  // ============================================================ level 2, Rust Foundry
  Z('great-furnace', 'The Great Furnace', (M, A) => MS.spot(M, A, 'great_furnace', 16, 18, { pitch: 0.16 }),
    ['The Great Furnace: rust-red stacks and walls in orange heat light, lightning-yellow cracks of fire across the sky screen.', 'The Great Furnace, level 2 (-106, -60).', '"Pumps, furnaces and the heat of nine cities" (LEVELS); the furnace is the centre of mq15_furnace.']),
  Z('pump-hall', 'The Pump Hall', (M, A) => MS.spot(M, A, 'pump_hall', -12, 16, { pitch: 0.14 }),
    ['The Pump Hall: huge rust tanks under the fire-cracked sky, Chief Engineer Ma\'s quest mark at its door.', 'The Pump Hall, level 2 (120, 76).', 'The pumps that hold the black water down (src/game/data/places.ts).']),
  Z('scrapyard', 'The Scrapyard', (M, A) => MS.spot(M, A, 'scrapyard', 10, -20, { l: { pitch: -0.2, turn: -0.9 }, d: { pitch: -0.2, turn: -0.9 } }),
    ['The Scrapyard: dark heaps and lamp posts in the orange haze, Magpie the scavenger waiting by her stall.', 'The Scrapyard, level 2 (-60, 150). The wide takes swing the camera left, off a heap behind the Courier, so Magpie is at the frame\'s edge there.', 'Scavenger mechs, level 10-11 (src/game/data/spawns.ts).']),
  Z('old-ties-forge', 'Old Tie\'s Forge', (M, A) => MS.spot(M, A, 'smith', -4, 14),
    ['Old Tie\'s Forge: a long red lattice workshop under a green neon sign, a brazier glowing on the right.', 'Old Tie\'s Forge, level 2 (40, -60).', 'The weaponsmith: weapon upgrades (menus smith screen, src/ui/menus.ts).']),
  Z('coolant-canal', 'The Coolant Canal', (M, A) => MS.spot(M, A, 'coolant_canal', -16, 6, { pitch: -0.1 }),
    ['The Coolant Canal: pipes and a gantry over a channel, the foundry\'s furnace glow behind it.', 'The Coolant Canal, level 2 (150, -40).', 'A canal of glowing coolant crossed by pipes (src/game/data/places.ts).']),

  // ============================================================ level 8, Cloud Pavilions
  Z('jade-garden', 'The Jade Garden', (M, A) => MS.spot(M, A, 'jade_garden', 0, 20, { pitch: 0.1 }),
    ['The Jade Garden: pale paving under trees and lamps, the humming server pagoda hung in the Throat beyond.', 'The Jade Garden, level 8 (0, 116).', 'Glass gardens under the humming pagoda (LEVELS, src/core/constants.ts).']),
  Z('glass-teahouse', 'The Glass Teahouse', (M, A) => MS.spot(M, A, 'glass_teahouse', 12, 12),
    ['Under the Glass Teahouse\'s amber eave, round tables on the pale terrace and Lady Bai\'s quest mark.', 'The Glass Teahouse, level 8 (-100, 48).', 'The rich level\'s teahouse and shop (shop_glass, src/game/data/shops.ts).']),
  Z('star-observatory', 'The Star Observatory', (M, A) => MS.spot(M, A, 'observatory', -6, 18, { pitch: 0.12 }),
    ['The Star Observatory\'s brass armillary sphere on its plinth, the astronomer by it, under a violet sky screen.', 'The Star Observatory, level 8 (114, -112).', 'A brass armillary sphere under the aurora sky screen (src/game/data/places.ts).']),
  Z('under-the-pagoda', 'Under the Pagoda', (M, A) => MS.spot(M, A, 'pagoda_root', 0, 18, { at: [0, 0], pitch: 0.42, zoom: 1.1, l: { turn: -0.35, zoom: 1.4 }, d: { turn: -0.35, zoom: 1.4 } }),
    ['The server pagoda filling the frame: tiers of cyan and magenta server lights hung over the Throat, its spiral ramp lit.', 'The Throat rim on level 8 (0, 46), looking up at the server pagoda; the wide takes turn so the pagoda stands beside the Courier.', '"A pagoda of humming servers hung under the crown" (ZONE-DESCRIPTION.md); PAGODA in src/world/rail.ts.']),
  Z('porcelain-barracks', 'The Porcelain Barracks', (M, A) => MS.spot(M, A, 'barracks', 16, 4),
    ['The Porcelain Barracks: a white wall and parade of porcelain urns, a lit tower behind.', 'The Porcelain Barracks, level 8 (-170, -40).', 'The porcelain android guards, level 10-12 (src/game/data/places.ts).']),

  // ============================================================ level 1, the Sump
  Z('sump-dock', 'The Sump Dock', (M, A) => MS.spot(M, A, 'sump_dock', 0, 14, { pitch: 0.06 }),
    ['The Sump Dock: dark planks over the black water, warm lamps along the shore and the Throat\'s underside overhead.', 'The Sump Dock, level 1 (0, 70), at the foot of the Throat.', '"From black water to an antenna crown" (ZONE-DESCRIPTION.md); the Sump is the bottom level.']),
  Z('fort-gate', 'The gate of the drowned fort', (M, A) => MS.spot(M, A, 'fort_gate', 18, 10, { pitch: 0.12, l: { turn: -0.6 }, d: { turn: -0.6 } }),
    ['A stall front of gold-lit panels beside the Fort Gate road, green neon above it, the Sump\'s dark ceiling over all.', 'The Fort Gate, level 1 (-58, -133).', '"The old stone fort the whole city was built on, still standing in the black water of the sump" (ZONE-DESCRIPTION.md).']),
  Z('golden-carp', 'The Golden Carp, moored in the black water', (M, A) => MS.spot(M, A, 'gangway', -14, 0, { pitch: -0.1, zoom: 1.4 }),
    ['Weak: a dark Sump lane of red-walled houses and lanterns leading to the gangway; the restaurant itself is out of frame (its golden lens has it).', 'Beside the Golden Carp Gangway, level 1, 14 m west of (112, 112).', '"A gilded floating restaurant as big as a palace, moored in the black water" (ZONE-DESCRIPTION.md).']),
  Z('stilt-village', 'The Stilt Village', (M, A) => MS.stand(M, A, 1, 133, -42, 140, -42, { dy: 10, pitch: -0.1, zoom: 1.2 }),
    ['The Stilt Village from its deck: a tower of stilts hung with a red 雨 sign and green neon edges, shanty lights across the black water, Grandmother Sha at the right.', 'The Stilt Village deck, level 1, from (133, -42) looking east.', 'Stilt shanties and fishing drones (src/game/data/places.ts).']),
  Z('drowned-shrine', 'The Drowned Shrine under the Rain Well', (M, A) => MS.spot(M, A, 'drowned_shrine', 10, -16, { pitch: 0.2 }),
    ['The Drowned Shrine\'s roof under the Rain Well, the column of rain falling round it, Brother Yat beside it.', 'The Drowned Shrine, level 1 (-152, 142), under the Rain Well.', 'A shrine in a permanent column of rain (src/game/data/places.ts).']),

  // ============================================================ level 9, the Crown
  Z('crown-landing', 'The Crown Landing', (M, A) => MS.spot(M, A, 'crown_landing', -10, 14, { pitch: 0.12 }),
    ['The Crown Landing: a stair coming up out of the Lantern Well onto the crown\'s wet stone, antennas and lit towers around.', 'The Crown Landing, level 9 (134, 110), where the Lantern Well stair comes out.', '"Antennas, typhoon and open sky" (LEVELS, src/core/constants.ts).']),
  Z('antenna-forest', 'The Antenna Forest', (M, A) => MS.spot(M, A, 'antenna_forest', 16, 18, { pitch: 0.3, zoom: 1.2 }),
    ['The Antenna Forest: a thicket of masts and wires with red warning lights, grapple markers among them.', 'The Antenna Forest, level 9 (-100, 80).', '"An antenna crown in the clouds" (ZONE-DESCRIPTION.md).']),
  Z('storm-temple', 'The Storm Temple', (M, A) => MS.spot(M, A, 'storm_temple', -14, 14, { pitch: 0.16 }),
    ['The Storm Temple\'s courtyard: prayer flags on lines, a gold lightning rod and a cyan lamp, the crown\'s towers beyond.', 'The Storm Temple, level 9 (110, -100).', 'Lightning rods and prayer flags; storm monks (src/game/data/places.ts).']),
  Z('pagoda-cradle', 'The Pagoda Cradle and the spire', (M, A) => MS.spot(M, A, 'pagoda_roof', 0, 34, { at: [0, 0], pitch: 0.32, zoom: 1.2 }),
    ['The bridge rail at the Throat over the Pagoda Cradle, its violet lit spire rising through the middle of the crown.', 'The bridges over the Throat on level 9, looking north to the Pagoda Cradle (0, 7).', 'The pagoda dungeon\'s door and the climb to the Dragon Crown (mq21_pagoda, mq22_nine_coils).']),
  Z('typhoon-wall', 'The Typhoon Wall in the typhoon', (M, A) => MS.spot(M, A, 'typhoon_vista', 14, 0, { pitch: -0.1, zoom: 1.4, weather: 'typhoon' }),
    ['Weak: the crown\'s edge in the typhoon. The rain is driven sideways past a red gate, but in a still the storm reads as heavy rain; the clips show it blowing.', 'The Typhoon Wall, level 9, 14 m east of (-200, -200).', '"Weather with weight: drizzle, and typhoons that take your glide" (ZONE-DESCRIPTION.md); the typhoon is Weather\'s storm kind (src/core/weather.ts).'], { weather: 'typhoon' }),
];

/** a golden frame: a fixed lens on a level, HUD off; cap is [what, where, why] */
const G = (name, title, level, pos, at, o, cap) => ({
  id: 'golden/' + name, title, hud: false, weather: o.weather,
  async setup(M, A) { await MS.lens(M, A, level, pos, at, o); },
  what: cap[0], where: cap[1], why: cap[2],
});

MEDIA_SHOTS.push(
  G('square', 'Nine Dragon Square from the south', 5, [22, 8, 150], [0, 7, 80], { hero: [2, 112] },
    ['Nine Dragon Square wide: a red torii gate and lamp posts on the wet stone, a vertical neon sign at right, the lit ward and the canopy ring floating over the far side.', 'Level 5, lens at (22, 214, 150) looking north to (0, 213, 80).', 'The first thing a new game shows after the title (SPAWN, src/core/constants.ts).']),
  G('throat-level-5', 'The Dragon\'s Throat at street level', 5, [0, 9, 72], [0, 2, 0], { hero: [0, 38] },
    ['The south bridge running to the Heart Pavilion, ringed by a lantern-lit railing round the Throat, the tower blocks of the ward stacked behind.', 'Level 5, lens at (0, 215, 72) looking north down the south bridge to the Heart Pavilion (0, 0).', 'The wells "drop through every level, crossed by bridges" (ZONE-DESCRIPTION.md).']),
  G('down-the-throat', 'Down the Dragon\'s Throat from the Crown', 9, [3, 5, -30], [0, -150, 6], { hero: [0, -36], fov: 70 },
    ['Down the Throat from the Crown: the walls of the well fall away in lit windows, the server pagoda\'s lit tiers hanging below and the bridge\'s railing at the frame\'s edge.', 'Level 9, lens on the north bridge at (3, 443, -30) looking straight down the Throat.', '"Bridges over the wells, with nine levels of neon mist below you" (ZONE-DESCRIPTION.md).']),
  G('lantern-market', 'The Lantern Market street', 4, [0, 5, -48], [0, 9, -130], { hero: [0, -66] },
    ['The market\'s red gate and 夜市 neon framing the street, lantern lines and striped stall awnings running away under it.', 'Level 4, lens at (0, 167, -48) looking north up the market.', 'Night markets, Chinese signs everywhere (ZONE-DESCRIPTION.md, Look).']),
  G('opera-stage', 'The Opera Stage', 6, [0, 6, -66], [0, 6, -112], { hero: [0, -82] },
    ['The Opera Stage at the end of a wide terrace, its red and gold front lit, crates and lamp posts in the rain before it and wires overhead.', 'Level 6, lens at (0, 278, -66) looking north to the stage.', 'Teahouse Terraces\' set piece (mq07_opera).']),
  G('paper-offering-street', 'Paper Offering Street', 3, [0, 4, 140], [0, 6, 80], { hero: [0, 116] },
    ['Paper Offering Street in green light: white lantern globes in rows on posts, stall roofs and paper figures down the street.', 'Level 3, lens at (0, 118, 140) looking north up the street.', 'Ghost Alleys: "paper offerings, dead panels and things that hop" (LEVELS).']),
  G('needle-tower', 'Rail City\'s towers from over the Throat', 7, [20, 30, -20], [92, 30, -92], { hero: [30, -30] },
    ['Rail City\'s blue towers crowding the Throat\'s edge, lit windows and neon signs, a green beam of light rising through them.', 'Level 7, lens 30 m over the Throat\'s rim at (20, 360, -20), looking north-east toward the Needle Tower (92, -92).', '"Where a monorail runs through a tower" (ZONE-DESCRIPTION.md); RAIL in src/world/rail.ts.']),
  G('great-furnace', 'The Great Furnace', 2, [-78, 6, -30], [-106, 10, -62], { hero: [-86, -38] },
    ['The Great Furnace\'s rust stack seen over red-framed foundry roofs, orange window light and fire-cracked yellow streaks across the sky screen.', 'Level 2, lens at (-78, 66, -30) looking west toward the furnace (-106, -60).', 'Rust Foundry: "pumps, furnaces and the heat of nine cities" (LEVELS).']),
  G('jade-garden', 'The Jade Garden', 8, [0, 6, 152], [0, 8, 100], { hero: [0, 130] },
    ['The Jade Garden\'s pale stone court with round-crowned trees and pavilions, the server pagoda glowing in the distance and a vertical violet sign at the left.', 'Level 8, lens at (0, 396, 152) looking north over the garden.', 'Cloud Pavilions: "glass gardens under the humming pagoda" (LEVELS).']),
  G('under-the-pagoda', 'The server pagoda from below', 8, [0, 3, 62], [0, 40, 0], { hero: [0, 50], fov: 70 },
    ['The server pagoda from below: a drum of cyan and magenta lights on its spiral ramp, hung under the disc of the Crown\'s floor, lamps flaring in the foreground.', 'Level 8, lens at (0, 393, 62) looking up the Throat at the pagoda.', '"A pagoda of humming servers hung under the crown" (ZONE-DESCRIPTION.md); PAGODA in src/world/rail.ts.']),
  G('sump-dock', 'The Sump Dock and the black water', 1, [0, 5, 104], [0, 5, 40], { hero: [0, 74] },
    ['The Sump Dock: a lit stall row on planks over the black water, lamps along the shore and the Throat\'s dark disc overhead.', 'Level 1, lens at (0, 11, 104) looking north over the Sump Dock to the Throat.', 'The black water on the cube\'s floor (WATER_Y in src/core/constants.ts).']),
  G('fort-gate', 'The road to the drowned fort', 1, [-58, 10, -100], [-58, 6, -140], { hero: [-58, -112] },
    ['Weak: a dark Sump street running north toward the Fort Gate between low roofs and green lamps; the fort\'s wall is too far and too dark to read in the frame.', 'Level 1, lens at (-58, 16, -100) looking north down the street to the Fort Gate (-58, -133).', 'The first mini dungeon\'s gate (ZONE-DESCRIPTION.md; DEFS in src/core/dungeons.ts).']),
  G('golden-carp', 'The Golden Carp', 1, [96, 8, 130], [130, 7, 175], { hero: [108, 116] },
    ['The Golden Carp: a gilded floating restaurant with a lantern-hung roof and a lit sign, its gangway railings leading out over the black water.', 'Level 1, lens at (96, 14, 130) looking south-east to the restaurant.', 'The second mini dungeon (ZONE-DESCRIPTION.md; DEFS in src/core/dungeons.ts).']),
  G('crown-typhoon', 'The Crown in the typhoon', 9, [-30, 15, 30], [-100, 20, 80], { hero: [-36, 34], weather: 'typhoon' },
    ['The Crown\'s towers and wires in the typhoon, the rain driven sideways in long streaks across lit windows and neon.', 'Level 9, lens at (-30, 453, 30) by the Throat looking west over the Antenna Forest, typhoon blowing.', 'The Crown: "antennas, typhoon and open sky" (LEVELS); Weather\'s typhoon (src/core/weather.ts).']),
  G('dragon-crown', 'The Dragon Crown ring', 9, [26, 44, 26], [0, 34, 0], { hero: [0, 6], dy: 34 },
    ['The Dragon Crown: a railed ring platform with violet light pillars and a glowing centre, hung over the crown\'s towers in the rain.', 'Level 9, lens at (26, 482, 26) over the ring platform at (0, 472, 0).', 'The final boss arena (dragon_crown in src/game/data/places.ts; src/core/dragon.ts).']),
  G('the-leap', 'The Throat\'s rim on the Teahouse Terraces', 6, [-20, 8, -52], [-28, 1, -28], { hero: [-36, -40] },
    ['The Throat\'s railed rim curving away on the Teahouse Terraces, a lit teahouse on the right and the terrace levels stacked beyond.', 'Level 6, lens at (-20, 284, -52) looking north-west along the Throat\'s railed rim toward the Leap (-31, -31).', 'The dive in mq09_dive starts here (src/game/data/quests.ts).']),
  G('coffin-row', 'Coffin Row from above', 3, [-80, 12, -40], [-110, 6, -40], { hero: [-90, -40], p: { at: [-110, 9, -26] } },
    ['Coffin Row from above: walls of coffin homes stacked like drawers, each a lit window, round a green-lit yard.', 'Level 3, lens at (-80, 126, -40) looking west down on Coffin Row (-110, -40).', 'Coffin homes stacked like drawers (src/game/data/places.ts).']),
  G('teahouse-terraces', 'The Cloud-Mist Teahouse terrace', 6, [90, 5, -16], [112, 7, -42], { hero: [98, -24] },
    ['A street of the Teahouse Terraces: a long lit tea hall, parasol tables, big red lanterns and a vertical red sign.', 'Level 6, lens at (90, 277, -16) looking north-east to the Cloud-Mist Teahouse (110, -40).', 'Teahouse Terraces: "opera, songbirds and tea above the noise" (LEVELS).']),
);

// ============================================================ HUD helpers
const HS = {
  /** the hero facing NPC `id` from `d` metres, conversation open on its root */
  async talk(M, A, level, id, o = {}) {
    const g = A.g;
    await A.go(level, o.x ?? 0, o.z ?? 0, 0);
    const n = g.world.npcs.find((x) => x.def.id === id);
    if (!n) throw new Error('no npc ' + id);
    const a = o.side ?? 0, d = o.d ?? 2.4;
    const hx = n.pos.x + Math.sin(n.facing + a) * d, hz = n.pos.z + Math.cos(n.facing + a) * d;
    await A.go(level, hx, hz, MS.ang(hx, hz, n.pos.x, n.pos.z), { from: n.pos.y - A.floorY(level) + 2.5 });
    await M.secs(0.3);
    g.world.talkingTo = n;
    g.dialogue.talk(id);
    await M.secs(o.secs ?? 2.5);
    return n;
  },
  /** a pack of `kinds` in a fan ahead of the hero (facing yaw) at r metres; returns them */
  foes(A, kinds, r = 6, o = {}) {
    const p = A.g.player.pos, yaw = A.g.player.facing;
    return kinds.map((k, i) => {
      const a = yaw + (i - (kinds.length - 1) / 2) * (o.spread ?? 0.55);
      return A.spawn(k, p.x + Math.sin(a) * r, p.z + Math.cos(a) * r, { level: o.level, elite: o.elite, rare: o.rare, engaged: o.engaged ?? true });
    });
  },
  /** `n` melee swings, `gap` frames apart */
  async swing(M, A, n, gap = 14) { for (let i = 0; i < n; i++) { await A.tap('attack', M, 3); await M.frames(gap); } },
};

/** a HUD still: cap is [what, where, why] */
const HU = (name, title, setup, cap, o = {}) => ({
  id: 'hud/' + name, title, keep: o.keep, lens: o.lens, titleCard: o.titleCard, weather: o.weather,
  async setup(M, A) { await setup(M, A); },
  what: cap[0], where: cap[1], why: cap[2],
});
/** stand at the square at stage `q` (default the second main quest) with the camera behind */
const square = async (M, A, q = 'mq02_rats', o = {}) => {
  A.clear(); A.story(q);
  await A.go(5, o.x ?? 0, o.z ?? 118, o.yaw ?? Math.PI);
  M.cam({ yaw: (o.yaw ?? Math.PI) + Math.PI, pitch: -0.06, zoom: 1.4 });
  await M.secs(1);
};

MEDIA_SHOTS.push(
  HU('title', 'The title card', async (M, A) => { await M.secs(3); },
    ['The title card: 九龍疊城 in tall gold, NINE DRAGON STACK under it and a TAP TO BEGIN plate, over the live square with the Courier standing in the rain.', 'A new game, before the first tap (index.html #boot, src/ui/title.ts).', 'The title card is in index.html so it is the very first frame; once the city is built the camera circles the Courier behind it (src/ui/title.ts).'], { titleCard: true }),
  HU('explore', 'Exploring: the HUD at rest', async (M, A) => { await square(M, A); A.natural(true); await M.secs(1.5); },
    ['The HUD at rest: level badge, health and stamina top left (bottom centre in landscape and desktop), the minimap and the tracked quest card at the right, the thumb stick and the 攻 attack, 技 skill, 閃 dodge, 躍 jump and 鉤 grapple buttons; desktop swaps the buttons for a skill bar.', 'Nine Dragon Square, level 5, at the second main quest.', 'Portrait and landscape are tuned for iOS Safari with the landscape layout after Genshin Impact; desktop is an MMO bar (README.md, Platforms; src/ui/hud.ts, hud.css).']),
  HU('combat', 'In a fight', async (M, A) => {
    A.clear(); A.story('mq02_rats'); A.god(true);
    await A.go(5, 0, 112, Math.PI);
    M.cam({ yaw: 0.45, pitch: -0.12, zoom: 1.25 });
    HS.foes(A, ['rat_tough', 'rat_shiv', 'rat_tough'], 4.5);
    await M.secs(0.6);
    await HS.swing(M, A, 3, 12);
    await M.secs(0.15);
  }, ['Mid-combo against three Rat Gang thugs: a jian arc, gold damage numbers, an enemy\'s name and bar over it, and the XP and cash feed at the left as one falls.', 'Taiping Ward, level 5 (0, 112), three Rat Gang foes.', 'Enemy bars float over the foes in the fight (Hud.update, src/ui/hud.ts); damage numbers rise off each hit.'], { keep: true }),
  HU('crossbow-aim', 'First person with the crossbow', async (M, A) => {
    A.clear(); A.story('mq07_opera'); A.god(true);
    await A.go(6, 0, -70, Math.PI);
    A.arm('jian', 'crossbow', 'ranged');
    HS.foes(A, ['visor_blade', 'visor_gunner'], 14, { spread: 0.25, engaged: false });
    M.cam({ yaw: 0, pitch: 0.02 });
    A.hold('aim', true);
    await M.secs(1.2);
  }, ['First person with the repeating crossbow raised and aimed, two Neon Visors by the Opera Stage in the sight, the bolt count (10/10) and the fire button 射 in red.', 'Teahouse Terraces, level 6 (0, -70), two Neon Visors ahead.', '"With a ranged weapon in hand the game goes first person, like PUBG Mobile" (README.md, Camera); src/actors/camera.ts and src/combat/gun.ts.'], { keep: true }),
  HU('boss', 'A dungeon boss and its bar', async (M, A) => {
    await BOSS.drowned(M, A);
    await M.secs(3.2);
    await HS.swing(M, A, 2, 12);
  }, ['The boss\'s name card, 沉寨將軍 THE DROWNED GENERAL, "WHO WALKS MY WALL", over his bar at the top, the Courier swinging in the hall below; the boss is small in the back of the frame.', 'The Drowned General\'s hall in the drowned fort, level 1 (-98, -148).', 'Each mini dungeon ends in a boss with phases and its own bar (src/core/dungeons.ts).'], { keep: true }),
  HU('dialogue', 'A conversation', async (M, A) => {
    A.clear(); A.story('mq01_courier');
    await HS.talk(M, A, 5, 'granny_mei', { x: -40, z: 96, secs: 3.5 });
  }, ['Granny Mei framed close at her teahouse, her name plate (梅婆婆, Keeper of the Jade Rabbit) and her line typed out, with a quest choice: "Hand over the jade seal."', 'Granny Mei at the Jade Rabbit Teahouse, level 5 (-49, 89).', 'Conversations frame the speaker and type their lines out (src/ui/dialogue.ts; npcs.ts).']),
  HU('bag', 'The bag', async (M, A) => { await square(M, A, 'mq13_dragon_line'); A.openPanel('bag'); await M.secs(0.6); },
    ['The Bag: level, health, damage, defence and crit, items and charm slots, and the weapons list with Equip buttons.', 'Menu, Bag tab, at the Dragon Line quest (level 9).', 'Weapons, charms and items in one screen (Menus.bagHtml, src/ui/menus.ts).']),
  HU('quests', 'The quest log', async (M, A) => { await square(M, A, 'mq13_dragon_line'); A.openPanel('quests'); await M.secs(0.6); },
    ['The quest log: the tracked main quest with its steps and reward, and side quests below with who gives them.', 'Menu, Quests tab.', 'Main and side quests with their steps (Menus.questsHtml, src/ui/menus.ts).']),
  HU('map', 'The map', async (M, A) => { await square(M, A, 'mq13_dragon_line'); A.openPanel('map'); await M.secs(0.6); },
    ['The map as the list of levels, each with its name, band, line and its Dragon Line dock state, the current level marked HERE.', 'Menu, Map tab, on level 5.', 'One map per level of the Stack (Menus.mapHtml, src/ui/menus.ts).']),
  HU('dragon-line', 'Choosing a Dragon Line dock', async (M, A) => { await square(M, A, 'mq14_foundry'); A.openPanel('travel'); await M.secs(0.6); },
    ['The same list in travel mode: every found dock has a TRAVEL button.', 'The map in travel mode, opened at a Dragon Line dock.', 'Fast travel up the city on the Dragon Line (ZONE-DESCRIPTION.md, Features; Game.travel in src/core/game.ts).']),
  HU('shop', 'A shop', async (M, A) => { await square(M, A); A.openPanel('shop', 'shop_jade_rabbit'); await M.secs(0.6); },
    ['The Jade Rabbit Teahouse\'s shop: Buy and Sell tabs, each item with its price and a red BUY.', 'Granny Mei\'s shop, the Jade Rabbit Teahouse, level 5.', 'Shops buy and sell (src/game/data/shops.ts; Menus.shopHtml).']),
  HU('smith', 'The smith\'s upgrades', async (M, A) => { await square(M, A, 'mq15_furnace'); A.g.rpg.state.cash = 4000; A.openPanel('smith'); await M.secs(0.6); },
    ['The smith: each weapon\'s tier, damage now and after, the copper and scrap iron cost, and the Temper button.', 'Old Tie\'s Forge, level 2.', 'Weapon upgrades by tier (upgradeCost in src/game/rpg.ts; Menus.smithHtml).']),
  HU('bounty-wall', 'The Bounty Wall', async (M, A) => { await square(M, A, 'mq05_red_pole'); A.openPanel('board'); await M.secs(0.6); },
    ['The Bounty Wall: paper notices, each with its target, recommended level, reward and a TAKE THE NOTICE button.', 'The Bounty Wall on Nine Dragon Square, level 5 (38, 96).', '"A bounty wall on the square" (ZONE-DESCRIPTION.md, Quests); Menus.boardHtml.']),
  HU('settings', 'Paused: settings', async (M, A) => { await square(M, A); A.openPanel('pause'); await M.secs(0.6); },
    ['The pause menu: Resume, look sensitivity, invert Y and gyro aim, music and effects volumes, and the graphics tier (Auto, High, Low).', 'The pause menu.', 'Sensitivity, invert, volumes, quality and gyro (MenuSettings, src/ui/menus.ts).']),
);

/** the bosses, started through the game's own fight code (Dungeons.startFight, Dragon.begin) */
const BOSS = {
  DEF: {
    fort: { id: 'fort', door: 'door_fort', place: 'fort_breach', name: 'The Drowned Fort', zh: '沉寨', rooms: [], level: 1, from: [-98, -134],
      boss: { typeId: 'drowned_general', x: -98, y: 6, z: -170, ax: -98, az: -148, r: 15, lines: ['WHO WALKS MY WALL', 'The garrison never left its post'] } },
    restaurant: { id: 'restaurant', door: 'door_restaurant', place: 'gangway', name: 'The Golden Carp', zh: '金鯉舫', rooms: [], level: 1, from: [130, 164],
      boss: { typeId: 'madam_xu', x: 130, y: 13.2, z: 178, ax: 130, az: 172, r: 12, lines: ['YOU WERE NOT ON THE LIST', 'The house always collects'] } },
    pagoda: { id: 'pagoda', door: 'door_pagoda', place: 'pagoda_roof', name: 'The Server Pagoda', zh: '機塔', rooms: [], level: 8, from: [0, 6],
      boss: { typeId: 'abbot_of_wires', x: 0, y: 438 - 40, z: -7.5, ax: 0, az: 0, r: 12, lines: ['I AM THE PRAYER THAT RUNS FOREVER', 'Every wire in the Stack ends here'] } },
  },
  /** the hero in boss `id`'s hall, the fight begun (its entrance runs about 2.6 s) */
  async start(M, A, id, o = {}) {
    o = M.lens(o);
    const d = BOSS.DEF[id], g = A.g;
    A.clear(); A.story(o.story ?? { fort: 'mq19_fort', restaurant: 'mq20_golden_carp', pagoda: 'mq21_pagoda' }[id]); A.god(true);
    const [x, z] = o.from ?? d.from;
    await A.go(d.level, x, z, MS.ang(x, z, d.boss.ax, d.boss.az), { dy: d.boss.y - A.floorY(d.level), from: 2.5 });
    g.rpg.state.flags['used:' + d.door] = true;
    g.dungeons.startFight(d);
    M.cam({ yaw: MS.ang(x, z, d.boss.ax, d.boss.az) + Math.PI + (o.turn ?? 0.25), pitch: o.pitch ?? 0.05, zoom: o.zoom ?? 1.3, fov: o.fov });
    return g.dungeons.fight.e;
  },
  drowned(M, A, o) { return BOSS.start(M, A, 'fort', o); },
  /** turn the hero and the camera to face the boss (or the dragon's head) from behind */
  face(M, A, o = {}) {
    o = M.lens(o);
    const g = A.g, p = g.player.pos;
    const t = g.dungeons.fight ? g.dungeons.fight.e.pos : g.dragon.head;
    const yaw = MS.ang(p.x, p.z, t.x, t.z);
    g.player.facing = yaw;
    M.cam({ yaw: yaw + Math.PI + (o.turn ?? 0.2), pitch: o.pitch ?? 0.08, zoom: o.zoom ?? 1.3, fov: o.fov });
  },
  /** the Dragon of Nine Coils on the Dragon Crown, in the typhoon */
  async dragon(M, A, o = {}) {
    o = M.lens(o);
    const g = A.g;
    A.clear(); A.story('mq22_nine_coils'); A.level(20); A.god(true);
    await A.go(9, o.x ?? 0, o.z ?? 10, Math.PI, { dy: 34, from: 2.5 });
    await A.weather('typhoon');
    g.dragon.begin(20);
    g.musicLock = true;
    M.cam({ yaw: o.yaw ?? 0.2, pitch: o.pitch ?? 0.25, zoom: o.zoom ?? 1.5, fov: o.fov });
  },
};

MEDIA_SHOTS.push(
  HU('interact-prompt', 'Something to use: the interact prompt', async (M, A) => {
    A.clear(); A.story('mq14_foundry');
    const k = A.at('dock_5'), x = k.x + 1.6, z = k.z + 1.6;
    await A.go(5, x, z, MS.ang(x, z, k.x, k.z));
    M.cam({ yaw: MS.ang(x, z, k.x, k.z) + Math.PI - 0.5, pitch: -0.22, zoom: 1.2 });
    await M.secs(1.2);
  }, ['At the dock: the touch HUD grows a hand button labelled "Call the Dragon Line" next to the hero; desktop shows a key prompt with the same words.', 'At the Dragon Line dock on level 5 (38, -38).', 'On touch the interact button grows a label; on desktop a key prompt shows instead (Hud.update, src/ui/hud.ts).']),
  HU('grapple-reticle', 'A grapple point in reach', async (M, A) => {
    A.clear(); A.story('mq02_rats');
    await A.go(5, -20, 130, Math.PI);
    M.cam({ yaw: 0, pitch: 0.28, zoom: 1.1 });
    await M.secs(1.2);
  }, ['Looking up from the square: a green grapple marker sits on a hookable point, the 鉤 button lit.', 'Nine Dragon Square, level 5, looking up at the canopy and the buildings around it.', '"The wrist grapple: hook any sign, mast or balcony" (ZONE-DESCRIPTION.md); the reticle marks the anchor the next press goes to (Player.findGrapple, Hud.update).']),
  HU('area-banner', 'Arriving on a level: the area banner', async (M, A) => {
    A.clear(); A.story('mq05_red_pole');
    await A.go(4, 0, -60, Math.PI);
    M.cam({ yaw: 0, pitch: 0.06, zoom: 1.2 });
    A.g.hud.banner('夜市', 'Lantern Market', 'Level 4 of 9');
    await M.secs(0.9);
  }, ['The area banner: 夜市, LANTERN MARKET and "Level 4 of 9" across the top of the screen over the market\'s lanterns.', 'The Lantern Market, level 4, as a player arrives.', 'Every level is announced by its Chinese name, its English name and its place in the Stack (Game.enterLevel, src/core/game.ts).'], { keep: true }),
  HU('level-up', 'Level up', async (M, A) => {
    A.clear(); A.story('mq02_rats');
    await A.go(5, 0, 118, Math.PI);
    M.cam({ yaw: 0, pitch: -0.06, zoom: 1.4 });
    await M.secs(0.5);
    const r = A.g.rpg; r.gainXp(r.xpToNext() - r.state.xp + 5);
    await M.secs(0.8);
  }, ['The level-up banner: 升, LEVEL 3, "The Stack feels smaller", over the square, with +206 XP in the feed.', 'Nine Dragon Square, level 5, at the moment of a level up.', 'Levels 1 to 20, levelled by fighting (ZONE-DESCRIPTION.md); the banner, the gold burst and the chime are Game.onRpgEvent (src/core/game.ts).'], { keep: true }),
  HU('blackout', 'A happening: the blackout', async (M, A) => {
    A.clear(); A.story('mq11_ossuary'); A.god(true);
    await A.go(3, 0, 120, Math.PI);
    A.g.startHappening('blackout');
    M.cam({ yaw: 0, pitch: 0.04, zoom: 1.3 });
    await M.secs(4);
  }, ['The Blackout\'s tracker card under the quest card ("Put down the jiangshi before the lights return"), with the street\'s neon dark and jiangshi coming in.', 'Paper Offering Street, level 3, a few seconds into the Blackout.', '"Happenings, for example a blackout that kills the neon" (ZONE-DESCRIPTION.md, Quests); the tracker card shows its goal and clock (src/core/weather.ts, Happenings).'], { keep: true }),
  HU('low-health', 'Low health', async (M, A) => {
    await square(M, A, 'mq02_rats');
    A.g.rpg.state.hp = Math.round(A.g.rpg.stats().maxHp * 0.18);
    await M.secs(1);
  }, ['The health bar nearly empty (20 of 113) and drained red, on the square.', 'Nine Dragon Square, level 5, with health under 30%.', 'Under 30% the player frame takes its low state and a faint red vignette pulses at the screen edges (Hud.update, src/ui/hud.ts).']),
  HU('defeated', 'Defeated', async (M, A) => {
    await square(M, A, 'mq02_rats');
    A.g.player.die();
    await M.secs(1.6);
  }, ['The death card: a red 敗 and THE STACK TAKES YOU over the darkened screen, the hero\'s hat lying on the stone.', 'Nine Dragon Square, level 5, after the hero falls.', 'The death card; the hero wakes at the last checkpoint after about three seconds (Game.onPlayerDied, src/core/game.ts).'], { keep: true }),
  HU('ending', 'The ending card', async (M, A) => {
    A.clear(); A.story('mq22_nine_coils'); A.level(20);
    await A.go(9, 0, 10, Math.PI, { dy: 34, from: 2.5 });
    A.g.title.showEnding();
    await M.secs(3);
  }, ['The ending card: 九龍歸一, THE NINE DRAGONS SLEEP, a line of story, the run\'s stats (level, time, put down, seals) and WALK THE STACK.', 'On the Dragon Crown, level 9, after the last main quest.', 'The story ends over the Crown with a stats card and fireworks; "Walk the Stack" plays on (Title.showEnding, src/ui/title.ts).'], { keep: true }),
);

// ============================================================ combat
/** open fighting ground per level: [x, z, facing] */
const ARENA = { 1: [0, 84, Math.PI], 2: [40, -40, Math.PI], 3: [0, 124, Math.PI], 4: [0, -62, Math.PI], 5: [0, 112, Math.PI], 6: [0, -76, Math.PI], 7: [-60, 40, Math.PI], 8: [0, 142, Math.PI], 9: [-90, 104, Math.PI] };
const CS = {
  /** the hero at level `lv`'s arena with weapons in hand and `kinds` ahead; returns the foes */
  async fight(M, A, lv, kinds, o = {}) {
    o = M.lens(o);
    A.clear(); A.story(o.story ?? STAGE[lv]); A.god(true);
    if (o.level) A.level(o.level);
    const [x, z, yaw] = o.at ?? ARENA[lv];
    await A.go(lv, x, z, yaw);
    if (o.weather) await A.weather(o.weather);
    A.arm(o.melee ?? 'jian', o.ranged ?? null, o.draw ?? 'melee');
    const foes = HS.foes(A, kinds, o.r ?? 5, { engaged: o.engaged ?? true, elite: o.elite, rare: o.rare, spread: o.spread });
    M.cam({ yaw: yaw + Math.PI + (o.turn ?? 0.4), pitch: o.pitch ?? -0.1, zoom: o.zoom ?? 1.25, fov: o.fov });
    await M.secs(o.wait ?? 0.5);
    return foes;
  },
};
/** a combat still: setup stages it, act (optional) runs the moves; cap is [what, where, why] */
const CB = (name, title, lv, kinds, o, act, cap) => ({
  id: 'combat/' + name, title, keep: true,
  async setup(M, A) { const foes = await CS.fight(M, A, lv, kinds, o); if (act) await act(M, A, foes); },
  what: cap[0], where: cap[1], why: cap[2],
});
const lineup = (o = {}) => ({ engaged: false, r: o.r ?? 6.5, spread: o.spread ?? 0.42, turn: o.turn ?? 0.55, pitch: o.pitch ?? -0.02, zoom: o.zoom ?? 1.15, wait: 1.2, ...o });

MEDIA_SHOTS.push(
  // ---- weapons and moves
  CB('jian-combo', 'The neon jian: a combo', 5, ['rat_tough', 'rat_shiv'], { r: 3.5 }, (M, A) => HS.swing(M, A, 3, 13),
    ['The third stroke of a jian combo: a cyan blade trail hanging in the rain and gold damage numbers; the thugs are already down, and the left-hand feed counts the XP, cash and loot.', 'Taiping Ward, level 5 (0, 112), against Rat Gang thugs.', '"A neon jian whose strokes hang glowing in the mist" (ZONE-DESCRIPTION.md, Weapons); the jian combo is in src/actors/player.ts.']),
  CB('jian-flying-thrust', 'The jian\'s skill: the flying thrust', 4, ['visor_blade', 'visor_blade'], { r: 8, story: 'mq05_red_pole' }, async (M, A) => { await A.tap('heavy', M, 3); await M.frames(10); },
    ['The jian\'s skill: the Courier lunging through a Neon Visor Blade, a ring of light where it hits and the 技 button dark while it cools.', 'The Lantern Market, level 4, against two Neon Visor Blades.', 'The skill button (技) is each melee weapon\'s heavy move; the jian lunges through the target (SKILL in src/actors/player.ts).']),
  CB('guandao-hook', 'The guandao hooks a foe', 6, ['visor_blade'], { melee: 'guandao', r: 4 }, async (M, A) => { await A.tap('heavy', M, 3); await M.frames(22); },
    ['The guandao\'s hook: the Visor Blade lifted off its feet and thrown past the Courier toward the drop.', 'The Teahouse Terraces, level 6 (0, -76).', '"A hooked guandao that catches a foe and throws them over the rail" (ZONE-DESCRIPTION.md); Game.throwDir picks the nearest drop (src/core/game.ts).']),
  CB('guandao-sweep', 'The guandao\'s sweep', 2, ['rust_welder', 'scrap_mech', 'rust_welder'], { melee: 'guandao', r: 3.6 }, (M, A) => HS.swing(M, A, 2, 18),
    ['A guandao sweep hitting three at once: white hit flashes on two welders and the mech, their bars and damage numbers over them.', 'The Rust Foundry, level 2 (40, -40), against welders and a mech.', 'The guandao hits a wide arc (weapons.ts: "hits a 160° arc").']),
  CB('rope-dart', 'The rope dart', 3, ['wired_jiangshi', 'paper_bride', 'wired_jiangshi'], { melee: 'ropedart', r: 5 }, (M, A) => HS.swing(M, A, 3, 12),
    ['The rope dart\'s wide sweep through three jiangshi at once, green-white hit flashes and damage numbers over Coffin Row\'s lamps.', 'Paper Offering Street, level 3 (0, 124), against jiangshi.', 'The third melee weapon: long reach sweeps (ropedart in src/game/data/weapons.ts).']),
  CB('crossbow-volley', 'The repeating crossbow', 8, ['porcelain_guard', 'glaze_lancer'], { ranged: 'crossbow', draw: 'ranged', r: 12, spread: 0.18, turn: 0, pitch: 0.0 }, async (M, A) => { A.hold('fire', true); await M.secs(0.7); A.hold('fire', false); },
    ['First person with the repeating crossbow mid-volley: the bow\'s glowing stock low right, two porcelain guards ahead in the Jade Garden, 5/10 bolts left.', 'The Jade Garden, level 8 (0, 142), in first person against porcelain guards.', 'Ranged weapons go first person (README.md, Camera); bolts in src/combat/gun.ts.']),
  CB('crossbow-charged', 'A charged bolt jumps between foes', 1, ['drowned_one', 'drowned_one', 'net_drowned'], { ranged: 'crossbow', draw: 'ranged', r: 10, spread: 0.2, turn: 0, pitch: -0.02, weather: 'downpour' }, async (M, A) => { A.hold('aim', true); await M.secs(0.8); await A.tap('fire', M, 2); await M.frames(5); },
    ['A charged bolt: green lightning jumping between three drowned on the wet dock, each with its name, bar and a big damage number.', 'The Sump Dock, level 1 (0, 84), aimed down sights, in a downpour.', '"A repeating crossbow whose charged bolts jump between foes on wet stone" (ZONE-DESCRIPTION.md).']),
  CB('firework-launcher', 'The firework launcher', 4, ['market_tough', 'market_tough', 'market_tough', 'visor_gunner'], { ranged: 'firework', draw: 'ranged', r: 14, spread: 0.16, turn: 0, pitch: 0.0 }, async (M, A) => { await A.tap('fire', M, 2); await M.secs(0.9); },
    ['The firework launcher on the shoulder after a rocket: damage numbers over a row of Market Toughs and a Visor Gunner under the 夜市 arch, 3/4 rockets left.', 'The Lantern Market, level 4 (0, -62).', '"A firework launcher whose rockets weave down a crowded alley, then burst in gold and cinnabar" (ZONE-DESCRIPTION.md).']),
  CB('thunder-talismans', 'Thunder talismans', 9, ['storm_monk', 'crown_hornet'], { ranged: 'thunder', draw: 'ranged', r: 9, spread: 0.2, turn: 0, pitch: 0.0 }, async (M, A) => { A.hold('fire', true); await M.secs(0.5); A.hold('fire', false); await M.frames(6); },
    ['First person with a thunder talisman in hand: a storm monk at the far end of the Antenna Forest struck for 475, a bolt of lightning beside it, 5/6 talismans left.', 'The Antenna Forest, level 9 (-90, 104).', 'The third ranged weapon: talismans thrown in a fan (thunder in src/game/data/weapons.ts; src/combat/gun.ts).']),
  CB('plunge', 'A plunging strike', 5, ['rat_tough', 'rat_shiv', 'rat_tough'], { r: 3, turn: 0.9, pitch: 0.05 }, async (M, A) => {
    const p = A.g.player; p.vel.y = 13; p.grounded = false; await M.frames(22); await A.tap('attack', M, 3); await M.frames(30);
  }, ['The plunging strike landing: a gold shock ring and white-hot hits on the Rat Gang thugs around the Courier, the loot feed ticking up.', 'Taiping Ward, level 5, landing among three Rat Gang thugs.', 'Attack in the air from height slams down and sweeps the ring around the landing (Player.startPlunge, src/actors/player.ts).']),
  CB('perfect-dodge', 'A perfect dodge', 6, ['visor_blade'], { r: 2.2, turn: 0.3, zoom: 1.4 }, async (M, A, foes) => {
    const e = foes[0]; await M.until(() => e.st === 'attack', 240); await M.frames(10); await A.tap('dodge', M, 2); await M.frames(8);
  }, ['Weak: the Courier mid-dodge past a Neon Visor Blade by the Opera Stage; the dodge\'s slow-motion does not read in a still, and the Blade is the small figure behind.', 'The Teahouse Terraces, level 6, under a Neon Visor Blade\'s swing.', 'A dodge at the last instant slows the world and refills stamina (Player.hurt, src/actors/player.ts).']),
);

// ============================================================ features
/** a features still: cap is [what, where, why] */
const FE = (name, title, setup, cap, o = {}) => ({
  id: 'features/' + name, title, keep: o.keep ?? true, lens: o.lens, hud: o.hud, weather: o.weather, fastPump: o.fastPump,
  async setup(M, A) { await setup(M, A); },
  what: cap[0], where: cap[1], why: cap[2],
});
const FS = {
  /** the hero airborne `up` metres over (x, z) on `level`, facing yaw */
  async air(M, A, level, x, z, yaw, up, q) {
    A.clear(); A.story(q ?? STAGE[level]); A.god(true);
    await A.go(level, x, z, yaw);
    const p = A.g.player;
    p.teleport(x, p.pos.y + up, z, yaw); p.grounded = false; p.vel.set(0, 0, 0);
    await M.frames(2);
    return p;
  },
  /** the monorail's middle car `ahead` metres before Southern Cross station; returns the train */
  train(A, ahead) {
    const t = A.g.rides.train;
    t.s = ahead; t.v = 13; t.dwell = 0;
    return t;
  },
  /** a happening on `level`, `secs` into it, the hero at (x, z) facing yaw */
  async happening(M, A, id, level, x, z, yaw, o = {}) {
    o = M.lens(o);
    A.clear(); A.story(o.story ?? STAGE[level]); A.god(true);
    await A.go(level, x, z, yaw);
    if (o.weather) await A.weather(o.weather);
    A.g.startHappening(id);
    M.cam({ yaw: yaw + Math.PI + (o.turn ?? 0), pitch: o.pitch ?? 0.02, zoom: o.zoom ?? 1.3, fov: o.fov });
    await M.secs(o.secs ?? 4);
  },
};

MEDIA_SHOTS.push(
  // ---- getting around
  FE('grapple', 'The wrist grapple', async (M, A) => {
    A.clear(); A.story('mq02_rats');
    await A.go(5, -20, 130, Math.PI);
    M.cam({ yaw: 0, pitch: 0.28, zoom: 1.1 });
    await M.secs(1);
    await A.tap('grapple', M, 2);
    await M.frames(12);
  }, ['The Courier mid-zip, pulled up off the square toward a grapple point by the Wishing Banyan, the canopy ring overhead.', 'Nine Dragon Square, level 5, zipping up toward the canopy.', '"The wrist grapple: hook any sign, mast or balcony and swing up the side of the city" (ZONE-DESCRIPTION.md, Getting around); Player.startZip in src/actors/player.ts.']),
  FE('umbrella-glide', 'The umbrella glide', async (M, A) => {
    const p = await FS.air(M, A, 6, -30, -30, Math.PI * 0.25, 5, 'mq09_dive');
    p.startGlide();
    M.cam({ yaw: Math.PI * 0.25 + Math.PI + 0.5, pitch: -0.05, zoom: 1.3 });
    await M.secs(0.6);
  }, ['The red umbrella open over the Courier, drifting off the terrace\'s railing above the Throat, the line "九龍喉 · NINE LEVELS OF NEON MIST BELOW" fading in over the frame.', 'Off the Leap on the Teahouse Terraces, level 6 (-30, -30), gliding out over the Throat.', '"The umbrella glide: open it to drift down" (ZONE-DESCRIPTION.md); Tea Master Lu teaches it in mq08_umbrella (Player.tickGlide).']),
  FE('freefall', 'The freefall dive down the Throat', async (M, A) => {
    const p = await FS.air(M, A, 8, 8, 8, 0, 6, 'mq09_dive');
    p.teleport(8, A.floorY(8) - 10, 8, 0);
    p.startDive();
    M.cam({ yaw: Math.PI, pitch: -0.9, zoom: 1.4 });
    await M.secs(0.9);
  }, ['Diving head first down the Throat, the ring of Rail City\'s rim around the Courier and its banner, 軌城 RAIL CITY, "Level 7 of 9", as the level streams in.', 'Inside the Dragon\'s Throat, falling past level 7.', '"The freefall: dive a well through level after level" (ZONE-DESCRIPTION.md); the dive and its speed lines are Player.tickDive.']),
  FE('monorail-station', 'The monorail at Southern Cross', async (M, A) => {
    A.clear(); A.story('mq12_monorail');
    await A.goTo('station_south', 6, 5, -Math.PI / 2);
    FS.train(A, -45);
    const f = A.floorY(7) + 14;
    M.cam({ pos: [16, f + 4, 104], at: [-12, f + 1.5, 92], fov: 70 });
    await M.secs(2.6);
  }, ['The monorail pulled in at Southern Cross: its cars along the lit deck, the station\'s name board and Conductor Pang waiting on the platform.', 'Southern Cross Station, level 7, on the platform as the train pulls in.', '"A monorail runs through a tower: ride it, or fight on its roof" (ZONE-DESCRIPTION.md); the loop and stations are RAIL and RAIL_STATIONS in src/world/rail.ts.']),
  FE('monorail-roof', 'Riding the monorail\'s roof', async (M, A) => {
    A.clear(); A.story('mq12_monorail');
    await A.go(7, 0, 92, Math.PI / 2, { dy: 14 });
    const t = FS.train(A, 60);
    await M.frames(4);
    const v = new A.g.player.pos.constructor();
    t.roofPoint(1, 0, 0, v);
    A.g.player.teleport(v.x, v.y + 0.1, v.z, Math.PI / 2);
    M.cam({ yaw: -Math.PI / 2 + 0.5, pitch: -0.12, zoom: 1.4 });
    await M.secs(2);
  }, ['Standing on the middle car\'s roof as the train runs into Southern Cross, its neon trim under the Courier\'s feet and the station\'s banner 南十字站 overhead.', 'On the middle car\'s roof, level 7, crossing the south avenue at speed.', '"Ride it, or fight on its roof" (ZONE-DESCRIPTION.md); the roof is a moving physics platform (Train in src/core/rides.ts).']),
  FE('cable-car', 'The cable car down the Throat', async (M, A) => {
    A.clear(); A.story('mq06_terraces');
    await A.go(6, 2, 40.6, Math.PI);
    A.g.rides.cable.board(0);
    M.cam({ yaw: 0.9, pitch: -0.1, zoom: 1.6 });
    await M.secs(5);
  }, ['The cable car\'s gondola hanging in the Throat with the Courier aboard, Taiping Ward\'s banner 太平坊 up as it passes level 5, the lit wells\' walls all round.', 'The cable car from the Teahouse Terraces rim (6) down through the Throat to the Lantern Market (4).', 'One of the city\'s rides (CABLE in src/world/rail.ts; CableCar in src/core/rides.ts).']),
  FE('crown-lift', 'The vein lift up to the Dragon Crown', async (M, A) => {
    A.clear(); A.story('mq22_nine_coils');
    await A.go(9, 10.9, -4, Math.PI);
    A.g.rides.lift.board();
    M.cam({ yaw: 0.6, pitch: 0.15, zoom: 1.5 });
    await M.secs(3.5);
  }, ['The lift\'s violet disc carrying the Courier up the vein from the pagoda hub, sparks falling off it, the crown\'s towers around.', 'The lift from the pagoda hub (level 9) up the vein to the Dragon Crown.', 'The last climb before the final boss (Lift in src/core/rides.ts; PAGODA.crownY in src/world/rail.ts).']),
  FE('dragon-line-dock', 'A Dragon Line dock', async (M, A) => {
    A.clear(); A.story('mq14_foundry');
    const d = A.at('dock_2');
    await A.go(2, d.x + 2.5, d.z + 2.5, MS.ang(d.x + 2.5, d.z + 2.5, d.x, d.z));
    M.cam({ pos: [d.x + 9, d.y + 5, d.z + 9], at: [d.x, d.y + 2, d.z], fov: 62 });
    await M.secs(1.2);
  }, ['The Rust Foundry\'s Dragon Line dock: a gold frame on the rim with a column of green light rising from it and green lamps around, the "Call the Dragon Line" button up.', 'The Dragon Line dock on the Rust Foundry, level 2.', '"The Dragon Line: fast travel between the levels you have found" (ZONE-DESCRIPTION.md, Getting around); docks are dock_1..dock_9 (src/game/data/interactables.ts).']),
  FE('dragon-line-ride', 'Riding the Dragon Line', async (M, A) => {
    A.clear(); A.story('mq14_foundry');
    await A.go(5, 35, -35, MS.ang(35, -35, 38, -38));
    M.cam({ yaw: MS.ang(35, -35, 38, -38) + Math.PI + 0.3, pitch: 0.0, zoom: 1.3 });
    await M.secs(0.5);
    A.g.travel(2);
    await M.frames(4);
  }, ['The moment the Dragon Line is called: a green ring bursts out round the Courier and sparks rise before the fade.', 'At the level 5 dock (38, -38), the instant the Dragon Line is called to the Rust Foundry.', 'The line\'s green burst and the fade cover the level change (Game.travel, src/core/game.ts).']),
  // ---- the stack itself
  FE('sky-screen', 'The sky screen overhead', async (M, A) => {
    A.clear(); A.story('mq05_red_pole');
    await A.go(4, 0, -60, Math.PI);
    const f = A.floorY(4);
    M.cam({ pos: [0, f + 2, -52], at: [0, f + 40, -90], fov: 70 });
    await M.secs(1.2);
  }, ['Weak: looking straight up under the market\'s gate: its 夜市 neon, lanterns and wires; the sky screen itself is mostly behind the arch.', 'The Lantern Market, level 4, looking straight up.', '"Every level feels like the ground: a real street, a sky screen overhead" (ZONE-DESCRIPTION.md, Shape); THEMES in src/world/theme.ts give each level its sky.']),
  FE('levels-below', 'The levels below, down the Throat', async (M, A) => {
    A.clear(); A.story('mq07_opera');
    await A.go(6, -33, 33, Math.PI * 0.75);
    const f = A.floorY(6);
    M.cam({ pos: [-30, f + 6, 30], at: [0, f - 100, 0], fov: 72 });
    await M.secs(1.5);
  }, ['Straight down over the rim\'s railing: the Heart Pavilion\'s roof on level 5 far below, the Throat\'s walls lit with the windows of the levels between.', 'The Throat\'s south rim on the Teahouse Terraces, level 6, looking down; the wide takes look from just inside the railing, over the well itself.', 'Only the level you stand on is built in full; the others show as lit shaft impostors (City in src/world/city.ts, shaft.ts).'], { lens: { l: { pos: [-25, 283, 25] }, d: { pos: [-25, 283, 25] } } }),
  // ---- the world's life
  FE('crowd', 'The market crowd', async (M, A) => {
    A.clear(); A.story('mq05_red_pole'); A.natural(true);
    await A.go(4, 0, -50, Math.PI);
    M.cam({ yaw: 0.1, pitch: -0.05, zoom: 1.6 });
    await M.secs(6);
  }, ['Walkers on the market street by the 夜市 gate, the Courier among them under the lantern lines.', 'The Lantern Market street, level 4.', '"Alive and dense" (README.md, The bar); walkers fill the streets of the active level (Crowd in src/core/crowd.ts).']),
  FE('lantern-festival', 'Happening: the Lantern Festival', (M, A) => FS.happening(M, A, 'lantern_festival', 5, 0, 120, Math.PI, { pitch: 0.2, secs: 1.3 }),
    ['The festival\'s banner, 元宵燈會 LANTERN FESTIVAL, "Lanterns go up the length of the street and riddles hang under every one", over the square, its tracker card under the quest.', 'Nine Dragon Square, level 5, during the Lantern Festival.', '"Lanterns go up the length of the street and riddles hang under every one" (src/game/data/happenings.ts).']),
  FE('ghost-procession', 'Happening: the Ghost Procession', (M, A) => FS.happening(M, A, 'ghost_procession', 3, 0, 124, Math.PI, { secs: 6 }),
    ['A paper bride hopping in beside the Courier on Paper Offering Street, the Ghost Procession\'s tracker ("Break up the ghost wedding") under the quest.', 'Paper Offering Street, level 3.', '"A wedding of the dead hops down Paper Offering Street" (src/game/data/happenings.ts).'], { fastPump: false }),
  FE('market-rush', 'Happening: the Midnight Rush', (M, A) => FS.happening(M, A, 'market_rush', 4, 0, -50, Math.PI, { secs: 5 }),
    ['The Midnight Rush\'s tracker ("Beat back the looters") under the quest card, the Courier at the market gate with a tough on the right.', 'The Lantern Market, level 4.', '"A crate of contraband neon lands in the market. Every stall-holder, thief and tough on the level goes for it" (src/game/data/happenings.ts).']),
  FE('triad-raid', 'Happening: a Neon Visor raid', (M, A) => FS.happening(M, A, 'triad_raid', 6, 0, -76, Math.PI, { secs: 5 }),
    ['A Visor crew round the Courier on the terrace by the Opera Stage, the raid\'s tracker ("Send the Visor crew packing") at the right.', 'The Teahouse Terraces, level 6.', '"Visor crews sweep the street to collect protection money" (src/game/data/happenings.ts).']),
  FE('steam-burst', 'Happening: the Steam Burst', (M, A) => FS.happening(M, A, 'steam_burst', 2, 40, -40, Math.PI, { secs: 4 }),
    ['Steam and a welder\'s flare glowing white beside the Courier in the foundry, the Steam Burst\'s tracker ("Cut down the welders in the steam") at the right.', 'The Rust Foundry, level 2.', '"The pumps choke and the pipes blow. White steam fills the streets" (src/game/data/happenings.ts).']),
  FE('typhoon-signal', 'Happening: Typhoon Signal No. 10', (M, A) => FS.happening(M, A, 'typhoon', 9, -90, 104, Math.PI, { secs: 4, pitch: 0.12 }),
    ['Typhoon Signal No. 10\'s tracker ("Silence the monks calling the storm") over the Antenna Forest, the rain driving across the masts.', 'The Antenna Forest, level 9.', '"Rain goes sideways, the antennas scream, and no umbrella will hold" (src/game/data/happenings.ts); the storm is Weather\'s typhoon (src/core/weather.ts).']),
  // ---- story and RPG
  FE('dragon-seal', 'A Dragon Seal', async (M, A) => {
    A.clear(); A.story('mq05_red_pole');
    const s = A.at('market_cross'); s.z -= 6;
    await A.go(4, s.x, s.z + 5, Math.PI);
    M.cam({ yaw: 0.25, pitch: 0.02, zoom: 1.2 });
    await M.secs(1.2);
  }, ['The Dragon Seal\'s marker at the Market Cross ahead of the Courier, the level\'s banner 燈籠夜市 LANTERN MARKET, "Discovered", overhead.', 'The Dragon Seal at the Market Cross, level 4.', 'One seal per level; relighting them is the main story\'s spine (seal_1..seal_9 in src/game/data/interactables.ts).']),
  FE('dungeon-door', 'A mini dungeon\'s door', async (M, A) => {
    A.clear(); A.story('mq19_fort');
    const d = A.at('fort_breach'), x = d.x + 4, z = d.z + 6;
    await A.go(1, x, z, MS.ang(x, z, d.x, d.z));
    M.cam({ yaw: MS.ang(x, z, d.x, d.z) + Math.PI, pitch: 0.05, zoom: 1.3 });
    await M.secs(1.2);
  }, ['The breach in the drowned fort\'s wall, its banner 寨缺 FORT BREACH, "Discovered", over the Sump\'s dark street.', 'The breach in the drowned fort\'s wall, level 1.', '"Three mini dungeons" (ZONE-DESCRIPTION.md, Quests); the fort is the first (DEFS in src/core/dungeons.ts).']),
  FE('loot', 'Loot from a kill', async (M, A) => {
    A.clear(); A.story('mq05_red_pole'); A.god(true);
    await A.go(4, 0, -62, Math.PI);
    A.arm('guandao', null, 'melee');
    const [e] = HS.foes(A, ['market_tough'], 2.6, { engaged: true });
    M.cam({ yaw: 0.5, pitch: -0.25, zoom: 1.1 });
    await M.secs(0.3);
    e.hp = 1;
    await HS.swing(M, A, 1, 30);
  }, ['The hit that drops a Market Tough: damage numbers, the body falling, and its XP and cash in the left-hand feed.', 'The Lantern Market, level 4, as a Market Tough falls.', 'Kills drop cash and items by loot table (RPG.applyDrops, src/game/rpg.ts; tables in src/game/data/loot.ts).']),
  FE('heal', 'Drinking a remedy', async (M, A) => {
    await square(M, A, 'mq05_red_pole');
    A.g.rpg.state.hp = Math.round(A.g.rpg.stats().maxHp * 0.4);
    A.g.rpg.giveItem('egg_tart', 3);
    await M.secs(0.3);
    A.hideClutter();
    await A.tap('heal', M, 2);
    await M.frames(10);
  }, ['An Egg Tart eaten at 40% health: the "+ Egg Tart" toast in green and green sparks round the Courier\'s feet.', 'Nine Dragon Square, level 5, at 40% health.', 'The heal button drinks the best remedy in the bag (Game.usePotion, src/core/game.ts; items in src/game/data/items.ts).']),
);

MEDIA_SHOTS.push(
  // ---- the foes, band by band (spawned unengaged so they stand for the picture)
  CB('band-1-3', 'Enemies, levels 1-3: the Rat Gang and rogue sweepers', 5, ['rat_tough', 'sweeper_bot', 'rat_shiv', 'sweeper_sparker'], lineup(), null,
    ['Two Rat Gang thugs and two rogue sweepers lined up on the square, a sweeper\'s spark charging on the left.', 'Taiping Ward, level 5 (0, 112).', 'The first band, on the start level (LEVELS in src/core/constants.ts; src/game/data/enemies.ts).']),
  CB('band-4-6', 'Enemies, levels 4-6: the Neon Visors', 4, ['visor_blade', 'market_tough', 'visor_gunner', 'pit_brawler', 'painted_face'], lineup({ spread: 0.36 }), null,
    ['A Neon Visor Blade, Market Tough, Visor Gunner, Pit Brawler and Painted-Face Assassin under the market\'s lanterns.', 'The Lantern Market, level 4 (0, -62).', 'The Lantern Market and Teahouse Terraces band (src/game/data/enemies.ts).']),
  CB('band-7-9', 'Enemies, levels 7-9: jiangshi and the Iron Rail gang', 3, ['wired_jiangshi', 'iron_rail_cutter', 'paper_bride', 'iron_rail_breaker', 'signal_drone'], lineup({ spread: 0.36 }), null,
    ['Wired jiangshi, a paper bride, Iron Rail Cutter and Breaker and a signal drone in the green of the Ghost Alleys.', 'Paper Offering Street, level 3 (0, 124).', '"Things that hop" (LEVELS); the Ghost Alleys and Rail City band (src/game/data/enemies.ts).']),
  CB('band-10-12', 'Enemies, levels 10-12: the Foundry and the porcelain guard', 8, ['rust_welder', 'porcelain_guard', 'scrap_mech', 'glaze_lancer', 'crane_drone'], lineup({ spread: 0.36, r: 7.5 }), null,
    ['Rust welders, porcelain guards, a scavenger mech and a crane drone in the pale Jade Garden.', 'The Jade Garden, level 8 (0, 142).', 'The Rust Foundry and Cloud Pavilions band (src/game/data/enemies.ts).']),
  CB('band-13-15', 'Enemies, levels 13-15: the drowned and the Golden Carp\'s staff', 1, ['drowned_one', 'carp_waiter', 'ghost_soldier', 'carp_bouncer', 'sump_jiangshi'], lineup({ spread: 0.36, r: 7.5 }), null,
    ['A Drowned One, a Golden Carp waiter and bouncer, a ghost of the garrison and a bloated jiangshi by the Sump\'s dock.', 'The Sump Dock, level 1 (0, 84).', 'The Sump band: drowned, fort ghosts and Golden Carp staff (src/game/data/enemies.ts).']),
  CB('band-16-20', 'Enemies, levels 16-20: the Crown', 9, ['storm_monk', 'crown_hornet', 'pagoda_warden', 'wire_acolyte', 'coil_warden'], lineup({ spread: 0.36, r: 7.5 }), null,
    ['Storm monks, a crown hornet, a pagoda warden and a coil warden among the masts of the Antenna Forest.', 'The Antenna Forest, level 9 (-90, 104).', 'The Crown band and the endgame (src/game/data/enemies.ts).']),
  // ---- rares and elites
  CB('rare', 'A rare: the Rat Gang Big Brother', 5, ['rat_tough'], lineup({ rare: true, r: 4.5, zoom: 1.2, turn: 0.28 }), null,
    ['Rat Gang Big Brother, a rare in a gold-tinted jacket, his own name over his bar.', 'Taiping Ward, level 5.', 'Each common type has a rare variant with its own name, tint and better loot (rare in src/game/data/enemies.ts; forceRare in balance.ts).']),
  CB('rare-sweeper', 'A rare: the Gilded Sweeper', 5, ['sweeper_bot'], lineup({ rare: true, r: 4.5, zoom: 1.2, turn: 0.28 }), null,
    ['The Gilded Sweeper, a rare sweeper bot in gold, on the wet stone of the square.', 'Taiping Ward, level 5.', 'A rare sweeper in gold (src/game/data/enemies.ts).']),
  CB('elite-red-pole', 'Elite: Red Pole Kwan', 4, ['red_pole_kwan'], lineup({ r: 5, zoom: 1.2, turn: 0.28, story: 'mq05_red_pole' }), null,
    ['Red Pole Kwan, the Neon Visors\' enforcer, red-lit in the market with his name over his bar.', 'The Lantern Market, level 4.', 'The Red Pole is the mq05_red_pole fight; elites carry their own health and damage multipliers (src/game/data/enemies.ts).']),
  CB('elite-ossuary', 'Elite: the Elder of the Ossuary', 3, ['ossuary_elder'], lineup({ r: 6, zoom: 1.2, turn: 0.28, pitch: 0.06 }), null,
    ['The Elder of the Ossuary in its robe on the green street, its long bar labelled.', 'Paper Offering Street, level 3.', 'The elite of mq11_ossuary (src/game/data/enemies.ts).']),
  CB('elite-slag-king', 'Elite: the Slag King', 2, ['slag_king'], lineup({ r: 6, zoom: 1.2, turn: 0.28, pitch: 0.06, at: [40, -40, Math.PI] }), null,
    ['Weak: in portrait the Slag King, White Hot, stands half behind the Courier in the foundry\'s orange light; in landscape and desktop he stands clear beside him, his name and bar over him.', 'The Rust Foundry, level 2 (40, -40).', 'The foundry\'s elite welder (src/game/data/enemies.ts).']),
  CB('elite-hollow-emperor', 'Elite: the Hollow Emperor', 9, ['hollow_emperor'], lineup({ r: 6, zoom: 1.2, turn: 0.28, pitch: 0.08, level: 20, story: 'mq22_nine_coils' }), null,
    ['The Hollow Emperor, a robed elite, among the masts of the Crown, its level-20 bar labelled.', 'The Antenna Forest, level 9.', 'An endgame elite on the Crown (src/game/data/enemies.ts).']),
  // ---- bosses
  { id: 'combat/boss-drowned-general', title: 'Boss: the Drowned General', keep: true,
    async setup(M, A) { await BOSS.drowned(M, A); await M.secs(3); BOSS.face(M, A); await HS.swing(M, A, 2, 12); },
    what: 'Weak: the boss card 沉寨將軍 THE DROWNED GENERAL, "WHO WALKS MY WALL", and his bar over the Courier\'s swing; the General is a dark figure at the back of his hall.', where: 'The Drowned General\'s hall in the drowned fort, level 1 (-98, -148).', why: 'The first mini dungeon\'s boss (DEFS in src/core/dungeons.ts).' },
  { id: 'combat/boss-madam-xu', title: 'Boss: Madam Xu of the Golden Carp', keep: true,
    async setup(M, A) { await BOSS.start(M, A, 'restaurant'); await M.secs(3); BOSS.face(M, A); await HS.swing(M, A, 2, 12); },
    what: 'Weak: Madam Xu\'s card 金鯉徐夫人 over her bar on the gold-lit gaming floor; the room is tight, so the camera sits close behind the Courier and she is hard to make out.', where: 'The Golden Carp\'s gaming floor, level 1 (130, 172).', why: 'The second mini dungeon\'s boss (DEFS in src/core/dungeons.ts).' },
  { id: 'combat/boss-abbot', title: 'Boss: the Abbot of Wires', keep: true,
    async setup(M, A) { await BOSS.start(M, A, 'pagoda'); await M.secs(3); BOSS.face(M, A); await HS.swing(M, A, 2, 12); },
    what: 'The Abbot of Wires in violet among the pagoda\'s server racks, his card 線院方丈 "I AM THE PRAYER THAT RUNS FOREVER" over his bar.', where: 'The lowest tier of the server pagoda, under the Crown.', why: 'The third mini dungeon\'s boss (DEFS in src/core/dungeons.ts; PAGODA in src/world/rail.ts).' },
  { id: 'combat/dragon', title: 'The Dragon of Nine Coils', keep: true,
    async setup(M, A) { await BOSS.dragon(M, A); await M.secs(7); BOSS.face(M, A, { pitch: 0.3, zoom: 1.6 }); await M.frames(2); },
    what: 'The Dragon of Nine Coils, a long coiled body of red and cyan light, wrapping past the Courier on the Dragon Crown, the card 九龍 DRAGON OF NINE COILS, "Cut it apart".', where: 'The Dragon Crown, level 9, 34 m over the Crown (0, 472, 0), in the typhoon.', why: 'The final boss (mq22_nine_coils; src/core/dragon.ts).' },
  { id: 'combat/dragon-close', title: 'The Dragon of Nine Coils, close', keep: true,
    async setup(M, A) { await BOSS.dragon(M, A); await M.secs(9); BOSS.face(M, A, { pitch: 0.3, zoom: 1.8, turn: 0.35 }); await M.frames(2); },
    what: 'Two seconds on, the dragon\'s head swung in close over the Courier: gold horns, red fins and its cyan spine lit, a white glare at its brow, the name card fading under its bar.', where: 'The Dragon Crown, level 9.', why: 'It "circles in the storm, rakes the ring with its length, breathes lightning, and brings its head down on you" (src/core/dragon.ts).' },
);
