// Mission 2, The Rent, for the page that plays missions (pages/one, ?m=2): which place each of its beats is in, and what is played there.
// The order is m2.ts; the places are m2/places.ts and m2/train.ts; the market is mission 1's.
import { market } from '../../pages/one/market';
import { film } from '../../pages/one/film';
import type { Beat, Game, Mission, Playing } from '../../pages/one/types';
import type { Foe } from '../foes/foe';
import { OWN } from '../foes/kinds';
import { limps } from '../kit/limp';
import { LINES } from '../talk/book';
import { isSaid } from '../talk/lines';
import { FONG } from './folk';
import { marketOf } from './fong';
import { M2, type M2Beat } from './m2';
import { platformCrowd } from './m2/crowd';
import { head } from './m2/heads';
import { FEI, RAIL_KING, SOUP, THIEVES } from './m2/folk';
import { BRIDGE, clock, GAP, neighbours, nine, opened, ROOF, roofUnder, station, TRACK, wall } from './m2/places';
import { flat, once, shot, talkWith, under, walkTo } from './m2/talks';
import { TrainGame } from './m2/train';
import { stationScreens } from './m2/screens';
import { view } from './m2/view';
import { climbOf, climbs } from './m2/wall';
import { Standing } from './standing';

/** the words of a scene of the script, one after the other on black, each as long as one reads it */
const words = (scene: string, only?: readonly string[]): Beat => () => {
  const all = LINES.m2.scenes.find((s) => s.id === scene)!.lines.filter(isSaid).filter((l) => !only || only.includes(l.id)), ends: number[] = []; let t = 0, left = false; for (const l of all) ends.push((ends.at(-1) ?? 0.6) + Math.max(2.4, 1.1 + l.text.length * 0.055));
  return { hands: 'none', get black() { const i = ends.findIndex((e) => t < e); return t < 0.6 || i < 0 ? true : all[i].text; }, tick: (dt) => ((t += dt) >= ends.at(-1)! || left ? 'done' : 'on'), skip() { left = true; }, stop() {} };
};
const stand = (game: Game, role: ConstructorParameters<typeof Standing>[1], mark: string): Standing => { const { at, facing } = game.marks[mark], s = new Standing(game.scene, role, { ...at, y: at.y - 0.05, facing }); game.extras.add(s); return s; };

// ---------------------------------------------------------------- the station
const people = once((game: Game) => ({ fong: stand(game, FONG, 'fong'), fei: stand(game, FEI, 'fei'), soup: stand(game, SOUP, 'soup'), given: false }));
/** off the platform, and no train there: up again beside the stair */
const track = (game: Game): void => { if (game.hero.pos.y < -0.45) game.put('tea'); };
/** Shing talks from the screens first: the soup is his idea, and Mrs Fong answers him. But nobody waits longer than so (s) */
const SHING = 32;
const platform: Beat = ({ game, fresh }) => {
  const all = people(game); if (fresh) game.put('start'); let t = -1, here = 0; const heard = (): boolean => here > SHING || !!game.said?.('station', 'soup');
  return walkTo(game, all.fong, 'Talk', { /* (her table is between them) */ near: 3.4, ready: heard, stop() { all.soup.looks = null; }, tick(dt) {
    here += dt; track(game); if (!all.given && heard() && flat(game.hero.pos, all.soup.pos) < 3.2) { all.given = true; t = 0; game.cue('soup'); all.soup.looks = () => game.hero.pos; const f = game.fight.fighter; f.hp = f.maxHp; }
    if (t >= 0) { t += dt; all.soup.st.action = t < 1.6 ? { name: 'beckon', t } : null; }
  } });
};
// (from wherever he spoke to her, he stands before her table: from the side a pillar was in the lens, and her face in the dark)
const rent: Beat = ({ game }) => { game.put('tea'); return talkWith(game, 'rent', people(game).fong, 'fong', { high: 1.6 }); };
const bridge: Beat = ({ game, fresh }) => { if (fresh) game.put('tea'); return walkTo(game, people(game).fei, 'Talk', { near: 2, tick: () => track(game) }); };
const fei: Beat = ({ game, fresh }) => { if (fresh) game.put('bridge'); return talkWith(game, 'footbridge', people(game).fei, 'fei', { high: 1.42, face: 1.4 }); };
/** Through the gap in the rail, while there is a roof under it. Without one he only falls on the track, and is up on the bridge again */
const drop: Beat = ({ game, fresh }) => {
  if (fresh) game.put('bridge'); const { hero } = game; let off = false, t = 0;
  const near = (): boolean => { const p = hero.pos; return p.y > BRIDGE - 0.4 && Math.hypot(p.x - 6.2, p.z - TRACK) < 1.7; };
  return {
    hands: 'walk', /** the gap in the rail */ to: { x: GAP, y: BRIDGE + 1, z: TRACK }, use: () => (!off && near() && roofUnder(clock.t, GAP + 0.6, 0.8) ? { at: { x: GAP, y: BRIDGE + 1, z: TRACK }, word: 'Jump', press() { off = true; hero.walk = { to: { x: GAP + 2, y: hero.pos.y, z: TRACK }, pace: 1, facing: Math.PI / 2 }; } } : null),
    tick(dt) { const { pos } = hero; if (off && (t += dt) > 2) { off = false; t = 0; hero.walk = null; } if (Math.abs(pos.z - TRACK) < 1.7 && pos.x > GAP - 0.4 && pos.y < ROOF + 0.45 && roofUnder(clock.t, pos.x)) return 'done'; if (pos.y < -0.45) { hero.walk = null; off = false; game.put('bridge'); } return 'on'; },
    stop() { hero.walk = null; },
  };
};

