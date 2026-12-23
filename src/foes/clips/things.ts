// Whose bodies each of the newer kinds has, and what is put in his hands. The toll gunner borrows the gangs' toll shooter's;
// a kind that is not listed gets the neon gunner's.
// Cost of what he holds: one to three draws a man.
import * as THREE from 'three/webgpu';
import { GANG, type GangRole } from '../../hero/gang';
import type { CreateOptions, Hero } from '../../hero/hero';
import { CREW, GUNNERS, SERGEANT, SHIELDS } from './crew';
import { shortSword } from '../bosses/sung-body';
import { DOCKERS } from './dockers';
import { SPEARS } from './gatemen';
import { carbine, hook, longRifle, shield, spear, tollGun, wrench } from './gear';
import { FENCERS, KNIFERS } from './hired';
import { BREAKERS, DROPPERS, GRENADES, SLINGERS, TORCHES } from './lampless';
import { arcs } from './spark';
import { SENIORS, STUDENTS } from './students';
import { HOOKMEN, signal, WINCHMEN } from './winch';
import type { Shown } from '../mind';
import { lookOf } from '../looks';

const LAST: Readonly<Record<string, readonly (GangRole & Pick<CreateOptions, 'fittings'>)[]>> = { dropper: DROPPERS, slinger: SLINGERS, lampbreaker: BREAKERS, torch: TORCHES, grenade: GRENADES };
/** `bare`: without what that body was made holding */
export function bodiesOf(kind: string, look?: string): { roles: readonly (GangRole & Pick<CreateOptions, 'fittings'>)[]; bare: boolean } {
  const other = lookOf(look, kind); if (other) return { roles: other.roles, bare: !!other.holds || bodiesOf(kind).bare };
  if (kind === 'cleaver') return { roles: GANG.cleaver_boy, bare: false };
  if (kind === 'baton' || kind === 'sergeant') return { roles: kind === 'baton' ? CREW : [SERGEANT], bare: true };
  if (kind === 'runner') return { roles: GANG.runner, bare: false };
  if (kind === 'docker') return { roles: DOCKERS, bare: true };
  if (kind === 'shield') return { roles: SHIELDS, bare: true };
  if (kind === 'rifle' || kind === 'marksman') return { roles: GUNNERS, bare: true };
  if (kind === 'hookman') return { roles: HOOKMEN, bare: true };
  if (kind === 'winchman') return { roles: WINCHMEN, bare: true };
  if (kind === 'spear') return { roles: SPEARS, bare: true };
  if (kind === 'dashsword' || kind === 'knives') return { roles: kind === 'knives' ? KNIFERS : FENCERS, bare: true };
  if (kind === 'student' || kind === 'senior') return { roles: kind === 'senior' ? SENIORS : STUDENTS, bare: true };
  const last = LAST[kind]; if (last) return { roles: last, bare: true };
  return { roles: kind === 'tollgun' ? [GANG.toll_shooter[1], GANG.toll_shooter[0]] : GANG.visor_gunner, bare: true };
}

const DARK = new THREE.MeshStandardNodeMaterial({ color: 0x23262b, roughness: 0.6 }), STEEL = new THREE.MeshStandardNodeMaterial({ color: 0xc9d0d4, roughness: 0.28, metalness: 0.8 });
/** the tip of a guard's stick is live: the one light on him, and it goes ahead of the blow */
const LIVE = new THREE.MeshStandardNodeMaterial({ color: 0x9d90ff, emissive: 0x7a66ff, emissiveIntensity: 5, roughness: 0.4 });
const WOOD = new THREE.MeshStandardNodeMaterial({ color: 0x6b4a2c, roughness: 0.75 }), RED = new THREE.MeshStandardNodeMaterial({ color: 0xc23a22, roughness: 0.5 });

