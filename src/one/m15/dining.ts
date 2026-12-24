// The dining room (missions/m11-m15.md, M15, part 7), in the script's order: his foot goes under the table and it goes over with everything on it; the officer's order; the
// eight, half of them first. Yun is out of the window and clear; she looks back, and Fei is on the floor with a knee in her back; Yun comes back in, with a stool. The
// grille slams across between them and him. She puts down two, there are seven more, and Ho ties her wrists. Fei's telephone skids to the bars, and a boot stops on it.
import * as THREE from 'three/webgpu';
import type { Beat, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clamp, lerp } from '../../core/rng';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { HeroState } from '../../hero/state';
import { M } from '../../metrics';
import { flat, once } from '../m2/talks';
import type { Doorway } from '../m3/where';
import { shot, type Standing } from '../standing';
import { BLADES, lets, looked, PALACE, room, type Cast } from './palace';
import { card, laid, OVER, Phone, stool } from './table';
import { stands } from './where';
import { nearestOf, stillMen, type Waits } from '../../zone/stories/beats';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), PI = Math.PI, { table: T, bars: BARS, hx: WALL } = PALACE;
export const DINING = {
  /** s after the first blow: she is at the window, out on the wall, back in with the stool; the grille; her two blows */ out: 1.1, back: 4.6, slams: 5.6, hits: [7, 8.6],
  /** nearer than this to where the grille comes down, and it comes down at once (m) */ near: 1.3,
  /** s of the picture of the telephone: it lies still, the boot, he bends, it is dark, it is gone */ phone: { all: 4, still: 0.8, boot: 1.4, bends: 1.9, dark: 2.7, gone: 3.4 },
  /** where the telephone comes to lie, half under the bars; and where the card lies */ rings: V(4.5, 0, -9.3), card: V(1.1, 0.004, -8.7), /** so near he can take it (m) */ takes: 1.3,
} as const;
/** So many at once by his tries: from the fourth on one fewer each time, and never fewer than two. Eight they are always */
export const atOnce = (tries: number): number => Math.max(2, BLADES.each - Math.max(0, tries - 2));
/** what lies on that floor: made as the palace opens, so that no fight waits for it */
export const litter = once((game: Game) => { const it = { stool: stool(), phone: new Phone(), card: card() }; it.card.position.set(DINING.card.x, DINING.card.y, DINING.card.z); it.card.rotation.y = 0.6; game.scene.add(it.stool, it.phone.group, it.card); return it; });

/** the white card down there, if he wants it: in the fight only when nobody is near him, and on his way out */
export function lies(game: Game): { readonly prompt: Playing['prompt']; tick(): void } {
  const it = litter(game).card, may = (): boolean => it.visible && flat(game.hero.pos, DINING.card) < DINING.takes && !game.fight.foes.some((f) => f.alive && !f.gone && flat(f.pos, game.fight.hero.pos) < 5);
  return { get prompt() { return may() ? { press: 'interact' as const, text: 'Take the card' } : null; }, tick() { if (may() && game.hand.consume('interact')) { it.visible = false; game.mark('card', 'taken'); game.sound('pickup', DINING.card); } } };
}

