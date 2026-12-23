// On the sand (missions/m16-m20.md, M16, steps 5 and 6): six seconds to look at it with his own hands free; the plates by the door, and Zhen, who can count; the
// wheel, and the first evening that room has ever had; and Mr Tse in the front row, who winds it back.
import type { Beat, Game, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { GangRole } from '../../hero/gang';
import type { HeroState } from '../../hero/state';
import { among } from '../among';
import { Stands } from '../m10/sister';
import { flat, once } from '../m2/talks';
import { LATE } from '../m4/folk';
import { shot, Standing } from '../standing';
import { DAY, FILM, PRINTS, ROOM, WHEEL, type Day } from './beach';
import { SupperFilm } from './film';
import { ease, talk16, V } from './talk';

/** a bored man of thirty in a white shirt; and one of seventy-four in a very good overcoat */
const GUARD: GangRole = { ...LATE, seed: 1633, params: { ...LATE.params, age: 31, height: 1.77, build: 0.1, muscle: 0.4, face: {} }, outfit: { ...LATE.outfit, coat: { ...LATE.outfit.coat!, col: [0.78, 0.78, 0.74], hem: 0.86 }, hair: { col: [0.02, 0.018, 0.016], style: 'short' } } };
const TSE: GangRole = { ...LATE, seed: 1674, params: { ...LATE.params, age: 74, height: 1.7, build: 0.2 }, outfit: { ...LATE.outfit, coat: { ...LATE.outfit.coat!, col: [0.035, 0.032, 0.036], hem: 1.0 } } };
/** everything that stays from beat to beat on the sand; made as the place opens */
export const shored = once((game: Game) => {
  const find = (name: string) => game.scene.getObjectByName(name), day = find(DAY)?.userData.day as Day, film = new SupperFilm(find(FILM) as never), guard = new Standing(game.scene, GUARD, { x: ROOM.chair.x, y: 1.5, z: ROOM.chair.z, facing: 0 }), tse = new Standing(game.scene, TSE, { ...ROOM.tse, facing: Math.PI }); for (const s of [guard, tse]) { game.extras.add(s); game.light.edge?.on(s.body.group); s.idle = game.camera; } tse.st.mode = 'sit'; tse.st.seat = 0.36; tse.hide(true); game.extras.add({ draw() { if (day?.group.parent && day.k > 0.93) game.light.film = false; }, stop() { /* it goes with the place */ } });
  const it = { day, film, guard, tse, prints: find(PRINTS), wheel: find(WHEEL), sits(): void { Object.assign(guard.pos, { ...ROOM.chair, y: 1.5 }); guard.put(ROOM.chair.x, ROOM.chair.z, 0); guard.st.mode = 'sit'; guard.st.seat = 0.03; } }; it.sits(); return it;
});
const SHE = V(1.9, 0, 21.7), WATCHES = V(3.4, 0, 0.6), BY = V(4.9, 0, 21.4);

/** On their knees with an arm across their eyes. Then sand, white and warm, up to the wrists */
export const beach: Beat = ({ game }) => {
  const s = shored(game); s.day.at(0); s.film.show(false); s.sits(); if (s.prints) s.prints.visible = false; game.put('start'); const her = new Stands(game, V(-0.9, 0, 17.2), Math.PI); her.sheathed = true; her.looks = () => s.day.hangs; let t = 0, talk: Playing | null = null; const at = V(ROOM.plates.x, 0, 21.5);
  const speaks = (): Playing => { s.guard.st.mode = 'move'; s.guard.pos.y = 0; s.guard.put(BY.x, BY.z, Math.atan2(SHE.x - BY.x, SHE.z - BY.z)); her.to = null; Object.assign(her.pos, SHE); return among(game, 'm16/sun', { zhen: her as unknown as Standing, lifeguard: s.guard }, 'lifeguard', 'zhen'); };
  return {
    get hands() { return talk ? 'none' as const : 'walk' as const; }, get to() { return talk || t < 6 ? null : at; }, skip() { if (talk) talk.skip?.(); else t = 99; },
    tick(dt) { t += dt; if (t > 7 && !talk) { her.pace = 1.4; her.to = SHE; } if (!talk && (t > 90 || (t > 6 && flat(game.hero.pos, at) < 1.6))) talk = speaks(); return talk ? talk.tick(dt) : 'on'; },
    /** a lean, and no film: it follows him */ lens(dt) { if (talk) return talk.lens?.(dt) ?? null; if (t >= 6) return null; const h = game.hero.pos, e = ease(t / 6); return { ...shot(V(h.x + 0.5, h.y + 0.55 + 0.95 * e, h.z + 1.5 + 1.2 * e), V(h.x * 0.6 - 0.6, 3.4 + 2.2 * e, -14), 60, game.camera.aspect), hero: true }; },
    draw: (dt, k) => talk?.draw?.(dt, k), stop() { talk?.stop(); her.stop(); s.sits(); },
  } as Playing;
};

/** s that he winds */ export const WINDS = 20;
/** It is heavy, and it takes twenty seconds; and if he lets go, it stops. She stands in it and lets it go down her face */
export const wheel: Beat = ({ game, fresh }) => {
  const s = shored(game); if (fresh) game.put('plates'); s.day.at(0); s.film.show(false); s.sits(); if (s.prints) s.prints.visible = false; const her = new Stands(game, fresh ? WATCHES : SHE, Math.PI); her.to = WATCHES; her.pace = 1.5; her.sheathed = true; her.looks = () => s.day.hangs; const w = ROOM.wheel, { hero } = game; let k = 0, dark = -1, link = 0, held = false; const near = (): boolean => dark < 0 && flat(hero.pos, w) < 1.7 && hero.grounded;
  return {
    get hands() { return dark >= 0 && dark < 3.4 ? 'none' as const : 'walk' as const; }, get to() { return dark >= 0 ? null : V(w.x, 0, w.z + 0.9); }, get prompt() { return near() ? { text: 'Let it down', press: 'interact' as const, hold: WINDS, far: k } : null; }, skip() { k = 1; },
    tick(dt) {
      if (dark >= 0) { const was = dark; dark += dt; if (was < 2.2 && dark >= 2.2) { her.stop(); if (s.prints) s.prints.visible = true; } return dark > 5 ? 'done' : 'on'; }
      held = near() && game.hand.isHeld('interact'); if (held) { k = Math.min(1, k + dt / WINDS); if ((link -= dt) <= 0) { link = 0.62; game.sound('rattle', w); } } s.day.at(k); if (k >= 1) { dark = 0; game.sound('blackout_down', w); game.sound('thud', w); } return 'on';
    },
    body(): HeroState | null { if (!held && !(dark >= 0 && dark < 2)) return null; return { pos: V(w.x, hero.pos.y, w.z + 0.72), facing: Math.PI, vel: V(0, 0, 0), grounded: true, mode: 'move', armed: false, action: null, clip: null, blow: null, lookAt: s.day.hangs, stance: held ? 'winds' : null } as HeroState; },
    lens() { if (dark > 3.4 || (!held && dark < 0)) return null; const e = ease(k * 1.05), hang = s.day.hangs; if (dark >= 2.2) return shot(V(3.4, 1.5, -1.6), V(0.8, 0.2, 17), 52, game.camera.aspect); /* (behind the two of them, with the whole of the room before them; then her face) */ if (k > 0.42 && k < 0.72) return shot(V(WATCHES.x + 0.35, 1.52, WATCHES.z - 1.45), V(WATCHES.x, 1.48, WATCHES.z), 34, game.camera.aspect); if (game.camera.aspect < 1) return shot(V(6.2 - 0.4 * e, 2, 10.6 - e), V(3, 1.6 + Math.max(0, hang.y) * 0.32, -20), 60, game.camera.aspect); return shot(V(8.6 - 1.2 * e, 1.9, 5.8 - e), V(2.4, 1.6 + Math.max(0, hang.y) * 0.32, -20), 60, game.camera.aspect); },
    stop() { her.stop(); },
  } as Playing;
};

/** Not quite dark: the film. Mr Tse doesn't get up; and then he does, and winds it back */
export const supper: Beat = ({ game, fresh }) => {
  const s = shored(game); if (fresh) game.put('wheel'); s.day.at(1); s.film.show(true); s.film.stands = -1; s.sits(); if (s.prints) s.prints.visible = true; const { tse } = s; tse.hide(false); tse.st.mode = 'sit'; tse.pos.y = 0; tse.put(ROOM.tse.x, ROOM.tse.z, Math.PI); const at: Vec = V(ROOM.tse.x + 1.5, 0, ROOM.tse.z - 0.3); let talk: Playing | null = null, back = -1, said = false, seen = 0; const w = ROOM.wheel;
  return {
    get hands() { return talk || back >= 0 || seen < 4.2 ? 'none' as const : 'walk' as const; }, get to() { return talk || back >= 0 || seen < 4.2 ? null : at; }, skip() { if (back >= 0) back = 9; else if (talk) talk.skip?.(); else seen = 9; },
    tick(dt) {
      if (back >= 0) { const was = back; back += dt; if (Math.floor(was / 0.6) !== Math.floor(back / 0.6)) game.sound('rattle', w); s.day.at(1 - 0.62 * ease(back / 6.5)); if (back > 5.2) s.film.show(false); return back > 7 ? 'done' : 'on'; }
      seen += dt; if (!talk) { if (flat(game.hero.pos, tse.pos) < 2.2 && game.hero.grounded) talk = talk16(game, 'mr-tse', tse, 'mr-tse', { eyes: 1.12, looks: () => V(0, 8, ROOM.z0), line(l) { if (l === null && s.film.stands < 0 && said) s.film.stands = 0; said = l === 'minute' || said; if (l === 'winter' && s.film.stands < 0) s.film.stands = 0; }, lens: (l) => (l === 'sun' || (s.film.stands >= 0 && s.film.stands < 7) ? shot(V(ROOM.tse.x + 1.5, 1.15, ROOM.tse.z + 4.4), V(0.4, 6.6, ROOM.z0), 62, game.camera.aspect) : null) }); return 'on'; }
      if (talk.tick(dt) === 'on') return 'on'; talk.stop(); talk = null; back = 0; tse.st.mode = 'move'; tse.put(w.x, w.z + 0.75, Math.PI); game.sound('groan', w); return 'on';
    },
    draw(dt, k) { s.film.draw(dt); talk?.draw?.(dt, k); }, lens: (dt) => (back >= 0 ? shot(V(w.x + 2.4, 1.5, w.z + 4.2), V(w.x - 3.5, 2.1, -16), 54, game.camera.aspect) : talk ? talk.lens?.(dt) ?? null : seen < 4.2 ? shot(V(4.6 - 0.3 * seen, 1.35, 7.4), V(1.0, 6.6, ROOM.z0), 47, game.camera.aspect) : null), stop() { talk?.stop(); tse.hide(true); s.film.show(false); },
  } as Playing;
};
