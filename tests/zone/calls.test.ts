// The gangs' calls: whose throat, seldom, and never over a line of the story.
import { expect, it, vi } from 'vitest';
import { GANG } from '../../src/hero/gang';
import { CALLS, callOf, THROATS, throatOf, type Call } from '../../src/zone/aside/gangs';
import part from '../../src/zone/open/calls';

const asked = vi.hoisted(() => [] as string[]);
vi.mock('../../src/talk/clips', () => ({ takesOf: (id: string) => { asked.push(id); return []; } }));

it('gives each body of the gangs a throat of its age, size and sex', () => {
  expect(throatOf(GANG.runner[0]!.params, 1)).toBe('lad'); expect(throatOf(GANG.lookout[0]!.params, 1)).toBe('woman'); expect(throatOf(GANG.red_pole[0]!.params, 1)).toBe('giant'); expect(throatOf(GANG.lantern_smoker[0]!.params, 1)).toBe('old');
  expect(new Set([0, 1, 2, 3].map((n) => throatOf(GANG.cleaver_boy[0]!.params, n))).size).toBe(4);
});
it('has a voice for every call, or none at all', () => {
  const said = Object.values(import.meta.glob<Record<string, string>>('../../story/voices/gangs/said.json', { eager: true, import: 'default' }))[0]; if (!said) return;
  for (const t of THROATS) for (const c of Object.keys(CALLS) as Call[]) for (const [n, text] of CALLS[c].entries()) expect(said[callOf(t, c, n)], callOf(t, c, n)).toBe(text);
});
it('calls once and then rests, and not while somebody of the story speaks', async () => {
  vi.spyOn(Math, 'random').mockReturnValue(0); let hears = (_e: object): void => {}; const foe = { id: 0, den: 'd', alive: true, awake: true, kind: { id: 'cleaver_boy' }, rank: 'common', pos: { x: 3, y: 0, z: 0 } }, game = { saying: 'm2/a.b' as string | null, line: null, hero: { pos: { x: 0, y: 0, z: 0 } } };
  const run = part.begin({ audio: { into: () => ({ ctx: {}, to: {} }) }, game, fight: { foes: [foe], fighter: { maxHp: 100 }, on: (f: (e: object) => void) => { hears = f; return () => {}; } } } as never)!;
  hears({ type: 'wake', den: 'd' }); await new Promise((r) => { setTimeout(r, 50); }); expect(asked).toEqual([]);
  run.tick!(.1); await vi.waitFor(() => { expect(asked, 'the list, and no call').toEqual([callOf('hard', 'sees', 0)]); }, 20000); asked.length = 0;
  game.saying = null; hears({ type: 'wake', den: 'd' }); hears({ type: 'called', foe }); await vi.waitFor(() => { expect(asked.length).toBe(1); }, 20000); expect(asked[0]).toMatch(/^gangs\/hard\.sees-/);
  run.tick!(3); hears({ type: 'called', foe }); run.tick!(1); hears({ type: 'called', foe }); await vi.waitFor(() => { expect(asked.length).toBe(2); }); vi.restoreAllMocks(); run.end?.();
}, 30000);
