// Sign atlas: every neon sign, shop board and lightbox in the city is drawn here once, at boot.
// Channel packing: R = main glyph tubes, G = secondary tubes (frame / subtitle), B = backlit plate.
// Alpha = "this texel glows" mask (used to skip ink lines on lit tubes).
import * as THREE from 'three';
import '@fontsource/noto-serif-tc/chinese-traditional-900.css';
import '@fontsource/noto-serif-tc/latin-900.css';
import '@fontsource/lxgw-wenkai-tc/chinese-traditional-700.css';
import '@fontsource/ma-shan-zheng/chinese-simplified-400.css';
import { Rng } from '../core/rng';

export interface SignTile {
  u0: number; v0: number; u1: number; v1: number;
  /** width / height */
  aspect: number;
  text: string;
}

export interface SignAtlas {
  texture: THREE.Texture;
  vertical: SignTile[];
  horizontal: SignTile[];
  square: SignTile[];
  banner: SignTile[];
}

// Shop names. Traditional characters, Hong Kong flavour.
const VERTICAL = [
  '九龍茶樓', '太平大押', '金龍酒家', '永安藥房', '麻雀耍樂', '雲吞麵家', '大排檔', '義體診所',
  '富貴桑拿', '夜來香', '龍鳳冰室', '同福旅館', '和記燒臘', '萬壽香燭', '算命睇相', '跌打醫館',
  '電子零件', '鐘錶金行', '紙紮花店', '天后廟', '網絡茶室', '神經接駁', '涼茶舖', '海鮮酒舫',
  '黑市機件', '上海理髮', '牙科', '當舖', '賭', '霓虹製作', '機械義肢', '長生店',
];
const HORIZONTAL = [
  '九龍疊城', '太平坊', '玉兔茶樓', '龍喉', '平安大藥房', '夜市', '好運麻雀館', '單軌站',
  '義體 CYBER', '酒 BAR 吧', '24H 雲吞', '懸賞', '天后宮', '金鯉舫', '鏽爐', '雲閣',
];
const SQUARE = ['茶', '酒', '押', '藥', '麵', '當', '龍', '福', '賭', '禪', '電', '鬼', '夜', '雨', '囍', '壽'];
const BANNER = ['風調雨順', '國泰民安', '龍馬精神', '出入平安', '生意興隆', '恭喜發財', '九龍歸一', '天下太平'];

export const ALL_SIGN_TEXT = [...VERTICAL, ...HORIZONTAL, ...SQUARE, ...BANNER].join('');

const F_SERIF = '900 %px "Noto Serif TC", "Songti TC", "PingFang HK", serif';
const F_KAI = '700 %px "LXGW WenKai TC", "Kaiti TC", "PingFang HK", serif';
const fontOf = (tpl: string, px: number) => tpl.replace('%', String(Math.round(px)));

export async function loadSignFonts(timeoutMs = 6000): Promise<void> {
  const fonts = (document as any).fonts as FontFaceSet | undefined;
  if (!fonts) return;
  const jobs = [
    fonts.load(fontOf(F_SERIF, 64), ALL_SIGN_TEXT),
    fonts.load(fontOf(F_KAI, 64), ALL_SIGN_TEXT),
    fonts.load('400 64px "Ma Shan Zheng"', '九龙叠城太平坊夜市鬼巷沉渊云阁龙冠茶台轨锈炉'),
  ];
  await Promise.race([Promise.allSettled(jobs), new Promise((r) => setTimeout(r, timeoutMs))]);
}

const SIZE = 2048;

