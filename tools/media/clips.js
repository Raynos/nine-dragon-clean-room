// The clip list for docs/media/clips, in the kit's format (tools/media/README.md): id, title, secs, views, what, where, why; staged with the adapter
// and the helpers of trailer/stage.js (STAGE: moving lenses, steered walks, fights). Silent, 30 fps, 10 s at most.
// Views: p portrait phone, l landscape phone, d desktop. `hud: false` leaves the city alone in the picture.
const PI = Math.PI, W = -PI / 2, E = PI / 2, N = PI, D = PI / 180;
// `lead`: simulation frames (60 a second) that go by between the start of the stunt and the first frame of the film
const CLIP = (name, o) => ({ id: 'clips/' + name, secs: 8, views: ['d'], hud: false, crf: 29, still: 20, ...o, async act(M, A) { await o.act?.call(this, M, A); } });
/** what every one begins with: a clean stage, him at `to` and the city round him standing */
const at = async (M, A, to, o = {}) => { const S = window.STAGE; S.loud(); S.clear(); A.press('jump', false); S.steer(null); M.camFree(); const m = await A.go(to, M, { most: 75, ...o }); A.clear(90); S.quiet(); return m; };
/** a head of a district before him, the fight begun */
const boss = async (M, A, place, id) => { const S = window.STAGE; S.loud(); S.clear(); M.camFree(); window.__foe = await S.boss(M, place, id); return window.__foe; };

