// The same little case turns up in the Courier's hand, on the dining table
// and on the outside of the left sleeve. Keep it attached to the skeleton.
import * as T from 'three/webgpu';
import { Geo } from '../look/geo';
import { lettering, metalwork } from '../cityscape/fixtures';
import { deliveryCase } from '../hero/delivery-case';
import type { Hero } from '../hero/hero';
import { SQUARE_Y as F } from '../ground/atlas';

function railPass() {
  const print = lettering(512, 254, (c) => {
    c.fillStyle = '#efce8a'; c.fillRect(0, 0, 512, 254);
    c.lineWidth = 6; c.strokeStyle = '#ae432d'; c.strokeRect(13, 13, 486, 228);
    c.fillStyle = '#ae432d'; c.fillRect(22, 21, 468, 60);
    c.fillStyle = '#ffefb2'; c.font = 'bold 41px sans-serif'; c.fillText('西市  WEST MARKET', 34, 66);
    c.fillStyle = '#34262b'; c.font = 'bold 95px monospace'; c.fillText('09:40', 70, 181);
    c.font = 'bold 24px monospace'; c.fillText('CAR 03  /  No 77218', 72, 219);
    c.setLineDash([9, 8]); c.beginPath(); c.moveTo(377, 80); c.lineTo(377, 240); c.stroke();
    c.beginPath(); c.arc(435, 157, 21, 0, Math.PI * 2); c.fill();
  });
  print.side = T.DoubleSide;
  const card = new T.Mesh(new T.PlaneGeometry(.175, .086), print);
  card.visible = false;
  return card;
}

function cloth() {
  const g = new Geo();
  // The broad side wraps the case's seal. The warm edges are two sewn
  // hems, with short stitches running across the outside of the wrap.
  g.hex(0x243e46).box(.354, .19, .22, 0, .019, 0);
  for (const s of [-1, 1]) {
    g.hex(0x192c30).box(.036, .2, .229, s * .147, .018, 0);
    g.hex(0xa47442).box(.007, .202, .231, s * .135, .019, 0);
    for (let j = 0; j < 7; j++) g.hex(0xb49d76).box(.009, .004, .013, .151 * s, .12, -.09 + .03 * j);
  }
  const m = metalwork(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: .89 }));
  m.visible = false;
  return m;
}

const clamp = (n: number) => Math.min(1, Math.max(n, 0));
function originalOrder(){
  const material = lettering(1024,884,c=>{
    c.fillStyle='#dfdfc4';c.fillRect(0,0,1024,884);
    c.fillStyle='#152f39';c.fillRect(39,44,945,128);
    c.font='bold 79px serif';c.fillStyle='#efead7';c.fillText('下環  /  40,000',75,135);
    c.font='bold 40px monospace';c.fillStyle='#152f39';c.fillText('K-18  /  SEVERANCE ORDER',63,238);
    c.font='36px monospace';c.fillText('00.00   LOWER RING   OCCUPIED',66,299);
    c.strokeStyle='#304348';c.lineWidth=4;c.strokeRect(37,39,950,794);
    for(let k=0;k<6;k++) {
      c.fillStyle=k%2?'#304348':'#586263';
      for(let j=0;j<4;j++) c.fillRect(65+j*225,351+k*41,157+29*Math.sin(j*3+k),7);
    }
    c.fillStyle='#152f39';c.font='29px monospace';c.fillText('CHIEF ENGINEER',58,646);
    c.fillStyle='#ad281c';c.font='italic bold 117px serif';c.fillText('M. Ma',303,741);
    c.strokeStyle='#ad281c';c.lineWidth=8;c.beginPath();c.moveTo(305,761);c.bezierCurveTo(310,788,550,743,705,796);c.stroke();
    c.save();c.translate(820,685);c.rotate(-.117);c.lineWidth=9;c.strokeRect(-105,-112,204,215);
    c.font='bold 142px serif';c.fillText('馬',-73,58);c.restore();
    for(let k=0;k<6500;k++){c.fillStyle=k%2?'#283a3917':'#efecd03b';c.fillRect(k*1987%1021,k*683%877,4,3);}
  });
  material.side=T.DoubleSide;
  const paper = new T.Mesh(new T.PlaneGeometry(.215,.185),material);
  paper.rotation.x=-Math.PI/2;paper.position.z=.102;
  const hinge=new T.Group();hinge.position.set(0,.088,.096);hinge.add(paper);hinge.visible=false;
  return hinge;
}

