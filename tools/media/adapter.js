// The media adapter for Nine Dragon Stack: the one file in tools/media that
// knows this game. shoot.mjs and trailer/shoot.mjs read its plain fields in
// node; the page gets it after runner.js.
//
// Conventions for shots.js and clips.js:
//   - Coordinates are game metres (src/core/constants.ts): the zone is the cube
//     x, z in -250..250 (x west to east, z north to south), y up from the black
//     water. Nine street levels stack inside it; level L's floor is at
//     floorY(L) = 6 + (L - 1) * 54. Level 5 (Taiping Ward) is street level and
//     the start; 1 is the Sump, 9 the Crown. The Dragon's Throat is the great
//     well in the middle (0, 0), r 40.
//   - Places: A.at('square') gives a named place's { level, x, y, z } from
//     src/game/data/places.ts (through the built level's landmark when it has one).
//   - Yaw: a body facing (dx, dz) has facing atan2(dx, dz). The camera rig's yaw
//     looks along (-sin yaw, -cos yaw), so the camera behind a body facing f has
//     yaw f + PI. MS.ang(x, z, tx, tz) in shots.js gives the facing.
//   - M.cam(hold) takes one of two shapes:
//       { yaw, pitch, zoom, fov }          the game's own third-person rig, held
//                                          at that camera yaw and pitch (radians);
//                                          zoom scales the boom (1 is the game's);
//                                          fov (degrees) replaces the rig's own
//       { pos: [x,y,z], at: [x,y,z], fov } a fixed lens through the game's own
//                                          screenshot camera (__dbg.look); pos and
//                                          at may be functions of the frame
//   - The query is `notitle`: the game's own "no title card" switch
//     (src/ui/title.ts). It does not change play.
//   - Timers: the game runs a few things on setTimeout (the dungeon's six seconds
//     after a boss falls, level streaming's yields, toasts and the area banner).
//     patch() moves every game timer with a delay onto the fixed clock, so they
//     run in step with stepped frames. Timers the media tools set stay real.
window.MEDIA_ADAPTER = {
  // ======================================================== node side (data)

  query(item, view) {
    if (item && item.titleCard) return '';
    return 'notitle';
  },

  views: { p: [402, 874, 2], l: [874, 402, 2], d: [1440, 900, 1] },

  // the frame loop reads requestAnimationFrame's timestamp; the title and a few
  // guards read performance.now(), so that follows the fixed clock too
  init: { touch: true, virtualNow: true },

  // staging frames pumped back to back (the kit README, "Faster takes"):
  // checked 2026-12-05 on 34 stills from every section, three views, against
  // two plain runs and the library; staging 7.3 s to 1.4 s a take. The worst
  // fast takes are the same picture by eye, or closer to the library than the
  // plain ones: features/dragon-line-ride comes out mid-fade at the display's
  // pace under a 30 fps cap and bright like the library under fast staging.
  // features/ghost-procession sets fastPump: false; its ghosts arrive
  // differently run to run at either pace, so its staging wants a fix.
  fastPump: true,

  inject: [],

  // ====================================================== page side (verbs)

  get g() { return window.__dbg && window.__dbg.game; },
  get dbg() { return window.__dbg; },

  defaults: { weather: 'drizzle' },

  ready(item) {
    const d = window.__dbg;
    if (item && item.titleCard) return !!document.querySelector('#boot.live') && !!d && !!d.game && d.game.ready;
    if (!d || !d.game || !d.game.ready || !d.game.build) return false;
    return true;
  },

  _view: 'p',
  _god: false,
  _shake: false,
  _natural: false,
  _stick: null,
  _fov: null,

  async freshStart(item, view, M) {
    const g = this.g;
    this._shake = !!item.shake;
    this._natural = !!item.natural;
    this._god = false;
    this._stick = null;
    this._fov = null;
    this.patch();
    g.pipe.adapt = () => {};
    this.natural(this._natural);
    if (!item.titleCard) {
      g.menus.close();
      if (g.dialogue.active) this.quiet();
    }
    await M.frames(10);
    this.hideClutter();
  },

  /** the game's own handles, patched from the page once per load */
  patch() {
    const g = this.g;
    if (g.__media) return;
    g.__media = true;
    const A = this, H = window.__media;
    // god mode: the blow lands (number, flinch, red edge) but health never falls below 85%
    const dmg = g.rpg.damagePlayer.bind(g.rpg);
    g.rpg.damagePlayer = (amount) => {
      if (!A._god) return dmg(amount);
      const r = dmg(Math.min(amount, Math.max(0, g.rpg.state.hp - 1)));
      const max = g.rpg.stats().maxHp;
      g.rpg.state.hp = Math.max(g.rpg.state.hp, max * 0.85);
      return { hp: g.rpg.state.hp, dead: false };
    };
    // a cleared street stays clear: the spawn zones are kept aside unless an item asks for them
    const en = g.enemies, setLevel = en.setLevel.bind(en);
    en.setLevel = (level) => { setLevel(level); en._mediaZones = en.zones; if (!A._natural) en.zones = []; };
    en._mediaZones = en.zones;
    // no shake unless an item keeps it
    const cu = g.cam.update.bind(g.cam);
    // a rig hold may set its own field of view (the rig picks 52 wide, 74 in portrait)
    g.cam.update = (...a) => {
      if (!A._shake) g.cam.trauma = 0;
      const r = cu(...a);
      if (A._fov && !(A.dbg && A.dbg.free)) { const k = g.cam.cam; if (k.fov !== A._fov) { k.fov = A._fov; k.updateProjectionMatrix(); } }
      return r;
    };
    // the desktop view: the HUD reads the pointer and the last device used
    const hud = g.hud, al = hud.applyLayout.bind(hud);
    hud.applyLayout = () => {
      if (A._view !== 'd') { g.input.device = 'touch'; return al(); }
      g.input.device = 'desktop';
      if (hud.layout !== 'desktop') { hud.layout = 'desktop'; hud.root.className = 'desktop' + (g.player && g.player.drawn === 'ranged' ? ' ranged' : ''); }
    };
    // game timers with a delay run on the fixed clock (frames), so they stay in step with
    // stepped clips; zero-delay yields and the media tools' own timers stay on the wall clock
    const realSet = window.setTimeout.bind(window), realClear = window.clearTimeout.bind(window);
    const timers = (A._timers = new Map());
    let nextId = 1e9;
    window.setTimeout = function (fn, ms, ...args) {
      if (!(ms > 0) || typeof fn !== 'function' || !/\/assets\//.test(new Error().stack || '')) return realSet(fn, ms, ...args);
      const id = nextId++;
      timers.set(id, { at: H.frame + Math.max(1, Math.round(ms / (1000 / 60))), fn, args });
      return id;
    };
    window.clearTimeout = (id) => { if (timers.has(id)) timers.delete(id); else realClear(id); };
  },

  /** run due game timers; called before every frame */
  pre(frame) {
    const g = this.g;
    if (!g) return;
    if (this._timers && this._timers.size) {
      for (const [id, t] of [...this._timers]) {
        if (t.at > frame) continue;
        this._timers.delete(id);
        try { t.fn(...t.args); } catch (e) { console.error(e); }
      }
    }
    if (this._god) {
      const max = g.rpg.stats().maxHp;
      if (g.rpg.state.hp < max * 0.85) g.rpg.state.hp = max * 0.85;
    }
    if (this._stick) g.input.setTouchMove(this._stick.x ?? 0, this._stick.y ?? 0, true);
  },

  /** p portrait touch, l landscape touch, d desktop mouse */
  layout(view) {
    this._view = view;
    const g = this.g;
    if (!g) return;
    this.patch();
    g.input.device = view === 'd' ? 'desktop' : 'touch';
    g.hud.layout = '';
    g.hud.resize();
  },

  /** natural street and place spawns on (a living level) or off (a staged one) */
  natural(on) {
    const en = this.g.enemies;
    this._natural = on;
    en.zones = on ? (en._mediaZones || en.zones) : [];
    this.g.happenings.idle = on ? 150 : 1e9;
  },

  /**
   * The sky: blue hour always (src/world/theme.ts); what changes is the rain.
   * dry, drizzle (the default), downpour, typhoon. Held for the item.
   */
  async weather(kind) {
    const w = this.g.weather;
    const RAIN = { dry: 0.06, drizzle: 0.5, downpour: 1, typhoon: 1.35 };
    w.kind = kind === 'typhoon' ? 'downpour' : kind;
    w.timer = 1e9;
    if (kind === 'typhoon') w.force('typhoon', 1e9); else { w.forced = null; w.forcedT = 0; }
    const lv = this.g.level, depth = lv === 1 ? 0.35 : lv === 2 ? 0.6 : 1;
    w.rain = RAIN[kind] * depth;
    w.wet = kind === 'dry' ? 0.55 : 1;
    w.storm = kind === 'typhoon' ? 1 : 0;
    this._weather = kind;
  },
  async settle() { await window.MEDIA.frames(6); },

  camera(hold, snap) {
    const g = this.g, d = this.dbg;
    if (hold.pos) {
      const f = window.__media.frame;
      const pos = typeof hold.pos === 'function' ? hold.pos(f) : hold.pos;
      const at = typeof hold.at === 'function' ? hold.at(f) : hold.at;
      d.look(pos[0], pos[1], pos[2], at[0], at[1], at[2], hold.fov ?? (this._view === 'p' ? 72 : 55));
    } else {
      d.free = null;
      this._fov = hold.fov ?? null;
      const c = g.cam;
      if (hold.yaw !== undefined) c.yaw = hold.yaw;
      if (hold.pitch !== undefined) c.pitch = hold.pitch;
      if (hold.zoom !== undefined) { c.zoom = hold.zoom; if (snap) c.zoomS = hold.zoom; }
      c.idleLook = 0;
      if (snap) c.dist = c.wantDist || c.dist;
    }
  },
  cameraFree() {
    const g = this.g;
    this._fov = null;
    if (this.dbg) this.dbg.free = null;
    if (g) g.cam.zoom = 1;
  },

  god(on = true) { this._god = on; },

  // ----------------------------------------------------------- places

  floorY(level) { return 6 + (level - 1) * 54; },
  /** a named place: { level, x, y, z } (y is the floor, or the landmark's height) */
  at(id) {
    const g = this.g;
    const p = g.world.placePos && g.world.placePos(id);
    const lv = g.world.placeLevel(id);
    if (p) return { level: lv, x: p.x, y: p.y, z: p.z };
    throw new Error('no place ' + id);
  },
  /** the ground under (x, z), searching down 60 m from y */
  ground(x, z, from) {
    return this.g.groundY(x, z, from);
  },
  /**
   * The hero on level `level` at (x, z) facing `yaw`, on the ground below
   * floor + (o.dy ?? 0) + 2.5. Builds the level first, as a warp does.
   */
  async go(level, x, z, yaw = 0, o = {}) {
    const g = this.g, M = window.MEDIA;
    const base = this.floorY(level) + (o.dy ?? 0);
    if (g.player.mount) g.player.mount = null;
    if (g.player.st === 'busy' || g.player.st === 'dead') g.player.st = 'move';
    await g.warp(level, x, base + 0.4, z, yaw);
    const gy = o.y ?? this.ground(x, z, base + (o.from ?? 2.5));
    g.player.teleport(x, gy + 0.05, z, yaw);
    g.player.vel.set(0, 0, 0);
    g.player.facing = yaw;
    g.cam.yaw = yaw + Math.PI;
    if (!this._natural) this.g.enemies.zones = [];
    await M.frames(2);
    return gy;
  },
  /** the hero at a named place, offset (dx, dz), facing yaw */
  async goTo(id, dx = 0, dz = 0, yaw = 0, o = {}) {
    const p = this.at(id);
    return this.go(p.level, p.x + dx, p.z + dz, yaw, { dy: p.y - this.floorY(p.level), ...o });
  },

  /** one enemy of type `kind` at (x, z) on the hero's level; o: level, elite, rare, engaged, yaw, y */
  spawn(kind, x, z, o = {}) {
    const g = this.g;
    const spec = g.rpg.rollEnemy(kind, o.level, { elite: o.elite, forceRare: o.rare });
    const y = o.y ?? this.ground(x, z, (o.from ?? g.player.pos.y + 3));
    const e = g.enemies.spawn(spec, x, y + 0.05, z, 'quest');
    e.leash = 60;
    e.aggro = o.engaged ?? true;
    e.facing = o.yaw ?? Math.atan2(g.player.pos.x - x, g.player.pos.z - z);
    return e;
  },

  clear() {
    const g = this.g;
    g.enemies.clear();
    g.shots.clear && g.shots.clear();
    if (g.dungeons.fight) { g.dungeons.fight = null; g.cam.focus = null; g.musicLock = false; }
  },

  openPanel(name, arg) { this.g.menus.open(name, arg); },
  closePanels() { this.g.menus.close(); },

  /** end any conversation */
  quiet() {
    const dl = this.g.dialogue;
    try { if (dl.active) dl.leave(); } catch (e) { /* not talking */ }
  },

  hideClutter() {
    const g = this.g, h = g.hud;
    h.toasts.innerHTML = '';
    h.feedEl.innerHTML = '';
    h.bannerEl.classList.remove('go');
    h.layer.classList.remove('bn');
    for (const el of h.root.querySelectorAll('.dmg')) { el.className = ''; el.textContent = ''; }
  },

  // ----------------------------------------------------------- the thumbs

  /** hold the stick every frame ({ x, y }: y 1 is forward, camera-relative); null lets go */
  stick(s) { this._stick = s; if (!s) this.g.input.setTouchMove(0, 0, false); },
  hold(a, down) { this.g.input.set(a, down); },
  /** one press of a button, held `frames` frames, as a tap on the HUD does */
  async tap(a, M, frames = 3) {
    const inp = this.g.input;
    inp.set(a, true);
    await M.frames(frames);
    inp.set(a, false);
    await M.frames(1);
  },

  // ----------------------------------------------------------- story state

  MAIN: ['mq01_courier', 'mq02_rats', 'mq03_heart', 'mq04_market', 'mq05_red_pole', 'mq06_terraces', 'mq07_opera', 'mq08_umbrella', 'mq09_dive', 'mq10_blackout', 'mq11_ossuary', 'mq12_monorail', 'mq13_dragon_line', 'mq14_foundry', 'mq15_furnace', 'mq16_archive', 'mq17_porcelain', 'mq18_sump', 'mq19_fort', 'mq20_golden_carp', 'mq21_pagoda', 'mq22_nine_coils'],
  /**
   * The story up to main quest `id` (active at step 0): every main quest before
   * it done, and the level, weapons, abilities and docks a player holds by then
   * (the quest rewards hand them over in play).
   */
  story(id) {
    const g = this.g, r = g.rpg, s = r.state;
    const i = this.MAIN.indexOf(id);
    if (i < 0) throw new Error('no main quest ' + id);
    for (let k = 0; k < i; k++) s.quests[this.MAIN[k]] = { step: 0, counts: [], state: 'done' };
    const q = r.content.quests.find((x) => x.id === id);
    s.quests[id] = { step: 0, counts: q.steps[0].objectives.map(() => 0), state: 'active' };
    s.trackedQuest = id;
    const lv = Math.max(1, q.level);
    this.level(lv);
    const kit = [[1, ['jian']], [4, ['guandao']], [6, ['crossbow']], [9, ['ropedart', 'firework']], [13, ['thunder']]];
    for (const [l, ws] of kit) if (lv >= l) for (const w of ws) s.weapons[w] = Math.max(s.weapons[w], 1);
    if (lv >= 6 && !s.ranged) s.ranged = 'crossbow';
    s.abilities.grapple = i >= 1;
    s.abilities.glide = i >= 8;
    s.abilities.dragonLine = i >= 13;
    if (s.abilities.dragonLine) s.docks = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    s.cash = Math.max(s.cash, 40 + lv * 60);
    s.hp = r.stats().maxHp;
    r.quests && r.quests.refresh && r.quests.refresh();
    this.quiet();
    this.hideClutter();
  },
  /** the hero's level (1..20), health full */
  level(lv) {
    const r = this.g.rpg, s = r.state;
    s.level = lv; s.xp = Math.round(r.xpToNext() * 0.35);
    s.hp = r.stats().maxHp;
    this.g.player.stamina = r.stats().maxStamina;
  },
  /** a melee and/or ranged weapon in hand (owned at tier t); draw: 'melee' | 'ranged' */
  arm(melee, ranged, draw = 'melee', t = 2) {
    const g = this.g, s = g.rpg.state;
    if (melee) { s.weapons[melee] = Math.max(s.weapons[melee], t); s.melee = melee; }
    if (ranged) { s.weapons[ranged] = Math.max(s.weapons[ranged], t); s.ranged = ranged; }
    g.player.drawn = draw;
  },

  async afterSetup(item, view, M) {
    if (!item.keep) this.hideClutter();
    if (item.hud === false) this.trailer.hud(false);
  },

  // ============================================================== trailer
  trailer: {
    canvas() { return document.getElementById('gl'); },
    hud(on) {
      const h = document.getElementById('ui');
      if (h) h.style.visibility = on ? '' : 'hidden';
    },
    reset() {
      const A = window.MEDIA_ADAPTER, g = A.g;
      if (g) { if (A.dbg) A.dbg.free = null; A.stick(null); g.cam.zoom = 1; }
    },
    card: { title: 'NINE DRAGON STACK', sub: '九龍疊城 · nine cities stacked', end: 'Sump to crown' },
    async cardScene(M, A) {
      A.clear();
      await A.go(5, 0, 60, Math.PI);
      const t0 = window.__media.frame;
      M.cam({ pos: (f) => { const t = (f - t0) / 60; return [18 - t * 1.2, A.floorY(5) + 14 + t * 0.3, 70 - t * 0.5]; }, at: [0, A.floorY(5) + 24, 0], fov: 55 });
      await M.secs(0.5);
    },
  },
};
