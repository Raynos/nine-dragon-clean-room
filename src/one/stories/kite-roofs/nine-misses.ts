// Nine Misses. Somebody has shot at him nine times and missed on purpose, and the man who taught her has noticed. She sends him word on a post; he goes up to the clock over
// the first houses, and from there across three roofs between two rifles (src/side/games/rifles.ts): his shots come where he is about to be, hers take away what the old man
// aims with. Behind the grey blanket he sits on a crate with his glasses in two pieces. What becomes of her rifle Tao says. Its things are drawn in districts/kite-roofs/nine.ts.
// (The searchlights over the last street that belong to it wait for that street: they are not here.)
import * as THREE from 'three/webgpu';
import type { Extra } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import * as N from '../../../districts/kite-roofs/nine';
import { CLOCK, STACKS, STREET, middle } from '../../../districts/kite-roofs/where';
import { longRifle } from '../../../foes/clips/gear';
import type { Outfit, RGB } from '../../../hero/garments';
import { Sounds } from '../../../side/sounds';
import type { Offer } from '../../../zone/open';
import { Side } from '../../../zone/stories/side';
import type { Act, Story, Tools } from '../../../zone/stories/story';
import type { Corner } from '../../../zone/stories/way';
import lines from '../../../../story/lines/nine-misses.json';

const PI = Math.PI, ID = 'nine-misses', SHE = 'ngai', HE = 'ngais-teacher', { EAST, WEST, ROOF, BEHIND, HERS, HIS, ROUND, EDGE, POST } = N, SOUTH = 0;
const at = (x: number, y: number, z: number): Vec => ({ x, y, z }), WORDS = (lines.scenes[0]!.lines[0] as { han: string }).han;
/** he kneels before his crate as long as he shoots; where Tao stands with the two of them, and where she kneels over the lane then */
const SHOOTS = at(HIS.x - .62, ROOF, HIS.z), WITH = at(198.5, ROOF, -161.75), LOOKS = EDGE, HOLDS = at(198.55, ROOF, -163.35);
/** a week later: by a stall on the street, with an orange in each hand */ const STALL = at(middle(-144.8) + 1.75, STREET, -144.8), SILL = at(CLOCK.x + CLOCK.half + .06, CLOCK.y + CLOCK.sill, CLOCK.z);

// ---------------------------------------------------------------- who
const INK: RGB = [.028, .03, .036], SHOE: RGB = [.03, .024, .018];
const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * .6) as RGB, hem, flare: .04, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: SHOE, top: 1.1, sole: .012 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
const ROLES: Story['roles'] = {
  [SHE]: { seed: 9907, params: { sex: 1, age: 29, height: 1.66, build: -.3, muscle: .25, skin: .41, face: { cheek: .35, jawWidth: -.15, brow: -.05, browTilt: .2, fat: -.3, eyeSize: .15 } }, outfit: wears([.075, .085, .1], .62, 1.85, { col: [.016, .013, .013], style: 'short' }, { scarf: { col: [.16, .17, .19], tail: .12 }, boots: { col: SHOE, top: 1.5, sole: .012 } }) },
  // (a cardigan the colour of tea, a shirt that has been ironed)
  [HE]: { seed: 9915, params: { sex: 0, age: 58, height: 1.67, build: -.1, muscle: -.3, skin: .43, headScale: 1.02, face: { cheek: .2, jawWidth: -.1, brow: -.2, browTilt: -.2, fat: -.1, noseLen: .3, eyeSize: -.1 } }, outfit: wears([.27, .17, .085], .78, 1.8, { col: [.3, .29, .28], style: 'short', cut: 'parted' }, { trousers: [.1, .095, .085] }) },
};

