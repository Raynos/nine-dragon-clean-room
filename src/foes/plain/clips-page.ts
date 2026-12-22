// The foes' own clips (src/foes/clips) on real bodies, for a person to look at: a number cannot say that a chop looks right.
//   /foes/?clips=cleaver_chop,cleaver_again,cleaver_bury   one after the other, over and over, with their own steps in
//   &views=side,front,far      side by side: from the side, from where the man stands, or as black outlines 20 m off
//   &slow=3                    at a third of the speed          &body=2  another of the bodies there are
//   &sizes=1                   three bodies beside each other: a small one, a stout man, a very big one
//   &strip=0,0.45,0.8,0.9,1,1.4,2,2.6   no film: these moments of each clip, in rows, each clip from rest
//   &film=1&w=1280&h=480       nothing runs by itself: window.foes.step(ticks), as on the rest of this page
// Only the gangs' finished bodies are here. For everybody else one of theirs stands in, with a plain thing in his hand.
import * as THREE from 'three/webgpu';
import { BLOWS } from '../../hero/anim/blows';
import { GANG, type GangRole } from '../../hero/gang';
import { type CreateOptions, create, type Hero } from '../../hero/hero';
import type { HeroState } from '../../hero/state';
import { M } from '../../metrics';
import { clockOf, FOE_BLOWS, FOE_CLIPS, strideOf, THROUGH, THEIRS } from '../clips';
import { BAND, BRAKE, CREW, HO, SERGEANT, worn } from '../clips/crew';
import { bodiesOf, thingOf, type Thing } from '../clips/things';

/** &who= : one of the crew by name */
type Worn = GangRole & Pick<CreateOptions, 'fittings'>;
const PEOPLE: Readonly<Record<string, Worn>> = { ho: HO, brake: BRAKE, band: BAND, sergeant: SERGEANT, one: CREW[0], two: CREW[1], three: CREW[2], four: CREW[3] };
import { OWN } from '../kinds';

const VIEWS = {
  side: { eye: [-6.4, 1.25, 0.5], to: [0, 0.98, 0.5], fov: 24, ink: false }, left: { eye: [6.4, 1.25, 0.5], to: [0, 0.98, 0.5], fov: 24, ink: false },
  front: { eye: [1.3, 1.6, 6.6], to: [0, 0.98, 0.4], fov: 24, ink: false }, far: { eye: [4, 2.2, 19.6], to: [0, 1, 0.4], fov: 8.2, ink: true },
} as const;
type View = keyof typeof VIEWS;
interface Move { kind: string; clip: string; wind: number; recover: number; lunge: number; whole: number }

