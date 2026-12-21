// node tools/capture/compare-turns.mjs <before.jsonl> <after.jsonl>
// Only compare like views. The fast survey alone does not hold the spring,
// so a pair of independent runs at the same seed won't meet this test.
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { pathToFileURL } from 'node:url';
import { BAND } from './grey.mjs';

const name = x => x.tag;
function load(file) {
  const rows = readFileSync(file, 'utf8').trim().split('\n').map(line => JSON.parse(line));
  if (new Set(rows.map(name)).size !== rows.length) throw Error('Repeated views in ' + file);
  return rows;
}

export function compare(before, after) {
  const index = new Map(before.map(row => [row.tag, row]));
  if (!before.length || before.length !== after.length || index.size !== before.length)
    throw Error('Need equally many distinct views from both builds.');
  for (const row of after) {
    const old = index.get(row.tag);
    if (!old || !isDeepStrictEqual(row.site, old.site) || !isDeepStrictEqual(row.feet, old.feet) ||
        !isDeepStrictEqual(row.view.eye, old.view.eye) || !isDeepStrictEqual(row.view.look, old.view.look) ||
        row.view.fov !== old.view.fov || row.view.shown !== old.view.shown ||
        row.light.w !== old.light.w || row.light.h !== old.light.h)
      throw Error('Unmatched lens at ' + row.tag + '. Replay a single source survey on both builds.');
    index.delete(row.tag);
  }
  const report = list => {
    const count = f => list.filter(x => f(x.light)).length;
    return {
      views: list.length,
      inRange: count(x => x.ok),
      dim: count(x => x.mean < BAND.mean[0]), bright: count(x => x.mean > BAND.mean[1]),
      tooFewShadows: count(x => x.dark < BAND.dark[0]), tooManyShadows: count(x => x.dark > BAND.dark[1]),
      embedded: list.filter(x => x.view.inside).map(name),
    };
  };
  const baseline = new Map(before.map(x => [x.tag, x.light.ok]));
  const all = list => ({
    before: report(before.filter(list)), after: report(after.filter(list)),
    improved: after.filter(x => list(x) && x.light.ok && !baseline.get(x.tag)).map(name),
    regressed: after.filter(x => list(x) && !x.light.ok && baseline.get(x.tag)).map(name),
  });
  const districts = [...new Set(before.map(x => x.site.district))];
  return {
    total: all(() => true),
    horizontal: all(x => x.heading !== 'up' && x.heading !== 'down'),
    districts: Object.fromEntries(districts.map(id => [id, all(x => x.site.district === id)])),
    outside: after.filter(x => !x.light.ok).map(({tag, light}) => ({tag, mean:light.mean, dark:light.dark})),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , before, after] = process.argv;
  if (!before || !after) throw Error('Expected two results-*.jsonl files');
  console.log(JSON.stringify(compare(load(before), load(after)), null, 2));
}
