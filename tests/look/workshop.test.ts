import { expect, it, vi } from 'vitest';
import { Workshop, type Line } from '../../src/look/workshop';

const line = (): Line => ({ making: Promise.resolve() }), turns = async (): Promise<void> => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
/** work that ends when it is told to */
const long = () => { let ends!: () => void, begun = 0; const done = new Promise<void>((r) => { ends = r; }); return { work: () => { begun++; return done; }, ends: () => ends(), begun: () => begun }; };

it('lets the picture go at once if nothing is being made for it', () => { const goes = vi.fn(); new Workshop(line()).shuts(goes); expect(goes).toHaveBeenCalledTimes(1); });
it('ends what is under way before the picture goes, and begins nothing new for that place', async () => {
  const l = line(), street = new Workshop(l), city = new Workshop(l), body = long(), next = long(), theirs = long(), goes = vi.fn();
  void street.does(body.work); void street.does(next.work); void city.does(theirs.work); await turns(); expect([body.begun(), next.begun()]).toEqual([1, 0]);
  street.shuts(goes); await turns(); expect(goes).not.toHaveBeenCalled(); body.ends(); await turns(); expect(goes).toHaveBeenCalledTimes(1); expect([next.begun(), theirs.begun()]).toEqual([0, 1]);
});
it('keeps the picture if he is back before that has ended, and makes for it again', async () => {
  const street = new Workshop(line()), body = long(), goes = vi.fn(), next = long(); void street.does(body.work); await turns(); street.shuts(goes); street.opens(); body.ends(); void street.does(next.work); await turns(); expect(goes).not.toHaveBeenCalled(); expect(next.begun()).toBe(1);
});
it('goes on after work that failed, and lets the picture go then too', async () => {
  const says = vi.spyOn(console, 'warn').mockImplementation(() => undefined), street = new Workshop(line()), goes = vi.fn(), next = long(); let fails!: (e: Error) => void;
  void street.does(() => new Promise((_, no) => { fails = no; })); await turns(); street.shuts(goes); fails(new Error('no')); await turns(); expect(goes).toHaveBeenCalledTimes(1); street.opens(); void street.does(next.work); await turns(); expect(next.begun()).toBe(1); expect(says).toHaveBeenCalledTimes(1); says.mockRestore();
});
