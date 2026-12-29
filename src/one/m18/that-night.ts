// Cutscene C4, that night (missions/m16-m20.md, M18): thirty seconds, seven pictures, no words. It is the roof of src/one/roof, on a clear night a year ago.
//
//   1  4 s  the whole valley, ten engines turning, the lower half dark with candles in it; two small figures; 11:59. She has two swords
//   2  6 s  from the side, whole bodies: three exchanges, and the sword in her right hand goes spinning off the roof. A face at the slot below them
//   3  6 s  she is on one knee. He lays his sword down, straight, puts her comb right, looks at the clock, and turns his back. The slot is empty
//   4  4 s  midnight: the top half goes black by itself. He hangs his whole weight on the lever, and it starts to come
//   5  3 s  in one piece, from behind her: a knock of iron. One step, and one cut, two seconds after the knock
//   6  3 s  wide, from the side: the lever goes back up by itself, the sword falls beside it
//   7  4 s  12:01. The stairhead: Tao, out of breath. Past him the lights of the top come back on
//
// Master Ren has a plain body and no finished face yet: that is the owner's to say, and he is only seen small, from the side and from behind.
import * as THREE from 'three/webgpu';
import type { Beat, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clamp, lerp } from '../../core/rng';
import type { GangRole } from '../../hero/gang';
import type { HeroState } from '../../hero/state';
import { M } from '../../metrics';
import { once } from '../m2/talks';
import { PUBLIC } from '../m4/folk';
import { pullAt } from '../roof/pull';
import { ROOF, roofOf } from '../roof/roof';
import { shot, Standing } from '../standing';
import { bodyOf, Hers, swordLike } from './her';

/** when each picture ends (s) */
export const C4 = { ends: [4, 10, 16, 20, 23, 26, 30], /** in the fifth: the knock, and the cut two seconds later; in the second: the three blows, and the sword goes */ knock: 0.55, cut: 2.55, blows: [0.5, 1.9, 3.3], gone: 3.75, /** in the third: it is laid down, the comb, the clock, his back */ lays: 0.7, comb: 2.2, clock: 3.9, back: 4.9, slot: 5.2 } as const;
const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), HER = V(3.4, 0, 1.15), HIM = V(5.3, 0, 1.15), TO_HER = -Math.PI / 2, TO_HIM = Math.PI / 2, { lever: L, stair: S, house: H } = ROOF;
export const REN = ((): GangRole => { const r = PUBLIC[1]!; return { ...r, seed: 1881, params: { sex: 0, age: 61, height: 1.76, build: -0.05, muscle: 0.5, skin: 0.42 }, outfit: { ...r.outfit, coat: { ...r.outfit.coat, col: [0.13, 0.15, 0.2], trim: [0.3, 0.27, 0.2] }, trousers: [0.09, 0.1, 0.13], sword: true } } as GangRole; })();
/** who is in it: made with the place, so that nothing comes new in a film */
export const cast = once((game: Game) => {
  const ren = new Standing(game.scene, REN, { x: HIM.x, z: HIM.z, facing: TO_HER }); game.extras.add(ren); ren.st.armed = true; const own = bodyOf(game)?.sword, blade = (name: string): THREE.Group => { const g = new THREE.Group(); if (own) { g.add(swordLike(own)); } g.name = name; g.visible = false; g.traverse((o) => { o.frustumCulled = false; }); game.scene.add(g); return g; };
  return { ren, right: blade('the sword that goes off the roof'), left: blade('the sword in her left hand'), his: blade('his own sword'), comb: ((): THREE.Mesh => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.03, 0.008), new THREE.MeshStandardNodeMaterial({ color: 0xd8c8a4, roughness: 0.5 })); m.visible = false; m.name = 'the comb'; m.frustumCulled = false; game.scene.add(m); return m; })() };
});
/** which picture it is at `t`, and how far into it (s) */
export const pictureAt = (t: number): { n: number; k: number } => { const n = Math.min(C4.ends.length - 1, C4.ends.filter((e) => e <= t).length); return { n: n + 1, k: t - (n ? C4.ends[n - 1]! : 0) }; };

