// Mission 12 in the hall: nine thousand people at supper, a bowl of soup, the telephone, one lamp in the top bunk, the old board, and the foot of the cable.
import * as THREE from 'three/webgpu';
import type { Beat, Game, Lens, Mark, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { angDiff } from '../../core/rng';
import { FLOOR as F, TABLE } from '../../districts/first-station/where';
import { YIP_BODY, yipThings } from '../../foes/bosses/yip-body';
import type { GangRole } from '../../hero/gang';
import { partsOf } from '../../yard/parts';
import { films } from '../../game/talk-view';
import { says } from '../cabin';
import { flat, once, shot } from '../m2/talks';
import { FEI, YUN } from '../m4/folk';
import { KIT, MRS_AU } from '../m11/people';
import { headed, Standing } from '../standing';
import { WU_ROLE } from '../m5-folk';
import { wuHead } from '../m5-hall';
import { BO_BODY, OLD_WOMAN_BODY, WEN_BODY } from './folk';
import { DIAL, needle } from '../../districts/first-station/dials';
import { board, SPOTS, white } from './hall';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), P = Math.PI;
const CAST = { yip: YIP_BODY, kit: KIT, woman: OLD_WOMAN_BODY, wen: WEN_BODY, 'mrs-au': MRS_AU, yun: YUN, fei: FEI, bo: BO_BODY, wu: WU_ROLE } satisfies Record<string, GangRole>;
type Who = keyof typeof CAST;
/** as the story's lines call them */
const NAMES: Readonly<Record<string, Who>> = { yip: 'yip', kit: 'kit', 'm12-old-woman': 'woman', wen: 'wen', 'mrs-au': 'mrs-au', yun: 'yun', fei: 'fei', bo: 'bo' };
/** everybody of the hall who speaks, made before anybody sees it; under the floor until a beat wants them */
export const cast = once((game: Game) => {
  const all = Object.fromEntries((Object.keys(CAST) as Who[]).map((w) => { const s = new Standing(game.scene, CAST[w], { x: -64, y: F, z: -50, facing: 0 }); s.hide(true); game.extras.add(s); game.light.edge?.on(s.body.group); return [w, s]; })) as Record<Who, Standing>;
  if (typeof document !== 'undefined') { void headed(all.yun.body, 'yun'); void headed(all.fei.body, 'fei'); void headed(all.yip.body, 'yip'); void wuHead(all.wu.body); } yipThings(all.yip.body).cut.visible = true;
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.045, 0.06, 18), new THREE.MeshStandardNodeMaterial({ color: 0xd9dcd2, roughness: 0.35 })); bowl.castShadow = true; bowl.visible = false; game.scene.add(bowl);
  return {
    ...all, bowl,
    /** only these stand here, and each there */
    only(at: Partial<Record<Who, readonly [x: number, z: number, facing: number, y?: number]>>): void {
      for (const w of Object.keys(CAST) as Who[]) { const s = all[w], p = at[w]; s.looks = s.speaks = null; s.st.stance = null; s.st.mode = 'move'; s.st.seat = undefined; s.hide(!p); if (p) { s.put(p[0], p[1], p[2]); s.pos.y = F + (p[3] ?? 0); } } bowl.visible = false;
    },
  };
});
const turns = (game: Game, to: Vec, dt: number): void => { const { hero } = game, off = angDiff(hero.facing, Math.atan2(to.x - hero.pos.x, to.z - hero.pos.z)); hero.facing += Math.sign(off) * Math.min(Math.abs(off), 5 * dt); };