// ---------------------------------------------------------------- what is there
type Held = 'hands' | 'back' | 'none';
interface Things {
  side: Side; sounds: Sounds | null; extra: Extra; all: Readonly<Record<'post' | 'note' | 'line' | 'left' | 'right' | 'heap' | 'lamp' | 'mirror' | 'glass0' | 'glass1' | 'crate' | 'book' | 'half0' | 'half1' | 'shirts' | 'oranges' | 'orange0' | 'orange1' | 'cases' | 'sill' | 'barrel' | 'lit', THREE.Group>>; rings: THREE.Group[];
  /** the rifles: hers in her hands and on her back, his, and one that lies there */ guns: { hers: THREE.Object3D; back: THREE.Group; his: THREE.Object3D; lies: THREE.Group };
  ray: THREE.Mesh; red: THREE.MeshBasicNodeMaterial; white: THREE.MeshBasicNodeMaterial; hits: THREE.Mesh[]; hers: Held; his: boolean; /** his glasses are in his hands: whole they are on his nose */ broken: boolean; oranges: boolean; soon: { s: number; does(): void }[];
}
const things = new WeakMap<Tools, Things>(), A = new THREE.Vector3(), B = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), DIR = new THREE.Vector3();
const chose = (t: Tools): string | null => t.o.visit.quests.chose(ID, 'rifle') ?? null, over = (t: Tools): boolean => t.o.visit.quests.done(ID);
const lays = (g: THREE.Object3D, p: Vec, yaw = 0): void => { g.visible = true; g.position.set(p.x, p.y, p.z); g.rotation.set(0, yaw, 0); };
const soon = (t: Tools, s: number, does: () => void): void => { things.get(t)!.soon.push({ s, does }); };
const sound = (t: Tools, name: string, from: Vec, loud = 1): void => { const { hero, cam } = t.o.game; things.get(t)?.sounds?.play(name, from, loud, { ...hero.pos, y: hero.pos.y + 1.6 }, cam.yaw); };
const kneels = (t: Tools, who: string, p: Vec, facing: number): void => { const s = t.cast.put(who, { ...p, facing }); s.bears = null; s.looks = null; s.st.stance = 'marksman_shot'; };
const stands = (t: Tools, who: string, p: Vec, facing: number, sits?: number): ReturnType<Tools['cast']['put']> => { const s = t.cast.put(who, { ...p, facing, ...(sits !== undefined && { sits }) }); s.st.stance = null; s.looks = () => (t.cast.far(who) < 7 ? t.o.game.hero.pos : null); return s; };
/** what he has left of what he aims with: his lamp, his mirror, the string of his blanket */
function left(t: Tools, taken: number): void {
  const { all } = things.get(t)!; for (const g of [all.line, all.left, all.heap, all.right]) { g.position.set(N.LINE_AT.x, N.LINE_AT.y, N.LINE_AT.z); g.visible = true; } for (const g of [all.lamp, all.mirror]) g.position.copy(all.line.position);
  all.lamp.visible = taken < 1; all.mirror.visible = taken < 2; all.right.visible = taken < 3; all.heap.visible = taken >= 3; N.AIMS.slice(0, 2).forEach((p, i) => { const g = i ? all.glass1 : all.glass0; lays(g, { ...p, y: ROOF }); g.visible = taken > i; });
}
function sets(t: Tools, step: string | null): void {
  const it = things.get(t)!, { all, guns } = it, { cast, o: { visit: { quests } } } = t, late = quests.late(ID), done = over(t), way = chose(t), open = quests.open(t.quest) || quests.on(ID);
  cast.hide(SHE, HE); for (const g of [...Object.values(all), guns.lies, ...it.rings]) g.visible = false; it.hers = 'none'; it.his = it.broken = it.oranges = false; it.ray.visible = false; for (const h of it.hits) h.visible = false;
  if (late) { lays(guns.lies, at(200.7, ROOF + .045, -162.1), 0); lays(all.cases, at(201.15, ROOF, -162.45)); return; }
  if (!open && !done) return;
  // (hers stay where they are: nobody takes a ring out of his own chimney)
  N.RINGS.forEach(([p, turn], i) => { lays(it.rings[i]!, p, turn); }); lays(all.post, POST); if (step !== null || done) lays(all.note, at(POST.x - .1, POST.y + N.NOTE, POST.z), WEST);
  if (done) {
    lays(all.line, N.LINE_AT); lays(all.left, N.LINE_AT); if (way === 'keep') { lays(all.sill, SILL, EAST); return; }
    lays(all.barrel, at(middle(-150.2) + 3.28, STREET + .03, -150.2), PI / 2 + .06); lays(all.oranges, { ...STALL, x: STALL.x + .5, z: STALL.z + .95 }, WEST); const s = stands(t, SHE, STALL, WEST - .35); s.bears = 'shows'; it.oranges = true; return;
  }
  lays(all.shirts, at(196.05, ROOF, -168.6)); lays(all.crate, HIS); left(t, step === 'teacher' || step === 'rifle' || step === 'barrel' ? 3 : 0);
  if (step === null) return;
  if (step === 'rings' || step === 'tank' || step === 'blanket') { kneels(t, SHE, HERS, Math.atan2(HIS.x - HERS.x, HIS.z - HERS.z)); it.hers = 'hands'; kneels(t, HE, SHOOTS, WEST); it.his = true; return; }
  const he = stands(t, HE, HIS, WEST, .44); he.bears = null; it.broken = true; lays(all.book, at(HIS.x - .1, ROOF, HIS.z - .55), .4);
  if (step === 'teacher') { lays(guns.lies, at(HIS.x - .75, ROOF + .045, HIS.z + .35), .3); return; }
  if (step === 'rifle') { kneels(t, SHE, LOOKS, WEST); it.hers = 'hands'; return; }
  // the barrel: the rifle lies between the two of them, at the height of their belts
  const s = stands(t, SHE, at(LOOKS.x + .1, ROOF, LOOKS.z), EAST); s.bears = 'load'; lays(guns.lies, at(198.02, ROOF + .98, LOOKS.z + .02)); guns.lies.rotation.set(0, 0, 0);
}
/** once a picture: what they have in their hands, and on her back */
function draws(t: Tools): void {
  const it = things.get(t)!, { all, guns } = it, { cast } = t, she = cast.has(SHE) ? cast.get(SHE) : null, he = cast.has(HE) ? cast.get(HE) : null; guns.hers.visible = it.hers === 'hands'; guns.his.visible = it.his; guns.back.visible = !!she && it.hers === 'back';
  if (she && guns.back.visible) { const { chest } = she.body.rig.id as Record<string, number>; she.body.bones[chest!]!.getWorldPosition(A); const f = she.facing; guns.back.position.set(A.x - Math.sin(f) * .17, A.y - .02, A.z - Math.cos(f) * .17); guns.back.rotation.set(0, f, 0); }
  for (const [g, of, on, up] of [[all.half0, he, it.broken, .03], [all.half1, he, it.broken, .03], [all.orange0, she, it.oranges, .05], [all.orange1, she, it.oranges, .05]] as const) { g.visible = !!of && on; if (!of || !on) continue; of.body.sockets[g === all.half0 || g === all.orange0 ? 'gripL' : 'gripR'].getWorldPosition(A); g.position.set(A.x + Math.sin(of.facing) * .03, A.y + up, A.z + Math.cos(of.facing) * .03); g.rotation.y = of.facing; }
}

