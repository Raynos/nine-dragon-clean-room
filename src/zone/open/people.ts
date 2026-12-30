// The people who live here, by the hour: who sells, who eats, who waits, who walks which way round (`people` of the place's Ground,
// src/zone/people.ts, and `people` of src/districts/<id>/people.ts, fetched when he comes near).
// A district's people come once all of its look stands there: before that they would sit in the air.
// They step aside for him, run from a fight and come back when it is over. Near ones are bodies, far ones figures, from the one crowd the place has.
import { drawsAfar } from '../../one/afar';
import { inFrame } from '../../photos/notice';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import type { CrowdView, Live } from '../../crowd/view';
import type { Dye } from '../../town/clothes';
import { Crowd, type Ball } from '../../town/crowd';
import { footing, RISE } from '../footing';
export { footing } from '../footing';
import { followLight, showIn } from '../neighbourhood/dragon-gate/show';
import type { Part, Zone } from '../open';
import { away, CARDS, NEAR, type Card } from '../city/district';
import { onPhone, stands, weather } from '../city/now';
import { comes as again } from '../comes';
import { Arrival } from '../arrival';
import { canWait } from '../shops/queue';
import { opens, folkOf, guestsIn, LampsHeld, planOf, sharedOf, type Own, type People, poseAt, street } from '../people';

/** a fighter is run from as if he were so wide (m); who comes or goes by the hour does it so far off (m), or where he does not look; feet are set on the steps up to here (m) */
const WIDE = 1.2, FAR = 32, STEPS = 28, LIGHT = [0.02, 0.022, 0.026] as const, /** the evening sky over a square on whoever turns their back on the lamps: a street at night has 0.4 of it (one/m3/folk.ts) */ OPEN_SKY = 1, /** and so much of that light the city's own people have where the sky is whole; less of it falls between walls, by the place (crowd/sky.ts, OPEN) */ SKIES = 0.35, /** s: the sky's light on them changes in about so long when he goes under a roof */ DIMS = 0.6,
  /** the pale line that crowd/sky.ts draws along whoever stands before the sky: none here, for in the city the light itself draws it (look/light/light.ts, FOLK). The missions' streets and the films keep theirs */ LINE = { rim: 0, edge: 0 };
const files = import.meta.glob<People>('../../districts/*/people.ts', { import: 'people' }) as Readonly<Record<string, (() => Promise<People>) | undefined>>;
/** what they do under an awning until it is over */
const WAITING = ['fold', 'pockets', 'hip', 'behind'] as const;
type Somebody = Live & { /** the dry place they have run to */ haven: { x: number; z: number } | null; i: number; walk: unknown; scared: number; readonly turn: boolean; there: boolean | null };

/** a district's own people (Guests) are asleep while he is further from them than this (m) */
const GUESTS = 20;
/** how wide a way they give him while he has a door or the like across his back (m, from his middle): it stands out 0.4 m on either side */
const LOADED = 1.7;

/** m: from there on one sees who somebody is; and how high a name hangs over the seat of whoever sits */ const KNOWN = 6, SITS = 1.05;
/** whoever lives here in a body */ const BODIES = 12; /** m: farther off than this nobody is looked for (crowd/view.ts, which is fetched only with the crowd) */ const AFAR = 260; /** so tall in the picture somebody far off has to be, 1.7 m of them in shares of its height (12 of 927 pixels) */ const TALL = 12 / 927; /** m: so far to each side the rain knows what is dry (look/light/rain.ts) */ const ROOFS = 28; /** m: nearer than this they wait before their door until he is gone, for it has no leaf that opens */ const DOOR = 9;
/** Their crowd takes longest of all that a place begins with (1.5 s): so the people are cut while it is still being built */
export const peopleAhead = async (): Promise<void> => { const [{ cityRoster }, { castAhead }] = await Promise.all([import('../../crowd/wardrobe'), import('../../crowd/making')]); castAhead(cityRoster().slice(0, BODIES)); };

