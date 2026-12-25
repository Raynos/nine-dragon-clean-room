// The camps, the rare and the contracts of the place (src/zone/grounds.ts), as one part of the open zone.
import type { Mark, Mmo, Task } from '../../mmo/state';
import type { Page } from '../../menu/data';
import { Grounds } from '../grounds';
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
    const page = (shut: () => void): Page => ({ id: 'work', title: 'Work', back: shut, rows: () => [...grounds.choices().map(({ job, says }) => ({ act: job.name, note: [`${job.text}.`, says ? `${says}.` : '', `${coins(job.pays)}.`].filter(Boolean).join(' '), do: () => { grounds.take(job.id); o.mmo.job = job.id; shut(); } })), ...(grounds.none ? [{ text: grounds.none, quiet: true }] : []), { act: 'Not now', do: shut }] });
    const asks: readonly Offer[] = board ? [{ id: 'work', at: board, reach: 2.4, word: 'Look for work', press: () => o.menu(page) }] : [];
    /** a street without a gang and without a board: each of them asks him himself */
    let asking: readonly Offer[] = [], askers = ''; const asked = (): readonly Offer[] => {
      const all = grounds.askers, now = all.map((j) => j.id).join(); if (now === askers) return asking; askers = now;
      return (asking = all.map((j) => ({ id: `${j.id}.asks`, at: j.at, reach: 1.8, word: j.work!.kind === 'bring' ? j.work!.take.word : 'Lend a hand', press: () => { o.game.sound('cloth', o.game.hero.pos); grounds.take(j.id); o.mmo.job = j.id; if (j.work!.kind === 'bring') hands(o, j.id, 0, j.work!.take.at); } })));
    };
    // what he carries for somebody is on his back, and made only where there is something to carry
    const props = o.ground.jobs.some((j) => j.work?.kind === 'bring') ? new Props(o.game) : null, thing = props?.add(parcel); void props?.readies();
    /** the contract he has, if it is no fight */
    const works = (dt: number): void => {
      const now = grounds.begun; if (grounds.doing?.id !== now?.job.id) { grounds.doing?.end(); grounds.doing = now ? new Doing(now.job.id, now.job.name, now.job.text, now.work, now.have, now.turn, o, (have) => { grounds.steps(now.job, have); }) : null; }
      grounds.doing?.tick(dt);
    };
    return {
      tick(dt) {
        grounds.tick(dt); works(dt); const all = grounds.idle ? asks : grounds.doing?.offers ?? asked(); if (all !== offered && (all.length || offered.length)) o.offers((offered = all));
        o.mmo.zone = own.zone; if (own.marks !== marks) o.marks((marks = own.marks)); if (own.tasks !== tasks || o.mmo.job !== chosen) { tasks = own.tasks; chosen = o.mmo.job; /* (one that is done in another district, and that he follows, is shown by taken.ts, with the way there from the first step) */ const shut = !!(o.game.light as { indoors?: number }).indoors, its = tasks.flatMap((x) => { /* (in a closed place of a story nobody sends him to a board out in the city) */ if (shut && x.id === 'board') return []; const job = o.ground.jobs.find((j) => j.id === x.id); return !job ? [x] : job.in && job.id === chosen ? [] : [{ ...x, pays: pays(job.pays) }]; }); o.tasks(its); /* (its place on both maps: a contract without a gang had none) */ const t = its.find((x) => x.kind === 'contract' && x.id !== 'board' && !!x.at); o.mmo.pin(pins, t ? [{ id: `${t.id}.goal`, kind: 'goal', at: t.at!, name: t.name, rim: true, over: null }] : []); }
      },
      draw() { if (!thing || !props) return; const back = grounds.doing?.carries ? o.game.him?.sockets?.back : null; thing.visible = !!back && !o.game.hero.how; if (back && thing.parent !== back) { back.add(thing); thing.position.set(0, -0.2, -0.1); thing.rotation.set(0, Math.PI, 0); } },
      end() { o.mmo.pin(pins, []); grounds.doing?.end(); grounds.doing = null; if (thing && props) { if (thing.parent !== props.group) props.group.add(thing); props.stop(); } grounds.end(); },
    };
  },
} satisfies Part;
