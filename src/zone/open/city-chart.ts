// What the map of the whole city knows of the game: who is open, where he is, where the main quest goes on, and the travel stops: from any of them he goes
// to any other, chosen on the map, from the first minute on. Where they are stands on the districts' cards (`stops`): no place is named here.
import { besideOf, postAt } from '../city/stop-post';
import { endStop, travelStop } from '../../look/things/stop';
import type { City, Stop } from '../../mmo/state';
import type { Mark } from '../../../pages/one/types';
import type { Part } from '../open';
import { districtAt } from './districts';

/** m from a stop: so near he is at it. And the height of the start square's floor in the city */
const NEAR = 4, START = 250;

interface Post extends Stop { /** where he comes out */ mark: Mark; /** the name of its spot on the card */ spot: string }
export default {
  id: 'city-chart', places: ['city'],
  async begin(o) {
    // (a district's own parts run beside the city's: this is the city's)
    if (o.inside) return;
    const [{ CARDS }, { spot }, { comesTo }, { SHEETS, districtOf, floorAt }] = await Promise.all([import('../city/district'), import('../city/marks'), import('../city/now'), import('../../mmo/hud/city-map')]);
    const { mmo, visit, game, fight } = o, { hero } = game, whole = (id: string): string => { const c = CARDS.find((q) => q.id === id); return c?.partOf ?? id; };
    /* (a district's own stops first on its card, and after them one that only lies in its outline) */ const all = CARDS.filter((c) => c.open).sort((a, b) => +!!a.onMap - +!!b.onMap).flatMap((c) => Object.entries(c.stops ?? {}).flatMap(([name, sign]): Post[] => { const mark = c.spots[name], district = c.onMap ?? whole(c.id); return mark ? [{ id: `${c.id}/${name}`, name: sign, district, at: { x: mark.at.x, z: mark.at.z }, ...(SHEETS[district]?.train?.includes(name) ? { train: true } : {}), mark, spot: name }] : []; }));
    // (its post stands where it hides nothing from him as he comes out, the board the way he looks)
    const posts = all.map(({ id, district, spot: name, mark, name: sign }) => ({ id, at: postAt(mark, besideOf(SHEETS[district]?.post, name, id.split('/')[0])), turn: (mark.facing * 180) / Math.PI, name: sign }));
    const far = ({ x, y, z }: Mark['at']): number => Math.hypot(x - hero.pos.x, y - hero.pos.y, z - hero.pos.z), at = (): Post | null => all.find((s, i) => { const [x, y, z] = posts[i]!.at; return far(s.mark.at) < NEAR || far({ x, y, z }) < NEAR; }) ?? null, open = [...new Set(CARDS.filter((c) => c.open && !c.story).map((c) => whole(c.id)))];
    const drawn = posts.length ? await travelStop(posts) : null; if (drawn) game.scene.add(drawn); const { phys } = fight.place, solid = drawn && phys.addStatic(posts.map(({ at: [x, y, z] }) => ({ x, y: y + 1.3, z, hx: 0.06, hy: 1.3, hz: 0.06 })));
    let travels = false;
    const go = (id: string): void => {
      const to = all.find((s) => s.id === id), there = to && spot(to.id); if (!there || !o.covered || travels || fight.fighting || !o.calm) return;
      travels = true; o.covered(async () => { await comesTo(there.at); game.put(there); }, { place: 'city', spot: to.id, name: to.name }).catch((e: unknown) => console.warn('the journey failed', e)).finally(() => { travels = false; });
    };
    const city: City = {
      open, done: (quest) => visit.quests.done(quest),
      get him() { const p = hero.pos, own = mmo.area?.id ?? null, sheet = own ? SHEETS[own] : undefined; return { x: p.x, z: p.z, floor: sheet?.floor ?? floorAt(p.y - START), facing: hero.facing, district: sheet ? own : null }; },
      get goal() { const next = o.missions.map((id) => visit.quests.book.get(id)).find((q) => q && !visit.quests.done(q.id)), id = next && districtOf(next.place); return next && id ? { district: id, name: next.name } : null; },
      find: (p) => { const c = districtAt(p, null), id = c && (c.onMap ?? whole(c.id)); return id && SHEETS[id] ? id : null; },
      get stops() { const now = at(); return all.map(({ mark: _, spot: __, ...s }) => ({ ...s, here: s.id === now?.id })); },
      go, get not() { return fight.fighting ? 'Not in a fight' : !o.calm ? 'Not now' : at() ? null : 'Walk to a travel stop first'; },
    };
    mmo.city = city; o.marks(posts.map(({ at: [x, y, z], name }) => ({ id: `stop ${name}`, kind: 'stop', at: { x, y, z }, name, over: null })));
    /* (its sign did nothing: whoever stood before it never learned that one travels from the map) */ o.offers(posts.map(({ id, at: [x, y, z] }) => ({ id: `travel ${id}`, at: { x, y, z }, reach: 2.4, word: 'Travel', shut: false as const, press: () => { mmo.trip = true; } })));
    return { end() { if (mmo.city === city) mmo.city = null; if (drawn) endStop(drawn); if (solid) phys.world.removeRigidBody(solid); } };
  },
} satisfies Part;
