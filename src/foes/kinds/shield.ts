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
    if (i > 0) {
      // his place is at the first one's hand: he looks where that one looks, goes with him, and strikes from there only
      const lead = wall[0], a = lead.facing + TAU / 4, s = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * LOCK, at = { x: lead.pos.x + Math.sin(a) * s, y: lead.pos.y, z: lead.pos.z + Math.cos(a) * s }, off = flat(at, f.pos);
      b.face(off > 1.5 ? h : { x: f.pos.x + Math.sin(lead.facing) * 5, y: f.pos.y, z: f.pos.z + Math.cos(lead.facing) * 5 }, 3);
      if (off < 0.5 && lead.st === 'fight' && w.d < 2.6 && b.ask('poke')) return true;
      if (off > 0.08) b.go(at, Math.min(f.kind.speed * 1.5, 0.6 + off * 4));
      return true;
    }
    // the middle of the wall is what faces you, not the first man in it
    const left = f.facing + TAU / 4, mid = wall.length === 2 ? LOCK / 2 : 0, to = { x: f.fight.heroGround.x - Math.sin(left) * mid, y: f.fight.heroGround.y, z: f.fight.heroGround.z - Math.cos(left) * mid };
    b.face(w.d < 2 ? h : to, this.locked ? 1.2 : 1.7);
    // in a wall he pushes and the others reach over the rim
    if (w.d < 2.1 && b.ask('shove')) return true;
    if (w.d < 2.6 && wall.length < 2 && b.ask('poke')) return true;
    // the first waits for the others, then walks: slowly, and never stops
    const behind = wall.slice(1).some((o) => flat(o.pos, f.pos) > LOCK * wall.length + 0.8);
    if (w.d > 1.5 && flat(to, f.pos) > 1.1) b.go(to, w.d > 6 ? f.kind.speed : behind ? 0.6 : 1.7);
    return true;
  }
  /** to reach over the rim he has to lean out from behind it: just before the poke lands and for a moment after */
  during(act: Act, left: number): void { if (act.a.id === 'poke' && left < 0.25) this.open = 0.75; }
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
  id: 'shield', family: 'company', name: 'Shield', zh: '盾牌手', levels: [3, 20], outline: 'A slab as tall as his chest with a slot in it, helmet over the top, boots under it. Two of them make a wall.',
  asks: 'Nothing goes through the front. Get behind him, land on him, cut as he leans out to poke, or turn his shove aside.',
  hp: 0.58, speed: 3, keep: 1.6, poise: 4, radius: 0.46, height: 1.78,
  attacks: [
    { id: 'shove', name: 'Shove', strike: 'arc', from: [0, 2.2], wind: 0.75, recover: 0.8, cd: 2.4, mul: 0.6, reach: 1.7, arc: 90, lunge: 0.6, knock: 11 },
    { id: 'poke', name: 'Over the rim', strike: 'arc', from: [0, 2.7], wind: 0.8, recover: 0.8, cd: 2, mul: 1, reach: 2.2, arc: 40, lunge: 0.5, knock: 3 },
  ],
  mind: (f, b) => new Shield(f, b),
};
