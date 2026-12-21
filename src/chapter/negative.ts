// A damaged contact print. Shoot across the silvered corner on "glass":
// the second silhouette is visible there in the reflection of the scope.
import * as T from 'three/webgpu';
import { lettering, metalwork } from '../cityscape/fixtures';
import { SQUARE_Y } from '../ground/atlas';
import { Geo } from '../look/geo';

function contact() {
  const mat = lettering(1056, 738, c => {
    c.scale(1.5, 1.5);
    const dot = (x: number, y: number, r: number, color: string) => {
      c.fillStyle = color;
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    };
    const path = (color: string, ...p: number[]) => {
      c.fillStyle = color;
      c.beginPath(); c.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
      c.closePath(); c.fill();
    };
    const rect = (color: string, x: number, y: number, w: number, h: number) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    let state = 181;
    const dust = () => (state = (state * 48271) % 2147483647) / 2147483647;
    rect('#111719', 0, 0, 704, 492);
    for (let i = 0; i < 18; i++) for (const y of [8, 464]) {
      rect('#d7b984', 13 + 38 * i, y, 18, 14);
      rect('#806745', 13 + 38 * i, y + 12, 18, 3);
    }
    c.save();
    c.beginPath(); c.rect(23, 31, 657, 415); c.clip();
    const shade = c.createLinearGradient(110, 64, 546, 386);
    shade.addColorStop(0, '#649da0'); shade.addColorStop(.45, '#f6d694'); shade.addColorStop(1, '#aa6244');
    c.fillStyle = shade; c.fillRect(23, 31, 657, 415);
    // Late light through the windows behind the firing position.
    for (let i = 0; i < 12; i++) {
      const x = 18 + i * 64, y = 128 + Math.floor(95 * dust());
      rect('#617d73', x, y, 67, 290);
      rect('#51706b', x, y, 7, 290);
      for (let j = 0; j < 5; j++) for (let k = 0; k < 3; k++)
        rect(dust() > .72 ? '#d0b579' : '#3d5552', x + k * 19 + 10, y + j * 34 + 8, 12, 23);
      rect('#53675c', x + 18, y - 24, 3, 24);
      rect('#53675c', x + 8, y - 22, 30, 3);
    }
    path('#30474a', 5, 60, 712, 26, 711, 43, 0, 71);
    path('#354944', 33, 281, 680, 306, 680, 317, 31, 290);
    for (const x of [44, 287, 593, 634]) rect('#425852', x, 31, 8, 416);
    // Hawk in profile. His shoulder, visor and rifle stock carry the same edge light.
    path('#0c191f', 14, 456, 23, 322, 66, 255, 108, 227, 150, 211, 135, 149,
      163, 94, 218, 80, 253, 105, 254, 132, 271, 157, 261, 161, 262, 178, 248, 203,
      224, 205, 218, 234, 277, 270, 389, 357, 412, 456);
    path('#263e49', 52, 316, 96, 262, 145, 241, 200, 244, 268, 295, 275, 348, 219, 299, 122, 291);
    path('#14232e', 104, 250, 99, 209, 155, 194, 192, 215, 203, 247, 169, 228);
    path('#21333a', 125, 150, 126, 106, 159, 75, 212, 66, 246, 80, 268, 113, 202, 108, 176, 150);
    path('#40525a', 126, 106, 159, 75, 212, 66, 246, 80, 201, 74, 161, 84);
    dot(161, 149, 27, '#0c1c24'); dot(161, 149, 19, '#334752'); dot(161, 149, 13, '#1a2429');
    rect('#080f17', 179, 111, 100, 34);
    rect('#771f1e', 186, 116, 88, 23);
    rect('#ff4828', 187, 122, 89, 11);
    rect('#ffe3a1', 209, 124, 62, 3);
    path('#32464a', 97, 451, 134, 298, 154, 300, 130, 449);
    for (let i = 0; i < 5; i++) rect('#526364', 133 - i * 4, 309 + i * 24, 18, 13);
    path('#10161a', 170, 237, 198, 189, 320, 174, 460, 177, 489, 195, 661, 201,
      657, 213, 456, 212, 445, 235, 338, 231, 319, 294, 280, 288, 297, 230, 240, 211);
    rect('#0a141a', 292, 129, 150, 28);
    rect('#101d22', 328, 153, 18, 32); rect('#101d22', 386, 153, 18, 32);
    rect('#243a3c', 413, 122, 34, 41); rect('#fe6338', 442, 128, 9, 29);
    rect('#506064', 307, 129, 101, 4); rect('#445257', 307, 182, 142, 5);
    for (let i = 0; i < 6; i++) rect('#364e55', 361 + i * 14, 193, 8, 15);
    rect('#142026', 608, 186, 62, 34);
    // The second face sits inside a silvered, worn ring. Leave a clear patch across the eyes.
    const x = 469, y = 326;
    for (const [r, col] of [[112, '#07171c'], [102, '#c29859'], [96, '#213c42'], [86, '#6a9290'], [82, '#d6c587']] as const)
      dot(x, y, r, col);
    c.save(); c.beginPath(); c.arc(x, y, 82, 0, Math.PI * 2); c.clip();
    path('#669499', 380, 244, 455, 244, 518, 410, 380, 410);
    path('#172b34', 386, 413, 397, 371, 445, 346, 452, 325, 491, 326, 504, 351, 545, 375, 557, 412);
    path('#26383d', 437, 283, 456, 263, 486, 267, 502, 289, 497, 326, 480, 352, 453, 345, 440, 321);
    path('#0c2127', 435, 308, 431, 271, 468, 254, 502, 273, 506, 308, 491, 282, 475, 292, 463, 283, 445, 297);
    path('#826c53', 475, 292, 491, 282, 498, 319, 485, 341, 466, 344, 478, 322);
    path('#ebcd8c', 479, 307, 494, 304, 489, 310, 480, 310);
    path('#bfd4b6', 447, 305, 460, 308, 456, 311, 450, 309);
    c.globalAlpha = .28;
    path('#fdffcf', 370, 284, 400, 255, 526, 406, 495, 415);
    path('#ffffff', 419, 249, 427, 242, 551, 393, 545, 406);
    c.restore();
    dot(412, 256, 5, '#fff6cf'); dot(542, 379, 3, '#ffe3af');
    // Scanned emulsion, a few light leaks at the edge and a roll number.
    for (let y = 33; y < 441; y += 5) rect('#061b2519', 24, y, 653, 2);
    for (let i = 0; i < 7400; i++) rect(i % 2 ? '#fce4a032' : '#0d262433',
      23 + dust() * 649, 35 + dust() * 409, dust() * 2.5, dust() * 3.5);
    for (const x of [81, 262, 570, 579, 627]) rect('#f5d88d61', x, 50 + dust() * 85, 1, 219 + dust() * 152);
    rect('#14262dc9', 458, 62, 201, 40);
    c.fillStyle = '#ffd18d'; c.font = 'bold 26px monospace'; c.fillText('T.P. 7 / 041', 465, 91);
    c.restore();
  });
  mat.side = T.DoubleSide;
  return new T.Mesh(new T.PlaneGeometry(.209, .143), mat);
}

