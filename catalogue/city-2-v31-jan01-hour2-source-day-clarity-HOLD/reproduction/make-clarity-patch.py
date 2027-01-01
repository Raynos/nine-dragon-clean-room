from pathlib import Path
stock=Path('source/pages/city/day.ts').read_text()
p=stock
p=p.replace("import { If, normalWorld as faces } from 'three/tsl';","import { If, attribute, emissive, floor, normalWorld as faces, normalWorldGeometry, select, step, varying } from 'three/tsl';")
p=p.replace('  private veil(): N {','  private veil(clarity?: N, audit = false): N {').replace('    If(long.greaterThan(CLEAR), () => { seen.assign(this.hazed(to, long)); }); return seen;', '''    if (audit && clarity) {
      const weight: N = this.farClarityWeight(long,this.within(positionWorld),clarity);
      // Diagnostic scene-pass fixed high-HDR IDs (never a gameplay image). At MSAA4 an eligible
      // source sample contributes red >=256 to the resolve; no protected far/near marker has red.
      // Codes: eligible magenta, <=130m green, emissive blue, other protected cyan.
      const glow: N = max(emissive.r,max(emissive.g,emissive.b));
      const id: N = select(weight.greaterThan(0),vec3(1024,0,1024),
        select(long.lessThanEqual(130),vec3(0,1024,0),
        select(glow.greaterThan(0),vec3(0,0,1024),vec3(0,1024,1024))));
      return vec4(id,output.a);
    }
    If(long.greaterThan(CLEAR), () => { seen.assign(this.hazed(to, long, clarity)); }); return seen;''')
p=p.replace('  private hazed(to: N, long: N): N {','  private hazed(to: N, long: N, clarity?: N): N {')
target='    return vec4(mix(air, output.rgb, mix(pass, sqrt(pass), burns)), output.a);'
replacement='''    // The unmodified source branch is still used by every material except the explicit optional far city variant.
    if (!clarity) return vec4(mix(air, output.rgb, mix(pass, sqrt(pass), burns)), output.a);
    const transmission: N = mix(pass, sqrt(pass), burns);
    const seen: N = vec4(mix(air, output.rgb, transmission), output.a).toVar();
    const strength: N = this.farClarityWeight(long, own, clarity);
    // The original source air/scatter/cool/height, lighting, film and stock burns term stay unchanged.
    // Retain a bounded fraction of original source wall signal, never more than 48% of the remaining veil.
    // Explicit branch avoids arithmetic changes for weight zero and all protected source fragments.
    If(strength.greaterThan(0), () => {
      seen.assign(vec4(mix(air,output.rgb,mix(transmission,1,strength)),output.a));
    });
    return seen;'''
assert target in p;p=p.replace(target,replacement)
helper='''  /** Shared exact shader weight for the candidate and independent raw scene-pass audit marker. */
  private farClarityWeight(long: N, own: N, clarity: N): N {
    // +128 denotes upper corner, varying mixes the already decoded kind, exactly as native cityWalls.
    const byte: N = floor(attribute('tone', 'vec4').x.mul(255).add(.5)), hi: N = step(127.5, byte);
    const kind: N = floor(varying(byte.sub(hi.mul(128))).add(.5));
    const upright: N = smoothstep(.66,.48,normalWorldGeometry.y.abs());
    const housing: N = kind.greaterThanEqual(64).and(kind.lessThanEqual(80));
    const masonry: N = kind.equal(1).or(kind.equal(16)).or(kind.equal(17)).or(kind.equal(21));
    const material: N = kind.equal(19).or(kind.equal(25)).or(kind.equal(27));
    const family: N = select(housing, float(1), select(masonry, float(.88), select(kind.equal(4), float(.82), select(material, float(.65), float(0)))));
    const glow: N = max(emissive.r,max(emissive.g,emissive.b));
    const distance: N = smoothstep(130,280,long).mul(smoothstep(590,820,long).oneMinus());
    // Exact stock for any source emissive signal, including lit procedural windows.
    const strength: N = min(max(clarity,0),.48).mul(distance).mul(own).mul(upright).mul(family);
    return select(glow.lessThanEqual(0),strength,float(0));
  }

'''
anchor='  /** the city is left: its pictures and passes go */'
method='''  /**
   * Diagnostic opt-in material only for existing far city Cells/Whole retained source geometry.
   * Near, horizon, sky, water, actors, district dressing and stock material keep original fogNode.
   * The clone uses the same original cityWalls material nodes, no extra vertex data or lighting.
   * Called after Day.look mounts original source fog. Explicit cache salt prevents reuse of stock pipeline.
   */
  farClarity(material: THREE.MeshStandardNodeMaterial, amount: N, audit = false): THREE.MeshStandardNodeMaterial {
    const far = material.clone(), cache = far.customProgramCacheKey.bind(far), stockFog = far.setupFog.bind(far);
    const veil: N = Fn(() => this.veil(amount,audit))();
    far.customProgramCacheKey = () => cache() + ':city-far-clarity-v2:' + Number(audit);
    far.setupFog = (builder: N, node: N): N => {
      if (!builder.fogNode) return stockFog(builder,node);
      output.assign(node);
      return vec4(veil.toVar());
    };
    far.name = 'Existing city FAR source veil retention (opt-in)';
    return far;
  }

'''
assert anchor in p;p=p.replace(anchor,helper+method+anchor)
Path('day-far-candidate.ts').write_text(p)
