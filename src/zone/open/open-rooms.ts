// What one does in the open rooms of a district (src/zone/rooms/open): each is asked at the thing itself, the counter, the stool, the chest of drawers, and never at the way in. A place has them
// where its Ground lists `inside`. Two sorts: rooms of a kind (one buys, eats, sits), and rooms of an indoors.ts, which keep all their card says: a talk, a thing for his hands, what lies hidden.
import { hash2 } from '../../core/rng';
import { onPhone } from '../city/now';
import roomsPart from '../parts/rooms';
import type { InsideAt } from '../rooms/open/inside';
import type { KindId } from '../rooms/open/kinds';
import { placeIn, type Does, type RoomCard } from '../rooms/card';
import { plays } from '../rooms/hands';
import { stall } from '../shops/food';
import { faces, type Counter } from '../shops/stand';
import { speaks } from '../aside/aside';
import { Props } from '../stories/props';
import type { Offer, Part, Running, Zone } from '../open';
import { eats } from './food';
import { Table, chirps } from './rooms';
import { sits } from './seats';

/** what is sold where one eats or drinks it at once (src/zone/shops/food.ts). A kind that is not here sells nothing yet, and offers nothing */
const DISHES: Partial<Record<KindId | 'card', readonly string[]>> = { noodles: ['beef-noodles', 'wonton-soup', 'steamed-buns', 'fried-dough'], teahouse: ['herbal-tea', 'egg-tart'], cakes: ['egg-tart', 'steamed-buns', 'fried-dough'], roast: ['rice-porridge', 'wonton-soup'], grocer: ['steamed-buns', 'herbal-tea', 'egg-tart'] };
/** m: his hands' things are made when he is so near, and let go of again; m, half as wide: he is in the room, for its sound */
const COMES = 14, GOES = 22;

/** A room of an indoors.ts: the same as when one was taken into it (./rooms.ts), but nothing is loaded, darkened or moved */
class Carded {
  private made: { props: Props; tables: readonly Table[] } | null = null; private readonly said = new Map<string, number>(); private hum = 4; private readonly took;
  constructor(private readonly o: Zone, private readonly of: string, private readonly card: RoomCard) { this.took = o.visit.file.hero.get(roomsPart); }
  private key(d: Does): string { return `${this.of}/${this.card.id}.${d.id}`; }
  offers(): Offer[] { const { card: c, took } = this; return c.does.filter((d) => !d.coins || !!d.hands || !!d.says?.length || !took.took.includes(this.key(d))).map((d) => ({ id: `room ${this.of}/${c.id}.${d.id}`, at: placeIn(c, ...d.at), reach: 0.85, word: d.word, press: () => { this.does(d); } })); }
  private does(d: Does): void { const t = this.tables().find((x) => x.does.id === d.id); if (t) this.bends(t); else this.done(d); }
  private says(text: string): void { this.o.mmo.note({ type: 'say', text }); const [keeper] = this.card.lives ?? []; if (keeper) void speaks(this.o, 'rooms', text, keeper.child ? 'child' : keeper.voice ?? 'tiles').catch(() => {}); }
  private bends(t: Table): void {
    const { o } = this, { game } = o; t.again();
    o.plays(plays(t.does.hands!.what, t.round, t.place, { input: o.input, sound: (id) => { if (id === 'cricket') chirps(o.audio); else game.sound(id, t.place.at); }, aspect: () => game.camera.aspect, ends: (q) => { if (q.says) this.says(q.says); this.done(t.does, !!q.says); }, stops: () => {} }));
  }
  private done(d: Does, told = false): void {
    const { o, took, card } = this, { visit } = o, key = this.key(d); if (!told && d.says?.length) { const n = this.said.get(key) ?? 0; this.said.set(key, n + 1); this.says(d.says[n % d.says.length]!); }
    if (d.coins && !took.took.includes(key)) { took.took.push(key); const pay = { xp: 0, coins: d.coins }; visit.earner.take(pay); o.game.sound('coin'); o.haul.gives(pay, card.name); o.soon(); }
    if (d.gives && !took.took.includes(`${key} worn`)) { took.took.push(`${key} worn`); o.haul.finds({ id: visit.gear.next++, base: d.gives.base, grade: d.gives.grade, level: o.haul.level }, o.game.hero.pos); o.soon(); }
    if (d.sit) sits(o, { at: placeIn(card, ...(d.sit.at ?? d.at)), facing: card.door.out + d.sit.turn * Math.PI / 180, up: d.sit.up });
  }
  private tables(): readonly Table[] {
    if (!this.made) { const { o, card, of } = this, props = new Props(o.game); let n = 0; this.made = { props, tables: card.does.filter((d) => d.hands).map((d) => new Table(card, d, props, () => Math.floor(hash2(o.clock.day() * 31 + n++, d.id.length * 7 + of.length + card.id.length) * 1e6))) }; }
    return this.made.tables;
  }
  /** m from him to the middle of its floor */ private far(): number { const m = placeIn(this.card, 0, 0), { pos } = this.o.game.hero; return Math.hypot(pos.x - m.x, (pos.y - m.y) * 2, pos.z - m.z); }
  tick(dt: number): void {
    const far = this.far(), { hum, size } = this.card; if (far < COMES) this.tables(); else if (far > GOES) this.end();
    if (hum && far < size[0] && (this.hum -= dt) <= 0) { this.hum = hum.every * (0.6 + Math.random() * 0.8); this.o.game.sound(hum.id, placeIn(this.card, 0, -size[1] / 2, 1)); }
  }
  draw(dt: number): void { for (const t of this.made?.tables ?? []) t.draw(dt); }
  end(): void { this.made?.props.stop(); this.made = null; }
}