/** A talk of several: whoever has the word is in the picture, seen from beside the one who had it before him */
export function among(game: Game, id: string, first: Who, folk?: Partial<Record<Who, Standing>>, /** whom the first of them speaks to */ second: Who | 'tao' = 'tao', o: { /** how much of the talk's lamp whoever has the word needs here, and how high over their eyes it hangs */ light?(who: Who | 'tao'): { much: number; up?: number } | null; /** seen from the other side in these lines: somebody stands where the lens would */ other?: readonly string[] } = {}): Playing {
  const talk = game.talk(`m12/${id}`), quest = `m12/${id}`, c = (folk ?? cast(game)) as Record<Who, Standing>, here = Object.entries(NAMES).filter(([, w]) => c[w]); let now: Who | 'tao' = first, before: Who | 'tao' = second;
  const at = (w: Who | 'tao'): Vec => (w === 'tao' ? game.hero.pos : c[w].pos), eyes = (w: Who | 'tao'): number => (w === 'tao' ? 1.55 : c[w].eyes);
  for (const [name, w] of here) { c[w].speaks = () => says(quest, game.line) === name; c[w].looks = () => at(now === w ? before : now); }
  return {
    hands: 'none', ...(talk.skip ? { skip: () => talk.skip!() } : {}), draw: (dt, k) => talk.draw?.(dt, k), stop() { for (const [, w] of here) c[w].speaks = c[w].looks = null; if (o.light) films(null); talk.stop(); },
    tick(dt) { const word = says(quest, game.line), w = word === 'tao' ? 'tao' : word ? NAMES[word] : undefined; if (w && w !== now) { before = now; now = w; } turns(game, at(now === 'tao' ? before : now), dt); return talk.tick(dt); },
    lens(): Lens { const a = at(now), b = at(before), d = Math.max(0.6, flat(a, b)), x = (b.x - a.x) / d, z = (b.z - a.z) / d, /* (two who sit close: from the side, or the one's back is all there is of the other) */ close = d < 1.3, far = close ? 0.55 : Math.max(1.05, Math.min(1.9, d * 0.75)), side = (close ? 1.15 : 0.5) * (game.line && o.other?.includes(game.line) ? -1 : 1), y = a.y + eyes(now), l = shot({ x: a.x + x * far + z * side, y: y + 0.08, z: a.z + z * far - x * side }, { x: a.x, y: y - 0.06, z: a.z }, 40), lit = o.light?.(now); if (o.light) films(lit ? { eye: l.eye, faces: [{ x: a.x, y, z: a.z }], ...lit } : null, game); return l; },
  };
}
/** A talk beside what the beat wants, for whoever walks up to it and presses: nothing waits for it, the arrow doesn't show it, and it is there once */
export const beside = (main: Beat, side: { id: string; first: Who; at: Vec; word: string; /** where he stands for it, so that the lens has both */ from: Mark; there: Parameters<ReturnType<typeof cast>['only']>[0] }): Beat => (cue) => {
  const { game } = cue, own = main(cue) as Playing & { to?: Vec | null }, { at } = side, near = (): boolean => flat(game.hero.pos, at) < 2.4 && Math.abs(game.hero.pos.y - at.y) < 1.5; let talk: Playing | null = null, over = false; cast(game).only(side.there);
  const offer = { at: { ...at, y: at.y + 1.3 }, word: side.word, press: () => { if (talk) return; game.put(side.from); talk = among(game, side.id, side.first); } }, on = (): Playing => talk ?? own;
  return {
    get hands() { return on().hands; }, get to() { return talk ? null : own.to; }, get prompt() { return talk ? null : own.prompt; }, use: () => (talk ? null : own.use?.() ?? (!over && near() ? offer : null)), skip() { on().skip?.(); }, lens: (dt) => on().lens?.(dt) ?? null, draw: (dt, k) => on().draw?.(dt, k),
    tick(dt) { if (!talk) return own.tick(dt); if (talk.tick(dt) !== 'on') { talk.stop(); talk = null; over = true; } return 'on'; }, stop() { talk?.stop(); own.stop(); cast(game).only({}); },
  } as Playing;
};
/** Who is still in the hall when the mission is over: Wen by the chair, and Yip at her table. In a page that hasn't played it they are made by themselves, their heads and faces beforehand */
export const stay = once(async (game: Game) => {
  const [wen_, yip] = await Promise.all((['wen', 'yip'] as const).map(async (w) => { const s = new Standing(game.scene, CAST[w], { x: -64, y: F, z: -50, facing: 0 }, { parts: await partsOf(CAST[w]) }); s.hide(true); game.extras.add(s); game.light.edge?.on(s.body.group); return s; })) as [Standing, Standing];
  if (typeof document !== 'undefined') void headed(yip.body, 'yip'); yipThings(yip.body).cut.visible = true; return { wen: wen_, yip };
});
/** where they are then */
export const STAY = { wen: { x: SPOTS.chair.x + 0.9, y: F, z: SPOTS.chair.z + 0.5, facing: 0.2 }, yip: { x: TABLE.rows[1] - TABLE.bench, y: F, z: TABLE.lengths[0][0] + 0.8, facing: P / 2 } } as const;
/** where he stands while they speak, so that the lens has both: Wen before him, and not over her shoulder but at the end of the table */
export const BY = { wen: { at: V(SPOTS.chair.x + 0.8, F + 0.03, SPOTS.chair.z + 2), facing: P }, yip: { at: V(TABLE.rows[1] - 0.3, F + 0.03, TABLE.lengths[0][0] - 0.8), facing: 0 } } as const satisfies Record<string, Mark>;

