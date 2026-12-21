// Builds the one progress page: data.mjs goes into page.html, and the District mockups are copied beside it.
//   node project/archive/v2/board/build.mjs <folder to publish from>
// Other pictures (p/, n/, m/) are put in that folder by hand; the build stops if the page names one that is missing.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as data from './data.mjs';

const to = process.argv[2];
if (!to) throw new Error('usage: node project/archive/v2/board/build.mjs <folder to publish from>');
const mock = join(import.meta.dirname, '../../../../docs/mockups/day');
mkdirSync(join(to, 'c'), { recursive: true });

const districts = data.districts.map((d) => {
  const shots = d.shots.flatMap(([k, name, text]) => {
    const src = join(mock, d.id, `${k}.jpg`), out = `c/slice-${d.id}-${k}.jpg`;
    if (!existsSync(src)) return [];
    copyFileSync(src, join(to, out));
    return [[k, name, text, out]];
  });
  return { ...d, shots, at: [shots.length >= 10 ? 2 : shots.length ? 1 : 0, ...d.at] };
});
// The plans are shown straight from their own files, so the page cannot disagree with them.
const esc = (t) => t.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const inline = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`(.+?)`/g, '$1');
const cells = (l) => l.trim().slice(1, -1).split('|').map((c) => c.trim());
const table = (ls) => {
  const rows = [];
  for (const l of ls.slice(2)) {
    const c = cells(l), last = rows.at(-1);
    // a line whose first cell is empty, or that carries on a wrapped word, belongs to the row above
    if (last && c[0] === '') c.forEach((t, i) => { if (t) last[i] += ' ' + t; }); else rows.push(c);
  }
  // a wrapped first cell leaves the key columns empty
  const head = cells(ls[0]);
  return `<div class="tbl"><table><thead><tr>${head.map((h) => `<th>${inline(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td data-h="${esc(head[i])}">${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
};
const blocks = (md) => md.trim().split(/\n{2,}/).map((b) => {
  const ls = b.split('\n');
  if (b.startsWith('### ')) return `<h3>${inline(b.slice(4))}</h3>`;
  if (b.startsWith('|')) return table(ls);
  const m = /^(- |\d+\. )/.exec(b);
  if (m) {
    const items = [];
    for (const l of ls) if (/^(- |\d+\. )/.test(l)) items.push(l.replace(/^(- |\d+\. )/, '')); else items[items.length - 1] += ' ' + l.trim();
    const tag = m[1] === '- ' ? 'ul' : 'ol';
    return `<${tag}>${items.map((t) => `<li>${inline(t)}</li>`).join('')}</${tag}>`;
  }
  return `<p>${inline(ls.join(' '))}</p>`;
}).join('');
const plan = (id, file) => {
  // quotes of what was said stay in the document
  const [top, ...parts] = readFileSync(join(import.meta.dirname, file), 'utf8').replace(/^(>.*|19 December 2026\. Jake.*:)\n/gm, '').split(/^## /m);
  return { id, title: /^# (.+)/.exec(top)[1], lead: blocks(top.replace(/^# .+\n/, '')), parts: parts.map((p) => { const n = p.indexOf('\n'); return [inline(p.slice(0, n).replace(/^\d+\. /, '')), blocks(p.slice(n))]; }) };
};
const plans = [
  plan('square', '../../../../docs/v2/SQUARE-ONE.md'),
  plan('story', '../../../../docs/v2/DEAD-DROP.md'),
  plan('master', '../MASTER-PLAN.md'),
];
const all = { ...data, districts, plans };
const json = JSON.stringify(all).replaceAll('<', '\\u003c');
const named = [...new Set([...json.matchAll(/"([pnmc]\/[\w.-]+\.(?:jpg|mp4))"/g)].map((m) => m[1]).concat(data.pairs.flatMap(([f]) => [`${f}-grey.jpg`, `${f}-paint.jpg`])))];
const gone = named.filter((f) => !existsSync(join(to, f)));
if (gone.length) throw new Error(`missing pictures:\n${gone.join('\n')}`);
writeFileSync(join(to, 'index.html'), readFileSync(join(import.meta.dirname, 'page.html'), 'utf8').replace('/*DATA*/{}', () => json));
console.log(named.length, 'files named;', districts.map((d) => `${d.id} ${d.shots.length}`).join(', '));
