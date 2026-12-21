import * as T from 'three/webgpu';
import { Fittings as Geo, lettering, metalwork } from './fixtures';

const orange=0xd47429, soot=0x151e23, nickel=0xa9a8a1, bottle=0x29615a, ivory=0xebddba;
const V=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
const solid=(g:Geo)=>metalwork(g,new T.MeshStandardMaterial({vertexColors:true,metalness:.33,roughness:.41}));

export function copyDesk() {
  const root=new T.Group(), g=new Geo();
  for (const s of [-1,1]) {
    g.hex(bottle).box(.063,1.08,.678,s*.74,.541);
    g.hex(soot).box(.164,.06,.783,s*.74,.037);
    for(const z of [-.29,.29])g.hex(nickel).drum(.023,.023,1.08,8,s*.693,.54,z);
  }
  g.hex(nickel).box(1.58,.079,.77,0,.93);
  g.hex(bottle).box(1.38,.22,.59,0,1.057);
  g.hex(soot).box(.96,.113,.36,.13,1.167);
  g.hex(orange).box(.95,.075,.312,.13,1.203);
  for(const x of [-.35,.61]){
    g.hex(bottle).box(.109,.43,.33,x,1.222);
    g.hex(soot).box(.112,.07,.33,x,1.436);
  }
  g.hex(soot).box(.824,.112,.348,.13,1.356);
  g.hex(nickel).drum(.041,.041,.78,12,.13,1.286,.131,'x');
  g.hex(soot).box(.679,.045,.03,.13,1.069,.294);
  for(let i=0;i<6;i++)g.hex(i===0?orange:ivory).box(.048,.053,.03,-.471,.992+i*.067,.293);
  for(let i=0;i<12;i++)g.hex(soot).box(.041,.04,.032,-.683+i*.066,1.256,-.158);
  for(let i=0;i<3;i++) g.hex(i===2?orange:soot).tube([V(-.41,1,.13-.112*i),V(-.62,.67,.32),V(-.69,.23,.46),V(-.92,.03,.71),V(-1.81,.024,.74),V(-1.93,.03,.44-i*.1),V(-1.93,.02,-.29)],.012);
  for(const s of [-1,1])g.hex(nickel).box(.044,.94,.062,s*.57,1.58,-.281);
  g.hex(soot).box(1.32,.56,.16,0,1.83,-.263);
  g.hex(bottle).box(1.24,.51,.04,0,1.83,-.171);
  const label=new T.Mesh(new T.PlaneGeometry(1.135,.24),lettering(768,168,c=>{
    c.fillStyle='#17292b';c.fillRect(0,0,768,168);
    c.font='bold 84px serif';c.fillStyle='#f3e6bd';c.fillText('複 印   /   COPY',39,115);
  }));
  label.position.set(0,1.914,-.144);
  const bar=new T.Mesh(new T.BoxGeometry(1.13,.042,.026),new T.MeshBasicMaterial());
  const scan=new T.Mesh(new T.BoxGeometry(.025,.021,.37),new T.MeshBasicMaterial({color:new T.Color(1.2,3.6,2.5)}));
  const paper=new T.Mesh(new T.PlaneGeometry(.386,.286),lettering(600,418,c=>{
    c.fillStyle='#eae2c6';c.fillRect(0,0,600,418);c.fillStyle='#27222a';
    c.font='bold 46px serif';c.fillText('下環   /   40,000',30,60);
    c.font='bold 27px monospace';c.fillText('K-18   SEVERANCE ORDER',32,107);
    for(let i=0;i<9;i++)c.fillRect(35,142+i*22,i%4===0?324:510,4);
    c.fillStyle='#b41e15';c.font='italic bold 56px serif';c.fillText('馬   M. Ma',267,387);
  }));
  paper.rotation.x=-1;
  root.add(solid(g),label,bar,scan,paper);
  return {root, update(time:number,copy:number,active:boolean,failed:boolean){
    bar.material.color.setRGB(failed?4:.1,failed?.28:2,failed?.08:1.51);
    bar.scale.x=Math.max(.005,copy); bar.position.set(-.565*(1-bar.scale.x),1.688,-.143);
    scan.visible=active&&!failed;scan.position.set(.13+.38*Math.sin(time*5),1.265,.016);
    paper.visible=copy>.05;
    paper.position.set(.13,1.056-.041*copy,.316+.125*copy);
  }};
}
