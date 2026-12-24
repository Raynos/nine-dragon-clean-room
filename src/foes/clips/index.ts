// Which clip each kind of foe has for each of his blows, how he stands between them, and where in the clip his fight has him.
// The clips themselves: street.ts, guards.ts, works.ts, blades.ts and long.ts, in the format of hero/anim/blows.ts. A kind or a blow that is not here has
// no clip of its own yet, and plays whatever a plain foe plays. (The spear's shaft is written, but his left elbow turns over in it: not used until it is mended.)
import type { Blow } from '../../hero/anim/blows';
import { M } from '../../metrics';
import { strideIn } from '../foe';
import { BLADES } from './blades';
import { GUARDS } from './guards';
import { HOOK } from './hook';
import { WINCHMAN } from './winchman';
import { LONG } from './long';
import { LUK_CLIPS } from './luk';
import { TSANG_CLIPS } from './tsang';
import { SHEK_CLIPS } from './shek';
import { LIN_CLIPS } from './lin';
import { LO_CLIPS } from './lo';
import { STREET } from './street';
import { SUNG_CLIPS } from './sung';
import { SZE_CLIPS } from './sze';
import { WAITS } from './waits';
import { WORKS } from './works';
import { YIP_CLIPS } from './yip';
import { YIU_CLIPS } from './yiu';
import { SIU_CLIPS } from './siu';
import { DROPPER_CLIPS } from './dropper';
import { FOK_CLIPS } from './fok';
import { CHOW_CLIPS } from './chow';
import { YEUNG_CLIPS } from './yeung';
import { TSUI_CLIPS } from './tsui';
import { MAK_CLIPS } from './mak';

const ALL: Readonly<Record<string, Blow>> = { ...STREET, ...GUARDS, ...WORKS, ...HOOK, ...WINCHMAN, ...BLADES, ...LONG, ...WAITS, ...LUK_CLIPS, ...TSANG_CLIPS, ...SHEK_CLIPS, ...YIP_CLIPS, ...LO_CLIPS, ...SUNG_CLIPS, ...LIN_CLIPS, ...MAK_CLIPS, ...SZE_CLIPS, ...YIU_CLIPS, ...CHOW_CLIPS, ...FOK_CLIPS, ...SIU_CLIPS, ...DROPPER_CLIPS, ...YEUNG_CLIPS, ...TSUI_CLIPS };
/** Whoever waits holds his blade with a straight wrist. Guns have an upper side, and what is round or nothing needs no easing */
const GUNS = /^(toll|rifle|marksman|slinger|torch|grenade)_/;
export const FOE_BLOWS: Readonly<Record<string, Blow>> = Object.fromEntries(Object.entries(ALL).map(([k, b]) => [k, b.loop ? (GUNS.test(k) || b.round || b.empty ? b : { ...b, eases: true }) : b.runs ? b : { ...b, braces: true }]));

