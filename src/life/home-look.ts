// What he has found, as it stands in a room of his: the cases and chests on the shelf, small pictures of the views on the wall, the medals on their hooks.
import * as THREE from 'three/webgpu';
import { FINDS, openFinds, type FindsName } from '../look/catalogue/finds';
import { layLuggage, LUGGAGE, type LuggageName } from '../look/catalogue/luggage';
import { Green } from '../look/green/green';
import type { V3 } from '../look/parts/shape';
import { dice } from '../look/stand/street';
import type { Medal } from './dash';
import { type HomeAt, shelved } from './home-kept';

export interface Found { look: LuggageName | FindsName; paint?: string }
const RAD = Math.PI / 180, PIC = { wide: 0.36, tall: 0.27, gap: 0.07 }, METAL: Record<Medal, number> = { gold: 0xe0a52c, silver: 0xb9c0c6, bronze: 0xa8622f };
/** `along` to the right and `out` from the wall, from a left end that faces `turn` */
const from = ([x, y, z]: V3, turn: number, along: number, up: number, out: number): V3 => { const c = Math.cos(turn * RAD), s = Math.sin(turn * RAD); return [x + along * c + out * s, y + up, z - along * s + out * c]; };
const isBag = (l: string): l is LuggageName => l in LUGGAGE, sizeOf = (l: Found['look']): V3 => (isBag(l) ? LUGGAGE[l].size : FINDS[l].size as unknown as V3), flat = (l: string): boolean => (isBag(l) ? LUGGAGE[l].sort === 'lies' : l === 'iron-chest');

/** a small painted evening for each view, never the same one: sky, three rows of houses with their lights, and the rail he leaned on */
function painted(names: readonly string[]): THREE.CanvasTexture {
  const c = document.createElement('canvas'), W = 192, H = 144; c.width = W * names.length; c.height = H; const g = c.getContext('2d')!;
  names.forEach((name, i) => {
    const r = dice([...name].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7)), x0 = i * W, warm = r(); g.save(); g.beginPath(); g.rect(x0, 0, W, H); g.clip(); g.fillStyle = '#e9e0c9'; g.fillRect(x0, 0, W, H); g.beginPath(); g.rect(x0 + 8, 8, W - 16, H - 16); g.clip();
    const sky = g.createLinearGradient(0, 8, 0, H); sky.addColorStop(0, warm < 0.5 ? '#27315a' : '#3b2b52'); sky.addColorStop(0.55, warm < 0.5 ? '#8a6a86' : '#c26a55'); sky.addColorStop(1, '#f0b070'); g.fillStyle = sky; g.fillRect(x0, 0, W, H);
    if (r() < 0.6) { g.fillStyle = 'rgba(255,236,190,.9)'; g.beginPath(); g.arc(x0 + 30 + r() * 130, 28 + r() * 20, 5 + r() * 5, 0, 7); g.fill(); }
    for (const [low, tone, w] of [[58, '#6b5672', 15], [76, '#43385a', 20], [98, '#231f38', 27]] as const) for (let x = x0 - 6; x < x0 + W;) { const b = w * (0.7 + r() * 0.7), top = low + (r() - 0.5) * 38; g.fillStyle = tone; g.fillRect(x, top, b, H); g.fillStyle = r() < 0.5 ? '#ffc777' : '#ff9d6b'; for (let y = top + 5; y < H - 24; y += 7) for (let q = x + 3; q < x + b - 3; q += 6) if (r() < 0.3) g.fillRect(q, y, 2.4, 3); x += b + r() * 5; }
    g.fillStyle = '#15121f'; g.fillRect(x0, H - 27, W, 3); g.fillRect(x0, H - 15, W, 2); for (let x = x0 + 12; x < x0 + W; x += 17) g.fillRect(x, H - 27, 2, 20); g.restore();
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export async function homeLook(at: HomeAt, found: readonly Found[], views: readonly string[], medals: readonly Medal[]): Promise<{ group: THREE.Group; stop(): void }> {
  const group = new THREE.Group(), own: { dispose(): void }[] = []; group.name = 'what he has found';
  const adds = (m: THREE.Mesh): void => { m.castShadow = m.receiveShadow = true; group.add(m); own.push(m.geometry); }, { shelf, wall, hooks } = at;
  const lie = shelved(found.map(({ look }) => ({ size: sizeOf(look), flat: flat(look) })), shelf.boards, shelf.long), where = (q: { along: number; y: number }): V3 => from(shelf.at, shelf.turn, q.along, q.y, 0), turned = (n: number): number => shelf.turn + ((n * 37) % 9) - 4;
  const bags = lie.filter((q) => isBag(found[q.n]!.look)), rest = lie.filter((q) => !isBag(found[q.n]!.look));
  if (bags.length) adds((await layLuggage(bags.map((q) => { const { look, paint } = found[q.n]!; const name = look as LuggageName; return { name, at: where(q), turn: turned(q.n), /* (a paint it does not come in would take the whole shelf with it) */ ...(paint && LUGGAGE[name].paints.includes(paint) && { paint }) }; }))).mesh);
  if (rest.length) { const finds = await openFinds(), f = new Green(); for (const q of rest) f.at(where(q), turned(q.n), () => finds.put(f, found[q.n]!.look as FindsName, { near: 1 })); adds(finds.mesh(f)); }
  const shown = views.slice(0, wall.across * wall.up); if (shown.length) {
    const map = painted(shown), paper = new THREE.MeshStandardNodeMaterial({ map, roughness: 0.75 }); own.push(map, paper);
    shown.forEach((name, i) => {
      const geo = new THREE.BoxGeometry(PIC.wide, PIC.tall, 0.008), uv = geo.attributes.uv!; for (let v = 0; v < uv.count; v++) uv.setX(v, (i + uv.getX(v)) / shown.length);
      const m = new THREE.Mesh(geo, paper), tilt = ((name.length * 13 + i * 7) % 9 - 4) * 0.012; m.position.set(...from(wall.at, wall.turn, (i % wall.across) * (PIC.wide + PIC.gap) + PIC.wide / 2, (wall.up - 1 - Math.floor(i / wall.across)) * (PIC.tall + PIC.gap) + PIC.tall / 2, 0.012)); m.rotation.set(0, wall.turn * RAD, tilt, 'YXZ'); m.receiveShadow = true; group.add(m); own.push(geo);
    });
  }
  medals.slice(0, hooks.many).forEach((medal, i) => {
    const disc = new THREE.CylinderGeometry(0.052, 0.052, 0.01, 28).rotateX(Math.PI / 2), band = new THREE.BoxGeometry(0.036, 0.17, 0.004), metal = new THREE.MeshStandardNodeMaterial({ color: METAL[medal], metalness: 0.85, roughness: 0.32 }), cloth = new THREE.MeshStandardNodeMaterial({ color: 0x8e1f1c, roughness: 0.9 }); own.push(disc, band, metal, cloth);
    const one = new THREE.Group(), a = new THREE.Mesh(disc, metal), b = new THREE.Mesh(band, cloth); a.position.y = -0.2; b.position.y = -0.085; one.add(a, b); one.position.set(...from(hooks.at, hooks.turn, i * 0.17 + 0.08, 0, 0.014)); one.rotation.y = hooks.turn * RAD; group.add(one);
  });
  return { group, stop() { group.removeFromParent(); for (const x of own) x.dispose(); } };
}