/** a talk by itself, with these people in these places */
const scene = (id: string, first: Who, mark: string, at: Parameters<ReturnType<typeof cast>['only']>[0], more: { k?: number; second?: Who; begins?(game: Game): void; light?(who: Who | 'tao'): { much: number; up?: number } | null } = {}): Beat => ({ game }) => { game.put(mark); game.light.reset(); white(game).put(more.k ?? 1); cast(game).only(at); more.begins?.(game); return among(game, id, first, undefined, more.second, more.light ? { light: more.light } : {}); };
/** he walks there, and then they talk */
function goesTo(game: Game, to: Vec, near: number, then: () => Playing, o: { word?: string; pressed?(): void } = {}): Playing & { to: Vec } {
  let talk: Playing | null = null; const here = (): boolean => flat(game.hero.pos, to) < near && Math.abs(game.hero.pos.y - to.y) < 1.5, go = (): void => { if (talk) return; o.pressed?.(); talk = then(); };
  return { to, get hands() { return talk ? 'none' as const : 'walk' as const; }, use: () => (o.word && !talk && here() ? { at: { ...to, y: to.y + 1.3 }, word: o.word, press: go } : null), skip() { if (talk) talk.skip?.(); else go(); }, tick(dt) { if (talk) return talk.tick(dt); if (!o.word && here()) go(); return 'on'; }, draw: (dt, k) => talk?.draw?.(dt, k), lens: (dt) => talk?.lens?.(dt) ?? null, stop() { talk?.stop(); } };
}