export interface FoeClips { /** the first key of this clip is how he carries himself between blows */ rest: string; /** by the blow's own id (foes/kinds) */ blows: Readonly<Record<string, string>>; /** the same for a stance of its own mind's (mind.ts, Shown) */ stances?: Readonly<Record<string, string>>; /** and instead of those while its `k` is over 0 */ heavy?: Readonly<Record<string, string>>; /** blows that are none of his body's: he stands on as he stood, and looks where they come from */ glances?: readonly string[]; /** stances on something the rules put him on, high over the ground they know */ perched?: readonly string[]; /** the stance in which he lies on his back, and stays there */ lies?: string; /** the second, the fourth time running that he strikes the same blow: the way back */ again?: Readonly<Record<string, string>>; /** while it is somebody else's turn: each man of a crew one of these */ calm?: readonly string[]; /** (calm: only while he has seen nobody, or it is not his turn; without it, as `waits`) */ waits?: readonly string[] }
export const FOE_CLIPS: Readonly<Record<string, FoeClips>> = {
  cleaver: { rest: 'cleaver_chop', waits: ['cleaver_itch', 'cleaver_dares', 'cleaver_itch'], blows: { chop: 'cleaver_chop', again: 'cleaver_again', bury: 'cleaver_bury' } },
  docker: { rest: 'docker_heave', waits: ['docker_rolls'], blows: { heave: 'docker_heave', charge: 'docker_charge' } },
  runner: { rest: 'runner_whistle', calm: ['runner_hops'], blows: { whistle: 'runner_whistle' } },
  baton: { rest: 'baton_swing', waits: ['baton_wait', 'baton_shoulder'], blows: { swing: 'baton_swing', high: 'baton_high' } },
  // (his rules: src/kit/sergeant.ts)
  sergeant: { rest: 'sergeant_over', calm: ['sergeant_waits'], blows: { over: 'sergeant_over', flat: 'sergeant_flat' }, stances: { spread: 'sergeant_spread' } },
  // (his rules: src/one/m8/shek.ts)
  shek: { rest: 'shek_rest', blows: { high: 'shek_high', low: 'shek_low', shoulder: 'shek_shoulder' }, stances: { taut: 'shek_taut', hands: 'shek_hands', soaks: 'shek_soaks', caught: 'shek_caught', walks: 'shek_rest', sweeps: 'shek_sweeps', sits: 'shek_sits', pushes: 'shek_pushes' } },
  // (her rules: src/one/m12/yip.ts)
  yip: { rest: 'yip_points', blows: { thrust: 'spear_thrust', long: 'yip_long', shaft: 'yip_shaft' }, stances: { points: 'yip_points', gives: 'yip_gives', open: 'yip_open', pushes: 'yip_pushes', turned: 'yip_turned', knee: 'yip_knee', ball: 'yip_points' } },
  // (her rules: src/one/m10/lo.ts)
  lo: { rest: 'lo_holds', blows: { one: 'lo_one', two: 'lo_two', three: 'lo_three', edge: 'lo_edge', black: 'lo_black', flick: 'lo_flick', push: 'lo_push' }, again: { flick: 'lo_flick_back' }, stances: { lo_holds: 'lo_holds', lo_open: 'lo_open', lo_walks: 'lo_walks', lo_picks: 'lo_picks', lo_dips: 'lo_dips', lo_looks: 'lo_looks', lo_listens: 'lo_listens' } },
  // (her rules: src/one/m9/sung.ts; which stroke it is, a lie or one of the three, she says herself)
  sung: { rest: 'sung_rest', blows: { head: 'sung_head', arm: 'sung_arm', leg: 'sung_leg' }, stances: { sung_lie: 'sung_lie', sung_rest: 'sung_rest', sung_open: 'sung_open', sung_baits: 'sung_baits', sung_watches: 'sung_watches', sung_fooled: 'sung_fooled', sung_offers: 'sung_offers', sung_pays: 'sung_pays', sung_hop: 'sung_hop', sung_catch: 'sung_catch' } },
  // (her rules: src/one/m15/sze.ts)
  sze: { rest: 'sze_stands', blows: { ankles: 'sze_ankles', head: 'sze_head', knife: 'sze_knife' }, stances: { stands: 'sze_stands', open: 'sze_open', braced: 'sze_braced', winds: 'sze_winds', hauled: 'sze_hauled' } },
  // (her rules: foes/bosses/chow.ts. They name the sides as he sees them: his left is her right arm. Which elbow it is her mind says)
  // (his rules: foes/bosses/yeung.ts. In the third round his cup stands on the table, and so he stands otherwise)
  yeung: { rest: 'yeung_cup', blows: { long: 'yeung_long', turn: 'yeung_turn', free: 'yeung_free', first: 'yeung_first', second: 'yeung_second', third: 'yeung_third' }, stances: { cup: 'yeung_cup', puts: 'yeung_cup', both: 'yeung_both', open: 'yeung_open', spent: 'yeung_spent', done: 'yeung_done' } },
  // (his rules: foes/bosses/mak.ts. In the frame of the last door he stands otherwise, for he has no room)
  mak: { rest: 'mak_guard', blows: { mallet: 'mak_mallet', all: 'mak_all', poke: 'mak_poke' }, stances: { frame: 'mak_frame', spent: 'mak_spent' } },
  // (their rules: foes/bosses/pui.ts. Four people take turns in it: how each stands goes by who he is, with the clips of those who hold the like)
  pui: { rest: 'baton_wait', blows: { bar: 'baton_high', axe: 'cleaver_bury', hook: 'pole_down', nozzle: 'baton_swing' }, stances: { pui: 'baton_swing', chung: 'cleaver_chop', hoi: 'pole_down', wai: 'baton_wait', leaves: 'baton_shoulder', taps: 'baton_wait', hose: 'torch_flame', wet: 'chow_open', fire: 'fok_bends' } },
  // (her rules: foes/bosses/tsui.ts. In the third round she stands as the hero does, and has his own blows)
  tsui: { rest: 'tsui_plan', blows: { down: 'tsui_down', across: 'tsui_across', sham: 'tsui_sham', late: 'tsui_late', rap: 'tsui_rap', there: 'tsui_there', oak: 'tsui_oak', balsa: 'tsui_balsa', 'as cut': 'tsui_as_cut', 'as back': 'tsui_as_back', 'as thrust': 'tsui_as_thrust', 'as heavy': 'tsui_as_heavy', 'as counter': 'tsui_as_counter' }, stances: { plan: 'tsui_plan', 'as him': 'tsui_as_him', open: 'tsui_open', hat: 'tsui_hat', lifts: 'tsui_lifts', takes: 'tsui_takes', done: 'tsui_done' } },
  chow: { rest: 'chow_elbows', calm: ['chow_waits'], blows: { left: 'chow_right', right: 'chow_left', elbow: 'chow_elbow_l', elbow_l: 'chow_elbow_r', elbow_r: 'chow_elbow_l', drop: 'chow_drop' }, stances: { waits: 'chow_waits', climbs: 'chow_climbs', open: 'chow_open', done: 'chow_done' }, perched: ['climbs', 'hidden'] },
  // (his rules: foes/bosses/fok.ts; `k` over 0 while he bends: it is a window)
  fok: { rest: 'fok_dark', calm: ['fok_comes'], blows: { stave: 'fok_stave', sweep: 'fok_sweep', glare: 'fok_glare' }, stances: { comes: 'fok_comes', looks: 'fok_looks', bends: 'fok_bends', glares: 'fok_glares', done: 'fok_done' }, heavy: { bends: 'fok_window' } },
  // (his rules: one/m16/siu.ts)
  siu: { rest: 'siu_closed', blows: { snap: 'siu_snap', back: 'siu_back', fall: 'siu_fall' }, stances: { hooks_closed: 'siu_closed', hooks_open: 'siu_open', opened: 'siu_opened', leaps: 'siu_leaps', on_post: 'siu_perches', crossed: 'siu_crossed' }, glances: ['string'], perched: ['on_post', 'leaps'], lies: 'done' },
  // (her rules: foes/bosses/yiu.ts; she falls and brakes in one blow)
  yiu: { rest: 'yiu_stands', blows: { hook: 'yiu_hook', butt: 'yiu_butt', weight: 'yiu_weight', brake: 'yiu_brake' }, stances: { lever: 'yiu_lever', falls: 'yiu_lever', open: 'yiu_open', sits: 'yiu_sits', done: 'yiu_done' }, heavy: { lever: 'yiu_heavy' } },
  // (her rules: foes/bosses/fung.ts. The bar is as long as she is: she has the clips of those who hold the like)
  fung: { rest: 'yiu_stands', blows: { bar: 'yiu_hook', claw: 'yip_long', heel: 'yiu_butt', round: 'fok_sweep' }, stances: { heaves: 'yiu_lever', open: 'yiu_open', listens: 'yiu_stands', done: 'yiu_done' }, heavy: { heaves: 'yiu_heavy' } },
  // (her rules: src/one/m14/lin.ts)
  lin: { rest: 'lin_stands', blows: { cut: 'lin_cut' }, stances: { stands: 'lin_stands', sees: 'lin_sees', comes: 'lin_sees', open: 'lin_open', met: 'lin_met', done: 'lin_done', jab: 'lin_jab' } },
  tollgun: { rest: 'toll_shot', calm: ['toll_leans'], blows: { toll: 'toll_shot', club: 'toll_club' } },
  rifle: { rest: 'rifle_burst', blows: { burst: 'rifle_burst', butt: 'rifle_butt' } },
  marksman: { rest: 'marksman_shot', blows: { shot: 'marksman_shot' } },
  spear: { rest: 'spear_thrust', blows: { thrust: 'spear_thrust' } },
  lampbreaker: { rest: 'pole_down', blows: { pole: 'pole_down', smash: 'pole_lamp' } },
  shield: { rest: 'shield_poke', calm: ['shield_eases'], blows: { shove: 'shield_shove', poke: 'shield_poke' } },
  grenade: { rest: 'grenade_lob', blows: { lob: 'grenade_lob', feet: 'grenade_feet' } },
  hookman: { rest: 'hook_wrench', calm: ['hook_coil'], blows: { hook: 'hook_throw', wrench: 'hook_wrench' }, stances: { coil: 'hook_coil', rag: 'hook_rag' } },
  winchman: { rest: 'winch_coil', blows: { left: 'winch_left', right: 'winch_right', haul: 'winch_haul', irons: 'winch_irons' }, stances: { coil: 'winch_coil', rag: 'winch_one', taut: 'winch_taut', brake: 'winch_brake' } },
  torch: { rest: 'torch_flame', blows: { flame: 'torch_flame', shove: 'torch_shove' } },
  dropper: { rest: 'dropper_low', blows: { stab: 'dropper_stab', drop: 'dropper_drop' }, stances: { hang: 'dropper_hangs', climb: 'dropper_climbs', low: 'dropper_low' }, perched: ['hang', 'fall'] },
  slinger: { rest: 'slinger_bolts', blows: { bolts: 'slinger_bolts' } },
  knives: { rest: 'knives_cut', blows: { cut: 'knives_cut' } },
  dashsword: { rest: 'dash_flick', blows: { flick: 'dash_flick' } },
  student: { rest: 'student_rising', blows: { rising: 'student_rising', level: 'student_level', falling: 'student_falling' } },
  senior: { rest: 'senior_first', blows: { first: 'senior_first', second: 'senior_second' } },
};

