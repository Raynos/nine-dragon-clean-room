// The foes of the first slice as data: who they are, what each asks of the player, and every attack with
// its telegraph. docs/v2/DISTRICTS.md section 3 names them. No wind-up is under half a second, ever.
// Times in seconds, lengths in metres, arcs in degrees; `mul` is in plain blows (combat/balance.ts).

export const LEAST_WIND = 0.5;
export const LEAST_DROP_WIND = 0.7;

/**
 * How an attack lands. arc: a swing in front. ring: all round, along the ground. shot: bullets down a line.
 * pull: a rope down a line that drags the hero in. leap: through the air onto a marked spot (from a perch, a
 * drop). dash: a cut along a marked line. smoke, mark, call: no harm, but they take an attacker's place.
 */
export type Strike = 'arc' | 'ring' | 'shot' | 'pull' | 'leap' | 'dash' | 'smoke' | 'mark' | 'call';

export interface Attack {
  id: string;
  /** What he does against it, for a boss and wherever a fight has rules of its own: the sign says it with its key until he has it (mmo/hud/answers.ts). It has to be true */
  does?: 'parry' | 'hold' | 'dodge' | 'jump' | 'clear';
  /** the caption on the screen */
  name: string;
  strike: Strike;
  /** the hero is between these from the foe when it starts */
  from: readonly [number, number];
  wind: number;
  recover: number;
  cd: number;
  mul: number;
  /** It is meant to be the end of him, from full health too, and what announces it says so. Any other leaves him a tenth if he was above 60 % (combat/ease.ts) */
  kills?: true;
  /** arc and ring: how far it hits; leap: the spot's radius; dash and shots: the line's half width */
  reach: number;
  /** arc and ring: it passes over a hero nearer than this */
  inside?: number;
  arc?: number;
  /** steps in this far as it lands */
  lunge?: number;
  /** The step in ends where the two bodies touch. For whoever strikes in rows, or she walks through him. (For all of them it made Tsang harder, and on a phone hid them behind the hero) */ stops?: true;
  /** One of a row, never its first: the first blow's sign warned of all of them, and met in time it ends the row. So its own wind-up stays as short as it is written, while he sees who strikes */ row?: true;
  knock?: number;
  /** knocks the hero off their stroke for longer */
  heavy?: boolean;
  /** along the ground: a hero in the air is over it */
  low?: boolean;
  /** shots, pulls and dashes: m/s, and how far */
  speed?: number;
  far?: number;
  shots?: number;
  /** seconds between two bullets, degrees the burst sweeps */
  every?: number;
  sweep?: number;
  /** A blade through the taut line interrupts this pull before it leaves the hand. */
  sever?: boolean;
  /** A thrown or vented burst centred on the marked floor, away from the attacker. */
  ground?: boolean;
  element?: 'shock' | 'heat';
  /** A trolley runs the marked lane while its caller stays in place. */
  phantom?: boolean;
  /** A false swing cues the next blow without inflicting damage. */
  feint?: boolean;
  /** Seconds of fixed aim at the end of the warning. */
  lock?: number;
  /** only in its place in a chain, never picked on its own */
  chained?: boolean;
  /** Only available after a chapter encounter's planned flank reaches its end. */
  routed?: boolean;
  /** goes straight on into this one, which has a telegraph of its own */
  then?: string;
}

/** brawl: closes in. shoot: holds its distance. fetch: runs for help first. support: keeps back and helps. */
export type Brain = 'brawl' | 'shoot' | 'fetch' | 'support';
export type FamilyId = 'carp' | 'faces' | 'visors' | 'jiangshi';

