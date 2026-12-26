// The city's bare rock. The painted wall of the districts' cliffs (../green/rock.webp and its form) lies on all of it: beds with ledges and shade under them, black and rusty runs of water
// with lime beside them, moss, ferns, roots. Every place loads these two pictures anyway, so it costs no download and no memory. For the land's own coarse shape, which has no uv: laid from
// two sides, by where the rock is in the city, so that no edge between two of its triangles shows.
//
// It is there from afar as well as from close by. A sheet is 14 m wide and would be seen to come again: so the rock lies in patches of 5 to 15 m, each from another place of the sheet, one
// going over into the next where stone is dark. Nothing of it is solid, and nothing solid changes. Reads a dot: 2 beyond FAR and none beyond ALONE, where the city's own rock gives light and dark: beds 12 m high and broad clefts, made for that distance (one read of the sheet came again every 14 m, and lay over far cliffs as a net of thick cracks). On a phone 1 from FAR to ALONE; nearer 4, 8 where two sides meet, 2 more within 16 m.
import * as THREE from 'three/webgpu';
import { If, mat3 } from 'three/tsl';
import { common } from '../common';
import form from '../green/rock-form.json';
import { rockSheets } from '../green/cliff';
import { Fn, abs, cameraPosition, clamp, dFdx, dFdy, dot, float, floor, fract, max, min, mix, normalWorldGeometry, normalize, positionWorld, sin, smoothstep, step, texture, vec2, vec3 } from '../tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** m from the eye: from here on it goes over into its colour alone, all of it at FAR */
const NEARER = 45, FAR = 60, /** m: from LONE to ALONE the sheet goes; beyond there is none of it */ LONE = 95, ALONE = 140;
/** the sheet's mean colour, and about how light the city's own rock is on the whole: so it stays as light on the way from one to the other */
const MEAN = [0.1435, 0.1334, 0.0911] as const, OWN = 0.11;
const none = (): THREE.Texture => { const t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); /* (read as the real ones will be: the shader is written now, and a picture without filters is read dot by dot) */ t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.MirroredRepeatWrapping; t.needsUpdate = true; return t; };
/** the two pictures as the material reads them: grey until they are there, and until then the rock is what it was */
export function rockPictures(load: () => Promise<{ paint: THREE.Texture; form: THREE.Texture }> = rockSheets): { paint: N; form: N; there: { value: number } } {
  const pictures = { paint: texture(none()), form: texture(none()), there: common(0 as never) as unknown as { value: number } };
  load().then((s) => { pictures.paint.value = s.paint; pictures.form.value = s.form; pictures.there.value = 1; }, (e: unknown) => { console.warn('the rock stays plain:', e); }); return pictures;
}

