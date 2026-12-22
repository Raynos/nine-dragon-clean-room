// Watches every body of a long fight: the bot fights wave after wave, all are drawn as the yard draws them, and each tick
// every joint is written down with what its body was doing. For the joints that jump, and the hands that stay up.
import { Vector3 } from 'three';
import { ORDINARY } from '../../src/combat/bot';
import { Waves, WAVE_SETS } from '../../src/combat/waves';
import type { Foe } from '../../src/foes/foe';
import type { Hero } from '../../src/hero/hero';
import type { HeroState } from '../../src/hero/state';
import { M } from '../../src/metrics';
import { FoeBody, HeroBody } from '../../src/yard/bodies';
import { ring } from '../combat/ring';
import { JOINTS, jumps, type Excuse, type Frame } from './clip-check';

export interface Jump { who: string; joint: string; m: number; t: number; was: string; now: string }
export interface Watched { jumps: Jump[]; /** let off, each with its reason (clip-check.ts, `excuse`) */ excused: (Jump & { why: Excuse })[]; secs: number; bodies: number; frames: number; waves: number; falls: number; /** when a blow landed, on anybody (s) */ blows: number[]; stuck: string[]; doing: Record<string, number> }

/** what a body is told to do, in a word */
const doing = (st: HeroState): string => st.clip ? `clip ${st.clip.name}` : st.action ? `${st.action.name}${st.action.t < 1 ? ' wind' : ''}` : st.mode !== 'move' ? `${st.mode}${st.mode === 'down' ? (st.grounded ? ` ${st.down?.way ?? ''}` : ' thrown') : ''}` : !st.grounded ? 'air' : st.blow ? 'struck' : Math.hypot(st.vel.x, st.vel.z) > 0.3 ? 'goes' : 'stands';
class Track {
  readonly frames: (Pick<Frame, 'joints'> & { at: Vector3 })[] = []; readonly was: string[] = []; readonly at: number[] = [];
  readonly cuts: number[] = []; private readonly last = new Vector3();
  constructor(readonly who: string, readonly body: Hero, readonly st: HeroState) {}
  see(t: number): void {
    const { body } = this, root = body.group.position;
    body.group.updateMatrixWorld(true);
    // (from where he stands, but not turned with him: a body that snaps round is a jump too)
    // (put somewhere else, home again after a fall from the roof: nobody saw him go)
    if (this.last.distanceTo(root) > 1.5) this.cuts.push(this.frames.length);
    this.last.copy(root);
    this.frames.push({ at: root.clone(), joints: Object.fromEntries(JOINTS.map((n) => [n, new Vector3().setFromMatrixPosition(body.bones[body.rig.id[n]].matrixWorld).sub(root)])) as Frame['joints'] });
    this.was.push(doing(this.st)); this.at.push(t);
  }
  /** hands left over his shoulders for more than a second with nothing for them to do there */
  stuck(): string[] {
    const out: string[] = [], idle = new Set(['stands', 'goes']);
    for (const hand of ['handL', 'handR'] as const) {
      let n = 0;
      this.frames.forEach(({ joints }, i) => {
        const up = idle.has(this.was[i]) && joints[hand].y > joints.head.y - 0.05;
        if (up && ++n === 60) out.push(`${this.who} ${hand} up at ${this.at[i].toFixed(1)} s, ${this.was[i]}`);
        if (!up) n = 0;
      });
    }
    return out;
  }
}
/** `secs` of the bot's fighting, the wave sets one after another */
export async function watchFight(secs: number, seed = 1, level = 6): Promise<Watched> {
  const out: Watched = { jumps: [], excused: [], secs, bodies: 0, frames: 0, waves: 0, falls: 0, blows: [], stuck: [], doing: {} }, r = await ring({ level, seed });
  const { fight } = r, home = { ...fight.hero.pos }, waves = new Waves(fight, home, WAVE_SETS[0].id), hero = new HeroBody(fight, 'npcPhone'), people = new Map<Foe, { body: FoeBody; track: Track }>();
  r.play(ORDINARY, seed, { ranged: false, hook: true, heavy: true });
  const close = (k: Track) => {
    out.bodies++; out.frames += k.frames.length; out.stuck.push(...k.stuck());
    for (const d of k.was) out.doing[d] = (out.doing[d] ?? 0) + 1;
    const cut = new Set(k.cuts);
    const off: { joint: string; tick: number; m: number; why: Excuse }[] = [], real = jumps(k.frames, undefined, undefined, off);
    const at = (j: { joint: string; tick: number; m: number }): Jump => ({ who: k.who, joint: j.joint, m: j.m, t: k.at[j.tick], was: k.was[j.tick - 1], now: k.was[j.tick] });
    for (const j of real) if (!cut.has(j.tick)) out.jumps.push(at(j));
    for (const j of off) if (!cut.has(j.tick)) out.excused.push({ ...at(j), why: j.why });
  };
  const me = new Track('hero', hero.body, hero.st);
  let set = 0;
  const next = () => waves.restart(WAVE_SETS[++set % WAVE_SETS.length].id);
  fight.on((e) => { if (e.type === 'hurt' || e.type === 'hit') out.blows.push(now); });
  let now = 0;
  for (let i = 0; i < secs / M.tick; i++) {
    // (a hold keeps only the two whom it is about: read before the tick, as the page does)
    const held = fight.frozen, kept = new Set(fight.foes.filter((f) => fight.holds(f)));
    now = i * M.tick;
    r.tick(); waves.tick(r.bot!.look.yaw); fight.fighter.drawn = 'melee';
    if (waves.state === 'done') { out.waves++; next(); }
    // (over the edge of the floor: back, as on the page. The first ten minutes of this were one of fighting and nine of falling)
    if (fight.hero.pos.y < home.y - 3) { out.falls++; next(); }
    const t = i * M.tick, gone = fight.slowed(M.tick), feet = { ...fight.hero.pos };
    hero.draw(held ? 0 : gone, feet); if (!held) me.see(t); // (held: the same picture again)
    for (const f of fight.foes) {
      let p = people.get(f);
      if (!p) { const body = new FoeBody(f, 'npcPhone'); people.set(f, (p = { body, track: new Track(`${f.kind.id} ${f.id}`, body.body, body.st) })); }
      p.body.draw(kept.has(f) ? 0 : gone, feet, fight.fighter.act?.move.id ?? ''); if (!kept.has(f)) p.track.see(t);
    }
    for (const [f, p] of people) if (!fight.foes.includes(f)) { close(p.track); people.delete(f); }
  }
  for (const p of people.values()) close(p.track);
  close(me);
  return out;
}
/** the longest time in it with no blow landing on anybody (s): a fight that has stopped being one proves nothing */
export function lull(w: Pick<Watched, 'secs' | 'blows'>): number {
  let last = 0, most = 0;
  for (const t of [...w.blows, w.secs]) { most = Math.max(most, t - last); last = t; }
  return most;
}