/** Who is drawn: whoever is awake, and whoever sleeps farther off. On a phone only those who are awake: it has no room for more */
export function* drawn(awake: Iterable<Live>, asleep: () => Iterable<Live>): Generator<Live> { yield* awake; if (!onPhone()) yield* asleep(); }
/** Whoever is too far off to be awake, asked in every picture. `tiny`: those farther off than CrowdView.small, null as long as they stand where they did */
interface Asleep { near(view: CrowdView): Iterable<Live>; tiny(view: CrowdView): Iterable<Live> | null }
async function crowdOf(o: Zone, more: () => readonly Live[], asleep: Asleep, /** how much of the sky reaches them where he is, 0 to 1 */ skyAt: () => number): Promise<{ draw(dt: number): void; end(): void }> {
  const { game } = o, there = sharedOf(game.scene); if (there) { there.joins(more); return { draw() {}, end() { there.joins(() => []); } }; }
  const [{ inCity, OPEN, SHOPS, SKY }, { CrowdView }, { Things }, { FloorShade }, { cityRoster, nightDye }, { mirrored }] = await Promise.all([import('../../crowd/sky'), import('../../crowd/view'), import('../../crowd/things'), import('../../crowd/floor-shade'), import('../../crowd/wardrobe'), import('../../town/figures')]);
  const view = inCity(() => new CrowdView(game.scene, game.camera, { bodies: BODIES, player: () => game.hero.pos, roster: cityRoster(), most: 64, dye: nightDye, night: true, far: !onPhone(), shade: new FloorShade(), things: new Things(56) })); view.group.name = 'people'; await inCity(() => view.make()); SHOPS.much.value = 0; let t = 0, sky = SKY.much.value = skyAt(); OPEN.much.value = sky * SKIES; const was = { rim: SKY.rim.value, edge: SKY.edge.value }, line = (l: typeof was): void => { SKY.rim.value = l.rim; SKY.edge.value = l.edge; }; line(LINE);
  return { draw(dt) { t += dt; /* (said here for every crowd of the city: no lit shops of a deep street, and no mirror far below) */ SHOPS.much.value = 0; mirrored.value = -1e6; /* (only while it changes: a mission's own crowd sets it too) */ const to = skyAt(); if (sky !== to) { sky += (to - sky) * Math.min(1, dt / DIMS); if (Math.abs(to - sky) < 0.004) sky = to; SKY.much.value = sky; OPEN.much.value = sky * SKIES; } view.draw(dt, t, game.camera.position, drawn(more(), () => asleep.near(view)), null, onPhone() ? undefined : () => asleep.tiny(view)); }, end() { line(was); game.scene.remove(view.group); } };
}

