// The Windows Still Dark, its first part. Whoever lives here pays by the meter, and some of them have the man who reads it bent back over the railing.
// They have nothing in their hands and they aren't bad people: each lets go when he has had enough, and walks off. His book has fallen open. He writes
// every number low. (After mission 9 men are sent for that book, on another stair: ../city/chius-book.ts. After the ending he stands here once more, and takes him along: ../city/four-front-doors.ts.)
import * as THREE from 'three/webgpu';
import type { Vec } from '../../../core/hook';
import { way } from '../../../foes/field';
import type { Foe } from '../../../foes/foe';
import { OWN } from '../../../foes/kinds';
import { quits, type Grip, type Mind, type OwnKind, type Shown } from '../../../foes/mind';
import type { GangRole } from '../../../hero/gang';
import type { Outfit, RGB } from '../../../hero/garments';
import { plate } from '../../../look/doors/doors';
import type { Shape } from '../../../look/parts/shape';
import { dyed, PALE, plain } from '../../../look/things/make';
import { FoeBody } from '../../../yard/bodies';
import { partsOf } from '../../../yard/parts';
import { Band } from '../../../zone/stories/band';
import type { Act, Role, Story, Tools } from '../../../zone/stories/story';
import { shownLevel } from '../../../zone/quest';

const PI = Math.PI, ID = 'the-windows-still-dark', RAD = PI / 180;
/** the free piece of railing (the district's mark `rail`): from there `out` is towards the railing and the gorge, `along` to the south */
const RAIL = { x: -207.7, y: 250.2, z: 112.3 }, OUT = 75 * RAD, F = { x: Math.sin(OUT), z: Math.cos(OUT) }, at = (out: number, along: number): Vec => ({ x: RAIL.x + F.x * out + F.z * along, y: RAIL.y, z: RAIL.z + F.z * out - F.x * along });
const HIS = at(0.42, 0), TO_STREET = OUT + PI;
/** round him, each with his face to him: one has him by the coat, two crowd in from the sides */
const STANDS: readonly (readonly [out: number, along: number])[] = [[-0.38, 0.06], [0.12, 0.92], [0.05, -0.95]];

// ---------------------------------------------------------------- who
const HAIR: RGB = [0.014, 0.012, 0.012], INK: RGB = [0.028, 0.03, 0.036], SHOE: RGB = [0.02, 0.017, 0.015];
const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem, flare: 0.05, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: SHOE, top: 1.1, sole: 0.014 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
const MEN: readonly GangRole[] = [
  { seed: 5201, params: { sex: 0, age: 47, height: 1.78, build: 0.7, muscle: 0.4, skin: 0.46 }, outfit: wears([0.1, 0.055, 0.03], 0.45, 0.9, { col: [0.05, 0.047, 0.045], style: 'short', cut: 'brushed' }) },
  { seed: 5222, params: { sex: 0, age: 29, height: 1.72, build: -0.2, muscle: 0.2, skin: 0.38 }, outfit: wears([0.035, 0.06, 0.05], 0.3, 1.7, { col: HAIR, style: 'short' }, { scarf: { col: [0.2, 0.12, 0.05], tail: 0.18 } }) },
  { seed: 5243, params: { sex: 0, age: 56, height: 1.69, build: 0.35, muscle: 0.1, skin: 0.5 }, outfit: wears([0.055, 0.06, 0.09], 0.5, 1.8, { col: [0.2, 0.19, 0.18], style: 'short' }, { cap: { col: [0.05, 0.045, 0.04], band: INK } }) },
];

