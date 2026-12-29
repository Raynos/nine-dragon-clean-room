import { describe, expect, test } from 'vitest';
import { take, turn, settle, type Work } from '../../src/zone/neighbourhood/work';
import { streetLife } from '../../src/zone/street-life';
import { SaveShelf } from './saves/shelf';

const pie: Work = {
  id: 'tale/test/pie', name: 'The Last Pie', kind: 'side',
  first: 'table',
  turns: {
    table: { at: 'bakery', word: 'Read the order', hint: 'The last pie is still warm.',
      acts: [{ label: 'Take it', next: 'step', load: 'pie', who: 'cook' }] },
    step: { at: 'stairs', word: 'Try the lift', hint: 'It only descends.',
      acts: [{ label: 'Up', tryAgain: 'The upper rope is cut.' }, { label: 'Down', next: 'meal', who: 'porter' }] },
    meal: { at: 'landing', word: 'Serve', hint: 'One pie, two plates.',
      acts: [{ label: 'Share', choice: 'halves', reply: 'Two children eat.' }, { label: 'Save', choice: 'whole', reply: 'One for later.' }] },
  },
};

describe('Work found in the street', () => {
  test('an offer, reading it or declining it starts nothing. Never act twice on a stale prompt', () => {
    const v = new SaveShelf().visit(), city = streetLife(v);
    const ticket = turn(city, pie, 0)!;
    expect(ticket.at).toBe('bakery');
    expect(turn(city, pie, 45)).toEqual(ticket);
    expect(city.read(pie.id)).toBeUndefined();
    expect(take(city, pie, ticket, 2, 45)).toBeNull();
    expect(take(city, pie, ticket, 0, 45)?.changed).toBe(true);
    expect(take(city, pie, ticket, 0, 45)).toBeNull();
    expect(city.read(pie.id)).toMatchObject({ step: 'step', who: 'cook', where: 'stairs', load: 'pie' });
  });

  test.each([0, 1])('leaving mid-route, keeping a load and paying exactly once for choice %i', (option) => {
    const shelf = new SaveShelf('after-mission-6'), v = shelf.visit(), life = streetLife(v);
    take(life, pie, turn(life, pie, 0)!, 0, 0);
    expect(take(life, pie, turn(life, pie, 0)!, 0, 0)).toMatchObject({ changed: false, reply: 'The upper rope is cut.' });
    v.keep();
    const v2 = shelf.visit(), second = streetLife(v2);
    expect(turn(second, pie, 900)?.at).toBe('stairs');
    take(second, pie, turn(second, pie, 900)!, 1, 900);
    expect(second.read(pie.id)).toMatchObject({ step: 'meal', load: 'pie', who: 'porter' });
    const offer = turn(second, pie, 900)!;
    take(second, pie, offer, option, 900);
    expect(take(second, pie, offer, 1 - option, 900)).toBeNull();
    expect(turn(second, pie, 900)).toBeNull();
    v2.keep();
    const v3 = shelf.visit(), third = streetLife(v3);
    const paid: string[] = [];
    expect(settle(third, pie, (kind) => paid.push(kind))).toBe(true);
    v3.keep();
    const fourth = streetLife(shelf.visit());
    expect(settle(fourth, pie, (kind) => paid.push(kind))).toBe(false);
    expect(fourth.read(pie.id)?.choice).toBe(option ? 'whole' : 'halves');
    expect(paid).toEqual(['side']);
    expect(turn(fourth, pie, 50000)).toBeNull();
  });

  test('follow-up work has no start until the first choice is made. Repeats have a new shift and ticket', () => {
    const v = new SaveShelf().visit(), life = streetLife(v);
    const job: Work = { ...pie, kind: 'job', id: 'job/test/pie', requires: pie.id, again: 600 };
    expect(turn(life, job, 0)).toBeNull();
    const serve = (w: Work, now = 0) => {
      const t = turn(life, w, now)!;
      take(life, w, t, 0, now);
      take(life, w, turn(life, w, now)!, 1, now);
      take(life, w, turn(life, w, now)!, 0, now);
      return t;
    };
    serve(pie);
    const first = serve(job);
    expect(turn(life, job, 600)).toBeNull();
    settle(life, job, () => {});
    expect(turn(life, job, 599)).toBeNull();
    v.city.tick(600);
    expect(turn(life, job, 600)?.occurrence).toBe(2);
    expect(take(life, job, first, 0, 600)).toBeNull();
    serve(job, 600);
    expect(life.read(job.id)).toMatchObject({ result: 'won', occurrence: 2, pending: 'repeat' });
    expect(life.read(pie.id)?.occurrence).toBe(1);
  });
});
