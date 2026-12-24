// The people of the side stories in one place: they stand, sit, walk a few steps, look at him and speak with their hands. Made one after the other
// before they are wanted, so that nobody costs a jolt. And the lens for a talk (game/talk-view.ts).
import type { Extra, Game, Lens } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { G_PLATFORM, G_WORLD } from '../../core/physics';
import { type InTalk, TalkView } from '../../game/talk-view';
import { Afar } from '../../one/afar';
import { headed, Standing } from '../../one/standing';
import { TALKS } from '../../talk/book';
import { isLine } from '../../talk/data';
import { partsOf } from '../../yard/parts';
import type { Role } from './story';

export interface Spot { x: number; z: number; /** left out: the ground there */ y?: number; facing: number; /** the height of what he sits on (m) */ sits?: number; /** his height is the story's own, whatever is under him: he climbs out of something */ hangs?: true }
/** whoever says that line of that talk */
export const speaker = (talk: string, line: string | null): string | null => { const s = line === null ? null : TALKS[talk]?.steps.find((q) => isLine(q) && q.id === line); return s && isLine(s) ? s.who : null; };
/** whose words stand on the screen while he chooses: the last ones before the choice. Null: his own, or nobody's */
const asks = (talk: string): string | null => { const all = TALKS[talk]?.steps ?? [], n = all.findIndex((s) => 'choice' in s), s = all.slice(0, Math.max(0, n)).filter(isLine).at(-1); return s && s.who !== 'tao' ? s.who : null; };

export class Cast implements Extra {
  private readonly all = new Map<string, Standing>(); private readonly shown = new Set<string>(); private readonly floors = new Map<string, number>(); /** put at a height of their own */ private readonly set = new Set<string>(); private readonly hung = new Set<string>(); private talk: string | null = null;
  private readonly afar: Afar; private readonly roles = new Map<string, Role>();
  constructor(readonly game: Game) { game.extras.add(this); this.afar = new Afar(game); }
  async makes(who: string, role: Role, makes: (o: Standing['body']['group']) => Promise<void>): Promise<void> {
    if (this.all.has(who)) return; const parts = await partsOf(role), s = new Standing(this.game.scene, role, { x: 0, z: 0, facing: 0 }, { parts, holds: true });
    s.body.group.visible = false; s.looks = () => (this.far(who) < 7 ? this.game.hero.pos : null); s.speaks = () => this.talk !== null && this.now(speaker(this.talk, this.game.line)) === who; this.all.set(who, s); this.roles.set(who, role);
    (this.game.light as { edge?: { on(o: unknown): void } }).edge?.on(s.body.group); if (role.face) void headed(s.body, role.face); await makes(s.body.group);
  }
  private readonly changed = new Map<string, string>();
  /** He has other clothes as well, and a body of its own in them (`as`): while that one is there, whatever is said or asked of `who` is this body's */
  changes(who: string, as: string): void { this.changed.set(who, as); }
  private now<T extends string | null>(who: T): T | string { const as = who === null ? undefined : this.changed.get(who); return as !== undefined && this.shown.has(as) ? as : who; }
  get(who: string): Standing { const s = this.all.get(this.now(who)); if (!s) throw new Error(`nobody has made ${who}`); return s; }
  /** he stands there now */
  has(who: string): boolean { return this.shown.has(this.now(who)); }
  /** he has a body, shown or not */
  made(who: string): boolean { return this.all.has(who); }
  /** the floor under a point, no more than a step over it */
  floor(x: number, z: number, near: number): number { const hit = this.game.fight.phys.cast(x, near + 1.2, z, 0, -1, 0, 4, G_WORLD | G_PLATFORM); return hit ? near + 1.2 - hit.t : near; }
  /** Inside something solid: behind a window that is only drawn on a house, say. No floor is looked for there, or he would rise a step each time, up to the roof */
  private within(p: Vec): boolean { return this.game.fight.phys.cast(p.x, p.y + 1.2, p.z, 0, -1, 0, 4, G_WORLD | G_PLATFORM)?.t === 0; }
  put(who: string, at: Spot): Standing {
    const s = this.all.get(who) ?? this.get(who); this.afar.back(s); s.put(at.x, at.z, at.facing); s.pos.y = at.y ?? this.floor(at.x, at.z, s.pos.y); s.st.mode = at.sits === undefined ? 'move' : 'sit'; s.st.seat = at.sits; if (at.y === undefined) this.set.delete(who); else this.set.add(who); if (at.hangs) this.hung.add(who); else this.hung.delete(who); s.body.group.visible = true; this.shown.add(who); return s;
  }
  hide(...who: string[]): void { for (const w of who) { this.shown.delete(w); const s = this.all.get(w); if (s) { this.afar.back(s); s.body.group.visible = false; } } }
  far(who: string): number { const p = this.get(who).pos, h = this.game.hero.pos; return Math.hypot(p.x - h.x, p.y - h.y, p.z - h.z); }
  talks(id: string | null): void { this.talk = id; this.with = null; this.view?.stop(); this.view = null; }
  private view: TalkView | null = null; private with: string | null = null; private readonly eyes = new Map<string, InTalk>();
  /** one picture of the open talk: whoever has the word, or whom he answers */
  lens(dt: number, who: string): Lens | null {
    const { talk, game } = this; if (talk === null) return null; const { line } = game, said = this.now(line === null && this.with !== null ? asks(talk) : speaker(talk, line)), view = (this.view ??= new TalkView(game)); if (said !== null && this.shown.has(said)) this.with = said; else if (this.with === null) this.with = this.now(who);
    // (his eyes where the body has them now, and not by a list of heights: a child's, or of somebody who sits or bends, are lower)
    const to = this.with; let has = this.eyes.get(to); if (!has) { const s = this.get(to); this.eyes.set(to, (has = { pos: s.pos, get eyes() { return s.eyes; } })); }
    return view.lens(dt, { who: has, speaks: said === 'tao' ? 'hero' : 'who', choices: line === null && TALKS[talk].steps.some((x) => 'choice' in x), others: [...this.shown].filter((w) => w !== to).map((w) => this.get(w).pos) });
  }
  tick(dt: number): void { for (const who of this.shown) { const s = this.all.get(who)!, to = s.st.mode === 'sit' || this.hung.has(who) || (this.set.has(who) && this.within(s.pos)) ? s.pos.y : this.floor(s.pos.x, s.pos.z, s.pos.y); s.tick(dt); s.pos.y += (to - s.pos.y) * Math.min(1, dt * 14); } }
  draw(dt: number): void { for (const who of this.shown) { const s = this.all.get(who)!; if (this.talk !== null || this.hung.has(who)) this.afar.back(s); else if (this.afar.takes(who, s, this.roles.get(who)!)) continue; s.draw(dt); } }
  stop(): void { this.afar.stop(); for (const s of this.all.values()) s.stop(); this.all.clear(); this.shown.clear(); this.game.extras.delete(this); }
}
