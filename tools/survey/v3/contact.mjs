// A scratch list for the existing media kit. These are diagnostic fixed-eye turns. A
// contact sheet cannot replace a real crossing, a live story state or a phone review.
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { root } from './input.mjs';
import { directions } from './views.mjs';
import { reference } from './ledger.mjs';

const presets = { dusk: [18.9, 'dry'], night: [22, 'dry'], rain: [18.9, 'rain'] };
const labels = ['South', 'South-east', 'East', 'North-east', 'North', 'North-west', 'West', 'South-west', 'Up', 'Down'];
export function frames(job, preset, indices) {
  const [hour, weather] = presets[preset] ?? [];
  if (!weather) throw new Error('Use dusk, night or rain');
  return indices.map((i) => {
    const d = directions[i];
    if (!Number.isInteger(i) || !d) throw new Error('Use directions 0–9');
    const look = job.eye.map((v, k) => v + d[k]);
    // A vertical lens still needs a stable up vector.
    if (d[1]) look[2] += .0001;
    return { id: 'survey/' + String(i).padStart(2, '0'), title: labels[i], eye: job.eye, look, hour, weather,
      where: job.id + ', ' + job.eye.join(', '), why: 'Inspect both approaches and the nearest visible edge', what: labels[i],
      hud: false, measure: true, detail: true, quality: 92 };
  });
}

function privateKit(destination) {
  const target = resolve(destination);
  if (target === root || target.startsWith(root + '/')) throw new Error('Keep the private shot list outside the checkout');
  mkdirSync(target, { recursive: true });
  if (readdirSync(target).length) throw new Error('Use an empty folder');
  const dir = join(target, 'tools/media');
  mkdirSync(join(dir, 'shots'), { recursive: true }); mkdirSync(join(dir, 'trailer'));
  for (const f of ['adapter.js', 'init.js', 'runner.js', 'shots.js', 'shoot.mjs', 'cdp.mjs', 'pool.mjs', 'lists.mjs', 'trailer/stage.js'])
    copyFileSync(join(root, 'tools/media', f), join(dir, f));
  return { dir, target };
}

// Use the same measured starts even after the next floor bake moves the gaps.
// Read only the JSON. A comparison never executes a supplied map script.
export function gapFrames(source) {
  const input = source.trim();
  const parsed = JSON.parse(input.startsWith('[') ? input : input.replace(/^\/\/[^\n]*\nwindow\.cityMap = /, '').replace(/;$/, ''));
  const list = Array.isArray(parsed) ? parsed : parsed.stops;
  if (!Array.isArray(list) || !list.length) throw new Error('Use map-data.js or cameras.json');
  const ids = new Set();
  return list.map(([name, at, , , , cell]) => {
    if (typeof name !== 'string' || !/^[a-z0-9-]+$/.test(name) || ids.has(name) ||
        !Array.isArray(at) || at.length !== 4 || !at.every(Number.isFinite) || !/^x\d\d-y\d\d-z\d\d$/.test(cell))
      throw new Error('Invalid or duplicate comparison camera');
    ids.add(name);
    return { id: 'gaps/gap-' + name, title: 'V3.1 · ' + name, at, hud: false, measure: true, detail: true, quality: 88,
      what: 'First inspection', where: cell, why: 'Walkable space beyond street bounds' };
  });
}

export function gapKit(source, destination) {
  const shots = gapFrames(readFileSync(source, 'utf8'));
  const { dir, target } = privateKit(destination);
  const text = [
    'MEDIA_SECTIONS.gaps = ["Beyond the streets", "Repeat the measured approaches"];',
    'for (const { at, ...s } of ' + JSON.stringify(shots) + ') MEDIA_SHOTS.push({ ...s, setup: (M, A) => MS.behind(M, A, at, { pitch: -8, zoom: 1.15, secs: 1.6 }) });',
  ];
  writeFileSync(join(dir, 'shots/gaps.js'), text.join('\n') + '\n');
  writeFileSync(join(target, 'frames.json'), JSON.stringify(shots, null, 1));
  return { script: join(dir, 'shoot.mjs'), args: ['--out', join(target, 'images'), '--workers', '1', '--view', 'd', 'gaps/'] };
}

export function kit(folder, id, destination, preset = 'dusk', picks = '0,1,2,3,4,5,6,7,8,9') {
  if (!folder || !id || !destination) throw new Error('Use kit <volume> <camera> <empty scratch folder> [dusk|night|rain] [directions]');
  const ref = reference(folder), job = ref.view(id);
  const shots = frames(job, preset, [...new Set(picks.split(',').map(Number))]);
  const { dir, target } = privateKit(destination);
  const text = [
    'MEDIA_SECTIONS.survey = ["City survey", "Fixed eye inspection"];',
    'for (const s of ' + JSON.stringify(shots) + ') MEDIA_SHOTS.push({ ...s, setup: (M, A) => MS.lens(M, A, s.eye, s.look, { secs: 1.5, fov: 60 }) });',
  ];
  writeFileSync(join(dir, 'shots/survey.js'), text.join('\n') + '\n');
  const devices = job.devices.map((name) => ({ desktop: 'd', 'touch portrait': 'p', 'touch landscape': 'l' })[name]);
  writeFileSync(join(target, 'frames.json'), JSON.stringify({ job: id, game: ref.audit.revision, dependency: job.dependency, devices, shots }, null, 1));
  const html = ['<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">',
    '<title>Survey · ' + id + '</title>',
    '<style>body{background:#18151c;color:#efe6da;font:16px system-ui;margin:2em}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(390px,100%),1fr));gap:1em}figure{margin:0}img{width:100%}a{color:inherit}</style>',
    '<h1>' + id + '</h1><p>Fixed-eye diagnostic · ' + preset + ' · survey game ' + ref.audit.revision.slice(0, 9) + '</p>'];
  for (const device of devices) {
    html.push('<h2>' + ({ d: 'Desktop', p: 'Touch portrait', l: 'Touch landscape' })[device] + '</h2><section>');
    for (const s of shots) {
      const src = 'images/' + s.id + '-' + device + '.jpg';
      html.push('<figure><a href="' + src + '"><img src="' + src + '" alt="' + s.title + '"></a><figcaption>' + s.title + '</figcaption></figure>');
    }
    html.push('</section>');
  }
  writeFileSync(join(target, 'contacts.html'), html.join('\n'));
  return { script: join(dir, 'shoot.mjs'), args: ['--out', join(target, 'images'), '--workers', '1', '--view', devices.join(','), 'survey/'] };
}
