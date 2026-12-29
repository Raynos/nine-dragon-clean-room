// Mission 20, the end of it on the roof (missions/m16-m20.md, M20, "4. The choice"): the last clash, C11; then it is his turn to be Master Ren, and he may do one of three things; and
// what comes of the one he does. None of them is the right one, and nothing here says so. The switch is lever.ts.
//
//   clash    1  3 s and his press   both her swords against his one, locked; none comes: a second later by itself
//            2  3 s   he turns his wrist, as their master did. The sword in her right hand goes off the roof, spinning, tassel last
//            3  4 s   behind him. She is on one knee, the comb loose, the left sword still in her hand; the open door is behind him
//   choice   three things in the world with a red edge, each held for a second and a half. No timer. If he waits, she says one line, once
//            "Turn your back" is walked, ten steps: at the fourth he hears her get up. Whoever looks round has to go back for his sword, and choose again
//   deed     what follows it as a film: the cut, or the hand. Whoever turned his back has walked it already
import * as THREE from 'three/webgpu';
import type { Beat, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { angDiff, clamp, lerp } from '../../core/rng';
import type { HeroState } from '../../hero/state';
import { LOCK } from '../../duel/clips';
import { bodyOf, Hers, swordLike } from '../m18/her';
import { once } from '../m2/talks';
import type { Goes } from '../plain';
import { ROOF, roofOf } from '../roof/roof';
import { shot } from '../standing';
import { AT, blades, hand, stands } from './both-hands';
import { Tags } from './tags';

export type Chose = 'cut' | 'turn' | 'hand';
const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), EAST = Math.PI / 2, flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z), ease = (k: number): number => { const u = clamp(k, 0, 1); return u * u * (3 - 2 * u); }, { stair: S } = ROOF;
/** where they are when it is over: she before the lit valley, he with the switch behind him, ten steps to it */
export const SHE = V(-0.95, 0, 0.35), HE = V(SHE.x + LOCK.apart, 0, SHE.z), /** so near to the iron he has come to it (m) */ THERE = 0.9;
export const C11 = { ends: [3, 6, 10], /** none comes: a second later by itself */ alone: 1 } as const;
export const CHOICE = { holds: 1.5, /** s before she says her one line */ waits: 12, /** he lays it down (s) */ lays: 1.5, /** m: his fourth step, and there he hears her get up */ fourth: 2.7, /** rad: turned so far from the iron he has looked round */ round: 1.75 } as const;
/** s: the two films */ export const DEEDS = { cut: { ends: [4.6, 5.9, 9.6, 12.4, 14.6] }, hand: { ends: [3.4, 7.6, 10.2, 13.4, 15] } } as const;
const pictureIn = (ends: readonly number[], t: number): { n: number; k: number } => { const n = Math.min(ends.length - 1, ends.filter((e) => e <= t).length); return { n: n + 1, k: t - (n ? ends[n - 1]! : 0) }; };

/** what lies about up there now: her right sword on its way over the edge, his on the stones, her comb */
const things = once((game: Game) => {
  const own = bodyOf(game)?.sword, blade = (name: string): THREE.Group => { const g = new THREE.Group(); if (own) g.add(swordLike(own)); g.name = name; g.visible = false; g.traverse((o) => { o.frustumCulled = false; }); game.scene.add(g); return g; };
  const comb = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.03, 0.008), new THREE.MeshStandardNodeMaterial({ color: 0xd8c8a4, roughness: 0.5 })); comb.visible = false; comb.name = 'her comb'; comb.frustumCulled = false; (bodyOf(game)?.sockets.head ?? game.scene).add(comb); return { flies: blade('her right sword'), his: blade('his sword on the stones'), comb };
});
const kept = new WeakMap<Game, Hers>();
/** she is one and the same from the last clash until the city has answered: `leaves` ends it */
export const zhen = (game: Game): Hers => { let h = kept.get(game); if (!h) { h = new Hers(game, SHE, EAST); h.st.tied = false; kept.set(game, h); } return h; };
/** nothing of the end is there any more */
export function leaves(game: Game): void { const h = kept.get(game); if (h) { h.clipAt(null); h.st.mode = 'move'; h.st.down = undefined; h.st.dips = 0; h.st.contact = undefined; h.st.tied = true; h.hand = null; h.bare = false; h.stop(); kept.delete(game); } const { flies, his, comb } = things(game); flies.visible = his.visible = comb.visible = false; blades(game).second.visible = false; if (game.him?.sword) game.him.sword.visible = true; }

