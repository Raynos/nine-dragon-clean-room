// What the clips (clips.js) and the trailer's shots (trailer/shots.js) are staged with, over the adapter: a lens that is carried, a hand
// that walks him, fighters who strike when they are told to. In the page as STAGE, put there by adapter.inject. Times are seconds of the game.
(() => {
  const H = window.__media, A = window.MEDIA_ADAPTER, V = (p) => (Array.isArray(p) ? p : [p.x, p.y, p.z]);
  const each = new Set();
  const S = (window.STAGE = {
    get g() { return A.g; },
    get hero() { return A.g.hero; },
    get fight() { return A.g.fight; },
    now: () => H.frame / 60,

    // ------------------------------------------------------- once a frame
    /** fn(seconds since it was put there) before every frame, until it returns false. Gives back what takes it away */
    on(fn) { const f0 = H.frame, e = { fn: () => fn((H.frame - f0) / 60) }; each.add(e); return () => each.delete(e); },
    /** [[seconds, fn], ...]: each once, in its frame */
    play(list) { let i = 0; const l = [...list].sort((a, b) => a[0] - b[0]); return S.on((t) => { while (i < l.length && l[i][0] <= t + 1e-6) l[i++][1](); return i < l.length; }); },
    clear() { each.clear(); hands = null; S.pace = 1; S._near = 0; },

    // ------------------------------------------------------- the lens
    ease: (k) => { const v = Math.min(1, Math.max(0, k)); return v * v * (3 - 2 * v); },
    /** quick at first, and slow at its end */ out: (k) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 2.4,
    /** at one speed, with soft ends of a tenth each */ even: (k) => { const v = Math.min(1, Math.max(0, k)), e = 0.1, n = 1 / (1 - e); return v < e ? (v * v) / (2 * e) * n : v > 1 - e ? 1 - ((1 - v) ** 2) / (2 * e) * n : (v - e / 2) * n; },
    mix: (a, b, k) => (typeof a === 'number' ? a + (b - a) * k : a.map((v, i) => v + (b[i] - v) * k)),
    /**
     * A lens worked out anew in every frame: fn(seconds) gives { pos, at, fov, roll }. o.quick (0..1 a frame) lets it lag behind what it is worked out from,
     * so that a jolt of his doesn't jolt the picture. o.live: its clock runs from now; else it stands at 0 until rig.go()
     */
    rig(M, fn, o = {}) {
      let f0 = o.live ? H.frame : null, at = -1, now = null, soft = null;
      const get = (f) => {
        if (f === at) return now; at = f; const n = fn(f0 === null ? 0 : (f - f0) / 60);
        if (o.quick && soft) { for (const k of ['pos', 'at']) soft[k] = soft[k].map((v, i) => v + (n[k][i] - v) * o.quick); now = { ...n, pos: soft.pos, at: soft.at }; } else { soft = { pos: [...n.pos], at: [...n.at] }; now = n; }
        return now;
      };
      M.cam({ far: o.far, near: o.near, hero: o.hero, pos: (f) => get(f).pos, at: (f) => get(f).at, fov: (f) => get(f).fov ?? o.fov ?? 45, roll: (f) => get(f).roll ?? 0 });
      return { go() { f0 = H.frame; soft = null; at = -1; }, cut() { soft = null; at = -1; } };
    },
    /** from one lens to another: { pos, at, fov } each, in so many seconds. A list goes through all of them, evenly */
    move(M, list, secs, o = {}) {
      const how = S[o.how || 'even'], n = list.length - 1;
      return S.rig(M, (t) => {
        const k = how(t / secs) * n, i = Math.min(n - 1, Math.floor(k)), u = k - i, a = list[i], b = list[i + 1], p = list[i - 1] || a, q = list[i + 2] || b;
        // through the middle ones in a curve
        const c = (x, y, z, w) => 0.5 * (2 * y + (z - x) * u + (2 * x - 5 * y + 4 * z - w) * u * u + (3 * y - x - 3 * z + w) * u ** 3), go = (k2) => (n > 1 ? a[k2].map((_, j) => c(p[k2][j], a[k2][j], b[k2][j], q[k2][j])) : S.mix(a[k2], b[k2], u));
        return { pos: go('pos'), at: go('at'), fov: S.mix(a.fov ?? 45, b.fov ?? a.fov ?? 45, u), roll: S.mix(a.roll ?? 0, b.roll ?? a.roll ?? 0, u) };
      }, o);
    },
    /**
     * A lens on two who fight: beside the line between them and a little before him, so that his face is seen; it follows slowly, and comes nearer than a
     * wall behind it. o.side: 1 or -1, which side of the line; o.front (0..1): how far round to his face; o.lean (0 him, 1 the foe): whom the lens keeps nearer the middle; o.far, o.up, o.orbit (radians a second)
     */
    duel(M, foe, o = {}) {
      const { side = 1, front = 0.35, up = 1.5, low = 1.05, orbit = 0, soft = 0.045 } = o; let ang = null, mid = null, far = null, h0 = H.frame;
      return S.rig(M, () => {
        const a = S.feet, f = foe(), b = f ? V(f.pos) : a, d = Math.hypot(b[0] - a[0], b[2] - a[2]), line = f && d > 0.3 ? Math.atan2(b[0] - a[0], b[2] - a[2]) : ang === null ? A.g.hero.facing : ang - side * (Math.PI / 2 - front) - orbit * (H.frame - h0) / 60;
        const want = line + side * (Math.PI / 2 - front) + orbit * (H.frame - h0) / 60, m = a.map((v, i) => v + (b[i] - v) * (o.lean ?? 0.5) * Math.min(1, 5 / Math.max(1, d))), r = Math.min(o.most ?? 9, Math.max(o.far ?? 3.1, Math.min(9, d) * 0.85 + 1.3));
        if (ang === null) { ang = want; mid = m; far = r; } else { ang += Math.atan2(Math.sin(want - ang), Math.cos(want - ang)) * soft; mid = S.mix(mid, m, 0.1); far += (r - far) * 0.06; }
        const at = [mid[0], mid[1] + low, mid[2]], pos = S.clearOf(at, S.inside(o.room, [mid[0] + Math.sin(ang) * far, mid[1] + up, mid[2] + Math.cos(ang) * far])); return { pos, at, fov: o.fov ?? 46 };
      }, { live: true, quick: o.quick ?? 0.25 });
    },
    /** a point beside somebody: `m` ahead of him along `face` (radians), `left` to his left, `up` over his feet */
    by(who, face, m, left = 0, up = 1.4) { const p = V(who.pos || who); return [p[0] + Math.sin(face) * m + Math.cos(face) * left, p[1] + up, p[2] + Math.cos(face) * m - Math.sin(face) * left]; },
    /** where he is drawn */ get feet() { return V(A.g.feet || A.g.hero.pos); },

    /** nothing solid between two points */
    see(a, b) { const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d); return l < 0.05 || !A.g.hero.place.phys.cast(a[0], a[1], a[2], d[0] / l, d[1] / l, d[2] / l, l - 0.05); },
    /** kept in a room: { at: [x, z], face (radians), aside: [least, most], ahead: [least, most] }, metres from `at` */
    inside(r, p) { if (!r) return p; const s = Math.sin(r.face), c = Math.cos(r.face), x = p[0] - r.at[0], z = p[2] - r.at[1], lim = (v, [a, b]) => Math.min(b, Math.max(a, v)), f = lim(x * s + z * c, r.ahead), l = lim(x * c - z * s, r.aside); return [r.at[0] + s * f + c * l, p[1], r.at[1] + c * f - s * l]; },
    /** as far from `at` towards `pos` as nothing is in the way, less a hand's breadth */
    clearOf(at, pos, off = 0.25) { const d = pos.map((v, i) => v - at[i]), l = Math.hypot(...d), hit = A.g.hero.place.phys.cast(at[0], at[1], at[2], d[0] / l, d[1] / l, d[2] / l, l + off); if (!hit) return pos; const k = Math.max(0.4, hit.t - off) / l; return at.map((v, i) => v + d[i] * k); },

    /** nobody of the street nearer to the lens than that (m), nor right before him: whoever comes so near is left out of the picture. 0: everybody again */
    alone(near) {
      const g = A.g; S._near = near; A._clear = near > 0; if (g.__alone) return; g.__alone = true; const draw = g.draw.bind(g);
      g.draw = (...a) => {
        if (S._near > 0) { const c = g.camera.position, h = g.hero.pos; for (const o of g.scene.children) if (o.isGroup) for (const b of o.children) if (b.isGroup && b.visible && b.position.lengthSq() > 1 && Math.hypot(b.position.x - h.x, b.position.y - h.y, b.position.z - h.z) > 0.3 && Math.hypot(b.position.x - c.x, b.position.z - c.z) < S._near && c.y - b.position.y > -0.5 && c.y - b.position.y < 2.6) b.visible = false; }
        return draw(...a);
      };
    },

    // ------------------------------------------------------- his hands
    /** how far the stick is pushed: 1 he runs, about 0.35 he walks */ pace: 1,
    /** he walks that way (radians; a function of the seconds, or null: he stands). The lens has no say in it */
    steer(way) {
      if (hands) { each.delete(hands); hands = null; } if (way === null) { A.one.input.setTouchMove(0, 0, false); return; }
      const f0 = H.frame; hands = { fn: () => { const w = typeof way === 'function' ? way((H.frame - f0) / 60) : way; if (w === null) { A.one.input.setTouchMove(0, 0, false); return; } A.g.cam.yaw = w + Math.PI; A.one.input.setTouchMove(0, S.pace, true); } }; each.add(hands);
    },
    /** along these points [x, z], one after the other; `then` once he is at the last */
    path(points, o = {}) {
      let i = 0; const near = o.near ?? 0.6;
      S.steer(() => { const p = A.g.hero.pos; while (i < points.length && Math.hypot(points[i][0] - p.x, points[i][1] - p.z) < near) { points[i][2]?.(); i++; } if (i >= points.length) { if (o.then) { const f = o.then; o.then = null; f(); } return o.on === undefined ? null : o.on; } return Math.atan2(points[i][0] - p.x, points[i][1] - p.z); });
    },
    /** each once, in this order, as soon as its test of his place is true: [[(p) => p.z > -150, () => S.tap('jump')], ...] */
    when(list) { let i = 0; return S.on(() => { while (i < list.length && list[i][0](A.g.hero.pos)) list[i++][1](); return i < list.length; }); },
    tap(action, secs = 0.07) { A.press(action, true); const f = H.frame + Math.round(secs * 60); S.on(() => (H.frame < f ? true : (A.press(action, false), false))); },
    hold(action, secs) { S.tap(action, secs); },
    /** the way he looks, at once */
    face(rad) { A.g.hero.facing = rad; },

    /** held in the air until now, he is let go: he falls ('move'), or dives head first ('dive') at so many m/s */
    drop(how = 'move', down = 0) { const h = A.g.hero; A.stay(null); h.fly(false); h.softly = false; h.vel.y = -down; h.enter(how); /* (the umbrella opens by itself after a long fall over nothing: not in the picture) */ S.on(() => { if (h.st !== how) return false; h.fall.held(h.pos.y); return true; }); },

    /** the hold nearest to that point, within his reach: his hook flies to it at once */
    hook(at) {
      const h = A.g.hero, p = V(at), far = (a) => Math.hypot(a.x - p[0], a.y - p[1], a.z - p[2]), a = [...h.place.anchors.near(h.eye, h.hookReach), ...h.moreHooks(h.eye)].sort((x, y) => far(x) - far(y))[0];
      if (!a || far(a) > 3) { return false; } h.hookTo(a); return true;
    },
    /** one after the other, each `air` seconds after the last let him go. o.on: is told which, as it is thrown */
    hooks(list, o = {}) {
      let i = 0, free = 1e9; const air = o.air ?? 0.12; return S.on((t) => { const z = A.g.hero.st === 'zip'; if (z) free = 1e9; else if (free === 1e9) free = t; if (i >= list.length) return !(!z && o.then && t >= free + air && (o.then(), true)); if (!z && (i === 0 || t >= free + air)) { if (S.hook(list[i])) { o.on?.(i); i++; free = 1e9; } } return true; });
    },

    /**
     * Two thumbs on the phone's glass, seen as pale discs: real pointers on the game's own touch layer. stick(x, y): the left one, -1..1 each way (y up), stick(null)
     * lets go; touch('jump', secs): the right one on that button; look(dx, secs): the right one draws the picture round by so many points
     */
    _discs: {}, _stick: null,
    _finger(id, type, x, y) {
      const l = document.getElementById('touch'), at = document.body; if (!l) return; let d = S._discs[id];
      if (!d) { d = S._discs[id] = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:rgba(255,255,255,.34);border:1.5px solid rgba(255,255,255,.75);pointer-events:none;z-index:2147483000;opacity:0;transition:none'; at.append(d); }
      d.style.transform = `translate(${x}px, ${y}px)`; d.style.opacity = type === 'pointerup' ? 0 : 1;
      (type === 'pointerup' ? window : l).dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: id, pointerType: 'touch', isPrimary: id === 11, clientX: x, clientY: y, buttons: type === 'pointerup' ? 0 : 1 }));
    },
    stick(x, y = 0) {
      const bx = innerWidth > innerHeight ? 120 : 92, by = innerHeight - (innerWidth > innerHeight ? 105 : 150); if (x === null) { if (S._stick) S._finger(11, 'pointerup', ...S._stick); S._stick = null; return; }
      const to = [bx + x * 46, by - y * 46]; if (!S._stick) { S._finger(11, 'pointerdown', bx, by); } const from = S._stick || [bx, by]; S._stick = to; S.on((t) => { const k = Math.min(1, t / 0.12); if (S._stick === to) S._finger(11, 'pointermove', from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k); return k < 1 && S._stick === to; });
    },
    touch(action, secs = 0.1) { const b = document.querySelector(`#touch .button.${action}`); if (!b || b.style.display === 'none') { window.MEDIA.note('no button ' + action); return; } const r = b.getBoundingClientRect(), x = r.left + r.width / 2 + 3, y = r.top + r.height / 2 + 4; S._finger(12, 'pointerdown', x, y); S.on((t) => (t < secs ? true : (S._finger(12, 'pointerup', x, y), false))); },
    look(dx, secs = 0.6) { const x = innerWidth * 0.72, y = innerHeight * 0.42; S._finger(13, 'pointerdown', x, y); S.on((t) => { const k = S.ease(t / secs); S._finger(13, 'pointermove', x + dx * k, y); if (t < secs) return true; S._finger(13, 'pointerup', x + dx, y); return false; }); },

    // ------------------------------------------------------- what else moves
    /** the founder of the iron flower, and whoever else can be told by what he is made of */
    thing: (is) => [...A.g.extras].find((e) => e && is(e)),
    /**
     * The dragon is a part of what moves on the square, and out of reach: its head is caught as the square puts it in its place. `head.pos`: where it is;
     * `t` = so many seconds into its round: the square goes on until the head is there (51 s it rests and is lifted, then it walks the ring, 1.02 m a second)
     */
    get dragon() {
      const g = A.g; if (g.__dragon) return g.__dragon;
      const RING = [[-8.4, 146.5], [-11.1, 145.3], [-12.1, 142], [-12, 134], [-11.8, 126], [-11.6, 115], [-11.5, 104.4], [-10.9, 100.7], [-8.2, 98.95], [-2, 98.9], [4.4, 98.85], [8.7, 98.74], [10.8, 99.8], [11.7, 102.4], [13, 105.6], [13.2, 115], [13.2, 126], [13.6, 134], [13.7, 142], [12.8, 145.3], [10.2, 146.5], [1, 146.6], [-8.4, 146.5]];
      const own = Object.assign; let head = null, square = null;
      for (const e of g.extras) {
        if (!e || typeof e.tick !== 'function' || typeof e.draw !== 'function' || e.game) continue; const seen = [];
        Object.assign = (a, ...b) => { if (a && b.length === 1 && b[0] && typeof a.x === 'number' && typeof b[0].z === 'number') seen.push(a); return own(a, ...b); };
        try { e.tick(1e-4); } finally { Object.assign = own; }
        const p = seen.find((v) => Math.abs(v.y - 250) < 3 && RING.some(([x, z]) => Math.hypot(v.x - x, v.z - z) < 7)); if (p) { head = p; square = e; break; }
      }
      if (!head) throw new Error('no dragon on the square');
      return (g.__dragon = { head: { pos: head }, set t(v) {
        let s = Math.max(0, (v - 51) * 1.02), i = 0; for (; i < RING.length - 2; i++) { const d = Math.hypot(RING[i + 1][0] - RING[i][0], RING[i + 1][1] - RING[i][1]); if (s <= d) { s /= d; break; } s -= d; }
        const [x, z] = [0, 1].map((k) => RING[i][k] + (RING[i + 1][k] - RING[i][k]) * s), sound = g.sound; g.sound = () => {};
        // (at most one round and its rest)
        for (let n = 0; n < 60 * 220 && Math.hypot(head.x - x, head.z - z) > 0.6; n++) square.tick(1 / 60); g.sound = sound;
        if (Math.hypot(head.x - x, head.z - z) > 0.7) window.MEDIA.note('the dragon is at ' + head.x.toFixed(1) + ', ' + head.z.toFixed(1));
      } });
    },

    /**
     * The founder of the iron flower, thrown for as he is for who brings him iron: one after the other, without his long rests and `quick` times as fast. Gives back
     * next(secs): the next one opens in so many seconds (at most 1.5 when quick is 1.7)
     */
    async flower(M, quick = 1.7) {
      const own = Array.prototype.some; let ages = null; const seen = new Set(); Array.prototype.some = function (...a) { if (this.length === 3 && typeof this[0] === 'number' && typeof this[2] === 'number') seen.add(this); return own.apply(this, a); };
      await M.frames(4); Array.prototype.some = own; if (!seen.size) throw new Error('no iron flower here');
      const it = S.thing((e) => { if (typeof e.tick !== 'function') return false; for (const a of seen) { const was = [...a]; e.tick(1e-4); if (a.every((v, i) => Math.abs(v - was[i] - 1e-4) < 1e-6)) { ages = a; return true; } } return false; }); if (!it) throw new Error('nobody throws it');
      const ALL = 4.2, OPENS = 2.62, RESTS = 6.5, quiet = { sound: A.g.sound }, run = (dt) => { const keep = [...ages], mute = dt > 0.5; if (mute) A.g.sound = () => {}; it.tick(dt); A.g.sound = quiet.sound; for (let i = 0; i < 3; i++) if (ages[i] !== 0) ages[i] = keep[i]; };
      // (to the moment one opens: from there on it is known where he is)
      let s = null; for (let i = 0; i < 3000 && s === null; i++) { it.tick(1 / 60); if (ages.includes(0)) s = OPENS; } let rests = 0;
      const forth = (dt) => { while (dt > 1e-6) { if (rests > 0) { const d = Math.min(rests, 1 / 60); run(d); rests -= d; if (rests <= 0) { rests = 0; s = 0; } continue; } const d = Math.min(dt, 1 / 60); run(d); s += d; dt -= d; if (s >= ALL) rests = RESTS + 1 / 60; } };
      S.on(() => { if (s === null) return false; s += 1 / 60; if (s >= ALL) { rests = RESTS + 1 / 60; forth(1e-3); } else if (quick > 1) forth((quick - 1) / 60); return true; });
      return { next(secs) { const left = secs * quick; let to = OPENS - left; if (to < 0) to = 0; if (s > to) { forth(ALL - s + 0.02); } if (s < to) forth(to - s); } };
    },

    // ------------------------------------------------------- whom he fights
    /** nobody strikes unless he is told to */
    quiet() { const d = A.g.fight.director; for (const t of d.tells) { t.done = t.cancelled = true; t.flying = 0; } d.tells.length = 0; A.g.fight.fighter.sure = null; if (!d.__own) { d.__own = d.grant; d.grant = (time, level) => d.__own.call(d, time, level, () => {}, () => false); } },
    loud() { const d = A.g.fight.director; if (d.__own) { d.grant = d.__own; d.__own = null; } },
    /** one of them at [x, y, z], who has seen him already */
    foe(kind, at, o = {}) {
      const p = V(at), f = A.g.fight.spawn(kind, o.level ?? 3, { x: p[0], y: p[1], z: p[2] }, { ...(o.own || {}) });
      if (o.face !== undefined) f.facing = o.face; if (o.hp) { f.hp = f.maxHp * o.hp; } if (o.asleep !== true) f.wake?.(); if (o.hold) f.hold(o.hold); return f;
    },
    /** he strikes, and it lands in so many seconds (the wind-up is as long as that) */
    strike(f, id, secs) { if (!f.alive) return null; const a = f.attacks.find((x) => x.id === id) || f.attacks[0], F = A.g.fight; f.hold(0); f.begin(a, F.time + (secs ?? a.wind)); return a; },
    /**
     * He fights by himself: whoever strikes is parried in time, and in between he goes up to the nearest and strikes. o.who: fn that gives the foe;
     * o.reach (m), o.gap (s between two cuts), o.also(t): true while the plan has his hands
     */
    fights(o = {}) {
      const F = A.g.fight, h = A.g.hero; let next = 0; const who = o.who || (() => F.foes.filter((f) => f.alive && !f.yielded).sort((a, b) => Math.hypot(a.pos.x - h.pos.x, a.pos.z - h.pos.z) - Math.hypot(b.pos.x - h.pos.x, b.pos.z - h.pos.z))[0]);
      return S.on((t) => {
        const f = who(); if (o.also?.(t) || !f) { S.go(null); return true; } const dx = f.pos.x - h.pos.x, dz = f.pos.z - h.pos.z, d = Math.hypot(dx, dz), way = Math.atan2(dx, dz), due = F.director.tells.find((x) => !x.struck && !x.cancelled && !x.done && x.strikeAt - F.time < 0.13 && x.strikeAt > F.time && Math.hypot(x.foe.pos.x - h.pos.x, x.foe.pos.z - h.pos.z) < 9);
        if (due && o.parry !== false) { S.go(null); S.tap(due.attack.heavy ? 'dodge' : 'parry', 0.05); next = t + 0.25; return true; }
        const soon = F.director.tells.some((x) => !x.struck && !x.cancelled && !x.done && x.strikeAt > F.time && x.strikeAt - F.time < 0.5);
        if (d > (o.reach ?? 2.3)) { S.go(way); return true; } S.go(null); if (soon) return true; if (t >= next && F.fighter.act === null) { h.facing = way; S.tap(o.heavy?.(t) ? 'heavy' : 'attack', 0.05); next = t + (o.gap ?? 0.32); } return true;
      });
    },
    /** the stick that way (radians), or let go: for this frame and the next ones, until told otherwise */
    go(way) { if (way === null) { A.one.input.setTouchMove(0, 0, false); return; } A.g.cam.yaw = way + Math.PI; A.one.input.setTouchMove(0, 1, true); },
    /**
     * The head of a district before him, and the fight begun: he counts as beaten once already, so that the talk before it is short. `at`: the district, `id`: his name
     */
    async boss(M, at, id, o = {}) {
      const { one, g } = A, won = one.visit.won.heads; if (o.again !== false && !won.includes(id)) won.push(id); A.clear(200);
      const way = g.marks[`${at}/${id}-in`], m = g.marks[`${at}/${id}`]; await A.go(way || m, M, { most: 60 });
      const find = () => g.fight.foes.find((f) => f.alive && Math.hypot(f.pos.x - m.at.x, f.pos.y - m.at.y, f.pos.z - m.at.z) < 3); if (!await M.until(find, 5400)) throw new Error('no ' + id); const f = find();
      const a = m.facing, n = 2.4; g.put({ at: { x: m.at.x + Math.sin(a) * n, y: m.at.y + 0.05, z: m.at.z + Math.cos(a) * n }, facing: a + Math.PI }); await M.frames(20);
      // (spoken to, and whatever he says cut short)
      let him = f; const held = () => { him = find() || him; return him.heldT > 0; };
      for (let i = 0; i < 40 && held(); i++) { if (one.words.talking) document.querySelector('.talk-skip')?.click(); else await A.tap('interact', M, 3); await M.frames(10); }
      if (held()) throw new Error(id + ' does not begin: talking ' + one.words.talking + ', held ' + him.heldT); return him;
    },
    /** techniques learned, and Nine Dragons charged */
    learned(level = 5) { const f = A.g.fight.fighter; f.learnt = Math.max(f.learnt || 0, level); if (f.arts) { f.arts.clear(); f.arts.charge = 1; } },
  });
  let hands = null;
  const { pre, fresh, reset } = (A.__own ??= { pre: A.pre.bind(A), fresh: A.freshStart.bind(A), reset: A.trailer.reset });
  A.pre = (f) => { pre(f); for (const e of [...each]) if (e.fn() === false) each.delete(e); };
  A.freshStart = async (...a) => { S.clear(); await fresh(...a); };
  A.trailer.reset = () => { S.clear(); reset(); };
})();