/** Kinds from before these clips: their blows are the old moves (hero/anim/clips.ts), but they stand and wait like everybody else */
export const STANDS: Readonly<Record<string, Pick<FoeClips, 'rest' | 'waits' | 'calm'>>> = {
  red_pole: { rest: 'collector_guard', calm: ['collector_waits'] },
  visor_blade: { rest: 'marshal_guard', calm: ['marshal_waits'] },
  cleaver_boy: { rest: 'porter_guard', calm: ['porter_waits'] },
  rope_dart: { rest: 'thread_guard', calm: ['thread_waits'] },
};

/** the times of those whose rules are somebody else's file, for the clips' own page and test */
export const THEIRS: Readonly<Record<string, readonly { id: string; wind: number; recover: number; reach: number; lunge?: number; then?: string }[]>> = {
  sergeant: [{ id: 'over', wind: 1.1, recover: 1, reach: 2.7, lunge: 0.9 }, { id: 'flat', wind: 0.9, recover: 0.8, reach: 2.6, lunge: 0.7 }],
  yip: [{ id: 'thrust', wind: 0.8, recover: 0.6, reach: 4 }, { id: 'long', wind: 1, recover: 0.9, reach: 4.4, lunge: 1.4 }, { id: 'shaft', wind: 0.8, recover: 0.8, reach: 2.6 }],
  lo: [{ id: 'one', wind: 0.62, recover: 0.2, reach: 2.4, lunge: 1.5 }, { id: 'two', wind: 0.4, recover: 0.2, reach: 2.4, lunge: 1 }, { id: 'three', wind: 0.46, recover: 0.4, reach: 2.4, lunge: 1 }, { id: 'edge', wind: 0.95, recover: 0.5, reach: 3, lunge: 2 }, { id: 'black', wind: 0.95, recover: 0.6, reach: 2.6, lunge: 3 }, { id: 'flick', wind: 0.4, recover: 0.12, reach: 2.5, lunge: 0.9 }, { id: 'push', wind: 0.85, recover: 0.7, reach: 2.6, lunge: 1.4 }],
  sung: [...['head', 'arm', 'leg'].map((id) => ({ id, wind: 0.95, recover: 0.54, reach: 2.7, lunge: 0.5 }))],
  sze: [{ id: 'ankles', wind: 1.25, recover: 0.35, reach: 6.6 }, { id: 'head', wind: 1.25, recover: 0.35, reach: 6.6 }, { id: 'knife', wind: 0.7, recover: 0.3, reach: 2.3 }],
  lin: [{ id: 'cut', wind: 0.79, recover: 0.3, reach: 2 }],
  yeung: [{ id: 'long', wind: 1.45, recover: 0.5, reach: 2.8, lunge: 0.7 }, { id: 'turn', wind: 1.1, recover: 0.5, reach: 2.8, lunge: 0.7 }, { id: 'free', wind: 0.72, recover: 0.5, reach: 3, lunge: 1.6 }, { id: 'first', wind: 0.85, recover: 0.15, reach: 2.8, lunge: 0.7 }, { id: 'second', wind: 0.6, recover: 0.15, reach: 2.8, lunge: 1 }, { id: 'third', wind: 0.78, recover: 0.4, reach: 2.8, lunge: 1.2 }],
  mak: [{ id: 'mallet', wind: 0.62, recover: 0.3, reach: 2.3 }, { id: 'all', wind: 1.05, recover: 0.3, reach: 2.2 }, { id: 'poke', wind: 0.75, recover: 0.7, reach: 2 }],
  pui: [{ id: 'bar', wind: 0.95, recover: 0.45, reach: 2.4, lunge: 0.4 }, { id: 'axe', wind: 1.25, recover: 0.8, reach: 2.5, lunge: 0.4 }, { id: 'hook', wind: 1.05, recover: 0.45, reach: 3.3, lunge: 0.4 }, { id: 'nozzle', wind: 0.8, recover: 0.45, reach: 2.1, lunge: 0.4 }],
  tsui: [{ id: 'down', wind: 1, recover: 0.4, reach: 2.7, lunge: 0.8 }, { id: 'across', wind: 0.8, recover: 0.4, reach: 2.7, lunge: 0.8 }, { id: 'sham', wind: 0.8, recover: 0.05, reach: 2.7, lunge: 0.8 }, { id: 'late', wind: 0.62, recover: 0.4, reach: 2.7, lunge: 0.8 }, { id: 'rap', wind: 0.62, recover: 0.3, reach: 2.4, lunge: 0.8 }, { id: 'there', wind: 0.7, recover: 0.35, reach: 2.9, lunge: 2.6 }, ...['oak', 'balsa'].map((id) => ({ id, wind: 1.35, recover: 0.4, reach: 40 })),
    { id: 'as cut', wind: 0.72, recover: 0.12, reach: 2.7, lunge: 0.8 }, { id: 'as back', wind: 0.62, recover: 0.12, reach: 2.7, lunge: 0.8 }, { id: 'as thrust', wind: 0.8, recover: 0.2, reach: 3.1, lunge: 1.2 }, { id: 'as heavy', wind: 1.05, recover: 0.3, reach: 2.7, lunge: 0.8 }, { id: 'as counter', wind: 0.6, recover: 0.2, reach: 2.7, lunge: 1.5 }],
  chow: [...['left', 'right'].map((id) => ({ id, wind: 0.55, recover: 0.05, reach: 1.25, lunge: 0.35 })), ...['elbow', 'elbow_l', 'elbow_r'].map((id) => ({ id, wind: 0.29, recover: 0.05, reach: 1.25, lunge: 0.35 })), { id: 'drop', wind: 1, recover: 0.2, reach: 1.45 }],
  fok: [{ id: 'stave', wind: 0.95, recover: 0.6, reach: 4.7 }, { id: 'sweep', wind: 1.1, recover: 0.6, reach: 4.7 }, { id: 'glare', wind: 1.25, recover: 0.3, reach: 8 }],
  siu: [{ id: 'snap', wind: 0.85, recover: 0.12, reach: 2.6, lunge: 0.7 }, { id: 'back', wind: 0.55, recover: 0.4, reach: 2.6, lunge: 0.7 }, { id: 'fall', wind: 1.25, recover: 0.4, reach: 1.7 }],
  yiu: [{ id: 'hook', wind: 1.05, recover: 0.5, reach: 2.7, lunge: 0.5 }, { id: 'butt', wind: 0.75, recover: 0.4, reach: 2, lunge: 0.3 }, { id: 'weight', wind: 1.9, recover: 0.2, reach: 8 }, { id: 'brake', wind: 2.4, recover: 0.2, reach: 12 }],
  fung: [{ id: 'bar', wind: 1, recover: 0.7, reach: 2.8, lunge: 0.5 }, { id: 'claw', wind: 1.05, recover: 0.7, reach: 2.6, lunge: 2.6 }, { id: 'heel', wind: 0.72, recover: 0.7, reach: 2.5 }, { id: 'round', wind: 1.2, recover: 1, reach: 3.1 }],
  shek: [{ id: 'high', wind: 1.15, recover: 0.35, reach: 5 }, { id: 'low', wind: 1.15, recover: 0.35, reach: 5 }, { id: 'shoulder', wind: 0.75, recover: 0.6, reach: 1.9 }],
};

