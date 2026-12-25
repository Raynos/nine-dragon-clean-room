// The contract he has chosen stays on the screen wherever he goes. Each district only knows its own (camps.ts): whoever took one on the square for Red Door saw
// it vanish at the first step into the Night Market, arrow and all, and 'Look for work' stood there instead.
import type { Vec } from '../../core/hook';
import type { Task } from '../../mmo/state';
import { eliteOf, type Ground, type Job } from '../grounds';
import type { Part } from '../open';
import { errand } from '../pay';
import jobsPart from '../parts/jobs';
import { towards } from '../wardens';

/** (one whose ground changes with the story gives it when asked: `zoneNow`) */
const files = import.meta.glob<{ zone?: Ground; zoneNow?: () => Ground }>('../../districts/*/zone.ts');
/** where it is done: at the gang it counts, the nearest one, or where it says itself */
export function goalOf(job: Job, { camps }: Pick<Ground, 'camps'>, him: Vec): Vec {
  if (job.warden) return towards(job.warden, him);
  const far = (p: Vec): number => Math.hypot(p.x - him.x, p.y - him.y, p.z - him.z), gangs = job.work || job.deed ? [] : camps.filter((c) => c.bands.some((b) => b.some((f) => job.counts({ den: c.id, rank: eliteOf(f) ? 'elite' : 'common' } as never))));
  return gangs.map((c) => c.mark).sort((a, b) => far(a) - far(b))[0] ?? job.at;
}
export default {
  id: 'taken', places: ['city'],
  async begin(o) {
    const { CARDS } = await import('../city/district'), grounds = new Map<string, Ground | null>(); let mine: Task | null = null, was = '', his: string | null = null;
    /** the place it is done in; undefined: it is still being fetched */
    const groundOf = (id: string): Ground | null | undefined => { if (!grounds.has(id)) { const file = files[`../../districts/${id}/zone.ts`]; grounds.set(id, null); if (file) void file().then((m) => { grounds.set(id, m.zoneNow?.() ?? m.zone ?? null); }, (e: unknown) => { console.warn(`the contract of ${id} is not shown from afar:`, e); }); } return grounds.get(id); };
    const task = (): Task | null => {
      const { mmo, visit, game, haul } = o, id = mmo.job; if (!id || mmo.tasks.some((t) => t.id === id && t !== mine)) return null;
      const [place, on] = Object.entries(visit.file.hero.get(jobsPart).on).find(([, x]) => x.id === id) ?? []; if (!place || !on) return null;
      const ground = groundOf(place), job = ground?.jobs.find((j) => j.id === id); if (!ground || !job) return null; const pay = errand('contract', haul.level), times = job.pays ?? 1;
      return { id, kind: 'contract', name: job.name, at: goalOf(job, ground, game.hero.pos), lines: [{ text: job.text, have: on.have, of: job.of }, { text: `At ${CARDS.find((c) => c.id === place)?.name ?? ground.name}` }], pays: { xp: Math.round(pay.xp * times), coins: Math.round(pay.coins * times) } };
    };
    /* (the one he had chosen. Whoever follows a story since then has none. It was the last of all that were on, and every district he walks through puts one on: opened again the arrow led him to a contract he had never taken, away from the main quest) */ { const { on, mine: kept } = o.visit.file.hero.get(jobsPart); if (kept && Object.values(on).some((x) => x.id === kept)) o.mmo.job ??= kept; }
    return {
      tick(): void {
        const { mmo } = o, kept = o.visit.file.hero.get(jobsPart); /* (paid or given up, his choice is over: minutes later the district puts the same one on again, and it would lead without him) */ if (mmo.job && Object.values(kept.on).some((x) => x.id === mmo.job)) his = mmo.job; else if (his) { if (mmo.job === his) mmo.job = null; his = null; } if (kept.mine !== mmo.job) { kept.mine = mmo.job; o.soon(); }
        const t = task(), is = t ? JSON.stringify(t) : ''; if (is === was) return; was = is; mine = t; o.tasks(t ? [t] : []);
        o.mmo.pin('contract taken', t?.at ? [{ id: `${t.id}.goal`, kind: 'goal', at: t.at, name: t.name, rim: true, over: null }] : []);
      },
      end() { o.mmo.pin('contract taken', []); },
    };
  },
} satisfies Part;
