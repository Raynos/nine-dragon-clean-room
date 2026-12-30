import gzip,json,pathlib,sys,difflib
ROOT=pathlib.Path(sys.argv[1]);P=pathlib.Path(__file__).parent; W=pathlib.Path(sys.argv[2]); W.mkdir(exist_ok=True,parents=True)
d=json.load(gzip.open(P/'faces.json.gz'))
# Only existing stock ordinary facade rows. Colors deliberately linear, not a global tone mapper.
styles={'104':{'base':[.39,.28,.13],'accent':[.13,.075,.044],'lift':[.65,.47,.22],'period':12.8,'anchor':63.5},'124':{'base':[.10,.28,.195],'accent':[.032,.10,.095],'lift':[.35,.51,.34],'period':12.8,'anchor':64},'2648':{'base':[.49,.24,.14],'accent':[.065,.18,.18],'lift':[.64,.48,.27],'period':12,'anchor':325},'2670':{'base':[.20,.35,.33],'accent':[.09,.19,.21],'lift':[.58,.37,.19],'period':12,'anchor':250}}
# gate has exact unquantized plane normal, row-fragment floor bounds and native face byte identity.
unique=[]
for f in d['targets']:
 v=dict(gate=f['gate'],own=f['own'],as_=f['paint']['as'],tint=f['paint']['tint'],group=f['group'])
 if v not in unique:unique.append(v)
for v in unique:
 v['style']=styles[v['group']]
 groupfaces=[f for f in d['targets'] if f['group']==v['group']]
 allpts=[p for f in groupfaces for p in f['P']]
 v['bounds']=[[min(p[i] for p in allpts)-.03 for i in range(3)],[max(p[i] for p in allpts)+.03 for i in range(3)]]
