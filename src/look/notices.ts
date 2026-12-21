// Paper pasted to hostels and passage walls. Four columns of screen-printed
// bills, two rows, drawn once at the same scale on both rendering tiers.
import * as T from 'three/webgpu';
import { rng } from './rng';

const words = [
  ['貨場', '日夜搬運', '上落貨物請用貨梯', 'GOODS LIFT', '#eee0be', '#222847', '#993a29'],
  ['招工', '茶樓請人', '早晚兩班  包伙食', 'TEA HOUSE', '#daaa4e', '#3e2925', '#9c281d'],
  ['修理', '水電維修', '大小工程  歡迎查詢', 'ELECTRIC WORKS', '#e4d9bc', '#1c4b51', '#175272'],
  ['九龍', '西街戲院', '新戲上畫  每晚七時', 'WEST STREET', '#963025', '#f1cf90', '#2a2222'],
  ['通告', '清洗水缸', '星期二上午暫停供水', 'WATER SUPPLY', '#e0ded2', '#2c3736', '#a42e22'],
  ['租房', '房間出租', '近車站  有窗通風', 'ROOMS TO LET', '#9bb7b0', '#1b2e32', '#2c4440'],
  ['新鮮', '每日到貨', '西街街市  地下三號', 'WEST MARKET', '#eee1c3', '#234337', '#b34123'],
  ['洗衣', '洗熨代收', '早上收件  傍晚送回', 'LAUNDRY', '#214864', '#e4d6a3', '#98281e'],
];
let atlas: T.CanvasTexture | undefined;
export function notices() {
  if (atlas) return atlas;
  const canvas = document.createElement('canvas');
  canvas.width = 768; canvas.height = 512;
  const c = canvas.getContext('2d')!, r = rng(9302);
  const type = '"PingFang TC", "Noto Sans TC", sans-serif';
  for (const [i, [title, head, copy, en, paper, ink, accent]] of words.entries()) {
    c.save();
    c.translate(i % 4 * 192, Math.floor(i / 4) * 256);
    c.fillStyle = paper; c.fillRect(0, 0, 192, 256);
    c.strokeStyle = ink; c.lineWidth = 2; c.strokeRect(8, 8, 176, 240);
    c.fillStyle = accent; c.fillRect(10, 10, 172, 41);
    c.fillStyle = '#f5ddaf'; c.textAlign = 'center'; c.font = 'bold 31px ' + type;
    c.fillText(head, 96, 41, 158);
    c.fillStyle = ink; c.font = '900 76px ' + type;
    c.fillText(title, 96, 131, 160);
    c.font = 'bold 13px sans-serif';
    c.fillText(en, 96, 153, 158);
    c.fillRect(16, 164, 160, 2); c.font = 'bold 16px ' + type;
    c.fillText(copy, 96, 187, 159);
    c.font = 'bold 14px ' + type;
    c.fillText('九龍街坊會', 65, 215);
    c.font = 'bold 12px monospace'; c.fillText('Nº ' + (7512 - i * 139), 65, 234);
    c.save(); c.translate(145, 215); c.rotate(-0.15);
    c.strokeStyle = accent; c.lineWidth = 3; c.strokeRect(-22, -19, 44, 38);
    c.fillStyle = accent; c.font = 'bold 16px ' + type; c.fillText('九龍', 0, -2); c.fillText('街坊', 0, 15);
    c.restore();
    // Paste marks, two fold creases and nicks in the edge of the paper.
    for (const x of [18, 174]) {
      c.fillStyle = '#352815'; c.fillRect(x - 2, 15, 5, 2);
    }
    c.fillStyle = '#39261b29'; c.fillRect(93, 0, 2, 256); c.fillRect(0, 125, 192, 2);
    c.fillStyle = '#fff5db53'; c.fillRect(95, 0, 1, 256); c.fillRect(0, 127, 192, 1);
    for (let j = 0; j < 640; j++) {
      c.fillStyle = r.chance(0.5) ? '#412d1f28' : '#ffe2b741';
      c.fillRect(r() * 191, r() * 255, r() * 2, r() * 3);
    }
    for (let x = 0; x < 192; x++) c.clearRect(x, 256 - (r() * 4 + (i % 3 ? 0 : 16 * Math.pow(Math.sin(x * 0.032), 6))), 1, 24);
    c.restore();
  }
  const tex = atlas = new T.CanvasTexture(canvas);
  tex.name = 'Passage notices';
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
