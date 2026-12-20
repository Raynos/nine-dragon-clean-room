// The baked mouth tracks, read through the Courier's own face rig: what matters is where the lips end up.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { line, LINES, spoken, type LineId } from '../../src/audio/voices/lines';
import { lengthOf, recorded, takesOf } from '../../src/audio/voices/files';
import { Face } from '../../src/hero/anim/face';
import { MORPHS } from '../../src/hero/head';
import { rng } from '../../src/hero/rng';
import { MOUTH, mouthAt, mouthPose, type MouthTrack } from '../../src/scene/mouth';

const all = (Object.keys(LINES) as LineId[]).filter(recorded).flatMap((id) => Array.from({ length: takesOf(id) }, (_, i) => {
  const take = i + 1, file = new URL(`../../src/audio/voices/tracks/${id}.${take}.json`, import.meta.url);
  return { id, take, track: JSON.parse(readFileSync(file, 'utf8')) as MouthTrack };
}));
const PRESS = MOUTH.indexOf('press') + 1, weight = (f: Face, m: (typeof MORPHS)[number]) => f.weights[MORPHS.indexOf(m)];

/** the rig's lips and jaw all through a clip, at a frame rate */
function play(track: MouthTrack, fps: number) {
  const f = new Face(rng(1)), pose = mouthPose(), out: { t: number; press: number; jaw: number }[] = [];
  for (let t = -0.2; t < track.length + 0.3; t += 1 / fps) { f.update(1 / fps, mouthAt(track, t, pose), 0, 0, 0); out.push({ t, press: weight(f, 'press'), jaw: f.jaw / 0.3 }); }
  return out;
}

describe('mouth tracks', () => {
  it.each(all)('$id take $take is in order, whole and small', ({ id, take, track }) => {
    if (line(id).breaks) expect(lengthOf(id, take)).toBeLessThan(track.length); else expect(track.length).toBeCloseTo(lengthOf(id, take), 3);
    track.keys.forEach((k, i) => {
      expect(k.length).toBe(MOUTH.length + 1);
      expect(k[0]).toBeGreaterThanOrEqual(i ? track.keys[i - 1][0] : 0);
      for (const v of k.slice(1)) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(100); }
    });
    // (a Chinese word is one to four characters: at least a word for every four)
    const text = spoken(line(id).text), han = text.match(/\p{Script=Han}/gu)?.length ?? 0;
    if (line(id).lang === 'en') expect(track.words).toHaveLength(text.match(/[A-Za-z][A-Za-z']*/g)!.length);
    else { expect(track.words.length).toBeGreaterThanOrEqual(han / 4); expect(track.words.length).toBeLessThanOrEqual(han); }
    expect([...track.words]).toEqual([...track.words].sort((a, b) => a - b));
    expect(JSON.stringify(track).length).toBeLessThan(2048);
  });

  it.each([60, 30])('the lips are shut on every M, B and P, at %i frames a second', (fps) => {
    let shut = 0, n = 0;
    for (const { track } of all) {
      const seen = play(track, fps);
      track.keys.forEach((k, i) => {
        if (k[PRESS] < 100) return;
        const end = track.keys[i + 1]?.[0] ?? track.length;
        // at some frame while the sound is made
        const at = seen.filter((s) => s.t >= k[0] - 0.03 && s.t <= end + 0.02);
        n++;
        if (at.some((s) => s.press > 0.75 && s.jaw < 0.12)) shut++;
      });
    }
    expect(n).toBeGreaterThan(10);
    expect(shut / n).toBeGreaterThanOrEqual(fps === 60 ? 1 : 0.9);
  });

  it('opens for a noise that is not a word: the throat cleared, the laugh', () => {
    for (const [id, take, until] of [['yeung.up-there', 1, 0.5], ['ling.tease', 2, 0.9]] as const) {
      const { track } = all.find((a) => a.id === id && a.take === take)!, seen = play(track, 60).filter((s) => s.t > 0 && s.t < until);
      expect(Math.max(...seen.map((s) => s.jaw)), id).toBeGreaterThan(0.3);
    }
    // a laugh comes in bursts: the jaw goes up and down
    const laugh = play(all.find((a) => a.id === 'ling.tease' && a.take === 2)!.track, 60).filter((s) => s.t > 0.1 && s.t < 0.95).map((s) => s.jaw);
    let turns = 0;
    for (let i = 4; i < laugh.length - 4; i++) if (laugh[i] > laugh[i - 4] + 0.03 && laugh[i] > laugh[i + 4] + 0.03 && laugh[i] >= Math.max(...laugh.slice(i - 3, i + 4))) turns++;
    expect(turns).toBeGreaterThanOrEqual(3);
  });

  it('closes in the pauses between the words', () => {
    // the old man stops for half a second and more, twice in each of these takes
    for (const [id, take, a, b] of [['yeung.up-there', 1, 2.8, 3.1], ['yeung.up-there', 1, 4.0, 4.4], ['yeung.stairs', 1, 1.3, 2.1], ['ling.new-here', 1, 1.4, 1.52]] as const) {
      const { track } = all.find((x) => x.id === id && x.take === take)!;
      for (const s of play(track, 60)) if (s.t > a && s.t < b) expect(s.jaw, `${id} at ${s.t.toFixed(2)}`).toBeLessThan(0.1);
    }
  });

  it('is the same at the same time, whatever came before, and at rest outside the clip', () => {
    const { track } = all[0], a = mouthPose(), b = mouthPose();
    mouthAt(track, 4.6, a); mouthAt(track, 0.3, b); mouthAt(track, 4.6, b);
    expect(b).toEqual(a);
    expect(mouthAt(track, track.length + 0.1, a)).toEqual(mouthPose());
    expect(mouthAt(track, -0.2, a)).toEqual(mouthPose());
    expect(mouthAt(null, 1, a)).toEqual(mouthPose());
  });
});
