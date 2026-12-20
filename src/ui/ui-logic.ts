// Pure helpers behind the menus and dialogue: no DOM, no three.js, so vitest can cover them.
import type { ItemDef, NpcDef, QuestDef, Reward, WeaponDef, WeaponId } from '../game/types';

/** HTML-escape a string for innerHTML templates. */
export function esc(s: string | number | undefined | null): string {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** 12345 -> "12,345" */
export function fmtNum(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

/** seconds -> "1h 04m" / "12m 05s" / "45s" */
export function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  if (m > 0) return `${m}m ${String(r).padStart(2, '0')}s`;
  return `${r}s`;
}

export const RARITY = [
  { name: 'Common', zh: '凡', color: '#ece4d0' },
  { name: 'Fine', zh: '良', color: '#6ab8ff' },
  { name: 'Rare', zh: '珍', color: '#c08aff' },
  { name: 'Legendary', zh: '傳', color: '#ffb040' },
] as const;

export const KIND_LABEL: Record<ItemDef['kind'], { name: string; zh: string }> = {
  consumable: { name: 'Consumable', zh: '食藥' },
  material: { name: 'Material', zh: '材料' },
  quest: { name: 'Quest item', zh: '要物' },
  collectible: { name: 'Collectible', zh: '珍藏' },
  charm: { name: 'Charm', zh: '護符' },
  weapon_part: { name: 'Weapon part', zh: '零件' },
};

const STAT_LABEL: Record<string, string> = {
  damage: 'Damage', defense: 'Defense', crit: 'Crit chance', hp: 'Max HP', lifesteal: 'Lifesteal', glide: 'Glide', grapple: 'Grapple reach', speed: 'Speed',
};
export function statLabel(stat: string): string {
  return STAT_LABEL[stat] ?? stat;
}

/** One-line effect summary of an item: "Heals 30% · Damage ×1.25 for 60s". */
export function itemEffect(it: ItemDef): string {
  const parts: string[] = [];
  if (it.heal) parts.push(`Heals ${Math.round(it.heal * 100)}%`);
  if (it.buff) parts.push(`${statLabel(it.buff.stat)} ×${trim(it.buff.mul)} for ${it.buff.sec}s`);
  if (it.charm) parts.push(`${statLabel(it.charm.stat)} +${Math.round(it.charm.value * 100)}%`);
  return parts.join(' · ');
}

/** 1.25 -> "1.25", 1.2 -> "1.2", 2 -> "2" */
export function trim(n: number, digits = 2): string {
  return String(Number(n.toFixed(digits)));
}

/** Reward as short readable parts. */
export function rewardParts(r: Reward, itemName: (id: string) => string, weapons: Record<WeaponId, WeaponDef>): string[] {
  const out: string[] = [];
  if (r.xp) out.push(`${fmtNum(r.xp)} XP`);
  if (r.cash) out.push(`${fmtNum(r.cash)} 文`);
  for (const it of r.items ?? []) out.push(it.count > 1 ? `${itemName(it.id)} ×${it.count}` : itemName(it.id));
  if (r.weapon) out.push(weapons[r.weapon]?.name ?? r.weapon);
  if (r.ability) out.push(r.ability === 'dragonLine' ? 'Dragon Line' : r.ability === 'grapple' ? 'Grapple hook' : 'Umbrella glide');
  return out;
}

/** How many of something the player can buy with `cash` (capped). */
export function maxAffordable(cash: number, price: number, cap = 99): number {
  if (price <= 0) return cap;
  return Math.max(0, Math.min(cap, Math.floor(cash / price)));
}

/**
 * Quests the NPC can give that the dialogue tree does not already offer through a reachable
 * 'accept' choice (a choice whose `if` passes). These get appended as "Quest: <name>" choices.
 */
export function extraQuestOffers(npc: NpcDef | undefined, available: QuestDef[], check: (cond: string) => boolean): QuestDef[] {
  if (!available.length) return [];
  const offered = new Set<string>();
  for (const node of npc?.dialogue ?? []) {
    for (const c of node.choices ?? []) {
      if (c.action?.type === 'accept' && (!c.if || check(c.if))) offered.add(c.action.quest);
    }
  }
  return available.filter((q) => !offered.has(q.id));
}

export interface MapRow {
  level: number;
  here: boolean;
  dock: boolean;
  /** dock unlocked and the Dragon Line ability is owned and the player is elsewhere */
  canTravel: boolean;
  /** place ids of the tracked quest's targets on this level */
  targets: string[];
}

/** The nine rows of the map, top (9) to bottom (1). */
export function mapRows(cur: number, docks: number[], dragonLine: boolean, targets: string[], placeLevel: (id: string) => number | undefined): MapRow[] {
  const rows: MapRow[] = [];
  for (let level = 9; level >= 1; level--) {
    const dock = docks.includes(level);
    rows.push({
      level,
      here: level === cur,
      dock,
      canTravel: dock && dragonLine && level !== cur,
      targets: targets.filter((t) => placeLevel(t) === level),
    });
  }
  return rows;
}

/** Typewriter: characters visible after `dt` seconds at `cps`, never past `total`. */
export function typeStep(shown: number, total: number, dt: number, cps = 60): number {
  return Math.min(total, shown + dt * cps);
}

export const CONTROLS_DESKTOP: [string, string][] = [
  ['W A S D', 'Move'],
  ['Mouse', 'Look'],
  ['LMB', 'Attack · fire'],
  ['RMB', 'Skill · aim'],
  ['Space', 'Jump · hold in the air to glide, tap to fold'],
  ['Shift', 'Dodge · high in the air to dive'],
  ['Q', 'Grapple'],
  ['F', 'Swap melee / ranged'],
  ['R', 'Reload'],
  ['E', 'Interact · talk'],
  ['H', 'Heal'],
  ['1 / 2', 'Cycle melee / ranged weapon'],
  ['Tab', 'Map'],
  ['B', 'Bag'],
  ['J', 'Quests'],
  ['Esc', 'Pause · close'],
];

/** [hud icon id, label, description] */
export const CONTROLS_TOUCH: [string, string, string][] = [
  ['', 'Left thumb', 'Drag anywhere on the left half to move; push to the rim to sprint'],
  ['', 'Right thumb', 'Drag anywhere on the right to look'],
  ['attack', 'Attack 攻', 'Tap to strike; with a ranged weapon drawn it fires, and dragging on it aims'],
  ['skill', 'Skill 技', 'Heavy skill on a cooldown'],
  ['jump', 'Jump 躍', 'Hold in the air to open the umbrella · tap again to fold it'],
  ['dodge', 'Dodge 閃', 'Roll out of harm; high in the air it dives'],
  ['grapple', 'Grapple 鉤', 'Hook the glowing anchor in sight'],
  ['swap', 'Swap 換', 'Switch between melee and ranged'],
  ['heal', 'Heal 藥', 'Eat or drink the mildest healing item'],
  ['interact', 'Interact', 'Appears near people and objects'],
];