// ---------------------------------------------------------------- car nine
const king = once((game: Game) => stand(game, RAIL_KING, 'king'));
/** the runner, and the one behind the fight: made with the place, so that their finished heads are there when it opens. After the fight they are gone */
const gang = once((game: Game) => [stand(game, THIEVES[1], 'runner'), stand(game, THIEVES[0], 'third')] as const);
const gone = (game: Game): void => { for (const s of gang(game)) { game.extras.delete(s); s.stop(); } };
/** drawn from the place's first picture on, in the lens or not: whoever comes into it later stops the picture while every size of his head is made ready */
const seen = (body: { group: { traverse(f: (o: { frustumCulled: boolean }) => void): void } }): void => { body.group.traverse((o) => { o.frustumCulled = false; }); };
const FIGHT = { /** nobody has to beat him: after so long (s) the King comes in anyway */ most: 80, hp: 1.7 };
/** Two who chop in a corridor. When the first is down the runner bolts, into somebody who stands in the door */
const thieves: Beat = ({ game, fresh }) => {
  if (fresh) game.put('start'); const { marks, fight } = game, foes: Foe[] = [], him = king(game); him.hide(true); /* (under the floor, but drawn: his finished head came a second after him) */ opened.on = false;
  for (const [i, m] of ['first', 'second'].entries()) { const f = fight.spawn('cleaver_boy', fight.fighter.level, marks[m].at, { nav: fight.nav, facing: Math.PI, own: i ? OWN.cleaver : { ...OWN.cleaver, hp: OWN.cleaver.hp * FIGHT.hp } }); f.wake(); foes.push(f); }
  const [runner, third] = gang(game), rest = [third]; for (const [who, m] of [[runner, 'runner'], [third, 'third']] as const) { const { at, facing } = marks[m]; who.put(at.x, at.z, facing); game.scene.add(who.body.group); game.extras.add(who); } runner.looks = rest[0].looks = () => game.hero.pos; let t = 0, since = -1, own = false;
  const ends = (): void => { since = 0; game.fight.shield = true; him.hide(false); him.put(marks.king.at.x, marks.king.at.z, Math.PI); him.looks = () => runner.pos; runner.goes(0.2, 6.1, 0, 4.2); for (const f of foes) if (f.alive) { rest.push(new Standing(game.scene, THIEVES[0], { ...f.pos, facing: f.facing })); game.extras.add(rest.at(-1)!); fight.remove(f); } rest.forEach((r, i) => { r.looks = () => him.pos; if (r.pos.z > 0.9) r.goes(0.66, 2.9 + 0.9 * i, 0, 2.2); else r.goes(r.pos.x, r.pos.z, 0); }); /* (out of the lens's way, to the shelves, and turned to who has come in) */ };
  return {
    get hands() { return since < 0 ? 'all' as const : 'none' as const; }, skip() { if (since >= 0) own = true; },
    tick(dt) { t += dt; if (since < 0) { if (t > 0.5 && (foes.some((f) => !f.alive) || t > FIGHT.most)) ends(); return 'on'; } const was = since; since += dt; if (was < 2.6 && since >= 2.6) { him.looks = () => game.hero.pos; him.goes(0.7, 6.9, Math.PI); runner.goes(-0.35, 8.4, 0, 3.2); } return since > 4.6 || own ? 'done' : 'on'; },
    lens: () => (since < 0.35 ? null : shot({ x: -0.5, y: 1.75, z: 0.6 }, { x: 0.1, y: 1.25, z: 7 }, 40)),
    stop() { for (const s of [runner, ...rest]) { game.extras.delete(s); s.stop(); } },
  };
};
const oneMinute: Beat = ({ game }) => { gone(game); const him = king(game); him.hide(false); seen(him.body); him.put(0, 6.6, Math.PI); game.put('talk'); return talkWith(game, 'one-minute', him, 'rail-king', { high: 1.8, face: 1.1 }); };

