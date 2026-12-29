import { expect, it, vi } from 'vitest';
import type { Carrier } from '../../src/kit/carry';
import type { Act, Page } from '../../src/menu/data';
import { M } from '../../src/metrics';
import { Mmo } from '../../src/mmo/state';
import type { Ground } from '../../src/zone/grounds';
import { Haul } from '../../src/zone/haul';
import { type Base, Open } from '../../src/zone/open';
import sparring from '../../src/zone/open/sparring';
import book from '../../src/zone/parts/sparring';
import { SaveShelf } from './saves/shelf';
import { floors, mat } from './sparring-floor';

const cotton = floors.find(f => f.q.id === 'tongue-court-cotton')!;
const { q } = cotton;

async function gym(shelf = new SaveShelf(), place = cotton.district) {
  const r = await mat(cotton), hero = r.hero as Carrier, { fight } = r;
  const visit = shelf.visit(), haul = new Haul(visit, visit.quests.book.get('m1')!);
  haul.free = true;
  haul.joins(fight);
  let menu: Page | undefined;
  const mmo = new Mmo();
  const base = {
    place, visit, mmo, fight, haul, clock: visit.city.clock,
    game: { hero, fight, cam: { ...r.look, cut() {} }, marks: {}, hand: r.hand, sound() {} },
    menu(make: (shut: () => void) => Page) { menu = make(() => { menu = undefined; }); },
    soon() { visit.keep(); },
  } as unknown as Base;
  const open = await Open.begin(base, [sparring]);
  const heard = fight.heard;
  function tick() {
    r.tick();
    open.tick(M.tick);
  }
  function row(text: string) {
    const act = menu?.rows().find((a): a is Act => 'act' in a && a.act === text);
    expect(act, menu?.title ?? 'no menu').toBeDefined();
    return act!.do;
  }
  function use(text = 'Spar with Ah Lun') {
    const hint = open.playing.use?.();
    expect(hint?.word).toBe(text);
    hint!.press();
  }
  function finish(parry: boolean) {
    let last = -1;
    for (let i = 0; i < 22 / M.tick && !menu; i++) {
      const f = fight.foes[0], t = f?.act?.tell;
      if (f) r.look.yaw = Math.atan2(hero.pos.x - f.pos.x, hero.pos.z - f.pos.z);
      if (parry && t && !t.struck && t.strikeAt !== last && t.strikeAt - fight.time <= .12) {
        last = t.strikeAt;
        r.hand.tap('parry');
      }
      tick();
    }
    expect(open.broke).toBe(0);
    expect(fight.heard).toBe(heard);
    expect(fight.foes).toHaveLength(0);
    return menu?.title;
  }
  function close() { open.end(); haul.ends(); fight.phys.world.free(); }
  tick();
  return { r, fight, hero, visit, shelf, open, mmo, row, use, finish, tick, heard, close, page: () => menu };
}

it('declines and retries in Open, saves only completed scores, pays nothing and separates heroes', async () => {
  const g = await gym();
  const { r, visit, shelf, page, row, use, finish, fight } = g;
  try {
    const { coins } = visit.earner.person, xp = visit.earner.total, inventory = JSON.stringify(visit.gear);
    const rooms = visit.file.mine.get(book).rooms;
    const marks = () => g.mmo.marks.filter(m => m.id === 'spar/' + q.id);
    expect(marks()).toMatchObject([{ done: false, over: null }]);
    use(); const stale = row('Start sparring');
    page()!.back!(); stale();
    expect(fight.foes).toHaveLength(0);
    expect(rooms).toEqual({});
    r.fighter.hp = 1;
    use(); const start = row('Start sparring');
    start(); start();
    expect(fight.foes).toHaveLength(1);
    expect(fight.heard).toBe(g.heard + 1);
    expect(finish(false)).toContain('0–3');
    expect(r.fighter.hp).toBe(1);
    expect(page()!.rows()).toContainEqual(expect.objectContaining({ note: 'Slower swings this time' }));
    expect(page()!.rows().some(a => 'act' in a && a.act === 'Clean round')).toBe(false);
    row('Spar again')();
    expect(finish(true)).toContain('Won 3–0');
    expect(marks()).toMatchObject([{ done: true }]);
    expect(rooms[q.id]).toMatchObject({ wins: 1, losses: 1 });
    const best = rooms[q.id].best!;
    expect(best).toBeGreaterThan(0);
    row('Clean round')();
    expect(finish(false)).toContain('0–1');
    row('Clean round')();
    expect(finish(true)).toContain('Won 3–0');
    expect(rooms[q.id]).toMatchObject({ wins: 2, losses: 2, best });
    expect(rooms[q.id].clean).toBeLessThan(best);
    expect(r.fighter.hp).toBe(1);
    expect(r.of('kill')).toHaveLength(0);
    expect([visit.earner.person.coins, visit.earner.total, JSON.stringify(visit.gear)]).toEqual([coins, xp, inventory]);
    row('Spar again')();
    visit.keep();
    const copy = shelf.copy();
    expect(copy.visit().file.mine.get(book).rooms).toEqual(rooms);
    expect(copy.visit('2').file.mine.get(book).rooms).toEqual({});
    g.open.end();
    expect(fight.heard).toBe(g.heard);
    expect(fight.foes).toHaveLength(0);
  } finally { g.close(); }
});

