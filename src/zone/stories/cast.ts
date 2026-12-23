// The people of the side stories in one place: they stand, sit, walk a few steps, look at him and speak with their hands. Made one after the other
// before they are wanted, so that nobody costs a jolt. And the lens for a talk (game/talk-view.ts).
import type { Extra, Game, Lens } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { G_PLATFORM, G_WORLD } from '../../core/physics';
import { type InTalk, TalkView } from '../../game/talk-view';
import { headed, Standing } from '../../one/standing';
import { TALKS } from '../../talk/book';
import { isLine } from '../../talk/data';
import { partsOf } from '../../yard/parts';
import type { Role } from './story';

export interface Spot { x: number; z: number; /** left out: the ground there */ y?: number; facing: number; /** the height of what he sits on (m) */ sits?: number }
/** whoever says that line of that talk */
const speaker = (talk: string, line: string | null): string | null => { const s = line === null ? null : TALKS[talk]?.steps.find((q) => isLine(q) && q.id === line); return s && isLine(s) ? s.who : null; };
/** whose words stand on the screen while he chooses: the last ones before the choice. Null: his own, or nobody's */
const asks = (talk: string): string | null => { const all = TALKS[talk]?.steps ?? [], n = all.findIndex((s) => 'choice' in s), s = all.slice(0, Math.max(0, n)).filter(isLine).at(-1); return s && s.who !== 'tao' ? s.who : null; };

export class Cast implements Extra {
  private readonly all = new Map<string, Standing>(); private readonly shown = new Set<string>(); private readonly floors = new Map<string, number>(); private talk: string | null = null;
  constructor(readonly game: Game) { game.extras.add(this); }
  async makes(who: string, role: Role, makes: (o: Standing['body']['group']) => Promise<void>): Promise<void> {
    if (this.all.has(who)) return; const parts = await partsOf(role), s = new Standing(this.game.scene, role, { x: 0, z: 0, facing: 0 }, { parts, holds: true });
    s.body.group.visible = false; s.looks = () => (this.far(who) < 7 ? this.game.hero.pos : null); s.speaks = () => this.talk !== null && speaker(this.talk, this.game.line) === who; this.all.set(who, s); this.tall.set(who, role.params?.height ?? 1.7);
    (this.game.light as { edge?: { on(o: unknown): void } }).edge?.on(s.body.group); if (role.face) void headed(s.body, role.face); await makes(s.body.group);
  }
  get(who: string): Standing { const s = this.all.get(who); if (!s) throw new Error(`nobody has made ${who}`); return s; }
  has(who: string): boolean { return this.shown.has(who); }
  /** the floor under a point, no more than a step over it */
  floor(x: number, z: number, near: number): number { const hit = this.game.fight.phys.cast(x, near + 1.2, z, 0, -1, 0, 4, G_WORLD | G_PLATFORM); return hit ? near + 1.2 - hit.t : near; }
  put(who: string, at: Spot): Standing {
    const s = this.get(who); s.put(at.x, at.z, at.facing); s.pos.y = at.y ?? this.floor(at.x, at.z, s.pos.y); s.st.mode = at.sits === undefined ? 'move' : 'sit'; s.st.seat = at.sits; s.body.group.visible = true; this.shown.add(who); return s;
  }
  hide(...who: string[]): void { for (const w of who) { this.shown.delete(w); const s = this.all.get(w); if (s) s.body.group.visible = false; } }
  far(who: string): number { const p = this.all.get(who)!.pos, h = this.game.hero.pos; return Math.hypot(p.x - h.x, p.y - h.y, p.z - h.z); }
  talks(id: string | null): void { this.talk = id; this.with = null; this.view?.stop(); this.view = null; }
  private view: TalkView | null = null; private with: string | null = null; private readonly eyes = new Map<string, InTalk>(); /** m, from the feet up */ private readonly tall = new Map<string, number>();
  /** one picture of the open talk: whoever has the word, or whom he answers */
  lens(dt: number, who: string): Lens | null {
    const { talk, game } = this; if (talk === null) return null; const { line } = game, said = line === null && this.with !== null ? asks(talk) : speaker(talk, line), view = (this.view ??= new TalkView(game)); if (said !== null && this.shown.has(said)) this.with = said; else if (this.with === null) this.with = who;
    const to = this.with, sits = this.get(to).st.mode === 'sit', /* (a child's eyes are lower) */ small = this.tall.get(to)! < 1.45, eyes = small ? this.tall.get(to)! * (sits ? 0.72 : 0.9) : sits ? 0.76 + (this.get(to).st.seat ?? 0.44) : 1.55; let has = this.eyes.get(to); if (!has || has.eyes !== eyes) this.eyes.set(to, (has = { pos: this.get(to).pos, eyes }));
    return view.lens(dt, { who: has, speaks: said === 'tao' ? 'hero' : 'who', choices: line === null && TALKS[talk].steps.some((x) => 'choice' in x), others: [...this.shown].filter((w) => w !== to).map((w) => this.get(w).pos) });
  }
  tick(dt: number): void { for (const who of this.shown) { const s = this.all.get(who)!, to = s.st.mode === 'sit' ? s.pos.y : this.floor(s.pos.x, s.pos.z, s.pos.y); s.tick(dt); s.pos.y += (to - s.pos.y) * Math.min(1, dt * 14); } }
  draw(dt: number): void { for (const who of this.shown) this.all.get(who)!.draw(dt); }
  stop(): void { for (const s of this.all.values()) s.stop(); this.all.clear(); this.shown.clear(); this.game.extras.delete(this); }
}
