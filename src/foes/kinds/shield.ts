// The shield. Nothing gets through the front of it, heavy or light, and it turns slowly. Alone he pushes you about. Two of
// them lock edges and walk you backwards, and then the only ways are over, or past the end of the wall and round.
import { angDiff, TAU } from '../../core/rng';
import { flat, pack, way } from '../field';
import type { Blow, Foe } from '../foe';
import type { Act, Grip, Mind, OwnKind, Shown } from '../mind';

const COVER = 150 / 360 * TAU / 2, LOCK = 1.05, OPEN = 1.25;

class Shield implements Mind {
  readonly look: Shown = { stance: 'shield', k: 1 };
  swivel = 1.7;
  /** the shield is out of the way for so long (s) */
  private open = 0;
  /** the one whose left edge his right edge is locked to */
  beside: Foe | null = null;
  constructor(private f: Foe, private b: Grip) {}
  tick(): void { this.open -= 1 / 60; this.look.k = this.open > 0 || this.f.st === 'stagger' || this.f.st === 'broken' ? 0 : 1; }
  get locked(): boolean { const o = this.beside; return !!o && o.alive && !o.yielded && flat(o.pos, this.f.pos) < LOCK + 0.5; }
  fight(): boolean {
    const { f, b } = this, h = f.fight.hero.pos, w = way(f.pos, h);
    const wall = [f, ...pack(f, 'shield').filter((o) => o.st === 'fight' || o.st === 'attack')].sort((x, y) => x.id - y.id), i = wall.indexOf(f);
    this.beside = i > 0 ? wall[i - 1] : wall[1] ?? null;
    this.look.stance = this.locked ? 'locked' : 'shield';
    b.face(h, this.locked ? 1.1 : 1.7);
    if (w.d < 2.1 && b.ask('shove')) return true;
    if (w.d < 2.6 && b.ask('poke')) return true;
    if (i > 0) {
      // his place is at the first one's left hand, and nobody goes ahead of the wall
      const lead = wall[0], a = lead.facing + TAU / 4, s = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * LOCK, at = { x: lead.pos.x + Math.sin(a) * s, y: lead.pos.y, z: lead.pos.z + Math.cos(a) * s };
      if (flat(at, f.pos) > 0.12) b.go(at, Math.min(f.kind.speed * 1.4, 0.8 + flat(at, f.pos) * 3));
      return true;
    }
    // the first waits for the others, then walks: slowly, and never stops
    const behind = wall.slice(1).some((o) => flat(o.pos, f.pos) > LOCK * wall.length + 0.8);
    if (w.d > 1.3) b.go(f.fight.heroGround, w.d > 6 ? f.kind.speed : behind ? 0.6 : 1.7);
    return true;
  }
  during(act: Act, left: number): void { if (act.a.id === 'poke' && left < 0.3) this.open = 0.3; }
  blow(b: Blow) {
    const { f } = this;
    if (b.drop || this.open > 0 || f.st === 'stagger' || f.st === 'broken' || f.st === 'down' || f.st === 'air') return null;
    if (Math.abs(angDiff(f.facing, Math.atan2(-b.dx, -b.dz))) > COVER) return null;
    // it rings. A heavy blow drives him back a step, no more
    f.fight.emit({ type: 'clang' });
    return { amount: 0, poise: b.heavy ? 0.8 : 0.2, knock: b.heavy ? 2.5 : 0, blocked: true };
  }
  /** his shove met a blade: the shield goes wide */
  parried(near: boolean): void { if (near) this.open = OPEN; }
}

export const kind: OwnKind = {
  id: 'shield', family: 'company', name: 'Shield', zh: '盾牌手', levels: [4, 20], outline: 'A slab as tall as his chest with a slot in it, helmet over the top, boots under it. Two of them make a wall.',
  asks: 'Nothing goes through the front. Get behind him, land on him, or turn his shove aside.',
  hp: 0.7, speed: 3, keep: 1.6, poise: 4, radius: 0.46, height: 1.78,
  attacks: [
    { id: 'shove', name: 'Shove', strike: 'arc', from: [0, 2.2], wind: 0.75, recover: 0.8, cd: 2.4, mul: 0.6, reach: 1.7, arc: 90, lunge: 1.4, knock: 11 },
    { id: 'poke', name: 'Over the rim', strike: 'arc', from: [0, 2.7], wind: 0.8, recover: 0.8, cd: 2, mul: 1, reach: 2.2, arc: 40, lunge: 0.5, knock: 3 },
  ],
  mind: (f, b) => new Shield(f, b),
};
