// Serve a local production build to iOS Simulator. No app code or file on
// disk is changed. Use an isolated simulator and tap the actual menu button.
// node v2/tools/bench-safari.mjs <built play directory> [port]
// xcrun simctl openurl <simulator-id> 'http://127.0.0.1:47680/?drivers=1'
// Drop ?drivers=1 for an uninstrumented renderer. Each stdout line is a
// batch of [ms since navigation, event, ...details]. Frames count RAF
// callbacks, not draws. A clean browser cache doesn't reset the OS shader
// cache. Use a new Simulator device for a cold driver test.
import { createServer } from 'node:http';
import { readFileSync, realpathSync, statSync } from 'node:fs';
import { resolve, sep, extname } from 'node:path';
import { gzipSync } from 'node:zlib';

const dir = realpathSync(process.argv[2]), port = Number(process.argv[3] || 47680);
const host = '127.0.0.1:' + port, origin = 'http://' + host;
const types = { '.wasm':'application/wasm', '.js':'text/javascript', '.html':'text/html',
  '.css':'text/css', '.m4a':'audio/mp4', '.svg':'image/svg+xml', '.woff2':'font/woff2',
  '.webp':'image/webp', '.jpg':'image/jpeg', '.png':'image/png', '.json':'application/json' };
const cache = new Map();

function observe() {
  const records = [], t = () => Math.round(performance.now());
  const note = (name, ...args) => records.push([t(),name,...args]);
  // One batch when each milestone completes. No extra network work or
  // performance entries on the critical path to the menu.
  const flush = () => {
    if (records.length) navigator.sendBeacon('/__bench',JSON.stringify(records.splice(0)));
  };
  note('document', screen.width,screen.height,devicePixelRatio,performance.getEntriesByType('navigation')[0]?.type);
  // Optional bottom-up trace. Preserve native arguments and return values.
  // Timings are JS wall time, including waits for the WebKit GPU process.
  const gl = window.WebGL2RenderingContext?.prototype, costs = {};
  let links=0;
  if (gl && new URLSearchParams(location.search).has('drivers')) {
    for (const key of ['compileShader','linkProgram','getProgramParameter','getUniformLocation',
      'getUniformBlockIndex','checkFramebufferStatus','drawElements','drawArrays','drawElementsInstanced',
      'getShaderInfoLog','texImage2D','bufferData','getParameter','useProgram']) {
      const fn = gl[key];
      if (typeof fn !== 'function') continue;
      const entry = costs[key] = [0,0,0];
      gl[key] = function(...args) {
        const begin = performance.now();
        const result = fn.apply(this,args);
        const elapsed = performance.now()-begin;
        entry[0]++;
        entry[1]+=elapsed;
        entry[2]=Math.max(entry[2],elapsed);
        if(key==='linkProgram')links++;
        if (elapsed>100 && records.length<275) note('driver',key,Math.round(elapsed),links);
        return result;
      };
    }
  }
  let previous = 0, stage = '', shot = '', playing = false, controlled = false, last = 0, frames = 0, world = false;
  const lines = new Set();
  addEventListener('error', e => { if (e.message) { note('error',e.message.slice(0,180)); flush(); } });
  addEventListener('unhandledrejection', e => { note('unhandled',String(e.reason).slice(0,180)); flush(); });
  addEventListener('pagehide',e => { note('pagehide',e.persisted); flush(); });
  addEventListener('webglcontextlost',() => { note('context lost'); flush(); },true);
  document.addEventListener('nine-dragon:ready', () => {
    const city = window.__city, look = window.__placed;
    note('menu',city.renderer.backend.isWebGLBackend ? 'WebGL2' : 'WebGPU',look?.look.tier?.name ?? (city.play?.s.phone ? 'phone' : 'desktop'),
      city.renderer.domElement.width,city.renderer.domElement.height,look?.times,look?.look.timings);
    note('driver totals',!!city.renderer.backend.parallel,costs);
    flush();
  });
  document.addEventListener('nine-dragon:play', () => {
    note('start');
    playing = true;
  });
  const frame = () => {
    const now = t(), city = window.__city, game = city?.play?.game;
    const next = document.querySelector('#title .work')?.textContent;
    if (now-previous > 250) note('frame gap',now-previous,stage);
    previous = now;
    if (next && stage !== next) note('task',stage=next);
    if (city && !world) { note('world'); world=true; }
    if (game?.framed) {
      const scene = city.play.scenes.player.main;
      const nextShot = scene?.score?.shots?.findLast(s => s.t <= scene.t)?.name;
      if (nextShot && nextShot !== shot) note('shot',shot=nextShot);
      for (const line of city.play.speaking()) {
        if (!lines.has(line.key) && city.sound.audio.desk?.live.has(line.key)) {
          lines.add(line.key);
          note('playing voice',line.key);
        }
      }
    } else if (playing && game?.time > .1 && !controlled) {
      controlled=true;
      note('control',lines.size);
      flush();
    }
    if (document.querySelector('#title.failed')) { note('failed'); flush(); return; }
    frames++;
    if (now-last>=5000) {
      if (playing) {
        const h = city.hero.pos;
        note('frames',frames,now-last,Math.round(h.x*10)/10,Math.round(h.y*10)/10,Math.round(h.z*10)/10);
        flush();
      }
      frames=0;
      last=now;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

const captured = entry => Buffer.from(entry.toString().replace('<head>', '<head><script>(' + observe.toString() + ')();</script>'));
const index = readFileSync(resolve(dir,'index.html'));
if (!index.includes('nine-dragon:ready') || !index.includes('/assets/') || !index.includes('<head>')) {
  throw Error('Expected the Vite production build of Nine Dragon');
}
createServer((req,res) => {
  const fail = () => { res.writeHead(404); res.end(); };
  if (req.headers.host !== host) return fail();
  if (req.method === 'POST' && req.url === '/__bench' && (!req.headers.origin || req.headers.origin === origin)) {
    let data = '';
    req.setEncoding('utf8');
    req.on('data',chunk => { data += chunk; if (data.length>65536) req.destroy(); });
    req.on('end',() => {
      try { console.log(JSON.stringify({ time: new Date().toISOString(), events: JSON.parse(data) })); }
      catch { return fail(); }
      res.writeHead(204); res.end();
    });
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return fail();
  try {
    const path = decodeURIComponent(new URL(req.url,origin).pathname);
    if (path !== '/' && !/^\/(assets|voices|mouths)\//.test(path)) return fail();
    const file = realpathSync(resolve(dir,path==='/' ? 'index.html' : '.'+path));
    if (!file.startsWith(dir+sep) || !statSync(file).isFile()) return fail();
    if (!cache.has(file)) {
      const ext=extname(file);
      let bytes=path==='/' ? captured(index) : readFileSync(file);
      const headers = { 'Content-Type':types[ext] || 'application/octet-stream',
        'Cache-Control':path==='/'?'no-cache':'public, max-age=600' };
      if (/\.(wasm|js|css|html|json|nav|svg)$/.test(file)) {
        bytes=gzipSync(bytes);
        headers['Content-Encoding']='gzip';
      }
      headers['Content-Length']=bytes.length;
      cache.set(file,{bytes,headers});
    }
    const {bytes,headers}=cache.get(file);
    res.writeHead(200,headers);
    res.end(req.method==='HEAD' ? undefined : bytes);
  } catch { fail(); }
}).listen(port,'127.0.0.1',() => console.error(origin+'/'));