/** where his sword lies, and where he stood as he laid it down */ const LAID = V(HE.x - 0.2, 0.03, HE.z - 0.5);
const lies = (o: THREE.Object3D, at: Vec, turn: number): void => { o.visible = true; o.position.set(at.x, 0.03, at.z); o.rotation.set(Math.PI / 2, 0, turn); };
/** his own sword is on the stones, or on him again */
export const laid = (game: Game, yes: boolean): void => { const { his } = things(game); if (yes) lies(his, LAID, EAST); else his.visible = false; if (game.him?.sword) game.him.sword.visible = !yes; };
/** in her left hand, or on the stones where she put it */
const second = (game: Game, at: Vec | null, turn = 1.2): void => { const b = blades(game); if (!at) { b.left(); return; } game.scene.attach(b.second); b.second.scale.setScalar(1); lies(b.second, at, turn); };
/** her comb, in the knot at the back of her head: half out of it, or straight; null: as her hair has it */
const combs = (game: Game, how: 'loose' | 'straight' | null): void => { const { comb } = things(game), loose = how === 'loose'; comb.visible = !!how; comb.position.set(loose ? 0.045 : 0, loose ? 0.1 : 0.125, loose ? -0.125 : -0.1); comb.rotation.set(0.5, 0, loose ? 0.75 : 0); };
/** on one knee, the left sword in her hand, the comb loose */
export function kneels(game: Game): Hers { const her = zhen(game); her.put(SHE, EAST); her.st.mode = 'down'; her.st.down = { t: 0.9, up: Infinity, knee: true }; her.bare = true; her.hand = null; her.clipAt(null); her.looks = null; second(game, null); combs(game, 'loose'); return her; }
/** where she lies after the cut, on her back, her hair straight */ export const LIES = V(SHE.x + 0.15, 0, SHE.z);
export function lying(game: Game, t = 9): Hers { const her = zhen(game); her.put(LIES, EAST); her.st.mode = 'down'; her.st.down = { t, crumples: true, lies: 1 }; her.bare = true; her.hand = null; her.looks = null; her.clipAt(null); second(game, V(SHE.x + 0.5, 0, SHE.z + 0.7)); combs(game, null); return her; }

export const clash: Beat = ({ game }) => {
  game.light.reset(); const her = zhen(game), roof = roofOf(game), { flies } = things(game), heard = new Set<string>(); let t = 0, out = false, held = true, locked = 0; roof.lever(0); laid(game, false);
  const first = (n: string, does: () => void): void => { if (!heard.has(n)) { heard.add(n); does(); } };
  const step = (): void => {
    const { n, k } = pictureIn(C11.ends, t); flies.visible = false;
    if (n === 1) { her.put(SHE, EAST); her.st.mode = 'move'; her.bare = false; second(game, null); her.clipAt('zhen_locked_both' as never, 1 + ((locked / LOCK.round) % 1)); combs(game, null); first('locked', () => { game.sound('parry', V(0, 1.3, 0)); game.sound('silence'); }); return; }
    if (n === 2) {
      her.bare = true; her.clipAt('zhen back', clamp(k / 1.1, 0, 1)); second(game, null); first('gone', () => { game.sound('parry', SHE); game.sound('jian_swing', SHE); }); flies.visible = k < 2.6;
      /* (over the low wall to the north, and down: the tassel is its last end) */ flies.position.set(SHE.x + 0.5 - 0.5 * k, 1.4 + 3.3 * k - 3.6 * k * k, SHE.z - 0.5 - 6.4 * k); flies.rotation.set(k * 9, 0.4, k * 5); return;
    }
    kneels(game); her.looks = () => ({ ...HE, y: 0 });
  };
  const playing: Playing & { readonly picture: number } = {
    film: true, hands: 'none', get picture() { return pictureIn(C11.ends, t).n; }, skip() { out = true; },
    // (it waits for him, and not for ever)
    get asks() { return held && t > 1.1 && t < C11.ends[0] ? { press: 'attack' as const, done: 0, lasts: clamp((C11.ends[0] + C11.alone - locked) / (C11.alone + 1.9), 0, 1) } : null; },
    lens(): Lens { const { n, k } = pictureIn(C11.ends, t), a = game.camera.aspect, mid = (SHE.x + HE.x) / 2; if (n === 1) return shot(V(mid + 0.06 * locked, 1.32, SHE.z + 3), V(mid, 1.18, SHE.z), 40, a); if (n === 2) return k < 0.7 ? shot(V(mid + 0.4, 1.4, SHE.z + 3), V(mid - 0.1, 1.25, SHE.z), 42, a) : shot(V(SHE.x + 1.9, 1.7, SHE.z + 3.4), V(SHE.x - 0.3, 1.5, SHE.z - 4), 50, a); return shot(V(HE.x + 1.2, 1.78, HE.z + 1.3 - 0.02 * k), V(SHE.x + 0.2, 0.85, SHE.z - 0.1), 46, a); },
    body(): HeroState { const { n, k } = pictureIn(C11.ends, t); if (n === 1) return stands(HE, -EAST, { clip: { name: 'locked', u: 1 + ((locked / LOCK.round) % 1) } }); return stands(HE, -EAST, { lookAt: { ...SHE, y: 1.1 }, ...(n === 2 && k < 1.3 ? { clip: { name: 'zhen rising', u: clamp(k / 1.1, 0, 1) } } : {}) }); },
    tick(dt) { locked += dt; if (held && t + dt >= C11.ends[0] - 0.05) { if (locked < C11.ends[0] + C11.alone) { step(); if (game.hand.consume('attack')) held = false; return out ? 'done' : 'on'; } held = false; } else if (held && t > 1.1 && game.hand.consume('attack')) { held = false; t = C11.ends[0] - dt; } t += dt; step(); return out || t >= C11.ends[2] ? 'done' : 'on'; },
    stop() { flies.visible = false; her.clipAt(null); kneels(game); game.sound('wind-back'); game.put({ at: { ...HE, y: 0.02 }, facing: -EAST }); },
  };
  step(); return playing;
};