/** Through the doors. Nobody makes a sound, until he takes a step or ten seconds have gone; then the old woman nearest to him gets up */
export const doors: Beat = ({ game }) => {
  game.put('doors'); game.light.reset(); white(game).put(0); const c = cast(game), from = { ...game.hero.pos }; c.only({ yip: [-62.9, -53.4, P], woman: [TABLE.rows[1] + 1.5, -42.6, P], kit: [-64.6, -57.4, 0] });
  c.yip.st.mode = 'down'; c.yip.st.down = { t: 1 }; let t = 0, up = false, talk: Playing | null = null;
  return {
    get hands() { return talk || t < 5 ? 'none' as const : 'walk' as const; }, skip() { if (talk) talk.skip?.(); else { t = Math.max(t, 15); } }, draw: (dt, k) => talk?.draw?.(dt, k),
    tick(dt) {
      if (talk) return talk.tick(dt); t += dt; const h = game.hero.pos; if (!up && t > 5 && (t > 15 || flat(h, from) > 0.4)) { up = true; c.bowl.visible = true; c.woman.looks = () => h; c.woman.goes(h.x + 0.35, h.z + 1.05, P, 1.6); }
      if (up) { const w = c.woman, s = Math.sin(w.facing), k = Math.cos(w.facing); c.bowl.position.set(w.pos.x + s * 0.34, F + 1.02, w.pos.z + k * 0.34); if (!w.walking) { c.kit.put(h.x - 0.85, h.z - 0.75, 0); talk = among(game, 'soup', 'woman', undefined, 'tao', { /* (Kit stands behind him: from this side it looked through his scarf) */ other: ['what'] }); } } return 'on';
    },
    lens(dt) { if (talk) return talk.lens?.(dt) ?? null; if (t >= 5) return null; const k = Math.min(1, t / 4.2), e = k * k * (3 - 2 * k); /* (out between the piers, and up over the first tables) */ return shot(V(-64.5 - 3 * e, F + 1.8 + 2.7 * e, -58 + 11.5 * e), V(-66 - 1.5 * e, F + 1.2, -40 + 12 * e), 50 + 8 * e); },
    stop() { talk?.stop(); c.bowl.visible = false; },
  };
};
/** the wires of this beat, s: when Wen lifts it, how long Shing listens, and how long the hand has to stay on her mouth */
export const LINE = { rings: 1.9, hear: 2.6, five: 5, top: 5.2, held: 3 } as const;
/** "Wen! Let me hear them." Nobody has told Kit. The line stays open for as long as he does not hold his hand over her mouth */
export const telephone: Beat = ({ game }) => {
  game.put('phone'); game.light.reset(); white(game).put(0); const c = cast(game), h = game.hero.pos; c.only({ yip: [h.x - 0.6, h.z - 2, 0.3], kit: [h.x + 0.62, h.z + 0.35, -2.1], wen: [-56.6, -48.4, P / 2], woman: [-57.4, -47.4, P / 2] });
  c.yip.st.stance = 'yip_points' as never; c.yip.looks = () => h; const kit = c.kit.pos; let t = 0, ring = 0, part: 'rings' | 'hear' | 'five' | 'top' | 'hand' | 'dead' = 'rings', k = 0, end: (() => void) | null = null, breath = false; c.wen.goes(SPOTS.phone.x, SPOTS.phone.z, 0, 1.25);
  const to = (p: typeof part): void => { part = p; t = 0; };
  return {
    hands: 'none', skip() { to('dead'); t = 9; }, get prompt() { return part === 'hand' ? { press: 'interact' as const, text: 'Cover her mouth', hold: LINE.held, far: k } : null; },
    tick(dt) {
      t += dt; turns(game, kit, dt); if (part === 'rings') { if ((ring -= dt) < 0) { ring = LINE.rings; game.sound('ward_phone', SPOTS.phone); } if (t > 2 && !c.wen.walking) { to('hear'); end = game.says('m12/telephone.hear'); } }
      else if (part === 'hear' && t > LINE.hear) { to('five'); end?.(); c.wen.put(SPOTS.phone.x, SPOTS.phone.z, P); } else if (part === 'five' && t > LINE.five) { to('top'); end = game.says('m12/telephone.top'); }
      else if (part === 'top' && t > LINE.top) { to('hand'); c.kit.put(kit.x, kit.z, 0.75); c.kit.looks = () => SPOTS.phone; }
      else if (part === 'hand') { if (!breath) { breath = true; game.sound('dodge', kit); } if (game.hand.isHeld('interact')) k = Math.min(1, k + dt / LINE.held); else if (k > 0) { k = 0; breath = false; } if (k >= 1) { to('dead'); game.sound('dry_fire', SPOTS.phone); } }
      return part === 'dead' && t > 1.4 ? 'done' : 'on';
    },
    lens() {
      if (part === 'rings') return shot(V(-57.6, F + 1.8, -52.6), V(-51.6, F + 1.35, -46.8), 46); if (part === 'hear' || part === 'top') return shot(V(-51.9, F + 1.55, -49.1), V(SPOTS.phone.x, F + 1.5, SPOTS.phone.z), 38);
      if (part === 'five') { const q = Math.min(1, t / 5); return shot(V(-63.6 - 1.6 * q, F + 2.2, -47.6 + 1.2 * q), V(-67.4, F + 0.95, -36 + 3 * q), 50); } return shot(V(kit.x + 1.15, F + 1.42, kit.z + 1.35), V((kit.x * 2 + h.x) / 3, F + 1.2, (kit.z * 2 + h.z) / 3), 36);
    },
    stop() { end?.(); },
  };
};
export const oneMan = scene('one-man', 'yip', 'talk', { yip: [-55.9, -49.4, -P / 2], kit: [-58.3, -50.3, 0.6], 'mrs-au': [-58.6, -48.1, 1.5], woman: [-57.2, -47.6, P], wen: [-56.2, -47.9, -2.4] }, { k: 0, /* one lamp for the whole talk, from the tables beside them */ light: (who) => (who === 'tao' ? null : { much: 0.3, up: 0.1 }) });

