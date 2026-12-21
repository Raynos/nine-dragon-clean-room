// Stands in for the player controller in the viewer: a small script per
// animation that fills a HeroState every tick, with the Mover's own numbers
// (src/metrics.ts), so what is judged here is what the game will drive.
import { M } from '../../src/metrics';
import { ACTIONS } from '../../src/hero/anim/clips';
import type { HeroActionName, HeroState } from '../../src/hero/state';
import { ground, RAMP, STAIRS } from './stage';

export const SCENARIOS = ['idle', 'walk', 'run', 'sprint', 'startstop', 'turn', 'circle', 'cut', 'jump', 'fall', 'hardland', 'dive', 'glide', 'dodge',
  'climb', 'ladder', 'hook', 'pull', 'draw', 'sword', 'swordrun', 'ramp', 'stairs', 'talk', 'listen', 'stare', 'reel',
  // a foe's: what the fight view asks of a body (combat/bodies.ts)
  'foe', 'chop', 'aim', 'club', 'whistle', 'haymaker', 'backhand', 'slam', 'sweep', 'thrust', 'plunge', 'cast', 'cleave', 'claw', 'hop', 'halt', 'shove', 'stagger', 'down', 'dead', 'gone', 'defeat', 'struck', 'thrown', 'fallfront', 'fallleft', 'fallright', 'fallknee', 'broken', 'parry', 'finish1', 'finish2', 'finished1', 'finished2', 'brawl',
  // a townsperson's: seated, sitting down and standing up again, and down on the heels with the arms over the head
  'sit', 'sitdown', 'cower'] as const;
export type Scenario = typeof SCENARIOS[number];

const TICK = 1 / 60;
/** how far in front of a seat somebody stands who is about to sit on it */
export const SIT_STEP = 0.36;
const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));

