// What one fight against one man was made of, blow by blow, told the same way in a counted fight (./by-keys.ts) and on the page (tools/walks/by-a-slow-hand.mjs brings
// this very file): so the two can be laid side by side. For each of his blows: when he began to slide before it landed, and whether it hit him all the same.
import type { Fight } from '../../src/combat/fight';
import type { Foe } from '../../src/foes/foe';

interface Blow { id: string; at: number; /** s from the first sign of it until it lands */ long: number; /** s before it lands that he began to slide; null: he did not */ slid: number | null; hurt: number; /** m, as it landed */ far: number }
export class Ledger {
  readonly blows: Blow[] = []; private act: unknown = null; private was = ''; private now: Blow | null = null; private readonly began: number; private last: number; private hp: number; private readonly dealt = { open: 0, shut: 0 }; private readonly times = { open: 0, shut: 0 };
  /** `open`: his guard is down just now */
  constructor(private readonly fight: Fight, private readonly foe: Foe, private readonly open: () => boolean = () => false) {
    this.began = this.last = fight.time; this.hp = foe.hp;
    fight.on((e) => { if (e.type === 'hurt' && e.tell.foe === foe) { const b = this.blows.filter((x) => x.id === e.tell.attack.id).pop(); if (b) b.hurt += e.amount; } });
  }
  /** once a tick, after the fight's */
  tick(): void {
    const { fight, foe } = this, { act } = foe, { st } = fight.hero, k = this.open() ? 'open' : 'shut'; this.times[k] += fight.time - this.last; this.last = fight.time; if (foe.hp < this.hp) this.dealt[k] += this.hp - foe.hp; this.hp = foe.hp;
    if (act && act !== this.act) this.blows.push((this.now = { id: act.a.id, at: act.tell.strikeAt, long: act.tell.strikeAt - fight.time, slid: null, hurt: 0, far: 0 })); this.act = act;
    const b = this.now; if (b && fight.time <= b.at) { b.far = Math.hypot(foe.pos.x - fight.hero.pos.x, foe.pos.z - fight.hero.pos.z); if (st === 'dodge' && this.was !== 'dodge') b.slid = b.at - fight.time; } this.was = st;
  }
  /** one line. `slid`: hit in so many of the blows he slid from; `stood`: and of those he did not; `lead`: the tenth, the half and the nine tenths of how early he slid */
  get text(): string {
    const { blows } = this, share = (l: readonly Blow[]): string => `${l.filter((b) => b.hurt > 0).length}/${l.length}`, ids = [...new Set(blows.map((b) => b.id))], lead = blows.flatMap((b) => (b.slid === null ? [] : [b.slid])).sort((a, b) => a - b), at = (q: number): string => (lead[Math.floor(lead.length * q)] ?? 0).toFixed(2);
    return JSON.stringify({ secs: Math.round(this.fight.time - this.began), slid: share(blows.filter((b) => b.slid !== null)), stood: share(blows.filter((b) => b.slid === null)), lead: `${at(0.1)} ${at(0.5)} ${at(0.9)}`, open: `${Math.round(this.dealt.open)} in ${this.times.open.toFixed(0)} s`, shut: `${Math.round(this.dealt.shut)} in ${this.times.shut.toFixed(0)} s`, by: Object.fromEntries(ids.map((id) => { const l = blows.filter((b) => b.id === id); return [id, `${share(l.filter((b) => b.slid !== null))}+${share(l.filter((b) => b.slid === null))} -${Math.round(l.reduce((s, b) => s + b.hurt, 0))} ${l.map((b) => b.long).sort((a, b) => a - b)[l.length >> 1]!.toFixed(2)}s`]; })) });
  }
}
/** for the page: it runs until the next one begins */
export function keeps(game: { fight: Fight; extras: Set<{ tick?(): void; stop(): void }> }, name: string): Ledger | null {
  const foe = game.fight.foes.find((f) => f.name === name && f.alive); if (!foe) return null; const book = new Ledger(game.fight, foe, () => ((foe as unknown as { mind?: { open?: number } }).mind?.open ?? 0) > 0);
  const it = { tick() { book.tick(); }, stop() {} }, w = globalThis as { ledger?: { tick?(): void; stop(): void } }; if (w.ledger) game.extras.delete(w.ledger); w.ledger = it; game.extras.add(it); return book;
}
