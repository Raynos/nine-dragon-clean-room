import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { gzipSync } from 'node:zlib';
import { validateWGSL, validateFiles } from '../validate-wgsl.mjs';

const valid = '@fragment fn main() -> @location(0) vec4<f32> { return vec4<f32>(1., .5, .25, 1.); }';
test('valid basic standalone shader parses and validates', () => {
  const r=validateWGSL(valid);
  assert.equal(r.parsePass,true);
  assert.equal(r.semanticValidationPass,true);
  assert.match(r.sha256,/^[a-f0-9]{64}$/);
});
test('reserved identifiers fail on parser, before device creation', () => {
  const r=validateWGSL('fn f(ref: f32) -> f32 { return ref; }');
  assert.equal(r.parsePass,false);
  assert.equal(r.semanticValidationPass,false);
  assert.match(r.diagnostics.join(' '),/reserved.*keyword/);
});
test('type/return mismatch fails deterministically', () => {
  const r=validateWGSL('fn f() -> f32 { return vec3<f32>(0.); }');
  assert.equal(r.semanticValidationPass,false);
});
test('gzip plain modules are compiled from identical bytes once', () => {
  const d=fs.mkdtempSync(path.join(os.tmpdir(),'synthetic-wgsl-'));
  try {
    fs.writeFileSync(path.join(d,'a.wgsl'),valid);
    fs.writeFileSync(path.join(d,'b.wgsl.gz'),gzipSync(valid));
    const r=validateFiles([d]);
    assert.equal(r.modules,2);
    assert.equal(r.distinctModuleBytes,1);
    assert.equal(r.passed,true);
  } finally { fs.rmSync(d,{recursive:true,force:true}); }
});