export class Driver {
  readonly st: HeroState = { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', sprinting: false, armed: false, action: null, lookAt: null, hookTarget: null, wind: null, edgeGlow: 0, talk: 0 };
  name: Scenario = 'idle';
  /** what this body has in its hand for good (an outfit's `held`) */
  carry: HeroState['carry'];
  /** 0..1: a foe's blow is coming (what Hero.neon is for) */
  flare = 0;
  /** 0..1: how far it has faded out of the picture (what Hero.fade is for) */
  gone = 0;
  t = 0;
  /** True when the script moved the body somewhere new at once. */
  teleported = false;
  private acc = 0;
  private stun = 0; private k = 0; private act: { name: HeroActionName; t0: number } | null = null;
  private heading = 0;

  set(name: Scenario) {
    this.name = name; this.t = 0; this.acc = 0; this.stun = 0; this.k = 0; this.act = null; this.heading = 0;
    const s = this.st;
    this.flare = 0; this.gone = 0;
    Object.assign(s, { facing: 0, grounded: true, mode: 'move', sprinting: false, armed: false, action: null, lookAt: null, hookTarget: null, wind: null, edgeGlow: 0, talk: 0, listen: 0, speak: 0, stare: 0, gaze: null, blow: null, carry: this.carry, down: null, face: null });
    s.pos = { x: 0, y: 0, z: 0 }; s.vel = { x: 0, y: 0, z: 0 };
    if (name === 'walk' || name === 'run' || name === 'sprint' || name === 'swordrun' || name === 'dodge') s.pos.z = -6;
    if (name === 'ramp') { s.pos.x = (RAMP.x0 + RAMP.x1) / 2; s.pos.z = RAMP.z0 - 3; }
    if (name === 'stairs') { s.pos.x = (STAIRS.x0 + STAIRS.x1) / 2; s.pos.z = STAIRS.z0 - 3; }
    if (name === 'fall') { s.pos.y = 7; s.grounded = false; }
    if (name === 'hardland') { s.pos.y = 16; s.grounded = false; }
    if (name === 'dive' || name === 'glide') { s.pos.y = 30; s.grounded = false; }
    if (name === 'circle') s.pos.x = 3;
    if (name === 'reel') s.pos.z = -11;
    if (name === 'brawl') s.pos.z = -5;
    if (name === 'sitdown') s.pos.z = SIT_STEP;
    this.teleported = true;
  }

  /** Advance by dt in fixed ticks; returns how many ticks ran. */
  step(dt: number): number {
    this.acc += dt;
    let n = 0;
    while (this.acc >= TICK - 1e-9) { this.tick(); this.acc -= TICK; n++; }
    return n;
  }

  private play(name: HeroActionName) { this.act = { name, t0: this.t }; }

  private tick() {
    const s = this.st, dt = TICK, t = (this.t += dt), v = s.vel;
    let targetSpeed = 0, treadmill = false;
    const fwd = () => { v.x = damp(v.x, Math.sin(this.heading) * targetSpeed, targetSpeed > Math.hypot(v.x, v.z) ? M.groundAccel : M.groundStop, dt); v.z = damp(v.z, Math.cos(this.heading) * targetSpeed, targetSpeed > Math.hypot(v.x, v.z) ? M.groundAccel : M.groundStop, dt); };
    const gravity = () => { v.y -= (v.y > 0 ? M.gravityUp : M.gravityDown) * dt; if (v.y < -M.freefallCap) v.y = -M.freefallCap; };
    const loopZ = (to: number, from: number) => { if (s.pos.z > to) { s.pos.z = from; this.teleported = true; } };
    switch (this.name) {
      case 'idle': break;
      // (the seat is at the origin; standing, the body is SIT_STEP in front of it)
      case 'sit': s.mode = 'sit'; { const u = t % 6; if (u > 2 && u < 2 + dt * 1.5) this.play('nod'); if (u > 4 && u < 4 + dt * 1.5) this.play('shrug'); } break;
      case 'sitdown': { const u = t % 4.4, down = u > 0.8 && u < 3; s.mode = down ? 'sit' : 'move'; this.k = Math.min(1, Math.max(0, this.k + (down ? dt : -dt) / 0.45)); s.pos.z = SIT_STEP * (1 - this.k * this.k * (3 - 2 * this.k)); break; }
      case 'cower': { const u = t % 4.4; s.mode = u > 0.8 && u < 3 ? 'cower' : 'move'; s.face = s.mode === 'cower' ? { shut: 0.9, browSad: 0.8 } : null; break; }
      case 'listen': s.listen = 1; break;
      // (2.4 s of staring up and a rest between: each time another way of it)
      case 'stare': { const u = t % 3, on = u > 0.3 && u < 2.7; s.stare = on ? 1 : 0; s.lookAt = s.gaze = on ? { x: s.pos.x + 2, y: 10, z: s.pos.z + 12 } : null; break; }
      case 'talk': s.talk = Math.max(0, Math.sin(t * 9) * Math.sin(t * 2.3 + 1)) * (Math.sin(t * 0.8) > -0.3 ? 1 : 0); break;
      case 'walk': targetSpeed = M.walkSpeed; fwd(); loopZ(8, -8); break;
      case 'run': targetSpeed = M.runSpeed; fwd(); loopZ(9, -9); break;
      case 'sprint': targetSpeed = M.sprintSpeed; s.sprinting = true; fwd(); loopZ(10, -10); break;
      case 'ramp': case 'stairs': targetSpeed = this.name === 'ramp' ? M.runSpeed * 0.6 : M.walkSpeed; fwd(); if (s.pos.z > (this.name === 'ramp' ? RAMP.z1 : STAIRS.z0 + STAIRS.n * STAIRS.run) + 1.5) this.set(this.name); break;
      case 'startstop': targetSpeed = t % 3 < 1.5 ? M.runSpeed : 0; fwd(); if (s.pos.z > 9) { s.pos.z = -9; this.teleported = true; } break;
      case 'turn': { const want = Math.floor(t / 1.6) * (Math.PI / 2); this.heading = want; break; }
      case 'circle': { targetSpeed = M.runSpeed; this.heading = t * (M.runSpeed / 3) + Math.PI / 2 - Math.PI / 2; const a = t * (M.runSpeed / 3); v.x = -Math.sin(a) * targetSpeed; v.z = Math.cos(a) * targetSpeed; this.heading = Math.atan2(v.x, v.z); break; }
      // what a thumb does to him in the game: a run, the stick thrown to one side (the camera comes round, so he runs an arc),
      // then thrown to the other side (he turns about and runs the arc back)
      case 'cut': {
        const u = t % 4.2; targetSpeed = M.runSpeed;
        if (u < dt * 1.5) { s.pos.x = -3; s.pos.z = -7; this.teleported = true; }
        this.heading = u < 1.2 ? 0 : u < 2.3 ? Math.PI / 2 + (u - 1.2) * 1.3 : Math.PI / 2 + 1.1 * 1.3 - 2.8 - (u - 2.3) * 1.3;
        fwd(); break;
      }
      case 'jump': {
        targetSpeed = 3.5; fwd();
        if (s.grounded && t - this.k > 1.6) { v.y = M.jumpSpeed; s.grounded = false; this.k = t; }
        if (s.pos.z > 8) { s.pos.z = -8; this.teleported = true; }
        break;
      }
      case 'fall': case 'hardland': if (s.grounded && t - this.k > 2.2) { this.set(this.name); return; } break;
      case 'dive': s.mode = 'dive'; v.x = 0; v.z = 6; v.y = -M.freefallCap; treadmill = true; break;
      case 'glide': s.mode = 'glide'; v.x = Math.sin(t * 0.5) * 2; v.z = M.glideSpeed; v.y = -M.glideSink; treadmill = true; break;
      case 'dodge': {
        const u = t % 1.5;
        if (u < M.dodgeTime) { s.mode = 'dodge'; const k = u / M.dodgeTime, sp = M.dodgeSpeed * (1 - k * k * 0.7); v.x = 0; v.z = sp; } else { s.mode = 'move'; targetSpeed = 0; fwd(); }
        loopZ(9, -9);
        break;
      }
      case 'climb': case 'ladder': s.mode = this.name; s.grounded = false; v.x = v.z = 0; v.y = (this.name === 'climb' ? 1.0 : 1.5) * (Math.sin(t * 0.5) > -0.7 ? 1 : -1); s.pos.y += v.y * dt; if (s.pos.y > 8 || s.pos.y < 0) { s.pos.y = 0; this.teleported = true; } treadmill = true; break;
      case 'hook': {
        const u = t % 3.2, target = { x: 1.5, y: 7.5, z: 9 };
        s.hookTarget = target;
        if (u < dt * 1.5) { s.pos = { x: 0, y: 0, z: 0 }; v.x = v.y = v.z = 0; s.grounded = true; s.mode = 'move'; this.teleported = true; this.k = 0; }
        if (u > 0.5 && this.k === 0) { this.play('hookFire'); this.k = 1; }
        if (u > 0.5 + M.grappleWindup && this.k === 1) { s.mode = 'zip'; s.grounded = false; this.k = 2; this.stun = M.zipSpeed; }
        if (this.k === 2) {
          const dx = target.x - s.pos.x, dy = target.y - 1.5 - s.pos.y, dz = target.z - s.pos.z, d = Math.hypot(dx, dy, dz);
          this.stun = Math.min(M.topSpeed, this.stun + M.zipAccel * dt * 0.25);
          v.x = (dx / d) * this.stun; v.y = (dy / d) * this.stun; v.z = (dz / d) * this.stun;
          if (d < M.hookArrive) { s.mode = 'vault'; v.x *= 0.3; v.z *= 0.3; v.y = 7; this.k = 3; }
        } else if (this.k === 3) { gravity(); if (s.pos.y < 0.02 && v.y < 0) { s.pos.y = 0; v.x = v.y = v.z = 0; s.grounded = true; s.mode = 'move'; this.k = 4; } }
        this.heading = Math.atan2(target.x, target.z);
        break;
      }
      case 'pull': { const u = t % 2; s.hookTarget = { x: 0.5, y: 1.2, z: 6 }; if (u < dt * 1.5) this.play('hookFire'); if (u > 0.6 && u < 0.6 + dt * 1.5) this.play('hookPull'); break; }
      case 'draw': { const u = t % 2.4; if (u < dt * 1.5) { this.play('draw'); } if (u > 1.2 && u < 1.2 + dt * 1.5) this.play('sheathe'); s.armed = u < 1.2 + ACTIONS.sheathe.strike; break; }
      case 'reel': {
        // the progress clip: walk, run, stop, draw, three cuts
        targetSpeed = t < 2.6 ? M.walkSpeed : t < 5.0 ? M.runSpeed : 0; fwd();
        s.armed = t > 5.3 + ACTIONS.draw.windup;
        for (const [at, nm] of [[5.3, 'draw'], [5.9, 'slash1'], [5.9 + ACTIONS.slash1.cancel, 'slash2'], [5.9 + ACTIONS.slash1.cancel + ACTIONS.slash2.cancel, 'slash3']] as const) if (t >= at && t < at + dt * 1.5) this.play(nm);
        break;
      }
      // ---- a foe's. A blow: 0.8 s of wind-up, the blow, 0.9 s of rest, then a second of standing ready
      case 'foe': { const u = t % 8; s.armed = u > 3; targetSpeed = u > 4 && u < 6.5 ? 2.2 : u > 6.5 ? 5 : 0; fwd(); loopZ(8, -8); break; }
      case 'chop': case 'aim': case 'club': case 'whistle': case 'haymaker': case 'backhand': case 'slam': case 'sweep': case 'thrust': case 'plunge': case 'cast': case 'cleave': case 'claw': case 'halt': case 'shove': {
        const wind = this.name === 'aim' ? 0.95 : this.name === 'whistle' ? 1.6 : this.name === 'slam' || this.name === 'plunge' ? 1.15 : 0.7, rest = this.name === 'slam' ? 1.4 : 0.85, u = t % (wind + rest + 1.2);
        s.armed = true; s.hookTarget = { x: 0.4, y: 1.3, z: 12 };
        // (what he wears that is lit flares as the blow comes: Hero.neon, which the page sets from this)
        this.flare = u < wind ? (u / wind) ** 2 : Math.max(0, 1 - (u - wind) / 0.3);
        s.action = u < wind ? { name: this.name, t: u / wind } : u < wind + 0.25 ? { name: this.name, t: 1 + (u - wind) } : u < wind + rest ? { name: this.name, t: 1.25 + ((u - wind - 0.25) / (rest - 0.25)) * 0.75 } : null;
        s.face = u < wind ? { browDown: 0.9, squint: 0.4, upper: 0.5, jaw: 0.25 * (u / wind) } : u < wind + 0.3 ? { browDown: 1, jaw: 0.7, wide: 0.6, upper: 0.6, lower: 0.5 } : { browDown: 0.4 };
        return;
      }
      // a jiangshi's: three hops on the beat, each 0.34 s in the air and 0.9 m on, then it stands
      case 'hop': {
        const beat = 0.62, air = 0.34, u = t % (beat * 5), k = u % beat, n = Math.floor(u / beat), up = n < 3 && k < air, g = 30, v0 = (g * air) / 2;
        s.armed = true; s.grounded = !up;
        s.pos.y = up ? v0 * k - 0.5 * g * k * k : 0; s.vel.y = up ? v0 - g * k : 0; s.vel.z = up ? 0.9 / air : 0; s.vel.x = 0;
        s.pos.z = -1.35 + 0.9 * (Math.min(n, 3) + (n < 3 ? Math.min(1, k / air) : 0));
        return;
      }
      case 'stagger': { const u = t % 2; s.armed = true; s.action = u < 0.55 ? { name: 'stagger', t: u / 0.55 } : null; s.face = u < 0.55 ? { shut: 0.8, browSad: 0.7, jaw: 0.5, wide: 0.5 } : { browDown: 0.5 }; return; }
      case 'down': { const u = t % 3.2; s.armed = true; s.mode = u > 0.6 && u < 1.9 ? 'down' : 'move'; s.down = { t: u - 0.6, up: 0.85 }; s.face = s.mode === 'down' ? { shut: 0.6, browSad: 0.6, jaw: 0.4 } : null; return; }
      // (falls, lies, and is gone where he lies: 2 s of going, so a strip shows it step by step)
      case 'gone': { const u = t % 5; s.armed = false; s.mode = u > 0.3 ? 'down' : 'move'; s.down = { t: u - 0.3 }; s.face = s.mode === 'down' ? { shut: 1, jaw: 0.35 } : null; this.gone = Math.min(1, Math.max(0, (u - 2.4) / 2)); return; }
      // (beaten: the knee, then over onto his side; told to get up at 3.2 s)
      case 'defeat': { const u = t % 6; s.armed = true; s.mode = u > 0.4 && u < 4.9 ? 'down' : 'move'; s.down = { t: u - 0.4, up: 3.2, knee: true }; s.face = s.mode === 'down' ? { shut: 0.5, browSad: 0.7, jaw: 0.3 } : null; return; }
      // (a blow every 0.9 s: from in front, from the left, from behind, from the right; to the body, the head, the legs in turn)
      case 'struck': { const n = Math.floor(t / 0.9), u = t - n * 0.9; s.armed = true; s.blow = { from: s.facing + [0, Math.PI / 2, Math.PI, -Math.PI / 2][n % 4], t: u, high: [0, 1, -1][Math.floor(n / 4) % 3] }; s.face = u < 0.4 ? { shut: 0.7, browSad: 0.5, jaw: 0.4, wide: 0.4 } : { browDown: 0.5 }; return; }
      // (thrown 4 m, forward and then backward by turns: 0.9 s in the air, down, and up again)
      case 'thrown': {
        const n = Math.floor(t / 3.6), u = t - n * 3.6, dir = n % 2 ? -1 : 1, fly = 0.9, a = Math.min(u, fly);
        s.pos.x = 0; s.pos.z = dir * (4.4 * a - 2); s.pos.y = Math.max(0, 4.4 * a - 4.9 * a * a);
        s.grounded = u >= fly; s.vel.x = 0; s.vel.z = s.grounded ? 0 : dir * 4.4; s.vel.y = s.grounded ? 0 : 4.4 - 9.8 * a;
        s.mode = u < 2.9 ? 'down' : 'move'; s.down = { t: s.grounded ? 0.45 + u - fly : 0, up: 0.45 + 1.1, way: dir > 0 ? 'front' : 'back' };
        s.face = u < 2 ? { shut: 0.8, jaw: 0.4, browSad: 0.6 } : null; s.armed = false;
        if (u < dt * 1.5) this.teleported = true;
        return;
      }
      // (each way of going down: stands 0.4 s, falls, lies, and is up again from 2.4 s)
      case 'fallfront': case 'fallleft': case 'fallright': case 'fallknee': {
        const u = t % 4.2, knee = this.name === 'fallknee', lies = knee ? 3.0 : 2.4; s.armed = true; s.mode = u > 0.4 && u < lies + 1.3 ? 'down' : 'move';
        s.down = { t: u - 0.4, up: lies - 0.4, way: this.name === 'fallfront' ? 'front' : this.name === 'fallleft' ? 'left' : this.name === 'fallright' ? 'right' : 'knee' };
        s.face = s.mode === 'down' ? { shut: 0.8, browSad: 0.5, jaw: 0.35 } : null; return;
      }
      case 'broken': { const u = t % 4.2; s.armed = true; s.action = u < 3.2 ? { name: 'broken', t: u / 3.2 } : null; s.face = u < 3.2 ? { shut: 0.5, browSad: 0.7, jaw: 0.5, wide: 0.3 } : { browDown: 0.5 }; return; }
      // (the blade across, held, and the counter out of it)
      case 'parry': { const u = t % 1.8; s.armed = true; s.action = u < 0.3 ? { name: 'parry', t: u } : u < 0.8 ? { name: 'counter', t: u - 0.3 } : null; s.face = { browDown: 0.6 }; return; }
      // (he stands 1.2 m further off than a finisher wants, and steps in inside its first 0.12 s, as the fight will move him)
      case 'finish1': case 'finish2': {
        const u = (t % 3.4) - 0.4, n = this.name, k = Math.min(1, Math.max(0, u / 0.12)), was = s.pos.z; s.armed = true;
        s.pos.x = 0; s.pos.z = -1.2 * (1 - k * k * (3 - 2 * k)); s.vel.z = dt > 0 && u > 0 && u < 0.14 ? (s.pos.z - was) / dt : 0; if (u < -0.4 + dt * 1.5) this.teleported = true;
        s.action = u >= 0 && u < ACTIONS[n].dur ? { name: n, t: u } : null; s.face = { browDown: 0.7 }; return;
      }
      case 'finished1': case 'finished2': {
        const u = (t % 3.4) - 0.4, n = this.name, d = ACTIONS[n].dur; s.armed = true;
        s.action = u >= 0 && u < d ? { name: n, t: u } : null; s.mode = u >= d - 0.12 ? 'down' : 'move'; s.down = { t: u - d + 0.12, way: n === 'finished1' ? 'knee' : 'right' };
        s.face = u >= ACTIONS[n].windup ? { shut: u > 0.8 ? 0.9 : 0, wide: u > 0.8 ? 0 : 0.9, jaw: 0.5, browSad: 0.6 } : { browDown: 0.5 }; return;
      }
      case 'dead': { const u = t % 4; s.armed = u < 0.6; s.mode = u > 0.6 ? 'down' : 'move'; s.down = { t: u - 0.6 }; s.face = s.mode === 'down' ? { shut: 1, jaw: 0.35 } : null; return; }
      case 'brawl': {
        // the whole of it, for a clip: stands about, sees you, comes, winds up, strikes, is hit, strikes again, is knocked down, gets up, is killed
        const blow = this.carry === 'long' ? 'aim' : 'chop', wind = blow === 'aim' ? 0.95 : 0.7;
        const hit = (from: number): HeroState['action'] => { const u = t - from; return u < 0 ? null : u < wind ? { name: blow, t: u / wind } : u < wind + 0.25 ? { name: blow, t: 1 + u - wind } : u < wind + 0.85 ? { name: blow, t: 1.25 + ((u - wind - 0.25) / 0.6) * 0.75 } : null; };
        s.armed = t > 1.5; targetSpeed = t > 2 && t < 3.4 ? (blow === 'aim' ? 1.4 : 4.2) : 0; fwd();
        s.hookTarget = { x: s.pos.x + 0.3, y: 1.3, z: s.pos.z + 10 };
        s.action = hit(3.6) ?? (t > 5.6 && t < 6.15 ? { name: 'stagger', t: (t - 5.6) / 0.55 } : null) ?? hit(6.6);
        s.mode = (t > 8.8 && t < 10.1) || t > 11.2 ? 'down' : 'move'; s.down = t > 11.2 ? { t: t - 11.2 } : { t: t - 8.8, up: 0.85 };
        s.face = s.mode === 'down' ? { shut: t > 11.2 ? 1 : 0.6, jaw: 0.35, browSad: 0.5 } : s.action?.name === 'stagger' ? { shut: 0.8, browSad: 0.7, jaw: 0.5, wide: 0.5 } : s.action ? { browDown: 0.9, squint: 0.4, upper: 0.5, jaw: 0.3 } : t > 1.5 ? { browDown: 0.5 } : null;
        if (t > 14) this.set('brawl');
        break;
      }
      case 'sword': case 'swordrun': {
        s.armed = true;
        if (this.name === 'swordrun') { targetSpeed = M.runSpeed; fwd(); loopZ(9, -9); }
        const u = t % 3.2, a1 = 0.5, a2 = a1 + ACTIONS.slash1.cancel, a3 = a2 + ACTIONS.slash2.cancel;
        for (const [at, nm] of [[a1, 'slash1'], [a2, 'slash2'], [a3, 'slash3']] as const) if (u >= at && u < at + dt * 1.5) this.play(nm);
        break;
      }
    }
    // the action clock
    if (this.act) {
      const at = t - this.act.t0, spec = ACTIONS[this.act.name];
      if (at > spec.dur) { this.act = null; s.action = null; s.edgeGlow = damp(s.edgeGlow ?? 0, 0, 8, dt); }
      else { s.action = { name: this.act.name, t: at }; const hot = this.act.name.startsWith('slash') && at > spec.windup * 0.6 && at < spec.cancel; s.edgeGlow = damp(s.edgeGlow ?? 0, hot ? 1 : 0.15, hot ? 30 : 6, dt); }
    } else s.edgeGlow = damp(s.edgeGlow ?? 0, s.armed ? 0.12 : 0, 6, dt);

    // facing follows the heading as the Mover's does
    if (this.name !== 'dive' && this.name !== 'glide') {
      const d = Math.atan2(Math.sin(this.heading - s.facing), Math.cos(this.heading - s.facing));
      s.facing += d * (1 - Math.exp(-M.turnGround * dt));
    }
    // fall, land, stun
    if (this.name === 'fall' || this.name === 'hardland' || this.name === 'jump') {
      if (!s.grounded) {
        gravity();
        const gy = ground(s.pos.x, s.pos.z);
        if (s.pos.y + v.y * dt <= gy && v.y < 0) {
          if (-v.y > M.hardLanding) { s.mode = 'stun'; this.stun = M.hardLandingTime; }
          s.pos.y = gy; v.y = 0; s.grounded = true; this.k = t;
        }
      } else if (s.mode === 'stun') { this.stun -= dt; v.x = damp(v.x, 0, 7, dt); v.z = damp(v.z, 0, 7, dt); if (this.stun <= 0) s.mode = 'move'; }
    }
    if (treadmill) { s.wind = { x: -v.x, y: -v.y, z: -v.z }; return; }
    s.wind = null;
    s.pos.x += v.x * dt; s.pos.z += v.z * dt;
    if (s.grounded) s.pos.y = ground(s.pos.x, s.pos.z); else s.pos.y += v.y * dt;
  }
}
