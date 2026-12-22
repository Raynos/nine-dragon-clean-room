// Every scene there is, skipped at several moments: it must leave the same game as when it is watched to its end. The list
// is the scenes' own, so a new scene is tried the day it is added. Nothing here knows a scene by name.
import { describe, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { SCENES } from '../../src/film/scenes';
import type { SceneData } from '../../src/scene/data';
import { FilmRig } from './rig';

/** how far through it he skips */
const MOMENTS = [0, 0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 0.97];
/** what is left settles for so long (s), which is less than a foe waits before his first blow */
const SETTLE = 0.5;
/** and the place's own numbers, such as how far a roof tips, ease home for this much longer (s) */
const EASE = 1;

/** Where each foe stood when he became one. That may be before the scene is over (`live`), and then he walks: his own doing, not the scene's */
class Watched extends FilmRig {
  readonly foes: number[][] = [];
  override step(): void { super.step(); this.look(); }
  look(): void { for (const f of this.fight.foes.slice(this.foes.length)) this.foes.push([f.pos.x, f.pos.y, f.pos.z]); }
}
/** the game with the scene just begun: by itself where it may, else out of a throw of the hook, as the page has it */
async function begin(id: string): Promise<Watched> {
  const r = new Watched(await Physics.create());
  r.ready(id); r.run(0.6);
  if (r.play(id) === null && r.scenes.main) return r;
  r.waits = SCENES[id];
  r.hand.tap('grapple');
  for (let n = 0; n < 300 && !r.scenes.main; n++) r.step();
  expect(r.scenes.main?.data.id, `${id} never begins`).toBe(id);
  return r;
}
interface Left { told: string[]; nums: Record<string, number>; hero: number[]; st: string; grounded: boolean; foes: number[][] }
function left(r: Watched, d: SceneData): Left {
  r.run(SETTLE);
  const p = d.aboard ? r.onRoof : r.hero.pos, now = { told: [...r.told], hero: [p.x, p.y, p.z], st: r.hero.st, grounded: r.hero.grounded, foes: [...r.foes] };
  r.run(EASE);
  return { ...now, nums: { ...r.nums } };
}
const far = (a: number[], b: number[]): number => Math.hypot(...a.map((x, i) => x - b[i]));
/** what is not the same, in words */
export function differences(whole: Left, cut: Left): string[] {
  const out: string[] = [];
  if (cut.told.join() !== whole.told.join()) out.push(`it told the game [${cut.told.join(', ')}] and not [${whole.told.join(', ')}]`);
  for (const [n, v] of Object.entries(whole.nums)) if (Math.abs(cut.nums[n] - v) > 0.02) out.push(`${n} is ${cut.nums[n]} and not ${v}`);
  if (far(whole.hero, cut.hero) > 0.35) out.push(`he stands ${far(whole.hero, cut.hero).toFixed(2)} m from where it leaves him`);
  if (cut.st !== whole.st || cut.grounded !== whole.grounded) out.push(`he is "${cut.st}" and not "${whole.st}"`);
  if (cut.foes.length !== whole.foes.length) out.push(`${cut.foes.length} foes and not ${whole.foes.length}`);
  else whole.foes.forEach((f, i) => { if (far(f, cut.foes[i]) > 0.35) out.push(`foe ${i} begins ${far(f, cut.foes[i]).toFixed(2)} m off`); });
  return out;
}

describe('every scene', () => {
  it('is in the list: no file in src/film/scenes is forgotten', () => {
    const files = import.meta.glob<Record<string, unknown>>('../../src/film/scenes/*.ts', { eager: true }), listed = new Set<unknown>(Object.values(SCENES));
    for (const [path, file] of Object.entries(files)) {
      const scenes = Object.values(file).filter((x) => !!x && typeof x === 'object' && 'shots' in x);
      expect(scenes.length, `${path} holds no scene`).toBeGreaterThan(0);
      for (const s of scenes) expect(listed.has(s), `${path}: ${(s as SceneData).id} is not in SCENES`).toBe(true);
    }
  });

  for (const [id, data] of Object.entries(SCENES)) it(`${id}: a skip at any moment leaves the same game as watching it`, async () => {
    const seen = await begin(id), length = seen.scenes.main!.score.length;
    seen.finish();
    expect(seen.scenes.last).toEqual({ id, why: 'end' });
    const whole = left(seen, data), wrong: string[] = [];
    for (const k of MOMENTS) {
      const r = await begin(id);
      while (r.scenes.main && r.scenes.main.t < k * length) r.step();
      r.scenes.stop('skip'); r.look();
      expect(r.scenes.last, `${id} at ${k}`).toEqual({ id, why: 'skip' });
      wrong.push(...differences(whole, left(r, data)).map((w) => `skipped ${Math.round(k * 100)}% through: ${w}`));
    }
    expect(wrong).toEqual([]);
  }, 60_000);

  // the broken example: thrown out of a scene ('left' is not a skip), the game never hears the rest of it
  it('would notice a scene that leaves something undone', async () => {
    const id = Object.keys(SCENES).find((x) => SCENES[x].events?.length && SCENES[x].broken !== 'seen')!;
    const seen = await begin(id); seen.finish();
    const r = await begin(id); r.run(0.3); r.scenes.stop('left');
    expect(differences(left(seen, SCENES[id]), left(r, SCENES[id])).join()).toContain('it told the game');
  });
});
