// What the map of the whole city knows of the game: who is open, where he is, where the main quest goes on, and the travel stops. A stop is found by
// walking up to it; from then on he comes back to it from any other stop, chosen on the map. Where stops are stands on the districts' cards (`stops`),
// and for the free places of their own on the chart of the district they lie in (`within`): no place is named here.
import { besideOf, postAt } from '../city/stop-post';
import { endStop, travelStop } from '../../look/things/stop';
import type { City, Stop } from '../../mmo/state';
import type { Mark } from '../../../pages/one/types';
import stopsPart from '../parts/stops';
import type { Part } from '../open';

/** m from a stop: so near he has found it, and is at it. And the height of the start square's floor in the city */
const NEAR = 4, START = 250;

interface Known extends Stop { /** where he comes out; null: in a place of its own that he is not in */ mark: Mark | null; /** its post stands at his left hand */ left?: boolean; /** the free place it is in: 'city', or one of its own */ place: string; spot: string }
export default {
  id: 'city-chart',
  async begin(o) {
    // (a district's own parts run beside the city's: this is the city's)
    if (o.inside) return;
    const [{ CARDS }, { spot }, { comesTo }, { SHEETS, districtOf, floorAt, middle }] = await Promise.all([import('../city/district'), import('../city/marks'), import('../city/now'), import('../../mmo/hud/city-map')]);
    const { mmo, visit, game, fight, ground } = o, kept = visit.file.hero.get(stopsPart), inCity = o.place === 'city', { hero } = game, whole = (id: string): string => { const c = CARDS.find((q) => q.id === id); return c?.partOf ?? id; };
    const known: Known[] = [
      ...CARDS.filter((c) => c.open).flatMap((c) => Object.entries(c.stops ?? {}).flatMap(([name, sign]) => { const mark = c.spots[name]; return mark ? [{ id: `${c.id}/${name}`, name: sign, district: whole(c.id), at: { x: mark.at.x, z: mark.at.z }, found: false, mark, place: 'city', spot: `${c.id}/${name}` }] : []; })),
      ...Object.entries(SHEETS).flatMap(([district, s]) => (s.within ?? []).flatMap((w): Known[] => {
        if (!w.spot || !(o.places ?? []).includes(w.place)) return []; const mark = w.place === o.place ? ground.spots?.[w.spot] ?? null : null; if (w.place === o.place && !mark) return [];
        return [{ id: `${w.place}/${w.spot}`, name: w.name, district, at: w.at ? { x: w.at[0], z: w.at[1] } : middle(s), found: false, mark, place: w.place, spot: w.spot, left: w.left }];
      })),
    ];
    // (its post stands where it hides nothing from him as he comes out, the board the way he looks. In a place of its own: at his hand, for there is a wall behind him)
    const here = known.flatMap(({ id, district, place, spot: by, mark, left, name }) => (place === o.place && mark ? [{ id, at: postAt(mark, place === 'city' ? besideOf(SHEETS[district]?.post, by.split('/').at(-1)!) : [left ? -1.2 : 1.2, 0]), turn: (mark.facing * 180) / Math.PI, name }] : []));
    const far = (m: Pick<Mark, 'at'>): number => Math.hypot(m.at.x - hero.pos.x, m.at.y - hero.pos.y, m.at.z - hero.pos.z), at = (): Known | null => known.find((s) => s.place === o.place && s.mark && (far(s.mark) < NEAR || here.some((h) => h.id === s.id && far({ at: { x: h.at[0], y: h.at[1], z: h.at[2] } }) < NEAR))) ?? null, open = [...new Set([...CARDS.filter((c) => c.open && !c.story).map((c) => whole(c.id)), ...(o.places ?? []).flatMap((p) => districtOf(p) ?? [])])];
    const posts = here.length ? await travelStop(here) : null; if (posts) game.scene.add(posts); const { phys } = fight.place, solid = posts && phys.addStatic(here.map(({ at: [x, y, z] }) => ({ x, y: y + 1.3, z, hx: 0.06, hy: 1.3, hz: 0.06 })));
    // (by the spot's own name: a stop of the city is called by its card's too)
    const since = ({ district, spot }: Known): string | true | undefined => SHEETS[district]?.known?.[spot.split('/').at(-1)!], knows = (s: Known): boolean => { const by = since(s); return by === true || (!!by && visit.quests.done(by)); };
    let travels = false;
    const go = (id: string): void => {
      const to = known.find((s) => s.id === id); if (!to || travels || fight.fighting || !o.calm) return;
      if (to.place !== o.place) { o.goes(to.place, to.spot); return; } const there = inCity ? spot(to.spot) : to.mark; if (!there || !o.covered) return;
      travels = true; o.covered(async () => { if (inCity) await comesTo(there.at); game.put(there); }, { place: to.place, spot: to.spot, name: to.name }).catch((e: unknown) => console.warn('the journey failed', e)).finally(() => { travels = false; });
    };
    const city: City = {
      open, done: (quest) => visit.quests.done(quest),
      get him() {
        const p = hero.pos, own = inCity ? (mmo.area?.id ?? null) : districtOf(o.place), sheet = own ? SHEETS[own] : undefined; if (!inCity && !sheet) return null;
        const floor = sheet?.floor ?? floorAt(p.y - START); return { ...(inCity ? { x: p.x, z: p.z } : ((w) => (w ? { x: w[0], z: w[1] } : middle(sheet!)))(sheet!.within?.find((w) => w.place === o.place)?.at)), floor, facing: hero.facing, district: own && sheet ? own : null };
      },
      get goal() { const next = o.missions.map((id) => visit.quests.book.get(id)).find((q) => q && !visit.quests.done(q.id)), id = next && districtOf(next.place); return next && id ? { district: id, name: next.name } : null; },
      get stops() { const now = at(); return known.map((k) => { const { mark, place, spot: _, left: __, ...s } = k; return { ...s, ...(place === o.place && mark ? { far: Math.round(far(mark)) } : {}), ...(since(k) === true ? { train: true } : {}), found: kept.found.includes(s.id) || knows(k), here: s.id === now?.id }; }); },
      go, get not() { return fight.fighting ? 'Not in a fight' : !o.calm ? 'Not now' : at() ? null : 'Walk to a travel stop first'; },
    };
    const marks = (): void => o.marks(here.map(({ at: [x, y, z], name }) => ({ id: `stop ${name}`, kind: 'stop', at: { x, y, z }, name, over: null, rim: !kept.found.some((id) => known.some((s) => s.id === id && s.name === name)) })));
    mmo.city = city; marks(); let wait = 0;
    return {
      tick(dt) {
        if ((wait -= dt) > 0) return; wait = 0.3; const now = at(); if (!now || kept.found.includes(now.id) || fight.fighting) return;
        kept.found.push(now.id); marks(); o.soon(); mmo.note({ type: 'found', word: 'Travel stop', name: now.name });
      },
      end() { if (mmo.city === city) mmo.city = null; if (posts) endStop(posts); if (solid) phys.world.removeRigidBody(solid); },
    };
  },
} satisfies Part;