/** The blow itself is the last fifth of the wind-up in every clip, and takes this long (s) whatever the warning takes: a
 *  warning of two seconds is two seconds of a man with his arm back, not a slow arm. */
export const SWING = 0.15, HELD = 0.8;
/** the strike going through, after the hit (s) */
export const THROUGH = 0.16;
/** how much of its step in a blow has come `left` seconds before it lands, 0 to 1: the fight's own speeds, added up */
export function strideOf(far: number, left: number, wind: number): number {
  let gone = 0;
  if (far > 0) for (let i = Math.round(wind / M.tick); i > 0 && i >= Math.round(left / M.tick); i--) gone += strideIn(far, i * M.tick, wind) * M.tick;
  return far > 0 ? Math.min(1, gone / far) : 0;
}
/** Where in his clip a foe is: `t` since his warning began, which lasts `wind`; after it `recover` until he is himself again. */
export function clockOf(t: number, wind: number, recover: number): number {
  const swing = Math.min(SWING, wind * 0.4), set = wind - swing;
  if (t < set) return (HELD * Math.max(0, t)) / set;
  if (t < wind) return HELD + ((1 - HELD) * (t - set)) / swing;
  if (t < wind + THROUGH) return 1 + (t - wind) / THROUGH;
  return 2 + Math.min(1, (t - wind - THROUGH) / Math.max(0.3, recover - THROUGH));
}
