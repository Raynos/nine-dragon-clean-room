// Somebody in trouble, now and then, so that the street is never empty between two camps: one man against two, or a thief who runs with what isn't his.
// They come where he does not look, and whoever has been helped, or has got away, goes the same way.
import type { Vec } from '../../core/hook';
import { DUE } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { Standing } from '../../one/standing';
import type { GangRole } from '../../hero/gang';
import type { RGB } from '../../hero/garments';
import { partsOf, type Parts } from '../../yard/parts';
import type { Part, Zone } from '../open';
import beatPart from '../parts/beat';
import jobsPart from '../parts/jobs';
import { street } from '../people';

/** Where a street has room for it (Ground.trouble). The street runs along z, and x 0 is its middle; `from`: or it begins there and runs that way, and `z` is
 *  how many metres along it */
export interface TroubleAt { from?: { x: number; z: number; yaw: number }; /** z of the places where two can fall upon one */ spots: readonly number[]; /** between these a thief runs up and down */ ends: readonly [number, number]; floor(z: number): number; /** how far from the middle the walls are */ half: number; man: GangRole; thief: GangRole;
  /** The same live feet the chase offer follows, released on either outcome and on unload. */
  chase?(scene: object, thief: Vec | null): void;
}
/** m: the city lies in storeys, and whoever is so far over or under a street is in another one */
export const STOREY = 12;
/** is that place in the street, or nearly? */
export const inStreet = ({ from: w = { x: 0, z: 0, yaw: 0 }, ends: [a, b], half, floor }: Pick<TroubleAt, 'from' | 'ends' | 'half' | 'floor'>, p: Vec): boolean => { const s = Math.sin(w.yaw), c = Math.cos(w.yaw), x = p.x - w.x, z = p.z - w.z, on = x * s + z * c; return Math.abs(x * c - z * s) < half + 14 && on > a - 14 && on < b + 14 && Math.abs(p.y - floor(Math.max(a, Math.min(b, on)))) < STOREY; };
/** s of quiet before the first, and between two; how long a thief is about; how fast he runs (the hero runs 6.3 m/s) */
export const TROUBLE = { first: 15, pause: 40, /** and at the most, once he stands there with the contract for him */ sent: 7, thief: 45, pace: 5.1, far: 9, /** so long before he may come his head is ordered, and so much longer nobody waits for it */ heads: 6, waits: 8 } as const;
/** s of the city's time in which a new player has one goal and not three: until then nobody runs off with a bag or needs his help. Once he has begun the main story they come too */
export const ALONE = 180;
export const settled = ({ clock, visit: { file, quests } }: Pick<Zone, 'clock' | 'visit'>): boolean => clock.now >= ALONE || quests.save.over.length > 0 || Object.keys(file.mine.get(beatPart).at).length > 0;
export const /** m round it without anybody who fights: two are enough for one who has just come. (The camps' own men stand six and more from every spot) */ ROOM = 5.5, /** m: so far off somebody may come before his eyes, and further than that from the street nothing begins (inStreet) */ DISTANT = 48, /** m from whoever needs him: there he has left him to himself */ LEFT = 90;
/** somebody from the street, for places that have nobody of their own for it: plain clothes, grey hair from 45 on */
export const passer = (seed: number, coat: RGB, age: number): GangRole => ({ seed, params: { height: 1.7, build: age > 40 ? 0.2 : -0.3, muscle: 0.2, sex: 0, age, skin: 0.42 }, outfit: { coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem: 0.72, flare: 0.08, sleeve: 1.8, sash: null, belt: null }, trousers: [0.04, 0.045, 0.06], boots: { col: [0.04, 0.03, 0.025], top: 1.2, sole: 0.016 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: age > 44 ? [0.2, 0.2, 0.21] : [0.014, 0.012, 0.012], style: 'short' }, held: null } });
type Now = { what: 'two'; den: string; spot: Vec } | { what: 'thief'; left: number; to: number } | { what: 'over'; left: number; who: Standing };