// ---------------------------------------------------------------- the roof
const roof = (game: Game): TrainGame => game as unknown as TrainGame;
const beats: Beat = ({ game, left }) => {
  const g = roof(game), { run } = g, fell = run.falls; let won = 0, ducked = 0;
  // (the page was closed in the middle of it: what he has cut stays cut, and the train is where it was)
  const was = left?.get(); if (was && !run.falls && run.kingLeft === 1 && run.resumes(was)) g.put(); run.passing.on((e) => { if (e.type === 'ducked') ducked++; });
  return {
    // (the first beams of every try: what to press, for as long as there is time to press it)
    get prompt() { return ducked < 3 && !run.king!.yielded && g.beam !== null ? { press: 'dodge' as const, text: 'Get down' } : null; },
    tick(dt) { if (run.kingLeft < 1 && !run.king!.yielded) left?.set({ share: run.kingLeft, at: run.ride.s }); if (run.falls > fell && run.black > 0.6) return 'lost'; if (run.king!.yielded) { won += dt; return won > 1.8 ? 'done' : 'on'; } return 'on'; }, stop() {},
  };
};
/** The train has come into the terminus while the picture was black */
const sixForty: Beat = ({ game }) => {
  const g = roof(game), him = g.run.king!; g.ends(); let talk: Playing | null = null, t = 0, last = 'clock'; // (his first word only when one sees him: it is about the station's clock)
  return { hands: 'none', get black() { return t < 0.9 ? true as const : undefined; }, skip: () => talk?.skip?.(), stop: () => talk?.stop(), tick(dt) { t += dt; if (t < 1.3) return 'on'; return (talk ??= game.talk('six-forty')).tick(dt); },
    lens() { if (g.line === 'on-time') last = 'clock'; else if (g.line === 'did-you') last = 'tao'; else if (g.line) last = 'rail-king'; if (last === 'clock') return g.atClock(); return last === 'tao' ? g.over(him.pos, g.hero.pos, 1.5, 1.45) : g.over(g.hero.pos, him.pos, 1.32, 0.92); } } as Playing;
};

