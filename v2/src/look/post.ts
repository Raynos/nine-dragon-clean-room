// The image (bible 1.1, 10.1, 10.5): one scene pass, then
//   desktop  MRT (normal, velocity) -> GTAO at half res -> TRAA -> bloom -> grade
//   phone    MSAA 4 -> bloom -> grade -> FXAA in display tones
// Tone mapping happens once, at the end of the graph. Bloom is tight and high, so
// only emitters glow.
import * as THREE from 'three/webgpu';
import {
  pass, mrt, output, velocity, normalView, packNormalToRGB, unpackRGBToNormal, sample, renderOutput, vec3, vec4, float, uniform,
  screenUV, mix, smoothstep, dot, max, length, hash, luminance, Fn, vec2,
} from './tsl';
import { If, rtt, screenSize } from 'three/tsl';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { traa } from 'three/addons/tsl/display/TRAANode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';
import type { LookCtx } from './surface';
import { measureStreet, softGlow } from './meter';

type N = any;

export type Grade = 'a' | 'b' | 'c';

export interface Post {
  pipeline: THREE.RenderPipeline;
  exposure: N;
  metering: N;
  /** how far the day's tones are pulled apart about the middle, 0 for the night's own curve */
  depth: N;
  /** Distance in metres along the optical axis to the active speaker.
   * Zero disables the focus filter in gameplay. */
  focus: N;
  /** how far the corners of the picture fall off, 0 to 1 */
  vignette: N;
  bloomNode: N;
  /** give a see-through material (rain, steam, glow) zeros in the extra targets, so it cannot stamp on normals */
  transparent(mat: THREE.Material): void;
  /** compile the scene pass's pipelines off the main thread, all at once, before the first frame */
  compile(): Promise<void>;
  render(): void;
}

