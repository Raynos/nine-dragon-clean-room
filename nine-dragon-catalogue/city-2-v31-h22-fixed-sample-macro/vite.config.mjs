import {defineConfig} from 'vite';import {resolve} from 'node:path';import {realpathSync} from 'node:fs';
const sourceRoot=realpathSync(resolve(import.meta.dirname,'source'))+'/';
const patch=(code, pairs, label)=>{for(const [a,b] of pairs){if(code.split(a).length!==2)throw Error('source patch mismatch '+label+': '+a);code=code.replace(a,b)}return code};
export default defineConfig({root:resolve(import.meta.dirname),resolve:{preserveSymlinks:false,dedupe:['three']},plugins:[{
 name:'source-macro-opt-in',enforce:'pre',
 transform(code,id){
  if(id.endsWith('/pages/city/facade.ts'))return patch(code,[
    ['colour: N; shine: N; /** 1 where only the far form is left */','colour: N; macroGuard: N; shine: N; /** 1 where only the far form is left */'],
    ['return { colour: min(q, .9), shine:','// Conservative derivative-expanded protection. Original graph is not rewritten.\n  const macroGuard: N = max(max(max(hole,rim),max(wing,hood)),max(max(rail,slab),max(hung,cooler))).add(bounce).add(gap).add(pipes).add(drip).add(over).add(box(across,.045,.955,side.add(.035)).mul(box(high,-.07,2.90,soft.add(.06))).mul(on)).add(box(across,x0.sub(.19),x1.add(.19),side.add(.035)).mul(box(high,y0.sub(.13),y1.add(.30),soft.add(.06))).mul(some));\n  return { colour: min(q, .9), macroGuard, shine:']
    ],'facade');
  if(!id.endsWith('/pages/city/look.ts'))return;
  return patch(code,[
   ['lit: THREE.Node, near?: NearLook): THREE.MeshStandardNodeMaterial','lit: THREE.Node, near?: NearLook, macroEnabled = false, macroAmount: THREE.Node = float(0), macroStyle: THREE.Node = float(0), macroAnalytic = false, pixelCone: THREE.Node = float(.001)): THREE.MeshStandardNodeMaterial'],
   ['select(as.greaterThan(15.5), select(keeps, q, aged), c)) as unknown as V;', `select(as.greaterThan(15.5), select(keeps, q, aged), c)) as unknown as V;
    // Optional existing FAR source face bank, no derivatives inside a varying branch.
    // A single smooth distance fade leaves active near, windows, lights, roofs and all non-owner faces unmodified.
    if(macroEnabled && !near && macroAnalytic) {
      // H21 analytical-footprint macro only: no new fragment derivatives in this branch.
      // Original source façade guard/color/phase and original geometry remain unchanged.
      const mark=attribute<'float'>('macroFamily','float') as unknown as F;
      const ownFace=mark.greaterThan(.5).and(flat.not()).and(indoors.equal(0));
      const opaque=as.equal(16).or(as.equal(19));
      const plasterOnly=home.or(back).and((front0.macroGuard as F).equal(0));
      const enabled=ownFace.and(opaque.or(plasterOnly));
      const ray=p.sub(cameraPosition as unknown as V) as unknown as V;
      const range=ray.length() as unknown as F;
      const faceCos=abs(ray.dot(normalWorldGeometry as unknown as V).div(max(range,.01))) as unknown as F;
      // Supplied by exact full virtual vertical FOV/height, retained through cropped viewport.
      // Increase conservative footprint at grazing incidence; never sharpen beyond cone estimate.
      const projectedFootprint=range.mul(pixelCone as F).div(faceCos.max(.22)) as unknown as F;
      const fade=smoothstep(90,150,range) as unknown as F;
      const nativeTier=select(opaque,p.y.div(13.5),floors.div(4)) as unknown as F;
      const tierWidth=projectedFootprint.div(select(opaque,float(13.5),tall.mul(4))).clamp(.01,.8) as unknown as F;
      const tp=fract(nativeTier) as unknown as F;
      const tAA=smoothstep(.07,.38,tierWidth).oneMinus() as unknown as F;
      const plinth=smoothstep(.015,.075,tp).mul(smoothstep(.31,.18,tp)).mul(tAA) as unknown as F;
      const broadPanel=smoothstep(.23,.43,tp).mul(smoothstep(.87,.72,tp)).mul(tAA) as unknown as F;
      const lintel=smoothstep(.66,.79,tp).mul(smoothstep(.99,.91,tp)).mul(tAA) as unknown as F;
      const pierAt=along.div(18.0) as unknown as F;
      const pierWidth=projectedFootprint.div(18).clamp(.01,.8) as unknown as F;
      const pierOff=abs(fract(pierAt.sub(.5)).sub(.5)) as unknown as F;
      const widePier=smoothstep(.045,pierWidth.add(.045),pierOff).oneMinus().mul(smoothstep(.12,.5,pierWidth).oneMinus()).mul(.18) as unknown as F;
      const wash=select(mark.lessThan(1.5),vec3(1.26,.85,.65),select(mark.lessThan(2.5),vec3(.64,1.08,1.23),select(mark.lessThan(3.5),vec3(1.25,1.12,.72),vec3(.78,.90,1.22)))) as unknown as V;
      const shading=float(1.04).add(broadPanel.mul(.20)).sub(plinth.mul(.32)).add(lintel.mul(.16)).sub(widePier) as unknown as F;
      const grade=clamp(wash.mul(shading),vec3(.52),vec3(1.48)) as unknown as V;
      const strength=fade.mul(macroAmount as F).mul(select(opaque,float(1),float(.94))) as unknown as F;
      c=c.mul(select(enabled,mix(vec3(1),grade,strength),vec3(1))) as unknown as V;
    } else if(macroEnabled && !near) {
      const mark = attribute<'float'>('macroFamily','float') as unknown as F;
      const ownFace = mark.greaterThan(.5).and(flat.not()).and(indoors.equal(0));
      const opaque = as.equal(16).or(as.equal(19));
      const plasterOnly = home.or(back).and((front0.macroGuard as F).equal(0));
      const enabled = ownFace.and(opaque.or(plasterOnly));
      const fade = smoothstep(90, 150, p.sub(cameraPosition as unknown as V).length()) as unknown as F;
      const band = p.y.div(10.8) as unknown as F;
      const width = fwidth(band) as unknown as F;
      const phase = fract(band) as unknown as F;
      const datum = smoothstep(.015, .065, phase).mul(smoothstep(.15,.09,phase)).mul(smoothstep(.035,.18,width).oneMinus()) as unknown as F;
      const cap = smoothstep(.86,.91,phase).mul(smoothstep(.985,.96,phase)).mul(smoothstep(.035,.18,width).oneMinus()) as unknown as F;
      const bayLine = line(along.div(9.6) as unknown as F,.045).mul(.22) as unknown as F;
      const cellTint = select(mark.lessThan(1.5),vec3(1.16,.89,.72),select(mark.lessThan(2.5),vec3(.74,1.03,1.12),select(mark.lessThan(3.5),vec3(1.17,1.07,.84),vec3(.88,.92,1.11)))) as unknown as V;
      const lightShade = float(1.08).sub(datum.mul(.35)).add(cap.mul(.18)).sub(bayLine) as unknown as F;
      const strength = fade.mul(macroAmount as F).mul(select(opaque,float(1),float(.66))) as unknown as F;
      // Multiplicative identity for all zero-mask pixels, no change to stock phase/shininess or geometry.
      // H19 broad structural panel grade: source owner's local colour is retained,
      // with aged terrace bands and shadow/reveal hierarchy at distances where fine
      // fixtures no longer convey the city's architecture. The H18 formula remains
      // separately controllable and neither branch overwrites any guarded source pixel.
      const wash = select(mark.lessThan(1.5),vec3(1.25,.87,.66),select(mark.lessThan(2.5),vec3(.67,1.04,1.21),select(mark.lessThan(3.5),vec3(1.24,1.12,.74),vec3(.82,.90,1.21)))) as unknown as V;
      const panel = smoothstep(.20,.46,phase).mul(smoothstep(.89,.70,phase)).mul(smoothstep(.07,.34,width).oneMinus()) as unknown as F;
      const lipBand = smoothstep(.01,.055,phase).mul(smoothstep(.24,.095,phase)).mul(smoothstep(.05,.24,width).oneMinus()) as unknown as F;
      const longPier = line(along.div(11.5) as unknown as F,.085).mul(.22) as unknown as F;
      const enhancedShade = float(1.03).add(panel.mul(.15)).sub(lipBand.mul(.34)).add(cap.mul(.22)).sub(longPier) as unknown as F;
      const oldGrade = clamp(cellTint.mul(lightShade),vec3(.57),vec3(1.36)) as unknown as V;
      const upgraded = clamp(wash.mul(enhancedShade),vec3(.52),vec3(1.46)) as unknown as V;
      // H20: broad massing-grade hierarchy, aligned to the original native
      // storey phase for housing and absolute vertical position for opaque blocks.
      // No new windows, geometry, light emission or surface-normal changes.
      // Screen-width filters deliberately fade the tier/pilaster features from afar.
      const prevStyle = clamp(macroStyle as F,0,1) as unknown as F;
      const newStyle = clamp((macroStyle as F).sub(1),0,1) as unknown as F;
      const nativeTier = select(opaque,p.y.div(13.5),floors.div(4)) as unknown as F;
      const tWidth = fwidth(nativeTier) as unknown as F, tp=fract(nativeTier) as unknown as F;
      const tAA=smoothstep(.07,.38,tWidth).oneMinus() as unknown as F;
      const plinth = smoothstep(.015,.075,tp).mul(smoothstep(.31,.18,tp)).mul(tAA) as unknown as F;
      const broadPanel = smoothstep(.23,.43,tp).mul(smoothstep(.87,.72,tp)).mul(tAA) as unknown as F;
      const lintel = smoothstep(.66,.79,tp).mul(smoothstep(.99,.91,tp)).mul(tAA) as unknown as F;
      const widePier = line(along.div(18.0) as unknown as F,.09).mul(.18) as unknown as F;
      const H20Wash=select(mark.lessThan(1.5),vec3(1.26,.85,.65),select(mark.lessThan(2.5),vec3(.64,1.08,1.23),select(mark.lessThan(3.5),vec3(1.25,1.12,.72),vec3(.78,.90,1.22)))) as unknown as V;
      const H20Shading = float(1.04).add(broadPanel.mul(.20)).sub(plinth.mul(.32)).add(lintel.mul(.16)).sub(widePier) as unknown as F;
      const H20Grade = clamp(H20Wash.mul(H20Shading),vec3(.52),vec3(1.48)) as unknown as V;
      const grade = mix(mix(oldGrade,upgraded,prevStyle),H20Grade,newStyle) as unknown as V;
      const strength2 = fade.mul(macroAmount as F).mul(select(opaque,float(1),mix(mix(float(.66),float(.84),prevStyle),float(.94),newStyle))) as unknown as F;
      const multiplier = select(enabled,mix(vec3(1),grade,strength2),vec3(1)) as unknown as V;
      c = c.mul(multiplier) as unknown as V;
    }`]
   ],'look');
 }
},{name:'source-module-receipt',generateBundle(){const names=[...this.getModuleIds()].filter(x=>x.startsWith(sourceRoot)&&!x.includes('/node_modules/')).map(x=>x.replace(sourceRoot,'').split('?')[0]);this.emitFile({type:'asset',fileName:'source-modules.json',source:JSON.stringify([...new Set(names)].sort(),null,2)});}}],build:{outDir:'dist',emptyOutDir:true}});