// ---------------------------------------------------------------- the post
/** As he comes by a bullet goes into the post beside his head, with a paper under it. He reads it, and it is his */
function shoots(t: Tools): Act {
  const it = things.get(t)!, { o } = t, { all } = it; let shot = false; const read: Offer = { id: `${ID} read`, at: POST, reach: 2.2, word: 'Read the note', press: () => { t.begins(); t.scene('post'); } };
  return {
    tick() { if (shot || !o.calm || !o.near(POST, 3.4)) return; shot = true; const p = at(POST.x - .1, POST.y + N.NOTE, POST.z); lays(all.note, p, WEST); sound(t, 'shot', at(CLOCK.x, CLOCK.y, CLOCK.z), 1.5); sound(t, 'snap', p, 1.4); sound(t, 'ping', p, 1); },
    offers: () => (shot ? [read] : []), to: () => POST,
  };
}

// ---------------------------------------------------------------- between two rifles
/** the rules look along -z as it begins: that is east here */ const TURN = -PI / 2, local = (p: { x: number; z: number }): readonly [number, number] => [Math.round((p.z - BEHIND.z) * 100) / 100, Math.round((BEHIND.x - p.x) * 100) / 100];
const flat3 = (p: Vec): readonly [number, number, number] => { const [x, z] = local(p); return [x, 0, z]; }, TANK = { x: 181.7, z: -157.3, hx: .73, hz: .65 };
export const DATA = { start: [0, 0], to: local(ROUND), shooter: { id: HE, dress: 'marksman', at: flat3(SHOOTS) }, friend: { id: SHE, dress: 'marksman', at: flat3(HERS) }, cover: [TANK, ...STACKS].map((c) => [...local(c), c.hz, c.hx] as const) } as const;
const HERS_HUE = 0x9fe8ff, HIS_HUE = 0xff5a3c, BARREL = 1.02;
/** from here to there, as far as the first wall, so thick */
function ray(t: Tools, a: Vec, b: Vec, thick: number, white: boolean, stops = true): void {
  const it = things.get(t)!, m = it.ray; DIR.set(b.x - a.x, b.y - a.y, b.z - a.z); let long = DIR.length(); if (long < .1) return; DIR.divideScalar(long); if (stops) { const hit = t.o.game.fight.phys.cast(a.x, a.y, a.z, DIR.x, DIR.y, DIR.z, long + 6); long = hit ? hit.t : long + 6; }
  m.visible = true; m.material = white ? it.white : it.red; m.position.set(a.x + DIR.x * long / 2, a.y + DIR.y * long / 2, a.z + DIR.z * long / 2); m.scale.set(thick, long, thick); m.quaternion.setFromUnitVectors(UP, DIR);
}
const muzzle = (p: Vec, to: Vec): Vec => { const d = Math.hypot(to.x - p.x, to.z - p.z) || 1; return at(p.x + (to.x - p.x) / d * 1.1, p.y + BARREL, p.z + (to.z - p.z) / d * 1.1); };
async function twoRifles(t: Tools): Promise<Side> {
  let taken = 0, wiping = false, hers = 0;
  return Side.make(t, {
    game: 'between-two-rifles', at: BEHIND, turn: TURN, data: DATA as unknown as Record<string, unknown>, near: 3.2, leaves: 30, without: [SHE, HE],
    shows(show, side, dt) {
      const it = things.get(t)!, he = t.cast.get(HE), line = show.lines[0], calm = show.men[0]?.stance === 'ready'; hers -= dt; it.ray.visible = false; if (!t.cast.has(HE)) return;
      if (calm && !wiping) { const n = Math.min(taken, 2); taken++; hers = .16; left(t, taken); it.broken = true; sound(t, 'shot', HERS, 1.3); sound(t, n === 2 ? 'snap' : 'ping', N.AIMS[n]!, 3); } if (!calm && wiping) it.broken = false; wiping = calm;
      he.st.stance = calm ? null : 'marksman_shot'; he.bears = calm ? 'shows' : null; it.his = !calm; const aim = line ? side.world({ ...line.to, y: line.to.y - .1 }) : null;
      if (aim && line) { const f = Math.atan2(aim.x - he.pos.x, aim.z - he.pos.z); he.put(he.pos.x, he.pos.z, f); const thick = line.thick ?? .01, white = thick > .05; ray(t, muzzle(he.pos, aim), aim, thick * (white ? .5 : .55), white); }
      else if (hers > 0) { const to = N.AIMS[Math.min(taken, 3) - 1]!; ray(t, muzzle(HERS, to), to, .03, true, false); }
      const marks = show.things.filter((x) => x.hue === HERS_HUE || (x.hue === HIS_HUE && x.size[1] < .1)); it.hits.forEach((m, i) => { const h = marks[i]; m.visible = !!h; if (h) { const p = side.world(h.at); m.position.set(p.x, ROOF + .02, p.z); m.material = h.glow ? it.white : it.red; m.scale.setScalar(h.glow ? 1 : .55); } });
    },
  });
}
/** Off the roofs nobody can see him, and he can't be hit. He goes up again, and it begins again */
function crosses(t: Tools): Act {
  const { side } = things.get(t)!, { hero } = t.o.game, low = (): boolean => hero.pos.y < ROOF - 2; let act = side.act(), out = false; left(t, 0);
  return {
    tick(dt) { if (low()) { if (!out) { out = true; t.scene(null); act.end?.(); act = side.act(); left(t, 0); things.get(t)!.ray.visible = false; } return; } out = false; act.tick?.(dt); }, draw(dt) { if (!out) act.draw?.(dt); }, offers: () => (out ? [] : act.offers?.() ?? []),
    to: () => (out ? BEHIND : act.to?.() ?? null), end() { act.end?.(); const it = things.get(t)!; it.ray.visible = false; for (const h of it.hits) h.visible = false; },
  };
}

