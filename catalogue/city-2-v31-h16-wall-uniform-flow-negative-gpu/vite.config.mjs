import {defineConfig} from 'vite';import {resolve} from 'node:path';import {realpathSync} from 'node:fs';
const sourceRoot=realpathSync(resolve(import.meta.dirname,'source'))+'/';
export default defineConfig({root:resolve(import.meta.dirname),resolve:{preserveSymlinks:false,dedupe:['three']},plugins:[{
 name:'phase-material-exact-pinned-source',
 enforce:'pre',
 transform(code,id){
 if(id.endsWith('/pages/city/facade.ts')){
  const patches=[
   ['colour: N; shine: N; /** 1 where only the far form is left */','colour: N; solidWall: N; shine: N; /** 1 where only the far form is left */'],
   ['q = mix(q, vec3(.1, .09, .085), pipes); q = mix(q, mix(vec3(.3, .29, .27), paint.mul(1.25), h(29)), rim);','q = mix(q, vec3(.1, .09, .085), pipes); const solidWall: N = min(mix(q, q.mul(.09), gap), .9); q = mix(q, mix(vec3(.3, .29, .27), paint.mul(1.25), h(29)), rim);'],
   ['return { colour: min(q, .9), shine:', 'return { colour: min(q, .9), solidWall, shine:']
  ];for(const [a,b] of patches){if(code.split(a).length!==2)throw Error('source facade patch mismatch: '+a);code=code.replace(a,b)}return code;
 }
 if(!id.endsWith('/pages/city/look.ts'))return;
  const patches=[
   ["lit: THREE.Node, near?: NearLook): THREE.MeshStandardNodeMaterial","lit: THREE.Node, near?: NearLook, useFacadePhase = false, useRelief = false, useParentPlane = false, normalBlend = 0, useDepth = false): THREE.MeshStandardNodeMaterial"],
   ["const up = p.y.div(3).sub(as.sub(64).div(12))","const phaseZ = useFacadePhase ? attribute<'float'>('facadePhase', 'float') as unknown as F : t.z as unknown as F; const relief = useRelief ? attribute<'float'>('facadeReliefKind','float') as unknown as F : float(0) as unknown as F; const tagged = relief.greaterThan(63.5).and(relief.lessThan(80.5)).and(as.equal(16)); const houseKind = useRelief ? select(tagged,relief,as) as unknown as F : as; const wallBack = houseKind.greaterThan(79.5); const up = p.y.div(3).sub(houseKind.sub(64).div(12))"],
   ["tall = select(back, float(3.2), float(3)) as unknown as F, floors = select(back, p.y.div(3.2), up)","tall = select(wallBack, float(3.2), float(3)) as unknown as F, floors = select(wallBack, p.y.div(3.2), up)"],
   ["un = floor(t.z), across = fract(t.z)","un = floor(phaseZ), across = fract(phaseZ)"],
   ["side = (fwidth(t.z) as unknown as F)","side = (fwidth(phaseZ) as unknown as F)"],
   ["across: t.z as unknown as F","across: (useFacadePhase ? attribute<'float'>('facadePhase', 'float') : t.z) as unknown as F"]
   ,["m.emissiveNode = shines.mul(lit as F) as unknown as V;","m.emissiveNode = (useRelief ? select(tagged,vec3(0),shines) : shines).mul(lit as F) as unknown as V;"],
   ["select(as.greaterThan(15.5), select(keeps, q, aged), c)) as unknown as V;", "select(as.greaterThan(15.5), select(keeps, q, aged), c)) as unknown as V; if(useRelief) c = select(tagged, mix(worn(front0.solidWall as V), (front0.solidWall as V).mul(.84), (front0.far as F).mul(.75)).mul(useDepth ? mix(float(1), float(.73), smoothstep(.015,.32,attribute<'float'>('facadeReliefDepth','float') as unknown as F)) : float(1)), c).uniformFlow() as unknown as V;"]
  ];for(const [a,b] of patches){if(code.split(a).length!==2)throw Error('source phase patch mismatch: '+a);code=code.replace(a,b)}
  // Parent normal is exact source face, optional and safe for only the marked relief mesh.
  code=code.replaceAll('normalWorldGeometry','surfaceWorld');
  const names='mix, surfaceWorld, positionWorld';
  if(code.split(names).length!==2)throw Error('source TSL import mismatch');code=code.replace(names,'mix, normalWorldGeometry, normalViewGeometry, cameraViewMatrix, positionWorld');
  const a='  const m = new THREE.MeshStandardNodeMaterial';
  if(code.split(a).length!==2)throw Error('source material declaration mismatch');
  code=code.replace(a,"  const parent = useParentPlane ? attribute<'vec4'>('facadeParentNormal','vec4') : undefined; const surfaceWorld = parent ? select(parent.w.greaterThan(.5),parent.xyz,normalWorldGeometry).normalize() : normalWorldGeometry;\n"+a);
  const b="t = attribute<'vec4'>('tone', 'vec4').mul(255);";
  if(code.split(b).length!==2)throw Error('source tone declaration mismatch');
  code=code.replace(b,b+" if(parent&&normalBlend>0){const viewParent=cameraViewMatrix.transformDirection(surfaceWorld); m.normalNode=select(parent.w.greaterThan(.5),mix(normalViewGeometry,viewParent,float(normalBlend)).normalize(),normalViewGeometry) as typeof m.normalNode;}");
  return code;
 }
},{name:'source-module-receipt',generateBundle(){const names=[...this.getModuleIds()].filter(x=>x.startsWith(sourceRoot)&&!x.includes('/node_modules/')).map(x=>x.replace(sourceRoot,'').split('?')[0]);this.emitFile({type:'asset',fileName:'source-modules.json',source:JSON.stringify([...new Set(names)].sort(),null,2)});}}],build:{outDir:'dist',emptyOutDir:true}});