const MEDIA_CLIPS = [
  // ============================================================ the city from the air
  CLIP('over-the-city', {
    title: 'Flying round the whole city', secs: 10, poster: 0.35, crf: 31,
    what: 'The whole city from outside at dusk: one block of towers, streets and bridges 500 m each way, standing in the water of a harbour, with a far shore of lit houses and dark mountains behind it. The lens goes round its corner.',
    where: 'Outside the south-west corner', why: 'All of it is one open place, from the river at the bottom to the gardens on top.',
    async setup(M, A) { const S = STAGE; await at(M, A, [-430, 300, 460, 140], { flies: true, still: 30 }); this.lens = S.move(M, [{ pos: [-600, 330, 520], at: [0, 235, 0], fov: 44 }, { pos: [-330, 300, 640], at: [0, 235, 0], fov: 44 }, { pos: [40, 330, 700], at: [0, 228, 0], fov: 45 }], 11, { far: 2400, hero: false }); await M.secs(1); },
    act() { this.lens.go(); },
  }),
  // ============================================================ moving
  CLIP('umbrella-glide', {
    title: 'Under the umbrella, down to the Night Market', secs: 3.9, poster: 0.3,
    what: 'Ren Tao hangs under the umbrella over Dragon Gate Square, sinks past the gate and the edge of the square while a cable car goes by, and comes down on the wet floor of the Night Market. The paper dragon goes along the bridge behind him.',
    where: 'Dragon Gate Square to the Night Market', why: 'One glide goes from one street to the one under it, with no loading between.',
    async setup(M, A) { const S = STAGE; await at(M, A, [-2, 268, 86, 180], { flies: true }); S.rig(M, (t) => { const p = S.feet, k = S.ease(t / 4); return { pos: [p[0] + 1.6 * k, p[1] + S.mix(0.9, 1.9, k), p[2] - S.mix(6.4, 4.6, k)], at: [p[0], p[1] + 1.45, p[2]], fov: 50 }; }, { live: true, quick: 0.2 }); },
    act(M, A) { const S = STAGE; A.stay(null); A.g.hero.fly(false); S.steer((t) => (t < 2.05 ? N : t < 2.7 ? 0 : null)); S.play([[0.15, () => A.press('jump', true)]]); },
  }),
  CLIP('hook-chain', {
    title: 'From hook to hook', secs: 2.2, lead: 34, poster: 0.3,
    what: 'He throws the hook three times and flies from roof edge to roof edge above Dragon Gate Square, his scarf behind him, the lit towers and the great bridge at his back; he ends on the last edge, the street far under his feet. Weak: the roofs themselves are dark.',
    where: 'The east side of Dragon Gate Square', why: 'The hook is the quickest way up, and every roof edge holds it.',
    async setup(M, A) { const S = STAGE; await at(M, A, [19.6, 256.6, 97.6, 45], { flies: true }); S.rig(M, () => { const p = S.feet; return { pos: [p[0] + 3.3, p[1] + 1.7, p[2] + 2.4], at: [p[0], p[1] + 1.35, p[2]], fov: 52 }; }, { live: true, quick: 0.22 }); },
    act() { STAGE.drop('move', 0); STAGE.hooks([[25.6, 267, 104.2], [25.6, 273, 114.2], [25.6, 272.9, 124.1]]); },
  }),
  // ============================================================ fighting
  CLIP('the-jian', {
    title: 'The blade', secs: 5.2, poster: 0.2,
    what: 'On the wet ring street of the Drowned Market a man comes at him with a cleaver. He turns it aside, answers it and drives the man back before the lit fish tanks, while the stallkeepers crouch along the wall.',
    where: 'Drowned Market, the ring', why: 'Every blow is shown before it falls, and each has its answer.',
    async setup(M, A) {
      const S = STAGE; await at(M, A, [126.2, 103.05, 113.8, 90]); this.a = S.foe('cleaver_boy', [128.4, 103.05, 113.8], { face: W, level: 2, hold: 1e9 }); this.b = S.foe('visor_blade', [133, 103.05, 113.2], { face: W, level: 1, hold: 1e9 });
      S.duel(M, () => (this.a.alive ? this.a : this.b), { side: -1, far: 3.4, most: 3.5, up: 1.7, room: { at: [126, 113.8], face: 0, aside: [-20, 20], ahead: [-4, 2.3] } }); await M.secs(0.6);
    },
    act(M, A) { const S = STAGE; S.play([[0.3, () => S.strike(this.a, 'chop', 0.8)], [2.7, () => S.strike(this.a, 'chop', 0.75)], [4.6, () => this.b.alive && S.strike(this.b, 'lunge', 0.8)], [6.6, () => this.b.alive && S.strike(this.b, 'slash', 0.7)]]); S.fights({ gap: 0.34, heavy: (t) => t > 3.6 && t < 4.4 }); },
  }),
  // ============================================================ the heads of the districts
  CLIP('boss-luk', {
    title: 'Luk of the stair porters', secs: 7, lead: 30, poster: 0.3,
    what: 'Luk swings his carrying pole with a full can at each end, high and low; Ren Tao goes under it, turns it aside and cuts in between. The lanterns of the market hang behind them.',
    where: 'West Market, the porters\' yard', why: 'The first head of a district, and his tools are his weapon.',
    async setup(M, A) { const f = await boss(M, A, 'west-market', 'luk'); STAGE.duel(M, () => f, { side: 1 }); await M.secs(0.3); STAGE.fights({ who: () => f }); await M.secs(1); },
  }),
  CLIP('boss-tsang', {
    title: 'Tsang in the ring', poster: 0.3,
    what: 'Bare hands against boxing gloves, in a ring under the station, the jian left stuck in the floor by the ropes: Ren Tao sends Tsang reeling, and Tsang comes back behind his guard.',
    where: 'Under Station Road', why: 'A fight with other rules: no blade.',
    async setup(M, A) { const f = await boss(M, A, 'station-road', 'tsang'); STAGE.duel(M, () => f, { side: 1, far: 3.3, most: 3.5, up: 2, low: 0.9 }); await M.secs(0.3); STAGE.fights({ who: () => f, reach: 1.7 }); await M.secs(1); },
  }),
  CLIP('boss-szeto', {
    title: 'Szeto and her rivets', secs: 6.8, poster: 0.3,
    what: 'On a dark deck lit by hot rivets, Szeto goes for him with long tongs and throws a glowing rivet past him between two blows; he stays close with the blade.',
    where: 'Sparrow Town, the gantry', why: 'She fights at two distances, and both are hot.',
    async setup(M, A) { const f = await boss(M, A, 'sparrow-town', 'szeto'), m = A.g.marks['sparrow-town/szeto']; STAGE.duel(M, () => f, { side: 1, front: 1.15, room: { at: [m.at.x, m.at.z], face: m.facing, aside: [-1.9, 1.9], ahead: [-1.2, 18] } }); await M.secs(0.3); STAGE.fights({ who: () => f }); await M.secs(1); },
  }),
  CLIP('boss-yeung', {
    title: 'Yeung in the long gallery', poster: 0.3,
    what: 'Yeung fences with a cup of tea in his other hand, half a step at a time, along the gilded panels of the long gallery. An orange line shows where his thrust will go.',
    where: 'The Four Towers, the long gallery', why: 'He is the one who never hurries, and it has to be read.',
    async setup(M, A) { const f = await boss(M, A, 'four-towers', 'yeung'); STAGE.duel(M, () => f, { side: 1 }); await M.secs(0.3); STAGE.fights({ who: () => f }); await M.secs(1); },
  }),
  // ============================================================ the life of the city
  CLIP('night-market', {
    title: 'The Night Market at work', secs: 7.8, poster: 0.74, crf: 31,
    what: 'He walks up the aisle of the Night Market toward the lens: cooks and shoppers at the stalls on both sides, lanterns and signs in the wet floor, and a woman at the candy floss wheel at the end. Weak: a passer-by crosses close to the lens.',
    where: 'The Night Market', why: 'Most of the city is at work, not fighting.',
    async setup(M, A) { const S = STAGE; await at(M, A, [6, 226.05, 88.6, -90]); S.alone(1.6); S.rig(M, () => { const p = S.feet; return { pos: [p[0] - 4.2, p[1] + 1.55, p[2] + 1.1], at: [p[0], p[1] + 1.25, p[2]], fov: 46 }; }, { live: true, quick: 0.08 }); await M.secs(1); },
    act() { STAGE.pace = 0.4; STAGE.path([[-14, 88.6]], {}); },
  }),
  CLIP('paper-dragon', {
    title: 'The paper dragon on the square', secs: 4.6, poster: 0.5, crf: 30,
    what: 'The paper dragon comes round Dragon Gate Square after the lit pearl, over the heads of its bearers; people watch from a bench, and a paper fish swims in behind.',
    where: 'Dragon Gate Square', why: 'It goes round whether he is there or not.',
    async setup(M, A) { const S = STAGE; await at(M, A, [13.6, 250.05, 108, 200]); S.alone(2.6); S.dragon.t = 51 + 54 / 1.02; S.rig(M, (t) => { const p = S.dragon.head.pos, k = S.even(t / 8); return { pos: [p.x + S.mix(5.2, 2.5, k), S.mix(251.3, 251.8, k), p.z - S.mix(2.7, 1.5, k)], at: [p.x - 0.6, 252.1, p.z], fov: 50 }; }, { live: true, quick: 0.1 }); await M.secs(2); },
  }),
  CLIP('iron-flower', {
    title: 'The iron flower', secs: 8, poster: 0.55, crf: 30,
    what: 'In the yard under the iron stair melted iron is flung up behind Ren Tao: it opens over the yard, comes down as sparks on the stones, and the next one goes up as he walks out to the lens.',
    where: 'The Foundry, the yard under the iron stair', why: 'An old street show, and the sparks light the whole yard.',
    async setup(M, A) { const S = STAGE; await at(M, A, [-162.2, 64.05, 228.4, 220]); this.lens = S.move(M, [{ pos: [-165.6, 64.9, 233], at: [-161, 67.1, 225.4], fov: 60 }, { pos: [-165.1, 65.2, 232.3], at: [-160.9, 67, 225.4], fov: 60 }], 9); this.f = await S.flower(M); await M.secs(1); this.f.next(1.2); },
    act() { this.lens.go(); STAGE.pace = 0.35; STAGE.path([[-164.2, 231.2]]); },
  }),
  CLIP('carousel', {
    title: 'The carousel', secs: 6, poster: 0.4, crf: 30,
    what: 'The carousel turns in its yard by the river, a dragon, a tiger and horses going by under the lamps, with people watching; he walks up and stands before it.',
    where: 'Carousel Yard', why: 'A place with nothing to do in it but look.',
    async setup(M, A) { const S = STAGE; await at(M, A, [36, 64.05, -48, 200]); S.alone(3); this.lens = S.move(M, [{ pos: [35.4, 65.4, -42.2], at: [30, 66, -57], fov: 50 }, { pos: [25, 65.6, -42.5], at: [30, 66, -57], fov: 50 }], 9); await M.secs(1); },
    act() { this.lens.go(); STAGE.pace = 0.25; STAGE.path([[31, -46.5], [28.6, -47.3]]); },
  }),
  // ============================================================ more ways through it
  CLIP('dash-and-leap', {
    title: 'A run over the Kite Roofs', secs: 5.2, lead: 10, poster: 0.5,
    what: 'He runs over the Kite Roofs toward the lens, leaps down from one roof to the next, and dashes in the air where a leap alone falls short, past washing, chimneys and a clock house. Weak: the far roofs are dark.',
    where: 'Kite Roofs', why: 'The roofs are a road, and every gap can be crossed.',
    async setup(M, A) { const S = STAGE; await at(M, A, [189.1, 410.1, -167, 0]); S.rig(M, () => { const p = S.feet; return { pos: [p[0] + 1.8, p[1] + 1.3, p[2] + 5.4], at: [p[0], p[1] + 1.3, p[2]], fov: 50 }; }, { live: true, quick: 0.16 }); },
    act(M, A) { const S = STAGE; S.path([[189.2, -158], [189.6, -148], [190.7, -138], [192, -128], [193.4, -119], [195, -106], [196.6, -101]]); A.press('sprint', true); S.when([[(p) => p.z > -161.6, () => S.tap('jump', 0.12)], [(p) => p.z > -150.9, () => S.tap('jump', 0.14)], [(p) => p.z > -146.6, () => S.tap('dodge')], [(p) => p.z > -131.2, () => S.tap('jump', 0.14)], [(p) => p.z > -126.8, () => S.tap('dodge')], [(p) => p.z > -114.4, () => S.tap('jump', 0.14)]]); },
  }),
  CLIP('lantern-sweep', {
    title: 'Lantern Sweep and Nine Dragons', secs: 5.3, poster: 0.05,
    what: 'Four men close round him before the carousel, and the people crouch out of the way: Lantern Sweep clears the ground, and as they come again he raises the blade and brings it down for Nine Dragons.',
    where: 'Carousel Yard', why: 'Two of the arts he learns, one for room and one to end it.',
    async setup(M, A) {
      const S = STAGE; await at(M, A, [30.5, 64.05, -46.2, 20]); S.learned(5); const h = A.g.hero.pos;
      this.f = [[2.4, 0.3, 'cleaver_boy'], [-2.3, 0.8, 'cleaver_boy'], [-0.7, -2.3, 'painted_knife'], [2.6, -3.2, 'runner']].map(([x, z, k]) => S.foe(k, [h.x + x, h.y + 0.05, h.z + z], { face: Math.atan2(-x, -z), level: 6, hold: 1e9 }));
      this.lens = S.move(M, [{ pos: [32.3, 64.95, -42.3], at: [30.5, 65.35, -46.6], fov: 52 }, { pos: [29.7, 65.1, -42.1], at: [30.5, 65.35, -46.6], fov: 52 }], 7.5); await M.secs(0.6);
    },
    act(M, A) { const S = STAGE, F = A.g.fight.fighter; this.lens.go(); S.play([[0.4, () => this.f.forEach((f, i) => S.strike(f, '', 1.3 + i * 0.2))], [1.05, () => F.useSkill('sweep')], [2.2, () => this.f.forEach((f) => f.hold(0))], [3.9, () => { F.arts.charge = 1; F.useSkill('ultimate'); }]]); },
  }),
  CLIP('the-dive', {
    title: 'The long fall', secs: 4.2, lead: 28, poster: 0.35,
    what: 'He lets himself fall between the towers, feet first with the folded umbrella in his hand, past lit walls and terraces toward the streets at the bottom, and opens the umbrella.',
    where: 'Beside the Night Market', why: 'The city goes 400 m down, and no fall ends the game: the umbrella catches it.',
    async setup(M, A) {
      const S = STAGE; await at(M, A, [-52, 264, 62, 180], { flies: true, still: 30 });
      S.rig(M, (t) => { const p = S.feet, k = S.ease(t / 5), o = [p[0] + 0.7, p[1] + S.mix(4.2, 3.4, k), p[2] + 1.3]; return { pos: o, at: [o[0] - 2.4, o[1] - 30, o[2] - 9.4], fov: 68, roll: S.mix(-0.1, 0.3, k) }; }, { live: true, quick: 0.6, far: 2400 });
    },
    act(M, A) { const S = STAGE; S.drop('dive', 10); S.play([[3.7, () => A.press('jump', true)]]); },
  }),
  CLIP('boss-tsui', {
    title: 'Tsui in her rehearsal loft', poster: 0.35,
    what: 'In her rehearsal loft, with its stunt mats and crosses taped on the floor, Tsui fights with a wooden sword: she meets his cuts one after the other, and at the end he breaks through.',
    where: 'Goodnight Bridge, the loft', why: 'She has written down what he does most, so he has to do something else.',
    async setup(M, A) { const f = await boss(M, A, 'goodnight-bridge', 'tsui'); STAGE.duel(M, () => f, { side: 1 }); await M.secs(0.3); STAGE.fights({ who: () => f }); await M.secs(1); },
  }),
  CLIP('rain-on-the-quay', {
    title: 'A shower on the quay', secs: 6.2, poster: 0.5, weather: 'rain', crf: 32,
    what: 'Rain over Riverside: he walks along the wet quay with the pink and yellow lamps in the stones, past stalls under their awnings and a man under an umbrella.',
    where: 'Riverside, the quay', why: 'The same street is another place in the rain.',
    async setup(M, A) { const S = STAGE; await A.weather('rain'); await at(M, A, [-63, 64.05, -92, 180]); A.rain(true); S.alone(1.6); S.rig(M, () => { const p = S.feet; return { pos: [p[0] - 1.5, p[1] + 1.4, p[2] - 4.4], at: [p[0], p[1] + 1.3, p[2]], fov: 46 }; }, { live: true, quick: 0.08 }); await M.secs(1); },
    act() { STAGE.pace = 0.4; STAGE.path([[-62, -112]]); },
  }),
  CLIP('cloud-gardens', {
    title: 'The gardens on top', secs: 4.4, poster: 0.5,
    what: 'He walks past the moon gate of the Cloud Gardens; through it and beside it stand the lit towers under the evening sky, and small stone lamps light the path.',
    where: 'Cloud Gardens', why: 'The quiet end of the climb, and the money is up here.',
    async setup(M, A) { const S = STAGE; await at(M, A, [208.6, 412.1, -127.6, 0]); S.rig(M, () => { const p = S.feet; return { pos: [p[0] + 3.4, p[1] + 1.4, p[2] + 3.2], at: [p[0], p[1] + 1.35, p[2]], fov: 46 }; }, { live: true, quick: 0.08 }); await M.secs(1); },
    act() { STAGE.pace = 0.4; STAGE.path([[208.6, -112]]); },
  }),
  // ============================================================ the story's own rides
  CLIP('train-roof', {
    title: 'On the roof of the 6:10', secs: 8, lead: 14, poster: 0.473, from: 'm2.king.king', stand: [187, 285.05, -3.4],
    what: 'On the roof of the running train Ren Tao cuts at the Rail King, who throws him back with one swing of a length of rail; the windows are lit under their feet, and the towers and lit signs of the city go by behind.',
    where: 'Mission 2, the 6:10', why: 'The train is a road too, and somebody else\'s.',
    async setup(M, A) { const S = STAGE; S.loud(); S.clear(); this.f = () => A.g.fight.foes.filter((f) => f.alive).sort((a, b) => b.maxHp - a.maxHp)[0]; if (!await M.until(this.f, 1800)) throw new Error('nobody on the roof'); S.duel(M, this.f, { side: 1, front: 0.74, far: 4.1, most: 7.5, up: 2.2, low: 0.72, fov: 54, orbit: 0.03, lean: 0.7 }); await M.secs(1); S.fights({ who: this.f }); await M.secs(1); },
  }),
  CLIP('zhen-lands', {
    title: 'Two swords on the cable car', secs: 8, poster: 0.35, from: 'm1.zhen.fight',
    what: 'On the wet roof of the cable car over the gorge, Ren Tao and Zhen cross blades: she stands, he gives ground to one knee, and comes back up into her blade. The lit cliffs of houses go by behind.',
    where: 'Mission 1, the cable car', why: 'She taught him; she only needs one hand.',
    async setup(M, A) { const S = STAGE; S.loud(); S.clear(); this.f = () => A.g.fight.foes.find((f) => f.alive); if (!await M.until(this.f, 1800)) throw new Error('nobody on the roof'); S.duel(M, this.f, { side: 1, far: 2.4, up: 1.55, low: 1.2, fov: 44 }); await M.secs(1); S.fights({ who: this.f }); await M.secs(1); },
  }),
  // ============================================================ small things, and what goes on by itself
  CLIP('lantern-wind', {
    title: 'Riding the lantern wind', secs: 10, poster: 0.62, crf: 34,
    what: 'He climbs on the rail of the light well and lets the warm wind of the lanterns take him: up over the square under the umbrella, down head first past the washing and the lit flats, and then up a second time, higher, where fireworks open round him.', where: 'Dragon Gate Square, over the light well', why: 'The one ride that goes up. It ends over every roof of Dragon Gate Square.',
    async setup(M, A) {
      const S = STAGE; await at(M, A, [-10.3, 250.1, 117.6, 110]); if (!await MS.takes(M, A, /look out/i, 5)) throw new Error('no lookout');
      if (!await M.until(() => /lantern wind/i.test(A.one.playing?.use?.()?.word || ''), 900)) throw new Error('no lantern wind');
    },
    act(M, A) { const S = STAGE; A.one.playing.use().press(); S.play([[3.0, () => S.tap('dodge', 0.1)], [3.62, () => S.tap('jump', 0.15)]]); },
  }),
  CLIP('inspection', {
    title: 'The bucket in the cable car', secs: 8.2, hud: true, poster: 0.56, crf: 30,
    what: 'He boards the cable car at the lookout. Ho, in a yellow helmet and on his first week, holds up a bucket already full of scissors and asks for anything sharp; the jian does not fit, and he goes to ride on the roof.', where: 'Mission 1, the lookout of Dragon Gate Square', why: 'The first joke of the story, told with a bucket, in the game\'s own picture and with its own captions.',
    async setup(M, A) { const S = STAGE; S.loud(); S.clear(); await A.go([-8.9, 250.3, 77.6, 180], M, { still: 30 }); M.camFree(); await M.secs(3); },
    act(M, A) { const S = STAGE, on = () => document.querySelector('.talk-words')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); A.one.playing.use().press(); S.play([[6.2, on], [7.9, on]]); },
  }),
  CLIP('the-catch', {
    title: 'Caught by the collar', secs: 8.4, lead: 20, poster: 0.42, from: 'm1.ten.ho',
    what: 'Ho leans out over the rail of the moving car and Ren Tao\'s hand does not reach him. Zhen comes down from above, takes him by the collar with one hand and sets him back on his feet.', where: 'Mission 1, the roof of the cable car', why: 'Who she is, before a word of it is said.',
    async setup(M) { STAGE.loud(); STAGE.clear(); M.camFree(); await M.secs(0.5); },
  }),
  CLIP('arc-crossbow', {
    title: 'The Arc crossbow', secs: 6.4, lead: 6, hud: true, poster: 0.4, weather: 'rain', from: 'm9', crf: 30,
    what: 'In the rain on the quay he draws the crossbow and the view goes to his eyes: two cleaver men and a masked woman come on, the bolts jump between those who stand in the wet, and the next man is already coming. Weak: the bow is plainer than the street round it.', where: 'Riverside, the quay', why: 'A second way to fight, and the weather is part of it.',
    async setup(M, A) {
      const S = STAGE, { one } = A, g = A.g; await A.weather('rain'); const h = one.haul.harness; if (!h) throw new Error('no harness'); Object.assign(h, { lesson: true, owned: ['arc'], active: 'arc', trim: 'arc', rounds: 4 });
      const { gear } = one.visit; gear.worn.bow ??= { id: gear.next++, base: 'tram-bow', grade: 1, level: 8 }; one.haul.refits();
      await at(M, A, [-66, 64.05, -108, 0]); A.rain(true); S.alone(1.6); MS.quiet(A);
      const near = () => (this.f || []).filter((f) => f.alive && !f.yielded && !f.gone).sort((a, b) => Math.hypot(a.pos.x - g.hero.pos.x, a.pos.z - g.hero.pos.z) - Math.hypot(b.pos.x - g.hero.pos.x, b.pos.z - g.hero.pos.z))[0];
      this.aim = null; this.next = () => { this.aim = near() || this.aim; A.press('fire', true); }; g.cam.yaw = PI; M.camFree();
      S.on(() => { const f = this.aim; if (!f) return true; const e = g.fight.fighter.eye, dx = f.pos.x - e.x, dz = f.pos.z - e.z, w = Math.atan2(-dx, -dz), up = Math.atan2(f.pos.y + f.kind.height * 0.62 - e.y, Math.hypot(dx, dz)); g.cam.yaw += Math.atan2(Math.sin(w - g.cam.yaw), Math.cos(w - g.cam.yaw)) * 0.14; g.cam.pitch += (up - g.cam.pitch) * 0.14; return true; });
      await M.secs(0.2);
    },
    act(M, A) {
      const S = STAGE, go = () => A.press('fire', false); A.clear(200);
      this.f = [['cleaver_boy', -65.8, -97.4], ['painted_knife', -63.7, -96.2], ['cleaver_boy', -67.8, -96], ['visor_blade', -65.2, -92.4]].map(([k, x, z]) => S.foe(k, [x, 64.05, z], { face: PI, level: 7, hp: 0.5 })); this.aim = this.f[0];
      S.play([[0.35, () => S.tap('holster', 0.07)], [0.95, this.next], [1.8, go], [2.6, this.next], [3.45, go], [4.2, this.next], [5.05, go]]);
    },
  }),
  CLIP('on-the-cart', {
    title: 'Everything on the cart', secs: 3.4, poster: 0.6, crf: 30,
    what: 'A family moves house on one handcart along the cliff street of West Market: a wardrobe, stools, bottles and a fan, and all of it sways. Ren Tao pushes at the handles, two neighbours lend a shoulder in front, and a child runs along.', where: 'West Market, the cliff street', why: 'It starts in the street by itself, and whoever is near can help.',
    async setup(M, A) {
      const S = STAGE, { one } = A, word = () => one.playing?.use?.()?.word || '', pin = () => one.mmo.marks.find((p) => p.name === 'The cart');
      MS.him(A, { level: 6 }); await at(M, A, [-199.6, 250.2, 68, -15]); let n = 0; S.on(() => { if (n++ % 20 === 0) { A.clear(60); if (/^Pull him|^Take the handles/.test(word())) one.playing.use().press(); } return true; });
      if (!await M.until(pin, 7200)) throw new Error('no cart'); const p = pin().at; await A.go([p.x, 250.15, p.z, 190], M, { still: 10, most: 40 }); if (!await M.until(() => /^Let go/.test(word()), 300)) throw new Error('no handles');
      const way = (this.way = () => { const h = A.g.hero.pos, q = [[-214.9, 128.6], [-212.9, 120], [-210.6, 111.1], [-208.2, 101.9], [-205.8, 92.4], [-203.4, 82.8], [-200.9, 72.8]].find((a) => a[1] < h.z - 3) || [-198, 62]; return Math.atan2(q[0] - h.x, q[1] - h.z); });
      S.steer(() => (/^Let go/.test(word()) ? way() : null)); if (!await M.until(() => A.g.hero.pos.z < 103.5 && /^Let go/.test(word()), 2400)) throw new Error('he is stopped');
      S.rig(M, (t) => { const h = S.feet, w = -2.9, k = S.even(t / 6), f = S.mix(5.6, 4.4, k), l = S.mix(-2.3, 2.6, k); return { pos: [h[0] + Math.sin(w) * f + Math.cos(w) * l, h[1] + 1.6, h[2] + Math.cos(w) * f - Math.sin(w) * l], at: [h[0] + Math.sin(w) * 0.7, h[1] + 1.25, h[2] + Math.cos(w) * 0.7], fov: 52 }; }, { live: true, quick: 0.12 }); await M.frames(6);
    },
  }),
  CLIP('pigeon', {
    title: 'Nineteen', secs: 8.4, lead: 24, poster: 0.3, crf: 30,
    what: 'At the rail of Dragon Gate Square he holds out his hand, and pigeon Nineteen steps on it, sits a while and goes back to the rail; the paper dragon comes round behind him.', where: 'The rail of Dragon Gate Square', why: 'It costs nothing and gives nothing but that.',
    async setup(M, A) {
      const S = STAGE; await at(M, A, [-10.3, 250.1, 112.3, 90]); if (!await M.until(() => /offer your hand/i.test(A.one.playing?.use?.()?.word || ''), 1500)) throw new Error('no pigeon');
      this.lens = S.move(M, [{ pos: [-7.9, 251.75, 110.7], at: [-10.05, 251.38, 112.35], fov: 40 }, { pos: [-8.1, 251.7, 113.7], at: [-10.05, 251.4, 112.35], fov: 36 }], 10);
    },
    act(M, A) { this.lens.go(); A.one.playing.use().press(); },
  }),
  CLIP('darkroom', {
    title: 'His own photograph', secs: 8, lead: 225, hud: true, poster: 0.8, crf: 28,
    what: 'Red light, a tray and one hand with the tongs: he rocks the tray, and the photograph that he took in the street a minute before comes up on the paper, a street with himself in the middle of it. The prompts are the game\'s own.', where: 'The darkroom in West Market', why: 'The picture is not a prepared one: it is the one that was taken.',
    async setup(M, A) {
      const S = STAGE; await at(M, A, [-222.5, 250.1, 161.5, 200]); S.alone(1.6); S.rig(M, () => { const p = S.feet; return { pos: [p[0] - 1.3, p[1] + 1.25, p[2] - 3.1], at: [p[0] + 0.5, p[1] + 1.35, p[2]], fov: 46 }; }, { live: true }); await M.secs(1);
      await A.tap('photo', M); for (let i = 0; i < 40 && !document.querySelector('.on-film'); i++) { await new Promise((r) => setTimeout(r, 100)); await M.frames(3); }
      S.clear(); S.alone(0); M.camFree(); await A.go([-227.55, 250.1, 156.35, 262.4], M); if (!await MS.takes(M, A, /Go in/, 15)) throw new Error('no door'); await M.until(() => window.__city.dress.indoors.room, 400); await M.secs(1.5);
      const word = () => A.one.playing?.use?.()?.word || ''; S.pace = 0.35; S.steer(A.g.hero.facing); if (!await M.until(() => /tray/i.test(word()), 240)) throw new Error('no tray'); S.steer(null); S.pace = 1; await M.secs(0.5);
    },
    act(M, A) { const S = STAGE; A.one.playing.use().press(); let out = false; S.on((t) => { if (t < 1) return true; if (t > 9.7 && !out) { out = true; A.one.input.setTouchMove(0, 0, false); S.tap('attack', 0.1); A.one.playing?.use?.()?.press?.(); } if (!out) MS.steer(A, Math.sin(t * 5) > 0 ? 1 : -1, 0); return t < 13; }); },
  }),
  // ============================================================ on the phone
  CLIP('phone-upright', {
    title: 'Played upright', secs: 6.8, views: ['p'], hud: true, poster: 0.68, crf: 30,
    what: 'Upright on a phone, with the thumbs shown: he runs to the edge of the square, leaps the rail, opens the umbrella and sinks past the cable car to the height of the Night Market, whose name comes up.',
    where: 'Dragon Gate Square', why: 'The whole game under two thumbs.',
    async setup(M, A) { await at(M, A, [-3, 250.05, 98, 180]); STAGE.alone(1.6); M.cam({ yaw: PI, pitch: -0.12 }); await M.secs(0.6); },
    act(M, A) { const S = STAGE; M.camFree(); S.play([[0.3, () => S.stick(0, 1)], [2.6, () => S.touch('jump', 0.12)], [3.2, () => S.touch('jump', 5.5)], [4.5, () => S.stick(0.5, 0.85)], [6.5, () => S.stick(0, 1)], [9.2, () => S.stick(null)]]); },
  }),
  CLIP('phone-wide', {
    title: 'Played wide', secs: 7.2, lead: 40, views: ['l'], hud: true, poster: 0.35, crf: 30,
    what: 'Held wide, with the thumbs shown: two men come at him on the ring street; the button lights when a blow can be turned, he parries each and cuts back until both are down.',
    where: 'Drowned Market, the ring', why: 'The same fight as at a desk, with nothing left out.',
    async setup(M, A) {
      const S = STAGE; await at(M, A, [124, 103.05, 113.9, 90]); S.loud(); this.a = S.foe('cleaver_boy', [129.5, 103.05, 113.6], { face: W, level: 1 }); this.b = S.foe('cleaver_boy', [132.5, 103.05, 113], { face: W, level: 1 }); M.cam({ yaw: E, pitch: -0.1 }); await M.secs(0.3);
    },
    act(M, A) {
      const S = STAGE, F = A.g.fight, h = A.g.hero; M.camFree(); S.stick(0, 1); let next = 1.1, on = true;
      S.on((t) => { const f = F.foes.filter((x) => x.alive).sort((a, b) => Math.hypot(a.pos.x - h.pos.x, a.pos.z - h.pos.z) - Math.hypot(b.pos.x - h.pos.x, b.pos.z - h.pos.z))[0]; if (on && (!f || Math.hypot(f.pos.x - h.pos.x, f.pos.z - h.pos.z) < 2.6)) { S.stick(null); on = false; } const due = F.director.tells.find((x) => !x.struck && !x.cancelled && !x.done && x.strikeAt > F.time && x.strikeAt - F.time < 0.13); if (due) { S.touch('parry', 0.12); next = t + 0.3; } else if (f && t > next && Math.hypot(f.pos.x - h.pos.x, f.pos.z - h.pos.z) < 3 && !F.director.tells.some((x) => !x.struck && !x.cancelled && !x.done && x.strikeAt - F.time < 0.4)) { S.touch('attack', 0.1); next = t + 0.42; } return true; });
    },
  }),
];