// ---------------------------------------------------------------- behind the blanket
/** he has nothing left to aim with; Tao takes the rifle from beside his crate, and that is all */
function old(t: Tools): Act { const it = things.get(t)!, take: Offer = { id: `${ID} takes`, at: at(HIS.x - .75, ROOF, HIS.z + .3), reach: 2.6, word: 'Take his rifle', press: () => { it.guns.lies.visible = false; sound(t, 'lock', HIS, 1.2); t.done(); } }; return { offers: () => [take], to: () => HIS }; }
/** m of the bolt's fall from ledge to ledge: they listen to it go all the way down */ const FALLS = [.5, 1.05, 1.5, 1.86, 2.2, 2.48] as const;
function holdsIt(t: Tools): Act {
  let said = false, out = false; const it = things.get(t)!, hold: Offer = { id: `${ID} barrel`, at: HOLDS, reach: 2.4, word: 'Hold the barrel', hold: 3, press() { if (out) return; out = true; it.guns.lies.visible = false; sound(t, 'lock', LOOKS, 1.6); FALLS.forEach((s, i) => { soon(t, s, () => { sound(t, i % 2 ? 'ping' : 'clang', at(LOOKS.x - 1.6, ROOF - i * 1.6, LOOKS.z), 2.4 - i * .3); }); }); soon(t, 3, () => { t.done(); }); } };
  return { tick() { if (!said && t.o.calm && t.o.near(HOLDS, 5)) { said = true; t.scene('breaks'); t.cue('takes-the-bolt-out'); } }, offers: () => (out ? [] : [hold]), to: () => HOLDS };
}
/** at once: she looks at the street without the glass, and goes down to find out; or a window goes on, and she is over the ridge */
function goes(t: Tools): Act {
  const it = things.get(t)!, { all, guns } = it, keep = chose(t) === 'keep'; for (const g of [all.barrel, all.oranges, all.sill]) g.visible = false; it.oranges = false; left(t, 3); lays(all.crate, HIS); lays(all.shirts, at(196.05, ROOF, -168.6)); lays(all.book, at(HIS.x - .1, ROOF, HIS.z - .55), .4); guns.lies.visible = false;
  stands(t, HE, HIS, WEST, .44).bears = null; it.broken = true; const s = stands(t, SHE, at(LOOKS.x + .15, ROOF, LOOKS.z), keep ? EAST : WEST); s.bears = 'loose'; it.hers = keep ? 'back' : 'none'; let time = 0, step = 0; const off = keep ? 3.4 : 5.2, gone = at(198.4, ROOF, -168.9);
  if (keep) { lays(all.lit, SILL, EAST); t.scene('keeps'); }
  return {
    tick(dt) {
      time += dt; if (step === 0 && time > .6) { step = 1; t.cue(keep ? 'straps-it-on' : 'looks-without-it'); }
      if (step === 1 && time > off) { step = 2; s.looks = null; s.goes(gone.x, gone.z, PI, keep ? 4.6 : 1.5); } if (step === 2 && !s.walking) { step = 3; t.cast.hide(SHE); it.hers = 'none'; }
      if (step === 3 && t.cast.has(HE) && t.cast.far(HE) > 26) { step = 4; sets(t, null); }
    }, offers: () => [], to: () => null,
  };
}
function week(t: Tools): Act { const keep = chose(t) === 'keep'; let said = false; return { tick() { if (said || !t.o.near(keep ? SILL : STALL, keep ? 2.6 : 4.5)) return; said = true; t.scene('week-later'); if (!keep) t.cue('passing-by'); }, offers: () => [], to: () => null }; }