export function makePost(renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.Camera, ctx: LookCtx, grade: Grade = 'a', street = false): Post {
  const tier = ctx.tier;
  const pipeline = new THREE.RenderPipeline(renderer);
  pipeline.outputColorTransform = false;
  const exposure = uniform(1.0), vignette = uniform(0.32), depth = uniform(0);
  const focus = uniform(0);
  // tight and high (bible 10.5): neon and lamps glow, lit walls do not
  const B = { strength: 0.3, radius: 0.62, threshold: 1.1 };
  // compileAsync allocates the pass before PassNode.setup switches reversed
  // depth to FloatType. Give it the same format as the temporal history now.
  const depthTarget = renderer.reversedDepthBuffer ? { depthTexture: new THREE.DepthTexture(1, 1, THREE.FloatType) } : {};
  let bloomNode: N;
  let resolved: N;
  let mainPass: N;
  let hdr: N;
  let zero: N = null;

  // A small disk of samples behind the speaking actor, in scene-linear light.
  // Skip every tap outside a close shot. The near side of the focal plane
  // stays sharp so hand gestures and the rim of a hat keep their silhouette.
  const portrait = (beauty: N, p: N) => {
    const viewZ = p.getViewZNode().negate();
    const taps = tier.name === 'phone' ? 9 : 18;
    return Fn(() => {
      const rgb = beauty.rgb.toVar();
      If(focus.greaterThan(0), () => {
        const defocus = smoothstep(0.24, 1.48, viewZ.sub(focus)).mul(smoothstep(4.6, 1.65, focus));
        const px = vec2(1, 1).div(screenSize).mul(screenSize.y).mul(tier.name === 'phone' ? 0.0045 : 0.009);
        const radius = px.mul(defocus);
        const sum = vec3(0).toVar();
        for (let i = 0; i < taps; i++) {
          const a = 2.399963 * i, r = Math.sqrt((i + 0.5) / taps);
          const offset = vec2(r * Math.cos(a), r * Math.sin(a)).mul(radius);
          sum.addAssign(beauty.sample(screenUV.add(offset)).rgb);
        }
        rgb.assign(mix(rgb, sum.div(taps), smoothstep(0, 0.38, defocus)));
      });
      return vec4(rgb, beauty.a);
    })();
  };

  if (tier.traa) {
    const scenePass = pass(scene, camera, depthTarget);
    mainPass = scenePass;
    const outs: Record<string, N> = { output, velocity };
    if (tier.gtao) outs.normal = packNormalToRGB(normalView);
    const targets = mrt(outs);
    // bible 1.7: blend the extra targets by the material, or rain overwrites normals
    for (const k of Object.keys(outs)) if (k !== 'output') (targets as N).setBlendMode(k, new (THREE as N).BlendMode(THREE.MaterialBlending));
    const z: Record<string, N> = {};
    for (const k of Object.keys(outs)) if (k !== 'output') z[k] = vec4(0);
    zero = mrt(z);
    scenePass.setMRT(targets);
    const depth = scenePass.getTextureNode('depth');
    let beauty: N = scenePass.getTextureNode('output');
    if (tier.gtao) {
      const nTex = scenePass.getTextureNode('normal');
      const normalNode = sample((u: N) => unpackRGBToNormal(nTex.sample(u)));
      const aoPass: N = ao(depth, normalNode, camera);
      aoPass.resolutionScale = 0.5;
      aoPass.samples.value = 8; // (of its 16: the rest comes over the frames)
      aoPass.useTemporalFiltering = true; // rides on TRAA (bible 10.1)
      aoPass.radius.value = 0.7;
      aoPass.thickness.value = 1.2;
      aoPass.distanceExponent.value = 1.4;
      const occ = aoPass.getTextureNode().r;
      // contact shade on what is lit, never on what glows
      const lum = luminance(beauty.rgb);
      const keep = smoothstep(0.5, 1.8, lum);
      beauty = vec4(beauty.rgb.mul(mix(occ, float(1), keep)), beauty.a);
    }
    const aa: N = traa(beauty, depth, scenePass.getTextureNode('velocity'), camera);
    bloomNode = bloom(aa, B.strength, B.radius, B.threshold);
    resolved = aa.getTextureNode();
  } else {
    // Every picture resolves to the texture read below. Let a tile-based
    // WebGPU backend discard the colour samples after the resolve.
    const scenePass = pass(scene, camera, {
      samples: tier.msaa, storeMultisampledColorBuffer: ctx.isGL, ...depthTarget,
    });
    mainPass = scenePass;
    const beauty = scenePass.getTextureNode('output');
    bloomNode = bloom(beauty, B.strength, B.radius, B.threshold);
    resolved = beauty;
  }

  // grade: exposure in linear, the curve, then a lens falloff in display tones
  const metering=uniform(0);
  const reading=street?measureStreet(resolved,bloomNode.getTextureNode(),exposure,metering):null;
  hdr = portrait(resolved,mainPass).add(reading ? vec4(softGlow(bloomNode.rgb),0) : bloomNode);
  let exposed = hdr.mul(exposure);
  if (reading) {
    // The final street picture is opaque. renderOutput unpremultiplies
    // before the curve and premultiplies again afterwards. Scaling alpha
    // with exposure would turn down the entire picture near bright lamps.
    const lit = hdr.rgb.mul(exposure.mul(reading.gain));
    const relative = luminance(lit).div(.113).clamp(.125,6);
    exposed = vec4(lit.mul(relative.pow(reading.contrast)), 1);
  }
  const curve = grade === 'b' ? THREE.AgXToneMapping : grade === 'c' ? THREE.NeutralToneMapping : THREE.ACESFilmicToneMapping;
  let ldr: N = renderOutput(exposed, curve, THREE.SRGBColorSpace);
  const r = length(screenUV.sub(0.5).mul(vec3(1.0, 1.0, 0).xy));
  const vig = float(1).sub(smoothstep(0.35, 0.95, r).mul(vignette));
  {
    // by day the picture is all in the middle unless the curve has a foot: darks go down and lights up about
    // mid grey, by luma so that a colour keeps its hue, and colour comes up a little with it
    const l = dot(ldr.rgb, vec3(0.2126, 0.7152, 0.0722)).clamp(0, 1);
    const s = l.mul(l).mul(l.mul(-2).add(3));
    const c2 = ldr.rgb.mul(mix(l, s, depth).div(max(l, 1e-4)));
    ldr = vec4(mix(vec3(dot(c2, vec3(0.2126, 0.7152, 0.0722))), c2, depth.mul(0.22).add(1)).clamp(0, 1), 1);
  }
  if (grade === 'b') {
    // AgX is flat by design: put back contrast and colour by luma
    const l = dot(ldr.rgb, vec3(0.2126, 0.7152, 0.0722));
    const con = l.mul(l).mul(l.mul(-2).add(3));
    const c2 = ldr.rgb.mul(con.div(max(l, 1e-4)));
    ldr = vec4(mix(vec3(dot(c2, vec3(0.2126, 0.7152, 0.0722))), c2, 1.25), 1);
  }
  if (grade === 'b' || grade === 'c') {
    // B and C are told from A at a glance on a phone: B cold and thin as old film, C hot and deep as lacquer
    const l2 = dot(ldr.rgb, vec3(0.2126, 0.7152, 0.0722));
    let c3: N = mix(vec3(l2), ldr.rgb, grade === 'b' ? 0.45 : 1.5);
    const sh = grade === 'b' ? vec3(0.78, 1.0, 1.2) : vec3(1.18, 0.96, 0.8), hi = grade === 'b' ? vec3(0.98, 1.02, 1.05) : vec3(1.1, 1.0, 0.86);
    c3 = c3.mul(mix(sh, hi, smoothstep(0.0, 0.6, l2)));
    c3 = grade === 'b' ? c3.mul(0.88).add(0.04) : c3.clamp(0, 1).mul(c3.clamp(0, 1).mul(0.35).add(0.75));
    ldr = vec4(c3.clamp(0, 1), 1);
  }
  ldr = vec4(ldr.rgb.mul(vig), 1);
  // The graded FXAA input is a single full-screen quad. It only needs colour.
  pipeline.outputNode = tier.traa ? ldr : fxaa(rtt(ldr, null, null, { depthBuffer: false }));
  void hash;

  return {
    pipeline, exposure, metering, depth, focus, vignette, bloomNode,
    transparent(mat) { if (zero) (mat as N).mrtNode = zero; },
    render() { pipeline.render(); },
    async compile() { if (mainPass?.compileAsync) await mainPass.compileAsync(renderer); },
  };
}
