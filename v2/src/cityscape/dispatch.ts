// Mechanical sorting desk in Tower Yard. The three rails on the pavement
// line up with the moving register above it, seen from the selector side.
import * as T from 'three/webgpu';
import type { Station } from '../chapter/station';
import type { Vec } from '../core/hook';
import { SORTER } from '../places/stack/yard-fight';
import { Geo } from '../look/geo';
import { lettering, metalwork } from './fixtures';

const { height, panel, pitch, depth, travel, loadFrom, loadUntil } = SORTER;
const faceWidth = 6.06;
const brass = 0xb78643, worn = 0x4d6260, green = 0x146056, iron = 0x253033;
const enamel = () => new T.MeshStandardMaterial({ roughness: .56, metalness: .22, vertexColors: true });
const INK = { Amber: '#ffae48', Blue: '#74c6ff', Jade: '#61ebac' };
const close = (p: Vec, q: Vec, m: number) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) < m;

function control(text: string, zh: string, at: Vec, side: number) {
  const g = new Geo(), group = new T.Group();
  g.hex(iron).cyl(.22, .19, .12, 12, 0, .06).hex(worn).cyl(.063, .063, 1.02, 12, 0, .58);
  g.hex(green).box(.53, .74, .31, 0, 1.17);
  for (const d of [-1, 1]) {
    g.hex(iron).box(.561, .045, .349, 0, 1.17 + d * .347);
    g.hex(brass).box(.022, .214, .082, d * .17, 1.04, .157);
  }
  g.hex(iron).box(.29, .085, .05, 0, 1.04, .207);
  g.hex(0xa5351f).cyl(.038, .038, .269, 10, 0, 1.04, .244, 'x');
  g.hex(brass).box(.44, .19, .024, 0, 1.32, .153);
  const board = new T.Mesh(new T.PlaneGeometry(.407, .162), lettering(400, 164, c => {
    c.fillStyle = '#182224'; c.fillRect(0, 0, 400, 164); c.fillStyle = '#ffd189';
    c.textAlign = 'center'; c.font = 'bold 78px sans-serif'; c.fillText(zh, 200, 78);
    c.font = 'bold 45px sans-serif'; c.fillText(text, 200, 141);
  }));
  board.position.set(0, 1.32, .167);
  const lamp = new T.Mesh(new T.CylinderGeometry(.061, .071, .112, 10), new T.MeshBasicMaterial({ color: 0xd34722 }));
  lamp.position.set(0, 1.595, 0);
  group.add(metalwork(g, enamel()), board, lamp);
  group.rotation.y = side > 0 ? 0 : Math.PI;
  group.position.set(at.x, at.y, at.z - side * .42);
  return { lamp, group };
}

type Manifest = NonNullable<Station['dispatch']>;

/** A packed tea chest waits on a chain lift in the console. The brass
 * retaining lips hide the transfer below the top of the machine. */
function teaChest() {
  const g = new Geo(), box = new T.Group();
  g.hex(0x854727).box(1.153,.622,.556,0,.311,0);
  for (let i=0; i<4; i++) {
    g.hex(i%2 ? 0xb27043 : 0xc88652).box(1.154,.141,.578,0,.087+i*.15,0);
    g.hex(i%2 ? 0xb06b39 : 0xe29a58).box(.277,.044,.575,(i-1.5)*.286,.616,0);
  }
  for (const side of [-1,1]) {
    g.hex(iron).box(.049,.658,.598,side*.364,.329,0);
    g.hex(brass).box(.099,.075,.049,side*.364,.197,.302);
    g.hex(0xd99955).box(.076,.627,.599,side*.534,.315,0);
    g.hex(0x814620).box(.056,.106,.237,side*.574,.416,0);
    g.hex(brass).box(.038,.044,.196,side*.604,.416,0);
  }
  const ticket = lettering(384,256,()=>{});
  const face = new T.Mesh(new T.PlaneGeometry(.624,.439),ticket);
  face.position.set(0,.327,.293);
  box.add(metalwork(g,enamel()),face);
  const c=(ticket.map!.image as HTMLCanvasElement).getContext('2d')!;
  let since = -1, shown: Manifest['crate'] | null = null;
  function present(job: Manifest | null) {
    box.visible=!!job;
    if(!job){ shown=null; return; }
    if (shown !== job.crate) {
      since=job.elapsed;
      shown=job.crate;
      c.fillStyle=INK[shown.color]; c.fillRect(0,0,384,256);
      c.fillStyle='#172426'; c.textAlign='center';
      c.font='bold 156px sans-serif'; c.fillText(shown.glyph,192,151);
      c.font='bold 43px sans-serif'; c.fillText(shown.color.toUpperCase(),192,220);
      c.lineWidth=6; c.strokeStyle='#172426'; c.strokeRect(12,12,360,232);
      ticket.map!.needsUpdate=true;
    }
    const u = Math.min(1,Math.max(0,(job.elapsed-since)/.44));
    box.position.set(.03,1.172+.719*u*u*(3-2*u),.03);
  }
  return { box, present };
}

