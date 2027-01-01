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
export function farArtOn(file: string, solids: readonly Solid[], search = globalThis.location?.search ?? ''): false | 'strict' | 'substrate' {
  // This old, packed stock ABI proves 96–111 unused. Never reinterpret untested new releases.
  const mode = new URLSearchParams(search).get('v31NewTowerArt');
  return file === ARCHIVE && !solids.some(b=>b.paint && b.paint.as>=96 && b.paint.as<=111) && (mode === 'yes' ? 'substrate' : mode === 'strict' ? 'strict' : false);
}
const keyOf=(cell:string,b:Solid)=>JSON.stringify([cell,b.nth,b.piece,b.of,b.x,b.y,b.z,b.hx,b.hy,b.hz,b.rot??null,b.paint??null,b.was??null]);
export function farArt(cell: string, boxes: readonly BoxCol[], mesh: Mesh): void {
  exact ??= new Set(rows);
  for (let i=0;i<boxes.length;i++) {
    const b=boxes[i] as Solid;
    if (!b.paint || b.paint.as<64 || b.paint.as>79 || b.of!=='2700' || !exact.has(keyOf(cell,b))) continue;
    const carrier=b.paint.as+32;
    for (const face of [0,1,4,5]) for (let a=0;a<4;a++) {
      const k=(i*24+face*4+a)*4+3, kind=mesh.nrm[k]!;
      // Four shared corners carry one identical code; high-end bit unchanged.
      if ((kind&127)===b.paint.as) mesh.nrm[k]=(kind&128)|carrier;
    }
  }
}
''')
edit('src/page/cells.ts',[("import { landTris, type Tri } from './land';","import { landTris, type Tri } from './land';\nimport { farArt } from './far-art';"),("make(id: CellId, absent?: (b: BoxCol) => boolean): PageCell {","make(id: CellId, absent?: (b: BoxCol) => boolean, art = false): PageCell {"),("const mesh = joinMesh(absent ? c.boxes.filter((b) => !absent(b)) : c.boxes, c.tris,","const boxes = absent ? c.boxes.filter((b) => !absent(b)) : c.boxes;\n    const mesh = joinMesh(boxes, c.tris,"),("/* (only the outer ones reach a side,","if (art) farArt(id, boxes, mesh);\n    /* (only the outer ones reach a side,")])
edit('src/zone/city/stream.ts',[("seen: Seen | null, phone: boolean) {","seen: Seen | null, phone: boolean, art = false) {"),("|| !!this.painted?.takes(b as Solid, true)).mesh;","|| !!this.painted?.takes(b as Solid, true), art).mesh;"),("seen: Seen | null; /** cut beforehand */ land?: Land | null","seen: Seen | null; /** cut beforehand */ land?: Land | null; farArt?: boolean"),("cells, drawing, o.seen, o.tier.name === 'phone');","cells, drawing, o.seen, o.tier.name === 'phone', o.farArt);")])
edit('src/zone/city/open.ts',[("import { waterSheet } from '../../page/water';","import { waterSheet } from '../../page/water';\nimport { farArtOn } from '../../page/far-art';"),("  const ground = await CityGround.open(built, day.look(cityWalls(file.palette, day.shines, Object.values(CLOSE)[0]?.(screen.wear))), { renderer, camera, tier, seen, land: await land }),","  const art = farArtOn(now.file, built.geo.solids), close = Object.values(CLOSE)[0]?.(screen.wear);\n  const ground = await CityGround.open(built, day.look(cityWalls(file.palette, day.shines, close), art ? cityWalls(file.palette, day.shines, close, art) : undefined), { renderer, camera, tier, seen, land: await land, farArt: !!art }),")])
edit('pages/city/day.ts',[("readonly look = (material: THREE.Material) =>","readonly look = (material: THREE.Material, farMaterial?: THREE.Material) =>"),("return { material, light:","return { material, ...(farMaterial && { far: farMaterial }), light:")])
edit('pages/city/look.ts',[("near?: NearLook): THREE.MeshStandardNodeMaterial {","near?: NearLook, farArt: false | 'strict' | 'substrate' = false): THREE.MeshStandardNodeMaterial {"),("told = floor((varying(byte.sub(end.mul(128))) as unknown as F).add(0.5)) as unknown as F,","raw = floor((varying(byte.sub(end.mul(128))) as unknown as F).add(0.5)) as unknown as F, tag = farArt ? raw.greaterThan(95.5).and(raw.lessThan(111.5)) : null, told = (tag ? select(tag, raw.sub(32), raw) : raw) as F,"),("near: by, plot: inside0 })","near: by, plot: inside0, ...(tag && { art: { weight: select(tag, smoothstep(90,140,p.sub(cameraPosition as unknown as V).length()), float(0)), mode: farArt as 'strict' | 'substrate' } }) })")])
edit('pages/city/facade.ts',[("plot: N;","plot: N;\n  /** only explicitly tagged far rows: existing facade masks and shine retain ownership */ art?: { weight: N; mode: 'strict' | 'substrate' };"),("near, plot }: Front)","near, plot, art }: Front)"),("  let q: N = wall.mul(wet).mul(float(1).sub(leak).sub(lip));","  // Art is one of two deliberately separate review modes. In substrate mode,\n  // wall paint is composited BEFORE all original opening/fixture operations. The exact\n  // home geometry/material masks, window glass/reveal colours and lamps remain stock.\n  let artColour: N;\n  if (art) {\n    // Two scales: a phase-aligned four-storey register and a 12-storey thermal/mechanical course.\n    // The lot and front already used by stock windows give coherent buildings, not random per-box colors.\n    const r4: N = fract(storey.div(4).add(high.div(12))).mul(12);\n    const r12: N = fract(storey.div(12).add(high.div(36))).mul(36);\n    const shadowBand: N = box(r4, .15, 1.3, soft.max(.16));\n    const coping: N = box(r4, 1.32, 2.15, soft.max(.16));\n    const thermal: N = box(r12, 24, 28.3, soft.max(.38));\n    const spine: N = smoothstep(8.3, 9.5, abs(front)).mul(smoothstep(12.0, 11.1, abs(front)));\n    const style: N = b(19), copper: N = smoothstep(.58,.86,b(71));\n    const plasterArt: N = mix(vec3(.52,.44,.33),vec3(.28,.36,.38),style);\n    const deepArt: N = mix(vec3(.105,.073,.047),vec3(.042,.085,.105),style);\n    const edgeArt: N = mix(vec3(.79,.64,.43),vec3(.53,.64,.56),copper);\n    const field: N = mix(plasterArt,deepArt,max(max(shadowBand.mul(.90),spine.mul(.96)),thermal.mul(.82)));\n    const structure: N = mix(field,edgeArt,coping.mul(.83));\n    artColour = structure.mul(wet).mul(float(1).sub(leak).sub(lip)).mul(stain.mul(.24).oneMinus());\n  }\n  let q: N = wall.mul(wet).mul(float(1).sub(leak).sub(lip));\n  if (art?.mode === 'substrate') {\n    // Repair and light spill are pre-existing wall accents; keep them by attenuation.\n    const spill: N = smoothstep(.32, -.015, border).mul(hole.oneMinus()).mul(some);\n    q = mix(q, artColour, art.weight.mul(.94).mul(repair.oneMinus()).mul(spill.oneMinus()));\n  }"),("  q = mix(q, q.mul(.09), gap);",'''  if (art?.mode === 'strict') {
    // No source-address gate in the fragment. All source identity was resolved at mesh build.
    // Preserve any fraction of a window, shutter, slab, household fixture and its drip.
    const protectedArt: N = max(max(max(hole,rim),wing),max(max(rail,slab),max(hung,over))).max(max(max(cooler,drip),max(hood,pipes))).max(wept).max(gap).max(bounce).max(repair);
    const opaqueArt: N = step(protectedArt, .000001);
    q = mix(q,artColour!.mul(course.mul(.26).oneMinus()),opaqueArt.mul(art.weight).mul(.94));
  }
  q = mix(q, q.mul(.09), gap);''')])
patch=[]
for p,(old,new) in files.items():
 q=W/p;q.parent.mkdir(exist_ok=True,parents=True);q.write_text(new)
 patch.extend(difflib.unified_diff(old.splitlines(True),new.splitlines(True),fromfile='a/'+p if old else '/dev/null',tofile='b/'+p))
(P/'v31-far-art.patch').write_text(''.join(patch))
print('made',len(files),'paths')