/** where each of the three hangs: on her, on the switch, on his own empty hand */
export const OPTIONS = [{ id: 'cut', text: 'Cut', key: 'nextMelee' }, { id: 'turn', text: 'Turn your back', key: 'rise' }, { id: 'hand', text: 'Hold out a hand', key: 'reversal' }] as const;
/** The direction to press, even when a special shot looks back at him. */
export function walkArrow(p: Vec, target: Vec, yaw: number): string {
  const bearing = Math.round((Math.atan2(target.x - p.x, p.z - target.z) + yaw) * 4 / Math.PI);
  return '↑↗→↘↓↙←↖'[(bearing % 8 + 8) % 8]!;
}
/** `chooses`: it is kept, once and for good */
export const choiceOf = (chooses: (c: Chose) => void): Beat => ({ game, fresh, tries }) => {
  const { hero } = game, roof = roofOf(game), lever = game.marks.lever!.at, was = game.armed, L = ROOF.lever; let on: 'waits' | 'lays' | 'walks' | 'round' = 'waits', t = 0, stood = 0, said = false, hush: (() => void) | null = null, up = false, tags: Tags | null = null; game.light.reset(); roof.lever(0);
  const left = (): Vec => { const f = hero.facing; return V(hero.pos.x + Math.cos(f) * 0.42 + Math.sin(f) * 0.12, hero.pos.y + 0.9, hero.pos.z - Math.sin(f) * 0.42 + Math.cos(f) * 0.12); };
  const spots: Readonly<Record<Chose, () => Vec>> = { cut: () => V(SHE.x, 1.25, SHE.z), turn: () => V(L.x - 0.35, L.y + 1.2, L.z), hand: left };
  const asks = (): void => { on = 'waits'; t = 0; kneels(game).looks = () => hero.pos; laid(game, false); game.armed = true; tags = new Tags(game, OPTIONS.map((o) => ({ ...o, act: 'interact' as const, at: spots[o.id] })), CHOICE.holds); };
  if (fresh || tries || flat(hero.pos, HE) > 2) game.put({ at: { ...HE, y: 0.02 }, facing: -EAST }); asks(); const quiet = (): void => { tags?.stop(); tags = null; };
  /* (his lens was behind him as he began to walk: turned from there so far, or walking back) */ let ahead = 0; const looksRound = (): boolean => Math.abs(angDiff(ahead, game.cam.yaw)) > CHOICE.round || hero.vel.x < -0.8;
  const playing: Goes & Playing & { readonly on: string; readonly tags: Tags | null } = {
    get on() { return on; }, get tags() { return tags; }, get hands() { return on === 'lays' ? 'none' as const : 'walk' as const; }, get to() { return on === 'walks' ? lever : on === 'round' ? V(LAID.x, 0, LAID.z) : null; },
    get prompt() {
      if (on !== 'walks' && on !== 'round') return null;
      const arrow = walkArrow(hero.pos, on === 'walks' ? lever : LAID, game.cam.yaw - ahead - EAST);
      return { press: 'walk' as const, text: arrow + (on === 'walks' ? ' Walk to the lever.' : ' Go back for your sword.') };
    },
    lens(): Lens | null {
      const a = game.camera.aspect; if (on === 'lays') return shot(V(HE.x + 0.4, 1.3, HE.z + 3.1), V(HE.x - 0.5, 0.75, HE.z), 42, a); if (on !== 'walks') return null;
      // (before him, and she behind him, small, with a sword in her left hand)
      const p = hero.pos; return shot(V(Math.min(p.x + 2.1, ROOF.house.x0 - 0.15), 1.62, p.z + 0.42), V(p.x, 1.42, p.z), 36, a);
    },
    body(): HeroState | null { return on === 'lays' ? stands(HE, lerp(-EAST, -EAST - Math.PI, ease((t - 0.9) / (CHOICE.lays - 0.9))), { armed: t < 0.6, dips: Math.sin(Math.PI * clamp(t / 0.9, 0, 1)) }) : null; },
    skip() { /* the one thing that cannot be skipped */ },
    draw() { tags?.draw(); if (on !== 'waits') laid(game, on !== 'lays' || t > 0.6); },
    tick(dt) {
      t += dt; const her = zhen(game), stand = (): void => { her.st.mode = 'move'; her.st.down = undefined; her.clipAt('zhen rest', 1); her.looks = () => hero.pos; };
      if (on === 'waits') {
        stood += dt; if (!said && stood > CHOICE.waits) { said = true; hush = game.says('m20/choice.dark'); her.speaks = () => stood < CHOICE.waits + 2.6; }
        const c = tags!.tick(dt) as Chose | null; if (!c) return 'on'; quiet(); her.speaks = null; if (c !== 'turn') { chooses(c); return 'done'; }
        on = 'lays'; t = 0; up = false; game.armed = false; game.sound('rustle', HE); return 'on';
      }
      if (on === 'lays') { if (t - dt < 0.6 && t >= 0.6) game.sound('duel_touch', LAID); if (t > CHOICE.lays) { on = 'walks'; t = 0; game.put({ at: { ...HE, y: 0.02 }, facing: EAST }); ahead = game.cam.yaw; } return 'on'; }
      if (on === 'walks') {
        const gone = hero.pos.x - HE.x; if (!up && gone > CHOICE.fourth) { up = true; stand(); game.sound('rustle', SHE); game.sound('step_wet', SHE); }
        if (t > 0.4 && looksRound()) { on = 'round'; t = 0; up = true; stand(); return 'on'; }
        if (flat(hero.pos, lever) < THERE) { chooses('turn'); return 'done'; } return 'on';
      }
      // he has looked round: she stands there with the point down. He goes back for his sword, and she goes down on one knee again
      if (flat(hero.pos, LAID) < 0.95) { her.clipAt(null); game.sound('jian_swing', LAID); asks(); } return 'on';
    },
    stop() { quiet(); hush?.(); game.armed = was; if (on !== 'walks') laid(game, false); },
  };
  return playing;
};

