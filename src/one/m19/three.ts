// Mission 19, step 9, "Three" (missions/m16-m20.md, M19): up in Uncle Shing's studio (the room of mission 13, ../m13/studio.ts) the rain hits the big window, and out on the rim the
// engines take fire. Three of the four on the rich towers throw their blades, the fourth spins on with nothing joined to it; three small ones are left, low down. On the desk lie his
// last three orders, and the telephone is off its hook: Zhen has it to her ear. Talk G. Then she goes, and he may look at the oldest cards on the spike, or go down after her.
//
// Metres of the studio: the lift at +z, the desk before the glass at -z.
import * as THREE from 'three/webgpu';
import type { Beat, Extra, Game, Lens, Mark, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clamp } from '../../core/rng';
import type { HeroState } from '../../hero/state';
import { once } from '../m2/talks';
import { ROOM, STUDIO } from '../m13/studio';
import { bodyOf, Hers, herself } from '../m18/her';
import { dusty } from './dust';
import { chat } from '../m7/talk';
import type { Goes } from '../plain';
import { shot, type Standing } from '../standing';
import { board } from './boards';

const PI = Math.PI, V = (x: number, y: number, z: number): Vec => ({ x, y, z }), { desk: D, spike: S } = ROOM;
export const THREE_LEFT = {
  /** where she stands with the receiver, on the other side of the desk; where he does; so near it begins (m) */ her: V(0.62, 0, -3.62), him: V(0.2, 0, -1.4), near: 1.15,
  /** out on the rim: x, height, z, how long a blade; the first four are the rich towers', the last three are low, on Engine Row */ engines: [[-13, 11, -52, 7], [-4.5, 13, -58, 8], [5, 12, -55, 7.5], [14, 10.5, -50, 7], [-9, -6.5, -40, 2.6], [-3.5, -7, -42, 2.6], [2.5, -6.8, -41, 2.6]] as const,
  /** when each of the four burns, and when it goes (s); the last never throws its blades */ burns: [1.2, 2.4, 3.6, 4.8], goes: [4.2, 5.8, 7.4, Infinity], /** the lens stays on the three sheets, and on the cards of the spike (s) */ sheets: 5.2, cards: 6,
  /** what lies on the desk */ paper: { x: -0.12, z: -2.6, wide: 0.27, tall: 0.36 },
} as const;
export const THREE_MARKS: Readonly<Record<string, Mark>> = { desk: { at: V(THREE_LEFT.him.x, 0.02, THREE_LEFT.him.z), facing: PI } };
/** his orders, in his own writing: the script's words. The last alone is stamped */
export const SHEETS = [
  { text: 'TO GENERAL MOK. WHEN THE STORM DOORS SHUT, TAKE THE OLD BOARD. KEEP THE SIX ENGINEERS WHO RUN IT.', stamp: '' },
  { text: 'UPPER CITY ONLY. ALL OFF AT MIDNIGHT, THEN A STREET AT A TIME, FROM THE BOARD.   BY: ______________', stamp: '' },
  { text: 'UNTIL THEN, THE FOUR ROOMS RUN OFF THE CITY LINE. TURN THEM DOWN LOW.', stamp: '辦妥' },
] as const;
/** the oldest cards, from the bottom of the spike up */
export const CARDS3 = [{ text: '阿真：先把人全部接上去。', under: 'Zhen asks: bring everyone up first.', stamp: '辦妥' }, { text: '', under: 'To myself: fetch the first street up in the morning.', stamp: '' }] as const;

