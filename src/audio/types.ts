// Shared audio types. The public surface is re-exported from engine.ts.
import type { StratumId } from './where';

export type Stratum = StratumId;

export const SFX_IDS = [
  // player movement
  'step_stone', 'step_wet', 'step_wood', 'table_tap', 'pane_tap', 'step_metal', 'step_tile', 'step_dirt', 'jump', 'land', 'land_heavy', 'dodge', 'slide',
  'coat', 'inhale', 'ledge_grip', 'ledge_release', 'umbrella-strain', 'umbrella-rain',
  'umbrella-fold', 'umbrella-belt', 'canvas-give', 'shutter',
  'bath-wave', 'bath-paper', 'bath-drip',
  'dish-lift', 'dish-down', 'sip', 'bite',
  'cabin-slide', 'cabin-buffer', 'cabin-seal', 'cabin-truck', 'cabin-rain',
  'cabin-shift', 'cabin-strap', 'cabin-lapel',
  'lantern-catch', 'lantern-bamboo', 'lantern-paper', 'lantern-fan', 'wet-snap',
  'sky-climb', 'sky-burst', 'sky-red', 'sky-jade', 'sky-spark', 'bay-peal', 'bay-roll', 'kite-red', 'kite-jade',
  // traversal
  'grapple_fire', 'grapple_hit', 'grapple_zip', 'grapple_release', 'umbrella_open', 'umbrella_close', 'glide_loop_start', 'wind_rush', 'wings', 'pigeon-clap', 'pigeon-feet', 'pigeon-coo', 'bike_bell', 'rats', 'squeal', 'cart', 'crackers',
  // melee
  'blade_air', 'blade_cut', 'blade_clash', 'blade_stone', 'blade_wood', 'blade_post', 'blade_rail',
  'gate-stop', 'gate-bolt', 'gate-knocker', 'gate-settle',
  'line_catch', 'body_fall', 'deck_strike', 'rail_pipe', 'rail_chain',
  'jian_swing', 'jian_hit', 'jian_heavy', 'jian_slide', 'jian_free', 'guandao_swing', 'guandao_hit', 'guandao_hook', 'ropedart_swing', 'ropedart_hit',
  'parry', 'block', 'hit_armor', 'hit_metal', 'crit',
  // ranged
  'crossbow_shot', 'crossbow_charge', 'crossbow_chain', 'crossbow_reload', 'firework_launch', 'firework_whistle', 'firework_burst',
  'thunder_shot', 'thunder_crack', 'dry_fire', 'weapon_swap', 'holster',
  // enemies
  'enemy_alert', 'enemy_swing', 'enemy_shot', 'enemy_die', 'jiangshi_hop', 'jiangshi_groan', 'drone_hum', 'drone_zap', 'flame_burst',
  'lightning_strike', 'boss_roar', 'boss_slam', 'dragon_roar',
  // a foe is about to: one for each way a blow lands (foes/data.ts, Strike), and the jiangshi's beat
  'tell_arc', 'tell_ring', 'tell_shot', 'tell_pull', 'tell_leap', 'tell_dash', 'tell_smoke', 'tell_mark', 'tell_call', 'hop_beat',
  // Zhen's ways of beginning, all quiet (src/duel): she breathes out, lays the flat on her shoulder, turns the blade over, a drop falls from its point
  'duel_breath', 'duel_touch', 'duel_roll', 'duel_point',
  // Fei's little box, held towards a machine: it listens (one beat of it: play it again and again, higher as the bar fills), it has it, it lost it
  'box_listen', 'box_has', 'box_lost',
  // what comes down: a crack that runs through a wall, a wall, a tower
  'wall_crack', 'wall_fall', 'tower_fall', 'blast', 'water_comes', 'water_runs', 'groan', 'steel_snap', 'block_fall', 'rubble',
  // player state
  'hurt', 'death', 'heal', 'level_up', 'xp_tick', 'low_hp_beat',
  // world + ui
  'pickup', 'cash', 'chest_open', 'seal_relight', 'lever', 'door', 'bell', 'gong', 'stair_bell_1', 'stair_bell_2', 'stair_bell_3', 'stair_bell_4', 'stair_bell_5', 'stair_bell_6', 'stair_bell_7', 'miaow', 'lantern_pop', 'neon_buzz', 'blackout_down',
  'blackout_up', 'ward_phone', 'thunder_far', 'thunder_near', 'monorail_pass', 'monorail_chime', 'cablecar', 'lift', 'dragon_line',
  'ui_tap', 'ui_piece', 'ui_open', 'ui_close', 'ui_confirm', 'ui_deny', 'quest_accept', 'quest_step', 'quest_done', 'dialogue_blip', 'banner',
] as const;

export type SfxId = (typeof SFX_IDS)[number];

export const LOOP_IDS = ['wind', 'glide', 'rain', 'monorail', 'zip', 'charge', 'furnace', 'storm', 'crowd', 'water', 'rain_roof', 'rain_far'] as const;
export type LoopId = (typeof LOOP_IDS)[number];

export const MUSIC_MOODS = ['silence', 'title', 'peace', 'explore', 'tension', 'combat', 'boss', 'final_boss', 'victory'] as const;
export type MusicMood = (typeof MUSIC_MOODS)[number];

export interface Vec3 { x: number; y: number; z: number }

export interface PlayOpts {
  /** Stereo placement relative to the screen, for actions in hand. A world position takes precedence. */
  pan?: number;
  volume?: number;
  pitch?: number;
  /** world position for panning + distance falloff */
  pos?: Vec3;
  /** random pitch spread in semitones, default per sound */
  spread?: number;
  delay?: number;
  /** the music keeps back for so long (s), so that this is heard */
  hush?: number;
}

export interface AudioStats {
  state: string;
  sfxVoices: number;
  musicVoices: number;
  ambienceVoices: number;
  loops: number;
  mood: MusicMood;
  /** the bed that is on (ambience.ts, BedId) */
  ambience: string | null;
  /** lines being spoken */
  speech: number;
}
