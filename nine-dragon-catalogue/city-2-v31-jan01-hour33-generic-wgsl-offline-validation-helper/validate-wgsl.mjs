import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { parseWgsl, validate, nagaVersion } from 'naga-wasm';

// Pure CPU compiler; never creates an adapter/device, opens a browser or sends source.
// The caller owns the shader input and output destination.
export function validateWGSL(text) {
  let module, info;
  const bytes = Buffer.from(text, 'utf8');
  const result = {
    sha256: createHash('sha256').update(bytes).digest('hex'),
    bytes: bytes.length,
    parsePass: false,
    semanticValidationPass: false,
    diagnostics: [],
  };
  try {
    module = parseWgsl(text);
    result.parsePass = true;
    info = validate(module);
    result.semanticValidationPass = true;
  } catch (error) {
    // Compiler diagnostics may contain snippets; do not send these to remote services.
    result.diagnostics.push(String(error?.message ?? error));
  } finally {
    info?.free();
    module?.free();
  }
  return result;
}
export function validateFiles(paths) {
  const expanded = [];
  const walk = (p) => {
    const stat = fs.lstatSync(p);
    if (stat.isSymbolicLink()) throw Error('Symlinks not traversed: ' + p);
    if (stat.isDirectory()) {
      for (const name of fs.readdirSync(p).sort()) {
        const child = path.join(p, name);
        const sub = fs.lstatSync(child);
        if (sub.isDirectory() && !sub.isSymbolicLink()) walk(child);
        else if (sub.isFile() && /\.wgsl(\.gz)?$/.test(name)) expanded.push(child);
      }
    } else if (stat.isFile() && /\.wgsl(\.gz)?$/.test(p)) expanded.push(p);
    else throw Error('Expected WGSL file or directory: ' + p);
  };
  for (const p of paths) walk(p);
  if (!expanded.length) throw Error('No WGSL modules found');
  const cache = new Map();
  const rows = expanded.map(p => {
    const raw = fs.readFileSync(p);
    const text = (p.endsWith('.gz') ? gunzipSync(raw) : raw).toString('utf8');
    const sha = createHash('sha256').update(text).digest('hex');
    if (!cache.has(sha)) cache.set(sha, validateWGSL(text));
    // Use relative caller-supplied labels only, never absolute host paths in summaries.
    return { file: path.relative(process.cwd(), p), ...cache.get(sha) };
  });
  return {
    compiler: 'naga-wasm',
    compilerVersion: typeof nagaVersion === 'function' ? nagaVersion() : nagaVersion,
    modules: rows.length,
    distinctModuleBytes: cache.size,
    passed: rows.every(r => r.parsePass && r.semanticValidationPass),
    rows,
  };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = validateFiles(process.argv.slice(2));
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.passed ? 0 : 2;
  } catch (error) {
    console.error(String(error?.message ?? error));
    process.exitCode = 3;
  }
}
