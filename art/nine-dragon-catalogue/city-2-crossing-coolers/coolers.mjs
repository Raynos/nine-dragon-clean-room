import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';

const threeDir=process.env.CITY2_THREE_DIR??dirname(dirname(createRequire(join(root,'package.json')).resolve('three')));
const mod=p=>import(pathToFileURL(join(root,p)));
const {Shape}=await mod('src/look/parts/shape.ts');
const {plain,turned}=await mod('src/look/things/make.ts');
const T=await import(pathToFileURL(join(threeDir,'build/three.webgpu.js')));
const {GLTFExporter}=await import(pathToFileURL(join(threeDir,'examples/jsm/exporters/GLTFExporter.js')));
globalThis.FileReader=class {
 readAsArrayBuffer(b){b.arrayBuffer().then(a=>{this.result=a;this.onloadend?.()});}
 readAsDataURL(b){b.arrayBuffer().then(a=>{this.result='data:'+b.type+';base64,'+Buffer.from(a).toString('base64');this.onloadend?.()});}
};
const out=resolve(process.argv[3]??'.');mkdirSync(out,{recursive:true});
const P=plain([.5,.5,.5]);
const tint = hex => new T.Color(hex);
function mesh(name,s,material,group){
 const g=s.build(),clean=new T.BufferGeometry(), raw=g.attributes.normal, p=g.attributes.position;
 const n=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){const v=new T.Vector3(raw.getX(i),raw.getY(i),raw.getZ(i)).normalize();n.set(v.toArray(),3*i);}
 clean.setAttribute('position',p);clean.setAttribute('normal',new T.BufferAttribute(n,3));clean.setIndex(g.index);clean.computeBoundingBox();
 const m=new T.Mesh(clean,material);m.name=name;group.add(m);
 return clean.index.count/3;
}
const finish=(name,hex,roughness,metalness=0)=>new T.MeshStandardMaterial({name,color:tint(hex),roughness,metalness});
const shades={
 steel:finish('Oxidized galvanized steel',0x777b76,.65,.74),
 enamel:finish('Warm gray enamel',0xb7b9aa,.76,.21),
 olive:finish('Repainted machine green',0x5c7266,.69,.19),
 shadow:finish('Dark recesses',0x282c2b,.88,.2),
 metal:finish('Fan guard and corner hardware',0x706e61,.45,.72),
 copper:finish('Old copper and brass',0x835b42,.65,.5)
};
const {KINDS,thing}=await mod('src/zone/city/roofs.ts');
const roofs=JSON.parse((await import('node:fs')).readFileSync(join(root,'src/zone/city/roofs/878defec.json'),'utf8'));
const row=roofs[210],native=thing(row,()=>0);
assert.equal(KINDS[row[0]].name,'coolers');assert.equal(native.length,3);
assert.deepEqual(row,[11,97.7,211,-2.5,296,538]);
const fixtures=[];
function addBits(ge,g,detail,centres){
 const fill=(s,a,b,bevel=0)=>s.box(a,b,P,bevel?{bevel}:{});
 const ring=(s,cx,cy,z,r,n=24,wire=.006)=>{
 const pts=Array.from({length:n+1},(_,i)=>{const a=2*Math.PI*i/n;return[cx+r*Math.cos(a),cy+r*Math.sin(a),z]});
 s.tube(pts,wire,P,4);
 };
 fill(ge.steel,[-1.895,.080,-.448],[1.895,.123,.448],detail?.009:0);
 for(const z of [-.38,.38])fill(ge.steel,[-1.865,.132,z-.034],[1.865,.237,z+.034],detail?.01:0);
 for(const x of [-1.72,-.62,.62,1.72])fill(ge.steel,[x-.055,.111,-.39],[x+.055,.156,.39]);
 for(let i=0;i<centres.length;i++){
 const x=centres[i],a=i===0?ge.enamel:ge.olive,w=.483;
 fill(a,[x-w,.245,-.351],[x+w,1.103,.235],detail?.035:.021);
 fill(a,[x-w,.268,.235],[x+w,1.093,.292],detail?.022:.014);
 for(const j of [-1,1])fill(ge.shadow,[x+j*.335-.06,.241,-.239],[x+j*.335+.06,.267,.229]);
 if(i===0){
  const cx=x-.055,cy=.680;
  // An inset assembly: dark turbine, separate swept blades, concentric wire guard.
  fill(ge.shadow,[cx-.303,cy-.309,.293],[cx+.302,cy+.309,.312],detail?.04:.025);
  for(let j=0;j<(detail?7:5);j++){
   const b=j*2*Math.PI/(detail?7:5),pt=(r,t)=>[cx+r*Math.cos(b+t),cy+r*Math.sin(b+t),.316];
   const p=[pt(.046,-.21),pt(.235,.24),pt(.262,.45),pt(.182,.63),pt(.045,.32)];
   ge.steel.quad(p[0],p[1],p[2],p[3],P);ge.steel.tri(...[p[0],p[3],p[4]].map(v=>ge.steel.point(v,[0,0,1],0,0,P)));
  }
  const rs=detail?[.092,.128,.166,.204,.242,.279,.302]:[.116,.211,.295];
  for(const r of rs)ring(ge.metal,cx,cy,.333,r,detail?24:16,detail?.004:.009);
  for(let j=0;j<4;j++){const b=j*Math.PI/2+Math.PI/4;ge.metal.tube([[cx,cy,.344],[cx+.302*Math.cos(b),cy+.302*Math.sin(b),.344]],.007,P,4);}
  ring(ge.metal,cx,cy,.345,.047,detail?16:10,.018);
  fill(ge.metal,[x+.318,.834,.298],[x+.426,.964,.311],.006);
  for(let j=0;j<4;j++)fill(ge.shadow,[x+.317,.370+j*.042,.294],[x+.43,.385+j*.042,.304]);
 }else{
  fill(ge.shadow,[x-.411,.35,.294],[x+.413,.996,.314],.012);
  for(let j=0;j<(detail?11:6);j++){
   const y=.383+j*(detail?.052:.098);
   ge.enamel.quad([x-.396,y,.352],[x+.398,y,.352],[x+.398,y+.032,.315],[x-.396,y+.032,.315],P);
  }
  for(const u of [-.407,.405])fill(ge.metal,[x+u-.017,.351,.302],[x+u+.017,1.003,.347]);
  fill(ge.metal,[x+.241,1.022,.296],[x+.411,1.067,.308],.004);
 }
 for(const e of [-1,1])fill(ge.metal,[x+e*.442-.014,1.05,.29],[x+e*.442+.014,1.078,.309],.006);
 for(const e of [-1,1])ge.copper.tube([[x+.345,.415+e*.045,-.298],[x+.38,.33+e*.045,-.322],[x+.39,.23+e*.035,-.323]],.013,P,detail?7:5);
 }
}
for(const [name,detail] of [['crossing-coolers-near',true],['crossing-coolers-mid',false]]){
 const model=new T.Group();model.name=name;
 const ge=Object.fromEntries(Object.keys(shades).map(k=>[k,new Shape()]));
 addBits(ge,model,detail,[-1.25,0]);
 const counts=Object.fromEntries(Object.entries(ge).map(([k,s])=>[k,mesh(shades[k].name,s,shades[k],model)]));
 const triangles=Object.values(counts).reduce((a,b)=>a+b,0);
 const b=new T.Box3().setFromObject(model);
 assert(b.min.x>=-1.9&&b.max.x<=1.9&&b.min.y>=.0799&&b.max.y<=1.12&&b.min.z>=-.45&&b.max.z<=.45);
 const glb=Buffer.from(await new GLTFExporter().parseAsync(model,{binary:true}));
 const meta=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)).toString());
 assert.equal(glb.toString('ascii',0,4),'glTF');assert.equal(glb.length,glb.readUInt32LE(8));
 assert(meta.buffers.every(b=>!b.uri));assert.equal(meta.meshes.length,6);
 for(const o of model.children){const g=o.geometry,v=g.attributes.position, ix=g.index;const pos=i=>new T.Vector3().fromBufferAttribute(v,ix.getX(i));for(let i=0;i<ix.count;i+=3){const p=pos(i);assert(pos(i+1).sub(p).cross(pos(i+2).sub(p)).lengthSq()>1e-18,'degenerate '+o.name+' '+i);}}
 for(const q of meta.meshes.flatMap(m=>m.primitives)){const acc=meta.accessors[q.indices], pos=meta.accessors[q.attributes.POSITION];assert(acc.max[0]<pos.count&&acc.count%3===0);}
 writeFileSync(join(out,name+'.glb'),glb);fixtures.push({name,triangles,counts,min:b.min.toArray(),max:b.max.toArray(),bytes:glb.length});
}
assert(fixtures[1].triangles<fixtures[0].triangles*.70);
writeFileSync(join(out,'receipt.json'),JSON.stringify({part:'211 m crossing . cooler bank',row:210,source:row,worldPivot:row.slice(1,4),yawDegrees:296,localFront:'+Z',rot:native[0].rot,models:fixtures},null,2)+'\n');
console.log(fixtures);