export function buildSignAtlas(): SignAtlas {
  const cv = document.createElement('canvas');
  cv.width = cv.height = SIZE;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, SIZE, SIZE);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  const rng = new Rng('signs');
  const out: SignAtlas = { texture: null as any, vertical: [], horizontal: [], square: [], banner: [] };

  const tile = (x: number, y: number, w: number, h: number, text: string): SignTile => ({
    u0: (x + 2) / SIZE, v0: 1 - (y + h - 2) / SIZE, u1: (x + w - 2) / SIZE, v1: 1 - (y + 2) / SIZE, aspect: w / h, text,
  });

  // style 0: neon tubes (stroked glyphs), 1: lightbox (plate + dark glyphs), 2: solid glyph glow
  const drawGlyph = (ch: string, cx: number, cy: number, px: number, style: number, font: string) => {
    g.font = fontOf(font, px);
    if (style === 1) {
      g.fillStyle = '#000';
      g.fillText(ch, cx, cy);
      return;
    }
    if (style === 0) {
      // soft halo, tube, hot core
      g.strokeStyle = 'rgba(255,0,0,0.28)';
      g.lineWidth = px * 0.16;
      g.strokeText(ch, cx, cy);
      g.fillStyle = 'rgba(255,0,0,0.22)';
      g.fillText(ch, cx, cy);
      g.strokeStyle = 'rgb(255,0,0)';
      g.lineWidth = px * 0.055;
      g.strokeText(ch, cx, cy);
    } else {
      g.strokeStyle = 'rgba(255,0,0,0.3)';
      g.lineWidth = px * 0.12;
      g.strokeText(ch, cx, cy);
      g.fillStyle = 'rgb(255,0,0)';
      g.fillText(ch, cx, cy);
    }
  };
  const frame = (x: number, y: number, w: number, h: number, pad: number, double = false) => {
    g.strokeStyle = 'rgba(0,255,0,0.3)';
    g.lineWidth = 9;
    g.strokeRect(x + pad, y + pad, w - pad * 2, h - pad * 2);
    g.strokeStyle = 'rgb(0,255,0)';
    g.lineWidth = 3.5;
    g.strokeRect(x + pad, y + pad, w - pad * 2, h - pad * 2);
    if (double) {
      g.lineWidth = 2;
      g.strokeRect(x + pad + 8, y + pad + 8, w - pad * 2 - 16, h - pad * 2 - 16);
    }
  };
  const plate = (x: number, y: number, w: number, h: number, pad: number) => {
    g.fillStyle = 'rgb(0,0,255)';
    g.fillRect(x + pad, y + pad, w - pad * 2, h - pad * 2);
  };

  // --- vertical blades: 128 x 512, 16 per row, 2 rows
  VERTICAL.forEach((text, i) => {
    const x = (i % 16) * 128, y = Math.floor(i / 16) * 512, w = 128, h = 512;
    const style = rng.weighted([[0, 5], [1, 3], [2, 2]] as const);
    const font = rng.chance(0.6) ? F_SERIF : F_KAI;
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    if (style === 1) plate(x, y, w, h, 8);
    else frame(x, y, w, h, 9, rng.chance(0.4));
    const chars = [...text];
    const n = chars.length;
    const px = Math.min(96, (h - 60) / n * 0.86);
    const step = (h - 56) / n;
    chars.forEach((ch, k) => drawGlyph(ch, x + w / 2, y + 28 + step * (k + 0.5), px, style, font));
    g.restore();
    out.vertical.push(tile(x, y, w, h, text));
  });

  // --- horizontal boards: 512 x 128, 4 per row, 4 rows at y = 1024
  HORIZONTAL.forEach((text, i) => {
    const x = (i % 4) * 512, y = 1024 + Math.floor(i / 4) * 128, w = 512, h = 128;
    const style = rng.weighted([[0, 4], [1, 3], [2, 3]] as const);
    const font = rng.chance(0.5) ? F_SERIF : F_KAI;
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    if (style === 1) plate(x, y, w, h, 8);
    else frame(x, y, w, h, 9, rng.chance(0.5));
    const chars = [...text];
    // measure with latin being narrower
    const px0 = 84;
    g.font = fontOf(font, px0);
    const widths = chars.map((c) => Math.max(g.measureText(c).width, c === ' ' ? px0 * 0.3 : px0 * 0.5));
    const total = widths.reduce((a, b) => a + b, 0) * 1.08;
    const sc = Math.min(1, (w - 60) / total);
    let cx = x + w / 2 - (total * sc) / 2;
    chars.forEach((ch, k) => {
      const cw = widths[k] * 1.08 * sc;
      if (ch !== ' ') drawGlyph(ch, cx + cw / 2, y + h / 2 + 4, px0 * sc, style, font);
      cx += cw;
    });
    g.restore();
    out.horizontal.push(tile(x, y, w, h, text));
  });

  // --- squares: 256 x 256, 8 per row, 2 rows at y = 1536
  SQUARE.forEach((text, i) => {
    const x = (i % 8) * 256, y = 1536 + Math.floor(i / 8) * 256, w = 256, h = 256;
    const style = rng.weighted([[0, 5], [1, 2], [2, 3]] as const);
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    if (style === 1) plate(x, y, w, h, 10);
    else {
      // circle frame
      g.strokeStyle = 'rgba(0,255,0,0.3)'; g.lineWidth = 12;
      g.beginPath(); g.arc(x + w / 2, y + h / 2, w / 2 - 16, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = 'rgb(0,255,0)'; g.lineWidth = 4.5;
      g.beginPath(); g.arc(x + w / 2, y + h / 2, w / 2 - 16, 0, Math.PI * 2); g.stroke();
    }
    drawGlyph(text, x + w / 2, y + h / 2 + 6, 168, style, rng.chance(0.5) ? F_SERIF : F_KAI);
    g.restore();
    out.square.push(tile(x, y, w, h, text));
  });

  // banners reuse vertical tiles
  BANNER.forEach((_t, i) => out.banner.push(out.vertical[(i * 5) % out.vertical.length]));

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  out.texture = tex;
  return out;
}
