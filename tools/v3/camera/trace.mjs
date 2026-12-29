// Run in the page by walk.mjs. Sample what was rendered, including the real
// near cut, alongside the spring. The spring keeps moving during a lookout.
// Keep collision evidence separate from a review of the pixels.
export function observe() {
  const rows = [], start = performance.now();
  let last = -Infinity, recording = true, staged = false;
  const pos = ({ x, y, z }) => ({ x, y, z });
  const delta = (p, q) => ({ x: p.x - q.x, y: p.y - q.y, z: p.z - q.z });
  const length = p => Math.hypot(p.x, p.y, p.z);
  // Watch every animation frame for an abrupt pull. The whole body can
  // travel a long way on a jump. Count the smaller of the absolute and
  // relative lens displacements, and keep the body's recent maximum.
  const went = [];
  let was, peak, frames = 0;
  function motion(now, { cam, filmed, camera }) {
    if (filmed) { was = peak = undefined; went.length = frames = 0; return; }
    const eye = pos(camera.position), hub = pos(cam.hub);
    if (was) {
      const move = delta(eye, was.eye), feet = delta(hub, was.hub);
      const step = Math.min(length(move), length(delta(move, feet)));
      went.push({ now, travel: length(feet) });
      while (went.length && now - went[0].now > 500) went.shift();
      const pulled = cam.behind || cam.steady.hurried;
      const travel = Math.max(0, ...went.map(p => p.travel));
      const suspect = pulled && step > Math.max(.25, travel);
      if (!peak || (suspect && !peak.suspect) || (suspect === peak.suspect && peak.step < step))
        peak = { ms: Math.round(now - start), dt: now - was.now, step, travel, pulled, suspect };
    }
    was = { now, eye, hub };
    frames++;
  }
  // World, moving platforms, veils, shell. No player-only edge barriers.
  const mask = 1 | 16 | 32 | 64;
  function sample() {
    if (!recording) return;
    requestAnimationFrame(sample);
    const now = performance.now();
    const g = window.one?.game;
    if (!g || one.veiled || staged) { was = peak = undefined; went.length = frames = 0; return; }
    motion(now, g);
    if (now - last < 75) return;
    last = now;
    const { cam, feet, hero, fight, camera: c, phys, him } = g;
    const e = c.position, v = new one.THREE.Vector3();
    const ray = (dir, range, offset = 0) => {
      if (range <= offset) return null;
      const { x, y, z } = dir;
      const hit = phys.cast(e.x + x * offset, e.y + y * offset, e.z + z * offset, x, y, z, range - offset, mask);
      return hit ? hit.t + offset : null;
    };
    const project = (p, up = 0, inset = .32) => {
      v.set(p.x, p.y + up, p.z);
      const d = v.distanceTo(e), dir = v.clone().sub(e).normalize();
      const ahead = -v.clone().applyMatrix4(c.matrixWorldInverse).z;
      const blocked = ray(dir, d - inset), visibleFrom = ahead > 0 ? c.near * d / ahead : Infinity;
      v.project(c);
      return { ...pos(v), inFrame: ahead >= c.near && Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) <= 1,
        blocked, afterCut: blocked === null ? null : ray(dir, d - inset, visibleFrom) };
    };
    const lens = pos(e), shoulder = pos(cam.shoulder), hub = pos(cam.hub);
    const side = (shoulder.x - hub.x) * Math.cos(cam.yaw) - (shoulder.z - hub.z) * Math.sin(cam.yaw);
    const room = sign => phys.sweepBall(.22, hub.x, hub.y, hub.z, sign * Math.cos(cam.yaw), 0,
      -sign * Math.sin(cam.yaw), .62, mask);
    const actual = Math.hypot(cam.eye.x - shoulder.x, cam.eye.y - shoulder.y, cam.eye.z - shoulder.z);
    const aim = pos(v.set(0, 0, -1).applyQuaternion(c.quaternion));
    const centre = ray(aim, 40, c.near);
    const foe = fight.fighting && g.framing.foe;
    const attackers = fight.fighting ? fight.foes.filter(f => f.act && !f.act.tell.struck).map(f => ({
      id: f.id, tell: f.act.tell.id, until: f.act.tell.strikeAt - fight.time, at: pos(f.pos), chest: project(f.pos, 1.2),
    })) : [];
    const hook = hero.ropeTo ?? hero.hook;
    // Anchor selection starts at the eye, along the player's input.
    // It can disagree with the final view line through the lens centre.
    const from = hero.eye, cp = Math.cos(cam.pitch);
    const direction = { x: -Math.sin(cam.yaw) * cp, y: Math.sin(cam.pitch), z: -Math.cos(cam.yaw) * cp };
    const sight = phys.cast(from.x, from.y, from.z, direction.x, direction.y, direction.z, hero.hookReach);
    const grip = new one.THREE.Vector3().setFromMatrixPosition(him.sockets.gripR.matrixWorld);
    rows.push({
      ms: Math.round(now - start), at: pos(hero.pos), feet: pos(feet), velocity: pos(hero.vel), facing: hero.facing,
      grounded: hero.grounded, flies: hero.flies, dead: hero.dead, state: hero.st,
      fighting: fight.fighting, striking: fight.fighter.act?.move.id, drawn: him.group.visible,
      eye: lens, yaw: c.rotation.y, pitch: c.rotation.x, fov: c.fov, near: c.near, aspect: c.aspect, film: g.filmed,
      hub, shoulder, side, boom: cam.boom(c.aspect), arm: cam.arm, actual, shot: { ...cam.shot },
      rigYaw: cam.yaw, rigPitch: cam.pitch, behind: cam.behind, sees: cam.sees(feet, c.aspect),
      shoulders: { left: room(-1), right: room(1) },
      inputRay: { from, direction, hit: sight?.t ?? null, reach: hero.hookReach },
      touches: phys.holds(.22, lens, mask), inside: phys.holds(.002, lens, mask), centre,
      shoulderTouches: phys.holds(.215, shoulder, mask), aim, frames, peak,
      head: project(feet, 1.6), chest: project(feet, 1.2), soles: project(feet, .04), hand: project(grip, 0, .06),
      target: foe ? { id: foe.id, at: pos(foe.pos), chest: project(foe.pos, 1.2) } : null, attackers,
      hook: hook ? { id: hook.id, at: pos(hook), engaged: !!hero.ropeTo, clear: hero.lineClear(from, hook),
        aim: project(hook), land: project(hook.land) } : null,
      draws: one.draws?.calls, triangles: one.draws?.triangles,
    });
    peak = undefined; frames = 0;
  }
  requestAnimationFrame(sample);
  window.cameraLog = {
    time: () => Math.round(performance.now() - start),
    staging(on) { staged = on; was = peak = undefined; last = -Infinity; went.length = frames = 0; },
    stop() { recording = false; return rows; },
  };
}