(W/'gate-table.json').write_text(json.dumps(unique,indent=2)+'\n')
def n(x):return format(x,'.10g')
def arr(a):return '['+','.join(n(v) for v in a)+']'
ts='''/** Source-pin trial only; exact stock row shells, no geometry or runtime placement changes.
 * Shader does not retain stable IDs. The world plane, oriented bounds and own/as/tint
 * tuple is the tested surrogate. Re-run collision proof before carrying to another pin. */
const v31Bands = '''+json.dumps(unique,separators=(',',':')).replace('"as_"','"as_"')+''' as const;
function v31Macro(p: V, N: V, as: F, tint: F, own: F): { tone: V; weight: F } {
  // Deliberate static branches make the common case four cheap, source-specific
  // paint+world-box tests, rather than computing all 32 patterns on every city dot.
  // No derivatives or textures are inside these branches.
  const answer: any = Fn(() => {
    const tone: any = vec3(0).toVar(), found: any = float(0).toVar();
    const away: any = smoothstep(90,125,p.sub(cameraPosition as unknown as V).length());
    for (const group of ['104','124','2648','2670']) {
      const rows = v31Bands.filter(r=>r.group===group);
      const r0 = rows[0]!, lo0=rows[0]!.bounds[0], hi0=rows[0]!.bounds[1];
      const inBox: any = step(lo0[0],p.x).mul(step(p.x,hi0[0])).mul(step(lo0[1],p.y)).mul(step(p.y,hi0[1])).mul(step(lo0[2],p.z)).mul(step(p.z,hi0[2]));
      If(as.equal(r0.as_).and(tint.equal(r0.tint)).and(inBox.greaterThan(.5)).and(away.greaterThan(0)),() => {
        for (const r of rows) {
          const [nx,ny,nz,plane,lo,hi,y0,y1] = r.gate, normal = vec3(nx,ny,nz), tangent = vec3(nz,0,-nx);
          const at: any = p.dot(tangent), offset: any = p.dot(normal).sub(plane);
          const gate: any = step(.99,N.dot(normal)).mul(step(abs(offset),.022))
            .mul(step(lo+.015,at)).mul(step(at,hi-.015)).mul(step(y0+.015,p.y)).mul(step(p.y,y1-.015))
            .mul(select(own.equal(r.own),float(1),float(0)));
          If(gate.greaterThan(.5),() => {
            const u: any = at.sub(lo).div(hi-lo), lane: any = smoothstep(.62,.69,u).mul(smoothstep(.97,.89,u));
            const story: any = fract(p.y.sub(r.style.anchor).div(r.style.period)).mul(r.style.period);
            // Broad floor-group courses and deep vertical paint recesses, not the existing
            // sub-pixel window rims. The brush strokes remain two to four metres wide.
            const belt: any = smoothstep(.1,.5,story).mul(smoothstep(2.7,2.1,story)),
              ledge: any = smoothstep(2.3,2.55,story).mul(smoothstep(3.2,2.9,story)),
              foot: any = smoothstep(.08,.025,u).add(smoothstep(.945,.985,u)).min(1);
            const panel: any = mix(vec3(...r.style.base),vec3(...r.style.accent),lane.mul(.8).add(foot.mul(.48)).min(1));
            const band: any = mix(mix(panel,vec3(...r.style.accent),belt.mul(.82)),vec3(...r.style.lift),ledge.mul(.68));
            tone.addAssign(band); found.addAssign(1);
          });
        }
      });
    }
    // Stock near walls and their cut/worker-specific occupants are already
    // complete before the fade beyond 90 m. No changed wall at handoff.
    return vec4(tone.div(found.max(1)),found.min(1).mul(away).mul(.84));
  })();
  return {tone:answer.xyz as V,weight:answer.w as F};
}
'''
p='pages/city/look.ts';old=(ROOT/p).read_text()
# Types F,V must already be declared. Node API uses .dot() via TSL.
assert old.count("type F = THREE.Node<'float'>; type V = THREE.Node<'vec3'>;")==1
new=old.replace('import { abs, attribute,','import { Fn, If, vec4, abs, attribute,').replace("type F = THREE.Node<'float'>; type V = THREE.Node<'vec3'>;","type F = THREE.Node<'float'>; type V = THREE.Node<'vec3'>;\n"+ts)
src='near: by, plot: inside0 })'
dst="near: by, plot: inside0, ...(new URLSearchParams(globalThis.location?.search ?? '').get('v31FacadeBands') === 'yes' && { macro: v31Macro(p,normalWorldGeometry as unknown as V,as,floor(t.y.add(.5)) as F,own as F) }) })"
assert new.count(src)==1;new=new.replace(src,dst)
(W/'look.ts').write_text(new)
p2='pages/city/facade.ts';old2=(ROOT/p2).read_text()
assert old2.count('plot: N;')==1
new2=old2.replace('plot: N;','plot: N;\n  /** source-scoped candidate colour, zero unless deliberately enabled */ macro?: {tone: N; weight: N};')
assert new2.count('near, plot }: Front)')==1
new2=new2.replace('near, plot }: Front)','near, plot, macro }: Front)')
# preserve all existing slots and fixtures, exact bit identity for masks nonzero and default; protect gap too.
src2='  q = mix(q, q.mul(.09), gap);'
dst2='''  if (macro) {
    const protectedArt: N = max(max(max(hole,rim),wing),max(max(rail,slab),max(hung,over))).max(max(max(cooler,drip),max(hood,pipes))).max(wept).max(gap);
    // A derivative footprint in ANY stock window, lamp, balcony, fixture, seam
    // or gap leaves the original surface unchanged; even fractional coverage
    // has priority. Do not modify any source household or its shine.
    const opaqueArt: N = step(protectedArt, .000001);
    q = mix(q,macro.tone,opaqueArt.mul(macro.weight));
  }
  q = mix(q, q.mul(.09), gap);'''
assert new2.count(src2)==1;new2=new2.replace(src2,dst2)
(W/'facade.ts').write_text(new2)
patch=''.join(difflib.unified_diff(old.splitlines(True),new.splitlines(True),fromfile='a/'+p,tofile='b/'+p))+''.join(difflib.unified_diff(old2.splitlines(True),new2.splitlines(True),fromfile='a/'+p2,tofile='b/'+p2))
(P/'v31-facade-bands.patch').write_text(patch)
