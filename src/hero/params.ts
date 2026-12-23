// What makes one person: a row of numbers. Everything else (skeleton, body,
// face, clothes) is generated from these and a seed, so the same pair always
// gives the same person.
import { rng, bell, clamp, lerp, type Rng } from './rng';

/** Face shape offsets, each about -1..1 around an average face. */
export interface FaceParams {
  jawWidth: number;    // narrow .. wide jaw angle
  chin: number;        // short, soft .. long, strong
  cheek: number;       // flat .. high cheekbones
  noseLen: number;     // short .. long nose
  noseWidth: number;   // narrow .. wide alae
  noseBridge: number;  // low .. high bridge
  eyeSize: number;     // small .. large opening
  eyeTilt: number;     // outer corner down .. up
  eyeSpace: number;    // close .. wide set
  lidFold: number;     // 0 single lid .. 1 deep crease
  lips: number;        // thin .. full
  mouthWidth: number;  // narrow .. wide
  brow: number;        // soft .. heavy brow ridge
  browTilt: number;    // sad .. stern
  fat: number;         // gaunt .. full cheeks
}

export interface BodyParams {
  /** Standing height barefoot, metres. */
  height: number;
  /** -1 slight .. 0 average .. 1 heavy. Girth of trunk and limbs. */
  build: number;
  /** 0 soft .. 1 muscular: shoulder breadth, limb girth. */
  muscle: number;
  /** 0 male .. 1 female frame: hip and shoulder breadth, waist, jaw. */
  sex: number;
  /** Years. Posture, face, hair. */
  age: number;
  /** 0 light .. 1 dark skin. */
  skin: number;
  /** -1 short legs .. 1 long legs, at the same height. */
  legRatio: number;
  /** Head size against the body; 1 is average. */
  headScale: number;
  face: FaceParams;
  /** 0 living (omit) .. 1 dead: the skin goes grey-green, whatever it was (body.ts). */
  pallor?: number;
  /** Shoulder breadth against what sex, age and muscle make of it (1 when it is left out). */
  shoulders?: number;
  /** The shoulders so much higher, as a share of his height: a shorter neck (guards 0.018, which is where people have them). */
  neck?: number;
  /** The hands so many times as big as his height makes them (1 when it is left out). */
  hands?: number;
  /** The belly, so much further out than build and age put it (m). */
  belly?: number;
  /** 0 upright .. 1 bent: how he holds his back, when it is not what his age makes of it. */
  stoop?: number;
  /** The shoulders held up and straight: the courier, whose coat and guards are cut for that. Everybody else's hang. */
  square?: boolean;
  /** The waist, and with it the belt, so much higher (m). */
  waist?: number;
}

export type Tier = 'hero' | 'heroPhone' | 'npc' | 'npcPhone';

/** Mesh density and feature switches for a tier. */
export interface TierSpec {
  /** Multiplier on rings and segments; triangles go about with its square. */
  q: number;
  fingers: boolean;   // five jointed fingers, or a two-bone mitt
  clothSim: boolean;
  faceTex: number;    // face texture width in pixels
}
export const TIERS: Record<Tier, TierSpec> = {
  hero: { q: 1, fingers: true, clothSim: true, faceTex: 2048 },
  heroPhone: { q: 0.66, fingers: true, clothSim: true, faceTex: 1024 },
  npc: { q: 0.5, fingers: false, clothSim: true, faceTex: 512 },
  npcPhone: { q: 0.34, fingers: false, clothSim: false, faceTex: 256 },
};

const FACE_KEYS: (keyof FaceParams)[] = ['jawWidth', 'chin', 'cheek', 'noseLen', 'noseWidth', 'noseBridge', 'eyeSize',
  'eyeTilt', 'eyeSpace', 'lidFold', 'lips', 'mouthWidth', 'brow', 'browTilt', 'fat'];

export function randomFace(r: Rng, sex: number, age: number): FaceParams {
  const f = {} as FaceParams;
  for (const k of FACE_KEYS) f[k] = bell(r) * 0.8;
  f.lidFold = clamp(0.35 + bell(r) * 0.6, 0, 1);
  f.jawWidth += 0.35 - 0.7 * sex;
  f.brow += 0.3 - 0.6 * sex;
  f.chin += 0.2 - 0.4 * sex;
  f.lips += 0.3 * sex - 0.1;
  f.fat += clamp((age - 45) / 80, -0.2, 0.4);
  for (const k of FACE_KEYS) if (k !== 'lidFold') f[k] = clamp(f[k], -1.2, 1.2);
  return f;
}

/** Fill a partial description from a seed. Given fields always win. */
export function resolveParams(p: Partial<Omit<BodyParams, 'face'>> & { face?: Partial<FaceParams> } = {}, seed = 1): BodyParams {
  const r = rng(seed * 7919 + 13);
  const sex = p.sex ?? (r() < 0.5 ? 0 : 1);
  const age = p.age ?? Math.round(clamp(18 + Math.abs(bell(r)) * 55 + r() * 12, 16, 85));
  const height = p.height ?? clamp(lerp(1.72, 1.6, sex) + bell(r) * 0.11 - Math.max(0, age - 60) * 0.0015, 1.45, 1.95);
  const build = p.build ?? clamp(bell(r) * 0.75 + (age - 35) / 150, -1, 1);
  const face = { ...randomFace(r, sex, age), ...(p.face ?? {}) };
  return {
    height, sex, age, build, face,
    muscle: p.muscle ?? clamp(0.35 + bell(r) * 0.4 - 0.15 * sex, 0, 1),
    skin: p.skin ?? clamp(0.3 + bell(r) * 0.3, 0, 1),
    legRatio: p.legRatio ?? bell(r) * 0.7,
    headScale: p.headScale ?? 1 + bell(r) * 0.03,
    ...(p.pallor ? { pallor: p.pallor } : {}), ...(p.shoulders ? { shoulders: p.shoulders } : {}), ...(p.waist ? { waist: p.waist } : {}), ...(p.neck ? { neck: p.neck } : {}), ...(p.hands ? { hands: p.hands } : {}), ...(p.belly ? { belly: p.belly } : {}), ...(p.square ? { square: true } : {}), ...(p.stoop !== undefined ? { stoop: p.stoop } : {}),
  };
}

/** The Courier: a lean, strong young adult. */
export const COURIER: BodyParams = {
  height: 1.75, build: -0.15, muscle: 0.6, sex: 0, age: 29, skin: 0.34, legRatio: 0.25, headScale: 0.985, square: true,
  face: { jawWidth: 0.25, chin: 0.3, cheek: 0.55, noseLen: 0.05, noseWidth: -0.1, noseBridge: 0.1, eyeSize: 0.5,
    eyeTilt: 0.45, eyeSpace: 0, lidFold: 0.3, lips: 0.05, mouthWidth: 0.05, brow: 0.2, browTilt: 0.35, fat: -0.45 },
};
