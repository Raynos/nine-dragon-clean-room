// Everybody comes: in each camp of each open district, wherever he stands in it and whatever he looks at, the contract's men come to him and it pays. On the floors felt for the
// city that is out now; nothing stands in the way of his sight here, so he sees more than he ever does in the game. Whoever comes is beaten at once: this is not about the fight.
import { appendFileSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { DUE } from '../../src/foes/dens';
import { Mmo } from '../../src/mmo/state';
import { Ways } from '../../src/ways/bundle';
import { TileNav } from '../../src/ways/nav';
import { CARDS, settle } from '../../src/zone/city/district';
import { eliteOf, Grounds, type Ground } from '../../src/zone/grounds';
import { Haul } from '../../src/zone/haul';
import jobsPart from '../../src/zone/parts/jobs';
import { City, Visit } from '../../src/zone/visit';
import { ring } from '../combat/ring';

beforeAll(() => { vi.spyOn(console, 'warn').mockImplementation(() => undefined); }); afterAll(() => { vi.restoreAllMocks(); });
// (those that open only after a mission as well: a gang of Riverside slept through all of this, for only what is open from the start was looked at)
settle(() => true);
const { city } = JSON.parse(readFileSync('pages/city/now.json', 'utf8')) as { city: string };
const ways = new Ways(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/ways/${city}.ways`))).buffer), nav = new TileNav();
for (const id of ways.ids) { const t = ways.tile(id); if (t) nav.put(id, t); }
const zones = import.meta.glob<{ zone?: Ground; zoneNow?: () => Ground }>('../../src/districts/*/zone.ts'), open = CARDS.filter((c) => c.open && `../../src/districts/${c.id}/zone.ts` in zones);
/** The least level anybody has who comes there: a finished mission leaves him its own (src/zone/haul.ts), and before the one in `known` of its chart nothing names the district. Lower down
 *  his gangs come without their leader (grounds.ts, EASY), so a contract on a leader would never pay */
const sheets = import.meta.glob<{ known?: Readonly<Record<string, string | true>> }>('../../src/districts/*/chart.json', { eager: true, import: 'default' }), { book } = new Visit(new City(null), null).quests;
const least = (id: string): number => { const all = Object.values(sheets[`../../src/districts/${CARDS.find((c) => c.id === id)?.partOf ?? id}/chart.json`]?.known ?? {}); /* (a district's second street is known with the district) */ return all.length ? Math.min(...all.map((m) => (m === true ? 1 : book.get(m)!.level))) : 1; };
const levelsOf = (id: string): number[] => process.env.LEVELS?.split(',').map(Number) ?? [...new Set([least(id), least(id) + 1, 8])];
/** Known, and being mended: district ids, with the reason and the row. This list only gets shorter: as long as a district stands here although it is right, its test is red */
const KNOWN: readonly string[] = [];
for (const card of open) (KNOWN.includes(card.id) ? test.fails : test)(`${card.id}: everybody comes, and the contract pays`, async () => {
  const made = await zones[`../../src/districts/${card.id}/zone.ts`]!(), zone = (made.zone ?? made.zoneNow?.())!, faults: string[] = []; let seen = 0; const r = await ring({ level: 8, nav }), { fight } = r;
  for (const c of zone.camps) for (const job of zone.jobs) {
    if (job.work || job.deed || job.in || !c.bands.some((b) => b.some((f) => job.counts({ den: c.id, rank: eliteOf(f) ? 'elite' : 'common' } as never)))) continue;
    const { min, max } = c.box, mid = { x: (min.x + max.x) / 2, y: c.mark.y, z: (min.z + max.z) / 2 }, places: [string, Vec][] = [['its middle', mid], ...([[min.x + 1, min.z + 1], [min.x + 1, max.z - 1], [max.x - 1, min.z + 1], [max.x - 1, max.z - 1]] as const).map(([x, z], i): [string, Vec] => [`corner ${i + 1}`, { x, y: c.mark.y, z }])];
    for (const level of levelsOf(card.id)) { if (level < 2 && (c.hard || c.roof)) continue; /* (not for whoever has just begun: grounds.ts, choices) */
      for (const [name, p] of places) {
        const at = c.roof ? p : nav.nearest(p, 2.5); if (!at) continue; const who = `${job.id}, ${c.name}, level ${level}, ${name}`;
        const visit = new Visit(new City(null), null), haul = new Haul(visit, visit.quests.book.get('m1')!); Object.assign(visit.earner.person, { level, told: level }); Object.assign(haul, { shown: level }); fight.fighter.level = level;
        const save = visit.file.hero.get(jobsPart); save.on[zone.keeps ?? zone.id] = { id: job.id, have: 0 }; Object.assign(r.hero.pos, at); const g = new Grounds({ ...zone, camps: [c], rares: [], jobs: [job] }, fight, visit, haul, new Mmo());
        let since = 0, slow = 0, close = Infinity; const paid = (): boolean => job.id in save.paid;
        r.run(130, () => {
          Object.assign(r.hero.pos, at); r.fighter.hp = r.fighter.maxHp; const men = fight.foes.filter((f) => f.den === c.id && f.alive), back = visit.city.campBack(c.id, c.respawn);
          for (const f of men) { close = Math.min(close, save.bands[c.id] ? Math.hypot(f.pos.x - at.x, f.pos.z - at.z) : Infinity); f.hit({ amount: 99999, poise: 0, knock: 0, heavy: true, dx: 0, dz: -1 } as never); }
          since = men.length || back > 0 ? 0 : since + 1 / 60; slow = Math.max(slow, since); visit.city.tick(back > 1 ? 1 : 1 / 60); g.tick(1 / 60); return paid() || since > DUE + 3;
        });
        if (!paid()) faults.push(`${who}: ${save.on[zone.keeps ?? zone.id]?.have} of ${job.of}`); else if (close < 2.5) faults.push(`${who}: one comes out of the air ${close.toFixed(1)} m from him`);
        seen++; if (process.env.SAYS) appendFileSync(process.env.SAYS, `${who}: ${slow.toFixed(1)} s, ${close.toFixed(1)} m\n`); g.end(); for (const f of [...fight.foes]) fight.remove(f);
      }
    }
  }
  expect(faults).toEqual([]); if (zone.camps.length) expect(seen, 'a camp with a contract, and a floor in it').toBeGreaterThan(0);
}, 120_000);