/** Somebody with nothing in his hands. He comes close and shoves. When he has had enough he lets go and walks off up the street */
class Shoves implements Mind {
  readonly look: Shown = { stance: 'broad' };
  constructor(private readonly f: Foe, private readonly b: Grip) {}
  fight(): boolean { const { f, b } = this, h = f.fight.hero.pos, w = way(h, f.pos); b.face(h, 6); if (w.d < 1.8 && b.ask('heave')) return true; if (w.d > 1.45) b.go(h, f.kind.speed); return true; }
  last(): boolean { quits(this.f); return true; }
  out(): void {
    const { f, b } = this, to = at(-3, f.home.z > RAIL.z ? 16 : -16), h = f.fight.hero.pos; b.face(to, 5);
    if (f.stT > 14 || Math.hypot(f.pos.x - h.x, f.pos.z - h.z) > 13 || !b.go(to, 1.7)) return f.fight.remove(f); b.move();
  }
}
const KIND: OwnKind = { ...OWN.docker, name: 'Man', hp: 0.8, speed: 2.6, poise: 3, radius: 0.36, height: 1.75, heavy: false, attacks: OWN.docker.attacks.filter((a) => a.id === 'heave').map((a) => ({ ...a, name: 'Shove', mul: 0.35, knock: 5 })), mind: (f, b) => new Shoves(f, b) };

// ---------------------------------------------------------------- his book
/** Shut: 0.17 by 0.24, 0.03 thick, its back to -x, its lower edge at the origin */
export const shut = (s: Shape): void => { s.box([-0.085, 0, -0.015], [0.085, 0.24, 0.015], dyed([0.05, 0.022, 0.018]), { bevel: 0.004 }); s.box([-0.078, 0.006, -0.011], [0.089, 0.234, 0.011], PALE); s.box([0.03, -0.001, -0.017], [0.04, 0.241, 0.017], dyed([0.3, 0.04, 0.03])); };
/** Open, as it hangs on a wall, its face to +z: a column of figures on each side, the same hand in both */
export function open(s: Shape): void {
  const ink = plain([0.02, 0.03, 0.09]), paper = PALE; s.box([-0.18, -0.125, 0], [0.18, 0.125, 0.006], dyed([0.05, 0.022, 0.018]), { bevel: 0.002 });
  for (const [x, all] of [[-0.088, [312, 207, 188]], [0.088, [90, 60, 40]]] as const) { s.box([x - 0.083, -0.118, 0.006], [x + 0.083, 0.118, 0.018], paper, { bevel: 0.003 }); for (const [i, n] of all.entries()) plate(s, n, x, 0.07 - i * 0.075, 0.0185, paper, ink); }
}

/** the man who reads the meters */
export const CHIU: Role = { seed: 5264, params: { sex: 0, age: 64, height: 1.6, build: -0.5, muscle: -0.4, skin: 0.42, headScale: 1.04, face: { cheek: -0.2, jawWidth: -0.3, fat: -0.2, brow: 0.2, noseLen: 0.3, eyeSize: -0.1 } }, outfit: wears([0.07, 0.075, 0.08], 0.75, 1.85, { col: [0.36, 0.35, 0.33], style: 'short', cut: 'parted' }, { scarf: { col: [0.12, 0.05, 0.035], tail: 0.1 } }) };

interface Things { shut: THREE.Group; open: THREE.Group; men: FoeBody[]; band: Band | null }
const things = new WeakMap<Tools, Things>();
/** the same three men, before he is in it and while he is: they stay where they stand when it begins */
function crowd(t: Tools): Band {
  const it = things.get(t)!, { fight, game } = t.o;
  return (it.band ??= new Band(t, {
    foes: 'rail-crowd', den: ID, groups: [3], near: 3.1, out: (h) => Math.hypot(h.x - RAIL.x, h.z - RAIL.z) > 15,
    sends(i, as) { const p = at(...STANDS[i]), f = fight.spawn('cleaver_boy', shownLevel(t.quest), p, { own: KIND, facing: Math.atan2(HIS.x - p.x, HIS.z - p.z), ...as }); const b = it.men[i].takes(f); game.wears(f, { group: b.body.group, draw: (dt, him) => b.draw(dt, him, '') }); return f; },
  }));
}
const B = new THREE.Euler();
/** bent back over the railing, his book held to him; `k` 1 to 0 as they let go */
function bent(t: Tools, k: number): void { if (k <= 0 || !t.cast.has('mr-chiu')) return; const { bones, rig: { id } } = t.cast.get('mr-chiu').body; for (const [bone, by] of [[id.spine, 0.34], [id.chest, 0.3], [id.neck, -0.16]] as const) { bones[bone].quaternion.multiply(new THREE.Quaternion().setFromEuler(B.set(-by * k, 0, 0))); bones[bone].updateMatrixWorld(true); } }
/** until the story is his: they have him there, for all to see, and it is his business as soon as he is near */
function before(t: Tools): Act {
  const band = crowd(t); return {
    /* (or they have him already: then nothing is calm any more) */ tick() { band.tick(); if (t.o.near(HIS, 7.5) && (t.o.calm || band.men.some((f) => f?.awake))) t.begins(); }, offers: () => [], draw: () => bent(t, 1),
    end() { if (!t.o.visit.quests.on(ID)) { band.end(); things.get(t)!.band = null; } },
  };
}
function rail(t: Tools): Act {
  const band = crowd(t); let k = 1, over = 0; t.scene('rail');
  return {
    tick(dt) { band.tick(); t.cue('over-the-rail'); if (band.fallen.length) k = Math.max(0, k - dt * 1.6); over = band.left.length ? 0 : over + dt; if (over > 1.2 && t.quiet) t.done(); },
    to: () => band.to ?? HIS, count: () => band.count, draw: () => bent(t, k), offers: () => [],
    // (whoever has given up is on his way: he goes by himself)
    end() { for (const f of band.men) if (f?.alive && !f.yielded) t.o.fight.remove(f); things.get(t)!.band = null; },
  };
}

