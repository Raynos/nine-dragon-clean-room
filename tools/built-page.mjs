// The built game on a machine without a graphics chip: a server for its folder, the flags of Chrome, and what keeps it from drawing.
// For tools/open-saves.mjs (do players who come back get in?) and tools/walk.mjs (a walk by keys).
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { basename, extname, join, normalize, resolve } from 'node:path';
import { store, tagged } from './made/store.mjs';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.wasm': 'application/wasm', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
/** Chrome's flags for WebGPU worked out by the processor: every shader is really made */
export const WEBGPU = ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-webgpu-adapter=swiftshader'];

/** `refuses`: the names of files that are answered with 503. `made`: what the workers have worked out once is kept, and read by the next start (made/store.mjs) */
export function serve(folder, refuses = () => false, { made = false } = {}) {
  const root = resolve(folder), kept = made ? store({ built: root }) : () => false, server = createServer((ask, answer) => {
    if (kept(ask, answer)) return;
    let file = join(root, normalize(decodeURIComponent(new URL(ask.url, 'http://x').pathname)));
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (refuses(basename(file))) { answer.writeHead(503).end(); return; }
    if (!file.startsWith(root) || !existsSync(file)) { answer.writeHead(404).end(); return; }
    if (made && extname(file) === '.html') { answer.writeHead(200, { 'content-type': 'text/html' }).end(tagged(readFileSync(file, 'utf8'))); return; }
    answer.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'content-length': statSync(file).size }); createReadStream(file).pipe(answer);
  });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done(server)));
}

/** Runs in the page before its own scripts: the graphics card gets no work. No shader is made, nothing is copied to it and nothing drawn, and it says that all is well */
export const NO_PICTURE = (how = '') => {
  for (const C of [globalThis.GPURenderPassEncoder, globalThis.GPURenderBundleEncoder, globalThis.GPUComputePassEncoder]) for (const k of C ? Object.getOwnPropertyNames(C.prototype) : []) if (/^(draw|dispatchWorkgroups)/.test(k)) C.prototype[k] = () => {};
  // (`how`: once or always, the chip refuses a few, to try the check of the shaders itself)
  const D = globalThis.GPUDevice?.prototype; if (D && how) { let n = 0; const bad = new Set(), { createRenderPipelineAsync: makes } = D; D.createRenderPipelineAsync = function (o) { if (++n % 40 === 0) bad.add(o.label); if (how === 'once' ? n % 40 === 0 : bad.has(o.label)) return Promise.reject(new TypeError('refused on purpose')); return makes.call(this, o); }; }
  const P = globalThis.WebGL2RenderingContext?.prototype; if (!P) return;
  const real = /^(create|getParameter|getExtension|getSupported|getContextAttributes|getShaderPrecisionFormat|getInternalformatParameter|isContextLost|constructor)/;
  const { getExtension } = P, says = { getShaderInfoLog: '', getProgramInfoLog: '', checkFramebufferStatus: P.FRAMEBUFFER_COMPLETE, getError: 0, getUniformBlockIndex: P.INVALID_INDEX, getUniformLocation: null, getAttribLocation: -1,
    clientWaitSync: P.ALREADY_SIGNALED, getSyncParameter: P.SIGNALED, getQueryParameter: true };
  for (const k of Object.getOwnPropertyNames(P)) if (!real.test(k) && typeof Object.getOwnPropertyDescriptor(P, k).value === 'function') { const word = says[k]; P[k] = () => word; }
  P.getShaderParameter = P.getProgramParameter = (_, what) => (what === P.ACTIVE_UNIFORMS || what === P.ACTIVE_ATTRIBUTES || what === P.ACTIVE_UNIFORM_BLOCKS ? 0 : true); P.fenceSync = () => ({});
  P.getExtension = function (name) { const e = getExtension.call(this, name); if (e && /multi_draw/i.test(name)) for (const k in e) if (typeof e[k] === 'function') e[k] = () => {}; return e; };
};
