// Other clothes for a kind that is there already: the second gang of a district, and the strong one of a place. A look is who they are, what they wear and
// what they carry. Blows, rules and numbers stay the kind's, so what he carries is as long as what his kind carries. In a district's zone.ts:
//
//   own: { ...OWN.spear!, look: 'gardener', elite: true, name: 'Head gardener', hp: ..., dmg: ... }
//
// Every look says which kinds it is made for. Asked for with another one, it is not worn, and the console says so.
import type { Mesh, Object3D } from 'three/webgpu';
import type { FacePose } from '../../hero/anim/face';
import type { GangRole } from '../../hero/gang';
import type { CreateOptions } from '../../hero/hero';
import { ELITES } from './elites';
import { GANGS } from './gangs';
import { KITE } from './kite';
import { WATER } from './water';

export type Wearer = GangRole & Pick<CreateOptions, 'fittings'> & { /** his face while nothing happens to him, and between blows. None: as everybody's */ feels?: FacePose };
/** who they are and what they wear, as one kind */
export interface Dress {
  roles: readonly Wearer[];
  /** in his hands, up out of the fist (+y), for somebody so tall (1: 1.75 m). None: what his kind carries */ holds?: { right(s: number): Mesh | Object3D; left?(s: number): Mesh | Object3D };
}
export interface Look {
  /** what an outline 30 m off says */ outline: string;
  /** by the kinds it is made for: their blows go with what is carried */ by: Readonly<Record<string, Dress>>;
}

export const LOOKS: Readonly<Record<string, Look>> = { ...ELITES, ...WATER, ...KITE, ...GANGS };

const told = new Set<string>();
export function lookOf(name: string | undefined, kind: string): Dress | null {
  if (!name) return null;
  const look = LOOKS[name], dress = look?.by[kind]; if (dress) return dress;
  if (!told.has(name + kind)) { told.add(name + kind); console.warn(look ? `the look ${name} is made for ${Object.keys(look.by).join(', ')}, not for ${kind}` : `there is no look called ${name}`); }
  return null;
}