export interface Kind {
  id: string;
  family: FamilyId;
  name: string;
  zh: string;
  /** what it asks of the player, in one line */
  asks: string;
  brain: Brain;
  elite?: boolean;
  /** against a plain foe of its level */
  hp: number;
  /** m/s; the hero runs at 6.3 and sprints at 9.6 */
  speed: number;
  /** the distance it likes */
  keep: number;
  /** how much poise damage staggers it */
  poise: number;
  radius: number;
  height: number;
  attacks: readonly Attack[];
  /** stops light hits and bolts from the front: this arc, and what still gets through */
  guard?: { arc: number; through: number };
  /** slips a light cut, once in this many seconds, unless it is busy with an attack of its own */
  evade?: number;
  /** too heavy to yank: the hook takes the hero to it */
  heavy?: boolean;
  /** moves by hops on the shared beat */
  hops?: boolean;
  /** wears a talisman: it rises once unless that is torn; a yank tears it while it is loose (foe.ts) */
  talisman?: boolean;
  /** a drop strike cracks it: stunned this long, and softer for the rest of the fight */
  cracks?: { stun: number; takes: number };
  rare?: { name: string; zh: string; chance: number; hp: number; dmg: number; tint: number; asks: string; move: Attack };
  /** stand-in colour */
  tint: number;
}

const CARP = 0xd9a441, FACES = 0xb8323a, VISORS = 0x3fb6c9, DEAD = 0x6a8f86;

