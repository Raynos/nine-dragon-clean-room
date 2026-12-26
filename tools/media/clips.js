// The clip list for docs/media/clips, in the kit's format (tools/media/README.md): id, title, secs, views, what, where, why; staged with the adapter
// and the helpers of trailer/stage.js (STAGE: moving lenses, steered walks, fights). Silent, 30 fps, 10 s at most.
// Views: p portrait phone, l landscape phone, d desktop. `hud: false` leaves the city alone in the picture.
const PI = Math.PI, W = -PI / 2, E = PI / 2, N = PI, D = PI / 180;
const CLIP = (name, o) => ({ id: 'clips/' + name, secs: 8, views: ['d'], hud: false, crf: 29, still: 20, ...o, async act(M, A) { await o.act?.call(this, M, A); } });
/** what every one begins with: a clean stage, him at `to` and the city round him standing */
const at = async (M, A, to, o = {}) => { const S = window.STAGE; S.loud(); S.clear(); A.press('jump', false); S.steer(null); M.camFree(); const m = await A.go(to, M, { most: 75, ...o }); A.clear(90); S.quiet(); return m; };
/** a head of a district before him, the fight begun */
const boss = async (M, A, place, id) => { const S = window.STAGE; S.loud(); S.clear(); M.camFree(); window.__foe = await S.boss(M, place, id); return window.__foe; };

