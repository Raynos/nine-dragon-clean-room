// The side stories of the place he is in: every file of src/one/stories/<place>/ is one (stories/story.ts says what is in it). People with a sign
// over their heads have them to give; he takes as many as he likes and follows one, and each goes on where he left it.
import { INSIDE } from '../../../pages/one/missions';
import { leads } from '../../mmo/hud/quests';
import type { Mark, Quest } from '../../mmo/state';
import type { Vec } from '../../core/hook';
import { comes } from '../comes';
import type { Part } from '../open';
import { street } from '../people';
import { Beats } from '../stories/beats';
import { Run } from '../stories/run';
import type { Story } from '../stories/story';

const files = import.meta.glob<{ story: Story }>('../../one/stories/*/*.ts');
/** also those that nobody has played through yet (Story.untried) */ const ALL = /[?&]stories=all\b/.test(globalThis.location?.search ?? '');
/** Is it still shut? A mission: as long as it isn't in the one list of those that play in the city (INSIDE). A side story says so itself */
export const shut = ({ quest, untried }: Pick<Story, 'quest' | 'untried'>): boolean => (/^m\d+$/.test(quest) ? !INSIDE.includes(quest) : !!untried);
/** people speak of a story while he is so near one of its places (m); and so often it is asked who passes and what they say (s) */ const TALKED = 45, ASKS = 0.25;
export default {
  id: 'stories', beside: 'whole',
  async begin(o) {
    const mine = Object.entries(files).filter(([path]) => path.split('/').at(-2) === o.place), runs: Run[] = [], { quests } = o.visit; let said = '', over = false; quests.beat = () => Beats.on > 0;
    const later: Run[] = []; let makes = false, wait = 0; const without = (path: string, e: unknown): void => console.warn(`the city goes on without ${path}:`, e);
    // (one after the other, while he walks already: bodies are made between the pictures. And a story that isn't his yet costs nothing)
    const next = async (): Promise<void> => {
      if (makes) return; makes = true; for (const run of [...later]) if (run.wanted && !over) { later.splice(later.indexOf(run), 1); try { await run.begin(); if (over) run.end(); else runs.push(run); } catch (e) { run.end(); /* (he has gone while its people were made: there is nobody to miss it) */ if (!over) without(run.quest.id, e); } } makes = false;
    };
    void (async () => { for (const [path, get] of mine) try { const { story } = await comes(get); /* (he may have left while it was loading: whoever is made now, nobody ends) */ if (over) return; if ((shut(story) && !ALL) || (story.inside !== undefined && story.inside !== !!o.inside)) continue; later.push(new Run(o, story)); } catch (e) { without(path, e); } await next(); })();
    // (in the big city it stands over the head of whoever says it: open/news.ts. Elsewhere whoever is nearest says it, if they are near enough to be heard: src/talk/mission.ts, Street)
    let near = Infinity, asks = 0; const passes = { draw() {}, stop() {}, nearest: () => near }, { game } = o; game.extras.add(passes);
    // (a district's own part runs beside the city's: each takes back only what it has written itself)
    const city = o.place === 'city' || !!o.inside; let wrote: string | null = null; const tells = (says: string | null): void => { if (street.story === null || street.story === wrote) { street.story = says; wrote = says; } else wrote = null; };
    const speaks = (): void => {
      const h = game.hero.pos, about = runs.filter((r) => r.street).map((r) => ({ r, d: r.away })).sort((a, b) => a.d - b.d)[0], says = about && about.d < TALKED ? about.r.street : null; if (city) { tells(says); return; } game.street?.(says);
      near = Infinity; for (const f of street.folk?.() ?? []) near = Math.min(near, Math.hypot(f.pos.x - h.x, (f.pos.y - h.y) * 2, f.pos.z - h.z));
    };
    // (the city's part and the one of the district he is in run side by side, each with its own quests)
    const book = `stories ${o.place}`, follows = (id: string | null): void => { quests.track(id); said = ''; o.soon(); };
    return {
      get shot() { for (const r of runs) { const s = r.shot; if (s) return s; } return undefined; },
      tick(dt) {
        if ((asks -= dt) <= 0) { asks = ASKS; speaks(); }
        if (later.length && (wait -= dt) <= 0) { wait = 1; void next(); }
        for (const r of runs) r.tick(dt); o.offers(runs.flatMap((r) => r.offers()));
        // (of all he has begun, the step that is nearest: while it is near no mission offers to begin)
        const h = o.game.hero.pos, far = (p: Vec): number => Math.hypot(p.x - h.x, p.y - h.y, p.z - h.z); o.middle(runs.flatMap((r) => (r.log?.state === 'running' && r.to) || []).sort((a, b) => far(a) - far(b))[0] ?? null);
        if (o.place === 'city') o.mmo.leads = quests.beat() || leads(runs.find((r) => r.quest.kind === 'main' && r.log)?.ends ?? null, h, o.mmo.leads);
        const tracked = quests.save.tracked, all = runs.map((r) => ({ mark: r.mark, log: r.log })), marks = all.flatMap((r) => r.mark ?? []) as Mark[], logs = all.flatMap((r) => r.log ?? []) as Quest[], followed = tracked ?? null;
        o.mmo.follows ??= follows; const is = JSON.stringify([marks, logs, followed]); if (is === said) return; said = is;
        o.marks(marks); o.mmo.log(book, logs); o.mmo.followed = followed;
      },
      end() { over = true; game.extras.delete(passes); if (city) tells(null); else game.street?.(null); for (const r of [...runs, ...later]) r.end(); o.mmo.log(book, []); if (o.mmo.follows === follows) o.mmo.follows = null; },
    };
  },
} satisfies Part;
