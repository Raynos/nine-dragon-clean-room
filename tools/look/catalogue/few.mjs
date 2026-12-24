// The few things one place needs out of many lists, in one small file: src/look/catalogue/few/<place>.bin, and where each lies in it in few.json. The square he begins on needs one shrine of one list
// and one bunk of another, and fetched both lists whole for them. The shapes are copied byte for byte; the pages of pictures stay the lists' own. Whoever opens a list says what he needs of it,
// `openFinds('street-shrine')`: if one place's file has all of that, the list itself is not fetched (catalogue.ts, opener).
//
//   node tools/look/catalogue/few.mjs                                             cuts every place's file anew, after a list was made again (tests/look/few.test.ts says when)
//   node tools/look/catalogue/few.mjs square finds:street-shrine new-tower:bunk …     that place's file has these, and nothing else
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const at = new URL('../../../src/look/catalogue/', import.meta.url), read = (name) => JSON.parse(readFileSync(new URL(name, at), 'utf8'));
const few = existsSync(new URL('few.json', at)) ? read('few.json') : {}, [only, ...words] = process.argv.slice(2);
const wants = Object.fromEntries(Object.entries(few).map(([place, lists]) => [place, Object.entries(lists).flatMap(([list, things]) => Object.keys(things).map((name) => `${list}:${name}`))])); if (only) wants[only] = [...new Set(words)];
mkdirSync(new URL('few/', at), { recursive: true });
for (const [place, want] of Object.entries(wants)) {
  const parts = [], lists = {}; let end = 0;
  const takes = (bin, [offset, bytes]) => { const more = (4 - bytes % 4) % 4, here = end; parts.push(bin.subarray(offset, offset + bytes), Buffer.alloc(more)); end += bytes + more; return [here, bytes]; };
  for (const list of [...new Set(want.map((w) => w.split(':')[0]))].sort()) {
    const { props } = read(`${list}.json`), bin = readFileSync(new URL(`${list}.bin`, at)); lists[list] = {};
    for (const name of want.filter((w) => w.startsWith(`${list}:`)).map((w) => w.split(':')[1]).sort()) {
      if (!props[name]) throw new Error(`${list} has no ${name}`);
      lists[list][name] = props[name].near.map((l) => ({ v: takes(bin, l.v), i: takes(bin, l.i) }));
    }
  }
  few[place] = lists; writeFileSync(new URL(`few/${place}.bin`, at), Buffer.concat(parts)); console.log(`${place}: ${want.length} things of ${Object.keys(lists).length} lists, ${(end / 1024).toFixed(0)} KB`);
}
writeFileSync(new URL('few.json', at), JSON.stringify(few));
