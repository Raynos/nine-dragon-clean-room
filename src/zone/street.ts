// What stands in a street because of what this hero did. It is worked out from his story and never saved, so after a
// reload it is the same street. While he looks on, a place keeps its old face until he has gone.
import type { Facts } from './goals';
import type { Leaves } from './quest';
import { AWAY, type Quests } from './quests';

export class Streets {
  private readonly shown = new Map<string, readonly string[]>();
  private ears: ((at: string, shows: readonly string[]) => void)[] = [];
  /** as he finds the city when he comes in */
  constructor(private readonly quests: Quests) {
    const { quests: all, leaves } = quests.book; for (const s of [...all.flatMap((q) => q.street ?? []), ...leaves.streets]) { const own = this.all.get(s.at); if (own) own.push(s); else this.all.set(s.at, [s]); }
    for (const at of this.places()) this.shown.set(at, this.due(at).shows);
  }
  onChange(f: (at: string, shows: readonly string[]) => void): void { this.ears.push(f); }

  /** every place that changes: by one quest, and by the story as a whole */
  private readonly all = new Map<string, Leaves['streets'][number][]>();
  places(): string[] { return [...this.all.keys()]; }
  /** what his story says should stand there */
  private due(at: string): { shows: readonly string[]; now: boolean } {
    const looks = (this.all.get(at) ?? []).flatMap((s) => s.looks.find((l) => this.quests.holds(l.when)) ?? []);
    return { shows: [...new Set(looks.flatMap((l) => l.shows))].sort(), now: looks.some((l) => l.now) };
  }
  /** what somebody wears by now, that they did not at the start: a cut sleeve, a scar */
  wears(who: string): string[] {
    const on = (this.quests.book.leaves.people[who] ?? []).filter((x) => this.quests.holds(x.when));
    return on.filter((x) => !on.some((y) => y.over === x.wears)).map((x) => x.wears);
  }
  /** what stands there now */
  at(place: string): readonly string[] { return this.shown.get(place) ?? []; }
  tick(f: Pick<Facts, 'near'>): void {
    for (const at of this.all.keys()) {
      const { shows, now } = this.due(at), was = this.at(at);
      if ((shows.length === was.length && shows.every((x, i) => x === was[i])) || (!now && f.near(at, AWAY, AWAY))) continue;
      this.shown.set(at, shows);
      for (const ear of this.ears) ear(at, shows);
    }
  }
}