const LIST = [
  // ---------------------------------------------------------------- Golden Carp Boys (Roads, 1 to 3)
  {
    id: 'cleaver_boy', family: 'carp', name: 'Cleaver Boy', zh: '刀仔', brain: 'brawl',
    asks: 'Watch one slow chop, let it miss, hit back.',
    hp: 1.25, speed: 5.2, keep: 2, poise: 3, radius: 0.4, height: 1.75, tint: CARP,
    rare: { name: 'Gold-Tooth Bouncer', zh: '金牙保鑣', chance: 0.05, hp: 2.4, dmg: 1.25, tint: 0xf5bf54,
      asks: 'When he lowers the cleaver to the floor, jump or parry the wide sweep.',
      move: { id: 'bouncer_sweep', name: 'Low cleaver sweep', strike: 'arc', from: [0, 3.65], wind: 1.14,
        lock: .46, recover: 1.26, cd: 3.7, mul: 1.18, reach: 3.2, arc: 153, lunge: .46, knock: 5, low: true },
    },
    attacks: [
      { id: 'chop', name: 'Chop', strike: 'arc', from: [0, 2.5], wind: 0.65, recover: 0.75, cd: 1.4, mul: 1, reach: 2.1, arc: 90, lunge: 0.8, knock: 4 },
      { id: 'run_chop', name: 'Running chop', strike: 'arc', from: [3, 5.5], wind: 0.75, recover: 0.95, cd: 4.5, mul: 1.2, reach: 2, arc: 60, lunge: 3.4, knock: 6 },
    ],
  },
  {
    id: 'toll_shooter', family: 'carp', name: 'Toll Shooter', zh: '收費槍手', brain: 'shoot',
    asks: 'One heavy shot down a line you can see. Step off the line, then hook up to the balcony or pull him off it.',
    hp: 1, speed: 4.4, keep: 11, poise: 2, radius: 0.4, height: 1.75, tint: 0xe8c66a,
    attacks: [
      { id: 'toll', name: 'Toll shot', strike: 'shot', from: [4, 26], wind: 0.95, recover: 0.5, cd: 2.6, mul: 1.2, reach: 0.12, speed: 34, far: 34, shots: 1, knock: 3 },
      { id: 'whip', name: 'Pistol whip', strike: 'arc', from: [0, 2], wind: 0.6, recover: 0.8, cd: 2, mul: 0.7, reach: 1.8, arc: 90, knock: 6 },
    ],
  },
  {
    id: 'runner', family: 'carp', name: 'Runner', zh: '跑腿', brain: 'fetch',
    asks: 'He runs for a friend and whistles. Catch him, shoot him or hook him before he does.',
    hp: 0.55, speed: 6, keep: 6, poise: 1, radius: 0.36, height: 1.7, tint: 0xf0dc9a,
    attacks: [
      { id: 'whistle', name: 'Calls a friend', strike: 'call', from: [0, 60], wind: 1.6, recover: 0.4, cd: 60, mul: 0, reach: 0 },
      { id: 'shove', name: 'Shove', strike: 'arc', from: [0, 1.8], wind: 0.55, recover: 0.9, cd: 2.6, mul: 0.5, reach: 1.7, arc: 80, lunge: 0.6, knock: 7 },
    ],
  },
  {
    id: 'red_pole', family: 'carp', name: 'Red Pole', zh: '紅棍', brain: 'brawl', elite: true, heavy: true,
    asks: 'His chrome arm shrugs off light cuts. Do not trade: dodge the hook, jump the slam, punish the long rest after it.',
    hp: 7.6, speed: 4.6, keep: 2.4, poise: 9, radius: 0.5, height: 2.05, tint: 0xe2553a,
    attacks: [
      { id: 'hook', name: 'Chrome hook', strike: 'arc', from: [0, 2.8], wind: 0.75, recover: 0.35, cd: 1.6, mul: 1.5, reach: 2.4, arc: 110, lunge: 1, knock: 6, then: 'backhand' },
      { id: 'backhand', name: 'Backhand', strike: 'arc', from: [0, 3.4], wind: 0.6, recover: 0.9, cd: 2.2, mul: 1.5, reach: 2.5, arc: 150, lunge: 1, knock: 7, chained: true },
      { id: 'slam', name: 'Arm slam', strike: 'ring', from: [0, 4.2], wind: 1.15, recover: 1.4, cd: 5, mul: 2.5, reach: 4.4, knock: 10, heavy: true, low: true },
    ],
  },

  // ---------------------------------------------------------------- Painted Faces (Maze, 4 to 7)
  {
    id: 'painted_knife', family: 'faces', name: 'Painted Knife', zh: '花面刀客', brain: 'brawl',
    asks: 'Look up: a creak and a shadow, then he lands on it. On the ground he slips your first cut: let him stab first, or use a heavy.',
    hp: 1.1, speed: 6, keep: 2.2, poise: 2.5, radius: 0.36, height: 1.75, evade: 4, tint: FACES,
    rare: { name: 'Black Mask', zh: '黑面判官', chance: 0.05, hp: 2.4, dmg: 1.25, tint: 0x7331a2,
      asks: 'Let the false draw pass, then parry the first of his two stabs.',
      move: { id: 'mask_feint', name: 'False draw', strike: 'arc', from: [1.2, 4.2], wind: 1.02,
        recover: .18, cd: 4.3, mul: 0, reach: 2.6, lunge: .69, arc: 54, feint: true, then: 'stab' },
    },
    attacks: [
      { id: 'drop', name: 'Drop', strike: 'leap', from: [0, 7], wind: 1.15, recover: 0.8, cd: 99, mul: 1.5, reach: 1.7, knock: 5, chained: true },
      { id: 'stab', name: 'Quick stab', strike: 'arc', from: [0, 2.6], wind: 0.5, recover: 0.2, cd: 1.6, mul: 0.9, reach: 1.9, arc: 60, lunge: 1.4, knock: 2, then: 'stab2' },
      { id: 'stab2', name: 'Second stab', strike: 'arc', from: [0, 3.4], wind: 0.5, recover: 0.8, cd: 2.2, mul: 1.1, reach: 1.9, arc: 60, lunge: 1.8, knock: 3, chained: true },
    ],
  },
  {
    id: 'rope_dart', family: 'faces', name: 'Rope Dart', zh: '繩鏢手', brain: 'shoot',
    asks: 'The dart drags you into his knife. Sidestep the line, then close in while the rope is out.',
    hp: 1, speed: 4.8, keep: 8, poise: 2.5, radius: 0.36, height: 1.75, tint: 0xd9607a,
    attacks: [
      { id: 'dart', name: 'Rope dart', strike: 'pull', from: [3.5, 11], wind: 0.8, recover: 1.1, cd: 2.6, mul: 0.6, reach: 0.25, speed: 30, far: 12, then: 'reap' },
      { id: 'reap', name: 'Reap', strike: 'arc', from: [0, 2.8], wind: 0.6, recover: 0.9, cd: 2.4, mul: 1.2, reach: 2.1, arc: 100, knock: 5 },
    ],
  },
  {
    id: 'lantern_smoker', family: 'faces', name: 'Lantern Smoker', zh: '燈籠煙客', brain: 'support',
    asks: 'In his smoke bolts die, your blade stops finding foes and your breath does not come back. Leave it, or get him first.',
    hp: 0.85, speed: 4.6, keep: 8.5, poise: 1.2, radius: 0.4, height: 1.75, tint: 0x9a7fb0,
    attacks: [
      { id: 'lantern', name: 'Smoke lantern', strike: 'smoke', from: [3, 13], wind: 0.9, recover: 0.7, cd: 8, mul: 0, reach: 3.6 },
      { id: 'swing', name: 'Lantern swing', strike: 'arc', from: [0, 2.2], wind: 0.65, recover: 0.9, cd: 2.4, mul: 0.8, reach: 2, arc: 120, knock: 6 },
    ],
  },
  {
    id: 'red_mask', family: 'faces', name: 'Red Mask', zh: '紅面武生', brain: 'brawl', elite: true, heavy: true,
    asks: 'His guandao owns the space two to four metres out. Step inside the sweep, then out again before the shaft comes round.',
    hp: 6, speed: 4.8, keep: 3.2, poise: 8, radius: 0.45, height: 2, tint: 0xff4a3a,
    attacks: [
      { id: 'sweep', name: 'Wide sweep', strike: 'arc', from: [0, 4], wind: 0.9, recover: 0.3, cd: 2.4, mul: 1.6, reach: 4, inside: 1.5, arc: 240, knock: 7, low: true, then: 'shaft' },
      { id: 'shaft', name: 'Shaft', strike: 'arc', from: [0, 2.6], wind: 0.6, recover: 0.9, cd: 2, mul: 1.3, reach: 2.1, arc: 170, lunge: 0.4, knock: 8, chained: true },
      { id: 'cleave', name: 'Cleave', strike: 'arc', from: [0, 4], wind: 0.95, recover: 1, cd: 2.8, mul: 2.2, reach: 4.2, arc: 36, lunge: 1, knock: 8, heavy: true },
      { id: 'vault', name: 'Pole vault', strike: 'leap', from: [5.5, 11], wind: 1.05, recover: 1.1, cd: 6, mul: 1.9, reach: 2.4, knock: 8, heavy: true },
    ],
  },

  // ---------------------------------------------------------------- Neon Visors (roam)
  {
    id: 'visor_blade', family: 'visors', name: 'Visor Blade', zh: '霓虹刀手', brain: 'brawl',
    asks: 'He parries light cuts from the front. Get behind him, break his guard with a heavy, or land on him.',
    hp: 1.27, speed: 5.4, keep: 2.2, poise: 3, radius: 0.4, height: 1.8, tint: VISORS,
    guard: { arc: 130, through: 0.15 },
    rare: { name: 'Pink-Visor Duelist', zh: '粉鏡決鬥者', chance: 0.05, hp: 2.4, dmg: 1.25, tint: 0xfb469c,
      asks: 'Circle outside the bright guard, then punish the long recovery after the rising cut.',
      move: { id: 'duelist_rise', name: 'Rising guard cut', strike: 'arc', from: [0, 4.3], wind: 1.29, lock: .72,
        recover: 1.48, cd: 4.25, mul: 1.42, reach: 3.2, lunge: .89, arc: 75, knock: 8, heavy: true },
    },
    attacks: [
      { id: 'drop', name: 'Drop', strike: 'leap', from: [0, 7], wind: 1.15, recover: 0.9, cd: 99, mul: 1.4, reach: 1.7, knock: 5, chained: true },
      { id: 'slash', name: 'Vibro slash', strike: 'arc', from: [0, 2.6], wind: 0.6, recover: 0.8, cd: 1.6, mul: 1.15, reach: 2.2, arc: 110, lunge: 0.8, knock: 4 },
      { id: 'lunge', name: 'Lunge', strike: 'arc', from: [2.5, 4.8], wind: 0.7, recover: 1, cd: 4, mul: 1.2, reach: 2, arc: 50, lunge: 2.8, knock: 5 },
    ],
  },
  {
    id: 'visor_gunner', family: 'visors', name: 'Visor Gunner', zh: '霓虹槍手', brain: 'shoot',
    asks: 'A burst that sweeps across you. Keep running one way, dodge through it or put a wall between you.',
    hp: 0.9, speed: 4.8, keep: 8, poise: 2.5, radius: 0.4, height: 1.8, tint: 0x62d8e8,
    attacks: [
      { id: 'burst', name: 'SMG burst', strike: 'shot', from: [4, 20], wind: 0.75, recover: 0.7, cd: 2.2, mul: 1.15, reach: 0.1, speed: 30, far: 26, shots: 5, every: 0.09, sweep: 14, knock: 1 },
      { id: 'butt', name: 'Gun butt', strike: 'arc', from: [0, 2], wind: 0.55, recover: 0.8, cd: 2, mul: 0.7, reach: 1.8, arc: 90, knock: 6 },
    ],
  },
  {
    id: 'lookout', family: 'visors', name: 'Lookout', zh: '把風', brain: 'support',
    asks: 'Her beam marks you, and a marked courier has the next hook line cut. Break her line of sight or take her out.',
    hp: 0.65, speed: 4.6, keep: 8.5, poise: 1.2, radius: 0.38, height: 1.75, tint: 0xa6f0f7,
    attacks: [
      { id: 'mark', name: 'Marks you', strike: 'mark', from: [0, 24], wind: 1.2, recover: 0.5, cd: 9, mul: 0, reach: 0.3 },
      { id: 'kick', name: 'Kick', strike: 'arc', from: [0, 1.9], wind: 0.55, recover: 0.8, cd: 2.2, mul: 0.6, reach: 1.8, arc: 70, knock: 7 },
    ],
  },
  {
    id: 'neon_hawk', family: 'visors', name: 'Neon Hawk', zh: '霓虹鷹', brain: 'brawl', elite: true, heavy: true,
    asks: 'Three cuts across the floor, each along a lit line: step off each in turn. A drop strike cracks the visor.',
    hp: 6.4, speed: 5.4, keep: 4.5, poise: 8, radius: 0.45, height: 1.95, tint: 0x2af0ff,
    guard: { arc: 100, through: 0.35 }, cracks: { stun: 2.6, takes: 1.35 },
    attacks: [
      { id: 'dash', name: 'Hawk cut', strike: 'dash', from: [3, 9], wind: 0.85, recover: 0.15, cd: 4, mul: 1.4, reach: 0.9, speed: 24, far: 9, knock: 5, then: 'dash2' },
      { id: 'dash2', name: 'Second cut', strike: 'dash', from: [0, 14], wind: 0.65, recover: 0.15, cd: 5, mul: 1.4, reach: 0.9, speed: 24, far: 9, knock: 5, chained: true, then: 'dash3' },
      { id: 'dash3', name: 'Third cut', strike: 'dash', from: [0, 14], wind: 0.65, recover: 1.3, cd: 5, mul: 1.4, reach: 0.9, speed: 24, far: 9, knock: 7, chained: true },
      { id: 'slash', name: 'Vibro slash', strike: 'arc', from: [0, 2.8], wind: 0.65, recover: 0.7, cd: 1.6, mul: 1.4, reach: 2.4, arc: 120, lunge: 0.8, knock: 5 },
    ],
  },

  // ---------------------------------------------------------------- Jiangshi (roam)
  {
    id: 'hopper', family: 'jiangshi', name: 'Hopper', zh: '殭屍', brain: 'brawl',
    asks: 'It moves on a beat you can hear and it gets up again. Hook the talisman off just after it claws or while it reels, or tear it with a heavy when it falls.',
    hp: 1.15, speed: 4.6, keep: 1.8, poise: 3.5, radius: 0.42, height: 1.85, hops: true, talisman: true, tint: DEAD,
    rare: { name: 'Ascended Jiangshi', zh: '飛殭', chance: 0.05, hp: 2.4, dmg: 1.25, tint: 0x80b98c,
      asks: 'Jump the ground pulse as its seal flares, then tear the tag after the claws.',
      move: { id: 'jiangshi_pulse', name: 'Seal pulse', strike: 'ring', from: [0, 4.6], wind: 1.42,
        recover: 1.34, cd: 4.3, mul: 1.38, reach: 4.5, knock: 7, heavy: true, low: true, element: 'shock' },
    },
    attacks: [
      { id: 'claw', name: 'Hopping claw', strike: 'arc', from: [0, 4], wind: 0.75, recover: 0.8, cd: 1.1, mul: 1.25, reach: 1.9, arc: 80, lunge: 2.4, knock: 5 },
    ],
  },
] as const satisfies readonly Kind[];