/** C9, the two shots that belong here. The white light comes, pier by pier, over the tables; and somewhere else a needle that has always lain at nothing goes round and stops at ten */
export const LIGHT = { dial: 4.4, lifts: 5.1, ten: 7, turns: 6.2, over: 8.6 } as const;
export const light: Beat = ({ game }) => {
  game.put('doors'); game.light.reset(); const w = white(game), c = cast(game); w.put(0); c.only({ wu: [DIAL.wu.x, DIAL.wu.z, P] }); needle(game, 0); let t = 0, left = false, heard = 0;
  return {
    hands: 'none', skip() { left = true; }, stop() { w.put(1); c.wu.hide(true); needle(game, 0); },
    tick(dt) {
      t += dt; if (t > 0.3) w.to = 1; if (heard === 0 && t > 0.4) { heard = 1; game.sound('groan', V(-67.5, F + 4, -40)); } if (heard === 1 && t > LIGHT.lifts) { heard = 2; game.sound('dry_fire', V(DIAL.x, DIAL.y, DIAL.z)); }
      // (it goes a little too far, and comes back)
      const k = Math.min(1, Math.max(0, (t - LIGHT.lifts) / (LIGHT.ten - LIGHT.lifts))), q = k * k * (3 - 2 * k); needle(game, q + (k >= 1 ? 0.035 * Math.exp(-(t - LIGHT.ten) * 4) * Math.sin((t - LIGHT.ten) * 16) : 0)); if (t > LIGHT.turns) c.wu.goes(DIAL.wu.x, DIAL.wu.z + 0.02, 0); return left || t > LIGHT.over ? 'done' : 'on';
    },
    lens() { if (t < LIGHT.dial) { const k = t / LIGHT.dial; return shot(V(-67.5, F + 5.4 + 0.8 * k, -47.5 + 1.5 * k), V(-67.5, F + 1.6, -26), 56); } return shot(V(DIAL.x + 0.95, DIAL.y + 0.05, DIAL.z + 0.95), V(DIAL.x + 0.2, DIAL.y - 0.02, DIAL.z - 0.35), 40); },
  } as Playing;
};
/** Wen in the new light, with the doors behind him open to the wheels */
export const running = scene('running', 'wen', 'doors', { wen: [-64.55, -54.5, P] }, { /* the new light, thrown back by the tables */ light: (who) => (who === 'wen' ? { much: 0.35, up: 0 } : null) });
/** Right at the top one small lamp is on. She has climbed everything in this city, and she isn't climbing this */
export const bunks: Beat = ({ game, fresh }) => {
  if (fresh) game.put('bunks'); game.light.reset(); white(game).put(1); const c = cast(game), { ladder, top } = SPOTS; c.only({ yun: [ladder.x, ladder.z, -P / 2], bo: [ladder.x - 1.25, ladder.z + 0.35, P / 2, top] }); c.yun.looks = () => V(ladder.x - 0.7, F + top, ladder.z); c.bo.st.mode = 'sit'; c.bo.st.seat = 0.1; let climbs = -1;
  const near = (): boolean => flat(game.hero.pos, ladder) < 2.6;
  return {
    get hands() { return climbs < 0 ? 'walk' as const : 'none' as const; }, to: ladder, skip() { climbs = 9; }, use: () => (climbs < 0 && near() ? { at: V(ladder.x, F + 1.1, ladder.z), word: 'Give her a step', press() { climbs = 0; game.put('ladder'); game.sound('step_wood', ladder); } } : null),
    tick(dt) { if (climbs < 0) return 'on'; const was = climbs; climbs += dt; turns(game, ladder, dt); const k = Math.min(1, Math.max(0, climbs - 0.8) / 4.6); c.yun.put(ladder.x - 0.35 - 0.2 * k, ladder.z, -P / 2); c.yun.pos.y = F + 0.5 * Math.min(1, climbs / 0.8) + (top - 1) * k; if (Math.floor(climbs * 2.2) !== Math.floor(was * 2.2) && k < 1) game.sound('step_wood', c.yun.pos); return climbs > 6 ? 'done' : 'on'; },
    lens() { if (climbs < 0) return null; const k = Math.min(1, climbs / 6); return shot(V(ladder.x + 3.4, F + 1.1 + 1.6 * k, ladder.z + 2.6), V(ladder.x - 0.4, F + 1.4 + (top - 1) * k, ladder.z), 46); }, stop() { /* they stay for the talk */ },
  } as Playing;
};
export const tookAges = scene('took-ages', 'bo', 'ladder', { yun: [SPOTS.ladder.x - 0.5, SPOTS.ladder.z, -P / 2, SPOTS.top - 0.75], bo: [SPOTS.ladder.x - 1.25, SPOTS.ladder.z + 0.35, P / 2, SPOTS.top], fei: [SPOTS.ladder.x + 0.7, SPOTS.ladder.z + 1.1, P] }, { second: 'yun', begins(game) { const { bo } = cast(game); bo.st.mode = 'sit'; bo.st.seat = 0.1; } });

