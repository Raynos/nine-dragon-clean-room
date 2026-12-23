// The Wall, its first part. On the roof at the end of the quay every aerial's wire goes down to a window, but for one. He finds which, goes after it over the edge,
// down by the drain into a caged balcony and along a ledge, to where it goes in between two bricks. Behind them a radio is on, and somebody asks after the river.
// (Whom he says he killed, and what his wife knows, belongs after mission 8. The noodle stall, the flat and the landing aren't built: until they are, the step `ming` waits for
// mission 9 in story/quests/the-wall.json, where the story ends, so that the log sends nobody to a talk that isn't there. Built: back to m8.) The house: end-wall.ts.
import type { Lens, Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import { AERIALS, FACE, GAP, INTO, LEDGE, ROOF, TURN, UP, gable } from '../../../districts/riverside/end-wall';
import type { Outfit, RGB } from '../../../hero/garments';
import type { Offer } from '../../../zone/open';
import { Side } from '../../../zone/stories/side';
import type { Act, Role, Story, Tools } from '../../../zone/stories/story';

const ID = 'the-wall', RAD = Math.PI / 180;
/** the rules' ground: the roof, its zero over the wall's middle, their z out over the yard */
const ZERO = gable(0, 0, ROOF), own = (p: Vec): readonly [u: number, v: number] => { const x = p.x - ZERO.x, z = p.z - ZERO.z, c = Math.cos(TURN * RAD), s = Math.sin(TURN * RAD); return [x * c - z * s, x * s + z * c]; };
/** the yard under the iron; where he is on the roof then; the edge over the balcony; its way out to the ledge; and before the bricks, his ear to them */
const YARD = gable(7.35, 5, 64), LANDS = gable(6.6, -1.4, ROOF), EDGE = gable(4.4, -0.3, ROOF), SHELF = gable(2.7, 0.98, LEDGE), HERE = gable(GAP.u + 0.5, 0.92, LEDGE), HOLE = gable(GAP.u, FACE, GAP.y);

// ---------------------------------------------------------------- who
const SHIRT: RGB = [0.3, 0.28, 0.23], INK: RGB = [0.03, 0.03, 0.036];
const wears = (coat: RGB, hem: number, sleeve: number, hair: Outfit['hair'], more: Partial<Outfit> = {}): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem, flare: 0.05, sleeve, sash: null, belt: null }, trousers: INK, boots: { col: [0.02, 0.017, 0.015], top: 1.1, sole: 0.014 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null, ...more });
const ROLES: Readonly<Record<string, Role>> = {
  leung: { seed: 9204, params: { sex: 0, age: 52, height: 1.93, build: 0.55, muscle: 0.5, skin: 0.31, headScale: 1.02, face: { jawWidth: 0.4, cheek: -0.25, brow: 0.35, noseLen: 0.2, eyeSize: -0.15, fat: -0.1 } }, outfit: wears(SHIRT, 0.35, 1.2, { col: [0.13, 0.125, 0.12], style: 'short' }) },
};