/** what goes on behind the bars, by its own clock: nobody there can be helped, and none of it hurts him */
class Behind {
  private t = 0; private hits = 0; private readonly down = new Map<Standing, number>(); private swing = 9; held = false; slammed = false; private readonly mid = new THREE.Vector3(); private readonly other = new THREE.Vector3();
  constructor(private readonly game: Game, private readonly c: Cast) {
    const { yun, fei, ho, guards } = c; for (const s of [yun, fei]) { s.st.mode = 'move'; s.st.seat = undefined; } fei.st.mode = 'cower'; fei.put(T.x - 1.1, T.z + 1.9, -PI / 2); yun.put(9.6, T.z - 1.1, PI / 2); yun.goes(WALL - 0.35, T.z - 0.9, PI / 2, 3.4); yun.looks = null;
    // (nine of them: one has his knee in her back, and the others come in by the service door)
    const at = [[T.x - 0.75, T.z + 1.95, -PI / 2], [T.x - 1.9, T.z + 0.9, 0.6], [9.3, -8.9, -2.6], [8.2, -13.2, 0.3], [6.3, -13.8, 0.4], [5.4, -12.4, 0.9], [9.9, -13.4, -0.5], [6.9, -14.8, 0.2], [8.6, -14.9, 0]] as const;
    guards.forEach((g, i) => { g.hide(false); g.st.down = undefined; g.st.mode = i ? 'move' : 'cower'; const [x, z, f] = at[i]!; if (i < 2) g.put(x, z, f); else { g.put(5.6 + (i % 3) * 0.7, -15.2 + (i % 2) * 0.5, 0); g.goes(x, z, f, 2.6); } }); ho.put(9.7, -14.6, -0.6); litter(game).stool.visible = false;
  }
  /** the grille: when its time has come, or he is about to stand under it */
  private slam(): void { this.slammed = true; lets(this.game, true); this.game.sound('steel_snap', V(BARS.x, 1, BARS.z)); this.game.sound('land_heavy', V(BARS.x, 1, BARS.z)); this.game.cam.shake(0.4); const p = this.game.hero.pos; if (p.x > BARS.x - 0.4 && p.z < BARS.z + 0.4) this.game.hero.teleport(V(Math.min(p.x, BARS.x - 0.6), 0.02, Math.max(p.z, p.x > BARS.x ? BARS.z + 0.6 : p.z)), this.game.hero.facing); }
  tick(dt: number): void {
    const was = this.t, { yun, guards } = this.c, { stool: it } = litter(this.game), at = (s: number): boolean => was < s && this.t >= s, p = this.game.hero.pos; this.t += dt; this.swing += dt; for (const [g, t] of this.down) { this.down.set(g, t + dt); g.st.down = { t: t + dt, lies: 1 }; }
    if (!this.slammed && (this.t >= DINING.slams || (p.x > BARS.x - DINING.near && p.z < BARS.z + DINING.near))) this.slam(); if (this.held) return;
    if (at(DINING.out)) { yun.put(WALL + 0.5, T.z - 0.9, -PI / 2); yun.pos.y = 0.95; yun.st.mode = 'climb'; yun.looks = () => this.c.fei.pos; this.game.sound('lantern_pop', V(WALL, 1.5, T.z - 0.9)); }
    if (at(DINING.back)) { yun.pos.y = 0; yun.st.mode = 'move'; yun.put(WALL - 0.7, T.z - 0.9, -PI / 2); it.visible = true; yun.goes(9.4, -10.2, 0, 3); }
    // (whoever is nearest to her, twice; and then there are seven more)
    const next = DINING.hits[this.hits]; if (next !== undefined && this.t >= next) { const g = guards[2 + this.hits]!; this.hits++; this.swing = 0; yun.put(yun.pos.x, yun.pos.z, Math.atan2(g.pos.x - yun.pos.x, g.pos.z - yun.pos.z)); if (flat(g.pos, yun.pos) > 1.1) g.put(yun.pos.x + Math.sin(yun.facing) * 0.95, yun.pos.z + Math.cos(yun.facing) * 0.95, yun.facing + PI); g.st.mode = 'down'; this.down.set(g, 0); this.game.sound('hit_wood', g.pos); }
  }
  /** they have her: one at each arm, and Ho is there before the others */
  holds(): void { const { yun, ho, guards, fei } = this.c, { stool: it } = litter(this.game); this.held = true; for (let i = this.hits; i < 2; i++) { const g = guards[2 + i]!; g.put(9.2 + i * 0.6, -9.1 - i * 0.9, 1); g.st.mode = 'down'; this.down.set(g, 5); } this.hits = 2; yun.pos.y = 0; yun.st.mode = 'move'; yun.st.contact = undefined; yun.put(8.4, -10.2, -2.3); yun.looks = () => fei.pos; guards[4]!.put(8.85, -9.85, -2.3); guards[5]!.put(8, -10.65, -2.3); ho.put(9.6, -11.8, -0.8); ho.goes(8.75, -10.65, -0.7, 2.4); it.visible = true; it.position.set(9.3, 0.17, -9.2); it.rotation.set(PI / 2, 0, 0.7); }
  draw(): void {
    const { yun } = this.c, { stool: it } = litter(this.game); if (this.held || !it.visible) return; const { gripL, gripR } = yun.body.sockets, k = clamp(this.swing / 0.3, 0, 1), up = this.swing < 0.9 ? lerp(1.5, 0.75, k) : 1.25, s = Math.sin(yun.facing), c = Math.cos(yun.facing), hand = (side: number): Vec & { curl: number } => ({ x: yun.pos.x + s * 0.42 + c * side * 0.15, y: up, z: yun.pos.z + c * 0.42 - s * side * 0.15, curl: 0.8 });
    yun.st.contact = { weight: 1, left: hand(1), right: hand(-1), lean: 0.3 }; gripR.getWorldPosition(this.mid); gripL.getWorldPosition(this.other); this.mid.lerp(this.other, 0.5); { const q = stands(this.game).door.from(this.mid); it.position.set(q.x, q.y, q.z); } it.rotation.set(0, yun.facing, 0); it.rotateX(-1.2 + 1.9 * (this.swing < 0.9 ? k : 0));
  }
  stop(): void { const { yun, fei, guards } = this.c; yun.looks = null; yun.pos.y = 0; for (const s of [yun, fei, ...guards]) { s.st.contact = undefined; s.st.down = undefined; s.st.mode = 'move'; } }
}

