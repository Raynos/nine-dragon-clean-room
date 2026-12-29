// Drive the actual order books through the save shelf. Manual grips and timing are exercised in their district suites.
import { expect, test } from 'vitest';
import gate from '../../src/zone/neighbourhood/dragon-gate/orders';
import engine from '../../src/zone/neighbourhood/engine-row/orders';
import towers from '../../src/zone/neighbourhood/four-towers/orders';
import hum from '../../src/zone/neighbourhood/hum-street/orders';
import market from '../../src/zone/neighbourhood/night-market/orders';
import well from '../../src/zone/neighbourhood/the-well/orders';
import type { Lane } from '../../src/zone/neighbourhood/lanes';
import { settle, take, turn, type Work } from '../../src/zone/neighbourhood/work';
import { delivery, stops } from '../../src/zone/public/shifts';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

const books: Lane[] = [gate,market,well,hum,towers,engine];
const orders = [
  ['dragon-gate/head','dragon',['eaves','hall']],
  ['night-market/sleeve','till',['credit','seconds']],
  ['the-well/window','meter',['shared','loop']],
  ['hum-street/fan','dyer',['bench','private']],
  ['four-towers/minute','ward',['table','pad']],
  ['engine-row/gaps','seam',['edge']],
  ['engine-row/gaps','kite',['pair']],
] as const;

function through(work: Work, choice: string, step = work.first, taken: string[] = []): number[] | null {
  if (taken.includes(step)) return null;
  for (const [i,a] of work.turns[step]!.acts.entries()) {
    if ('choice' in a && a.choice === choice) return [i];
    if ('next' in a) {
      const following = through(work,choice,a.next,[...taken,step]);
      if (following) return [i,...following];
    }
  }
  return null;
}
for (const [name,site,choices] of orders) for (const choice of choices)
  test('the authored '+name+' preserves the '+choice+' route across title returns and pays once', () => {
    const id = 'tale/'+name, work = books.flatMap(book => book.work).find(w => w.id===id);
    if (!work) throw Error('No local order for '+id);
    const steps = through(work,choice);
    if (!steps) throw Error('No route through '+work.name+' to '+choice);
    const shelf = new SaveShelf('after-mission-6');
    if (work.requires) {
      const visit = shelf.visit(), life = streetLife(visit);
      life.start(work.requires,{occurrence:1,step:'required'});
      life.finish(work.requires,1,{result:'won'});
      visit.keep();
    }
    for (const i of steps) {
      const visit = shelf.visit(), life = streetLife(visit), now = visit.city.clock.now;
      expect(delivery(visit,site)).toBeUndefined();
      const at = turn(life,work,now)!;
      expect(at).not.toBeNull();
      expect(take(life,work,at,i,now)?.changed).toBe(true);
      expect(take(life,work,at,i,now)).toBeNull();
      visit.keep();
    }
    const visit = shelf.visit(), life = streetLife(visit);
    const sites = Object.keys(stops) as (keyof typeof stops)[];
    const expected = choice === 'hall' ? [] : [site];
    expect(sites.filter(k => delivery(visit,k))).toEqual(expected);
    expect(life.read(work.id)?.choice).toBe(choice);
    let payments = 0;
    expect(settle(life,work,() => payments++)).toBe(true);
    visit.keep();
    const returned = shelf.copy().visit();
    expect(settle(streetLife(returned),work,() => payments++)).toBe(false);
    expect(payments).toBe(1);
    expect(sites.filter(k => delivery(returned,k))).toEqual(expected);
    if (expected.length) expect(delivery(returned,site)).toMatchObject({piece:choice,seen:false});
  });