// ---------------------------------------------------------------- the way
const HOOK: Corner = { ...at(middle(-155.5) + 1.9, STREET, -155.5), hook: 'Hook' }, UPWARD: readonly Corner[] = [HOOK, at(177.6, ROOF, -155.5), BEHIND];
export const story: Story = {
  untried: true, quest: ID, giver: SHE, roles: ROLES, places: { 'clock-tower-roof': at(179.4, ROOF, -156.2), 'grey-blanket': HOLDS },
  stands: { [`${ID}/tank`]: { at: BEHIND, facing: SOUTH }, [`${ID}/blanket`]: { at: WITH, facing: Math.atan2(HIS.x - WITH.x, HIS.z - WITH.z) } },
  ways: { rings: UPWARD, tank: UPWARD, blanket: UPWARD }, before: shoots, acts: { blanket: crosses, teacher: old, barrel: holdsIt },
  async begin(t) {
    const { props, o, cast } = t, e = o.audio?.into('sfx'), ray = new THREE.MeshBasicNodeMaterial({ color: 0xff2a1c, transparent: true, opacity: .75 }), white = new THREE.MeshBasicNodeMaterial({ color: 0xfff2d8 }); ray.name = 'his line'; white.name = 'a shot';
    const mesh = (g: THREE.BufferGeometry): THREE.Mesh => { const m = new THREE.Mesh(g, ray); m.visible = false; props.group.add(m); return m; }, holds = (who: string): THREE.Object3D => { const { body } = cast.get(who), gun = longRifle(body.body.s); gun.rotation.y = PI; gun.visible = false; body.sockets.gripR.add(gun); return gun; };
    const gun = (tilt: (m: THREE.Mesh) => void): THREE.Group => { const g = new THREE.Group(), m = longRifle(1); tilt(m); g.add(m); g.visible = false; props.group.add(g); return g; };
    const note = props.add(N.bullet(false)); { const p = N.paper(WORDS); p.position.set(0, -.12, .012); p.rotation.z = -.05; note.add(p); }
    const all: Things['all'] = {
      post: props.add(N.post), note, line: props.add(N.line), left: props.add(N.left), right: props.add(N.right), heap: props.add(N.heap), lamp: props.add(N.lamp), mirror: props.add(N.mirror), glass0: props.add(N.splinters), glass1: props.add(N.splinters), crate: props.add(N.crate), book: props.add(N.notebook), half0: props.add(N.half), half1: props.add(N.half),
      shirts: props.add(N.shirts), oranges: props.add(N.oranges), orange0: props.add(N.orange), orange1: props.add(N.orange), cases: props.add(N.cases), sill: props.add(N.onTheSill), barrel: props.add(N.barrel), lit: props.add(N.lit),
    };
    const extra: Extra = { tick(dt) { const it = things.get(t); if (!it) return; for (const x of it.soon) x.s -= dt; const now = it.soon.filter((x) => x.s <= 0); it.soon = it.soon.filter((x) => x.s > 0); for (const x of now) x.does(); }, draw: () => { draws(t); }, stop() {} };
    const it: Things = {
      side: null!, sounds: e ? new Sounds(e.ctx, e.to) : null, extra, all, rings: N.RINGS.map(([, , rag]) => props.add(N.bullet(!!rag))), guns: { hers: holds(SHE), his: holds(HE), back: gun((m) => { m.position.set(.16, -.28, 0); m.rotation.z = .5; }), /* (on its side, its muzzle to the east) */ lies: gun((m) => { m.rotation.set(PI / 2, 0, -PI / 2, 'YXZ'); m.position.x = -.3; }) },
      ray: mesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true)), red: ray, white, hits: Array.from({ length: 5 }, () => mesh(new THREE.CircleGeometry(.16, 14).rotateX(-PI / 2))), hers: 'none', his: false, broken: false, oranges: false, soon: [],
    };
    things.set(t, it); it.side = await twoRifles(t); o.game.extras.add(extra);
  },
  sets, after: (t, fresh) => (fresh ? goes(t) : week(t)),
  end(t) { const it = things.get(t); if (!it) return; t.o.game.extras.delete(it.extra); it.side.stop(); it.red.dispose(); it.white.dispose(); things.delete(t); },
};
