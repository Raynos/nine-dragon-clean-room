// Mission 19's written things: paper, enamel and signs of light, painted on a canvas once as the place is made.
import * as THREE from 'three/webgpu';

/** a painted board: `draw` gets a canvas */
export function board(w: number, h: number, px: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void, more: Partial<THREE.MeshStandardNodeMaterialParameters> = {}): THREE.Mesh {
  const m = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.8, ...more }); if (typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px); draw(c.getContext('2d')!, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; m.map = t; }
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}
/** a sign of light: its characters burn, the board behind them is black */
export function neon(text: string, hue: readonly [number, number, number], size: number, down: boolean): THREE.Mesh {
  const n = [...text].length, w = down ? size : size * n, h = down ? size * n : size, m = board(w, h, 160, (g, W, H) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); const e = Math.min(W, H); g.strokeStyle = '#fff'; g.lineWidth = e * 0.04; g.strokeRect(e * 0.07, e * 0.07, W - e * 0.14, H - e * 0.14); g.fillStyle = '#fff'; g.font = `700 ${e * 0.7}px "Noto Sans TC", "PingFang TC", "Heiti TC", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; [...text].forEach((c, i) => { g.fillText(c, down ? W / 2 : e * (i + 0.5), down ? e * (i + 0.53) : H * 0.53); }); });
  const own = (m.material as THREE.MeshStandardNodeMaterial).map, mat = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(...hue), map: own }); m.material = mat; m.name = 'a sign of light'; return m;
}
