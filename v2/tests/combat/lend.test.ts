// Bodies are lent by need: whoever is in the fight first, then whoever is nearest; and one is taken from somebody only
// where nobody sees it go.
import { expect, it } from 'vitest';
import { Lending, type Asker, type Lent } from '../../src/combat/lend';

type Foe = { kind: { id: string }; pos: { x: number; y: number; z: number }; awake: boolean; st: string; name: string };
type Body = Lent<Foe> & { n: number };
const foe = (name: string, x: number, awake = false, kind = 'cleaver_boy'): Foe => ({ name, kind: { id: kind }, pos: { x, y: 0, z: 0 }, awake, st: awake ? 'fight' : 'idle' });
const setup = (cleavers: number, shooters = 0) => {
  const all: Body[] = [...Array.from({ length: cleavers }, (_v, n) => ({ kind: 'cleaver_boy', foe: null, lain: -1, n })), ...Array.from({ length: shooters }, (_v, n) => ({ kind: 'toll_shooter', foe: null, lain: -1, n }))];
  const moved: string[] = [];
  const hands = { give: (b: Body, f: Foe) => { b.foe = f; b.lain = -1; moved.push(`give ${f.name}`); }, free: (b: Body) => { moved.push(`free ${b.foe?.name}`); b.foe = null; b.lain = -1; }, lie: (b: Body) => { b.lain = 0; } };
  const l = new Lending<Foe, Body>(() => all), HERO = { x: 0, y: 0, z: 0 };
  return { all, l, moved, go: (foes: Foe[], seen: (p: Asker['pos']) => boolean = () => false, hero = HERO) => l.assign(foes, hero, seen, hands) };
};

it('with bodies for all, everybody has one, and keeps the same one', () => {
  const { l, go, moved } = setup(3), foes = [foe('a', 50), foe('b', 10), foe('c', 70)];
  go(foes);
  const had = foes.map((f) => l.of(f));
  expect(had.every(Boolean)).toBe(true);
  expect(new Set(had).size).toBe(3);
  for (let i = 0; i < 10; i++) go(foes);
  expect(foes.map((f) => l.of(f))).toEqual(had);
  expect(moved.length).toBe(3);
});

it('with too few, whoever is awake comes first, then whoever is nearest', () => {
  const { l, go } = setup(2), far = foe('far awake', 60, true), near = foe('near asleep', 8), mid = foe('mid asleep', 25), back = foe('back asleep', 40);
  go([back, mid, near, far]);
  expect(l.of(far)).not.toBeNull();
  expect(l.of(near)).not.toBeNull();
  expect(l.of(mid)).toBeNull();
  expect(l.of(back)).toBeNull();
});

it('the yard that is fought takes the bodies of the yard round the corner, which had them first', () => {
  const { l, go } = setup(2), corner = [foe('c1', 40), foe('c2', 42)], yard = [foe('y1', 55), foe('y2', 57)];
  go([...corner, ...yard]);
  expect(corner.every((f) => l.of(f))).toBe(true);
  // the hero walks into the yard: its two wake
  for (const f of yard) { f.awake = true; f.st = 'fight'; }
  go([...corner, ...yard], () => false, { x: 56, y: 0, z: 0 });
  expect(yard.every((f) => l.of(f))).toBe(true);
  expect(corner.some((f) => l.of(f))).toBe(false);
});

it('a body is not taken from somebody who is on the screen: he keeps it until he is out of sight', () => {
  const { l, go } = setup(1), giver = foe('giver', 40), asker = foe('asker', 20);
  go([giver]);
  expect(l.of(giver)).not.toBeNull();
  go([giver, asker], () => true);
  expect(l.of(giver)).not.toBeNull();
  expect(l.of(asker)).toBeNull();
  go([giver, asker], () => false);
  expect(l.of(giver)).toBeNull();
  expect(l.of(asker)).not.toBeNull();
});

it('somebody killed lies with his body; a foe in the fight who has none may have it, a sleeper far off may not', () => {
  const { all, l, go } = setup(1), dead = foe('dead', 5, true);
  go([dead]);
  dead.st = 'dead';
  go([]);
  expect(all[0].lain).toBe(0);
  expect(all[0].foe).toBe(dead);
  const sleeper = foe('sleeper', 50);
  go([sleeper], () => true);
  expect(l.of(sleeper)).toBeNull();
  const awake = foe('awake', 50, true);
  go([sleeper, awake], () => true);
  expect(l.of(awake)).not.toBeNull();
  expect(all[0].lain).toBe(-1);
});

it('a foe the fight lets go who was not killed gives his body back at once, and kinds never share', () => {
  const { all, l, go } = setup(1, 1), c = foe('c', 10), s = foe('s', 12, false, 'toll_shooter'), s2 = foe('s2', 14, false, 'toll_shooter');
  go([c, s, s2]);
  expect(l.of(c)?.kind).toBe('cleaver_boy');
  expect(l.of(s)?.kind).toBe('toll_shooter');
  expect(l.of(s2)).toBeNull();
  go([s, s2]);
  expect(all[0].foe).toBeNull();
  expect(l.of(s2)).toBeNull();
});
