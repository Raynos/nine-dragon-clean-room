// Three roof pavilion lantern meshes, authoring from the game's native metrics.
// Export-neutral GLB with Unity/glTF +Y up; place pivot at hanger attachment.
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
const makeMat=(name,color,rough,metal,glow)=>new T.MeshStandardMaterial({name,color:tint(color),roughness:rough,metalness:metal,emissive:tint(glow??0),emissiveIntensity:1});
const bronze=makeMat('Patinated bronze',0x544134,.71,.75);
const linen=makeMat('Dyed paper silk',0xc98a44,.83,0,0x9b4b1b);
const oiled=makeMat('Lacquered hardwood',0x3a1c1b,.72,.08);
const cord=makeMat('Twisted red cord',0x682723,.88,.05);
const recipes=[
 {id:'folded-paper',rib:12,profile:[[.09,-.70],[.19,-.64],[.263,-.53],[.283,-.36],[.259,-.24],[.183,-.18],[.09,-.145]],trim:'turned'},
 {id:'hex-service',rib:6,profile:[[.09,-.70],[.202,-.655],[.262,-.58],[.262,-.25],[.202,-.184],[.09,-.145]],trim:'box'},
 {id:'ribbed-bell',rib:16,profile:[[.09,-.70],[.239,-.66],[.282,-.61],[.275,-.48],[.218,-.3],[.155,-.218],[.09,-.145]],trim:'turned'},
];
const measures=[];
function mesh(name,s,material,group){
 const g=s.build(),clean=new T.BufferGeometry(), raw=g.attributes.normal, p=g.attributes.position;
 const n=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){const v=new T.Vector3(raw.getX(i),raw.getY(i),raw.getZ(i)).normalize();n.set(v.toArray(),3*i);}
 clean.setAttribute('position',p);clean.setAttribute('normal',new T.BufferAttribute(n,3));clean.setIndex(g.index);clean.computeBoundingBox();
 const m=new T.Mesh(clean,material);m.name=name;group.add(m);
 return clean.index.count/3;
}
for(const r of recipes){
 const group=new T.Group();group.name=r.id+' | Nine Dragon City 2';
 const shade=new Shape(), framework=new Shape(), frame=new Shape(), braid=new Shape();
 const f=r.profile, sides=r.id==='hex-service'?6:r.rib*2;
 turned(shade,[0,0,0],f,P,sides);
 // Thin radial cane ribs track the silhouette; no additional sphere of glow.
 for(let i=0;i<r.rib;i++){
  const a=i*Math.PI*2/r.rib;
  framework.tube(f.map(([x,y])=>[Math.cos(a)*(x+.004),y,Math.sin(a)*(x+.004)]),r.id==='hex-service'?.009:.005,P,5,true);
 }
 for(const [radius,y] of [f[0],f.at(-1)]){
  turned(frame,[0,y,0],[[radius+.016,-.026],[radius+.024,-.019],[radius+.024,.019],[radius+.014,.025]],P,sides);
  turned(frame,[0,y+.006,0],[[radius+.030,-.006],[radius+.030,.005]],P,sides);
 }
 turned(frame,[0,-.055,0],[[.039,-.035],[.046,-.012],[.046,.003],[.03,.028]],P,12);
 framework.tube([[0,-.09,0],[0,-.145,0]],.012,P,7,true);
 framework.tube([[0,-.023,0],[0,0,0]],.013,P,8,true);
 for (const e of [-1,1]) framework.tube([[e*.055,-.03,0],[e*.032,-.027,0],[e*.032,-.069,0]],.005,P,5,true);
 // A knot and tassel fit the original reference's ~0.97m hanger-to-bottom band.
 braid.tube([[0,-.72,0],[0,-.77,0],[.016,-.91,.015]],.013,P,6,true);
 turned(braid,[0,-.79,0],[[.023,-.013],[.029,0],[.019,.025],[0,.03]],P,9);
 for(let i=0;i<7;i++){const a=i*2*Math.PI/7; braid.tube([[0,-.795,0],[Math.sin(a)*.014,-.872,Math.cos(a)*.014],[.013+Math.sin(a)*.024,-.95+(i%3)*.007,Math.cos(a)*.027]],.004,P,4,true);}
 if(r.trim==='box')for(let i=0;i<6;i++){const a=i*60;frame.at([0,0,0],a,()=>frame.box([-.051,-.688,.154],[.051,-.635,.179],P));}
 const counts={paper:mesh('Paper shade',shade,linen,group),ribs:mesh('Cane ribs and hangers',framework,bronze,group),collars:mesh('Collars and crown',frame,oiled,group),cord:mesh('Tie and tassel',braid,cord,group)};
 const b=new T.Box3().setFromObject(group), size=b.getSize(new T.Vector3());
 assert(b.max.y<=.014&&b.min.y>=-.97&&Math.max(size.x,size.z)<.60);
 const triangles=Object.values(counts).reduce((a,b)=>a+b,0);assert(triangles>0&&triangles<3900);
 const glb=await new GLTFExporter().parseAsync(group,{binary:true});
 const buf=Buffer.from(glb);assert.equal(buf.toString('ascii',0,4),'glTF');assert.equal(buf.readUInt32LE(8),buf.length);
 writeFileSync(join(out,r.id+'.glb'),buf);
 measures.push({id:r.id,triangles,counts,bounds:[b.min.toArray(),b.max.toArray()],bytes:buf.length});
}
assert.equal(new Set(measures.map(m=>m.triangles)).size,3);
writeFileSync(join(out,'receipt.json'),JSON.stringify(measures,null,2)+'\n');
