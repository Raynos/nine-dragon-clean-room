from pathlib import Path
import sys,difflib
main=Path(sys.argv[1]); out=Path(sys.argv[2]); pub=Path(__file__).parent
p=Path('pages/city/day.ts')
a=(main/p).read_text(); b=a
def sub(old,new):
 global b
 assert b.count(old)==1, old
 b=b.replace(old,new)
sub("import { If, normalWorld as faces } from 'three/tsl';","import { If, abs, attribute, emissive, floor, normalWorldGeometry, step, varying, normalWorld as faces } from 'three/tsl';")
sub("const CLEAR = 45;","""const CLEAR = 45;

/** Opt-in art review: only the native city's original housing wall material.
 * No global fog override and no change to the lamp/sky/bank channels. Invalid
 * or absent mode selects the untouched stock fog graph. */
export function farWallHazeFactor(search: string): number {
  const mode = new URLSearchParams(search).get('v31WallClarity');
  return mode === 'strong' ? 0.72 : mode === 'moderate' ? 0.84 : 1;
}""")
sub("private veil(): N {","private veil(hazeFactor = 1): N {")
sub("this.hazed(to, long)","this.hazed(to, long, hazeFactor)")
sub("private hazed(to: N, long: N): N {","private hazed(to: N, long: N, hazeFactor = 1): N {")
sub("    return vec4(mix(air, output.rgb, mix(pass, sqrt(pass), burns)), output.a);","""    const stock: N = mix(air, output.rgb, mix(pass, sqrt(pass), burns));
    if (hazeFactor === 1) return vec4(stock, output.a);
    // Tone is the existing cityWalls attribute. Its high bit is a corner
    // flag; the housing phases 64..79 and known bare backs 80 are those
    // used by look.ts. Hold any future carrier alias until decoded.
    // Geometry and all address seeds are unchanged.
    const byte: N = floor(attribute('tone', 'vec4').x.mul(255).add(0.5)), kind: N = floor(varying(byte.sub(step(127.5, byte).mul(128))).add(0.5));
    const eligible: N = kind.greaterThan(63.5).and(kind.lessThan(80.5)).and(abs(normalWorldGeometry.y).lessThanEqual(0.6)).and(long.greaterThan(90)).and(own.equal(1)).and(this.outside.equal(0));
    const result: N = stock.toVar();
    If(eligible, () => {
      const clarity: N = smoothstep(90, 180, long).mul(1 - hazeFactor);
      const trial: N = exp(max(long.sub(CLEAR), 0).mul(thick).mul(clarity.oneMinus()).negate());
      // Stock is air + reflected light + emissive light, already mixed.
      // Add only reflected-vs-air contrast; the old emission coefficient and
      // old burn path remain exactly as they were. Strong burning pixels are
      // not altered at all. Attenuate gently where a surface itself glows.
      const delta: N = trial.sub(pass).mul(burns.oneMinus());
      result.assign(stock.add(output.rgb.sub(emissive).sub(air).mul(delta)));
    });
    return vec4(result, output.a);""")
sub("    scene.add(all, s, s.target); (scene as N).backgroundNode = null; (scene as N).fogNode = Fn(() => this.veil())();","""    scene.add(all, s, s.target); (scene as N).backgroundNode = null;
    const clarity = farWallHazeFactor(typeof location === 'undefined' ? '' : location.search);
    // cityWalls (the exact material handed to Drawing) is the only material
    // whose tone attribute is known to encode native housing. Near and far
    // cells share it. Other material fog graphs remain stock.
    (scene as N).fogNode = clarity === 1 ? Fn(() => this.veil())() : Fn((builder: N) => this.veil(builder.material === material ? clarity : 1))();""")
(out/p).parent.mkdir(parents=True,exist_ok=True);(out/p).write_text(b)
(pub/'v31-wall-clarity.patch').write_text(''.join(difflib.unified_diff(a.splitlines(True),b.splitlines(True),fromfile='a/'+str(p),tofile='b/'+str(p))))
