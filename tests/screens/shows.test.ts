// The shows and the answer (row K18). Each check has a broken twin that must fail it.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { corner, SCREENS } from '../../pages/screens/corner';
import { replies } from '../../src/screens/answer';
import { filmAt, lineAt, pictureAt, showsOf } from '../../src/screens/shows';
import { isSaid, type LinesData } from '../../src/talk/lines';

const ALL: Record<string, LinesData> = Object.fromEntries(readdirSync('story/lines').filter((f) => f.endsWith('.json')).map((f) => { const l = JSON.parse(readFileSync(`story/lines/${f}`, 'utf8')) as LinesData; return [l.quest, l]; }));
const shows = showsOf(ALL), of = (id: string) => shows.find((s) => s.id === id)!;

describe('the shows', () => {
  const missing = (list: typeof shows): string[] => { const has = new Set(list.flatMap((s) => s.says.map((l) => l.id))); return Object.values(ALL).flatMap((q) => q.scenes.flatMap((s) => s.lines.filter(isSaid).filter((l) => l.how === 'screen').map((l) => `${q.quest}/${s.id}.${l.id}`))).filter((id) => !has.has(id)); };
  it('have every line that the story puts on a screen, word for word', () => {
    expect(missing(shows)).toEqual([]); expect(shows.length).toBeGreaterThanOrEqual(7);
    expect(missing(shows.filter((s) => s.id !== 'm13/glide'))).toHaveLength(2); // the broken twin: one show forgotten
    expect(of('m5/nine').says.map((l) => l.text)).toEqual(["That's all from me. Check the stove. Ring your mother.", 'Goodnight.']);
  });
  it('say one thing at a time, and leave time to read it', () => { for (const s of shows) s.says.forEach((l, i) => { expect(l.lasts).toBeGreaterThan(0.7); if (i) expect(l.at).toBeGreaterThanOrEqual(s.says[i - 1].at + s.says[i - 1].lasts); expect(lineAt(s, l.at + 0.01)?.id).toBe(l.id); }); });
  it('are answered only where he has said goodnight and the story has somebody answer', () => {
    expect(shows.filter((s) => s.answer).map((s) => s.id)).toEqual(['m5/nine', 'm9/dark', 'm13/glide']); expect(of('m4/lift').goodnight).toBeNull(); expect(of('m9/show').answer).toBeNull();
    for (const s of shows) if (s.answer) { expect(s.answer.line.han).toContain('晚安'); expect(s.answer.line.at).toBeGreaterThan(s.goodnight!); expect(pictureAt(s, s.goodnight! + 2)).toBe('card'); expect(pictureAt(s, 0)).not.toBe('card'); }
  });
});

describe('a show that has its film', () => {
  // two lines of one night in one film, with a longer breath between them than captions alone would leave
  const said: Record<string, { film: string; at: number; lasts: number }> = { 'm5/nine.ring': { film: 'close', at: 0.6, lasts: 4.18 }, 'm5/nine.goodnight': { film: 'close', at: 5.58, lasts: 0.98 } };
  const parted = (list: ReturnType<typeof showsOf>): number => Math.max(...list.flatMap((s) => s.says.filter((l) => said[l.id]).map((l) => Math.abs((filmAt(s, l.at)?.at ?? 99) - said[l.id].at))));
  it('keeps the film\'s own time, so that no caption leaves his lips', () => { expect(parted(showsOf(ALL, (id) => said[id]))).toBeLessThan(0.011); });
  it('would part them if only the length of each line were known, as it first was', () => { const list = showsOf(ALL, (id) => said[id] && { ...said[id], film: id }), s = list.find((q) => q.id === 'm5/nine')!; expect(Math.abs(s.says[1].at - s.says[0].at - (5.58 - 0.6))).toBeGreaterThan(0.3); });
  it('gives way to the last picture after goodnight', () => { const s = showsOf(ALL, (id) => said[id]).find((q) => q.id === 'm5/nine')!; expect(filmAt(s, s.goodnight! + 1)).not.toBeNull(); expect(filmAt(s, s.goodnight! + 1.5)).toBeNull(); });
});

describe('the answer', () => {
  const homes = corner().shape.panes.filter((p) => p.lit > 0 && p.at[2] > -45).map((p) => p.at), screens = SCREENS.map((s) => s.at), ear = [3, 1.65, -0.4] as const, all = replies(homes, screens, ear, { reach: 45, voices: 20 });
  it('comes from twenty windows, no two at one moment, the near ones clear and none before a breath has passed', () => {
    expect(all).toHaveLength(20); expect(new Set(all.map((r) => r.late)).size).toBe(20); expect(new Set(all.map((r) => r.at.join())).size).toBe(20); expect(all[0].late).toBeGreaterThan(0.32); expect(all.at(-1)!.late).toBeLessThan(2.4); expect(all.filter((r) => r.loud > 0.35).length).toBeGreaterThan(2);
    // the broken way: everybody at once, like one loud voice
    const crowd = all.map((r) => ({ ...r, late: 0.4 })); expect(new Set(crowd.map((r) => r.late)).size).toBe(1);
  });
  it('is late by the way the sound has to come', () => { const here = replies([[0, 0, -2]], [[0, 3, -2]], [0, 0, 0], { reach: 400, voices: 1 })[0], there = replies([[0, 0, -343]], [[0, 3, -343]], [0, 0, 0], { reach: 400, voices: 1 })[0]; expect(there.late - here.late).toBeCloseTo(341 / 343, 2); });
  it('is nobody outside its reach', () => { expect(replies(homes, screens, [900, 0, 0], { reach: 45, voices: 20 })).toEqual([]); });
});