export const story: Story = {
  quest: ID, giver: 'mr-chiu', tells: (step, over) => !over && (step === null || ['rail', 'columns', 'round'].includes(step)), before,
  roles: { 'mr-chiu': CHIU },
  places: { 'meter-stair': RAIL },
  stands: { [`${ID}/columns`]: { at: at(-0.95, -0.35), facing: OUT + 0.2 }, [`${ID}/round`]: { at: at(-1.05, 0.15), facing: OUT } },
  follows: ['columns'], acts: { rail },
  async begin(t) {
    const { props, o } = t, it: Things = { shut: props.add(shut), open: props.add(open), men: [], band: null }; things.set(t, it);
    if (!o.visit.quests.past(ID, 'rail')) for (const role of MEN) { const b = new FoeBody({ kind: KIND, id: 0, struck: null } as unknown as Foe, 'npc', role, await partsOf(role)); (o.game.light as { edge?: { on(x: THREE.Object3D): void } }).edge?.on(b.body.group); await props.fighter(b.body.group); it.men.push(b); }
  },
  sets(t, step) {
    const it = things.get(t)!, { cast, o, props } = t, { quests } = o.visit, waits = quests.open(t.quest), held = waits || step === 'rail', reads = step === 'columns', /* (until they are after his book: ../city/chius-book.ts) */ round = step === 'book' && !quests.ready(quests.step(ID)!), /* (the last part: nobody holds him, and he has the last register in his hand) */ asks = step === 'round' && quests.ready(quests.step(ID)!); it.shut.visible = it.open.visible = false; cast.hide('mr-chiu');
    if (!held && !reads && !round && !asks) return; const who = cast.put('mr-chiu', { ...(round ? at(0.3, -1.2) : reads || asks ? at(0.1, 0) : HIS), facing: TO_STREET }); who.bears = held ? 'folded' : 'before';
    if (asks) { const p = at(-0.2, 0); props.group.add(it.open); it.open.visible = true; it.open.position.set(p.x, p.y + 1.06, p.z); it.open.rotation.set(-0.95, OUT + PI, 0, 'YXZ'); return; }
    if (reads) { const p = at(-0.35, 0.3); props.group.add(it.open); it.open.visible = true; it.open.position.set(p.x, p.y - 0.045, p.z); it.open.rotation.set(-PI / 2, OUT + PI, 0, 'YXZ'); return; }
    // (against his chest while they have him, buttoned into his coat afterwards)
    if (held) { who.body.bones[who.body.rig.id.chest].add(it.shut); it.shut.visible = true; it.shut.position.set(0, -0.14, 0.125); it.shut.rotation.set(0, 0, 0.12); return; }
    // on with his round, as soon as nobody is with him any more
    const to = at(-1.2, -15); who.looks = null; who.goes(to.x, to.z, OUT + PI / 2, 1.2);
  },
  end(t) { things.get(t)?.band?.end(); },
};
