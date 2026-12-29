import type { Vec } from '../../core/hook';
import type { Quest } from '../../mmo/state';
import type { Offer, Running, Zone } from '../open';
import { streetLife } from '../street-life';
import { Instrument } from './hands';
import type { Show } from './scenery';
import { settle, take, turn, type Life, type Ticket, type Work } from './work';

export interface Clue {
  at: string;
  word: string;
  /** Other districts can read the same choice. Omit a line to remove the offer. */
  read: (life: Life, hour: number) => string | undefined;
}
export interface Lane {
  name: string;
  /** The main story may still own the street. Never invite someone behind a shutter. */
  open?: () => boolean;
  scene?: () => Promise<{ show: Show }>;
  stops: Readonly<Record<string, Vec>>;
  work: readonly Work[];
  clues?: readonly Clue[];
}

/** Orders are light enough to keep in the quest book across the entire city. Only the closest
 * hands have prompts. District meshes, residents and their poses have their own streaming life. */
export function lanes(o: Zone, streets: readonly Lane[]): Running {
  const life = streetLife(o.visit), { mmo, game, visit } = o;
  const book = 'neighbourhood';
  const now = () => visit.city.clock.now;
  let active = true, refresh = 0, written = '';
  let near: Offer[] = [], here: Offer[] = [];
  const say = (text: string) => mmo.note({ type: 'say', text });

  function pay(work: Work): void {
    if (settle(life, work, (kind) => o.haul.gives(visit.earner.errand(kind), work.name, work.id))) o.soon();
  }

  function order(work: Work, t: Ticket, at: Vec, open?: () => boolean): Offer {
    const direct = t.started && t.direct && t.acts.length === 1;
    const act = (index: number) => {
      if (!active || !o.calm || (open && !open()) || !o.near(at, 2.5)) return;
      const result = take(life, work, t, index, now());
      if (!result) return;
      say(result.reply);
      if (result.changed) {
        game.sound('quest_step', at);
        pay(work);
        if (life.read(work.id)?.result && mmo.followed === work.id) mmo.follows?.(null);
        o.soon();
        collect();
      } else game.sound('table_tap', at);
    };
    return {
      id: work.id + '/' + t.occurrence + '/' + t.step, at, word: t.word, waits: t.waits ?? 6, reach: 2.25,
      hold: direct ? t.hold : undefined,
      press() {
        if (!active || !o.calm || (open && !open())) return;
        if (direct && t.tool) {
          const hand = new Instrument(work.id, t.tool);
          o.plays(hand.use(o, at), (how) => { if (how === 'done' && hand.done) act(0); });
          return;
        }
        if (direct) return act(0);
        o.menu((shut) => ({
          id: work.id, title: work.name, back: shut,
          rows: () => [
            { text: t.hint },
            ...t.acts.map((a, index) => ({ act: a.label, note: a.note, hold: a.hold, do: () => { shut(); act(index); } })),
            { act: 'Leave it for now', do: shut },
          ],
        }));
      },
    };
  }

  function collect(): void {
    const log: Quest[] = [], offers: Offer[] = [], clock = now(), hour = visit.hour;
    for (const lane of streets) {
      if (lane.open && !lane.open()) continue;
      for (const work of lane.work) {
        if (life.read(work.id)?.pending && o.calm) pay(work);
        const t = turn(life, work, clock);
        if (!t) continue;
        const at = lane.stops[t.at];
        if (!at) continue;
        if (t.started && work.kind !== 'secret') log.push({
          id: work.id, kind: 'side', state: 'running', away: true, name: work.name,
          area: lane.name, lines: [{ text: t.hint }], at,
        });
        if (!t.manual) offers.push(order(work, t, at, lane.open));
      }
      for (const q of lane.clues ?? []) {
        const at = lane.stops[q.at], line = q.read(life, hour);
        if (!at || !line) continue;
        offers.push({ id: lane.name + '/' + q.at, at, word: q.word, waits: 6, press() {
          if (active && o.calm) say(line);
        } });
      }
    }
    const text = JSON.stringify(log);
    if (text !== written) { written = text; mmo.log(book, log); }
    // Preserve offer identity across automatic updates. Open owns the time spent holding the button.
    near = counters(offers);
    around();
    refresh = 2;
  }

  /** A delivery may end at the same hatch where a different job begins. Give both a turn. */
  function counters(offers: Offer[]): Offer[] {
    const groups = new Map<string, Offer[]>();
    for (const q of offers) {
      const { x, y, z } = q.at, key = x + '/' + y + '/' + z;
      const list = groups.get(key);
      if (list) list.push(q); else groups.set(key, [q]);
    }
    return Array.from(groups.values(), (list) => {
      if (list.length === 1) return list[0];
      const { id, at } = list[0];
      return {
        id, at, word: list[0].word + '…', waits: Math.min(...list.map(q => q.waits ?? 6)), reach: 2.25,
        press() {
          if (!active || !o.calm) return;
          o.menu((shut) => ({
            id: 'counter/' + id, title: 'At this stop', back: shut,
            rows: () => list.map((q) => ({ act: q.word, hold: q.hold, do: () => { shut(); q.press(); } })),
          }));
        },
      };
    });
  }

  function around(): void {
    const next = near.filter((q) => o.near(q.at, 8));
    here = next.map((q) => q.hold ? here.find((old) => old.id === q.id && old.word === q.word && old.at === q.at) ?? q : q);
    o.offers(here);
  }

  let walk = 0;
  collect();
  return {
    tick(dt) {
      refresh -= dt;
      walk -= dt;
      if (refresh <= 0) collect();
      else if (walk <= 0) { walk = .16; around(); }
    },
    end() { active = false; mmo.log(book, []); o.offers([]); },
  };
}
