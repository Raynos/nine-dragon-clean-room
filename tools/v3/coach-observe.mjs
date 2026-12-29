// Installed before Play. Observe the device the game requests, including
// validation errors captured by the renderer. Keep its descriptors, results,
// promises, event handlers and error scopes intact.
export function watchCoaches() {
  const gpu = window.coachGPU = { devices: [], fragments: [], pipelines: [], errors: [] };
  const devices = new WeakSet(), proto = globalThis.GPUDevice?.prototype;
  if (!proto) return;
  const failed = e => gpu.errors.push(e?.message || String(e));
  for (const name of ['createShaderModule', 'createRenderPipeline', 'createRenderPipelineAsync', 'popErrorScope']) {
    const create = proto[name];
    proto[name] = function (...args) {
      if (!devices.has(this)) {
        devices.add(this);
        gpu.devices.push({ limit: this.limits.maxInterStageShaderVariables, adapter: this.adapterInfo?.architecture });
        this.addEventListener('uncapturederror', e => failed(e.error));
        this.lost.then(failed);
      }
      let value;
      try { value = create.apply(this, args); } catch (e) { failed(e); throw e; }
      if (name === 'popErrorScope') {
        value.then(e => { if (e) failed(e); }, failed);
        return value;
      }
      const { label = '', code } = args[0];
      if (name === 'createShaderModule') {
        if (label === 'fragment_the coaches') {
          // Count fragment inputs, not vertex attributes or built-ins.
          const inputs = code.match(/fn main\s*\(([\s\S]*?)\)\s*->/)?.[1] || '';
          const locations = [...inputs.matchAll(/@location\(\s*(\d+)\s*\)/g)].map(m => Number(m[1]));
          const shader = { label, inputs, locations, compiled: false };
          gpu.fragments.push(shader);
          value.getCompilationInfo().then(info => {
            for (const msg of info.messages) if (msg.type === 'error') failed(msg);
            shader.compiled = !info.messages.some(m => m.type === 'error');
          }, failed);
        }
      } else if (label.includes('the coaches')) {
        const pipeline = { label, ready: !value.then };
        gpu.pipelines.push(pipeline);
        if (value.then) value.then(() => { pipeline.ready = true; }, failed);
      }
      return value;
    };
  }
}

// Run at animation frames from the first playable roof. Measure against the
// actual instanced roof under the rider, even when crossing a coupling.
export function followCoach(mission) {
  const o = window.one, { game: g } = o, h = g.hero, f = g.fight;
  const train = g.scene.getObjectByName('the 6:10 on its way');
  const steel = train.children.filter(c => c.material?.name === 'the coaches');
  const poses = steel.map(c => c.instanceMatrix.array);
  const trace = window.coachRide = { frames: [], hits: [], counts: steel.map(c => c.count) };
  const start = performance.now();
  const stop = f.on(e => {
    if (e.type !== 'hit') return;
    const { foe, weapon, move, amount, blocked } = e.hit;
    trace.hits.push({ ms: performance.now() - start, name: foe.name, weapon, move, amount, blocked });
  });
  const shown = obj => obj && !!obj.visible && (!obj.parent || shown(obj.parent));
  const record = () => {
    const { pipelines } = window.coachGPU;
    const { memory, render } = o.screen.renderer.info;
    const { x, y, z } = h.pos;
    const [body, roof] = poses;
    const player = { x, y, z, hp: f.fighter.hp, grounded: h.grounded, dead: h.dead || f.fighter.down };
    const foes = f.foes.filter(a => a.alive && a.awake).map(a => ({
      name: a.name, ...a.pos, hp: a.hp, max: a.maxHp, ground: a.grounded,
      distance: Math.hypot(a.pos.x - x, a.pos.z - z),
    }));
    const frame = { ms: Math.round(performance.now() - start), t: f.time, player, foes, beat: o.visit.file.mine.live.get('beat')?.at[mission],
      hands: o.playing?.hands, device: o.input.device, visible: !!shown(train) && steel.every(shown) && !o.veiled && !o.playing?.black,
      bytes: memory.total, draws: render.drawCalls, triangles: render.triangles,
      ready: pipelines.length > 0 && pipelines.every(p => p.ready),
      view: [g.cam.yaw, g.cam.pitch], eye: g.camera.position.toArray() };
    if (body && roof) {
      let distance = Infinity;
      for (let i = 0; i < steel[1].count; i++) {
        const n = i * 16, dx = x - roof[n + 12], dz = z - roof[n + 14];
        if (Math.hypot(dx, dz) >= distance) continue;
        distance = Math.hypot(dx, dz);
        // City track runs east–west. The rail, car floor and roof are
        // separate pieces. The visible steel starts at the car floor.
        frame.support = {
          i, dx, dz, x: roof[n + 12], y: roof[n + 13], z: roof[n + 14],
          joined: body.subarray(n, n + 16).every((e, j) => e === roof[n + j]),
          solid: Math.hypot(roof[n], roof[n + 1], roof[n + 2]) > .99,
        };
      }
    }
    trace.frames.push(frame);
    if (frame.ms < 25000) requestAnimationFrame(record);
    else stop();
  };
  record();
}
