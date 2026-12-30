// Let the ordinary seller stop work and follow the courier's hands.
// Crowd posts keep the seller at the counter. Fear and shelter take priority.
import type { Game } from '../../../../pages/one/types';
import { street, type Called } from '../../people';
import { KiteHands } from './kite-hands';
import { hawker, peg } from './kite-stall';
import type { Silk } from './silk';

const id = 'dragon-gate/stall-1';
const salute = { x: -38, y: 278, z: 94 };

export class KiteSeller {
  private readonly face = { x: 0, y: 0, z: 0 };
  private post: Called | null = null;
  private age = 0;
  private hands: KiteHands | null = null;
  private silk: Silk | null = null;
  private together = false;
  constructor(private readonly game: Game) {}

  private show(p: Called): void {
    this.clear();
    if (street.posts.has(id)) return;
    this.post = p;
    this.age = 0;
    street.posts.set(id, p);
  }

  private courier() {
    const { x, y, z } = this.game.hero.pos;
    this.face.x = x; this.face.y = y + 1.56; this.face.z = z;
    return this.face;
  }

  wave(): void {
    this.silk = null;
    this.show({ ...hawker, job: 'wave', look: this.courier() });
  }

  hang(which: Silk, both: boolean): void {
    this.silk = which;
    this.together = both;
    const look = peg[which].at, acting = new KiteHands(which, both);
    this.show({ ...hawker, pose: 'proud', look, acting });
    this.hands = acting;
    this.game.sound('lantern-bamboo', look);
    street.turns?.(look, both ? 2.4 : 1.28);
  }

  tick(dt: number): void {
    const p = this.post;
    if (!p) return;
    if (street.posts.get(id) !== p) return this.clear();
    const before = this.age, t = this.age += dt;
    if (!this.silk) {
      if (t > 3) return this.clear();
      this.courier();
      return;
    }
    if (before < .64 && t >= .64) this.game.sound('lantern-paper', p.look);
    if (t > (this.together ? 5.85 : 2.85)) return this.clear();
    this.hands?.at(t);
    if (this.together && t > 1.98) {
      p.look = salute;
      p.job = 'cheer';
      p.pose = null;
    } else if (t > 1.05) {
      p.pose = this.together ? 'flings' : 'laughs';
      p.look = this.courier();
    }
  }

  clear(): void {
    if (this.post && street.posts.get(id) === this.post) street.posts.delete(id);
    this.hands = null;
    this.post = null;
  }
}
