// The hook man works a goods winch. Before he throws he lets a red rag run out on the line, as they do on the docks, so that
// nobody walks into it. The hook brings you to him, and his other hand has a wrench in it. The line can be cut while it is
// out. And if the hook bites a wall instead of you, the winch pulls all the same: it pulls him.
import { flat, way } from '../field';
import type { Foe } from '../foe';
import type { Act, Grip, Mind, OwnKind, Shown } from '../mind';

const RAG = 0.55;

class HookMan implements Mind {
  readonly look: Shown = { stance: 'coil', spent: false };
  swivel = 3;
  private rag = 0;
  private hauled: { x: number; z: number; left: number } | null = null;
  get winded(): boolean { return this.rag > 0 && this.rag < RAG + 0.1; }
  constructor(private f: Foe, private b: Grip) {}
  tick(): void { if (this.f.st !== 'fight' && this.f.st !== 'attack') { this.rag = 0; this.hauled = null; } }
  fight(): boolean {
    const { f, b } = this, h = f.fight.hero.pos, w = way(h, f.pos);
    b.face(h, 5);
    this.look.spent = false; this.look.line = null;
    if (w.d < 2.2) { this.rag = 0; this.look.stance = 'coil'; if (!b.ask('wrench')) b.step(w.x, w.z, 2.4); return true; }
    if (w.d > 4.5 && w.d < 13 && b.ready('hook') && f.nav.lineClear(f.pos, f.fight.heroGround)) {
      // the rag first: he stands still and you see it
      this.look.stance = 'rag';
      if ((this.rag += 1 / 60) >= RAG) b.ask('hook');
      return true;
    }
    this.rag = 0; this.look.stance = 'coil';
    if (w.d > 9) b.go(f.fight.heroGround, f.kind.speed); else if (w.d < 6) b.step(w.x, w.z, 3);
    else b.step(w.z, -w.x, 1.6);
    return true;
  }
  during(act: Act): void { this.look.line = act.a.id === 'hook' ? act.tell.to : null; this.look.stance = 'coil'; }
  strike(act: Act): boolean {
    const { f, b } = this, { a, tell, dir } = act;
    if (a.id !== 'hook') return false;
    if (act.shots === 0) {
      act.shots = 1; tell.flying++;
      const from = tell.at, far = Math.min(a.far!, flat(from, tell.to!) + 0.5);
      this.look.spent = true;
      f.fight.shots.fire({ by: f, tell, p: from, d: { ...dir }, speed: a.speed!, far, r: a.reach,
        onHero: () => { act.hit = true; if (f.fight.fighter.hurt(tell, f.damageMul(a), dir, 0, false)) f.fight.fighter.drag(f); },
        // it went into something solid: and now the winch turns
        onEnd: (at) => { if (!act.hit && flat(from, at) < a.far! - 0.6 && f.alive) this.hauled = { x: dir.x, z: dir.z, left: Math.max(0, flat(f.pos, at) - 1) }; } });
      return true;
    }
    if (tell.flying > 0) return true;
    this.look.line = null;
    if (this.hauled) {
      const v = 11, l = this.hauled;
      b.shove(l.x * v, l.z * v);
      if ((l.left -= v / 60) > 0) return true;
      this.hauled = null; act.over = true;
      f.crack(2.4);
      f.fight.emit({ type: 'clang' });
      return true;
    }
    act.over = true;
    return true;
  }
  struck(): void { this.rag = 0; this.look.line = null; }
}

export const kind: OwnKind = {
  id: 'hookman', family: 'works', name: 'Hook man', zh: '絞車佬', levels: [7, 12], outline: 'A drum of line as big as his chest on his back, one arm swinging a hook on a short end, a wrench in the other fist.',
  asks: 'Cut the line, or have a wall behind you when he throws, and step aside.',
  hp: 0.95, speed: 4.2, keep: 8, poise: 3, radius: 0.42, height: 1.8,
  attacks: [
    { id: 'hook', name: 'Winch hook', strike: 'pull', from: [4, 14], wind: 1, lock: 0.5, recover: 0.5, cd: 3.4, mul: 0.5, reach: 0.2, speed: 30, far: 16, sever: true, then: 'wrench' },
    { id: 'wrench', name: 'Wrench', strike: 'arc', from: [0, 2.4], wind: 0.75, recover: 0.95, cd: 1.6, mul: 1.3, reach: 2, arc: 90, lunge: 0.4, knock: 6 },
  ],
  mind: (f, b) => new HookMan(f, b),
};
