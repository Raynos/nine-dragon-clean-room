// Files made from Epic's person never go into this public repository (row B19).
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { madeFromEpic } from '../epic.mjs';

const MODEL = /\.(?:glb|gltf|fbx|obj|npz|npy|blend|vrm|usd[acz]?|dna|uasset|abc|ply|bin)$/i;
const EPIC = /\bepic\b|metahuman|unreal|\bfab\.com/i;
const ELSEWHERE = /^(?:docs|tests|project\/archive)\//;
const known = () => {
  const { files, pieces } = JSON.parse(readFileSync(join(import.meta.dirname, '../epic-prints.json'), 'utf8'));
  return { files: new Set(files), pieces: new Set(pieces) };
};

/** The page a file was downloaded from, as macOS remembers it. */
function cameFrom(path, root) {
  if (process.platform !== 'darwin') return '';
  return spawnSync('xattr', ['-p', 'com.apple.metadata:kMDItemWhereFroms', join(root, path)], { encoding: 'latin1', timeout: 10_000 }).stdout ?? '';
}

/** SOURCE.txt beside the model, or in a folder above it. */
function sourceOf(path, tree, git) {
  const places = [];
  for (let up = dirname(path); up !== '.'; up = dirname(up)) places.push(`${up}/SOURCE.txt`);
  if (!places.length) return null;
  const there = git(['ls-tree', '--name-only', tree, '--', ...places]).split('\n');
  const nearest = places.find((place) => there.includes(place));
  return nearest ? { nearest, says: git(['show', `${tree}:${nearest}`]) } : null;
}

export default function epic(changed, { root, tree, git }) {
  const wrong = [], list = known();
  for (const { path, from, to, text, bytes } of changed) {
    if (!to || (from && from.sha === to.sha)) continue;
    const model = MODEL.test(path);
    // Words about Epic are fine. Only data can be made from its person.
    if (text === null || model || /\.json$/i.test(path)) {
      const why = madeFromEpic(bytes(), list);
      if (why) { wrong.push(`${path}: ${why}. Files made from Epic's person never go into this public repository.`); continue; }
    }
    if ((text === null || model) && /metahuman|epicgames|unrealengine|\bfab\.com/i.test(cameFrom(path, root))) {
      wrong.push(`${path}: was downloaded from Epic. Its files never go into this public repository.`);
      continue;
    }
    if (!model || ELSEWHERE.test(path)) continue;
    const source = sourceOf(path, tree, git), made = source?.says.match(/^Made from: *(.+)$/m)?.[1];
    if (!from && !made) wrong.push(`${path}: say what this model is made from. Ship a SOURCE.txt in its folder, or one above, with a line such as "Made from: MPFB's person, public domain".`);
    else if (made && EPIC.test(made)) wrong.push(`${path}: ${source.nearest} says it is made from Epic's person. That never goes into this public repository.`);
  }
  return wrong;
}
