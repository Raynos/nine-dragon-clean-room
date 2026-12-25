// Nobody left to fight, in a beat that goes on until somebody is beaten: it would wait for ever. Whoever was to be fought fell through ground that wasn't there yet, was cleared away by something else or went back
// to sleep (mission 18's duel on floor forty, 24 December 2026: 200 s and nobody came). After five seconds the beat begins anew with all of its own, and says so on the console, for the walks count it.
import type { Playing } from '../../../pages/one/types';
import type { Fight } from '../../combat/fight';
import type { Foe } from '../../foes/foe';
import type { Waits } from './beats';

/** s that nobody is there */ export const ALONE = 5; /** so often for one beat: if it doesn't help then, it is something else */ export const MOST = 2;
/** what is played by beats (beats.ts) */ type Beaten = Playing & Partial<Pick<Waits, 'still'>> & { readonly beat?: string; anew?(): boolean };

export class Alone {
  /** those of this beat he has had against him */ private readonly saw = new Set<Foe>();
  private beat = ''; private lost = false; /** one of them is beaten, or has given up: what is waited for has happened, whoever is away now */ private won = false; private secs = 0; private often = 0; private on: Beaten | undefined;
  constructor(private readonly fight: Pick<Fight, 'foes' | 'on'> & { fighter: { alive: boolean } }, private readonly says: (what: string) => void = (what) => { console.warn(what); }) {
    /* (gone, and not by his hand. The city's own have a den, and are no beat's) */ fight.on?.((e) => { if (e.type !== 'kill' || e.foe.den) return; this.turns(); if (e.credited || e.foe.rewarded || e.foe.yielded) this.won = true; else if (this.on?.duel || /* (whoever fell to his death is dead, and the men after him are still to come) */ e.cause === 'lost') this.lost = true; });
  }
  tick(dt: number, p?: Playing): void {
    this.on = p as Beaten | undefined; this.turns(); const is = this.on; if (!is?.anew || !is.beat) return;
    // (a duel needs one who is awake; where men are waited for, one who still sleeps will come)
    const { fight, saw } = this, own = fight.foes.filter((f) => !f.den && f.alive), up = own.some((f) => is.duel ? f.awake || f.yielded : true); for (const f of own) if (f.awake) saw.add(f); for (const f of saw) if (f.yielded) this.won = true;
    if (!this.lost) for (const f of saw) if (f.alive && !f.yielded && (f.gone || (is.duel && !f.awake))) { this.lost = true; break; }
    if (up) this.lost = false; if (up || !this.lost || (is.duel && this.won) || is.film || !(is.duel || is.still) || (is.hands ?? 'all') !== 'all' || !fight.fighter.alive) { this.secs = 0; return; }
    if ((this.secs += dt) < ALONE || this.often >= MOST) return; const { beat } = this, often = this.often + 1; if (!is.anew()) return;
    this.begins(beat); this.often = often; this.says(`set in anew: nobody was left to fight in "${beat}" for ${ALONE} s`);
  }
  /** (she can be gone in the very first tick of the beat, before this one has seen that it is on) */
  private turns(): void { const beat = this.on?.beat ?? ''; if (beat !== this.beat) this.begins(beat); }
  private begins(beat: string): void { this.beat = beat; this.lost = false; this.won = false; this.secs = 0; this.often = 0; this.saw.clear(); }
}
