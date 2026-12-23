// An arena in a place of the city (Ground.arena): he pays to go in, men come in waves, and between two waves he may take the purse and stop. Whoever falls
// loses half of the purse and gets up again in the same room. The rules: src/life/arena.ts; who fights there: story/arenas; the room is the place's own.
import type { Playing } from '../../../pages/one/types';
import { ARENAS, Bout, ENTRY, FALL, settle, WAVES, type BoutEnd, type Floor } from '../../life/arena';
import { BoutBoard, waveOf, whoComes } from '../../life/bout-board';
import type { Vec } from '../../core/hook';
import { fieldOf } from '../../foes/field';
import type { Row } from '../../menu/data';
import type { Part } from '../open';
import arenaPart from '../parts/arena';

export interface ArenaAt { /** of story/arenas */ id: string; /** where he pays */ at: Vec; floor: Floor; /** where a man runs who has had enough */ exits?: readonly Vec[]; /** so many waves are beaten in this bout; null: nobody fights */ shows?(waves: number | null): void }
/** s that the end stays in the picture before the result */
const REST = 1.2;
export default {
  id: 'arena',
  begin(o) {
    const { arena } = o.ground, data = arena && ARENAS.get(arena.id); if (!arena || !data) return; const { game, visit, mmo } = o, { earner } = visit, saved = visit.file.hero.get(arenaPart), board = new BoutBoard(), ID = `arena ${arena.id}`; let now: Bout | null = null, waves = 0, says: BoutEnd | null = null, wait = 0;
    /* (a purse from a page that was closed in the middle) */ const had = settle(saved, earner); if (had.coins) mmo.note({ type: 'say', text: `Your purse from last time: ${had.coins} coins.` });
    fieldOf(o.fight).exits.push(...arena.exits ?? []);
    const shows = (): void => { o.marks(now ? [] : [{ id: ID, kind: 'activity', at: arena.at, name: saved.best[arena.id] ? `${data.name}: ${saved.best[arena.id]} waves` : data.name, done: false }]); o.offers(now ? [] : [{ id: ID, at: arena.at, reach: 2, word: `Fight for money, ${ENTRY} coins`, press: asks }]); };
    const begins = (): void => {
      if (!earner.spend(ENTRY)) { mmo.note({ type: 'say', text: `It costs ${ENTRY} coins to go in.` }); return; }
      const q = new Bout(data, o.fight, arena.floor, saved, earner, o.clock); let rest = 0; waves = 0;
      const playing: Playing = {
        stop() { if (o.fight.fighter.down) q.falls(); now = null; board.hide(); says = q.end; wait = REST; arena.shows?.(null); o.soon(); shows(); },
        tick(dt) {
          if (q.state !== 'over') q.tick(dt); if (q.wave !== waves) { waves = q.wave; game.sound('gong'); arena.shows?.(waves); o.soon(); }
          return q.state === 'over' ? ((rest += dt) > 0.3 || o.fight.fighter.down ? 'done' : 'on') : 'on';
        },
        use: () => (q.state === 'breath' && q.wave ? { at: game.hero.pos, word: `Take the ${q.purse.coins} coins and stop`, press: () => { q.leave(); } } : null),
        // (while they fight the opponent's bar stands where the board does: then the wave is counted in the corner)
        get count() { return q.state === 'fight' ? `${waveOf(q)}, ${q.left} left` : null; },
        draw() { board.draw(q); },
      };
      if (!o.plays(playing)) { earner.person.coins += ENTRY; return; }
      now = q; game.sound('coin', arena.at); arena.shows?.(0); board.begins(); o.soon(); shows();
    };
    const page = (rows: Row[], word: string): void => o.menu((shut) => ({ id: ID, title: data.name, back: shut, rows: () => [...rows, { act: word, main: true, do: () => { shut(); begins(); } }, { act: 'Leave', do: shut }] }));
    const asks = (): void => { const next = new Bout(data, o.fight, arena.floor, saved, earner, o.clock).next, best = saved.best[arena.id]; page([{ text: `They come in waves, and each one adds to your purse. Between two waves you may take it and stop. If you fall, ${Math.round((1 - FALL) * 100)} percent of it is gone.` }, { text: `First come ${whoComes(next)}. Who stands ${WAVES} waves earns more, once a day.${best ? ` Your best: ${best}.` : ''}`, quiet: true }], `Go in for ${ENTRY} coins`); };
    const result = (e: BoutEnd): void => page([{ text: `${e.how === 'fell' ? 'You fell' : e.how === 'won' ? 'You won, and stopped' : 'You stopped'} after ${e.waves} ${e.waves === 1 ? 'wave' : 'waves'}. You earn ${e.coins} coins.` }, ...(e.best && e.waves ? [{ text: 'Your best so far.', quiet: true }] : [])], `Once more for ${ENTRY} coins`);
    shows();
    return {
      // (after a fall only once he stands again)
      tick(dt) { if (!says || !o.calm || game.hero.dead || o.fight.fighter.down) return; if ((wait -= dt) > 0) return; const e = says; says = null; result(e); },
      end() { now = null; board.stop(); arena.shows?.(null); },
    };
  },
} satisfies Part;