const MEDIA_CLIPS = [
  // ============================================================ the city from the air
  CLIP('over-the-city', {
    title: 'Flying round the whole city', secs: 10, poster: 0.35, crf: 31,
    what: 'The city from outside: one block of towers, streets and bridges 500 m each way, standing alone over the lights of the plain, while the lens goes round its corner.',
    where: 'Outside the south-west corner', why: 'All of it is one open place, from the river at the bottom to the gardens on top.',
    async setup(M, A) { const S = STAGE; await at(M, A, [-430, 300, 460, 140], { flies: true, still: 30 }); this.lens = S.move(M, [{ pos: [-600, 330, 520], at: [0, 235, 0], fov: 44 }, { pos: [-330, 300, 640], at: [0, 235, 0], fov: 44 }, { pos: [40, 330, 700], at: [0, 228, 0], fov: 45 }], 11, { far: 2400, hero: false }); await M.secs(1); },
    act() { this.lens.go(); },
  }),
  // ============================================================ moving
  CLIP('umbrella-glide', {
    title: 'Under the umbrella, down to the Night Market', secs: 5.8, poster: 0.3,
    what: 'Ren Tao steps off the roofs over Dragon Gate Square, opens the umbrella, sinks past the rim and the cable cars and comes down over the Night Market.',
    where: 'Dragon Gate Square to the Night Market', why: 'Every ledge is a way down.',
    async setup(M, A) { const S = STAGE; await at(M, A, [-2, 268, 86, 180], { flies: true }); S.rig(M, (t) => { const p = S.feet, k = S.ease(t / 4); return { pos: [p[0] + 1.6 * k, p[1] + S.mix(0.9, 1.9, k), p[2] - S.mix(6.4, 4.6, k)], at: [p[0], p[1] + 1.45, p[2]], fov: 50 }; }, { live: true, quick: 0.2 }); },
    act(M, A) { const S = STAGE; A.stay(null); A.g.hero.fly(false); S.steer((t) => (t < 2.05 ? N : t < 2.7 ? 0 : null)); S.play([[0.15, () => A.press('jump', true)]]); },
  }),
  CLIP('hook-chain', {
    title: 'From hook to hook', secs: 4, poster: 0.3,
    what: 'From the square he throws the hook four times in a row and is up on the roofs beside it, the lanterns of the square under him.',
    where: 'The east side of Dragon Gate Square', why: 'The hook is the quickest way up, and every balcony holds it.',
    async setup(M, A) { const S = STAGE; await at(M, A, [19.6, 256.6, 97.6, 45], { flies: true }); S.rig(M, () => { const p = S.feet; return { pos: [p[0] + 4.11, p[1] + 2.89, p[2] + 0.72], at: [p[0], p[1] + 1.15, p[2]], fov: 50 }; }, { live: true, quick: 0.22 }); },
    act(M, A) { const S = STAGE; A.stay(null); A.g.hero.fly(false); S.hooks([[25.6, 267, 104.2], [25.6, 273, 114.2], [25.6, 272.9, 124.1]], { then: () => S.steer(-0.1) }); },
  }),
  // ============================================================ fighting
  CLIP('the-jian', {
    title: 'The blade', secs: 8, poster: 0.2,
    what: 'Two men on the ring street of the Drowned Market: he turns the cleaver aside, answers it, and takes the second man as he lunges.',
    where: 'Drowned Market, the ring', why: 'Every blow is shown before it falls, and each has its answer.',
    async setup(M, A) {
      const S = STAGE; await at(M, A, [126.2, 103.05, 113.8, 90]); this.a = S.foe('cleaver_boy', [128.4, 103.05, 113.8], { face: W, level: 2, hold: 1e9 }); this.b = S.foe('visor_blade', [133, 103.05, 113.2], { face: W, level: 1, hold: 1e9 });
      S.duel(M, () => (this.a.alive ? this.a : this.b), { side: -1, far: 3.4, most: 3.5, up: 1.7, room: { at: [126, 113.8], face: 0, aside: [-20, 20], ahead: [-4, 2.3] } }); await M.secs(0.6);
    },
    act(M, A) { const S = STAGE; S.play([[0.3, () => S.strike(this.a, 'chop', 0.8)], [2.7, () => S.strike(this.a, 'chop', 0.75)], [4.6, () => this.b.alive && S.strike(this.b, 'lunge', 0.8)], [6.6, () => this.b.alive && S.strike(this.b, 'slash', 0.7)]]); S.fights({ gap: 0.34, heavy: (t) => t > 3.6 && t < 4.4 }); },
  }),
  // ============================================================ the heads of the districts
  CLIP('boss-luk', {
    title: 'Luk of the stair porters', poster: 0.3,
    what: 'Luk swings his carrying pole with a full can at each end; Ren Tao turns it aside and cuts in between.',
    where: 'West Market, the porters\' yard', why: 'Every district has its head, and each fights with what he works with.',
    async setup(M, A) { const f = await boss(M, A, 'west-market', 'luk'); STAGE.duel(M, () => f, { side: 1 }); await M.secs(0.3); STAGE.fights({ who: () => f }); await M.secs(1); },
  }),
  CLIP('boss-tsang', {
    title: 'Tsang in the ring', poster: 0.3,
    what: 'Bare fists in the ring under the station: Tsang works from behind his gloves, and Ren Tao looks for the gap.',
    where: 'Under Station Road', why: 'Here the sword hangs on the rope, and one has to win without it.',
    async setup(M, A) { const f = await boss(M, A, 'station-road', 'tsang'); STAGE.duel(M, () => f, { side: 1, far: 3.3, most: 3.5, up: 2, low: 0.9 }); await M.secs(0.3); STAGE.fights({ who: () => f, reach: 1.7 }); await M.secs(1); },
  }),
  CLIP('boss-szeto', {
    title: 'Szeto and her rivets', poster: 0.3,
    what: 'White-hot rivets fly out of the dark deck; he goes in between them to the woman at the forge.',
    where: 'Sparrow Town, the gantry', why: 'What she throws is the only light there.',
    async setup(M, A) { const f = await boss(M, A, 'sparrow-town', 'szeto'), m = A.g.marks['sparrow-town/szeto']; STAGE.duel(M, () => f, { side: 1, front: 1.15, room: { at: [m.at.x, m.at.z], face: m.facing, aside: [-1.9, 1.9], ahead: [-1.2, 18] } }); await M.secs(0.3); STAGE.fights({ who: () => f }); await M.secs(1); },
  }),
  CLIP('boss-kwok', {
    title: 'Kwok in the great kitchen', poster: 0.3,
    what: 'Two cleavers across the kitchen of the Golden Carp, between the ranges and the hanging pans.',
    where: 'The Golden Carp, the kitchen', why: 'He doesn\'t wait: he has four hundred covers tonight.',
    async setup(M, A) { const f = await boss(M, A, 'golden-carp', 'kwok'); f.hp = f.maxHp * 0.53; STAGE.duel(M, () => f, { side: 1 }); await M.secs(0.3); STAGE.fights({ who: () => f }); await M.secs(1); },
  }),
  CLIP('boss-yeung', {
    title: 'Yeung in the long gallery', poster: 0.3,
    what: 'Yeung fences with a cup of tea in his other hand, half a step at a time.',
    where: 'The Four Towers, the long gallery', why: 'A duel with a rule: whoever spills his tea has lost his patience.',
    async setup(M, A) { const f = await boss(M, A, 'four-towers', 'yeung'); STAGE.duel(M, () => f, { side: 1 }); await M.secs(0.3); STAGE.fights({ who: () => f }); await M.secs(1); },
  }),
  // ============================================================ the life of the city
  CLIP('night-market', {
    title: 'The Night Market at work', secs: 10, poster: 0.4, crf: 31,
    what: 'He walks down the aisle of the Night Market: cooks at their pans, people shopping, lanterns and signs in the wet floor.',
    where: 'The Night Market', why: 'The city goes about its evening whether he is there or not.',
    async setup(M, A) { const S = STAGE; await at(M, A, [6, 226.05, 88.6, -90]); S.rig(M, () => { const p = S.feet; return { pos: [p[0] - 4.2, p[1] + 1.55, p[2] + 1.1], at: [p[0], p[1] + 1.25, p[2]], fov: 46 }; }, { live: true, quick: 0.08 }); await M.secs(1); },
    act() { STAGE.pace = 0.4; STAGE.path([[-14, 88.6]], {}); },
  }),
  CLIP('paper-dragon', {
    title: 'The paper dragon on the square', secs: 9, poster: 0.4, crf: 31,
    what: 'Twenty metres of lit paper on nine poles go round Dragon Gate Square after the pearl, over the heads of the people who stopped to look.',
    where: 'Dragon Gate Square', why: 'The gate and the square are named after it.',
    async setup(M, A) { const S = STAGE; await at(M, A, [13.6, 250.05, 108, 200]); S.dragon.t = 51 + 50 / 1.02; S.rig(M, (t) => { const p = S.dragon.head.pos, k = S.even(t / 11); return { pos: [p.x + S.mix(5.2, 3.6, k), S.mix(251.4, 251.9, k), p.z - S.mix(2.6, 2.4, k)], at: [p.x - 0.6, 252.1, p.z], fov: 50 }; }, { live: true, quick: 0.1 }); await M.secs(2); },
  }),
  CLIP('iron-flower', {
    title: 'The iron flower', secs: 8, poster: 0.55, crf: 30,
    what: 'In the yard under the iron stair a founder dips his ladle and flings the melted iron up: it opens over the yard and comes down as sparks round Ren Tao.',
    where: 'The Foundry, the yard under the iron stair', why: 'Whoever brings him old pans gets it five times in a row.',
    async setup(M, A) { const S = STAGE; await at(M, A, [-162.2, 64.05, 228.4, 220]); this.lens = S.move(M, [{ pos: [-165.6, 64.9, 233], at: [-161, 67.1, 225.4], fov: 60 }, { pos: [-165.1, 65.2, 232.3], at: [-160.9, 67, 225.4], fov: 60 }], 9); this.f = await S.flower(M); await M.secs(1); this.f.next(1.2); },
    act() { this.lens.go(); STAGE.pace = 0.35; STAGE.path([[-164.2, 231.2]]); },
  }),
  CLIP('carousel', {
    title: 'The carousel', secs: 8, poster: 0.4, crf: 30,
    what: 'The carousel turns in its yard by the river with people on its animals, and he walks round it.',
    where: 'Carousel Yard', why: 'A place with nothing to do in it but look.',
    async setup(M, A) { const S = STAGE; await at(M, A, [36, 64.05, -48, 200]); this.lens = S.move(M, [{ pos: [35.4, 65.4, -42.2], at: [30, 66, -57], fov: 50 }, { pos: [25, 65.6, -42.5], at: [30, 66, -57], fov: 50 }], 9); await M.secs(1); },
    act() { this.lens.go(); STAGE.pace = 0.35; STAGE.path([[31, -46.5], [24, -48.5]]); },
  }),
  // ============================================================ more ways through it
  CLIP('dash-and-leap', {
    title: 'A run over the Kite Roofs', secs: 6, poster: 0.35,
    what: 'He runs over the roofs behind the kite makers\' street, leaps down from one to the next, and dashes in the air where a leap alone falls short; behind him stands the wind engine.',
    where: 'Kite Roofs', why: 'He never has to stop.',
    async setup(M, A) { const S = STAGE; await at(M, A, [189.1, 410.1, -167, 0]); S.rig(M, () => { const p = S.feet; return { pos: [p[0] + 1.8, p[1] + 1.3, p[2] + 5.4], at: [p[0], p[1] + 1.3, p[2]], fov: 50 }; }, { live: true, quick: 0.16 }); },
    act(M, A) { const S = STAGE; S.path([[189.2, -158], [189.6, -148], [190.7, -138], [192, -128], [193.4, -119], [195, -106], [196.6, -101]]); A.press('sprint', true); S.when([[(p) => p.z > -161.6, () => S.tap('jump', 0.12)], [(p) => p.z > -150.9, () => S.tap('jump', 0.14)], [(p) => p.z > -146.6, () => S.tap('dodge')], [(p) => p.z > -131.2, () => S.tap('jump', 0.14)], [(p) => p.z > -126.8, () => S.tap('dodge')], [(p) => p.z > -114.4, () => S.tap('jump', 0.14)]]); },
  }),
  CLIP('wind-column', {
    title: 'Up on the wind', secs: 4.6, poster: 0.6, views: ['p'],
    what: 'He leaps from the lip into the rising wind, opens the umbrella and is carried up past the kites.',
    where: 'Kite Roofs, the lip', why: 'Up here an umbrella also goes up.',
    async setup(M, A) { const S = STAGE; await at(M, A, [169.6, 395.1, -157.6, -90]); S.rig(M, (t) => { const p = S.feet, k = S.ease(t / 7); return { pos: [p[0] - S.mix(3.4, 2.5, k), p[1] + S.mix(1.2, 0.7, k), p[2] - S.mix(1.8, 2.3, k)], at: [p[0], p[1] + 1.4, p[2]], fov: 68 }; }, { live: true, quick: 0.16 }); },
    act(M, A) { const S = STAGE; S.path([[164.8, -158]], { near: 1.2 }); S.play([[0.35, () => S.tap('jump')], [0.8, () => A.press('jump', true)]]); },
  }),
  CLIP('lantern-sweep', {
    title: 'Lantern Sweep and Nine Dragons', secs: 6.5, poster: 0.6,
    what: 'Four men close round him before the carousel: the sweep throws them back, and as they come again the shockwave of Nine Dragons takes them off their feet.',
    where: 'Carousel Yard', why: 'Techniques come with his level, and the last one has to be earned blow by blow.',
    async setup(M, A) {
      const S = STAGE; await at(M, A, [30.5, 64.05, -46.2, 20]); S.learned(5); const h = A.g.hero.pos;
      this.f = [[2.4, 0.3, 'cleaver_boy'], [-2.3, 0.8, 'cleaver_boy'], [-0.7, -2.3, 'painted_knife'], [2.6, -3.2, 'runner']].map(([x, z, k]) => S.foe(k, [h.x + x, h.y + 0.05, h.z + z], { face: Math.atan2(-x, -z), level: 6, hold: 1e9 }));
      this.lens = S.move(M, [{ pos: [33.4, 65.5, -40.9], at: [30.5, 65.4, -46.8], fov: 50 }, { pos: [28.2, 65.9, -40.4], at: [30.5, 65.4, -46.8], fov: 50 }], 7.5); await M.secs(0.6);
    },
    act(M, A) { const S = STAGE, F = A.g.fight.fighter; this.lens.go(); S.play([[0.4, () => this.f.forEach((f, i) => S.strike(f, '', 1.3 + i * 0.2))], [1.05, () => F.useSkill('sweep')], [2.2, () => this.f.forEach((f) => f.hold(0))], [3.9, () => { F.arts.charge = 1; F.useSkill('ultimate'); }]]); },
  }),
  CLIP('the-dive', {
    title: 'Head first', secs: 5, poster: 0.35,
    what: 'He lets himself fall between the towers, head first, past the Night Market and on towards the lights of the bottom streets, and opens the umbrella.',
    where: 'Beside the Night Market', why: 'The city goes 400 m down, and no fall ends the game: the umbrella catches it.',
    async setup(M, A) {
      const S = STAGE; await at(M, A, [-52, 330, 62, 180], { flies: true, still: 30 });
      S.rig(M, (t) => { const p = S.feet, k = S.ease(t / 5), o = [p[0] + 0.7, p[1] + S.mix(4.2, 3.4, k), p[2] + 1.3]; return { pos: o, at: [o[0] - 2.4, o[1] - 30, o[2] - 9.4], fov: 68, roll: S.mix(-0.1, 0.3, k) }; }, { live: true, quick: 0.6, far: 2400 });
    },
    act(M, A) { const S = STAGE; S.drop('dive', 6); S.play([[3.9, () => A.press('jump', true)]]); },
  }),
  CLIP('boss-tsui', {
    title: 'Tsui in her rehearsal loft', poster: 0.35,
    what: 'Tsui has written down the three things he does most, and answers each of them; the cards hang on the wall behind her.',
    where: 'Goodnight Bridge, the loft', why: 'She can only be beaten with what he has not shown her yet.',
    async setup(M, A) { const f = await boss(M, A, 'goodnight-bridge', 'tsui'); STAGE.duel(M, () => f, { side: 1 }); await M.secs(0.3); STAGE.fights({ who: () => f }); await M.secs(1); },
  }),
  CLIP('rain-on-the-quay', {
    title: 'A shower on the quay', secs: 8, poster: 0.5, weather: 'rain', crf: 32,
    what: 'Rain over Riverside: he walks along the wet quay under the pink lamps, and people stand under the awnings.',
    where: 'Riverside, the quay', why: 'A shower changes a street for a few minutes, and who lives there with it.',
    async setup(M, A) { const S = STAGE; await A.weather('rain'); await at(M, A, [-63, 64.05, -92, 180]); A.rain(true); S.rig(M, () => { const p = S.feet; return { pos: [p[0] + 1.3, p[1] + 1.4, p[2] - 4.4], at: [p[0], p[1] + 1.3, p[2]], fov: 46 }; }, { live: true, quick: 0.08 }); await M.secs(1); },
    act() { STAGE.pace = 0.4; STAGE.path([[-62, -112]]); },
  }),
  CLIP('cloud-gardens', {
    title: 'The gardens on top', secs: 8, poster: 0.5,
    what: 'He walks along the balustrade of the Cloud Gardens; behind it the towers stand in the evening light, and kites fly between them.',
    where: 'Cloud Gardens', why: 'Open sky and bright windows at the top, where the streets below never see either.',
    async setup(M, A) { const S = STAGE; await at(M, A, [208.6, 412.1, -141, 0]); S.rig(M, () => { const p = S.feet; return { pos: [p[0] + 3.4, p[1] + 1.4, p[2] + 3.2], at: [p[0], p[1] + 1.35, p[2]], fov: 46 }; }, { live: true, quick: 0.08 }); await M.secs(1); },
    act() { STAGE.pace = 0.4; STAGE.path([[208.6, -118]]); },
  }),
  // ============================================================ the story's own rides
  CLIP('train-roof', {
    title: 'On the roof of the 6:10', secs: 8, poster: 0.35, from: 'm2.king.king', stand: [187, 285.05, -3.4],
    what: 'On the roof of a running train the Rail King comes at him with his staff, the city streaming past on both sides.',
    where: 'Mission 2, the 6:10', why: 'The train is a road too, and somebody else\'s.',
    async setup(M, A) { const S = STAGE; S.loud(); S.clear(); this.f = () => A.g.fight.foes.filter((f) => f.alive).sort((a, b) => b.maxHp - a.maxHp)[0]; if (!await M.until(this.f, 1800)) throw new Error('nobody on the roof'); S.duel(M, this.f, { side: 1 }); await M.secs(1); S.fights({ who: this.f }); await M.secs(1); },
  }),
  CLIP('zhen-lands', {
    title: 'Two swords on the cable car', secs: 8, poster: 0.35, from: 'm1.zhen.fight',
    what: 'On the roof of the cable car over the gorge, Ren Tao and Zhen cross blades between the lit cliffs of houses.',
    where: 'Mission 1, the cable car', why: 'She taught him; she only needs one hand.',
    async setup(M, A) { const S = STAGE; S.loud(); S.clear(); this.f = () => A.g.fight.foes.find((f) => f.alive); if (!await M.until(this.f, 1800)) throw new Error('nobody on the roof'); S.duel(M, this.f, { side: 1 }); await M.secs(1); S.fights({ who: this.f }); await M.secs(1); },
  }),
  // ============================================================ on the phone
  CLIP('phone-upright', {
    title: 'Played upright', secs: 10, views: ['p'], hud: true, poster: 0.5, crf: 30,
    what: 'Upright on a phone, both thumbs shown: he runs to the edge of the square, leaps, opens the umbrella and sails down.',
    where: 'Dragon Gate Square', why: 'The whole game under two thumbs.',
    async setup(M, A) { await at(M, A, [-3, 250.05, 98, 180]); M.cam({ yaw: PI, pitch: -0.12 }); await M.secs(0.6); },
    act(M, A) { const S = STAGE; M.camFree(); S.play([[0.3, () => S.stick(0, 1)], [2.6, () => S.touch('jump', 0.12)], [3.2, () => S.touch('jump', 5.5)], [4.5, () => S.stick(0.5, 0.85)], [6.5, () => S.stick(0, 1)], [9.2, () => S.stick(null)]]); },
  }),
  CLIP('phone-wide', {
    title: 'Played wide', secs: 10, views: ['l'], hud: true, poster: 0.35, crf: 30,
    what: 'Held wide, both thumbs shown: two men come at him on the ring street, he parries, cuts and dodges.',
    where: 'Drowned Market, the ring', why: 'The same city and the same fights on a phone.',
    async setup(M, A) {
      const S = STAGE; await at(M, A, [124, 103.05, 113.9, 90]); S.loud(); this.a = S.foe('cleaver_boy', [129.5, 103.05, 113.6], { face: W, level: 1 }); this.b = S.foe('cleaver_boy', [132.5, 103.05, 113], { face: W, level: 1 }); M.cam({ yaw: E, pitch: -0.1 }); await M.secs(0.3);
    },
    act(M, A) {
      const S = STAGE, F = A.g.fight, h = A.g.hero; M.camFree(); S.stick(0, 1); let next = 1.1, on = true;
      S.on((t) => { const f = F.foes.filter((x) => x.alive).sort((a, b) => Math.hypot(a.pos.x - h.pos.x, a.pos.z - h.pos.z) - Math.hypot(b.pos.x - h.pos.x, b.pos.z - h.pos.z))[0]; if (on && (!f || Math.hypot(f.pos.x - h.pos.x, f.pos.z - h.pos.z) < 2.6)) { S.stick(null); on = false; } const due = F.director.tells.find((x) => !x.struck && !x.cancelled && !x.done && x.strikeAt > F.time && x.strikeAt - F.time < 0.13); if (due) { S.touch('parry', 0.12); next = t + 0.3; } else if (f && t > next && Math.hypot(f.pos.x - h.pos.x, f.pos.z - h.pos.z) < 3 && !F.director.tells.some((x) => !x.struck && !x.cancelled && !x.done && x.strikeAt - F.time < 0.4)) { S.touch('attack', 0.1); next = t + 0.42; } return true; });
    },
  }),
];