// ---------------------------------------------------------------- the radio behind the bricks
const TUNE = [0, 2, 4, 7, 9, 12, 9, 7, 4, 7, 2, 0, -3, 0] as const;
/** An old song turned low, through a wall one brick thick: dull, thin and with some hiss. Heard from the ledge, and just so from the balcony */
class Radio {
  private out: { ctx: AudioContext; gain: GainNode; wall: BiquadFilterNode; hiss: AudioBufferSourceNode } | null = null; private next = 0; private n = 0; private off = false;
  constructor(private readonly t: Tools) {}
  private begins(): boolean {
    const e = this.t.o.audio?.into('sfx'); if (!e) return false; const { ctx } = e, gain = ctx.createGain(), wall = ctx.createBiquadFilter(), hiss = ctx.createBufferSource(), soft = ctx.createGain(), noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    wall.type = 'bandpass'; wall.frequency.value = 780; wall.Q.value = 0.9; gain.gain.value = 0; soft.gain.value = 0.02; hiss.buffer = noise; hiss.loop = true; hiss.connect(soft).connect(wall).connect(gain).connect(e.to); hiss.start(); this.out = { ctx, gain, wall, hiss }; this.next = ctx.currentTime; return true;
  }
  tick(on: boolean): void {
    const h = this.t.o.game.hero.pos, far = Math.hypot(h.x - HOLE.x, h.y + 1.4 - HOLE.y, h.z - HOLE.z), loud = on && !this.off ? Math.max(0, 1 - far / 7) ** 1.6 * 0.5 : 0;
    if (!this.out && (loud <= 0 || !this.begins())) return; const { ctx, gain, wall } = this.out!; gain.gain.setTargetAtTime(loud, ctx.currentTime, 0.25); if (loud <= 0) return;
    // (one note after the other, never far ahead: he may leave at any time)
    if (this.next < ctx.currentTime) this.next = ctx.currentTime;
    while (this.next < ctx.currentTime + 0.5) {
      const at = this.next, long = this.n % 7 === 6 ? 1.1 : this.n % 3 === 1 ? 0.28 : 0.5, hz = 392 * 2 ** (TUNE[this.n % TUNE.length]! / 12), o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(hz * 0.985, at); o.frequency.linearRampToValueAtTime(hz, at + 0.09);
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.16, at + 0.05); g.gain.setTargetAtTime(0, at + long * 0.6, 0.12); o.connect(g).connect(wall); o.start(at); o.stop(at + long + 0.5); this.next += long; this.n++;
    }
  }
  stop(): void { this.off = true; if (!this.out) return; const { ctx, gain, hiss } = this.out; gain.gain.setTargetAtTime(0, ctx.currentTime, 0.1); hiss.stop(ctx.currentTime + 0.6); this.out = null; }
}

// ---------------------------------------------------------------- what is there now
interface Things { side: Side | null; /** he has found the one that goes to no window */ found: boolean; stop(): void }
const things = new WeakMap<Tools, Things>();
/** from the yard up to the roof by his line */
const HOOK: Offer = { id: `${ID} hook`, at: YARD, reach: 4, by: 'grapple', word: 'Hook', press() {} };
const below = (t: Tools): boolean => t.o.game.hero.pos.y < LEDGE - 1.5, hooks = (t: Tools): Offer[] => (below(t) && t.o.near(YARD, 3.5) ? [HOOK] : []);
/** The iron hangs steeply over him: his line takes only what lies before him, so he turns to that wall when he stops under it */
function faces(t: Tools, dt: number): void {
  const { hero } = t.o.game; if (!below(t) || !t.o.calm || !hero.grounded || Math.hypot(hero.vel.x, hero.vel.z) > 0.3 || !t.o.near(YARD, 3.5)) return;
  const by = Math.atan2(UP.at[0] - hero.pos.x, UP.at[2] - hero.pos.z) - hero.facing, turn = Math.atan2(Math.sin(by), Math.cos(by)); if (Math.abs(turn) > 0.5) hero.facing += Math.sign(turn) * Math.min(Math.abs(turn), dt * 7);
}
const onLedge = (p: Vec): boolean => { const [u, v] = own(p); return p.y > LEDGE - 0.3 && p.y < LEDGE + 2 && u > -3.2 && u < 6.8 && v > -0.6 && v < 1.7; }, atBricks = (p: Vec): boolean => onLedge(p) && Math.abs(own(p)[0] - GAP.u) < 1.7;
/** from wherever he is, once he knows which wire: up, over the edge, into the cage, along the wall */
const after = (p: Vec): Vec => (p.y < LEDGE - 1.5 ? YARD : onLedge(p) ? (own(p)[0] > 3 ? SHELF : HOLE) : EDGE);

