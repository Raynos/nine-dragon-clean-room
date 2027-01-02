// The media adapter for Nine Dragon: the one file in tools/media that knows
// this game. shoot.mjs and trailer/shoot.mjs read its plain fields in node;
// the page gets it after runner.js.
//
// Conventions for shots.js, shots/*.js and clips.js:
//   - Coordinates are the city's metres: x east, z south, y up. The cube is
//     x and z -250..250, y 0..500; the start square's floor is y 250.
//   - A facing (a body's) in radians: he looks along (sin f, cos f), so 0 is
//     south (+z), PI/2 east, PI north. A.deg(d) turns degrees into radians.
//   - M.cam(hold) takes one of two shapes:
//       { yaw, pitch, zoom, fov, rise, side }  the game's own lens behind him,
//                                 held at that yaw (the way the LENS looks, as
//                                 a facing) and pitch (radians, up is plus);
//                                 zoom scales the boom, rise lifts the point
//                                 it looks at, fov replaces its own
//       { pos: [x,y,z], at: [x,y,z], fov, roll }  a fixed lens; pos and at may
//                                 be functions of the frame for moves
//     Either may carry per-view overrides under p, l and d (runner.js, M.lens).
//     fov is the vertical one, in degrees. The game's own is 52 on a wide
//     screen and up to 74 on an upright one; a fixed lens without fov gets
//     60 upright and 45 across.
//   - The query is `city=city`: straight into the city, without the title.
//     `mute=1` keeps it silent. Neither changes play. `clock=` is another hour;
//     the live game always has its evening, 18.64, so leave `hour` out unless
//     the caption says so.
//   - Upright and across the page believes that it is on a phone (init.js,
//     touch: 'small'): the phone's own HUD, looks and lamps.
//   - The city comes in round him and round the lens. A.go(), A.stand() and
//     the runner's last step (afterSetup) wait until all of it stands.
window.MEDIA_ADAPTER = {
  // ======================================================== node side (data)

  query(item) {
    if (item && item.titleCard) return '';
    const q = ['city=city', 'mute=1'];
    if (item && item.hour !== undefined) q.push('clock=' + item.hour);
    if (item && item.from) q.push('stories=all', 'from=' + item.from + (item.stand ? '&stand=' + item.stand.join(',') : ''));
    return q.join('&');
  },

  views: { p: [402, 874, 2], l: [874, 402, 2], d: [1440, 900, 1] },

  // small: a phone only where the window is one, so desktop keeps the desktop's looks.
  // session: the phone's note before the game ("Play anyway") counts as read
  // databases: where the save lies a second time; else a story step's save goes on in the next page
  init: { touch: 'small', databases: ['both-hands'], session: { 'nine-dragon anyway': 'yes' } },

  // one load for portrait and landscape: both are the phone's page. Desktop is another page (reframes)
  sameStage: { frames: 12 },
  reframes: (from, to) => (from === 'd') === (to === 'd'),

  // never: the city, its shaders and its people come in by the wall clock
  fastPump: false,

  // (moving lenses, steered walks and staged fights, for clips.js and trailer/shots.js)
  inject: [{ file: 'tools/media/trailer/stage.js' }],

  // ====================================================== page side (verbs)

  get one() { return window.one; },
  get g() { return window.one && window.one.game; },
  get city() { return window.__city; },

  // (the hour goes in by the address, the weather is dry unless an item asks for rain)
  defaults: { weather: 'dry' },

  ready(item) {
    const root = document.documentElement;
    if (item && item.titleCard) return !!document.querySelector('.titled');
    return !!(window.one && window.one.game && !window.one.veiled && root.dataset.shown === 'yes' && window.__city && !document.body.classList.contains('loading'));
  },

  _view: 'p',
  _calm: true,
  _god: true,
  _hold: null,
  _stay: null,
  _clock: null,
  _timers: [],

  deg: (d) => (d * Math.PI) / 180,
  /** the facing from (x, z) to (tx, tz) */
  toward: (x, z, tx, tz) => Math.atan2(tx - x, tz - z),

  async freshStart(item, view, M) {
    this._calm = item.calm !== false;
    this._god = item.god !== false;
    this._hold = null; this._stay = null; this._clear = false;
    if (!this.g && item.titleCard) return; // (the first page: no game stands behind it yet)
    this.patch();
    this.bare(item.hud === false);
    this.g.fight.dens.quiet = this._calm ? () => true : null;
    this.hideClutter();
  },

  /** the game's own handles, patched from the page once per load */
  patch() {
    const A = this, g = this.g;
    if (g.__media) return;
    g.__media = true;
    // what is never in a picture: the frame counter, the line about the rough version, the browser's own pointer
    const s = document.createElement('style');
    s.textContent = '#fps,#rough{display:none!important}'
      + 'body.media-bare *{visibility:hidden!important}body.media-bare #gl{visibility:visible!important}';
    document.head.append(s);
    // the lens: the game works its own out, with walls, fights and falls; a hold is laid over the result
    const cam = g.cam, update = cam.update.bind(cam);
    cam.update = (...a) => {
      const h = A._hold;
      if (!h) return update(...a);
      if (h.pos) {
        update(...a);
        const f = window.__media.frame, pos = typeof h.pos === 'function' ? h.pos(f) : h.pos, at = typeof h.at === 'function' ? h.at(f) : h.at;
        const dx = at[0] - pos[0], dy = at[1] - pos[1], dz = at[2] - pos[2];
        cam.eye.x = pos[0]; cam.eye.y = pos[1]; cam.eye.z = pos[2];
        cam.look.yaw = Math.atan2(-dx, -dz); cam.look.pitch = Math.atan2(dy, Math.hypot(dx, dz));
        cam.roll = typeof h.roll === 'function' ? h.roll(f) : h.roll || 0;
        cam.fov = (typeof h.fov === 'function' ? h.fov(f) : h.fov) ?? (A._view === 'p' ? 60 : 45);
        cam.near = h.near ?? 0.1;
        return undefined;
      }
      if (h.yaw !== undefined) cam.yaw = (typeof h.yaw === 'function' ? h.yaw(window.__media.frame) : h.yaw) + Math.PI;
      if (h.pitch !== undefined) cam.pitch = typeof h.pitch === 'function' ? h.pitch(window.__media.frame) : h.pitch;
      const was = { ...cam.shot };
      if (h.zoom !== undefined) cam.shot.boom *= typeof h.zoom === 'function' ? h.zoom(window.__media.frame) : h.zoom;
      if (h.rise !== undefined) cam.shot.rise += h.rise;
      if (h.side !== undefined) cam.shot.side += h.side;
      update(...a);
      Object.assign(cam.shot, was);
      if (h.fov !== undefined) cam.fov = typeof h.fov === 'function' ? h.fov(window.__media.frame) : h.fov;
      return undefined;
    };
    // (the game leaves him out only when the lens stands in him; a hold may too: hero: false)
    const own = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(cam), 'heroShown').get;
    Object.defineProperty(cam, 'heroShown', { configurable: true, get() { return !(A._hold && A._hold.hero === false) && own.call(cam); } });
    // the rings on what his hook would catch belong to the HUD: gone with it, and under a fixed lens
    const sight = g.sight, sees = sight.update.bind(sight);
    sight.update = (...a) => { const r = sees(...a); if (document.body.classList.contains('media-bare') || (A._hold && A._hold.pos && !A._hold.rings)) sight.group.visible = false; return r; };
    // nobody of the street stands between the lens and him, for a picture that asks for it (_clear)
    let shade = [], load = [], shadeAt = -1e9; const shades = () => { const f = window.__media.frame; if (Math.abs(f - shadeAt) > 60) { shadeAt = f; shade = []; load = []; g.scene.traverse((o) => { if (o.name === 'floor shade' && o.geometry?.attributes?.iAt?.data) shade.push(o); if (o.name === 'things' && o.isGroup) load.push(...o.children.filter((m) => m.geometry?.attributes?.iAt?.data)); }); } return shade; };
    const clears = () => {
      const c = g.camera.position, h = g.hero.pos, dx = h.x - c.x, dz = h.z - c.z, d = Math.hypot(dx, dz); if (d < 1) return;
      const gone = [];
      for (const o of g.scene.children) if (o.isGroup) for (const b of o.children) if (b.isGroup && b.visible && Math.abs(b.position.y - h.y) < 1.5) {
        const x = b.position.x - c.x, z = b.position.z - c.z, along = (x * dx + z * dz) / d, off = Math.abs(x * dz - z * dx) / d;
        if (along > -0.5 && along < d - 0.1 && off < 0.75) { b.visible = false; gone.push(b.position); }
      }
      // (and their shadow on the floor goes with them, or two dark feet stand there alone)
      if (gone.length) for (const m of shades()) { const buf = m.geometry.attributes.iAt.data, a = buf.array; for (let i = 0; i < m.geometry.instanceCount * 8; i += 8) if (gone.some((p) => Math.abs(p.y - a[i + 1]) < 1 && Math.hypot(p.x - a[i], p.z - a[i + 2]) < 0.6)) a[i + 3] = 0; buf.needsUpdate = true; }
      // (so does what they carry: a sack or an umbrella hangs in the air otherwise. 20 numbers each, the last four where its bearer's feet are)
      if (gone.length) for (const m of load) { const buf = m.geometry.attributes.iAt.data, a = buf.array; let n = 0; for (let i = 0; i < m.geometry.instanceCount * 20; i += 20) if (gone.some((p) => Math.abs(p.y - a[i + 17]) < 1 && Math.hypot(p.x - a[i + 16], p.z - a[i + 18]) < 0.6)) { a.fill(0, i, i + 12); n++; } if (n) buf.needsUpdate = true; }
    };
    // the rings and shafts of light over lookouts and hidden things lead the player: without the HUD they are gone too
    const lights = (o) => o.isGroup && o.children.length === 3 && o.children.every((m) => m.isInstancedMesh && m.renderOrder === 4);
    // an open city seen from outside is longer than the lens reaches (900 m): a hold may say how far
    const draw = g.draw.bind(g);
    g.draw = (...a) => { const bare = document.body.classList.contains('media-bare'); for (const o of g.scene.children) if (lights(o)) o.visible = !bare; if (A._clear) clears(); const c = g.camera, far = (A._hold && A._hold.far) || 900; if (c.far !== far) { c.far = far; c.updateProjectionMatrix(); } return draw(...a); };
  },

  /** no HUD at all: the city's canvas alone. A.bare(false) puts it back */
  bare(on = true) { document.body.classList.toggle('media-bare', on); },

  /** p and l are the phone's page, d the desktop's: that is settled when the page loads. Here only the size changes */
  layout(view) { this._view = view; window.dispatchEvent(new Event('resize')); },
  /** the page follows its window by itself. `holds` on a shot: its moment stands still meanwhile (a blow in the air is over 0.2 s later), as the frames of the new layout take no time */
  reframe(view, M) {
    const H = window.__media; if (!(M && M.cur && M.cur.holds)) return;
    H.t0 = H.now() - H.frame * 0.001; H.step = 0.001;
  },

  // ----------------------------------------------------------- weather
  /** 'dry', or 'rain': the game's own shower, as long as the picture needs it */
  async weather(kind) {
    this._rain = kind === 'rain';
  },
  rain(on = true) {
    if (on === !!this._rains) return;
    this._rains = this._rain = on;
    // (as src/zone/city/shower.ts turns it; all at once, for a picture can't wait the 20 s it takes in play)
    this.city.dress.air.storm.turn(on ? { rain: 1.35, wind: 4.5, from: 0.6 } : { rain: 0, wind: 1.5, from: 0.6 }, true);
  },

  // ----------------------------------------------------------- camera
  camera(hold, snap) { this._hold = hold; if (snap && this.g) this.g.cam.cut(); },
  cameraFree() { this._hold = null; },

  /** the lens and he, as they stand in this frame: for whoever wants the same view from another renderer (shoot.mjs, MEDIA_CAMERAS) */
  cameraNow() {
    const g = this.g, c = g && g.camera, n = (v) => Math.round(v * 1e5) / 1e5, xyz = (v) => ({ x: n(v.x), y: n(v.y), z: n(v.z) }), item = window.MEDIA.cur || {}, at = this._hold && this._hold.at;
    if (!c) return null;
    const e = c.matrixWorld.elements;
    return { position: { x: n(e[12]), y: n(e[13]), z: n(e[14]) }, quaternion: { ...xyz(c.quaternion), w: n(c.quaternion.w) }, ...(at && at.x !== undefined ? { target: xyz(at) } : {}),
      fovVertical: n(c.fov), aspect: n(c.aspect), near: c.near, far: c.far, projection: c.projectionMatrix.elements.map(n), ...(c.view && c.view.enabled ? { offset: { ...c.view } } : {}),
      hour: Number(new URLSearchParams(location.search).get('clock') ?? 18.64), weather: this._rain ? 'rain' : item.weather || this.defaults.weather, hero: { ...xyz(g.hero.pos), facing: n(g.hero.facing) } };
  },

  pre() {
    const g = this.g;
    if (!g || !g.__media) return;
    if (this._god) { const f = g.fight.fighter; if (f.hp < f.maxHp) f.hp = f.maxHp; }
    // he hangs in the air, or stands where a picture wants him, whatever pushes
    if (this._stay) { const { x, y, z, facing } = this._stay, h = g.hero; if (Math.hypot(h.pos.x - x, h.pos.y - y, h.pos.z - z) > 0.02) h.teleport({ x, y, z }, facing); if (h.vel) { h.vel.x = 0; h.vel.y = 0; h.vel.z = 0; } }
    // the HUD's own timers, once the fixed clock runs (clock())
    const now = window.__media.now(), T = this._timers;
    for (let i = 0; i < T.length; i++) if (T[i].due <= now) { const [t] = T.splice(i--, 1); try { t.fn(...t.args); } catch (e) { /* its element is gone */ } }
  },

  god(on = true) { this._god = on; },
  /** gangs let him be (the default), or not */
  calm(on = true) { this._calm = on; this.g.fight.dens.quiet = on ? () => true : null; },

  // ----------------------------------------------------------- places
  /** the names of the city's places: 'the-well/stop', 'dragon-gate/start' and so on */
  marks(district = '') { return Object.keys(this.g.marks).filter((k) => k.startsWith(district)); },
  /** a place by name, or { at: {x,y,z}, facing } from [x, y, z, facing in degrees] */
  mark(to) {
    if (Array.isArray(to)) return { at: { x: to[0], y: to[1], z: to[2] }, facing: this.deg(to[3] || 0) };
    const m = typeof to === 'string' ? this.g.marks[to] : to;
    if (!m) throw new Error('no place called ' + to + '. There are ' + this.marks(String(to).split('/')[0] + '/').join(', '));
    return m;
  },
  /**
   * Put him there and wait until the city round him stands. `to`: a name,
   * [x, y, z, degrees] or a mark. o.flies: he hangs there in the air.
   */
  async go(to, M, o = {}) {
    const m = this.mark(to), g = this.g, { ground, dress } = this.city;
    this._stay = null;
    await ground.round(m.at); await dress.round(m.at);
    if (g.hero.flies) g.hero.fly(false);
    g.put(m);
    if (o.flies) g.hero.fly(true);
    if (o.flies || o.stays) this._stay = { ...m.at, facing: m.facing };
    await this.stand(M, o);
    return m;
  },
  /** what is not there yet, round him and round the lens. Empty: all stands */
  lacks() {
    const { dress, ground } = this.city, { shaders } = this.one.screen, c = this.g.camera.position, h = this.g.hero.pos, out = [];
    const far = (p, { min, max }) => Math.hypot(Math.max(min.x - p.x, 0, p.x - max.x), Math.max(min.y - p.y, 0, p.y - max.y), Math.max(min.z - p.z, 0, p.z - max.z));
    for (const card of dress.cards) {
      const is = dress.all.get(card.id);
      // (on a phone the city holds some back for want of memory: those never come, and that is how it looks there)
      if (is === 'broken' || (dress.away && dress.away.has(card.id))) continue;
      if ((far(c, card.box) < 82 || far(h, card.box) < 25) && (!is || is === 'comes' || is.entering)) out.push(card.id);
    }
    if (dress.busy) out.push('a district');
    if (ground.far.counts && ground.far.counts.missing) out.push('far cells');
    if (shaders.here < shaders.asked) out.push('shaders ' + (shaders.asked - shaders.here));
    if (!dress.air.light.still) out.push('lamps');
    return out;
  },
  /** frames go by until everything has stood for a second and nothing new was asked for; o.most in wall-clock seconds */
  async stand(M, o = {}) {
    const by = performance.now() + (o.most ?? 90) * 1000, S = this.one.screen.shaders; let still = 0, asked = -1, why = [], lit = 0;
    while (still < (o.still ?? 45) && performance.now() < by) {
      await M.frames(1);
      why = this.lacks();
      // (where a lamp of the place always moves they are never still: once nothing else is missing, 4 s of them are enough)
      if (why.length === 1 && why[0] === 'lamps') { if (++lit > 240) why = []; } else if (why.length) lit = 0;
      if (S.asked !== asked) { asked = S.asked; still = 0; } else still = why.length ? 0 : still + 1;
    }
    if (still < (o.still ?? 45)) M.note('not all of it stood: ' + why.join(', '));
    // the sun's shade and the eye once more, now that all of it is there
    if (this.g.view && this.g.view.anew) this.g.view.anew();
    await M.frames(20);
  },
  /** he hangs in the air there, or lets go again (null) */
  stay(to) { this._stay = to ? { ...this.mark(to).at, facing: this.mark(to).facing } : null; },

  /** no fighters near him: taken away, not beaten */
  clear(r = 60) { const g = this.g, h = g.hero.pos; for (const f of [...g.fight.foes]) if (Math.hypot(f.pos.x - h.x, f.pos.y - h.y, f.pos.z - h.z) < r) g.fight.remove(f); },

  // ----------------------------------------------------------- hands
  /** keys as the player has them: 'attack', 'heavy', 'dodge', 'jump', 'hook', 'fly' ... (src/core/input.ts, Action) */
  press(action, on = true) { this.one.input.set(action, on); },
  async tap(action, M, frames = 4) { this.press(action, true); await M.frames(frames); this.press(action, false); await M.frames(1); },

  hideClutter() {
    const box = document.querySelector('.hint-box'); if (box) box.hidden = true;
  },

  /**
   * The clock the page reads (performance.now, and delays of setTimeout) goes with the frames from here on, so that a clip stepped
   * slowly keeps the HUD's fades and everything else in step. Until then it is the wall's, for what is fetched and made
   */
  clock() {
    if (this._clock) return;
    const H = window.__media, real = performance.now.bind(performance), t0 = real(), f0 = H.now(), ST = window.setTimeout.bind(window), CT = window.clearTimeout.bind(window), A = this;
    this._clock = { real };
    performance.now = () => t0 + H.now() - f0;
    let id = 1e6;
    window.setTimeout = (fn, ms, ...args) => {
      // (short waits belong to whatever is being fetched or made beside the pictures; and the browser's own frame cap waits for a frame that would wait for it)
      if (typeof fn !== 'function' || !(ms > 120) || H.frozen || (window.__agentFpsCap && /\braf\(flush\)/.test(Function.prototype.toString.call(fn)))) return ST(fn, ms, ...args);
      A._timers.push({ id: ++id, due: H.now() + ms, fn, args }); return id;
    };
    window.clearTimeout = (n) => { const i = A._timers.findIndex((t) => t.id === n); if (i >= 0) A._timers.splice(i, 1); else CT(n); };
  },

  /** the runner's last step before it freezes: the city stands where the lens looks, and the rain falls if it was asked for */
  async afterSetup(item, view, M) {
    if (!this.g) return; // (the first page)
    if (window.__media.frozen) { this.hideClutter(); return; }
    this.rain(!!this._rain || item.weather === 'rain');
    await this.stand(M, { still: item.still ?? 30, most: item.most });
    if (this._rain) await M.secs(2);
    if (item.clip) this.clock();
    this.hideClutter();
    this.bare(item.hud === false);
  },

  // ----------------------------------------------------------- numbers beside a picture
  /**
   * What this view costs, right after its picture, with the lens held: draws and triangles of one picture, ms this page needs for one
   * (`page`), and ms from its beginning until the graphics chip is done with it (`whole`); middle and slowest twentieth of n pictures.
   * `flow`: ms a picture when they follow each other without waiting. The frame pump is frozen meanwhile
   */
  async measure(n = 60) {
    const { one } = this, R = one.screen.renderer, B = R.backend, real = (this._clock && this._clock.real) || performance.now.bind(performance), done = () => B.device.queue.onSubmittedWorkDone();
    const q = (l, k) => { const s = [...l].sort((a, b) => a - b); return +s[Math.min(s.length - 1, Math.floor(s.length * k))].toFixed(2); };
    const step = () => { this.pre(); if (R._animation && R._animation.nodes) R._animation.nodes.nodeFrame.update(); one.frame(1 / 60); };
    const page = [], whole = [], draws = [], triangles = [];
    for (let i = 0; i < 10; i++) step();
    await done();
    for (let i = 0; i < n; i++) {
      const t = real(); step(); page.push(real() - t); draws.push(one.draws.calls); triangles.push(one.draws.triangles); await done(); whole.push(real() - t);
    }
    const t = real(); for (let i = 0; i < n; i++) step(); await done(); const flow = +((real() - t) / n).toFixed(2);
    const size = R.getDrawingBufferSize(new one.THREE.Vector2());
    return { draws: q(draws, 0.5), triangles: q(triangles, 0.5), page: q(page, 0.5), pageSlow: q(page, 0.95), whole: q(whole, 0.5), wholeSlow: q(whole, 0.95), flow, pixels: `${size.x}x${size.y}` };
  },

  // ============================================================== trailer
  trailer: {
    canvas() { return document.getElementById('gl'); },
    hud(on) { window.MEDIA_ADAPTER.bare(!on); },
    reset() { const A = window.MEDIA_ADAPTER; if (A.g) { A.cameraFree(); A._stay = null; } },
    // the card at the end: the game's name in the letters of its own title, over Dragon Gate Square as the title screen has it
    cards: {
      title: {
        html: '<div class="nd-card"><div class="nd-name">Nine Dragon</div><div class="nd-han">九龍</div></div>',
        css: 'body.media-bare .tcard,body.media-bare .tcard *{visibility:visible!important}.tcard{align-items:flex-start;justify-content:flex-end;background:linear-gradient(75deg,#05070ad0,#05070a70 34%,#05070a00 62%)}'
          + '.nd-card{margin:0 0 6vh 5.2vw}.nd-name{padding:0 0 .16em;font:900 150px/1.04 "Nine Dragon Title","Songti TC",Georgia,serif;letter-spacing:0;color:#f0c878;background:linear-gradient(#fff3d6 18%,#f0c878 58%,#b9782f);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 5px 16px #000c);transform-origin:0 100%;animation:nd-in .42s cubic-bezier(.16,1.1,.3,1) both}'
          + '.nd-han{font:700 76px/1.1 "Nine Dragon Kai","Songti TC",serif;letter-spacing:.32em;color:#e8432c;margin:-6px 0 0 8px;text-shadow:0 3px 14px #000b;animation:nd-fade .7s .42s both}'
          + '@keyframes nd-in{0%{transform:scale(1.22);opacity:0}30%{opacity:1}100%{transform:scale(1);opacity:1}}@keyframes nd-fade{0%{opacity:0;transform:translateX(-18px)}100%{opacity:1;transform:none}}',
        async scene(M, A) {
          await Promise.all([document.fonts.load('900 150px "Nine Dragon Title"', 'Nine Dragon'), document.fonts.load('700 76px "Nine Dragon Kai"', '九龍')]).catch(() => null);
          const S = window.STAGE; await A.go([10, 256.5, 132, 202], M, { most: 75, stays: true }); A.clear(90); S.quiet();
          const lens = S.move(M, [{ pos: [14.9, 261.1, 143.6], at: [3.2, 258, 124], fov: 52 }, { pos: [13.6, 260.6, 141], at: [3, 258, 124], fov: 52 }], 9); await M.secs(1); lens.go();
        },
      },
    },
  },
};
