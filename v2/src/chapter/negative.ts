// A damaged contact print. Shoot across the silvered corner on "glass":
// the second silhouette is visible there in the reflection of the scope.
import * as T from 'three/webgpu';
import { lettering } from '../cityscape/fixtures';
import { SQUARE_Y } from '../ground/atlas';

function contact() {
  const mat = lettering(704, 492, c => {
    const dot = (x: number, y: number, r: number, color: string) => {
      c.fillStyle = color; c.beginPath(); c.arc(x,y,r,0,Math.PI * 2); c.fill();
    };
    c.fillStyle = '#172225'; c.fillRect(0,0,704,492);
    for (let i=0;i<18;i++) for (const y of [8,464]) {
      c.fillStyle='#ad9878'; c.fillRect(13+38*i,y,18,14);
    }
    const shade = c.createLinearGradient(90,90,486,380);
    shade.addColorStop(0,'#9ce3d1'); shade.addColorStop(1,'#c58552');
    c.fillStyle=shade; c.fillRect(23,31,657,415);
    c.fillStyle='#30524f';
    for(let i=0;i<10;i++){
      c.fillRect(25+i*68,32,10,413);
      for(let j=0;j<5;j++) c.fillRect(38+i*68,45+j*79,45,54);
    }
    c.fillStyle='#305656'; c.fillRect(24,279,648,18);
    c.fillStyle='#13232b'; c.beginPath(); c.moveTo(22,446); c.lineTo(64,273); c.lineTo(181,192);
    c.lineTo(247,205); c.lineTo(358,305); c.lineTo(424,446); c.fill();
    dot(202,155,83,'#14232a');
    c.fillStyle='#091b21'; c.fillRect(184,224,255,65); c.fillRect(420,242,224,19); c.fillRect(585,233,83,31);
    c.fillRect(288,169,149,31); c.fillRect(316,186,32,57); c.fillRect(273,283,84,40);
    c.fillStyle='#ff5338'; c.fillRect(168,132,123,13); c.fillRect(429,169,21,34);
    dot(474,332,92,'#192329'); dot(474,332,80,'#749990'); dot(474,332,71,'#345359');
    dot(465,311,30,'#d3d4ad'); dot(460,301,26,'#192d34'); dot(480,298,18,'#263944');
    c.fillStyle='#a48b71'; c.beginPath();c.moveTo(418,372);c.lineTo(461,336);c.lineTo(513,352);c.lineTo(527,382);
    c.lineTo(475,400);c.fill();
    c.fillStyle='#f4f9d6'; c.globalAlpha=.35;
    c.beginPath(); c.moveTo(400,304); c.lineTo(448,259); c.lineTo(539,361);c.lineTo(506,397);c.fill();
    c.fillStyle='#f6b174'; c.globalAlpha=1; c.font='bold 29px monospace'; c.fillText('T.P. 7 / 041',450,90);
    c.fillStyle='#061b25'; c.globalAlpha=.21;
    for (let y=33;y<441;y+=5) c.fillRect(24,y,653,2);
    for (let i=0;i<2400;i++) c.fillRect(23+(i*113)%649,35+(i*11*i)%409,2,2);
    c.globalAlpha=1;
  });
  mat.side = T.DoubleSide;
  return new T.Mesh(new T.PlaneGeometry(.209,.143), mat);
}
export class Negative {
  private print = contact();
  private wire = new T.Mesh(new T.TorusGeometry(.114,.008,8,32),new T.MeshStandardMaterial({color:0xe32410, roughness:.71}));
  constructor(scene: T.Scene) {
    scene.add(this.print,this.wire);
    this.show();
  }
  show(line = -10, left = -10) {
    const dt = Math.max(0, left - 1.68), drop = Math.min(1, dt * 5);
    this.wire.visible = left > -1.5 && dt < 1.6;
    this.wire.rotation.x = Math.PI * .44 + .28 * drop;
    this.wire.position.set(-14.96, SQUARE_Y - 2 + Math.max(.032, 1.047 - 4.905*dt*dt),51.41);
    this.print.visible = line >= -.31 && line < 9.8;
    if (this.print.visible) {
      const up = Math.max(0,Math.min(1,(line+.31)*2.1,(9.8-line)*1.78));
      this.print.position.set(-14.86, SQUARE_Y - 2 + .92 + .267 * up, 51.55);
      this.print.rotation.set(-.29, 1.36, -.11+.02*Math.sin(3*line), 'YXZ');
    }
  }
}