const WEN = [SPOTS.handle.x - 1.15, SPOTS.handle.z - 1.35, 0.6] as const;
export const wen: Beat = ({ game, fresh }) => { if (fresh) game.put('ladder'); game.light.reset(); white(game).put(1); const b = board(game); b.lamps = 1; b.down = b.pilot = 0; cast(game).only({ wen: WEN }); return goesTo(game, V(SPOTS.handle.x - 2, F, SPOTS.handle.z), 2.2, () => { /* (wherever he came to a stop, a pillar or a reader of the notices could stand between) */ game.put('asks'); return among(game, 'one-ward', 'wen'); }); };
/** The handle is his, and nobody explains. First with all forty on it: she throws it back at him. Then with nothing on it, held down till she has leant into it */
export const HOLDS = 5;
export const lamps: Beat = ({ game, fresh }) => {
  if (fresh) game.put('board'); game.light.reset(); white(game).put(1); const b = board(game), c = cast(game), at = SPOTS.handle; c.only({ wen: WEN }); c.wen.looks = () => at; b.lamps = 1; b.down = b.pilot = 0; let part: 'all' | 'throws' | 'cord' | 'hold' | 'pilot' | 'lit' = 'all', t = 0, held = 0, tick = 0, end: (() => void) | null = null;
  const to = (p: typeof part): void => { part = p; t = 0; }, near = (): boolean => flat(game.hero.pos, at) < 2.6;
  return {
    get hands() { return part === 'all' || part === 'cord' || part === 'pilot' ? 'walk' as const : 'none' as const; }, to: V(at.x, F, at.z), skip() { b.lamps = b.pilot = b.down = 1; to('lit'); t = 9; },
    use: () => (!near() ? null : part === 'all' ? { at, word: 'Pull the handle', press() { to('throws'); game.sound('lever', at); } } : part === 'cord' || part === 'pilot' ? { at: V(at.x, at.y + 0.6, at.z + 0.5), word: 'Pull the cord', press() { game.sound('dry_fire', at); if (part === 'pilot') { b.lamps = 1; to('lit'); end = game.says('m12/board.older'); } else { b.lamps = 0; to('hold'); } } } : null),
    get prompt() { return part === 'hold' ? { press: 'interact' as const, text: 'Hold it down', hold: HOLDS, far: held / HOLDS } : null; },
    tick(dt) {
      t += dt; if (part === 'throws') { b.down = t < 0.5 ? t / 0.5 : t < 1.5 ? 1 : Math.max(0, 1 - (t - 1.5) / 0.12); b.lamps = t < 0.4 ? 1 : t < 1.5 ? 0.25 + 0.06 * Math.sin(t * 40) : 1; if (t >= 0.5 && t - dt < 0.5) game.sound('groan', at); if (t >= 1.5 && t - dt < 1.5) game.sound('hit_metal', at); if (t > 2.2) { b.down = 0; b.lamps = 1; to('cord'); } }
      else if (part === 'hold') {
        if (game.hand.isHeld('interact')) { b.down = Math.min(1, b.down + dt * 6); held += dt; if (Math.floor(held) > tick) { tick = Math.floor(held); game.sound('table_tap', at); } } else { if (held > 0.2) game.sound('hit_metal', at); held = tick = 0; b.down = Math.max(0, b.down - dt * 9); }
        if (held >= HOLDS) { b.pilot = 1; b.down = 1; game.sound('bulb', at); to('pilot'); }
      } return part === 'lit' && t > 3.2 ? 'done' : 'on';
    },
    lens: () => (part === 'throws' || part === 'hold' || part === 'lit' ? shot(V(at.x - 2.7, F + 1.9, at.z - 1.6), V(at.x, F + 1.65, at.z + 0.9), 48) : null), stop() { end?.(); },
  } as Playing;
};
export const fiveSeconds = scene('five-seconds', 'wen', 'board', { wen: WEN }, { begins(game) { const b = board(game); b.lamps = b.pilot = b.down = 1; } });
/** the foot of the cable, and the chair */
export const cable: Beat = ({ game, fresh }) => { if (fresh) game.put('board'); game.light.reset(); white(game).put(1); const { chair } = SPOTS; cast(game).only({ wen: [chair.x + 0.9, chair.z + 0.5, 0.2], fei: [chair.x + 2.4, chair.z + 1.9, -2.2], /* (on the open side: by the pier the coats hung before her) */ yun: [chair.x + 1.3, chair.z + 3.3, -2.9] }); return goesTo(game, V(chair.x + 0.8, F, chair.z + 2), 2, () => {
  // (what he speaks of is in the picture: the chair and the dial, and then the cable, up until the light stops)
  game.put('cable'); const talk = among(game, 'cable', 'wen'), { x, z } = chair, show: Readonly<Record<string, Lens>> = { bowls: shot(V(x + 2.7, F + 1.45, z + 1.8), V(x - 1.9, F + 1.1, z - 0.3), 44), switch: shot(V(x + 1.4, F + 1.5, z + 1.2), V(x - 1.6, F + 13, z - 2.4), 62) };
  return { ...talk, skip: () => talk.skip?.(), lens: (dt) => show[game.line ?? ''] ?? talk.lens?.(dt) ?? null };
}); };