export class DispatchView {
  private readonly board = new T.Group();
  private readonly crate = teaChest();
  private readonly shunts: T.Group[] = [];
  private readonly panels;
  private last = '';
  private readonly print = lettering(1152, 384, () => {});
  private readonly ctx = (this.print.map!.image as HTMLCanvasElement).getContext('2d')!;
  private readonly markers: { mat: T.MeshBasicMaterial; ctx: CanvasRenderingContext2D }[] = [];

  constructor(scene: T.Scene, private station: Station) {
    this.panels = [control('VALIDATE', '驗票', station.scanner, 1), control('DOOR CUT', '斷電', station.isolator, 1)];
    const a = station.dispatchDesk;
    this.board.position.set(a.x, a.y, a.z + panel);
    this.board.rotation.y = Math.PI;
    scene.add(this.board, ...this.panels.map(p => p.group));
    this.board.add(this.crate.box);
    const g = new Geo();
    g.hex(iron).box(1.297,.038,.635,.03,1.879,.03);
    for(const d of [-1,1]) {
      g.hex(brass).box(.06,.116,.67,.03+d*.641,1.925,.03);
      g.hex(worn).box(1.277,.067,.033,.03,1.904,.03+d*.324);
    }
    g.hex(iron).box(6.28, 1.93, .26, 0, height, 0);
    g.hex(brass).box(6.17, 1.83, .038, 0, height, .134);
    const top = height + .96;
    for (const s of [-1, 1]) {
      g.hex(iron).cyl(.075, .075, top, 10, 2.79 * s, top / 2, 0);
      for (const y of [.21, 1.76, height - .93, top - .04]) g.hex(brass).cyl(.1, .1, .078, 10, s * 2.79, y, 0);
      g.hex(worn).box(6.46, .07, .5, 0, height + .95 * s, .03);
    }
    const face = new T.Mesh(new T.PlaneGeometry(faceWidth, 1.756), this.print);
    face.position.set(0, height, .162);
    this.board.add(face);
    const back = new T.Mesh(new T.PlaneGeometry(5.99, 1.72), lettering(1024, 280, c => {
      c.fillStyle = '#183031'; c.fillRect(0, 0, 1024, 280);
      c.textAlign = 'center'; c.fillStyle = '#ecc690'; c.font = 'bold 109px serif'; c.fillText('九龍貨運  03', 512, 118);
      c.font = 'bold 56px sans-serif'; c.fillText('PARCEL DISPATCH', 512, 198);
      c.font = '34px sans-serif'; c.fillText('Loading bays on the other side', 512, 248);
    }));
    back.position.set(0, height, -.144); back.rotation.y = Math.PI;
    this.board.add(back);
    for (const x of [-pitch, 0, pitch]) {
      for (const side of [-1, 1]) g.hex(brass).box(.037, .027, 2.03, x + side * .695, .041, depth + panel);
      const mat = lettering(320, 256, () => {});
      this.markers.push({ mat, ctx: (mat.map!.image as HTMLCanvasElement).getContext('2d')! });
      const pad = new T.Mesh(new T.PlaneGeometry(1.31, 1.06), mat);
      pad.rotation.x = -Math.PI / 2; pad.position.set(x, .057, depth + panel); this.board.add(pad);
      const shuttle = new T.Group(), body = new Geo();
      body.hex(iron).box(.541, .201, .025).hex(worn).box(.51, .119, .032, 0, .02);
      for (const f of [-1, 0, 1]) body.hex(0xffe4aa).box(.124, .078, .02, .153 * f, .029, .027);
      for (const d of [-1, 1]) body.hex(brass).cyl(.049, .049, .06, 9, d * .166, -.11, .029, 'z');
      shuttle.add(metalwork(body, enamel())); this.board.add(shuttle); this.shunts.push(shuttle);
    }
    this.board.add(metalwork(g, enamel()));
  }