/** Whoever of them was past the bars as they came down, or is through with a leap: out again on the nearer side, or he can't be reached, and it never ends */
const sets = (men: readonly Foe[], door: Doorway): void => { for (const f of men) { if (!f.alive || f.gone) continue; const p = door.from(f.pos), w = p.x - BARS.x, d = BARS.z - p.z; if (w < 0.1 || d < 0.1) continue; f.dropIn(door.to(w < d ? BARS.x - 0.7 : p.x, 0.02, w < d ? p.z : BARS.z + 0.7), 0); } };
/** They are hired blades, and they want him dead. What is behind the bars he can only see */
export const dining: Beat = ({ game, tries }) => {
  game.light.reset(); const c = room(game, { gone: PALACE.many, eight: false, table: true, taken: true }), { fight, hero } = game, { phone, card: white } = litter(game), { door, nav } = stands(game), over = laid(game.scene), found = lies(game), many = atOnce(tries); lets(game, false); c.fong.hide(true); white.visible = true; phone.group.visible = false;
  const men: Foe[] = [], seen = looked.get(game)?.size ?? (game.chose('eight') === 'seen' ? 1 : 0); let behind: Behind | null = null, first = tries ? OVER.all : 0, leans = -1, end = 0; void game.readies?.({ knives: 2, dashsword: 2 }).catch(() => { /* then they are made when they come */ });
  const leaned = BLADES.bars + DINING.phone.all, up = (): number => men.filter((f) => f.alive && !f.gone).length;
  const comes = (): void => { const wave = men.length > 0, n = Math.min(many, 2 * BLADES.each - men.length); for (let i = 0; i < n; i++) { const a = -0.9 + i * 0.6, k = men.length, f = fight.spawn('cleaver_boy', BLADES.level, door.to(PALACE.eight.x - 3 - Math.cos(a) * 1.4, 0.02, (wave ? 2 : -11) + Math.sin(a) * 3.4), { own: OWN[k % 2 ? 'dashsword' : 'knives'], facing: door.out, committed: true, ...(nav ? { nav } : {}) }); f.wake(); /* (whom he had a good look at he reaches first) */ if (!wave && i < seen) f.hold(2.6); men.push(f); } };
  const begins = (): void => { over?.goes(9); game.put('fight'); behind = new Behind(game, c); comes(); };
  if (tries) begins(); else { game.put('seat'); game.enter('dining-room'); }
  const rings = (dt: number): void => { const t = leans - BLADES.bars, P = DINING.phone, was = t - dt, g = c.guards[1]!, k = clamp(t / P.still, 0, 1), at = DINING.rings; if (t < 0) return; phone.group.visible = t < P.gone; phone.on = t < P.dark; phone.group.position.set(lerp(c.fei.pos.x - 0.4, at.x, 1 - (1 - k) ** 2), 0, lerp(c.fei.pos.z, at.z, 1 - (1 - k) ** 2)); phone.group.rotation.y = -PI / 2 + 5 * (1 - k) ** 2 + (t < P.dark && Math.floor(t * 2.5) % 2 ? 0.02 * Math.sin(t * 90) : 0); if (was < 0) { game.sound('scrape', at); g.goes(at.x + 0.3, at.z - 0.1, -PI / 2, 2.2); } if (t < P.dark && Math.floor(t / 0.8) !== Math.floor(was / 0.8)) game.sound('ward_phone', at); if (was < P.boot && t >= P.boot) game.sound('boots', at); if (was < P.bends && t >= P.bends) { g.st.mode = 'cower'; g.st.contact = { weight: 1, right: { x: at.x, y: 0.04, z: at.z, curl: 0.6 } }; } if (was < P.gone && t >= P.gone) { g.st.mode = 'move'; g.st.contact = undefined; } };
  const next = nearestOf(() => men.filter((f) => f.alive && !f.gone), () => hero.pos, (p) => door.from(p)), playing: Playing & Pick<Waits, 'still'> & { readonly to: Vec | null } = {
    get still() { return behind && !end ? stillMen(2 * BLADES.each - men.length + up(), 2 * BLADES.each, 'Beat the hired blades', 'Beat the last hired blade') : null; }, get to() { return behind ? next() : null; },
    get hands() { return first < OVER.all || end || (leans >= 0 && leans < leaned) ? 'none' as const : 'all' as const; }, get prompt() { return behind && !end ? found.prompt : null; }, skip() { if (first < OVER.all) first = OVER.all - 0.001; },
    // (his foot and the table; and the lens turns to the bars when nobody is left to strike at him)
    lens(): Lens | null { const k = game.camera.aspect; if (first < OVER.all) return shot(V(5.1, 1.15, -8.3), V(T.x + 0.1, 0.62, T.z), 46, k); if (leans < 0 || leans >= leaned) return null; return leans < BLADES.bars ? shot(V(3.4, 1.9, -7.4), V(8.3, 0.95, -10.5), 48, k) : shot(V(3.7, 0.62, -8.6), V(DINING.rings.x + 0.1, 0.12, DINING.rings.z), 40, k); },
    body(): HeroState | null { if (first >= OVER.all) return null; const sits = first < OVER.kick, { seat: p } = PALACE; return { pos: V(p.x - (sits ? 0 : 0.15), -M.bodySkin, p.z), facing: PI / 2, vel: V(0, 0, 0), grounded: true, mode: sits ? 'sit' : 'move', ...(sits ? { seat: 0.46 } : {}), armed: false, action: null, clip: null, blow: null }; },
    tick(dt) {
      if (first < OVER.all) { const was = first; first += dt; if (was < OVER.kick && first >= OVER.kick) { game.sound('hit_wood', T); game.cam.shake(0.3); } const broke = over?.goes(first - OVER.kick) ?? 0; if (broke) game.sound(broke > 1 ? 'lantern_pop' : 'clack', V(T.x + 1.5, 0, T.z)); if (first >= OVER.all) begins(); return 'on'; }
      if (fight.fighter.down) return 'lost'; behind?.tick(dt); if (behind?.slammed) sets(men, door); found.tick(); const left = up();
      if (leans < 0 && left === 0) { leans = 0; if (!behind!.slammed) behind!.tick(DINING.slams); behind!.holds(); game.cue('yun-is-held'); }
      if (leans >= 0 && leans < leaned) { leans += dt; if (leans > 1.9 && !c.yun.st.tied) { c.yun.st.tied = true; game.sound('rustle', c.yun.pos); } rings(dt); if (leans >= leaned) comes(); return 'on'; }
      if (leans >= leaned && left === 0) { if (men.length < 2 * BLADES.each) comes(); else end += dt; } return end > 1.2 ? 'done' : 'on';
    },
    draw() { behind?.draw(); }, stop() { for (const f of men) if (!f.gone) fight.remove(f); behind?.stop(); phone.group.visible = litter(game).stool.visible = false; lets(game, false); },
  };
  return Object.assign(playing, { men });
};
