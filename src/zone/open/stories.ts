// The side stories of the place he is in: every file of src/one/stories/<place>/ is one (stories/story.ts says what is in it). People with a sign
// over their heads have them to give; he takes as many as he likes and follows one, and each goes on where he left it.
import type { Mark, Quest } from '../../mmo/state';
import type { Vec } from '../../core/hook';
import type { Part } from '../open';
import { Run } from '../stories/run';
import type { Story } from '../stories/story';

const files = import.meta.glob<{ story: Story }>('../../one/stories/*/*.ts');
/** also those that nobody has played through yet (Story.untried) */ const ALL = /[?&]stories=all\b/.test(globalThis.location?.search ?? '');
export default {
  id: 'stories',
  async begin(o) {
    const mine = Object.entries(files).filter(([path]) => path.split('/').at(-2) === o.place), runs: Run[] = [], { quests } = o.visit; let said = '', over = false;
    const later: Run[] = []; let makes = false, wait = 0; const without = (path: string, e: unknown): void => console.warn(`the city goes on without ${path}:`, e);
    // (one after the other, while he walks already: bodies are made between the pictures. And a story that isn't his yet costs nothing)
    const next = async (): Promise<void> => {
      if (makes) return; makes = true; for (const run of [...later]) if (run.wanted && !over) { later.splice(later.indexOf(run), 1); try { await run.begin(); if (over) run.end(); else runs.push(run); } catch (e) { run.end(); /* (he has gone while its people were made: there is nobody to miss it) */ if (!over) without(run.quest.id, e); } } makes = false;
    };
    void (async () => { for (const [path, get] of mine) try { const { story } = await get(); /* (he may have left while it was loading: whoever is made now, nobody ends) */ if (over) return; if ((story.untried && !ALL) || (story.inside !== undefined && story.inside !== !!o.inside)) continue; later.push(new Run(o, story)); } catch (e) { without(path, e); } await next(); })();
    o.mmo.follows = (id) => { quests.track(id); said = ''; o.soon(); };
    return {
      tick(dt) {
        if (later.length && (wait -= dt) <= 0) { wait = 1; void next(); }
        for (const r of runs) r.tick(dt); o.offers(runs.flatMap((r) => r.offers()));
        // (of all he has begun, the step that is nearest: while it is near no mission offers to begin)
        const h = o.game.hero.pos, far = (p: Vec): number => Math.hypot(p.x - h.x, p.y - h.y, p.z - h.z); o.middle(runs.flatMap((r) => (r.log?.state === 'running' && r.to) || []).sort((a, b) => far(a) - far(b))[0] ?? null);
        const tracked = quests.save.tracked, all = runs.map((r) => ({ mark: r.mark, log: r.log })), marks = all.flatMap((r) => r.mark ?? []) as Mark[], logs = all.flatMap((r) => r.log ?? []) as Quest[], followed = logs.some((l) => l.id === tracked) ? tracked : logs.find((l) => l.state === 'running')?.id ?? null;
        const is = JSON.stringify([marks, logs, followed]); if (is === said) return; said = is;
        o.marks(marks); o.mmo.log('stories', logs); o.mmo.followed = followed;
      },
      end() { over = true; for (const r of [...runs, ...later]) r.end(); o.mmo.log('stories', []); o.mmo.followed = null; o.mmo.follows = null; },
    };
  },
} satisfies Part;
