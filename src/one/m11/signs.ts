// Two things of the company's on the dark riverside: the poster in the tunnel, with a warm face on it, and the sign over a door that leads to no lift.
// The words are the story's (story/lines/m11.json, scene `dark`).
import * as THREE from 'three/webgpu';
import lines from '../../../story/lines/m11.json';

const words = (id: string): { han: string; text: string } => lines.scenes[0].lines.find((l) => l.id === id) as unknown as { han: string; text: string }, HAN = '"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif', ROUND = '"Avenir Next","Nunito","Segoe UI",sans-serif';
type Pen = CanvasRenderingContext2D;
function sheet(wide: number, high: number, draw: (g: Pen) => void): THREE.CanvasTexture { const c = document.createElement('canvas'); c.width = wide; c.height = high; draw(c.getContext('2d')!); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return map; }
const blob = (g: Pen, colour: string, x: number, y: number, w: number, h: number, turn = 0): void => { g.fillStyle = colour; g.beginPath(); g.ellipse(x, y, w, h, turn, 0, Math.PI * 2); g.fill(); };
/** as large as it goes into that width */
const fits = (g: Pen, text: string, font: (size: number) => string, size: number, wide: number, x: number, y: number): void => { g.font = font(size); const is = g.measureText(text).width || 1; if (is > wide) g.font = font((size * wide) / is); g.fillText(text, x, y); };

/** somebody of nobody's in particular, drawn flat, who has all the time in the world for you */
function warm(g: Pen): void {
  const sun = g.createRadialGradient(384, 430, 60, 384, 470, 620); sun.addColorStop(0, '#ffe3a6'); sun.addColorStop(0.55, '#f6b765'); sun.addColorStop(1, '#dd7f45'); g.fillStyle = sun; g.fillRect(0, 0, 768, 1080);
  // hair behind, neck, a company jacket with its collar
  blob(g, '#3a2620', 384, 400, 212, 236); g.fillStyle = '#e3a57c'; g.fillRect(332, 560, 104, 130); g.fillStyle = '#1f7f86'; g.beginPath(); g.moveTo(96, 800); g.quadraticCurveTo(130, 664, 318, 640); g.lineTo(384, 712); g.lineTo(450, 640); g.quadraticCurveTo(638, 664, 672, 800); g.closePath(); g.fill(); g.fillStyle = '#fdf3df'; g.beginPath(); g.moveTo(318, 640); g.lineTo(384, 712); g.lineTo(450, 640); g.lineTo(470, 676); g.lineTo(392, 768); g.lineTo(376, 768); g.lineTo(298, 676); g.closePath(); g.fill();
  blob(g, '#f3bd93', 384, 432, 166, 194); blob(g, '#f3bd93', 216, 446, 24, 38); blob(g, '#f3bd93', 552, 446, 24, 38); g.fillStyle = '#3a2620'; g.beginPath(); g.moveTo(206, 420); g.quadraticCurveTo(214, 214, 398, 210); g.quadraticCurveTo(566, 222, 562, 420); g.quadraticCurveTo(528, 330, 470, 296); g.quadraticCurveTo(360, 372, 236, 350); g.quadraticCurveTo(216, 380, 206, 420); g.fill();
  blob(g, 'rgba(232,110,84,.42)', 280, 498, 42, 26); blob(g, 'rgba(232,110,84,.42)', 488, 498, 42, 26); g.lineCap = 'round'; g.strokeStyle = '#3a2620'; g.lineWidth = 11; for (const x of [312, 456]) { g.beginPath(); g.arc(x, 448, 30, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); } g.lineWidth = 8; for (const [x, k] of [[312, -1], [456, 1]] as const) { g.beginPath(); g.moveTo(x - 32, 386 + k * 3); g.quadraticCurveTo(x, 366, x + 32, 386 - k * 3); g.stroke(); }
  g.strokeStyle = '#cf8b62'; g.lineWidth = 6; g.beginPath(); g.moveTo(386, 462); g.quadraticCurveTo(402, 500, 376, 504); g.stroke(); g.fillStyle = '#9c3a33'; g.beginPath(); g.moveTo(314, 532); g.quadraticCurveTo(384, 556, 454, 532); g.quadraticCurveTo(436, 606, 384, 608); g.quadraticCurveTo(332, 606, 314, 532); g.fill(); g.fillStyle = '#fff8ec'; g.beginPath(); g.moveTo(326, 537); g.quadraticCurveTo(384, 558, 442, 537); g.quadraticCurveTo(438, 562, 384, 568); g.quadraticCurveTo(330, 562, 326, 537); g.fill();
  const { han, text } = words('your-turn'); g.fillStyle = '#fdf3df'; g.fillRect(0, 800, 768, 280); g.fillStyle = '#1f7f86'; g.fillRect(0, 800, 768, 12); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#c0392f'; fits(g, han, (s) => `800 ${s}px ${HAN}`, 96, 690, 384, 892); g.fillStyle = '#244'; fits(g, text, (s) => `600 ${s}px ${ROUND}`, 48, 660, 384, 996);
  // it has hung here for years: damp from below, and rubbed pale where shoulders pass
  const damp = g.createLinearGradient(0, 1080, 0, 700); damp.addColorStop(0, 'rgba(40,46,40,.5)'); damp.addColorStop(1, 'rgba(40,46,40,0)'); g.fillStyle = damp; g.fillRect(0, 700, 768, 380); g.strokeStyle = 'rgba(255,250,235,.35)'; g.lineWidth = 3; for (const y of [360, 720]) { g.beginPath(); g.moveTo(0, y); g.lineTo(768, y + 4); g.stroke(); }
}
function lift(g: Pen): void { g.fillStyle = '#f2efe6'; g.fillRect(0, 0, 1024, 256); g.strokeStyle = '#1f7f86'; g.lineWidth = 12; g.strokeRect(14, 14, 996, 228); const { han, text } = words('lift'); g.fillStyle = '#1f7f86'; g.textAlign = 'left'; g.textBaseline = 'middle'; fits(g, han, (s) => `800 ${s}px ${HAN}`, 128, 400, 56, 132); fits(g, text, (s) => `700 ${s}px ${ROUND}`, 74, 360, 474, 136); g.lineWidth = 20; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(868, 128); g.lineTo(968, 128); g.moveTo(930, 88); g.lineTo(970, 128); g.lineTo(930, 168); g.stroke(); }

/** both, each a flat sheet at its place; without a page nothing hangs */
export function signs(): THREE.Object3D[] {
  if (typeof document === 'undefined') return [];
  return ([['the poster', 768, 1080, warm, [-2.575, 1.75, 15.6], 1.14], ['to the lift', 1024, 256, lift, [-6.97, 3.12, 5], 2.3]] as const).map(([name, w, h, draw, at, wide]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(wide, (wide * h) / w), new THREE.MeshStandardNodeMaterial({ map: sheet(w, h, draw), roughness: name === 'the poster' ? 0.85 : 0.45, metalness: 0 })); m.name = name; m.position.set(at[0], at[1], at[2]); m.rotation.y = Math.PI / 2; m.receiveShadow = true; return m;
  });
}