  draw(eye: Vec) {
    const s = this.station, active = [s.phase === 'choose', s.jam?.phase === 'isolate'];
    this.panels.forEach(({ group, lamp }, i) => {
      group.visible = close(eye, group.position, 46);
      lamp.material.color.setHex(active[i] ? 0xffbc38 : 0x28af8d).multiplyScalar(active[i] ? 2.8 : .78);
    });
    this.board.visible = close(eye, this.board.position, 76);
    if (!this.board.visible) return;
    const game = s.dispatch;
    this.crate.present(game);
    const clock = game && (game.mode === 'practice' ? 'PRACTICE' : Math.ceil(game.seconds) + ' s');
    const key = game ? [game.moved, clock, game.crate.color, game.crate.symbol, ...game.cars.map(c => +c.loading)].join('/') : 'off';
    for (const [i, m] of this.shunts.entries()) {
      m.visible = !!game;
      if (game) m.position.set((i - 1) * pitch + (game.cars[i].progress - .5) * travel, height - .576, .223);
    }
    if (key === this.last) return;
    this.last = key;
    const c = this.ctx;
    c.fillStyle = '#121d21'; c.fillRect(0, 0, 1152, 384);
    c.textAlign = 'center';
    c.font = 'bold 52px sans-serif'; c.fillStyle = game ? INK[game.crate.color] : '#efcd93';
    c.fillText(game ? 'LOAD   ' + game.crate.glyph + '   ' + game.crate.color.toUpperCase() + '    /    ' + game.moved + ' OF 3    /    ' + clock : '三號月台     PARCEL DISPATCH', 576, 68);
    c.fillStyle = '#925f3c'; c.fillRect(27, 92, 1098, 5);
    this.markers.forEach(({ mat, ctx }, i) => {
      const car = game?.cars[i], col = car ? INK[car.code.color] : '#ebd8a9';
      const pixels = c.canvas.width / faceWidth;
      const x = c.canvas.width / 2 + (i - 1) * pitch * pixels;
      c.fillStyle = car?.loading ? '#15524c' : '#273030'; c.fillRect(x - 165, 109, 330, 250);
      c.fillStyle = col; c.font = 'bold 46px sans-serif';
      c.fillText(car ? car.code.glyph + '  ' + car.code.color : 'BAY 0' + (i + 1), x, 174);
      c.font = 'bold 34px sans-serif';
      c.fillText(car ? car.loading ? 'LOAD NOW' : 'WAIT' : ['Match the stamp', 'Stand on the bay', 'Wait for LOAD'][i], x, 226);
      if (car) {
        // Match the loading stripe to the carriage's two timing edges.
        const span = travel * pixels;
        c.fillStyle='#111b1f'; c.fillRect(x-span*.5,252,span,93);
        c.fillStyle=car.loading?'#f6d599':'#77694d';
        c.fillRect(x+span*(loadFrom-.5),252,span*(loadUntil-loadFrom),93);
      }
      ctx.fillStyle = '#202725'; ctx.fillRect(0, 0, 320, 256);
      ctx.strokeStyle = col; ctx.lineWidth = car?.loading ? 24 : 7; ctx.strokeRect(12, 12, 296, 232);
      ctx.font = 'bold 167px sans-serif'; ctx.fillStyle = col; ctx.textAlign = 'center';
      ctx.fillText(car?.code.glyph ?? '0' + (i + 1), 160, 186);
      mat.map!.needsUpdate = true;
    });
    this.print.map!.needsUpdate = true;
  }
}
