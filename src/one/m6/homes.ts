// Those who live in the falling house. The kit's house says each picture where somebody is (`people`); who that is, is said here, and stays so as long
// as he is there. The bodies are src/one/residents.ts.
import type { Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { One } from '../../kit/crowd';
import type { House } from '../../kit/bouts/house';
import { type Resident, type Residents, residents, TABLE } from '../residents';

/** the four at the table, in its own frame: where each sits (m from its middle) while the house still stands */
const SEATS: readonly (readonly [number, number])[] = [[-0.75, 0], [0, -0.75], [0, 0.75], [0.75, 0]];
/** and she who sits on the open side stands up and goes behind the others as soon as the table slides */
const UP: readonly [number, number] = [-1.15, -0.85];
const STOOL = 0.45;
/** who comes first when somebody runs by */
const ORDER: readonly Resident[] = ['girl', 'uncle', 'aunt', 'granny', 'father', 'porter', 'mother', 'boy', 'sister', 'peng'];

/** Residents, and the promise that their shaders are there too. The page lifts its black as soon as nothing more is asked for, and they are first drawn after
 *  that: in one start of two the table was empty for seconds. So they are made beforehand, as the page makes anything that is wanted later (pages/one/stage.ts,
 *  `makes`). It needs the place's light for that, which is there only once the page draws: do not wait for `made` before a beat has begun */
export async function made(game: Game, who?: readonly Resident[]): Promise<{ all: Residents; made: Promise<void> }> {
  const { scene } = game, had = new Set(scene.children), come = residents(game, who), group = scene.children.find((o) => !had.has(o)), all = await come;
  const view = (game as unknown as { view?: { ready: boolean; makes(o: unknown): Promise<void> } }).view, waits = async (): Promise<void> => {
    if (!view || !group) return; for (let i = 0; i < 200 && !view.ready; i++) await new Promise((r) => { setTimeout(r, 40); }); await view.makes(group);
  };
  return { all, made: waits() };
}

export class Homes {
  private all: Residents | null = null; private readonly was = new Map<Resident, Vec>(); private readonly names = new WeakMap<object, Resident>(); private readonly slots = new Map<string, Resident>(); private rises = 0; private gone = false;
  /** they are there, or never will be */ readonly come: Promise<void>; /** and can be seen */ made = false;
  constructor(game: Game) { this.come = made(game).then(({ all, made: m }) => { if (this.gone) all.stop(); else this.all = all; if (!('view' in game)) this.made = true; void m.then(() => { this.made = true; }); }, (e: unknown) => { this.made = true; console.warn('the people of the house do not come:', e); }); }
  /** `beside`: where the old lady is who goes down the last stair with him (beside.ts) */
  draw(h: House, dt: number, beside: { at: Vec; facing: number } | null = null): void {
    const { all } = this; if (!all) return; const here = new Set<Resident>(), carried = new Set((h as unknown as { s: { hero: { people: { id: string }[] } } }).s.hero.people.map((q) => ({ lok: 'boy', sister: 'sister', peng: 'peng' })[q.id] as Resident));
    const put = (who: Resident, at: Vec, facing: number, reel: number, sits?: number): void => {
      const p = this.was.get(who), far = p ? Math.hypot(at.x - p.x, at.z - p.z) : 0, speed = p && dt > 0 && far < 1.5 ? far / dt : 0; this.was.set(who, { ...at }); here.add(who); all.put(who, at, facing, { speed, reel: speed > 0.3 ? reel * 0.4 : reel, sits });
    };
    const free = (): Resident | undefined => ORDER.find((q) => !here.has(q) && !carried.has(q) && !taken.has(q)), taken = new Set<Resident>(), people = h.people as readonly One[], flat = h.apart.section('flat');
    if (beside) { taken.add('granny'); put('granny', beside.at, beside.facing, 0); }
    // those who have a name already keep it, before anybody new gets one
    for (const o of people) { const n = this.names.get(o); if (n) taken.add(n); }
    const sitting = h.part === 'fight' || (h.part === 'table' && !(h as unknown as { tabled: boolean }).tabled);
    if (sitting) {
      this.rises = Math.max(0, Math.min(1, this.rises + (h.part === 'table' ? dt : -dt) / 1.2));
      TABLE.forEach((who, i) => {
        const [x0, z0] = SEATS[i], up = i === 3 ? this.rises : 0, x = x0 + (UP[0] - x0) * up, z = z0 + (UP[1] - z0) * Math.min(1, up * 2); taken.add(who); const at = flat.world({ x: h.tableX + x, y: 0, z }); put(who, at, Math.atan2(-x, -z), 0.5, up > 0 ? undefined : STOOL);
      });
    }
    let slot = 0;
    for (const o of people) {
      if (sitting && (o.reel ?? 0) === 0.5 && !('t' in o)) continue; if (o.hidden) { slot++; continue; } const walks = 't' in o; let who = walks ? this.names.get(o) : undefined;
      // (whoever waits by the wardrobe is Mrs Peng; the two under the beam are the children)
      if (!walks) { const key = `${h.part} ${slot}`; who = (o.reel ?? 0) > 0.6 ? (here.has('boy') || carried.has('boy') ? 'sister' : 'boy') : h.floor >= 0 ? 'peng' : this.slots.get(key); if (who && (here.has(who) || carried.has(who))) who = undefined; if (!who) { who = free(); if (who) this.slots.set(key, who); } }
      else if (!who) { who = free(); if (who) this.names.set(o, who); }
      slot++; if (who && !here.has(who)) put(who, o, o.facing, o.reel ?? 0);
    }
    for (const who of [...this.was.keys()]) if (!here.has(who)) { all.away(who); this.was.delete(who); }
    all.tick(dt); all.draw(dt);
  }
  stop(): void { this.gone = true; this.all?.stop(); }
}
