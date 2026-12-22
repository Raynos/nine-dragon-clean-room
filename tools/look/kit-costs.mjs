// What each part of the street kit costs: triangles at four distances, draws and memory, the middle of eight seeds.
//   node tools/look/kit-costs.mjs          writes src/look/kit/COSTS.md and prints it
import fs from 'node:fs';
import { createServer } from 'vite';

const s = await createServer({ configFile: false, root: process.cwd(), server: { middlewareMode: true, watch: null, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
try {
  const { Block, NAMES, PARTS, roomOf } = await s.ssrLoadModule('/src/look/kit/block.ts'), { bake, bytesOf, costOf, drawsOf, ready } = await s.ssrLoadModule('/src/look/kit/blocks.ts'); await ready();
  const k = (n) => Math.round(n).toLocaleString('en'), W = [14, 13, 4, 6, 6, 5, 5, 2, 3], line = (a) => `| ${a.map((v, i) => i < 2 ? v.padEnd(W[i]) : v.padStart(W[i])).join(' | ')} |`;
  const rows = [line(['Part', 'Size (m)', 'Out', '2 m', '24 m', '64 m', '128 m', 'Dr', 'KB']), `|${W.map((w, i) => i < 2 ? '-'.repeat(w + 2) : '-'.repeat(w + 1) + ':').join('|')}|`];
  for (const name of NAMES) {
    const all = Array.from({ length: 8 }, (_, i) => { const b = new Block(); b.hang(name, [0, name === 'awning' ? 3.15 : 0, 0], 0, { seed: 40 + i, open: i % 2 === 0 }); const q = bake(b); return [2, 24, 64, 128].map((d) => costOf(q, d)).concat(drawsOf(q), bytesOf(q) / 1024); }), mid = (j) => all.map((a) => a[j]).sort((x, y) => x - y)[4];
    const out = Math.max(...Array.from({ length: 8 }, (_, i) => roomOf(name, { seed: 40 + i, open: i % 2 === 0 }, name === 'awning' ? 3.15 : 0).out)); rows.push(line([name, PARTS[name].size.map((v) => String(v).replace(/^0\./, '.')).join('x'), out.toFixed(2), ...[0, 1, 2, 3, 4, 5].map((j) => k(mid(j)))]));
  }
  const text = `# What the street kit's parts cost

Made by \`node tools/look/kit-costs.mjs\`. The middle of eight seeds, half of them
open and lit. Size: wide, deep, high. Out: the farthest any of the eight stands
out from the wall below 2.3 m, hung with its foot on the ground (an awning at
3.15 m); \`roomOf\` says it for one part at its real height. Then triangles by how
far off the block is. Dr: draws of a part alone; in a block all parts share
them, 9 at most. KB: its corners and lists of triangles.

${rows.join('\n')}
`;
  fs.writeFileSync('src/look/kit/COSTS.md', text); console.log(text);
} finally { await s.close(); }
