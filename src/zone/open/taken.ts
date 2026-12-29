// The contract he has chosen stays on the screen wherever he goes. Each district only knows its own (camps.ts): whoever took one on the square for Red Door saw
// it vanish at the first step into the Night Market, arrow and all, and 'Look for work' stood there instead.
import type { Vec } from '../../core/hook';
import type { Task } from '../../mmo/state';
import { rememberJob } from '../contracts';
import { eliteOf, type Ground, type Job } from '../grounds';
import type { Part } from '../open';
import { errand } from '../pay';
import jobsPart, { type Jobs } from '../parts/jobs';
import { towards, wardenJob, wardenOf } from '../wardens';
import { activeDelivery } from './errand';

/** (one whose ground changes with the story gives it when asked: `zoneNow`) */
const files = import.meta.glob<{ zone?: Ground; zoneNow?: () => Ground }>('../../districts/*/zone.ts');
/** where it is done: at the gang it counts, the nearest one, or where it says itself */
export function goalOf(job: Job, { camps }: Pick<Ground, 'camps'>, him: Vec, have = 0): Vec {
  if (job.warden) return towards(job.warden, him);
  if (job.work?.kind === 'bring' && have) return job.work.give.at;
  const far = (p: Vec): number => Math.hypot(p.x - him.x, p.y - him.y, p.z - him.z), gangs = job.work || job.deed ? [] : camps.filter((c) => c.bands.some((b) => b.some((f) => job.counts({ den: c.id, rank: eliteOf(f) ? 'elite' : 'common' } as never))));
  return gangs.map((c) => c.mark).sort((a, b) => far(a) - far(b))[0] ?? job.at;
}
export default {
  id: 'taken', places: ['city'],
  async begin(o) {
    const { CARDS } = await import('../city/district'), grounds = new Map<string, Ground | null>(), reading = new Map<string, Promise<void>>();
    const { mmo, visit, game, haul } = o, kept = visit.file.hero.get(jobsPart), stop = rememberJob(o);
    let mine: Task | null = null, was = '', his: string | null = null;
    const read = async (place: string): Promise<void> => {
      try {
        const file = files[`../../districts/${place}/zone.ts`], m = await file?.();
        grounds.set(place, m?.zoneNow?.() ?? m?.zone ?? null);
      } catch (e) {
        grounds.set(place, null);
        console.warn(`the contract of ${place} is not shown from afar:`, e);
      }
    };
    const load = (place: string): Promise<void> => {
      if (!reading.has(place)) reading.set(place, read(place));
      return reading.get(place)!;
    };
    const distant = (place: string, on: Jobs['on'][string]): Task | null => {
      const { id } = on, ground = grounds.get(place), warden = id === `${place}.warden` && wardenOf(place);
      const job = warden ? wardenJob(warden, () => haul.level) : ground?.jobs.find((j) => j.id === id);
      if (!ground || !job) return null;
      const pay = errand('contract', haul.level), times = job.pays ?? 1;
      const left = on.until === undefined ? null : Math.ceil(on.until - o.clock.now), have = left !== null && left <= 0 ? 0 : on.have;
      const text = job.work?.kind === 'bring' && have ? (left === null ? job.work.to : `${left}s · ${job.work.to}`) : job.text;
      return { id, kind: 'contract', name: job.name, area: ground.name, at: goalOf(job, ground, game.hero.pos, have),
        lines: [{ text, have, of: job.of }, { text: `At ${CARDS.find((c) => c.id === place)?.name ?? ground.name}` }],
        pays: { xp: Math.round(pay.xp * times), coins: Math.round(pay.coins * times) } };
    };
    const delivery = (d: NonNullable<ReturnType<typeof activeDelivery>>): Task => {
      const { place, from } = d.to;
      if (typeof from !== 'string') return d.task(from);
      if (!grounds.has(place)) void load(place);
      return d.task(grounds.get(place)?.spots?.[from]?.at ?? null);
    };
    // Old heroes may carry contracts from many districts. Do not load them
    // all on arrival or send unselected ones to the compass.
    const others = async (): Promise<Task[]> => {
      const away = Object.entries(kept.on).filter(([, j]) => !mmo.tasks.some(t => t.id === j.id)), d = activeDelivery(o);
      await Promise.all(away.map(([place]) => load(place)));
      const tasks = away.flatMap(([place, on]) => distant(place, on) ?? []);
      if (d && !mmo.tasks.some(t => t.id === d.id)) tasks.push(delivery(d));
      return tasks;
    };
    mmo.otherJobs = others;
    const task = (): Task | null => {
      const id = mmo.job; if (!id || mmo.tasks.some((t) => t.id === id && t !== mine)) return null;
      const d = activeDelivery(o);
      if (d?.id === id) return delivery(d);
      const [place, on] = Object.entries(kept.on).find(([, x]) => x.id === id) ?? []; if (!place || !on) return null;
      if (!grounds.has(place)) { void load(place); return null; }
      return distant(place, on);
    };
    return {
      tick(): void {
        if (mmo.job && Object.values(kept.on).some(x => x.id === mmo.job)) his = mmo.job;
        else if (his) { if (mmo.job === his) mmo.chooseJob(null); his = null; }
        if (kept.mine !== mmo.job) mmo.tracks?.(mmo.job);
        const t = task(), is = t ? JSON.stringify(t) : ''; if (is === was) return; was = is; mine = t; o.tasks(t ? [t] : []);
        o.mmo.pin('contract taken', t?.at ? [{ id: `${t.id}.goal`, kind: 'goal', at: t.at, name: t.name, rim: true, over: null }] : []);
      },
      end() { stop(); if (mmo.otherJobs === others) mmo.otherJobs = null; mmo.pin('contract taken', []); },
    };
  },
} satisfies Part;