/** quick, and without a sound; and then her comb */
const cut: Beat = ({ game }) => {
  const ends = DEEDS.cut.ends, heard = new Set<string>(); let t = 0, out = false, hush: (() => void) | null = null; const first = (n: string, does: () => void): void => { if (!heard.has(n)) { heard.add(n); does(); } }, IRON = V(ROOF.lever.x, 0.4, ROOF.lever.z), BY = V(LIES.x + 0.62, 0, LIES.z + 0.5);
  const step = (): void => {
    const { n, k } = pictureIn(ends, t); if (n <= 2) { const her = kneels(game); her.looks = () => IRON; her.speaks = () => n === 1 && k > 0.7 && k < 4.2; if (n === 1 && k > 0.7) first('says', () => { hush = game.says('m20/choice.touches'); }); if (n === 2 && k > 0.45) first('cut', () => { game.sound('jian_hit', SHE); }); return; }
    // (he has her before she falls)
    const her = lying(game, n === 3 ? Math.min(2, k * 0.5) : 9); her.speaks = null; combs(game, n < 4 || (n === 4 && k < 1.6) ? 'loose' : 'straight'); if (n === 4 && k > 1.2) first('comb', () => { game.sound('rustle', LIES); });
  };
  const playing: Playing = {
    film: true, hands: 'none', skip() { out = true; },
    lens(): Lens { const { n, k } = pictureIn(ends, t), a = game.camera.aspect; if (n === 1) return shot(V(HE.x - 0.28, 1.45, HE.z + 0.5), V(SHE.x, 1.08, SHE.z), 34 - 0.6 * k, a); if (n === 2) return shot(V(HE.x + 1.5, 1.75, HE.z + 1.1), V(SHE.x, 1, SHE.z), 44, a); if (n === 3) return shot(V(SHE.x + 0.6, 1.25, SHE.z + 3.1), V(SHE.x + 0.3, 0.55, SHE.z), 42, a); if (n === 4) return shot(V(LIES.x + 1.1, 0.85, LIES.z + 1.6), V(LIES.x, 0.3, LIES.z), 32, a); return shot(V(SHE.x - 2.4, 0.7, SHE.z + 1.5), V(4, 1.2, 0.8), 46, a); },
    body(): HeroState {
      const { n, k } = pictureIn(ends, t), face = Math.atan2(LIES.x - BY.x, LIES.z - BY.z); if (n === 1) return stands(HE, -EAST, { lookAt: { ...SHE, y: 1.1 } }); if (n === 2) return stands(V(lerp(HE.x, SHE.x + 0.8, ease(k / 0.45)), 0, HE.z), -EAST, { clip: { name: 'zhen back', u: clamp(k / 0.75, 0, 1.5) } });
      if (n === 3) return stands(BY, face, { armed: false, dips: 1, contact: { weight: 1, left: hand(V(LIES.x + 0.2, 0.55 - 0.3 * ease(k / 2.2), LIES.z + 0.2)), right: hand(V(LIES.x - 0.1, 0.75 - 0.48 * ease(k / 2.2), LIES.z + 0.1)), lean: 0.5 } });
      if (n === 4) return stands(BY, face, { armed: false, dips: 1, contact: { weight: 1, right: hand(V(LIES.x + 0.02, 0.26, LIES.z + 0.08)), lean: 0.5 } });
      const p = V(lerp(1.2, 5.2, clamp(k / 2.2, 0, 1)), 0, lerp(0.8, AT.z, clamp(k / 2.2, 0, 1))); return stands(p, EAST, { armed: false, vel: V(1.8, 0, 0) });
    },
    tick(dt) { t += dt; step(); return out || t >= ends.at(-1)! ? 'done' : 'on'; }, stop() { hush?.(); lying(game).speaks = null; },
  };
  step(); return playing;
};

