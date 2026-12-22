// How the grey roof rocks: the whole of it turns about its length by so many degrees, down on the side he goes over (+x).
import type { SceneData } from '../scene/data';
import { ROOF } from './ground';

export const rockOf = (d: SceneData, degrees: number): { x: number; z: number } => ({ x: d.aboard?.ride === ROOF.id ? -Math.tan((degrees * Math.PI) / 180) : 0, z: 0 });
