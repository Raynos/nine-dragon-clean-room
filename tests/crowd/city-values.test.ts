// The light on people has a few numbers that all crowds share. In the open city only its own crowd says them (src/zone/open/people.ts): on 25 December 2026 the Night Market wrote
// the sky's strength for the whole city in every picture, and people on a stair 100 m below changed their look when that district came in.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '../..'), SAYS = 'src/zone/open/people.ts';
const files = ['src/districts', 'src/night', 'src/zone'].flatMap((d) => readdirSync(join(ROOT, d), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts')).map((f) => join(d, f))).map((f) => ({ f, text: readFileSync(join(ROOT, f), 'utf8') }));

it('no district says how strong the sky, the shops or the mirror are for people', () => {
  const says = /\b(?:SKY|SHOPS|OPEN)\.\w+\.value\s*=[^=]|\bmirrored\.value\s*=[^=]/; expect(files.length).toBeGreaterThan(300); expect(says.test(files.find((x) => x.f === SAYS)!.text)).toBe(true);
  expect(files.filter((x) => x.f !== SAYS && says.test(x.text)).map((x) => x.f)).toEqual([]);
});
it('every crowd that is made for the city has the sky by the place', () => {
  const makes = files.filter((x) => /new CrowdView\(/.test(x.text)); expect(makes.map((x) => x.f)).toContain('src/night/people.ts');
  for (const { f, text } of makes) { expect(text.match(/new CrowdView\(/g)!.length, f).toBe((text.match(/inCity\(\(\) => new CrowdView\(/g) ?? []).length); expect(text.match(/\.make\(\)/g)!.length, f).toBe((text.match(/inCity\(\(\) => [\w.]+\.make\(\)\)/g) ?? []).length); }
});