export type KindId = (typeof LIST)[number]['id'];
export const KINDS = Object.fromEntries(LIST.map((k) => [k.id, k])) as unknown as Record<KindId, Kind & { id: KindId }>;
export const KIND_IDS = LIST.map((k) => k.id) as readonly KindId[];

/** the families by District of the first slice (docs/v2/DISTRICTS.md); jiangshi and visors roam */
export const DISTRICTS: readonly { id: string; level: readonly [number, number]; kinds: readonly KindId[] }[] = [
  { id: 'dragon-gate-square', level: [1, 2], kinds: ['cleaver_boy'] },
  { id: 'through-tower-station', level: [1, 2], kinds: ['cleaver_boy', 'toll_shooter', 'runner', 'visor_blade', 'visor_gunner'] },
  { id: 'west-market', level: [2, 3], kinds: ['cleaver_boy', 'toll_shooter', 'runner', 'red_pole'] },
  { id: 'eighteen-steps', level: [2, 4], kinds: ['cleaver_boy', 'red_pole', 'visor_blade', 'visor_gunner', 'lookout', 'neon_hawk'] },
  { id: 'taiping-ward', level: [4, 5], kinds: ['painted_knife', 'rope_dart', 'lantern_smoker', 'red_mask', 'hopper'] },
  { id: 'dragon-vein', level: [5, 6], kinds: ['painted_knife', 'rope_dart', 'lantern_smoker', 'red_mask', 'visor_blade', 'visor_gunner', 'lookout', 'neon_hawk', 'hopper'] },
];

