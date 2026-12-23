// The company's plates of the sixteenth mission: on the steel door, beside its cable, over the switch. The words are the story's (story/lines/m16.json, `cliff`).
import * as THREE from 'three/webgpu';
import lines from '../../../story/lines/m16.json';

const HAN = '"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif', PLAIN = '"Avenir Next Condensed","DIN Condensed","Arial Narrow",sans-serif', said = (id: string): { han?: string; text: string } => lines.scenes.find((s) => s.id === 'cliff')!.lines.find((l) => l.id === id) as { han?: string; text: string };
/** A plate `wide` m across: the lines under each other, the signs of the first language large over the second. Without a page it is only a sheet */
export function plate(ids: readonly string[], wide: number, high: number, o: { ground?: string; ink?: string; glow?: number; /** words that stand on no line of the story: a number on a plate */ own?: readonly string[] } = {}): THREE.Mesh {
  const W = 1024, H = Math.round((W * high) / wide), m = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.1 });
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!; g.fillStyle = o.ground ?? '#d9d4c4'; g.fillRect(0, 0, W, H); g.strokeStyle = g.fillStyle = o.ink ?? '#22282c'; g.lineWidth = 10; g.strokeRect(16, 16, W - 32, H - 32); g.textAlign = 'center'; g.textBaseline = 'middle';
    const rows: { text: string; font: (s: number) => string; k: number }[] = []; for (const id of ids) { const { han, text } = said(id); if (han) rows.push({ text: han, font: (s) => `800 ${s}px ${HAN}`, k: 1.25 }); rows.push({ text, font: (s) => `700 ${s}px ${PLAIN}`, k: 0.9 }); } for (const text of o.own ?? []) rows.push({ text, font: (s) => `700 ${s}px ${PLAIN}`, k: 1 });
    const all = rows.reduce((n, r) => n + r.k, 0), unit = (H - 70) / all; let y = 35; for (const r of rows) { const size = unit * r.k * 0.82; g.font = r.font(size); const is = g.measureText(r.text).width || 1; if (is > W - 90) g.font = r.font((size * (W - 90)) / is); g.fillText(r.text, W / 2, y + (unit * r.k) / 2); y += unit * r.k; }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; m.map = map; if (o.glow) { m.emissiveMap = map; m.emissive = new THREE.Color(o.glow, o.glow, o.glow); }
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), m); mesh.receiveShadow = true; mesh.name = `plate ${ids[0] ?? o.own?.[0] ?? ''}`; return mesh;
}