/** words on paper, broken into lines */
function writes(g: CanvasRenderingContext2D, text: string, x: number, y: number, wide: number, high: number): number { let line = ''; for (const w of text.split(' ')) { if (line && g.measureText(`${line} ${w}`).width > wide) { g.fillText(line, x, y); y += high; line = w; } else line = line ? `${line} ${w}` : w; } g.fillText(line, x, y); return y; }
function paper(text: string, stamp: string, under = '', wide: number = THREE_LEFT.paper.wide, tall: number = THREE_LEFT.paper.tall): THREE.Mesh {
  const b = board(wide, tall, 1800, (g, W, H) => { g.fillStyle = '#e4dcc6'; g.fillRect(0, 0, W, H); g.fillStyle = '#1b1d2c'; const e = Math.min(W, H) * 0.092; g.textBaseline = 'top'; let y = H * 0.1; if (text) { g.font = `600 ${e}px "Bradley Hand", "Segoe Script", "Comic Sans MS", "PingFang TC", cursive`; y = writes(g, text, W * 0.08, y, W * 0.84, e * 1.3) + e * 1.5; } if (under) { g.font = `500 ${e * 0.9}px "Bradley Hand", "Segoe Script", "Comic Sans MS", cursive`; writes(g, under, W * 0.08, y, W * 0.84, e * 1.2); } if (stamp) { g.save(); g.translate(W * 0.68, H * 0.8); g.rotate(-0.14); g.strokeStyle = g.fillStyle = '#a81e17'; g.lineWidth = e * 0.12; g.strokeRect(-e * 1.7, -e * 1.05, e * 3.4, e * 2.1); g.font = `700 ${e * 1.4}px "Songti TC", "Noto Serif TC", serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(stamp, 0, 0); g.restore(); } }, { side: THREE.DoubleSide });
  b.rotation.set(-PI / 2, 0, 0, 'YXZ'); return b;
}
type Engine = { hub: THREE.Group; fire: THREE.Mesh; blades: THREE.Group; off: number; x: number; y: number; z: number; long: number };
/** what is in the room only now: the engines behind the glass, the sheets, two cards, the receiver, and drone nine. And she */
export class Three19 implements Extra {
  readonly her: Hers; readonly nine = new THREE.Group(); readonly horn = new THREE.Group(); /** s since he came in */ t = 0; /** he is in here */ on = true; /** the receiver: at her ear, or on the desk */ held = true; /** the drone comes down (s since) */ lands = -1; private readonly group = new THREE.Group(); private readonly engines: Engine[]; private theirs: THREE.Object3D | null = null;
  constructor(private readonly game: Game) {
    const mat = (color: number, more: object = {}): THREE.MeshStandardNodeMaterial => new THREE.MeshStandardNodeMaterial({ color, roughness: 0.6, ...more }), put = (g: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number): THREE.Mesh => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; }, steel = mat(0x565c66, { emissive: 0x11151c }), white = mat(0xb8bec6, { emissive: 0x1c2128 }), hot = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(9, 3, 0.7) });
    this.engines = THREE_LEFT.engines.map(([x, y, z, long]): Engine => { const hub = new THREE.Group(), blades = new THREE.Group(); hub.position.set(x, y, z); put(hub, new THREE.CylinderGeometry(long * 0.035, long * 0.06, 40, 10), steel, 0, -20, -0.3); put(hub, new THREE.CapsuleGeometry(long * 0.07, long * 0.2, 4, 12).rotateX(PI / 2), white, 0, 0, 0); for (let i = 0; i < 3; i++) { const b = new THREE.Group(); put(b, new THREE.BoxGeometry(long * 0.075, long * 0.96, long * 0.02), white, 0, long * 0.5, long * 0.14); b.rotation.z = (i * 2 * PI) / 3; blades.add(b); } hub.add(blades); const fire = put(hub, new THREE.IcosahedronGeometry(long * 0.13, 1), hot, 0, 0, long * 0.1); fire.visible = false; this.group.add(hub); return { hub, fire, blades, off: -1, x, y, z, long }; });
    const { paper: p } = THREE_LEFT; SHEETS.forEach((s, i) => { const m = paper(s.text, s.stamp); m.position.set(p.x + (i - 1) * (p.wide + 0.02), D.y + 0.012 + i * 0.0006, p.z + 0.03 * (i % 2)); m.rotation.y = [0.05, -0.03, 0.06][i]!; this.group.add(m); });
    CARDS3.forEach((c, i) => { const m = paper(c.text, c.stamp, c.under, 0.17, 0.1); m.position.set(S.x + 0.19, D.y + 0.004 + i * 0.001, S.z + 0.04 + i * 0.115); m.rotation.y = 0.06 * (i ? -1 : 1); m.name = `card ${i}`; m.visible = false; this.group.add(m); });
    const black = mat(0x0b0b0c, { roughness: 0.25 }); for (const [y, h, q] of [[0, 0.15, 0.014], [0.085, 0.035, 0.03], [-0.085, 0.035, 0.03]] as const) put(this.horn, new THREE.CylinderGeometry(q, q, h, 14), black, 0, y, 0);
    put(this.nine, new THREE.BoxGeometry(0.2, 0.06, 0.2), mat(0x23262b), 0, 0.05, 0); put(this.nine, new THREE.SphereGeometry(0.032, 14, 10), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(0.5, 2.6, 2.2) }), 0, 0.045, 0.1); for (const x of [-1, 1]) for (const z of [-1, 1]) { put(this.nine, new THREE.CylinderGeometry(0.008, 0.008, 0.13, 6).rotateZ(PI / 2).rotateY(x * z * PI / 4), steel, x * 0.13, 0.07, z * 0.13); put(this.nine, new THREE.CylinderGeometry(0.075, 0.075, 0.006, 20), mat(0x9aa2aa, { transparent: true, opacity: 0.35 }), x * 0.17, 0.095, z * 0.17); } this.nine.visible = false; this.nine.name = 'drone nine';
    this.group.add(this.horn, this.nine); this.group.name = 'the last talk'; game.scene.add(this.group); game.extras.add(this); this.her = new Hers(game, THREE_LEFT.her, 0);
  }
  begins(): void { this.game.extras.add(this.her); const b = bodyOf(this.game); if (b) { b.group.visible = true; dusty(b); } this.t = 0; this.held = true; this.lands = -1; this.nine.visible = false; this.cards(false); for (const e of this.engines) { e.off = -1; e.hub.visible = true; e.blades.visible = true; e.blades.position.set(0, 0, 0); e.fire.visible = false; } this.theirs = null; this.game.scene.traverse((o) => { if (o.name === 'the receiver') this.theirs = o; }); }
  cards(on: boolean): void { for (const o of this.group.children) if (o.name.startsWith('card ')) o.visible = on; }
  /** how many of the seven still turn and are joined to something */
  get left(): number { return this.engines.filter((_, i) => i > 3 || this.t < THREE_LEFT.burns[i]!).length; }
  /** the lamps of the upper city sink, and flicker, and come back to a little less */
  get power(): number { const { t } = this, sunk = clamp((t - 3) / 5, 0, 1); return (1 - 0.45 * sunk) * (t > 3 && t < 9 && Math.sin(t * 31) * Math.sin(t * 13.7) > 0.35 ? 0.35 : 1); }
  tick(dt: number): void {
    if (!this.on) return; this.t += dt; const { t } = this; if (this.lands >= 0) this.lands += dt;
    this.engines.forEach((e, i) => { const rich = i < 4; e.blades.rotation.z -= dt * (rich ? 2.2 + (t > THREE_LEFT.burns[i]! ? 2.5 : 0) : 3); if (!rich) return; if (t > THREE_LEFT.burns[i]!) { e.fire.visible = true; e.fire.scale.setScalar(0.8 + 0.4 * Math.sin(t * 23 + i * 2) + 0.3 * Math.sin(t * 41)); } if (t > THREE_LEFT.goes[i]!) { if (e.off < 0) { e.off = 0; this.game.sound('groan', V(e.x, e.y, e.z)); } e.off += dt; e.blades.position.set((i % 2 ? 5 : -5) * e.off, 6 * e.off - 6 * e.off * e.off, 0); if (e.off > 4) { e.blades.visible = false; } } });
  }
  draw(): void {
    if (!this.on) return; const { her: { pos: h }, horn } = this; if (this.theirs) this.theirs.visible = false; if (this.held) { horn.position.set(h.x - 0.115, h.y + 1.52, h.z + 0.06); horn.rotation.set(-0.35, 0, -0.12); } else { horn.position.set(D.hx * 0.32, D.y + 0.03, -2.42); horn.rotation.set(0, 0.7, PI / 2); }
    if (this.lands >= 0) { const k = clamp(this.lands / 1.3, 0, 1); this.nine.visible = true; this.nine.position.set(0.2 - 1.6 * (1 - k), D.y + 0.02 + 1.1 * (1 - k) * (1 - k), -2.75 + 1.2 * (1 - k)); }
  }
  /** her hand with the receiver */
  ear(on: boolean): void { this.held = on; this.her.holds = on ? { weight: 1, right: { x: THREE_LEFT.her.x - 0.13, y: 1.5, z: THREE_LEFT.her.z + 0.1, curl: 1 } } as HeroState['contact'] : null; }
  stop(): void { this.game.extras.delete(this); this.her.stop(); this.group.removeFromParent(); }
}
export const threeOf = once((game: Game) => new Three19(game));
/** before he is there */
export const threeMade = async (game: Game): Promise<void> => { await herself(game); threeOf(game); };

/** From the lift to the desk on his own legs; the lens leans over it; talk G; and then as long as he likes */
export const three: Beat = ({ game }) => {
  /* (the lift behind him is shut: a pane stands before it) */ game.put('room'); const { hero } = game, c = threeOf(game), { her } = c, L = THREE_LEFT; c.begins(); STUDIO.open = 0; STUDIO.reds = 0; STUDIO.call = 0; her.put(L.her, 0.25); her.bare = true; her.looks = null; c.ear(true); game.sound('lift', V(0, 1, 6));
  let phase: 'walks' | 'reads' | 'talks' | 'free' = 'walks', k = 0, talk: Playing | null = null, line: string | null = null, cards = -1, out = false, gone = false; const lift = V(0, 0, 4.2), spikes = V(S.x, S.y + 0.3, S.z);
  const talks = (): void => { phase = 'talks'; talk = chat(game, 'three', { in: 'm19', who: { zhen: her as unknown as Standing }, line: (l) => { line = l; if (l === 'killed') c.ear(false); if (l === 'in') c.lands = 0; } }); };
  const goes = (): void => { phase = 'free'; talk?.stop(); talk = null; c.ear(false); if (c.lands < 0) c.lands = 0; if (!gone) leaves(); }, leaves = (): void => { gone = true; her.looks = null; her.goes([V(1.75, 0, -3.3), V(1.9, 0, -1.6), V(0.9, 0, 2.6), V(0.2, 0, 4.4)], PI, 1.7); };
  const playing: Goes & { readonly phase: string } = {
    get phase() { return phase; }, get hands() { return phase === 'walks' || (phase === 'free' && cards < 0) ? 'walk' as const : 'none' as const; }, get to() { return phase === 'walks' ? L.him : phase === 'free' && cards < 0 ? lift : null; },
    use: () => {
      if (phase !== 'free' || cards >= 0) return null; const far = (p: Vec): number => Math.hypot(hero.pos.x - p.x, hero.pos.z - p.z);
      if (far(S) < 1.5) return { at: spikes, word: 'Look at the oldest cards', press: () => { cards = 0; c.cards(true); game.sound('cloth', spikes); } }; if (hero.pos.z > ROOM.lift.z0 - 1.7 && Math.abs(hero.pos.x) < ROOM.lift.hx) return { at: V(0, 1.2, ROOM.lift.z0 - 0.1), word: 'Go down', press: () => { out = true; game.sound('lift', lift); } }; return null;
    },
    skip() { if (phase === 'walks' || phase === 'reads') { game.put(THREE_MARKS.desk!); talks(); } else if (phase === 'talks') talk!.skip?.(); else out = true; },
    tick(dt) {
      k += dt; if (phase === 'walks' && Math.hypot(hero.pos.x - L.him.x, hero.pos.z - L.him.z) < L.near) { phase = 'reads'; k = 0; game.put(THREE_MARKS.desk!); game.sound('groan', V(0, 8, -40)); } if (phase === 'reads' && k > L.sheets) talks();
      if (phase === 'talks') { /* (she says the last of hers, and walks out; Fei comes in on the drone) */ if (line === 'in' && !gone) leaves(); if (talk!.tick(dt) === 'done') goes(); }
      if (gone && her.pos.y > -1 && !her.walking) { her.put(V(0, -40, 8), PI); game.sound('lift', lift); } if (cards >= 0 && (cards += dt) > L.cards) { cards = -1; c.cards(false); } return out ? 'done' : 'on';
    },
    draw(dt, q) { talk?.draw?.(dt, q); },
    lens(dt): Lens | null {
      const a = game.camera.aspect, tall = a < 1; if (phase === 'reads') return shot(V(L.paper.x, D.y + (tall ? 1.45 : 0.82), L.paper.z + 0.42), V(L.paper.x, D.y, L.paper.z + 0.02), 52, a); if (cards >= 0) return shot(V(S.x + 0.2, D.y + (tall ? 0.8 : 0.52), S.z + 0.32), V(S.x + 0.13, D.y + 0.03, S.z + 0.06), 46, a);
      if (phase !== 'talks') return null; if (line === 'engines') return shot(V(her.pos.x + 0.55, 1.72, her.pos.z + 1.5), V(-1.2, 0.2, -14), 52, a); if (line === 'in' || line === 'name') return shot(V(1.05, 1.45, -1.5), V(0.1, 0.92, -2.85), 44, a); return talk!.lens?.(dt) ?? null;
    },
    stop() { talk?.stop(); her.looks = null; her.speaks = null; c.ear(false); her.stop(); },
  };
  return playing;
};