// ---------------------------------------------------------------- the bag, and home
const bag: Beat = ({ game }) => {
  gone(game); const him = king(game), { marks } = game; him.hide(false); seen(him.body); him.put(marks.by.at.x, marks.by.at.z, marks.by.facing); him.looks = () => game.hero.pos; game.put('bag'); opened.on = false; let t = -1; const at = { x: -1.4, y: 1, z: marks.bag.at.z + 0.9 };
  return { hands: 'walk', get to() { return t < 0 ? at : null; }, /* (the lens rests on the bag: nobody sees the market being built, and it was in the middle of the talk after this) */ get early() { return t > 0.3 ? 'market' : undefined; }, use: () => (t < 0 && flat(game.hero.pos, at) < 1.9 ? { at, word: 'Open', press() { t = 0; opened.on = true; } } : null), tick: (dt) => (t >= 0 && (t += dt) > 4.2 ? 'done' : 'on'), skip() { if (t >= 0) t = 9; }, lens: () => (t < 0 ? null : shot({ x: -0.55, y: 1.62, z: at.z - 0.25 }, { x: at.x, y: 0.98, z: at.z }, 44)), stop() {} };
};
const envelope: Beat = ({ game }) => { gone(game); const him = king(game), { marks } = game; opened.on = true; him.hide(false); seen(him.body); him.put(marks.by.at.x, marks.by.at.z, marks.by.facing); game.put('bag'); const p = talkWith(game, 'envelope', him, 'rail-king', { high: 1.8, face: 1.1 }), stop = p.stop.bind(p); p.stop = () => { opened.on = false; stop(); }; return p; };
const seat = once((game: Game) => stand(game, FONG, 'lamp'));
const home: Beat = ({ game }) => { game.put('stair'); return walkTo(game, seat(game), 'Talk', { near: 2.2 }); };
const lateFee: Beat = ({ game, fresh }) => { if (fresh) { game.put('pillar'); } return talkWith(game, 'late-fee', seat(game), 'fong', { high: 1.62 }); };

/** until the next mission he limps, but not in a fight */
const lame = (game: Game): void => { limps(game.him); game.hero.limp = 0.5; };

const BEATS: Record<M2Beat, Beat> = {
  kilos: (c) => { c.game.put('foot'); climbOf(c.game).anew(); return words('wall', ['kilos'])(c); }, carried: climbs('carried'), burnt: climbs('burnt'), fair: climbs('fair'), alone: (c) => { limps(c.game.him); return climbs('alone')(c); }, view: film('view', view),
  platform, rent, bridge, fei, drop, thieves, 'one-minute': oneMinute, king: beats, 'six-forty': film('six-forty', sixForty), bag, envelope, home, 'late-fee': lateFee,
};
export const mission: Mission = {
  id: 'm2', beats: M2, starts: BEATS,
  places: { wall: { build: wall, mark: 'foot' }, station: { build: station }, nine: { build: nine }, roof: { open: (host) => TrainGame.open(host) }, market: { build: market, mark: 'stair' } },
  // (the wall says for itself whose words come next: m2/climb-words.ts)
  scenes: { view: null, platform: 'station', rent: null, bridge: null, thieves: 'car-nine', 'one-minute': null, home: null },
  retry: { king: 'again' }, streets: { bridge: 'street-before', drop: 'street-before' }, after: 'street-after', ends: 'pillar',
  async opened(game) {
    if (game.id === 'station' || game.id === 'nine' || game.id === 'market') under(game);
    if (game.id === 'wall') { game.extras.add({ stop: neighbours.stop }); await head(climbOf(game).yun, 'yun'); }
    if (game.id === 'station') { const { fong, fei, soup } = people(game); lame(game); await Promise.all([head(fong.body, 'mrs-fong'), head(fei.body, 'fei'), head(soup.body, 'fishmonger', false), platformCrowd(game).then((all) => { game.extras.add(all); }).catch((e: unknown) => { console.warn('the platform has nobody on it:', e); }), stationScreens(game).then((all) => { game.extras.add(all); }).catch((e: unknown) => { console.warn('the screens of the station stay dark:', e); })]); }
    if (game.id === 'nine') { const [runner, third] = gang(game); seen(game.him); await Promise.all([head(king(game).body, 'rail-king'), head(runner.body, 'runner', false), head(third.body, 'porter', false)]); }
    if (game.id === 'market') { lame(game); await Promise.all([head(seat(game).body, 'mrs-fong'), marketOf(game).catch((e: unknown) => { console.warn('the market has nobody in it:', e); })]); }
  },
  plain: ['home'] satisfies M2Beat[],
};
