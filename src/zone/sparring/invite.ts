import type { Playing } from '../../../pages/one/types';
import type { Row } from '../../menu/data';
import { stands } from '../city/now';
import type { Running, Zone } from '../open';
import sparring, { type Scores } from '../parts/sparring';
import type { WorkPoint } from '../rooms/street/work';
import { faces } from '../shops/stand';
import { onFloor, ready, REACH } from './floor';
import { partner, rematch } from './partners';
import { Round, type Mode, type Result, type Score } from './round';

const seconds = (tenths: number) => (tenths / 10).toFixed(1) + ' s';

function record(s: Scores, r: Score, won: boolean): boolean {
  if (!won) { s.losses++; return false; }
  s.wins++;
  const key = r.clean ? 'clean' : 'best', before = s[key];
  if (!before || r.tenths < before) s[key] = r.tenths;
  return !!before && r.tenths < before;
}

/** The closed menu and the street both lose their claim on departure.
 * No timers, listeners, bodies or per-frame work while the mat is empty. */
export function invite(o: Zone, points: readonly WorkPoint[]): Running {
  const { game, fight } = o, { rooms } = o.visit.file.mine.get(sparring);
  const floors = points.map(q => ({ q, person: partner(q.id) }));
  type Floor = typeof floors[number];
  let ended = false, ticket = 0, round: Round | undefined;
  const say = (text: string) => o.mmo.note({ type: 'say', text });
  const free = () => !game.hero.how && !game.hero.busy;
  const here = (q: WorkPoint) => !ended && !round && o.calm && !game.hero.dead && !fight.fighter.down &&
    stands(o.place) && onFloor(q, game.hero.pos);

  function offer(): void {
    if (ended) return;
    o.marks(floors.map(({ q, person }) => ({
      id: 'spar/' + q.id, at: q.at, kind: 'activity', over: null,
      name: 'Spar with ' + person.name, done: !!rooms[q.id]?.wins,
    })));
    o.offers(floors.map(f => ({
      id: 'spar/' + f.q.id, at: f.q.at, reach: REACH, waits: 5, shut: false,
      word: 'Spar with ' + f.person.name,
      press() {
        if (!o.near(f.q.at, REACH) || !here(f.q)) return;
        if (!free()) { say('Come back with both hands free.'); return; }
        menu(f);
      },
    })));
  }

  function menu(f: Floor, outcome?: { won: boolean; result: string; tip: string; improved: boolean }): void {
    const { q, person } = f, s = rooms[q.id], issued = ++ticket;
    const records = [
      s && 'Won ' + s.wins + ' of ' + (s.wins + s.losses),
      s?.best && 'Best ' + seconds(s.best),
      s?.clean && 'Clean ' + seconds(s.clean),
    ].filter(Boolean).join(' · ');
    o.menu(shut => {
      function close(): boolean {
        if (issued !== ticket || ended) return false;
        ++ticket;
        shut();
        return true;
      }
      const rows: Row[] = [
        { text: outcome ? (outcome.won ? person.reply : outcome.tip) : person.hello },
        { text: 'Parry for a point, or make me miss and cut back. First to three. No stakes or wounds.', quiet: true },
      ];
      if (records) rows.push({ text: (outcome?.improved ? 'New best! ' : '') + records, quiet: !outcome?.improved });
      rows.push({ act: outcome ? 'Spar again' : 'Start sparring', main: true, do: () => {
        if (close()) start(f, outcome && !outcome.won ? 'slow' : 'spar');
      }, note: outcome && !outcome.won ? 'Slower swings this time' : 'Step out to stop' });
      if (s?.wins) rows.push({ act: 'Clean round', note: 'Faster. Win 3–0. Each win shifts the order.', do: () => {
        if (close()) start(f, 'clean');
      } });
      rows.push({ act: 'Leave', do: close });
      return {
        id: 'spar/' + q.id, title: outcome?.result ?? 'Spar with ' + person.name,
        rows: () => rows, back: close,
      };
    });
  }

  function start(f: Floor, mode: Mode): void {
    const { q, person } = f;
    if (!here(q) || !free()) return;
    const spot = ready(fight, q);
    if (!spot) { say('Find your footing near the middle of the mat.'); return; }
    let playing: Round | undefined, result: Result | null = null;
    const bout: Playing = {
      hands: 'all', duel: true,
      get count() { return playing?.count; },
      use: () => ({ at: q.at, word: 'End spar', press: () => { result = 'left'; } }),
      tick() {
        if (ended || !playing || game.hero.dead || !stands(o.place)) return 'lost';
        result ??= playing.outcome();
        return result ? 'done' : 'on';
      },
      stop() {
        playing?.end();
        if (round === playing) round = undefined;
      },
    };
    if (!o.plays(bout, how => {
      if (ended) return;
      if (how !== 'done' || !playing || !result || result === 'interrupted') { offer(); return; }
      if (result === 'left' || result === 'rest') {
        offer();
        say(result === 'left' ? 'Spar ended. Come back any time.' : 'Time for a breather. No score.');
        return;
      }
      const won = result === 'won', s = rooms[q.id] ??= { wins: 0, losses: 0 };
      const improved = record(s, playing, won);
      offer();
      game.sound(won ? 'gong' : 'table_tap', q.at);
      o.soon();
      const score = playing.you + '–' + playing.them;
      const title = won ? 'Won ' + score + ' · ' + seconds(playing.tenths) : person.name + ' wins · ' + score;
      if (here(q)) menu(f, { won, result: title, tip: playing.tip, improved });
      else say(title);
    })) return;
    o.offers([]);
    o.marks([]);
    const opponent = mode === 'clean' ? rematch(person, rooms[q.id].wins) : person;
    playing = round = new Round(fight, q, opponent, spot, mode);
    faces(o, spot.at);
    game.sound('table_tap', q.at);
  }

  offer();
  return {
    end() {
      if (ended) return;
      ended = true;
      ++ticket;
      round?.end();
      round = undefined;
      o.offers([]);
      o.marks([]);
    },
  };
}