export default {
  id: 'open-rooms',
  begin(o) {
    const phone = onPhone(), inside = o.ground.inside?.filter((q) => !phone || !q.painted); if (!inside?.length) return; const { mmo, visit } = o; let ate: { id: string; c: Counter } | null = null;
    const cards = inside.flatMap((q) => (q.card && q.of ? [new Carded(o, q.of, q.card)] : [])), kinds = inside.filter((q: InsideAt) => !q.card);
    /** he is at its counter and the lens looks to whoever serves there: then it is offered, and not across the room */
    const at = new Set<string>(), looks = (q: InsideAt): boolean => { const { hero: { pos: p }, cam } = o.game, dx = q.by.x - p.x, dz = q.by.z - p.z, d = Math.hypot(dx, dz) || 1; return Math.hypot(p.x - q.at.x, p.z - q.at.z) < 1.2 && Math.abs(p.y - q.at.y) < 1 && (-Math.sin(cam.yaw) * dx - Math.cos(cam.yaw) * dz) / d > 0.45; };
    const told = (): void => { o.offers([...cards.flatMap((c) => c.offers()), ...kinds.flatMap((q) => {
      const dishes = DISHES[q.kind], c: Counter = { id: q.id, at: q.at, reach: 0.9, by: q.by, stand: null };
      const sells = dishes && at.has(q.id) ? [{ id: q.id, at: q.at, reach: c.reach, word: q.word, press: () => { faces(o, q.by); mmo.shop = stall({ id: q.id, name: q.name, word: 'Helps for 10 to 15 minutes, and fills your health' }, dishes, visit, (id) => { ate = { id, c }; mmo.shop = null; o.soon(); }); } }] : [];
      return [...sells, ...q.seats.map((s, i) => ({ id: `${q.id}-seat-${i}`, at: s.at, reach: 0.75, word: 'Sit down', press: () => { sits(o, s); } }))];
    })]); }; told();
    const run: Running = { tick(dt) { let news = false; for (const q of kinds) { const now = looks(q); if (now !== at.has(q.id)) { news = true; if (now) at.add(q.id); else at.delete(q.id); } } if (news) told(); if (ate && o.plays(eats(o, ate.id, ate.c))) ate = null; for (const c of cards) c.tick(dt); }, draw(dt) { for (const c of cards) c.draw(dt); }, end() { for (const c of cards) c.end(); } };
    return run;
  },
} satisfies Part;