it('releases an active round exactly once after manual exit, physical exit, retirement or an outside threat', async () => {
  const g = await gym();
  const { open, visit, use, row, fight, tick, heard, hero, r } = g;
  try {
    for (let i = 0; i < 18; i++) {
      use(); row('Start sparring')(); tick();
      expect(fight.heard).toBe(heard + 1);
      use('End spar'); tick(); tick();
      expect(fight.heard).toBe(heard);
      expect(fight.foes).toHaveLength(0);
      expect(open.calm).toBe(true);
    }
    use(); row('Start sparring')();
    const outsider = fight.spawn('cleaver_boy', 1, { ...q.at, z: q.at.z - 2 });
    outsider.wake(); tick();
    expect(fight.foes).toEqual([outsider]);
    expect(open.playing.use?.()).toBeNull();
    fight.remove(outsider);
    use(); row('Start sparring')(); tick();
    const hp = r.fighter.hp;
    expect(r.fighter.scathe('steam', .1, { x: 1, y: 0, z: 0 }, 0)).toBe(true);
    expect(r.fighter.hp).toBeLessThan(hp);
    hero.teleport(q.door, 0); tick();
    expect(fight.heard).toBe(heard);
    expect(fight.foes).toHaveLength(0);
    expect(open.playing.use?.()).toBeNull();
    expect(visit.file.mine.get(book).rooms).toEqual({});
    expect(open.broke).toBe(0);
  } finally { g.close(); }
});

it('cannot start while carrying, from a stale invitation, or after leaving the district', async () => {
  const g = await gym();
  try {
    g.hero.take({ id: 'passenger', kilos: 11, how: 'arm' });
    g.use();
    expect(g.page()).toBeUndefined();
    g.hero.empty();
    g.use();
    const start = g.row('Start sparring');
    g.open.end();
    start();
    expect(g.fight.foes).toHaveLength(0);
    expect(g.fight.heard).toBe(g.heard);
  } finally { g.close(); }
});

it('streams a floor in beside its owner and retires it during a pending invitation and on re-entry', async () => {
  const g = await gym(new SaveShelf(), 'city');
  const { open, mmo, tick, fight, heard } = g;
  const street: Ground = { id: cotton.district, name: 'Tongue Court', camps: [], jobs: [], rares: [], levels: [1, 3] };
  const pins = () => mmo.marks.filter(m => m.id.endsWith('spar/' + q.id));
  const arrived = async () => {
    open.enters(null, [street]);
    tick();
    await vi.waitFor(() => { tick(); expect(pins()).toHaveLength(1); });
    open.enters(street, [street]); tick();
    expect(pins()).toHaveLength(1);
    expect(fight.heard).toBe(heard);
  };
  try {
    // Leave in the same turn in which Open requested the lazy site module.
    open.enters(street); tick(); open.enters(null); tick();
    expect(pins()).toHaveLength(0);
    await arrived();
    g.use();
    const stale = g.row('Start sparring');
    open.enters(null); tick(); stale();
    expect(pins()).toHaveLength(0);
    expect(fight.foes).toHaveLength(0);
    await arrived();
    g.use(); g.row('Start sparring')(); tick();
    expect(fight.heard).toBe(heard + 1);
    expect(pins()).toHaveLength(0);
    open.enters(null);
    g.use('End spar'); tick(); tick();
    expect(fight.heard).toBe(heard);
    expect(fight.foes).toHaveLength(0);
    expect(pins()).toHaveLength(0);
    await arrived();
    expect(open.broke).toBe(0);
    expect(g.visit.file.mine.get(book).rooms).toEqual({});
  } finally { g.close(); }
});

it('keeps future street records, discarding malformed times and impossible totals', () => {
  expect(book.read({ rooms: {
    'future-street-hall': { wins: 2, best: 47, losses: -1, clean: NaN },
    'bad-room': { wins: Infinity, losses: '1', best: 5 },
    'lost-only': { losses: 3, clean: 2, best: 11 },
    'constructor': { wins: 10 },
  } })).toEqual({ rooms: {
    'future-street-hall': { wins: 2, losses: 0, best: 47 },
    'lost-only': { wins: 0, losses: 3 },
  } });
});
