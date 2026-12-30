import pathlib,sys,difflib
P=pathlib.Path(__file__).parent;ROOT=pathlib.Path(sys.argv[1]);W=pathlib.Path(sys.argv[2]);W.mkdir(parents=True,exist_ok=True); files={}
def edit(p, pairs):
 old=(ROOT/p).read_text();new=old
 for a,b in pairs:
  assert new.count(a)==1,(p,a,new.count(a))
  new=new.replace(a,b)
 files[p]=(old,new)
def add(p,data):files[p]=('',data)
add('src/page/v31-carriers.ts',(P/'source-carriers.ts').read_text())
add('src/page/far-art.ts','''// Opt-in, exact-source render-only carrier. No geometry, collision or paint identity changes.
import type { Solid } from '../core/place';
import type { BoxCol } from '../core/physics';
import type { Mesh } from './cells';
import { rows } from './v31-carriers';
const ARCHIVE = 'https://github.com/Raynos/nine-dragon-clean-room/releases/download/films/878defec-7f242b7d.city.gz';
let exact: Set<string> | undefined;
export function farArtOn(file: string, solids: readonly Solid[], search = globalThis.location?.search ?? ''): boolean {
  // This old, packed stock ABI proves 81/82 unused. Never reinterpret untested new releases.
  return new URLSearchParams(search).get('v31FarArt') === 'yes' && file === ARCHIVE && !solids.some(b=>b.paint?.as===81||b.paint?.as===82);
}
const keyOf=(cell:string,b:Solid)=>JSON.stringify([cell,b.nth,b.piece,b.of,b.x,b.y,b.z,b.hx,b.hy,b.hz,b.rot??null,b.paint??null,b.was??null]);
export function farArt(cell: string, boxes: readonly BoxCol[], mesh: Mesh): void {
  exact ??= new Set(rows);
  for (let i=0;i<boxes.length;i++) {
    const b=boxes[i] as Solid;
    if (b.paint?.as!==80 || (b.of!=='4931' && b.of!=='5045') || !exact.has(keyOf(cell,b))) continue;
    const carrier=b.of==='4931'?81:82;
    for (const face of [0,1,4,5]) for (let a=0;a<4;a++) {
      const k=(i*24+face*4+a)*4+3, kind=mesh.nrm[k]!;
      // Four shared corners carry one identical code; high-end bit unchanged.
      if ((kind&127)===80) mesh.nrm[k]=(kind&128)|carrier;
    }
  }
}
''')
edit('src/page/cells.ts',[("import { landTris, type Tri } from './land';","import { landTris, type Tri } from './land';\nimport { farArt } from './far-art';"),("make(id: CellId, absent?: (b: BoxCol) => boolean): PageCell {","make(id: CellId, absent?: (b: BoxCol) => boolean, art = false): PageCell {"),("const mesh = joinMesh(absent ? c.boxes.filter((b) => !absent(b)) : c.boxes, c.tris,","const boxes = absent ? c.boxes.filter((b) => !absent(b)) : c.boxes;\n    const mesh = joinMesh(boxes, c.tris,"),("/* (only the outer ones reach a side,","if (art) farArt(id, boxes, mesh);\n    /* (only the outer ones reach a side,")])
edit('src/zone/city/stream.ts',[("seen: Seen | null, phone: boolean) {","seen: Seen | null, phone: boolean, art = false) {"),("|| !!this.painted?.takes(b as Solid, true)).mesh;","|| !!this.painted?.takes(b as Solid, true), art).mesh;"),("seen: Seen | null; /** cut beforehand */ land?: Land | null","seen: Seen | null; /** cut beforehand */ land?: Land | null; farArt?: boolean"),("cells, drawing, o.seen, o.tier.name === 'phone');","cells, drawing, o.seen, o.tier.name === 'phone', o.farArt);")])
edit('src/zone/city/open.ts',[("import { waterSheet } from '../../page/water';","import { waterSheet } from '../../page/water';\nimport { farArtOn } from '../../page/far-art';"),("  const ground = await CityGround.open(built, day.look(cityWalls(file.palette, day.shines, Object.values(CLOSE)[0]?.(screen.wear))), { renderer, camera, tier, seen, land: await land }),","  const art = farArtOn(now.file, built.geo.solids), close = Object.values(CLOSE)[0]?.(screen.wear);\n  const ground = await CityGround.open(built, day.look(cityWalls(file.palette, day.shines, close), art ? cityWalls(file.palette, day.shines, close, true) : undefined), { renderer, camera, tier, seen, land: await land, farArt: art }),")])
edit('pages/city/day.ts',[("readonly look = (material: THREE.Material) =>","readonly look = (material: THREE.Material, farMaterial?: THREE.Material) =>"),("return { material, light:","return { material, ...(farMaterial && { far: farMaterial }), light:")])
edit('pages/city/look.ts',[("near?: NearLook): THREE.MeshStandardNodeMaterial {","near?: NearLook, farArt = false): THREE.MeshStandardNodeMaterial {"),("told = floor((varying(byte.sub(end.mul(128))) as unknown as F).add(0.5)) as unknown as F,","raw = floor((varying(byte.sub(end.mul(128))) as unknown as F).add(0.5)) as unknown as F, tag = farArt ? raw.equal(81).or(raw.equal(82)) : null, told = (tag ? select(tag, float(80), raw) : raw) as F,"),("near: by, plot: inside0 })","near: by, plot: inside0, ...(tag && { art: { weight: select(tag, smoothstep(120,160,p.sub(cameraPosition as unknown as V).length()), float(0)), second: step(81.5,raw) } }) })")])
edit('pages/city/facade.ts',[("plot: N;","plot: N;\n  /** only explicitly tagged far rows: existing facade masks and shine retain ownership */ art?: { weight: N; second: N };"),("near, plot }: Front)","near, plot, art }: Front)"),("  q = mix(q, q.mul(.09), gap);",'''  if (art) {
    // No source-address gate in the fragment. All source identity was resolved at mesh build.
    // Preserve any fraction of a window, shutter, slab, household fixture and its drip.
    const protectedArt: N = max(max(max(hole,rim),wing),max(max(rail,slab),max(hung,over))).max(max(max(cooler,drip),max(hood,pipes))).max(wept).max(gap);
    const opaqueArt: N = step(protectedArt, .000001);
    const ry: N = fract(y.div(12.8)).mul(12.8), rx: N = fract(along.div(25.6)).mul(25.6);
    // Four-storey registers, broad service spines, coping band; metre-scale marks survive distance.
    const recess: N = smoothstep(0.4,1.1,ry).mul(smoothstep(3.6,2.9,ry));
    const sill: N = smoothstep(3.3,3.55,ry).mul(smoothstep(4.1,3.85,ry));
    const spine: N = smoothstep(0.1,.85,rx).mul(smoothstep(3.8,3.1,rx));
    const baseArt: N = mix(vec3(.40,.42,.35),vec3(.32,.24,.15),art.second);
    const deepArt: N = mix(vec3(.065,.12,.13),vec3(.14,.055,.032),art.second);
    const edgeArt: N = mix(vec3(.71,.63,.42),vec3(.68,.45,.25),art.second);
    // Return opaque wall paint, not emissive. Keep stock rain/age, local fixtures, windows and all lighting.
    const artColour: N = mix(mix(baseArt,deepArt,max(recess.mul(.95),spine.mul(.85))),edgeArt,sill.mul(.7)).mul(course.mul(.18).oneMinus());
    q = mix(q,artColour,opaqueArt.mul(art.weight).mul(.91));
  }
  q = mix(q, q.mul(.09), gap);''')])
patch=[]
for p,(old,new) in files.items():
 q=W/p;q.parent.mkdir(exist_ok=True,parents=True);q.write_text(new)
 patch.extend(difflib.unified_diff(old.splitlines(True),new.splitlines(True),fromfile='a/'+p if old else '/dev/null',tofile='b/'+p))
(P/'v31-far-art.patch').write_text(''.join(patch))
print('made',len(files),'paths')