/** where the two of them stand to it, and where her hands are */
const BESIDE = V(SHE.x + 1.05, 0, SHE.z), HANDS = V(SHE.x + 0.5, 1.12, SHE.z), DROPS = V(SHE.x + 0.3, 0, SHE.z + 0.62);
const holdsOut: Beat = ({ game }) => {
  const ends = DEEDS.hand.ends, heard = new Set<string>(); let t = 0, out = false; const first = (n: string, does: () => void): void => { if (!heard.has(n)) { heard.add(n); does(); } };
  const step = (): void => {
    const { n, k } = pictureIn(ends, t); laid(game, n > 1 || k > 0.7); if (n > 1 || k > 0.7) first('laid', () => { game.sound('duel_touch', LAID); }); if (n === 5) { const her = zhen(game); her.st.mode = 'move'; her.st.down = undefined; her.put(V(SHE.x + 0.1, 0, SHE.z), EAST); her.bare = true; combs(game, null); her.hand = { at: HANDS, side: 'left' }; second(game, DROPS, 0.6); return; }
    const her = kneels(game); her.looks = () => (n === 2 && k > 2.4 ? V(HANDS.x, HANDS.y - 1.5, HANDS.z) : V(BESIDE.x, 0, BESIDE.z)); const LOW = V(SHE.x + 0.3, 0.62, SHE.z - 0.28);
    // her right one comes first, and it is empty. She looks at it, and takes it away again
    if (n === 2) { const u = ease((k - 0.5) / 1.1) * (1 - ease((k - 3) / 0.9)); her.hand = { at: V(lerp(LOW.x, HANDS.x - 0.1, u), lerp(LOW.y, HANDS.y - 0.04, u), lerp(LOW.z, HANDS.z - 0.05, u)), side: 'right' }; }
    const loose = n > 3 || (n === 3 && k > 1); if (loose) { const f = n > 3 ? 1 : clamp((k - 1) / 0.32, 0, 1); second(game, DROPS, 0.6); const b = blades(game).second; b.position.y = lerp(0.6, 0.03, f * f); b.rotation.x = lerp(0.9, Math.PI / 2, f); if (f >= 1) first('falls', () => { game.sound('hit_metal', DROPS); game.sound('steel_snap', DROPS); }); }
    if (n === 4) { const u = ease((k - 0.5) / 1.3), shakes = 0.008 * Math.sin(k * 41) * (1 - ease((k - 2) / 1)); her.hand = { at: V(lerp(SHE.x + 0.28, HANDS.x - 0.02, u), lerp(0.66, HANDS.y - 0.02, u) + shakes, lerp(SHE.z + 0.3, HANDS.z + 0.02, u) + shakes), side: 'left' }; if (u >= 1) first('takes', () => { game.sound('rustle', HANDS); }); }
  };
  const playing: Playing = {
    film: true, hands: 'none', skip() { out = true; },
    lens(): Lens { const { n, k } = pictureIn(ends, t), a = game.camera.aspect, m = SHE.x + 0.5; if (n === 1) return shot(V(m + 0.3, 1.35, SHE.z + 3.2), V(m, 0.95, SHE.z), 42, a); if (n === 2) return shot(V(m + 0.55, 1.5, SHE.z + 1.5), V(m - 0.15, 1.02, SHE.z), 38, a); if (n === 3) return shot(V(m + 0.9, 0.8, SHE.z + 1.7), V(m - 0.25, 0.55, SHE.z + 0.3), 40, a); if (n === 4) return shot(V(m + 0.35, 1.34, SHE.z + 1.05 - 0.04 * k), V(m - 0.04, 1.08, SHE.z), 30, a); return shot(V(m - 2.4, 1.6, SHE.z + 2.2), V(3, 1.1, 0.7), 46, a); },
    body(): HeroState { const { n, k } = pictureIn(ends, t), u = n === 1 ? ease((k - 1.6) / 1) : 1; return stands(BESIDE, -EAST, { armed: n === 1 && k < 0.7, dips: n === 1 ? Math.sin(Math.PI * clamp(k / 1.3, 0, 1)) : 0, lookAt: { ...SHE, y: n < 5 ? 1.05 : 1.5 }, contact: u > 0 ? { weight: u, right: { ...HANDS, y: HANDS.y - 0.02, curl: 0.35 }, lean: 0.12 } : undefined }); },
    tick(dt) { t += dt; step(); return out || t >= ends.at(-1)! ? 'done' : 'on'; }, stop() { laid(game, true); },
  };
  step(); return playing;
};
const NOTHING: Playing = { hands: 'none', tick: () => 'done', stop() { /* he has walked it */ } };
export const deedOf = (chosen: () => Chose): Beat => (c) => { const which = chosen(); return which === 'cut' ? cut(c) : which === 'hand' ? holdsOut(c) : { ...NOTHING }; };

/** How she is while he pulls. After the cut she lies where he laid her; when he trusts her with his back she stands there; and with his hand in hers she is at the iron too */
export function atTheIron(game: Game, chosen: Chose): Hers {
  if (chosen === 'cut') return lying(game); const her = zhen(game); her.st.dips = 0; her.st.mode = 'move'; her.st.down = undefined; her.clipAt(null); combs(game, null); her.bare = true; her.hand = null; laid(game, true);
  if (chosen === 'turn') { her.put(SHE, EAST); second(game, null); her.clipAt('zhen rest', 1); her.looks = () => AT; } else { her.put(V(AT.x, 0, AT.z + 0.42), EAST); second(game, DROPS, 0.6); her.looks = null; }
  return her;
}
/** her sword on the wet stone, and her feet, on the stair, going away */
export const goesDown = (game: Game): void => { const her = zhen(game); her.clipAt(null); her.looks = null; second(game, V(SHE.x + 0.4, 0, SHE.z + 0.2)); her.goes([V(-6.2, 0, 2.4), V(S.x1 + 0.3, 0, S.z0 + 0.5), V(S.x0 + 1.2, 0, S.z0 + 0.5)], -EAST, 1.7); };