export class Trouble {
  now: Now | null = null; private wait: number = TROUBLE.first; private n = 0; private over = false;
  /** Their heads take the page half a second: they are made elsewhere beforehand, and nobody stands here before he is needed */
  private heads: { man?: Parts; thief?: Parts } | null = null; private asked = false; private late: number = TROUBLE.waits; private readonly made: { man?: Standing; thief?: Standing } = {};
  constructor(private readonly o: Zone, private readonly t: TroubleAt) {}
  private who(is: 'man' | 'thief'): Standing {
    const { o, t, made, heads } = this; let s = made[is]; if (s) return s; const parts = heads?.[is];
    s = made[is] = new Standing(o.game.scene, t[is], { ...this.at(0, t.spots[0] ?? 0), facing: 0 }, parts ? { parts } : {}); s.hide(true); o.game.light.edge?.on(s.body.group); o.game.extras.add(s); if (is === 'man') s.looks = () => o.game.hero.pos; return s;
  }
  private get man(): Standing { return this.who('man'); }
  private get thief(): Standing { return this.who('thief'); }
  /** true once their heads are there, or he has waited long enough for them */
  private ready(dt: number): boolean {
    if (!this.asked) { this.asked = true; void Promise.all([partsOf(this.t.man), partsOf(this.t.thief)]).then(([man, thief]) => { if (!this.over) this.heads = { man, thief }; }, () => { this.heads = {}; }); }
    return !!this.heads || (this.wait <= 0 && (this.late -= dt) <= 0);
  }
  private get way(): { x: number; z: number; yaw: number } { return this.t.from ?? { x: 0, z: 0, yaw: 0 }; }
  /** a place on the street: so far right of its middle, so far along it. And the other way round */
  private at(x: number, z: number): Vec { const { way: w } = this, s = Math.sin(w.yaw), c = Math.cos(w.yaw); return { x: w.x + x * c + z * s, y: this.t.floor(z), z: w.z - x * s + z * c }; }
  private on({ x, z }: { x: number; z: number }): { x: number; z: number } { const { way: w } = this, s = Math.sin(w.yaw), c = Math.cos(w.yaw), a = x - w.x, b = z - w.z; return { x: a * c - b * s, z: a * s + b * c }; }
  private unseen(p: Vec): boolean { const h = this.o.game.hero.pos, d = Math.hypot(p.x - h.x, p.y - h.y, p.z - h.z); return d > TROUBLE.far && (d > DISTANT || !this.o.fight.seesAt(p)); }
  /** he is in that street, or nearly */
  private get here(): boolean { return inStreet(this.t, this.o.game.hero.pos); }
  /** he has gone, and helps nobody any more: or it would stand in his list wherever he is, and nothing else would happen in the city */
  private gone(at: Vec): boolean { const h = this.o.game.hero.pos; return this.o.calm && Math.hypot(h.x - at.x, h.y - at.y, h.z - at.z) > LEFT; }
  private free(p: Vec): boolean { return this.unseen(p) && !this.o.fight.foes.some((f) => f.alive && Math.hypot(f.pos.x - p.x, f.pos.y - p.y, f.pos.z - p.z) < ROOM); }
  private shows(s: Standing, p: Vec, facing: number): void { s.hide(false); s.put(p.x, p.z, facing + this.way.yaw); s.pos.y = p.y; }
  private tells(name: string, text: string, where: Vec): void { const { o } = this; o.marks([{ id: 'trouble', kind: 'goal', at: where, name, rim: true }]); o.tasks([{ id: 'trouble', kind: 'event', name, lines: [{ text }], at: where }]); o.mmo.note({ type: 'say', text: name }); }
  /** He has the contract for this very thief: then the thief comes soon, and nobody else before him. (He was sent there in his first minute, and nobody came for two more) */
  private get sent(): boolean { const { o } = this, on = o.visit.file.hero.get(jobsPart).on[o.place]; return !!on && o.ground.jobs.some((j) => j.id === on.id && j.deed === 'thief'); }
  /** in turn, and the other one where there is no room for this */
  private begins(): boolean { return this.here && (this.sent ? this.runs() : this.n % 2 ? this.runs() || this.falls() : this.falls() || this.runs()); }
  /** the nearest first */
  private near(): number[] { const { z } = this.on(this.o.game.hero.pos); return this.t.from ? [...this.t.spots].sort((a, b) => Math.abs(a - z) - Math.abs(b - z)) : [...this.t.spots]; }
  private falls(): boolean {
    /* (two at once are too many for whoever has just begun: he gets the thief) */ if (this.o.haul.level < 2) return false; const { o, n } = this, level = Math.min(3, o.haul.level), z = this.near().find((s) => this.free(this.at(0, s))); if (z === undefined) return false; const spot = this.at(0, z), den = `${o.place}.trouble.${n}`;
    const { yaw } = this.way, s = Math.abs(Math.sin(yaw)), c = Math.abs(Math.cos(yaw)), wide = this.t.half * c + 5 * s, long = this.t.half * s + 5 * c; this.shows(this.man, this.at(-1.8, z), Math.PI / 2);
    o.fight.dens.add({ id: den, name: 'Two against one', level, once: true, box: { min: { x: spot.x - wide, y: spot.y - 2.5, z: spot.z - long }, max: { x: spot.x + wide, y: spot.y + 3, z: spot.z + long } }, foes: [-0.9, 0.9].map((d) => ({ kind: 'cleaver_boy' as const, own: OWN.cleaver, at: this.at(0.1, z + d), facing: yaw - Math.PI / 2 })) });
    this.now = { what: 'two', den, spot }; this.tells('Two against one', 'Help the man', spot); return true;
  }
  private sends(s: Standing, x: number, z: number, pace?: number): void { const p = this.at(x, z); s.goes(p.x, p.z, 0, pace); }
  /** s since somebody should have come and found no place he doesn't look at */
  private due = 0;
  /** 12 m from him, else from an end of the street, where he doesn't look; and after a while from its farther end, before his eyes: whoever waits for a thief sees one */
  private runs(): boolean {
    const { o } = this, h = this.on(o.game.hero.pos), [a, b] = this.t.ends, end = Math.abs(a - h.z) > Math.abs(b - h.z) ? a : b;
    const z = [h.z - 12, h.z + 12].find((s) => s > a && s < b && this.unseen(this.at(0, s))) ?? (this.unseen(this.at(0, end)) || this.due >= DUE ? end : undefined); if (z === undefined) return false;
    // (past him, not away from him: he is to be seen)
    this.shows(this.thief, this.at(0.4, z), z < h.z ? 0 : Math.PI); const to = z < h.z ? this.t.ends[1] : this.t.ends[0]; this.sends(this.thief, 0.4, to, TROUBLE.pace); this.now = { what: 'thief', left: TROUBLE.thief, to };
    this.t.chase?.(o.game.scene, this.thief.pos);
    o.offers([{ id: 'stop-him', at: this.thief.pos, reach: 2.4, word: 'Stop him', always: true, press: () => this.ends(true) }]); this.tells('Stop, thief', 'Catch him', this.thief.pos); return true;
  }
  private ends(won: boolean): void {
    const { o, now } = this; if (!now || now.what === 'over') return; const who = now.what === 'two' ? this.man : this.thief, name = now.what === 'two' ? 'Two against one' : 'Stop, thief';
    if (now.what === 'thief') this.t.chase?.(o.game.scene, null);
    who.put(who.pos.x, who.pos.z, who.facing); o.marks([]); o.tasks([]); o.offers([]); this.now = { what: 'over', left: 3, who }; this.wait = TROUBLE.pause; this.n++; if (street.event === 'trouble') street.event = null;
    if (won) { o.haul.gives(o.visit.earner.errand('event'), name, now.what); o.soon(); } else if (now.what === 'thief') o.mmo.note({ type: 'say', text: 'The thief got away' });
  }
  tick(dt: number): void {
    const { o, now } = this; for (const s of Object.values(this.made)) { s.tick(dt); s.pos.y += (this.t.floor(this.on(s.pos).z) - s.pos.y) * Math.min(1, dt * 14); }
    if (!now) { if (o.calm && (this.sent || settled(o))) { if (this.sent && this.here) this.wait = Math.min(this.wait, TROUBLE.sent); this.wait -= dt; const ready = (this.wait < TROUBLE.heads && this.here && this.ready(dt)); if (this.wait <= 0 && ready) { if (street.event === null && this.begins()) { this.due = 0; street.event = 'trouble'; } else { this.wait = 1; if (this.here && street.event === null) this.due++; } } } return; }
    if (now.what === 'two') { const { fight } = o; if (fight.dens.cleared(now.den)) this.ends(true); else if (this.gone(now.spot)) this.ends(false); return; }
    if (now.what === 'thief') {
      if (!this.thief.walking) { now.to = now.to === this.t.ends[0] ? this.t.ends[1] : this.t.ends[0]; this.sends(this.thief, 0.4, now.to, TROUBLE.pace); }
      if ((now.left -= dt) <= 0) this.ends(false); return;
    }
    if (now.left > 0) { if ((now.left -= dt) <= 0) { const is = this.on(now.who.pos); this.sends(now.who, is.x, is.z < (this.t.ends[0] + this.t.ends[1]) / 2 ? this.t.ends[0] : this.t.ends[1]); } }
    else if (this.unseen(now.who.pos)) { now.who.hide(true); this.now = null; o.fight.dens.remove(`${o.place}.trouble.${this.n - 1}`); }
  }
  end(): void { this.over = true; if (this.now?.what === 'thief') this.t.chase?.(this.o.game.scene, null); if (this.now && this.now.what !== 'over' && street.event === 'trouble') street.event = null; for (const s of Object.values(this.made)) { this.o.game.extras.delete(s); s.stop(); } }
}
export default { id: 'trouble', begin(o) { const t = o.ground.trouble; if (t) return new Trouble(o, t); } } satisfies Part;