export class DeliveryProps {
  private readonly delivery: ReturnType<typeof deliveryCase>;
  get parcel() { return this.delivery.parcel; }
  private readonly carbon = originalOrder();
  private readonly pass = railPass();
  private readonly ticketEnds = { seven: new T.Vector3(), courier: new T.Vector3(), corner: new T.Vector3() };
  private readonly cloth = cloth();
  private bullet = new T.Mesh(new T.BoxGeometry(1, .009, .008), new T.MeshBasicMaterial({ color: 0xffede0 }));
  private debris = new T.InstancedMesh(new T.TetrahedronGeometry(.073), new T.MeshBasicMaterial({ color: 0xf6fcff }), 33);
  private scratch = new T.Object3D();
  private ready = false;
  constructor(private scene: T.Scene, courier: Hero) {
    this.delivery = deliveryCase(courier);
    this.parcel.add(this.carbon);
    scene.add(this.bullet, this.debris, this.pass);
    this.parcel.add(this.cloth);
    this.debris.frustumCulled = false;
    this.bullet.visible = this.debris.visible = false;
    this.carry(false, 0);
  }

  handoff(t: number) {
    this.pass.visible = t > -.57 && t < 3.08;
    const a = clamp((t + .57) * 2), b = clamp((t - 1.52) * .74);
    this.pass.position.set(-75.5 - .244, F + .89 + .186 * a - .067 * b, -31.4 + .28 + .3 * a + .24 * b);
    this.pass.rotation.set(-.17, -1.4 + .5 * b, .11 - .29 * a, 'YXZ');
    this.pass.rotateX(-.48);
    // The two narrow edges ride the card through the lift and handover.
    const half = this.pass.geometry.parameters.width / 2;
    this.ticketEnds.seven.set(-half, -.026, 0).applyQuaternion(this.pass.quaternion).add(this.pass.position);
    this.ticketEnds.courier.set(half - .009, .004, -.005).applyQuaternion(this.pass.quaternion).add(this.pass.position);
    this.ticketEnds.corner.set(-half + .014, this.pass.geometry.parameters.height / 2, 0).applyQuaternion(this.pass.quaternion).add(this.pass.position);
    return this.ticketEnds;
  }
  unfold(age:number):void {
    const t=Math.min(1, Math.max(0,age*1.48));
    this.carbon.visible=age>0;
    this.carbon.rotation.x=-Math.PI*(1-t*t*(3-2*t));
  }
  carry(bound: boolean, time: number, covered = false, unsealed = false) {
    this.carbon.visible=false;
    this.pass.visible = false;
    this.cloth.visible = covered && bound;
    this.debris.visible = this.bullet.visible = false;
    this.delivery.carry(bound, time);
    if (unsealed) this.delivery.signal.color.setRGB(.14, 4.2, 1.38);
    this.ready = bound;
  }
  stand(shot: number, hand: number, time: number) {
    if (shot > 1.12 || this.ready) this.carry(true, time);
    else {
      if (this.parcel.parent !== this.scene) this.scene.add(this.parcel);
      const u = clamp(hand * .61);
      this.parcel.position.set(-27.1, F + .83, -58.09 - u * .16);
      this.parcel.rotation.set(0, -.17 + .31 * u, 0);
      this.delivery.signal.color.setHex(shot > -.29 ? 0xff5418 : 0x23e5c1);
    }
    this.bullet.visible = shot >= -.19 && shot < -.035 || shot >= .39 && shot < .57;
    if (this.bullet.visible) {
      const u = clamp((shot < 0 ? shot + .19 : shot - .39) / .18);
      this.bullet.position.set(-40.3 + u * 13.3, F + 2.46 - u * 1.16, -59.51 + u * (shot < 0 ? .22 : 2.45));
      this.bullet.scale.x = 3.94; this.bullet.rotation.set(0, shot < 0 ? -.016 : -.18, -.083);
    }
    this.debris.visible = shot > -.16 && shot < 2.21;
    if (this.debris.visible) {
      const o = this.scratch;
      for (let i = 0; i < this.debris.count; i++) {
        const u = shot + .16, a = 2.4 * i;
        o.position.set(-41.8 + u * (i * .32 + 6), F + Math.max(.05, 2.7 + u * 3.84 * Math.cos(a) - 4.9 * u * u), -59.2 + u * Math.sin(a) * 2);
        o.scale.set(.38, 1.2, .058); o.rotation.set(a, u * (9 + i), u * 17 + a); o.updateMatrix();
        this.debris.setMatrixAt(i, o.matrix);
      }
      this.debris.instanceMatrix.needsUpdate = true;
    }
  }
}
