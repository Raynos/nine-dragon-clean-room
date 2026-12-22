// Somebody in trouble, now and then, so that the street is never empty between two camps: one man against two, or a thief who runs with what isn't his.
// They come where he does not look, and whoever has been helped, or has got away, goes the same way.
import type { Vec } from '../../core/hook';
import { OWN } from '../../foes/kinds';
import { ROLES } from '../../one/m3/folk';
import { groundAt } from '../../one/m3/stair';
import { Standing } from '../../one/standing';
import type { Part, Zone } from '../open';

/** s of quiet before the first, and between two; how long a thief is about; how fast he runs (the hero runs 6.3 m/s) */
export const TROUBLE = { first: 15, pause: 40, thief: 45, pace: 5.1, far: 9 } as const;
export const SPOTS = [8.6, 23, 29.4] as const, /** m round it without anybody who fights: two are enough for one who has just come. (The camps' own men stand six and more from every spot) */ ROOM = 5.5, ENDS = [5, 42] as const;
const at = (x: number, z: number): Vec => ({ x, y: groundAt(z), z });
type Now = { what: 'two'; den: string; spot: Vec } | { what: 'thief'; left: number; to: number } | { what: 'over'; left: number; who: Standing };

export class Trouble {
  now: Now | null = null; private wait: number = TROUBLE.first; private n = 0; private readonly man: Standing; private readonly thief: Standing;
  constructor(private readonly o: Zone) {
    const make = (role: keyof typeof ROLES): Standing => { const s = new Standing(o.game.scene, ROLES[role], { ...at(0, 0), facing: 0 }); s.hide(true); o.game.light.edge?.on(s.body.group); o.game.extras.add(s); return s; };
    this.man = make('right'); this.thief = make('left'); this.man.looks = () => o.game.hero.pos;
  }
  private unseen(p: Vec): boolean { const h = this.o.game.hero.pos; return Math.hypot(p.x - h.x, p.z - h.z) > TROUBLE.far && !this.o.fight.seesAt(p); }
  private free(p: Vec): boolean { return this.unseen(p) && !this.o.fight.foes.some((f) => f.alive && Math.hypot(f.pos.x - p.x, f.pos.y - p.y, f.pos.z - p.z) < ROOM); }
  private shows(s: Standing, p: Vec, facing: number): void { s.hide(false); s.put(p.x, p.z, facing); s.pos.y = p.y; }
  private tells(name: string, text: string, where: Vec): void { const { o } = this; o.marks([{ id: 'trouble', kind: 'goal', at: where, name, rim: true }]); o.tasks([{ id: 'trouble', kind: 'event', name, lines: [{ text }], at: where }]); o.mmo.note({ type: 'say', text: name }); }
  /** in turn, and the other one where there is no room for this */
  private begins(): boolean { return this.n % 2 ? this.runs() || this.falls() : this.falls() || this.runs(); }
  private falls(): boolean {
    const { o, n } = this, level = Math.min(3, o.haul.level), z = SPOTS.find((s) => this.free(at(0, s))); if (z === undefined) return false; const spot = at(0, z), den = `${o.place}.trouble.${n}`;
    this.shows(this.man, at(-1.8, z), Math.PI / 2);
    o.fight.dens.add({ id: den, name: 'Two against one', level, once: true, box: { min: { x: -4.4, y: spot.y - 2.5, z: z - 5 }, max: { x: 4.4, y: spot.y + 3, z: z + 5 } }, foes: [-0.9, 0.9].map((d) => ({ kind: 'cleaver_boy' as const, own: OWN.cleaver, at: at(0.1, z + d), facing: -Math.PI / 2 })) });
    this.now = { what: 'two', den, spot }; this.tells('Two against one', 'Help the man', spot); return true;
  }
  private runs(): boolean {
    const { o } = this, h = o.game.hero.pos, z = [h.z - 12, h.z + 12].find((s) => s > ENDS[0] && s < ENDS[1] && this.unseen(at(0, s))); if (z === undefined) return false;
    // (past him, not away from him: he is to be seen)
    this.shows(this.thief, at(0.4, z), z < h.z ? 0 : Math.PI); const to = z < h.z ? ENDS[1] : ENDS[0]; this.thief.goes(0.4, to, 0, TROUBLE.pace); this.now = { what: 'thief', left: TROUBLE.thief, to };
    o.offers([{ id: 'stop-him', at: this.thief.pos, reach: 2.4, word: 'Stop him', always: true, press: () => this.ends(true) }]); this.tells('Stop, thief', 'Catch him', this.thief.pos); return true;
  }
  private ends(won: boolean): void {
    const { o, now } = this; if (!now || now.what === 'over') return; const who = now.what === 'two' ? this.man : this.thief, name = now.what === 'two' ? 'Two against one' : 'Stop, thief';
    who.put(who.pos.x, who.pos.z, who.facing); o.marks([]); o.tasks([]); o.offers([]); this.now = { what: 'over', left: 3, who }; this.wait = TROUBLE.pause; this.n++;
    if (won) { o.haul.gives(o.visit.earner.errand('event'), name); o.soon(); }
  }
  tick(dt: number): void {
    const { o, now } = this; for (const s of [this.man, this.thief]) { s.tick(dt); s.pos.y += (groundAt(s.pos.z) - s.pos.y) * Math.min(1, dt * 14); }
    if (!now) { if (o.calm && (this.wait -= dt) <= 0 && !this.begins()) this.wait = 1; return; }
    if (now.what === 'two') { const { fight } = o; if (fight.dens.cleared(now.den)) this.ends(true); return; }
    if (now.what === 'thief') {
      if (!this.thief.walking) { now.to = now.to === ENDS[0] ? ENDS[1] : ENDS[0]; this.thief.goes(0.4, now.to, 0, TROUBLE.pace); }
      if ((now.left -= dt) <= 0) this.ends(false); return;
    }
    if (now.left > 0) { if ((now.left -= dt) <= 0) now.who.goes(now.who.pos.x, now.who.pos.z < 20 ? ENDS[0] : ENDS[1], 0); }
    else if (this.unseen(now.who.pos)) { now.who.hide(true); this.now = null; o.fight.dens.remove(`${o.place}.trouble.${this.n - 1}`); }
  }
  end(): void { for (const s of [this.man, this.thief]) { this.o.game.extras.delete(s); s.stop(); } }
}
export default { id: 'trouble', places: ['stair-street'], begin: (o) => new Trouble(o) } satisfies Part;