const grey = (c: N): N => dot(c, vec3(0.3, 0.59, 0.11));
/** `much`: 0 to 1, how much of this dot is bare rock. `runs`: 0 to 1, where the city's own long water runs are. `few`: a phone, which gets one read of the far rock instead of two */
export function rockSurface(o: { pictures: ReturnType<typeof rockPictures>; colour: N; rough: N; much: N; runs: N; few?: boolean }): { colour: N; normal: N; rough: N; much: N } {
  const { paint, form: shape, there } = o.pictures;
  const all: N = Fn(() => {
    const P: N = positionWorld, face: N = normalize(normalWorldGeometry).toVar(), px: N = dFdx(P).toVar(), py: N = dFdy(P).toVar(), away: N = P.distance(cameraPosition).toVar(), much: N = float(o.much).mul(there as N).toVar(), runs: N = float(o.runs).toVar();
    const colour: N = vec3(o.colour).toVar(), n: N = vec3(face).toVar(), rough: N = float(o.rough).toVar();
    If(much.greaterThan(0.004), () => {
      // which patch he sees here, and which one it goes over into
      const drift: N = sin(P.x.mul(0.071).sub(P.z.mul(0.053)).add(P.y.mul(0.09))).mul(0.5).add(sin(P.y.mul(0.047).add(P.x.mul(0.11)).add(0.6)).mul(0.5)).toVar();
      const at: N = sin(P.x.mul(0.29).add(P.z.mul(0.37)).add(sin(P.y.mul(0.23)).mul(1.3))).add(sin(P.y.mul(0.31).add(P.x.mul(0.17)).sub(P.z.mul(0.13)).add(1.7))).mul(0.45).add(drift.mul(2.6)).add(20).toVar(), first: N = floor(at).toVar();
      const ax: N = abs(face.x), az: N = abs(face.z), turned: N = smoothstep(0.4, 0.6, ax.div(max(ax.add(az), 0.001))).toVar(), sum: N = vec3(0).toVar(), bend: N = vec3(0).toVar(), wet: N = float(0).toVar(), close: N = smoothstep(4, 16, away).oneMinus().toVar();
      const size = vec2(form.wide, form.high);
      const side = (right: N, weight: N): void => { If(weight.greaterThan(0.01), () => {
        const lie = (v: N): N => vec2(dot(v, right), v.y).div(size), st: N = lie(P).toVar(), gx: N = lie(px).toVar(), gy: N = lie(py).toVar();
        // (the sheet's top does not go on where its foot ends: near that line the other patch is seen instead. Two patches in a row never have it at the same height)
        const lay = (k: N): { paint: N; shape: N; whole: N } => { const v: N = fract(st.y.add(k.mul(0.381966))).toVar(), to: N = vec2(st.x.add(fract(k.mul(0.618034))), v); return { paint: (texture(paint, to) as N).grad(gx, gy).rgb.toVar(), shape: (texture(shape, to) as N).grad(gx, gy).rgb.toVar(), whole: smoothstep(0.004, 0.06, min(v, v.oneMinus())) }; };
        const one = lay(first), next = lay(first.add(1)), t: N = smoothstep(0.36, 0.64, fract(at).add(grey(next.paint).sub(grey(one.paint)).mul(0.2))), a: N = t.oneMinus().mul(one.whole).add(0.0005), b: N = t.mul(next.whole), swap: N = b.div(a.add(b)).toVar();
        const c: N = mix(one.paint, next.paint, swap).toVar(), s: N = mix(one.shape, next.shape, swap).toVar(), slope: N = s.rg.sub(0.5).mul(3.4).toVar();
        // close by the painting is too coarse: its own grain, six times smaller, goes on where it ends
        If(close.greaterThan(0.01), () => { const f = vec2(6.3, 5.7), to: N = st.mul(f).add(vec2(0.37, 0.11)); c.mulAssign(mix(float(1), clamp(grey((texture(paint, to) as N).grad(gx.mul(f), gy.mul(f)).rgb).div(0.115), 0.45, 1.7), close.mul(0.55))); slope.addAssign((texture(shape, to) as N).grad(gx.mul(f), gy.mul(f)).rg.sub(0.5).mul(1.5).mul(close)); });
        sum.addAssign(c.mul(weight)); wet.addAssign(s.b.mul(weight)); const along: N = normalize(right.sub(face.mul(dot(right, face)))), up: N = normalize(vec3(0, 1, 0).sub(face.mul(face.y)).add(vec3(0, 0.0001, 0))); bend.addAssign(up.mul(slope.y).sub(along.mul(slope.x)).mul(weight));
      }); };
      const off: N = smoothstep(NEARER, FAR, away).toVar();
      If(off.lessThan(0.999), () => { side(vec3(face.z.sign(), 0, 0), turned.oneMinus()); side(vec3(0, 0, face.x.sign().negate()), turned); });
      // far off: the same patches, so that nothing changes on the way, but colour alone, and a face is seen from one side only
      If(off.greaterThan(0.001), () => {
        const x: N = step(0.5, turned), right: N = mix(vec3(face.z.sign(), 0, 0), vec3(0, 0, face.x.sign().negate()), x), lie = (v: N): N => vec2(dot(v, right), v.y).div(size), st: N = lie(P).toVar(), gx: N = lie(px).toVar(), gy: N = lie(py).toVar();
        const lay = (k: N): { paint: N; whole: N } => { const v: N = fract(st.y.add(k.mul(0.381966))).toVar(); return { paint: (texture(paint, vec2(st.x.add(fract(k.mul(0.618034))), v)) as N).grad(gx, gy).rgb.toVar(), whole: smoothstep(0.004, 0.06, min(v, v.oneMinus())) }; };
        const lone: N = smoothstep(LONE, ALONE, away).toVar(), plain: N = vec3(...MEAN).mul(clamp(grey(vec3(o.colour)).div(OWN), 0.3, 2.2));
        If(lone.lessThan(0.999), () => {
          if (o.few) { const foot = 1 - form.half; sum.assign(mix(sum, (texture(paint, vec2(st.x.add(drift.mul(0.55)), fract(st.y.add(drift.mul(0.21)).div(foot)).mul(foot))) as N).grad(gx, gy).rgb, off)); return; }
          const one = lay(first), next = lay(first.add(1)), t: N = smoothstep(0.36, 0.64, fract(at).add(grey(next.paint).sub(grey(one.paint)).mul(0.2))), a: N = t.oneMinus().mul(one.whole).add(0.0005), b: N = t.mul(next.whole);
          sum.assign(mix(sum, mix(one.paint, next.paint, b.div(a.add(b))), off));
        }); sum.assign(mix(sum, plain, lone));
        bend.mulAssign(off.oneMinus()); wet.mulAssign(off.oneMinus());
      });
      // (the moss is painted a bright green, and glowed in daylight: it is as light as before, and olive. Wide soft changes of colour, 60 to 100 m)
      const moss: N = smoothstep(0.01, 0.09, sum.g.sub(max(sum.r, sum.b))), tone: N = mix(vec3(0.7, 0.75, 0.8), vec3(1.18, 1.09, 0.98), sin(P.x.mul(0.043).add(P.z.mul(0.061)).sub(P.y.mul(0.052)).add(2.1)).mul(0.3).add(drift.mul(0.2)).add(0.5));
      const film: N = max(wet, runs.mul(0.7)).toVar(), q: N = mix(sum, vec3(0.92, 0.98, 0.46).mul(grey(sum)), moss.mul(0.75)).mul(tone).mul(0.92).mul(film.mul(wet.oneMinus()).mul(0.4).oneMinus());
      colour.assign(mix(colour, q, much)); n.assign(normalize(face.add(bend.mul(film.mul(0.35).oneMinus()).mul(much)))); rough.assign(mix(rough, mix(float(0.93), mix(float(0.26), float(0.48), smoothstep(12, 45, away)), film), much));
    });
    return (mat3 as N)(colour, n, vec3(rough, much, 0));
  })();
  return { colour: all.element(0), normal: all.element(1), rough: all.element(2).x, much: all.element(2).y };
}