/** it is his as soon as he stands under the iron, or is up there by himself */
function before(t: Tools): Act { return { tick() { if (t.o.calm && (t.o.near(YARD, 2.6) || (!below(t) && t.o.near(LANDS, 14)))) t.begins(); }, offers: () => [], to: () => (below(t) ? YARD : LANDS) }; }
function wire(t: Tools): Act {
  const it = things.get(t)!, act = it.side?.act(); it.found = false;
  return {
    /* (whoever comes down there by himself has followed it as well) */ tick(dt) { faces(t, dt); if (!it.found) act?.tick?.(dt); /* (a goal to go to counts from 6 m off, and so from the roof already: the place is named only once he is there) */ if (t.o.calm && atBricks(t.o.game.hero.pos)) t.o.knows({ 'wire-end-wall': HERE }); },
    draw: (dt) => { if (!it.found) act?.draw?.(dt); }, offers: () => [...hooks(t), ...(it.found || below(t) ? [] : act?.offers?.() ?? [])],
    /* (up on the roof nothing says which it is: he has to look) */ to() { const p = t.o.game.hero.pos; return below(t) || onLedge(p) || it.found ? after(p) : null; }, end: () => act?.end?.(),
  };
}
const lens = (eye: Vec, to: Vec, fov: number): Lens => ({ eye, look: { yaw: Math.atan2(eye.x - to.x, eye.z - to.z), pitch: Math.atan2(to.y - eye.y, Math.hypot(to.x - eye.x, to.z - eye.z)) }, fov, near: 0.08, hero: true });
const between = (a: Vec, b: Vec, k: number): Vec => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }), FACE_OF_HIM = gable(GAP.u + 0.5, 0.86, LEDGE + 1.5);
/** He has his ear at the bricks, and nobody else is to be seen: him from out over the yard, his face while he speaks, and then, slowly, only the gap */
function view(line: string | null, time: number): Lens {
  if (line === 'whos') return lens(gable(-0.75, 1.35, LEDGE + 1.62), between(FACE_OF_HIM, HOLE, 0.18), 34);
  if (line === 'killed') return lens(between(gable(-0.7, 1.5, LEDGE + 1.5), gable(-0.32, 1.06, LEDGE + 1.32), 1 - Math.exp(-time * 0.35)), between(HOLE, FACE_OF_HIM, 0.2), 38);
  return line === 'calling' ? lens(gable(-1.15, 1.3, LEDGE + 1.45), between(HOLE, FACE_OF_HIM, 0.45), 40) : lens(gable(-1.9, 2.9, LEDGE + 1.95), between(HOLE, FACE_OF_HIM, 0.6), 38);
}
function bricks(t: Tools): Act {
  const { game } = t.o; let on = false, over = false, asked = false;
  const talk = (): void => {
    if (on || over || !t.o.calm) return; const said = game.talk(`${ID}/bricks`), was = game.armed; let first = true, last: string | null = null, time = 0;
    const p: Playing = {
      hands: 'none', stop: () => said.stop(), tick(dt) { if (first) { first = false; game.armed = false; game.put({ at: HERE, facing: INTO - 0.25 }); } return said.tick(dt); },
      lens(dt) { const { line } = game; if (line !== last) { last = line; time = 0; } time += dt; return view(line, time); },
    };
    if (!t.o.plays(p, (how) => { on = false; game.armed = was; if (how === 'done') { over = true; t.done(); } })) { said.stop(); return; } on = true;
  };
  const ear: Offer = { id: `${ID} bricks`, at: HERE, reach: 1.9, word: 'Listen', press: talk };
  return { tick(dt) { faces(t, dt); if (!asked && atBricks(game.hero.pos)) { asked = true; talk(); } }, offers: () => (on || over ? [] : [...hooks(t), ear]), to: () => after(game.hero.pos) };
}

export const story: Story = {
  /* (over the edge he must land in the cage: on 1b8228e5 the walk fell past it into the yard) */ untried: true, quest: ID, giver: 'leung', roles: ROLES, places: {}, before, acts: { wire, bricks },
  async begin(t) {
    const { o } = t, { quests } = o.visit, { extras } = o.game, radio = new Radio(t), extra = { tick: () => radio.tick(!quests.chose(ID, 'leung')), stop() {} }, it: Things = { side: null, found: false, stop() { extras.delete(extra); radio.stop(); it.side?.stop(); } }; things.set(t, it); extras.add(extra);
    if (quests.done(ID) || quests.past(ID, 'wire') || quests.late(ID)) return;
    // (where each wire leaves the roof he can listen at it. The rules' end is not the step's: he still has to go after it)
    const spots = AERIALS.map(({ over }, i) => { const [u, v] = own(over); return i ? { at: [u - 0.55, v], is: 'drain' } : { at: [u, v - 0.55], is: 'drain', right: true, sound: 'tap' }; }), start = own(LANDS);
    it.side = await Side.make(Object.create(t, { done: { value: () => { it.found = true; } } }) as Tools, { game: `${ID}/wire`, at: ZERO, turn: TURN * RAD, near: 40, data: { spots, wires: [], boxes: [], start } });
  },
  sets(t) { t.cast.hide('leung'); },
  end(t) { things.get(t)?.stop(); },
};
