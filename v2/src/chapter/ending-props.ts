// The transmission equipment and office copy use metres in the car's frame.
// The grip is the origin of each handset. The grille is 11 cm above it.
import * as T from 'three/webgpu';
import { Fittings, lettering, metalwork } from '../cityscape/fixtures';

const black = 0x172529, rubber = 0x101718, copper = 0xc77c42, nickel = 0xb6b3a3;
const shell = () => new T.MeshStandardNodeMaterial({ vertexColors: true, metalness: .39, roughness: .41 });

export function handset(short = false) {
  const g = new Fittings(), root = new T.Group();
  const body = short ? 0x812819 : 0x163d3d;
  g.hex(rubber).box(.075, .174, .058, 0, .023);
  g.hex(body).box(.079, .153, .063, 0, .026);
  g.hex(black).box(.085, .09, .066, 0, .087);
  g.hex(nickel).box(.079, .075, .066, 0, .089);
  g.hex(rubber).box(.073, .071, .068, 0, .089);
  for (const s of [-1, 1]) {
    g.hex(copper).box(.004, .065, .063, s * .038, .088);
    for (let i=0; i<6; i++) {
      const w = .061 - .003 * Math.abs(i - 2.5);
      g.hex(i === 5 ? copper : 0x565e5b).box(w, .0031, .0028, 0, .081 + .0063 * i, s * .0343);
    }
    g.hex(nickel).drum(.0026,.0026,.073,7,s*.031,.118,0,'z');
    for (let n=0; n<5; n++) g.hex(rubber).box(.008,.0036,.061,s*.038,.009*n-.037);
  }
  g.hex(black).box(.077, .017, .062, 0, -.055);
  g.hex(nickel).box(.07, .003, .062, 0, -.045);
  g.hex(0xc04822).box(.009, .031, .034, -.04, .024);
  g.hex(rubber).drum(.013,.012,.017,14,.019,.138,0);
  g.hex(copper).drum(.01,.01,.004,14,.019,.147,0);
  if (!short) {
    g.hex(copper).drum(.012,.009,.021,12,-.024,.138,0);
    g.hex(rubber).drum(.008,.004,.126,9,-.024,.207,0);
    g.hex(copper).drum(.004,.004,.006,7,-.024,.27,0);
    g.hex(black).box(.037,.027,.014,0,.029,-.037);
  }
  const housing = metalwork(g, shell());
  root.add(housing);
  const screen = lettering(228,72,ctx=>{
    ctx.fillStyle='#202f32';ctx.fillRect(0,0,228,72);
    ctx.fillStyle=short?'#ffb75d':'#9dffe9';ctx.font='bold 46px monospace';
    ctx.fillText(short?'MIC':'九龍  9',7,54);
    for (let i=0;i<4;i++)ctx.fillRect(154+i*17,44-i*9,11,12+i*9);
  });
  screen.color.setScalar(1.6);
  const led = new T.Mesh(new T.PlaneGeometry(.062,.0195),screen);
  led.position.set(0,.065,.0344); root.add(led);
  root.name=short?'Red microphone':'Nine Dragon transmitter';
  return root;
}

export function carbon() {
  const face = lettering(600,418,ctx=>{
    ctx.fillStyle='#d6c8a5';ctx.fillRect(0,0,600,418);ctx.fillStyle='#27222a';
    ctx.font='bold 46px serif';ctx.fillText('下環   /   40,000',30,60);
    ctx.font='bold 27px monospace';ctx.fillText('K-18   SEVERANCE ORDER',32,107);
    for (let i=0;i<9;i++)ctx.fillRect(35,142+i*22,i%4===0?324:510,4);
    ctx.fillStyle='#b41e15';ctx.font='italic bold 56px serif';ctx.fillText('馬   M. Ma',267,387);
    ctx.strokeStyle='#b41e15';ctx.lineWidth=6;ctx.strokeRect(212,324,94,75);
    ctx.fillStyle='rgba(96,60,35,.2)';
    for(const x of [198,401])ctx.fillRect(x,0,4,418);
  });
  // Bow the edges towards the reader between two fold lines. The reverse
  // carries only the faint impression left by the ink.
  const geo = new T.PlaneGeometry(.386,.286,18,3), p = geo.getAttribute('position');
  for(let i=0;i<p.count;i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setZ(i, -x*x*.49 + .035*Math.sin(13*x)*y + .003 * Math.abs(Math.sin(18*x)));
  }
  geo.computeVertexNormals();
  const sheet = new T.Mesh(geo,face);
  sheet.name = 'Severance order';
  const reverse = lettering(600,418,ctx=>{
    ctx.drawImage(face.map!.image as HTMLCanvasElement,0,0);
    ctx.fillStyle='rgba(188,173,141,.84)';ctx.fillRect(0,0,600,418);
    for(const x of [198,401]){
      ctx.fillStyle='rgba(89,57,36,.17)';ctx.fillRect(x,0,3,418);
      ctx.fillStyle='rgba(254,236,198,.28)';ctx.fillRect(x+3,0,3,418);
    }
    ctx.fillStyle='rgba(72,59,44,.46)';
    for(let i=0;i<16;i++) {
      ctx.beginPath();ctx.arc(9,12+i*26,4,0,Math.PI*2);ctx.fill();
    }
  });
  reverse.side = T.BackSide;
  sheet.add(new T.Mesh(geo,reverse));
  return sheet;
}

