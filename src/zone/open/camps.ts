// The camps, the rare and the contracts of the place (src/zone/grounds.ts), as one part of the open zone.
import { districtOf, levelsOf, SHEETS } from '../../mmo/hud/city-map';
import type { Mark, Mmo, Quest, Task } from '../../mmo/state';
import type { Page } from '../../menu/data';
import { contractPage, rememberJob } from '../contracts';
import { Grounds, type Job } from '../grounds';
import { errand } from '../pay';
import { hands } from '../aside/aside';
import type { Offer, Part } from '../open';
import { Props } from '../stories/props';
import { Doing } from '../works';
import { parcel } from './errand';

export default {
  id: 'camps',
  begin(o) {
    const own = { get area() { return o.mmo.area; }, zone: null as string | null, marks: [] as readonly Mark[], tasks: [] as readonly Task[], note: (n: Parameters<Mmo['note']>[0]) => o.mmo.note(n) };
    const grounds = new Grounds(o.ground, o.fight, o.visit, o.haul, own, () => o.soon(), !!o.foot); let marks = own.marks, tasks = own.tasks, offered: readonly Offer[] = [], chosen: string | null = null; const { board } = o.ground, pins = `contract ${o.place}`;
    /** what a contract pays him now */ const pays = (times = 1): { xp: number; coins: number } => { const p = errand('contract', o.haul.level); return { xp: Math.round(p.xp * times), coins: Math.round(p.coins * times) }; }, coins = (times?: number): string => { const p = pays(times); return `Pays ${p.coins} coins, ${p.xp} XP`; };
    const stop = rememberJob(o);
    const area = (job: Job): string => job.in ? SHEETS[districtOf(job.in) ?? job.in]?.name ?? o.ground.name : o.ground.name;
    const terms = (job: Job, says: string): string[] => {
      const { work } = job, level = job.in ? levelsOf(districtOf(job.in) ?? job.in, id => o.visit.quests.done(id)) : o.ground.levels;
      const risk = !level || /level/i.test(says) || job.warden ? '' : `District level${level[0] === level[1] ? ' ' + level[0] : 's ' + level[0] + '–' + level[1]}`;
      const time = work?.kind === 'bring' && work.secs ? `Deliver within ${work.secs}s of pickup or fetch it again`
        : work?.kind === 'run' ? `Finish the run in ${work.secs}s` : work?.kind === 'hold' ? `Hold for ${work.secs}s against level ${Math.min(work.level, o.haul.level)} fighters` : '';
      return [job.text, says, time, risk].filter(Boolean);
    };
    const review = (job: Job, says: string, shut: () => void, handoff = false): Page =>
      contractPage(o, job, [...terms(job, says), coins(job.pays)], () => {
        if (!grounds.take(job.id)) return false;
        if (handoff) {
          o.game.sound('cloth', o.game.hero.pos);
          if (job.work?.kind === 'bring') hands(o, job.id, 0, job.work.take.at);
        }
        return true;
      }, shut);
    const page = (shut: () => void): Page => ({
      id: 'work', title: 'Work', back: shut,
      rows: () => [
        ...grounds.choices().map(({ job, says }) => ({ go: job.name, note: [job.text, says, coins(job.pays)].filter(Boolean).join('. '), open: () => review(job, says, shut) })),
        ...(grounds.none ? [{ text: grounds.none, quiet: true }] : []), { act: 'Not now', do: shut },
      ],
    });
    const asks: readonly Offer[] = board ? [{ id: 'work', at: board, reach: 2.4, word: 'Look for work', press: () => o.menu(page) }] : [];
    /** a street without a gang and without a board: each of them asks him himself */
    let asking: readonly Offer[] = [], askers = ''; const asked = (): readonly Offer[] => {
      const all = grounds.askers, now = all.map((j) => j.id).join(); if (now === askers) return asking; askers = now;
      return (asking = all.map((j) => ({ id: `${j.id}.asks`, at: j.at, reach: 1.8, word: j.work!.kind === 'bring' ? j.work!.take.word : 'Lend a hand', press: () => o.menu(shut => review(j, '', shut, true)) })));
    };
    /** Streets with no board still have their original work. Show the same
     * offers in the log without adding a destination or accepting on arrival. */
    const local = (): Quest[] => {
      const waiting = !o.ground.camps.length && grounds.none;
      if (waiting) return [{
        id: pins, kind: 'contract', state: 'new', name: 'Contracts', area: o.ground.name, lines: [{ text: waiting }],
      }];
      return grounds.choices().map(({ job, says }) => ({
        id: job.id, kind: 'contract', state: 'new', name: job.name, area: area(job),
        lines: terms(job, says).map(text => ({ text })), pays: pays(job.pays),
        accept: () => grounds.take(job.id),
      }));
    };
    // what he carries for somebody is on his back, and made only where there is something to carry
    const props = o.ground.jobs.some((j) => j.work?.kind === 'bring') ? new Props(o.game) : null, thing = props?.add(parcel); void props?.readies();
    /** the contract he has, if it is no fight */
    const works = (dt: number): void => {
      const now = grounds.begun; if (grounds.doing?.id !== now?.job.id) { grounds.doing?.end(); grounds.doing = now ? new Doing(now.job.id, now.job.name, now.job.text, now.work, now.have, now.turn, o, (have) => { grounds.steps(now.job, have); }, now.left) : null; }
      grounds.doing?.tick(dt, now?.left);
    };
    return {
      tick(dt) {
        grounds.tick(dt); works(dt); const all = grounds.idle ? asks : grounds.doing?.offers ?? asked(); if (all !== offered && (all.length || offered.length)) o.offers((offered = all));
        o.mmo.zone = own.zone;
        if (own.marks !== marks || o.mmo.job !== chosen) {
          marks = own.marks;
          o.marks(marks.filter(m => m.kind !== 'goal' || grounds.doing?.id === o.mmo.job));
        }
        if (own.tasks !== tasks || o.mmo.job !== chosen) {
          tasks = own.tasks; chosen = o.mmo.job;
          const inside = !!(o.game.light as { indoors?: number }).indoors && !o.ground.closed;
          if (!board) o.mmo.log(pins, inside ? [] : local());
          const its = tasks.flatMap(x => {
            if (inside && x.id === 'board') return [];
            const job = grounds.ground.jobs.find(j => j.id === x.id);
            // For a selected referral taken.ts knows the destination street.
            return !job ? [x] : job.in && job.id === chosen ? [] : [{ ...x, area: area(job), pays: pays(job.pays) }];
          });
          o.tasks(its);
          const t = its.find(x => x.kind === 'contract' && x.id === chosen && x.id !== 'board' && !!x.at);
          o.mmo.pin(pins, t && !grounds.doing ? [{ id: `${t.id}.goal`, kind: 'goal', at: t.at!, name: t.name, rim: true, over: null }] : []);
        }
      },
      draw() { if (!thing || !props) return; const back = grounds.doing?.carries ? o.game.him?.sockets?.back : null; thing.visible = !!back && !o.game.hero.how; if (back && thing.parent !== back) { back.add(thing); thing.position.set(0, -0.2, -0.1); thing.rotation.set(0, Math.PI, 0); } },
      end() { stop(); o.mmo.log(pins, []); o.mmo.pin(pins, []); grounds.doing?.end(); grounds.doing = null; if (thing && props) { if (thing.parent !== props.group) props.group.add(thing); props.stop(); } grounds.end(); },
    };
  },
} satisfies Part;