/** it reaches a hero from over the street: a bullet, the dart on its rope, a smoking lantern */
export const afar = (a: { strike: string }): boolean => a.strike === 'shot' || a.strike === 'pull' || a.strike === 'smoke';

/** the rules every foe keeps */
export const FOES = {
  /** attackers at once, every kind counted: swings, shots in flight, smoke, marks, calls */
  slots: 2,
  /** two blows never land closer together than this */
  apart: 0.35,
  /** breath between one attack starting and the next, at level 1 and at level 6 and up */
  breath: [0.9, 0.35],
  /** a foe you cannot see winds up this much longer */
  unseen: 0.3,
  /** A hidden strike gets at least 600 ms. Any blow taking over a quarter of maximum HP gets 1.2 s. */
  warning: { unseen: 0.6, costly: 1.2, share: 0.25 },
  /** ... and waits this long for the player to turn round before it strikes at all (s): at level 1, at level 6 */
  behind: [2.2, 0.9],
  /** a shot from there waits this many times as long: nobody sees him walk up */
  behindShot: 2,
  /** up to this level nobody shoots or throws from out of the picture at all, and who leaves it while he still aims lowers the gun after this long (s) */
  fairShot: 6,
  lowers: 0.12,
  /** half the view that counts as seen (degrees) */
  view: 42,
  /** the aim is fixed this long before it lands: a late dodge works */
  lock: 0.18,
  lockShot: 0.28,

  accel: 9,
  /** a slip: seconds, and m/s aside */
  slip: 0.26,
  slipSpeed: 8,
  turn: 8,
  /** a guard turns slower, so you can get round it */
  turnGuard: 2.6,
  gravity: 32,
  stagger: 0.55,
  /** The bar under its health: what the hero's blows add up to, against its poise this many times over. Full, and it stands
   *  there broken (s), takes this much more, and is open for a finisher; after that nothing breaks it again for a while (s).
   *  Left alone so long (s) it runs out again, this share of it a second. */
  strain: { common: 3.6, rare: 2.6, elite: 2.6, boss: 3.4 },
  broken: { common: 3, rare: 3, elite: 3.4, boss: 3 },
  sound: { common: 4, rare: 6, elite: 8, boss: 12 },
  brokenTakes: 1.4,
  calm: 2.2,
  calms: 0.14,
  /** a blow of its own turned aside: this share of the bar, and it reels so long (s) */
  parried: { common: [0.5, 1.1], rare: [0.35, 0.9], elite: [0.24, 0.75], boss: [0.16, 0.6] },
  /** a heavy blow sends it off its feet this high (m/s); the body tips with any blow, and is back after this (s) */
  thrown: 4.4,
  flinch: 0.24,
  /** after a stagger it stands firm this long */
  steady: 1.6,
  poiseBack: 0.6,
  guardBreak: 1.3,
  down: 1.7,
  /** One who runs a race with the hero for his place: so far ahead he lets them be (m), as slow as this when they dawdle, a
   *  little slower than a sprint, and faster than one when a hand is all but on him (m, m/s) */
  race: { lead: 7, least: 3.6, most: 9.2, close: 2.5, dash: 10.6 },

  /** gives up: the hero this far above, or this far off, for this long (DISTRICTS.md section 4, item 3) */
  loseUp: 15,
  loseFar: 40,
  loseTime: 3,
  /** nobody turns round for home within so long of being hurt (s) */
  hot: 12,
  /** or no way to the hero and nothing to throw, for this long; a bolt from up there brings it this much nearer */
  loseNoWay: 6,
  /** a way that ends so far below him or above him is no way to him (m) */
  under: 1.6,
  /** (a hero in the middle of a jump has no way to them either: an arrow only counts for that once there has been none for this long, s) */
  /** s without a way for whoever was sent for a fight, and can't get home either: he counts as beaten */ cutOff: 12,
  loseSure: 1,
  /** a mission's man put in before the ground is there: how deep a floor may lie (m), how near a way on foot (m), after how long (s) he looks for ways on the floor so far round him (m), and after how long he comes to the hero instead */ early: { below: 12, ways: 4, lays: 3, round: 12, secs: 10 },
  loseShot: 1.5,
  /** a man on a perch ducks what comes from further than he can shoot, and this */
  duck: 3,
  /** or this far from home along the ground, stairs and all */
  leash: 55,
  /** who stands so many levels above him lets him go much sooner: a stronger gang he has blundered into he can run away from */ above: { levels: 3, leash: 25 },
  homeSpeed: 1.2,
  homeHeal: 0.3,

  /** a hop, seconds; and the share of it spent in the air */
  beat: 0.52,
  risesAfter: 3.5,
  risesWith: 0.4,

  /** smoke lasts, and how far a blade finds foes inside it */
  smoke: 7,
  smokeSight: 2.2,
  marked: 8,
  /** a marked hero's line is cut this far into the pull, and this share of their speed is all they keep */
  cutAfter: 0.2,
  cutKeeps: 0.35,

  /** a den wakes its foes into the world from here, and lets them go from here */
  spawnFrom: 60,
  spawnTo: 85,
  respawn: 90,
  /** an elite's shares against its kind's numbers are in the table; a call brings this one */
  friend: 'cleaver_boy' as KindId,
} as const;
