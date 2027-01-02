// What all shot lists of docs/media share. The lists themselves are in shots/,
// a file for each section (lists.mjs puts them behind this one), staged through
// adapter.js; the conventions (axes, facings, camera holds) are written at its
// top. Captions: what is in the frame, where it is, and why it is there.
const MEDIA_SHOTS = [];
const MEDIA_SECTIONS = {};

/** staging helpers for shots/*.js and clips.js. Every lens may carry overrides under p, l and d */
const MS = {
  /** he stands at `to` (a place by name, or [x, y, z, degrees]) and the game's own lens looks over his shoulder. o: turn (degrees the lens looks off his facing), pitch (degrees), zoom, rise, fov;
   *  look: he and the lens face that way (degrees), whatever way the place faces */
  /** so many seconds more, and then the moment stands: for whatever is over before the last lamp is lit. Such a shot sets `holds` */
  async still(M, secs) { let n = 0; await M.freezeWhen(() => ++n > secs * 60, secs * 60 + 60); },
  /** he hangs under his umbrella so many seconds after he is let go in the air at `to` */
  async glide(M, A, to, secs, o = {}) { const m = A.mark(to); M.cam(MS.own(m.facing, { pitch: -9, zoom: 1.3, ...o })); await A.go(to, M, { flies: true, still: 20 }); A.stay(null); A.g.hero.fly(false); await M.secs(0.15); A.press('jump', true); await MS.still(M, secs); M.note('he is ' + A.g.hero.st); },
  /** he hangs on his line: let go in the air at `to`, the hook thrown to the hold nearest to that point */
  async zips(M, A, to, hold, secs, eye) { // (eye: the lens, seen from him)
    const S = STAGE, lens = (p = S.feet) => { return { pos: [p[0] + eye[0], p[1] + eye[1], p[2] + eye[2]], at: [p[0], p[1] + 1.15, p[2]], fov: 50, p: { fov: 66 } }; };
    M.cam(lens(to)); await A.go(to, M, { flies: true, still: 20 }); S.drop('move', 0); await M.frames(3); if (!S.hook(hold)) M.note('nothing to hang from there');
    let n = 0; await M.freezeWhen(() => { M.cam(lens()); return ++n > secs * 60; }, 120); M.note('he is ' + A.g.hero.st);
  },
  /** he walks along these points for so many seconds, seen from behind */
  async walks(M, A, points, secs) { const S = STAGE, { input } = A.one, was = input.device; S.pace = 0.4; S.path(points, {}); S.on(() => { input.device = was; return true; }); await M.secs(secs); let n = 0; await M.freezeWhen(() => ++n > 1, 60); },
  /** he is steered (right, ahead); on the large view the screen still speaks of keys */
  steer(A, x, y) { const { input } = A.one, was = input.device; input.setTouchMove(x, y, true); input.device = was; },
  async behind(M, A, to, o = {}) {
    const m = { ...A.mark(to) }; if (o.look !== undefined) m.facing = (o.look * Math.PI) / 180;
    const hold = MS.own(m.facing, o); A._clear = o.clear !== false;
    M.cam(hold); await A.go(m, M, o); M.cam(hold); await M.secs(o.secs ?? 1);
    return m;
  },
  /** a fixed lens from pos to at; he stands at o.him (a place), or out of the picture near the lens when it is left out */
  async lens(M, A, pos, at, o = {}) {
    const { him, face, flies, stays, secs, still, most, ...rest } = o, hold = { pos, at, ...rest };
    // (without him in the picture he hangs under the lens, so that the city that comes in round him is the one it sees)
    const m = him ? { ...A.mark(him) } : { at: { x: pos[0], y: pos[1] - 3, z: pos[2] }, facing: Math.atan2(at[0] - pos[0], at[2] - pos[2]) };
    if (face !== undefined) m.facing = A.deg(face);
    if (!him) hold.hero = false;
    // stays: he is kept there on his feet, on a slope where he would slide
    M.cam(hold); await A.go(m, M, { flies: flies ?? !him, stays, still, most }); M.cam(hold); await M.secs(secs ?? 1);
    return m;
  },
  // ---- fights and hands (hud, combat and features stage with these; clips may too)
  /** the mission from which a save of about that level comes (`from` on a shot): so the log and the arrow are those of somebody who has come so far */
  save: (level) => (level < 4 ? undefined : level < 9 ? 'm5' : level < 14 ? 'm9' : level < 17 ? 'm14' : 'm16'),
  /** he is of that level, with gear, coins and moves to match: o.level, coins, learned (names of story/lessons.json and forms.json), worn and bag (names of game/items.ts, each [name, grade]) */
  him(A, o = {}) {
    const { one, g } = A, { earner: { person }, gear } = one.visit, level = o.level ?? person.level, item = ([base, grade = 1, at = level]) => ({ id: gear.next++, base, grade, level: at });
    person.level = level; person.told = Math.max(person.told ?? 0, level); if (o.coins !== undefined) person.coins = o.coins; if (o.xp !== undefined) person.xp = o.xp;
    const slots = { 'rail-jian': 'blade', 'carp-jian': 'blade', 'tram-bow': 'bow', 'visor-bow': 'bow', 'reed-hat': 'module', 'opera-hat': 'module', 'post-coat': 'coat', 'plate-coat': 'coat', 'step-boots': 'boots', 'roof-boots': 'boots' };
    for (const w of o.worn ?? []) { const it = item(w); gear.worn[slots[it.base] ?? w[3]] = it; }
    if (o.bag) gear.bag = o.bag.map(item); if (o.parts !== undefined) gear.parts = o.parts;
    if (o.learned) { const m = one.visit.file.hero.get({ id: 'moves' }); m.learned = [...o.learned]; m.shown = [...o.learned]; if (o.forms) m.worn = { ...o.forms }; }
    one.haul.shown = level; one.haul.refits(); const f = g.fight.fighter; f.hp = f.maxHp;
    return person;
  },
  /** waits until the game offers something whose words fit, and takes it; the words, or null */
  async takes(M, A, words, secs = 12) {
    const re = words instanceof RegExp ? words : new RegExp(words, 'i'), is = () => { const u = A.one.playing && A.one.playing.use && A.one.playing.use(); return u && re.test(u.word) ? u : null; };
    if (!(await M.until(() => is(), secs * 60))) { M.note('nothing offered like ' + re); return null; }
    const u = is(); u.press(); await M.frames(2); return u.word;
  },
  /** to a thing the round map has a sign for, by its name, on the side from which it is offered: he walks round it until the word stands there */
  async sits(M, A, from, name, words) {
    await A.go(from, M); await M.secs(1.5); const pin = A.one.mmo.pins.find((p) => name.test(p.name)); if (!pin) { M.note('no sign called ' + name + '. There are ' + A.one.mmo.pins.map((p) => p.name).join(', ').slice(0, 400)); return null; }
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, p = pin.at; await A.go([p.x + Math.sin(a) * 1.5, p.y + 0.1, p.z + Math.cos(a) * 1.5, (a * 180) / Math.PI + 180], M, { still: 2 }); await M.frames(20); const u = A.one.playing?.use?.(); if (u && words.test(u.word)) { u.press(); await M.frames(2); return pin; } }
    M.note('nobody asks him to sit'); return null;
  },
  /** talks go on by themselves here: presses on until `till()` holds or nobody speaks any more */
  async talks(M, A, till = () => false, most = 60) {
    for (let i = 0; i < most * 4; i++) { if (till()) return true; if (!A.one.words?.talking) { await M.frames(30); if (!A.one.words?.talking) return till(); } document.querySelector('.talk-words')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); await M.frames(40); }
    return till();
  },
  /** a place to stand `far` m before a mark, on the side he can come from (from: another mark), and the way he looks at it there */
  before(A, mark, far = 2.2, from = null) {
    const m = A.mark(mark), f = from ? A.mark(from) : null, a = f ? Math.atan2(m.at.x - f.at.x, m.at.z - f.at.z) : m.facing + Math.PI, p = { x: m.at.x - Math.sin(a) * far, y: m.at.y, z: m.at.z - Math.cos(a) * far }, at = A.g.fight?.nav?.nearest?.(p, 2) ?? p;
    return { at: { ...at }, facing: Math.atan2(m.at.x - at.x, m.at.z - at.z) };
  },
  /** whoever fights him now */
  foes: (A) => A.g.fight.foes.filter((f) => f.alive && f.awake && !f.yielded && !f.gone),
  /** freezes in the blow of one of them, `left` s before it lands. o: name, id (of the attack), strike, near (m), left, secs */
  async blow(M, A, o = {}) {
    const F = A.g.fight, h = A.g.hero.pos, left = o.left ?? 0.1, at = (t) => Math.hypot(t.foe.pos.x - h.x, t.foe.pos.z - h.z);
    const is = (t) => !t.struck && !t.cancelled && (!o.name || t.foe.name.includes(o.name)) && (!o.kind || t.foe.kind.id === o.kind) && (!o.id || o.id === t.attack.id || (Array.isArray(o.id) && o.id.includes(t.attack.id))) && (!o.near || at(t) < o.near) && t.strikeAt - F.time <= left;
    const ok = await M.freezeWhen(() => F.director.tells.some(is) && (!o.when || o.when()), (o.secs ?? 40) * 60);
    M.note(ok ? F.director.tells.filter(is).map((t) => `${t.foe.name}: ${t.attack.name} (${t.attack.id}), ${at(t).toFixed(1)} m`).join('; ') : 'no such blow. Seen: ' + MS.foes(A).map((f) => f.name + ' ' + f.st).join(', '));
    return ok;
  },
  /** nobody strikes unless he is told to (MS.strike); on = false lets them again */
  quiet(A, on = true) { const d = A.g.fight.director; if (on && !d.__own) { d.__own = d.grant; d.grant = () => {}; } else if (!on && d.__own) { d.grant = d.__own; d.__own = null; } },
  /** the point so far ahead of him and to his left, on the floor there */
  by(A, [ahead, left = 0], from = null) {
    const { pos, facing } = from ?? A.g.hero, s = Math.sin(facing), c = Math.cos(facing), p = { x: pos.x + s * ahead + c * left, y: pos.y, z: pos.z + c * ahead - s * left };
    return A.g.fight.nav?.nearest?.(p, 1.4) ?? p;
  },
  /** a fixed lens in his own terms: eye and at are [ahead, left, up] from his feet; fov, and p, l, d over it */
  beside(M, A, o = {}) {
    const { x, y, z } = A.g.feet || A.g.hero.pos, f = o.facing ?? A.g.hero.facing, s = Math.sin(f), c = Math.cos(f), pt = ([a, l, u]) => [x + s * a + c * l, y + u, z + c * a - s * l];
    const of = ({ eye, at, fov, roll }) => ({ ...(eye ? { pos: pt(eye) } : {}), ...(at ? { at: pt(at) } : {}), ...(fov ? { fov } : {}), ...(roll ? { roll } : {}) }), hold = of({ eye: [-1.7, -3.1, 1.45], at: [1.75, 0.1, 1], fov: 50, ...o });
    hold.p = of({ eye: [-2.4, -3.3, 1.9], at: [0.95, 0, 0.95], fov: 63, ...(o.p || {}) }); hold.l = of(o.l ?? (o.at ? {} : { at: [2.35, 0.1, 1] })); if (o.d) hold.d = of(o.d);
    M.cam(hold); return hold;
  },
  /** The way he had best face there (radians) for a lens beside him: floor under all of them, nothing between the lens and anybody, and the most air behind them */
  open(A, pos, men, lens = {}) {
    const F = A.g.fight, eyes = [lens.eye ?? [-1.7, -3.1, 1.45], (lens.p && lens.p.eye) ?? [-2.4, -3.3, 1.9]]; let best = 0, most = -1e9;
    const ray = (a, b, far) => { const d = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }, l = Math.hypot(d.x, d.y, d.z) || 1, m = far ?? l, hit = F.phys.cast(a.x, a.y, a.z, d.x / l, d.y / l, d.z / l, m); return hit ? hit.t / m : 1; };
    for (let i = 0; i < 24; i++) {
      const f = (i / 24) * Math.PI * 2, s = Math.sin(f), c = Math.cos(f), at = ([a, l, u = 0]) => ({ x: pos.x + s * a + c * l, y: pos.y + u, z: pos.z + c * a - s * l }); let is = 0;
      for (const m of men) { const w = at(m), n = F.nav?.nearest?.(w, 1.4); is -= n ? Math.min(3, Math.hypot(n.x - w.x, n.z - w.z) * 4 + Math.abs(n.y - w.y) * 4) : 6; }
      for (const e of eyes) { const o = at(e); for (const t of [[0, 0, 1.6], [0, 0, 0.7], ...men.map(([a, l]) => [a, l, 1.2])]) is -= (1 - ray(o, at(t))) * 9; is += ray(o, at([1.4, 0, 1.2]), 45) * 7; }
      // (and no wall right behind the lens, that would stand in it on the other shapes)
      if (is > most) { most = is; best = f; }
    }
    return best;
  },
  /**
   * A lens that goes with a duel: beside him and a little behind, so that both are in it wherever they go. foe: a function that gives whoever he fights, or a foe.
   * o: back, side, up (m from him), look (0 his feet's place .. 1 the other's), high (m, the height it looks at), fov; p, l: the same for the phones; flip: from his left
   */
  watch(M, A, foe, o = {}) {
    const F = A.g.fight, get = typeof foe === 'function' ? foe : () => foe; let dir = A.g.hero.facing, side = o.flip ? 1 : -1, seen = null, frame = -1, spot = null;
    const ray = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], l = Math.hypot(x, y, z) || 1, h = F.phys.cast(a[0], a[1], a[2], x / l, y / l, z / l, l); return h ? h.t / l : 1; };
    const lens = (k) => {
      const h = A.g.feet || A.g.hero.pos, f = get(); if (f) { const x = f.pos.x - h.x, z = f.pos.z - h.z; if (Math.hypot(x, z) > 0.4) dir = Math.atan2(x, z); seen = f.pos; }
      const far = seen ? Math.min(7, Math.hypot(seen.x - h.x, seen.z - h.z)) : 2, s = Math.sin(dir), c = Math.cos(dir), up = seen ? Math.max(-3, Math.min(4, seen.y - h.y)) : 0, wide = 1 + Math.max(0, far - 3) * 0.13;
      const at = [h.x + s * far * k.look, h.y + k.high + up * k.look, h.z + c * far * k.look], eye = (d) => [h.x - s * k.back * wide + c * k.side * d * wide, h.y + k.up, h.z - c * k.back * wide - s * k.side * d * wide], from = [h.x, h.y + 1.3, h.z];
      let e = eye(side), is = ray(from, e); if (is < 0.95) { const e2 = eye(-side), i2 = ray(from, e2); if (i2 > is + 0.1) { side = -side; e = e2; is = i2; } }
      // (a wall behind it: as near as it lets it)
      if (is < 1) { const q = Math.max(0.25, is - 0.08); e = e.map((v, i) => from[i] + (v - from[i]) * q); }
      return { pos: e, at };
    };
    const K = { back: 1.9, side: 2.9, up: 1.5, look: 0.5, high: 1.05, ...o }, P = { ...K, back: 2.6, side: 3, up: 1.9, look: 0.42, ...(o.p || {}) }, now = {};
    const hold = (k, n) => { const get2 = (f) => { if (!now[n] || now[n].f !== f) now[n] = { f, ...lens(k) }; return now[n]; }; return { pos: (f) => get2(f).pos, at: (f) => get2(f).at, fov: k.fov ?? (n === 'p' ? 62 : 52) }; };
    M.cam({ ...hold(K, 'd'), p: hold(P, 'p'), ...(o.l ? { l: hold({ ...K, ...o.l }, 'l') } : {}) });
  },
  /** whoever is the head or the boss of the fight, once he has seen him */
  chief: (A, name) => A.g.fight.foes.find((f) => f.alive && !f.gone && (name ? f.name.includes(name) : f.boss || f.warden)),
  /**
   * A boss in the act of his own blow. The page stands in the fight (`from` on the shot) or before a head of a district (o.head: his place, 'station-road/tsang').
   * o.name: part of his name; o.blow: the id of the blow, or a list; o.force: he is told to strike with it as soon as he stands before him (else it waits for his own); o.left, o.near, o.secs as for MS.blow; o.lens as for MS.watch
   */
  async boss(M, A, o = {}) {
    const F = A.g.fight; A._clear = true; if (o.him) MS.him(A, o.him); let who = null; MS.watch(M, A, () => MS.chief(A, o.name), o.lens);
    if (o.head) {
      // (counted as beaten once already, so that what is said before it is short; then spoken to, and all of it skipped)
      const [zone, id] = o.head.split('/'), won = A.one.visit.won.heads, m = A.mark(o.head), way = A.g.marks[o.head + '-in']; if (!won.includes(id)) won.push(id); A.clear(200); /* (and no word of that on the screen) */ { const log = document.querySelector('.mmo-log'); if (log) log.style.visibility = 'hidden'; }
      M.cam({ yaw: m.facing + Math.PI, pitch: -0.1 }); await A.go(way || m, M, { most: 60, still: 20 });
      const find = () => F.foes.find((f) => f.alive && Math.hypot(f.pos.x - m.at.x, f.pos.y - m.at.y, f.pos.z - m.at.z) < 3); if (!(await M.until(find, 5400))) { M.note('no ' + id + '. There are ' + F.foes.map((f) => f.name).join(', ')); return null; }
      A.g.put({ at: { x: m.at.x + Math.sin(m.facing) * 2.4, y: m.at.y + 0.05, z: m.at.z + Math.cos(m.facing) * 2.4 }, facing: m.facing + Math.PI }); await M.frames(20); let him = find();
      const held = () => { him = find() || him; return him.heldT > 0; }; for (let i = 0; i < 40 && held(); i++) { if (A.one.words.talking) document.querySelector('.talk-skip')?.click(); else await A.tap('interact', M, 3); await M.frames(10); }
      if (held()) M.note(id + ' does not begin'); await M.secs(1.2); MS.quiet(A); await M.until(() => !him.act, 600); M.note(him.name + ': ' + him.attacks.map((x) => x.id + ' ' + x.strike).join(', ')); if (o.hp) him.hp = him.maxHp * o.hp;
      // (o.wild: a head who comes from where he likes is not set out: he waits for him at his mark, and for his own blow)
      if (o.wild) { MS.quiet(A, false); A.g.put({ at: { ...m.at }, facing: m.facing }); MS.watch(M, A, find, o.lens); await M.secs(1); return MS.blow(M, A, { near: 6, ...o, id: o.blow }); }
      return MS.set(M, A, [him], { men: [[2.5, 0.15]], ...o, blow: o.blow ?? him.attacks[0].id });
    }
    if (!(await M.until(() => (who = MS.foes(A).find((f) => (o.name ? f.name.includes(o.name) : f.boss || f.warden))), 60 * 60))) { M.note('nobody to fight. There are ' + F.foes.map((f) => f.name + ' ' + f.st).join(', ')); return null; }
    A.hideClutter(); MS.watch(M, A, () => MS.chief(A, o.name), o.lens); await A.stand(M, { still: 15, most: o.most ?? 30 }); if (o.waits) await M.secs(o.waits);
    // (o.nigh: he does not wait for him, he goes up to him, so many metres off)
    if (o.nigh) { const h = A.g.hero.pos, d = Math.atan2(h.x - who.pos.x, h.z - who.pos.z); A.stay(null); A.g.put({ at: { x: who.pos.x + Math.sin(d) * o.nigh, y: who.pos.y + 0.05, z: who.pos.z + Math.cos(d) * o.nigh }, facing: d + Math.PI }); await M.frames(10); }
    if (o.tell !== undefined) { M.note(who.name + ': ' + who.attacks.map((a) => `${a.id} "${a.name}" ${a.strike}`).join('; ')); }
    if (o.force) { MS.quiet(A); await M.until(() => !who.act, 600); if (o.at) { const p = MS.by(A, o.at); who.stays(p); } MS.strike(A, who, o.blow, o.wind); }
    return MS.blow(M, A, { near: 9, ...o, id: o.blow });
  },
  /** that one strikes, with the blow of that id, and it lands in so many seconds (its own wind-up when left out) */
  strike(A, f, id, secs) { const F = A.g.fight, a = f.attacks.find((x) => x.id === id) ?? f.attacks[0]; f.hold(0); f.begin(a, F.time + (secs ?? a.wind)); return a; },
  /**
   * A gang of the streets, set out for a picture. id: the gang ('kitchen-line.tap'); band: which of its bands; place: where he stands (a mark or [x, y, z, degrees];
   * the gang's own post when left out), look: the way he faces (degrees); him: as MS.him takes it; men: [[ahead, left], ...] for each of them, in their order;
   * by: the kind that strikes (the first of it, or its number in the list), blow: the id of its blow, wind: s until it lands; left: s before it lands that the picture is taken (below 0: after it);
   * lens: as MS.beside takes it; act: [[s before the blow lands, fn], ...]
   */
  async gang(M, A, id, o = {}) {
    const F = A.g.fight; MS.quiet(A); A.calm(true); if (F.foes.length) { for (const d of F.dens.live.values()) if (d.in) F.dens.empty(d); A.clear(1e9); await M.secs(1.5); }
    if (o.him) MS.him(A, o.him);
    const zone = id.split('.')[0], has = (n) => { try { return A.mark(n); } catch { return null; } }, m = { ...(o.place ? A.mark(o.place) : has(zone + '/camp') ?? has(zone + '/stop') ?? has(zone + '/travel') ?? A.mark(zone + '/rise')) }; if (o.look !== undefined) m.facing = A.deg(o.look);
    M.cam({ yaw: m.facing, pitch: -0.15 }); await A.go(m, M, { most: 60, still: 20 });
    if (!(await M.until(() => F.dens.live.has(id), 400))) { M.note('no gang ' + id + ' but ' + [...F.dens.live.keys()].join(', ')); return null; }
    const d = F.dens.live.get(id);
    if (!o.place) { const at = d.den.mark ?? d.den.foes[0].at; await A.go({ at: { ...at }, facing: m.facing }, M, { most: 60, still: 20 }); }
    // (whoever else of the street would stand about in it)
    for (const [k, x] of F.dens.live) if (k !== id && x.in) F.dens.empty(x);
    // (the district itself counts which band is next)
    const jobs = A.one.visit.file.hero.live.get('jobs'); if (o.band !== undefined && jobs?.bands) jobs.bands[id] = o.band;
    const band = o.band === undefined ? d.den.foes : d.den.bands[o.band]; if (d.in) F.dens.empty(d); d.den.foes = band; F.dens.fill(d);
    let n = 0; if (!(await M.until(() => { if (!d.in && ++n % 30 === 0) F.dens.fill(d); return d.in && d.foes.length; }, 600))) { M.note('the gang does not come'); return null; }
    return MS.set(M, A, d.foes, o);
  },
  /** the same for foes who are there already */
  async set(M, A, foes, o = {}) {
    const F = A.g.fight, h = A.g.hero, spots = o.men ?? [[2.1, 0.1], [2.9, 1.7], [4.2, 0.4], [4.6, 2.4]], pos = { ...h.pos };
    const base = { pos, facing: o.look === undefined ? MS.open(A, pos, spots.slice(0, foes.length), o.lens) : A.deg(o.look) };
    // (one stroke into the air: his sword is in his hand)
    foes.forEach((f, i) => { f.wake(); f.hold(30); f.stays(MS.by(A, [9 + i, i - 1], base)); }); if (o.sword !== false) { await A.tap('attack', M, 4); await M.secs(0.6); h.teleport(base.pos, base.facing); }
    foes.forEach((f, i) => { const at = MS.by(A, spots[i % spots.length], base); f.stays(at); f.facing = Math.atan2(base.pos.x - at.x, base.pos.z - at.z); f.hold(30); });
    h.teleport(base.pos, base.facing); await M.secs(o.settle ?? 1.1);
    h.teleport(base.pos, base.facing); foes.forEach((f, i) => { const at = MS.by(A, spots[i % spots.length], base); if (Math.hypot(at.x - f.pos.x, at.z - f.pos.z) > 0.3) f.stays(at); });
    MS.beside(M, A, { facing: base.facing, ...(o.lens || {}) }); await A.stand(M, { still: 20, most: 40 });
    const who = typeof o.by === 'number' ? foes[o.by] : foes.find((f) => f.kind.id === o.by || f.name === o.by || f.kind.own === o.by) ?? foes[0];
    if (o.blow === null) return foes;
    const a = MS.strike(A, who, o.blow, o.wind), lands = who.act.tell.strikeAt; o.also?.forEach(([i, id, secs]) => MS.strike(A, foes[i], id, secs));
    const acts = [...(o.act || [])].sort((x, y) => y[0] - x[0]);
    const ok = await M.freezeWhen(() => { while (acts.length && F.time >= lands - acts[0][0]) acts.shift()[1](who); return F.time >= lands - (o.left ?? 0.08); }, 600);
    M.note(`${ok ? '' : 'TIMED OUT '}he looks ${Math.round(base.facing * 57.3)}; ${who.name}: ${a.name} (${a.id}); its blows: ${who.attacks.map((x) => x.id).join(' ')}; others: ${foes.filter((f) => f !== who).map((f) => f.name).join(', ')}`);
    return foes;
  },
  /** one of his own strokes: presses it and freezes in the middle of it. action: 'attack', 'heavy', 'rise' ...; o.t: s into the stroke */
  async stroke(M, A, action, o = {}) {
    const F = A.g.fight.fighter; if (o.before) await o.before(); if (o.hold) { A.press(action, true); await M.secs(o.hold); A.press(action, false); } else A.tap(action, M, 4);
    const ok = await M.freezeWhen(() => F.act && (!o.move || F.act.move.id === o.move) && F.act.t >= (o.t ?? F.act.move.wind), 240);
    M.note(ok ? 'his stroke: ' + F.act.move.id : 'no stroke'); return ok;
  },
  /** a point `far` m from pos along a facing and a pitch in degrees: for a lens given by its angles */
  along(pos, facing, pitch, far = 20) {
    const f = (facing * Math.PI) / 180, p = (pitch * Math.PI) / 180;
    return [pos[0] + Math.sin(f) * Math.cos(p) * far, pos[1] + Math.sin(p) * far, pos[2] + Math.cos(f) * Math.cos(p) * far];
  },
  /** degrees of a lens behind him as a hold */
  own(facing, o) {
    const of = ({ turn, pitch, zoom, rise, side, fov }) => ({ ...(turn === undefined ? {} : { yaw: facing + (turn * Math.PI) / 180 }), ...(pitch === undefined ? {} : { pitch: (pitch * Math.PI) / 180 }), ...Object.fromEntries(Object.entries({ zoom, rise, side, fov }).filter(([, v]) => v !== undefined)) });
    const hold = { yaw: facing, pitch: -0.1, ...of(o) };
    for (const v of ['p', 'l', 'd']) if (o[v]) hold[v] = of(o[v]);
    return hold;
  },
};