export async function clipsPage(q: URLSearchParams, canvas: HTMLCanvasElement, scene: THREE.Scene, renderer: THREE.WebGPURenderer, sun: THREE.DirectionalLight, says: HTMLElement): Promise<Record<string, unknown>> {
  Object.assign(BLOWS, FOE_BLOWS);
  const names = (q.get('clips') || 'cleaver_chop').split(','), views = (q.get('views') ?? 'side,front').split(',').filter((v): v is View => v in VIEWS), slow = Number(q.get('slow') ?? 1) || 1;
  const moves: Move[] = names.map((clip) => {
    for (const [kind, c] of Object.entries(FOE_CLIPS)) for (const [id, name] of Object.entries(c.blows)) if (name === clip) {
      const a = (OWN[kind]?.attacks ?? THEIRS[kind]).find((x) => x.id === id)!, chained = !!a.then && names.includes(c.blows[a.then]);
      return { kind, clip, wind: a.wind, recover: a.recover, lunge: a.lunge ?? 0, whole: chained ? a.wind + a.recover : a.wind + THROUGH + Math.max(0.3, a.recover) + 0.7 };
    }
    throw new Error(`no such clip: ${clip}. There are ${Object.keys(FOE_BLOWS).join(', ')}`);
  });
  const { kind } = moves[0], { roles, bare } = bodiesOf(kind), three = q.get('sizes') === '1', role = PEOPLE[q.get('who') ?? ''] ?? roles[(Number(q.get('body') ?? 0) || 0) % roles.length];
  if (moves.some((m) => m.kind !== kind)) throw new Error('clips of one kind at a time');
  // (of the three sizes each keeps his own clothes: what is looked at is how the same clip sits on them)
  const men: { body: Hero; thing: Thing; st: HeroState; x: number }[] = ((three ? [GANG.runner[1], GANG.cleaver_boy[2], GANG.red_pole[0]] : [role]) as readonly Worn[]).map((r, i, all) => {
    const own = !bare && !three, body = create(r.params, r.seed, 'npc', { outfit: own ? r.outfit : { ...r.outfit, held: bare ? null : role.outfit.held }, fittings: r.fittings }), x = (i - (all.length - 1) / 2) * -1.7;
    scene.add(body.group); if (!three) worn(r, body);
    return { body, thing: thingOf(bare ? kind : '', body), x, st: { pos: { x, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: true, stance: FOE_CLIPS[kind].rest } };
  });
  for (const o of scene.children) if (o.name === 'blocks') o.visible = false;
  scene.fog = null;
  const st = { get z(): number { return men[0].st.pos.z; }, set z(z: number) { for (const m of men) m.st.pos.z = z; }, set clip(clip: HeroState['clip']) { for (const m of men) m.st.clip = clip; } };
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
  const ink = new THREE.MeshBasicNodeMaterial({ color: 0x000000 }), day = scene.background, white = new THREE.Color(0xf4f2ec);
  const pose = (dt: number) => {
    for (const { body, thing, st: own } of men) { body.update(dt, own); body.group.updateMatrixWorld(true); thing.follow?.(own.clip?.u ?? 0); }
  };
  const sheet = renderer, look = (v: View, x: number, y: number, w: number, h: number, z: number) => {
    const c = VIEWS[v], ground = scene.children.filter((o) => o instanceof THREE.GridHelper || o instanceof THREE.InstancedMesh);
    camera.position.set(c.eye[0], c.eye[1], c.eye[2] + z); camera.lookAt(c.to[0], c.to[1], c.to[2] + z); camera.fov = c.fov; camera.aspect = w / h; camera.updateProjectionMatrix();
    const shown = ground.map((o) => o.visible);
    if (c.ink) { for (const o of ground) o.visible = false; scene.overrideMaterial = ink; scene.background = white; }
    sheet.setViewport(x, y, w, h); sheet.setScissor(x, y, w, h); sheet.setScissorTest(true); sheet.render(scene, camera);
    ground.forEach((o, i) => { o.visible = shown[i]; }); scene.overrideMaterial = null; scene.background = day;
  };
  const shine = (z: number) => { sun.target.position.set(0, 0, z); sun.position.set(-7, 14, z + 9); };
  const strip = q.get('strip');
  if (strip) return still(strip.split(',').map(Number));

  // ---- the film: they follow one another, and he goes back to where he began when the last is done
  let now = 0, from = 0;
  const W = Number(q.get('w') ?? 1280), H = Number(q.get('h') ?? 480), whole = moves.reduce((n, m) => n + m.whole, 0) + 0.6;
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  const tick = (dt: number) => {
    now += dt; if (now > whole) { now = 0; from = 0; st.z = 0; }
    let t = now - 0.6, z = 0, clip: HeroState['clip'] = null, label = 'stands';
    for (const m of moves) {
      if (t < 0) break;
      z += m.lunge * strideOf(m.lunge, m.wind - t, m.wind);
      if (t < m.whole) { const u = clockOf(t, m.wind, m.recover); clip = t < m.wind + THROUGH + Math.max(0.3, m.recover) ? { name: m.clip as never, u } : null; label = `${m.clip} ${u.toFixed(2)}`; break; }
      t -= m.whole;
    }
    st.z = z; st.clip = clip; from = from + (z - from) * Math.min(1, dt * 5); pose(dt); says.textContent = label + (slow > 1 ? `, at 1/${slow}` : '');
  };
  const draw = () => { shine(from); renderer.setScissorTest(false); renderer.autoClear = true; views.forEach((v, i) => { renderer.autoClear = i === 0; look(v, (i * W) / views.length, 0, W / views.length, H, from * 0.9); }); };
  for (let i = 0; i < 40; i++) pose(M.tick);
  const step = (n = 1) => { for (let i = 0; i < n; i++) tick(M.tick / slow); draw(); };
  if (q.get('film') !== '1') { let last = 0; renderer.setAnimationLoop((t: number) => { const dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t; tick(dt / slow); draw(); }); }
  return { step, cost: () => ({}), fight: { foes: [], fighter: { hp: 0 } }, whole: whole * slow };

  // ---- a sheet: every clip from rest, in rows, at the moments asked for
  async function still(at: number[]): Promise<Record<string, unknown>> {
    const w = Number(q.get('w') ?? 220), h = Number(q.get('h') ?? 280), out = document.createElement('canvas'), pen = out.getContext('2d')!;
    out.width = w * at.length; out.height = h * views.length * moves.length; out.id = 'sheet'; out.style.cssText = 'position:absolute;inset:0;width:100%'; document.body.append(out); document.body.style.overflow = 'auto';
    renderer.setPixelRatio(1); renderer.setSize(w, h, false);
    for (const [row, m] of moves.entries()) {
      st.clip = null; st.z = 0; for (let i = 0; i < 90; i++) pose(M.tick);
      let t = 0;
      for (const [col, u] of at.entries()) {
        while (clockOf(t, m.wind, m.recover) < u - 1e-3 && t < m.whole) { t += M.tick / 4; st.z = m.lunge * strideOf(m.lunge, m.wind - t, m.wind); st.clip = { name: m.clip as never, u: clockOf(t, m.wind, m.recover) }; pose(M.tick / 4); }
        shine(st.z);
        for (const [k, v] of views.entries()) {
          await new Promise(requestAnimationFrame);
          renderer.autoClear = true; look(v, 0, 0, w, h, st.z * 0.85);
          pen.drawImage(canvas, col * w, (row * views.length + k) * h, w, h);
          pen.font = '15px system-ui'; pen.fillStyle = Math.abs(u - 1) < 1e-6 ? '#c8321a' : '#1b1e22'; pen.fillText(`${k ? '' : m.clip + ' '}${u}`, col * w + 8, (row * views.length + k) * h + 20);
        }
      }
    }
    return { sheet: () => out.toDataURL('image/png').slice(22) };
  }
}