export const thatNight: Beat = ({ game }) => {
  game.put('stairhead'); game.light.reset(); const roof = roofOf(game), c = cast(game), her = new Hers(game, HER, TO_HIM), { ren, right, left, his } = c, hold = her.st, heard = new Set<string>(); let t = 0, out = false, was = 0; roof.lever(0); roof.says('11:59'); roof.upper.power.value = 1; ren.hide(false); ren.st.mode = 'move'; ren.st.contact = undefined; ren.st.armed = true; ren.put(HIM.x, HIM.z, TO_HER);
  const sound = (id: string, name: string, at?: Vec): void => { if (!heard.has(name)) { heard.add(name); game.sound(id, at); } }, hand = (x: number, y: number, z: number): Vec & { curl: number } => ({ x, y, z, curl: 1 });
  const step = (): void => {
    const { n, k } = pictureAt(t), blow = C4.blows.filter((b) => k >= b).length; right.visible = left.visible = his.visible = false; hold.mode = 'move'; her.bare = false; c.comb.visible = false; roof.lever(0); her.hand = null;
    if (n === 1) { her.put(HER, TO_HIM); }
    if (n === 2) { // his wrist turns, and hers opens
      const b = C4.blows[blow - 1] ?? 0, u = clamp((k - b) / 1.15, 0, 1); her.put({ ...HER, x: HER.x + 0.35 * Math.sin(k * 1.1) }, TO_HIM); if (blow && k - b < 1.15) { her.clipAt((['zhen across', 'zhen rising', 'zhen back'] as const)[blow - 1]!, u); ren.st.clip = { name: (['zhen back', 'zhen across', 'zhen rising'] as const)[blow - 1]!, u: clamp(u * 1.08, 0, 1) }; } else { her.clipAt(null); ren.st.clip = null; } if (blow) sound('parry', `blow ${blow}`, HER);
      if (k > C4.gone) { const f = k - C4.gone; her.bare = true; right.visible = true; right.position.set(HER.x + 0.9 + f * 1.2, 1.5 + 3.4 * f - 4.4 * f * f, HER.z - 0.4 - f * 7.2); right.rotation.set(f * 9, 0.4, f * 5); sound('jian_swing', 'gone', HER); }
    }
    if (n === 3) {
      her.clipAt(null); ren.st.clip = null; hold.mode = 'cower'; her.bare = true; her.put(HER, TO_HIM); left.visible = true; left.position.set(HER.x + 0.35, 0.03, HER.z + 0.42); left.rotation.set(Math.PI / 2, 0, 1.2); c.comb.visible = true; const loose = k < C4.comb + 0.8; c.comb.position.set(HER.x - 0.05, loose ? 1.03 : 1.1, HER.z + (loose ? 0.13 : 0.06)); c.comb.rotation.set(0, 0.3, loose ? 0.7 : 0.1);
      const down = k > C4.lays, near = clamp((k - 1.2) / 0.8, 0, 1), x = lerp(HIM.x, HER.x + 0.72, near); ren.st.armed = !down; his.visible = down; his.position.set(HIM.x - 0.3, 0.03, HIM.z - 0.55); his.rotation.set(Math.PI / 2, 0, Math.PI / 2); if (down) sound('duel_touch', 'laid', HIM);
      ren.put(x, HIM.z, k > C4.back ? TO_HIM : TO_HER); ren.st.contact = k > C4.comb && k < C4.comb + 1.2 ? { weight: 1, right: hand(HER.x + 0.02, 1.1, HER.z + 0.08), lean: 0.5 } : undefined; ren.looks = k > C4.clock ? () => V(H.x0, H.door.high - 1, H.door.z) : () => HER;
    }
    if (n >= 4) { // his whole weight on it
      const pull = n === 4 ? clamp((k - 1.6) / 2.4, 0, 1) * 0.55 : n === 5 ? lerp(0.55, 1, clamp(k / C4.knock, 0, 1)) : 0, back = n === 6 ? Math.max(0, 1 - k / 0.7) : 0, l = n === 6 ? back : n === 7 ? 0 : pull; roof.lever(l); ren.looks = null; ren.st.armed = false; his.visible = true; his.position.set(HIM.x - 0.3, 0.03, HIM.z - 0.55); his.rotation.set(Math.PI / 2, 0, Math.PI / 2);
      const { at, dips, contact } = pullAt(roof, n >= 6 ? 1 : l, 'alone');
      const hit = n >= 6 || (n === 5 && k > C4.cut + 0.18);
      ren.put(at.x, at.z, TO_HIM);
      ren.st.contact = hit ? undefined : contact;
      ren.st.dips = hit ? 0 : dips;
      ren.st.mode = hit ? 'down' : 'move';
      if (n === 4 && k > 0) { roof.upper.power.value = 0; sound('blackout_down', 'midnight', V(0, 20, 0)); }
      if (n === 5 && k > C4.knock) sound('steel_snap', 'the knock', V(L.x, L.y, L.z)); left.visible = n === 6; left.position.set(L.x - 1.35, 0.03, L.z + 0.62); left.rotation.set(Math.PI / 2, 0, 0.5 + 0.8 * clamp(k / 0.5, 0, 1)); if (n === 6) sound('hit_metal', 'falls', V(L.x - 1.3, 0, L.z));
      const on = n === 5 ? clamp((k - C4.cut + 0.55) / 0.5, 0, 1) : n > 5 ? 1 : 0; her.put({ ...HER, x: lerp(HER.x + 0.7, L.x - 2.35, on) }, TO_HIM); hold.mode = 'move'; her.bare = n >= 6; if (n === 5) { const u = clamp((k - C4.cut + 0.5) / 1.4, 0, 1); her.clipAt(u > 0 ? 'zhen back' : null, u); if (k > C4.cut) sound('jian_hit', 'the cut', HIM); } else her.clipAt(null);
      if (n === 7) { her.hand = { at: V(her.pos.x + 0.36, 1.18, her.pos.z - 0.1), side: 'left' }; her.looks = () => V(her.pos.x + 0.4, -0.4, her.pos.z - 0.1); roof.says('12:01'); if (k > 0.9) { roof.upper.power.value = 1; sound('blackout_up', 'back', V(0, 20, 0)); } } else her.looks = null;
    }
  };
  const lenses = (): Lens => {
    const { n, k } = pictureAt(t), a = game.camera.aspect, face = V(S.slot.x + 0.1, S.slot.y, S.slot.z);
    if (n === 1) return shot(V(-13 - k * 0.15, 6.4, 10.5), V(5, 0.4, -1.5), 58, a); if (n === 2) return k > 4.6 ? shot(V(face.x + 1.5, 0.62, face.z - 0.6), V(face.x, face.y + 0.05, face.z), 34, a) : shot(V(4.4 + 0.08 * k, 1.35, 6.9), V(4.4, 1.05, 1), 42, a);
    if (n === 3) return k > C4.slot ? shot(V(face.x + 1.5, 0.62, face.z - 0.6), V(face.x, face.y + 0.05, face.z), 34, a) : shot(V(3.1, 1.25, 4.6 - 0.05 * k), V(4.2, 0.95, 1.1), 40, a); if (n === 4) return shot(V(3.2, 1.9, 4.9), V(L.x - 0.7, 1.05, L.z - 0.5), 48, a);
    if (n === 5) return shot(V(HER.x - 1.7, 1.72, HER.z + 0.62), V(L.x, 1.15, L.z), 44, a); if (n === 6) return shot(V(2.4, 2.4, 8.2), V(6.8, 0.8, 0.6), 50, a); /* (past his shoulder: he is in it, and she is small behind him) */ return shot(V(S.x1 - 1.3, 1.6, S.z0 - 2.3), V(3.5, 1.15, a < 1 ? 3.4 : 1), 46, a);
  };
  const playing: Playing & { readonly picture: number } = {
    film: true, hands: 'none', get picture() { return pictureAt(t).n; }, skip() { out = true; }, lens: lenses,
    // Tao: at the slot in the wall below them, then running, then at the stairhead, out of breath, his hat still whole
    body(): HeroState | null { const { n, k } = pictureAt(t), up = n === 7, there = n === 2 || (n === 3 && k < C4.slot); return { pos: up ? { x: S.x1 + 1 + 0.02 * Math.sin(k * 6), y: -M.bodySkin, z: S.z0 - 1.5 } : { x: S.slot.x - 0.62, y: there ? S.slot.y - 1.58 : -9, z: S.slot.z }, facing: Math.PI / 2, vel: V(0, 0, 0), grounded: true, mode: 'move', armed: false, lookAt: up ? { ...HIM, y: 0.4 } : { ...HER, y: 1.2 }, action: null, clip: null, blow: null } as HeroState; },
    tick(dt) { was = t; t += dt; step(); void was; return out || t >= C4.ends.at(-1)! ? 'done' : 'on'; },
    stop() { her.clipAt(null); her.stop(); ren.hide(true); ren.st.clip = null; ren.st.contact = undefined; ren.st.dips = 0; for (const g of [right, left, his, c.comb]) g.visible = false; roof.upper.power.value = 1; game.hat?.(false); },
  };
  game.hat?.(true); step(); return playing;
};