export default {
  id: 'people',
  async begin(o) {
    /* (a district's own part runs beside the city's, which has them all already: a second one would put everybody there twice, `people` in its Ground or not) */ if (o.inside) return; const { game, clock } = o, coming = CARDS.flatMap((c) => { const get = files[`../../districts/${c.id}/people.ts`]; return get && Object.keys(c.spots).some((k) => game.marks[`${c.id}/${k}`]) ? [{ c, get }] : []; });
    if (!o.ground.people && !coming.length) return;
    const arrival = new Arrival(o.fight.place.phys);
    const waiting = canWait(game.marks, o.ground.spots);
    const own = new Map<string, Own & { /** the district whose look has to stand first */ on?: string; wears?: Dye }>(), roofs: { box: Card['box']; sky: number }[] = [], crowd = new Crowd(), here = new Map<string, boolean>(), danger: Ball[] = [], none: Ball[] = []; let list: Live[] = [], /** names are up */ told = false;
    const live = async (p: People, id: string, card?: Card): Promise<void> => {
      const dye = p.work ? (await import('../../crowd/wardrobe')).workDye : null, made = planOf(p, id, { rain: true, phone: onPhone() }), seeds = new Map(made.plan.residents.map((r) => [r.id, r.seed])); if (card && p.sky !== undefined) roofs.push(...(typeof p.sky === 'number' ? [{ box: card.box, sky: p.sky }] : p.sky));
      for (const [k, h] of made.own) own.set(k, { ...h, on: card?.id, ...(dye && !h.wears && { wears: dye(seeds.get(k)!) }) }); crowd.add(made.plan);
    };
    if (o.ground.people) await live(o.ground.people, o.place);
    /* (none of them on a phone, which has no room for more) */ if (o.place === 'city' && !onPhone()) void again(async () => (await import('../folk/folk')).folk()).then((p) => live(p, 'folk')).catch((e: unknown) => { console.warn('nobody is on the bare floors:', e); });
    /** a district whose list cannot be read stays empty, and the rest goes on */
    const comes = (): void => { for (let i = coming.length - 1; i >= 0; i--) if (away(game.hero.pos, coming[i]!.c.box) < NEAR) { const [{ c, get }] = coming.splice(i, 1) as [(typeof coming)[number]]; void again(get).then((p) => live(p, c.id, c)).catch((e: unknown) => { console.warn(`nobody lives in ${c.id}:`, e); }); } };
    /** by the hour, and never before his eyes */
    const isHere = (p: Live, h: Own): boolean => {
      const { id } = p.who; if (street.gone.has(id)) { here.set(id, false); return false; } const now = here.get(id), due = (!h.hours || clock.between(h.hours[0], h.hours[1])) && (!h.beaten || o.visit.city.campBack(...h.beaten) > 0) && !h.off?.some((e) => e === street.event || e === street.soon); if (now === undefined) { here.set(id, due); return due; }
      if (now !== due && (p.far > FAR || !o.fight.seesAt(p.pos))) { here.set(id, due); return due; } return now;
    };
    /** an umbrella up, or a lamp to look after: they go on in the rain */ const covered = ({ id }: Live['who']): boolean => { const h = own.get(id); return !!h && (!!h.lamp || [h.way, ...h.at].some((x) => x.holds.includes('umbrella') || x.holds.includes('furled'))); };
    /* (the rain knows the roofs near the lens alone, and calls all else wet: farther off an umbrella stays shut, or a dry ring would be full of open ones that close as he comes) */ const wets = (p: Vec): boolean => { const rain = weather(), c = game.camera.position; return !!rain && rain.now > 0.15 && Math.abs(p.x - c.x) < ROOFS && Math.abs(p.z - c.z) < ROOFS && !rain.dry(p); };
    const feel = (from: Vec, x: number, z: number): number | null => footing(o.fight.place.phys, from, x, z);
    /** by the hours, and not before all of their district stands there */ const about = (a: Live, h: Own & { on?: string }): boolean => (!h.on || stands(h.on)) && isHere(a, h) && !((a as Somebody).walk === null && h.at[(a as Somebody).i]?.inside && a.far > DOOR);
    /** what is always theirs, near and far */ const dress = (a: Live, h: Own): void => { if (h.wears) a.wears = h.wears; if (h.crowd) a.many = true; if (h.holding) a.own = h.holding; a.own ??= LIGHT.map((v) => v * (0.7 + hash2(a.who.seed, 3))) as unknown as Live['own']; };
    /** Everybody else in sight, as far as one can see them: where the clock has them, with what they carry. (Once people went no farther than some 62 m, and nobody was ever seen across a drop) */
    const asleep: Asleep = {
      near: (v) => dozing(crowd.dozing(game.camera.position, reach(), v.sees, lens(v))),
      tiny: (v) => { const all = crowd.tiny(game.camera.position, reach(), v.sees, lens(v)); return all && dozing(all); },
    }, reach = (): number => Math.min(AFAR, 1.7 / 2 / TALL * game.camera.projectionMatrix.elements[5]!), lens = (v: CrowdView): NonNullable<Parameters<Crowd['dozing']>[3]> => ({ at: game.camera.matrixWorld.elements, zoom: game.camera.projectionMatrix.elements[5]!, small: v.small });
    function* dozing(all: Iterable<Live>): Generator<Live> {
      for (const a of all as Iterable<Somebody>) { /* (not looked up this time: as they were) */ if (!a.turn && a.there !== null && !street.gone.size) { if (a.there) yield a; continue; } const h = own.get(a.who.id)!; if (!(a.there = about(a, h))) continue; dress(a, h); const hands = opens(a.walk ? h.way : h.at[a.i] ?? h.way, () => wets(a.pos)); a.pose = hands.pose; a.holds = hands.holds; yield a; }
    }
    const view = await crowdOf(o, () => list, asleep, () => roofs.find((r) => away(game.hero.pos, r.box) === 0)?.sky ?? OPEN_SKY), held = new LampsHeld(game.scene), afar = drawsAfar(game.scene); street.turns = (at, secs) => { crowd.notice(at, secs); };
    street.folk = () => (list as Somebody[]).flatMap((a) => { const h = own.get(a.who.id); if (a.scared || a.haven) return []; return [(h && folkOf(a, !!a.walk, h, h.at[a.i])) || { id: a.who.id, pos: a.pos, free: false, stays: true as const }]; });
    const mute = new Set<Live>(); street.all = () => list; street.mouths = () => (list as Somebody[]).filter((a) => !a.scared && !a.haven && a.who.kind !== 'child' && !mute.has(a));
    // Keep the last live hands for the next tick. Each guest is still
    // advanced once and the freight clock owns both the load and its carrier.
    const carriers: Live[] = [];
    const all = {
      tick(dt: number) {
        comes(); const { hero } = game, rain = weather(); danger.length = 0; if (!o.ground.people?.brave) for (const f of o.fight.foes) if (f.alive && f.awake) danger.push({ x: f.pos.x, y: f.pos.y, z: f.pos.z, r: WIDE });
        const step = arrival.tick(dt, hero);
        crowd.tick(dt, { hero: hero.pos, vel: hero.vel, rain: rain?.now ?? 0, ...(rain && { dry: (p: Vec) => rain.dry(p), covered, canWait: waiting }), danger, keep: none, runs: street.runs ?? step, carriers, posts: street.posts, ...(hero.people?.some((p) => p.how === 'back' && p.flat) && { berth: LOADED }), ready: () => true, feel }); const next: Live[] = [];
        const show = showIn(game.scene), frame = inFrame(o.fight);
        for (const a of crowd.awake as Iterable<Somebody>) {
          const h = own.get(a.who.id)!;
          /* (not their turn: as they were a moment ago. Whoever a story sends away goes at once) */ if (!a.turn && a.there !== null && !street.gone.size) { if (a.there) { if (h.lamp) held.holds(a.who.id, a.pos, a.facing); next.push(a); } continue; }
          if (!(a.there = about(a, h))) continue; dress(a, h); const flees = a.scared !== 0 || a.doing === 'hide' || a.doing === 'run', post = flees ? undefined : street.posts.get(a.who.id), waits = a.haven && !post && !flees, hands = flees ? null : opens(a.walk ? h.way : h.at[a.i] ?? h.way, () => wets(a.pos));
          a.pose = (post && Math.hypot(a.vel.x, a.vel.z) < 0.4 ? poseAt(post, hands) : post && !hands?.holds.length ? null : hands?.pose) ?? (waits ? (Math.hypot(a.vel.x, a.vel.z) > 0.4 ? 'rain' : WAITING[a.who.seed % WAITING.length]!) : null); a.holds = hands?.holds ?? [];
          if (post?.acting || a.expression) {
            const acts = post?.acting && a.pose === post.acting.pose ? post.acting : null;
            a.expression = acts?.face ?? null;
            a.gaze = acts && post ? post.look : null;
          }
          if (a.walk && a.far < STEPS) { const hit = o.fight.place.phys.below(a.pos.x, a.pos.y + 0.8, a.pos.z, 1.5); if (hit && 0.8 - hit.t <= RISE) a.pos.y += 0.8 - hit.t; }
          /* (whoever says something to him looks at him, and their hands speak too if there is nothing in them) */ if (street.speaks?.id === a.who.id && !flees) { a.look = street.speaks.to; if (!a.pose && !a.holds.length && !a.job && !a.seat && Math.hypot(a.vel.x, a.vel.z) < 0.4) a.pose = 'talk'; }
          if (arrival.visible && !flees && !post && street.speaks?.id !== a.who.id) arrival.notice(a);
          if (show && h.on === 'dragon-gate' && !flees && !a.haven && !post && street.speaks?.id !== a.who.id) followLight(a, show.lamp);
          if (frame && !flees && !a.haven && !post && !h.lamp && street.speaks?.id !== a.who.id) frame.react(a);
          if (h.lamp) held.holds(a.who.id, a.pos, a.facing); next.push(a);
        }
        carriers.length = 0;
        mute.clear(); for (const g of guestsIn(game.scene)) if (stands(g.on) && away(hero.pos, g.box) < (g.wakes ?? GUESTS)) {
          const now = g.now(dt);
          if (g.carrying) carriers.push(...now);
          if (g.arrivals && arrival.visible) for (const a of now) if (street.speaks?.id !== a.who.id) arrival.notice(a);
          if (frame && g.sitters && now.length) frame.guests(g.sitters, street.speaks?.id);
          next.push(...now); if (g.mute) for (const a of now) mute.add(a);
        }
        /* (a story's people far off, on a phone: they say nothing of the street's) */ for (const a of afar.now()) { next.push(a); mute.add(a); }
        list = next; held.told();
        // (not over somebody who runs from a fight)
        const names = next.flatMap((a) => { const name = own.get(a.who.id)?.name; return name && a.far < KNOWN && !(a as Somebody).scared ? [{ id: `name ${a.who.id}`, kind: 'friend' as const, at: a.pos, name, over: a.seat ? SITS + a.seat : a.who.kind === 'child' ? 1.5 : 1.95 }] : []; }); if (names.length || told) o.mmo.named = names; told = names.length > 0;
      },
      draw(dt: number) { view.draw(dt); }, end() { list = []; if (told) o.mmo.named = []; street.turns = null; street.folk = null; street.mouths = null; street.all = null; street.posts.clear(); street.gone.clear(); held.told(); afar.end(); view.end(); },
    };
    /* (they came in with the first tick, and that comes after the cover has gone: the square stood empty for a second, and then all of them were there at once) */
    return { ...all, early() { /* (never 0: how fast somebody goes is a way through that) */ all.tick(1e-3); } };
  },
} satisfies Part;
