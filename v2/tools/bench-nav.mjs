// Drive the real Stack controller without a renderer and replay its exact path queries.
// node v2/tools/bench-nav.mjs <report.json> [<baseline flat-nav.ts>] [legs] [desktop]
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { driveStack, openStackSave } from './bench-stack.mjs';

const [, , report, baselinePath, count = '4', device] = process.argv;
const legs = Number(count), mobile = device !== 'desktop';
if (!report || !Number.isInteger(legs) || legs < 0) {
  throw new Error('Expected a report path, optional baseline source and non-negative leg count');
}
const config = {
  configFile: 'v2/vite.config.ts', logLevel: 'error',
  server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true },
};

function openingFile() {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  let raw;
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, value: { setItem(_key, value) { raw = value; } },
  });
  try { openStackSave(); }
  finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  }
  return raw;
}

async function capture(server) {
  const { walk } = await server.ssrLoadModule('/tests/chapter/walk.ts');
  const { read, settleIn } = await server.ssrLoadModule('/src/game/save.ts');
  const { nav, phys } = await walk('city');
  phys.world.free();
  const loaded = read(openingFile());
  if (!loaded || loaded === 'newer') throw new Error('Could not read the pilot save');
  loaded.save.spot.at = settleIn(loaded, nav);
  const run = await walk('city', loaded.save), { game, look, hand: input } = run;
  const observed = {}, queries = [];
  const path = nav.path.bind(nav);
  nav.path = (from, to, limit) => {
    const way = path(from, to, limit);
    // The pilot consumes its copy one corner at a time.
    queries.push({ from: { ...from }, to: { ...to }, limit, way: JSON.stringify(way) });
    return way;
  };
  input.update = time => { input.now = time; };
  input.addLookRadians = (yaw, pitch) => { look.yaw -= yaw; look.pitch -= pitch; };
  input.set = (action, holding) => { if (holding) input.press(action); else input.release(action); };
  driveStack({ ...run, input, cam: look, play: { game }, spawn: loaded.save.spot.at,
    stream: { loaded: 0, heldFor: 0 } }, observed, 1, mobile, legs);
  try {
    for (let tick = 0; tick < 60 * 1400 && !observed.route.done && !observed.route.error; tick++) {
      input.update(tick / 60);
      game.tick(input, look);
      look.yaw += game.turned;
      if (!mobile || tick % 2 === 0) game.target();
    }
    if (!observed.route.done) throw new Error(JSON.stringify(observed.route));
  } finally {
    nav.path = path;
    run.phys.world.free();
  }
  return { nav, route: observed.route, queries };
}

function replay(nav, queries) {
  let guideMs = 0, totalMs = 0, maxMs = 0, over50 = 0;
  for (const { from, to, limit, way } of queries) {
    const at = performance.now(), actual = nav.path(from, to, limit), ms = performance.now() - at;
    if (JSON.stringify(actual) !== way) throw new Error(`Path changed from ${JSON.stringify(from)} to ${JSON.stringify(to)}`);
    totalMs += ms;
    if (limit === Infinity) guideMs += ms;
    maxMs = Math.max(ms, maxMs);
    if (ms > 50) over50++;
  }
  return { totalMs, guideMs, maxMs, over50 };
}

const current = await createServer(config);
let before;
try {
  const { nav, route, queries } = await capture(current);
  const builds = [{ name: 'current', nav, samples: [] }];
  if (baselinePath) {
    const source = readFileSync(baselinePath, 'utf8');
    before = await createServer({ ...config, plugins: [{
      name: 'nav-baseline', enforce: 'pre',
      transform(_code, id) { if (id.endsWith('/v2/src/ground/flat-nav.ts')) return source; },
    }] });
    const { FlatNav } = await before.ssrLoadModule('/src/ground/flat-nav.ts');
    builds.unshift({ name: 'baseline', nav: new FlatNav(nav.d), samples: [] });
  }
  for (const build of builds) replay(build.nav, queries);
  for (let i = 0; i < 5; i++) {
    const order = i % 2 === 0 ? builds : [...builds].reverse();
    for (const build of order) build.samples.push(replay(build.nav, queries));
  }
  const samples = builds.map(({ name, samples }) => ({ name, samples }));
  writeFileSync(report, JSON.stringify({ route, queries: queries.length, samples }, null, 2));
  console.log(`${route.metres.toFixed(1)} m, ${route.leg} legs, ${queries.length} exact paths per sample`);
} finally {
  await Promise.all([current.close(), before?.close()]);
}