// A single texture on the inward face of the car's own route diagram.
// Refresh only when another ring joins the broadcast.
export function departureBoard() {
  const material = lettering(784, 164, () => {});
  const canvas = material.map!.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  material.color.setScalar(1.32);
  const mesh = new T.Mesh(new T.PlaneGeometry(1.722,.381),material);
  mesh.position.set(1.373,2.36,0);
  mesh.rotation.y = -Math.PI / 2;
  let last = -1;
  function display(rings:number) {
    mesh.visible = rings > 0;
    if (last === rings || !rings) return;
    last = rings;
    ctx.fillStyle='#0d1b1f'; ctx.fillRect(0,0,784,164);
    ctx.fillStyle='#d74328'; ctx.fillRect(15,12,151,134);
    ctx.fillStyle='#fff8d9'; ctx.font='bold 59px serif'; ctx.fillText('下環',31,78);
    ctx.font='bold 19px monospace'; ctx.fillText('LOWER RING',33,119);
    ctx.font='bold 24px monospace'; ctx.fillStyle='#e0b475';
    ctx.fillText('K-18  /  MIDNIGHT',186,39);
    ctx.font='bold 86px monospace'; ctx.fillStyle='#ffbc69'; ctx.fillText('40,000',183,128);
    ctx.fillStyle='#708682'; ctx.fillRect(508,15,2,130);
    ctx.font='bold 29px monospace'; ctx.fillStyle='#7dfcce';ctx.fillText('OCCUPIED',533,48);
    ctx.font='bold 21px monospace'; ctx.fillStyle='#eee7d3';ctx.fillText('CH. 09    '+rings+' / 9',533,91);
    for(let i=0;i<9;i++) {
      ctx.fillStyle=i<rings?'#9effce':'#364747';
      ctx.fillRect(535+i*25,109,17,22);
    }
    ctx.fillStyle='rgba(1,6,13,.37)';
    for(let x=0;x<784;x+=4)ctx.fillRect(x,0,.8,164);
    for(let y=0;y<164;y+=4)ctx.fillRect(0,y,784,.87);
    material.map!.needsUpdate=true;
  }
  return { mesh, display };
}

// A borrowed key goes into the train set before Ma is put on air.
export function accessKey() {
  const g = new Fittings();
  g.hex(copper).box(.044,.049,.012,0,-.034,0);
  g.hex(black).box(.039,.034,.014,0,-.031,0);
  for(const x of [-.014,-.007,0,.007,.014])g.hex(nickel).box(.003,.021,.016,x,-.043,0);
  g.hex(copper).drum(.033,.032,.016,20,0,0,0,'z');
  g.hex(0x842419).drum(.029,.029,.018,20,0,0,0,'z');
  const key = metalwork(g, shell());
  const stamp = lettering(96,96,c=>{
    c.fillStyle='#8d261c';c.fillRect(0,0,96,96);
    c.fillStyle='#ffde91';c.font='bold 82px serif';c.fillText('馬',7,76);
  });
  const initial = new T.Mesh(new T.CircleGeometry(.025,22),stamp);
  initial.position.z=.0095; key.add(initial);
  key.name='Chief access seal';
  return key;
}