/** `follow` once his bones are placed, `u` how far he is in his clip (0 without one): it places what hangs on no hand (the shield, in front of his left forearm), and takes out of his hand what he has thrown */
export interface Thing { follow: ((u: number) => void) | null; /** m up from his right fist to the end of what is in it, where fire or light comes out of it (yard/fire.ts) */ end?: number; /** what his mind shows (mind.ts), drawn once his bones are placed: the hook man's red rag, the winchman's two lines */ shows?: (look: Shown | undefined, dt?: number) => void }
/** a hand hook's grip along the fist (its x on the socket's y), its iron the way the fingers point (+z) */
const OUT = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0)));
/** the next tin is off his belt */
const NEXT = 2.4;
/** Puts it in his hands. It points up out of the fist, as a blade does: from so far below it to so far above (m, for somebody 1.75 m tall) */
export function thingOf(kind: string, body: Hero, look?: string): Thing {
  const s = body.body.s, { gripR, gripL } = body.sockets, other = lookOf(look, kind)?.holds;
  if (other) { gripR.add(other.right(s)); if (other.left) gripL.add(other.left(s)); return { follow: null }; }
  const add = (g: THREE.BufferGeometry, y: number, m = DARK, on = gripR, z = 0) => { const mesh = new THREE.Mesh(g, m); mesh.position.set(0, y * s, z * s); mesh.castShadow = true; on.add(mesh); };
  const rod = (from: number, to: number, thick: number, m = DARK, end = thick) => add(new THREE.CylinderGeometry(end * s, thick * s, (to - from) * s, 12), (from + to) / 2, m);
  switch (kind) {
    case 'baton': rod(-0.16, 0.5, 0.019, DARK, 0.016); rod(0.5, 0.58, 0.015, LIVE, 0.011); gripR.add(arcs(0.2 * s, 0.62 * s, 0.03 * s)); break;
    case 'sergeant': rod(-0.24, 0.84, 0.021, DARK, 0.019); rod(0.84, 0.95, 0.019, LIVE, 0.013); gripR.add(arcs(0.42 * s, 1 * s, 0.034 * s)); break;
    case 'shield': rod(-0.1, 0.58, 0.019, DARK, 0.016); break;
    case 'hookman': gripR.add(wrench(s)); break;
    case 'dropper': for (const on of [gripR, gripL]) on.add(shortSword(s, 0.2)); break;
    case 'slinger': rod(-0.5, 0, 0.008); break;
    case 'grenade': rod(-0.045, 0.085, 0.03, RED); break;
    case 'student': case 'senior': case 'dashsword': gripR.add(shortSword(s, 0.76)); break;
    // (the points come out below his fists)
    case 'knives': for (const on of [gripR, gripL]) { const k = shortSword(s, 0.24); k.rotation.x = Math.PI; on.add(k); } break;
    // (his palm comes to them from below: so their upper side is where a blade has its edge)
    case 'tollgun': case 'rifle': case 'marksman': { const gun = kind === 'rifle' ? carbine(s) : kind === 'marksman' ? longRifle(s) : tollGun(s); gun.rotation.y = Math.PI; gripR.add(gun); break; }
    case 'spear': gripR.add(spear(s)); break;
    case 'lampbreaker': rod(-0.62, 1.35, 0.017, WOOD, 0.015); add(new THREE.BoxGeometry(0.02 * s, 0.03 * s, 0.16 * s), 1.33, STEEL, gripR, 0.07); break;
    case 'torch': rod(-0.3, 1.02, 0.016); rod(1, 1.1, 0.026, STEEL, 0.018); break;
  }
  if (kind === 'grenade') { const tin = gripR.children[gripR.children.length - 1]; return { follow: (u) => { tin.visible = u < 1 || u > NEXT; } }; }
  if (kind === 'hookman' || kind === 'winchman') {
    // (the grip lies in the fist, the iron comes out between the fingers. The hook he throws is in his left; the winchman has one in either)
    const hangs = (on: THREE.Object3D): THREE.Mesh => { const h = hook(s * (kind === 'winchman' ? 2 : 1.6)); h.quaternion.copy(OUT); on.add(h); return h; };
    return { follow: null, shows: signal(body, { L: hangs(gripL), ...(kind === 'winchman' && { R: hangs(gripR) }) }) };
  }
  if (kind === 'torch' || kind === 'marksman') return { follow: null, end: (kind === 'torch' ? 1.1 : 0.95) * s };
  if (kind !== 'shield') return { follow: null };
  return { follow: carriedShield(body, shield(s)) };
}
/** a shield on his left forearm: what puts it there, once his bones are placed */
export function carriedShield(body: Hero, slab: THREE.Mesh): () => void {
  const s = body.body.s, a = new THREE.Vector3(), b = new THREE.Vector3(), turn = new THREE.Quaternion(), upright = new THREE.Euler(0, 0, 0, 'YXZ');
  body.group.add(slab);
  // (what has to stay behind it, and how thick each is: his fingers, his knees)
  const { id: bone, finger } = body.rig, behind = [[finger('L', 2, 1), 0.035], [bone.shinL, 0.085], [bone.shinR, 0.085]] as const;
  // (on the forearm, its face the way his chest looks; upright, however he leans)
  return () => {
    const { id } = body.rig;
    a.setFromMatrixPosition(body.bones[id.handL].matrixWorld).lerp(b.setFromMatrixPosition(body.bones[id.foreL].matrixWorld), 0.4);
    body.bones[id.chest].getWorldQuaternion(turn); b.set(0, 0, 1).applyQuaternion(turn);
    const chest = Math.atan2(b.x, b.z), tip = Math.atan2(-b.y, Math.hypot(b.x, b.z)) * 0.35, way = body.group.rotation.y, yaw = way + Math.atan2(Math.sin(chest - way), Math.cos(chest - way)) * 0.15, sin = Math.sin(yaw), cos = Math.cos(yaw);
    slab.quaternion.setFromEuler(upright.set(tip, yaw, 0)).premultiply(body.group.getWorldQuaternion(turn).invert());
    slab.position.copy(a).add(b.set(0.09 * sin - 0.1 * cos, 0, 0.09 * cos + 0.1 * sin)).setY(Math.max(body.group.position.y + 0.55 * s, a.y - 0.16));
    // (pushed out as far as they need)
    a.set(0, 0, 1).applyEuler(upright); let out = 0;
    for (const [i, thick] of behind) out = Math.max(out, b.setFromMatrixPosition(body.bones[i].matrixWorld).sub(slab.position).dot(a) + thick * s + 0.015);
    slab.position.add(b.set(sin, 0, cos).multiplyScalar(Math.min(0.3, out / Math.max(0.5, a.x * sin + a.z * cos))));
    body.group.worldToLocal(slab.position);
  };
}
