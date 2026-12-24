// The ring before the gate in Dragon Gate Square: from mission 15 on somebody who lost to him stands in it, and wants to try again (src/zone/rematches/). One person and one weapon. It pays,
// and gives nothing else. The next one comes when he has gone away and nobody looks.
import type { Part } from '../open';
import bossesPart from '../parts/bosses';
import { next, opens, type Comes } from '../rematches/roster';
import { HEAD_BACK } from '../visit';
import { There, UNSEEN } from '../world-boss';

/** s between two looks for who is next */ const EVERY = 1;
/** nobody has fought them by keys yet: the walk opens it for itself (tools/walks/rematches.mjs) */ const SHUT: boolean = true;
export default {
  id: 'rematches', places: ['dragon-gate'], beside: true,
  begin(o) {
    const { ring: mark, 'ring-in': way } = o.game.marks, { quests, earner: { person }, file } = o.visit; if (SHUT || !mark || !way) return; const done = (id: string): boolean => quests.done(id), save = file.mine.get(bossesPart).beaten;
    let now: { who: Comes; there: There } | null = null, asked = false, over = false, wait = 0; const broken = new Set<string>();
    const goes = (): void => { now?.there.end(); now = null; o.marks([]); o.offers([]); };
    return {
      tick(dt) {
        now?.there.tick(dt); if ((wait -= dt) > 0) return; wait = EVERY;
        if (now) { if (!now.there.busy && !o.near(mark.at, UNSEEN) && (now.there.done || !opens(done))) goes(); return; }
        const who = asked ? null : next(done, Object.fromEntries([...Object.entries(save), ...[...broken].map((id) => [id, Infinity] as const)]), person.played, HEAD_BACK); if (!who) return; asked = true;
        void who.get().then(({ default: head }) => { if (!over) now = { who, there: new There(head, o, mark, { way, why: who.why, wins: () => { save[who.id] = person.played; o.visit.keep(); } }) }; }, (e: unknown) => { broken.add(who.id); console.warn(`${who.id} does not come:`, e); }).finally(() => { asked = false; });
      },
      draw(dt) { now?.there.draw(dt); }, end() { over = true; goes(); },
    };
  },
} satisfies Part;