const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

function binding() {
  const g = new Geo();
  for (const side of [-1, 1]) {
    const line = [];
    for (let i = 0; i <= 44; i++) {
      const a = i * Math.PI / 22;
      line.push(V(.096 * Math.cos(a), .055 * Math.sin(a), side * (.007 + .003 * Math.cos(a * 3))));
    }
    g.hex(side > 0 ? 0xf23616 : 0x9b1b0b).tube(line, .0055, 7);
  }
  g.hex(0x3e2b1a).box(.014, .028, .039, .096);
  g.hex(0xb79351).box(.016, .018, .041, .096);
  g.hex(0x6a210e).tube([V(.098, -.006, .008), V(.11, -.016, .038), V(.11, -.038, .069)], .005, 7, true);
  return metalwork(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: .65 }));
}

function snips() {
  const g = new Geo();
  for (const side of [-1, 1]) {
    g.at(0, side * .012, .013, 0, -side * .072);
    g.hex(0x483728).box(.018, .018, .127, 0, 0, .009);
    g.hex(0x17433f).box(.022, .022, .098, 0, 0, .047);
    for (let i = 0; i < 5; i++) g.hex(0x395a4e).box(.023, .023, .004, 0, 0, .027 + .012 * i);
    g.hex(0x988769).box(.014, .013, .088, 0, -.0015 * side, -.088);
    g.hex(0xd6c6a6).box(.016, .006, .046, 0, -.003 * side, -.115);
    g.pop();
  }
  g.hex(0x3d3b35).cyl(.018, .018, .029, 10, -.014, 0, -.051, 'x');
  g.hex(0xc8b589).cyl(.01, .01, .008, 6, .014, 0, -.051, 'x');
  return metalwork(g, new T.MeshStandardMaterial({ vertexColors: true, metalness: .48, roughness: .4 }));
}

export class Negative {
  private print = contact();
  private wire = binding();
  private tool = snips();
  private readonly grip = { ling: new T.Vector3(), courier: new T.Vector3(), tool: this.tool.position };
  constructor(scene: T.Scene) {
    scene.add(this.print, this.wire, this.tool);
    this.show();
  }
  show(line = -10, left = -10) {
    const dt = Math.max(0, left - 1.68), drop = Math.min(1, dt * 5);
    const floor = SQUARE_Y - 2;
    this.wire.visible = left > -1.5 && dt < 1.6;
    this.wire.rotation.x = Math.PI * .48 * drop;
    this.wire.position.set(-14.98, floor + Math.max(.019, 1.047 - 4.905 * dt * dt), 51.402);
    this.tool.visible = left > -1.5 && dt < .515;
    this.tool.rotation.set(-.21, .14, .27);
    this.tool.position.set(-14.866 + .026 * drop, floor + 1.074 + .034 * drop, 51.525 + .077 * drop);
    this.print.visible = line >= -.31 && line < 9.8;
    if (this.print.visible) {
      const up = Math.max(0, Math.min(1, (line + .31) * 2.1, (9.8 - line) * 1.78));
      this.print.position.set(-14.86, floor + .92 + .267 * up, 51.55);
      this.print.rotation.set(-.29, 1.36, -.11 + .02 * Math.sin(3 * line), 'YXZ');
      this.grip.ling.set(.102, -.049, 0).applyQuaternion(this.print.quaternion).add(this.print.position);
      this.grip.courier.set(-.102, -.053, 0).applyQuaternion(this.print.quaternion).add(this.print.position);
    }
    return this.grip;
  }
}
