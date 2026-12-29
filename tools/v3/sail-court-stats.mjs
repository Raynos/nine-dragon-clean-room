// One directory per attempt. Keep interrupted trips and the causes of
// failure visible. The callbacks between stills are tab timings only.
import { existsSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const dirs = process.argv.slice(2);
if (!dirs.length) throw Error('Supply at least one output directory');
const json = file => JSON.parse(readFileSync(file, 'utf8'));
const round = n => Math.round(n * 100) / 100;
const rank = (list, q) => list[Math.ceil(list.length * q) - 1];
const counters = rows => {
  const values = key => {
    const ns = rows.map(t => t[key]).sort((a,b) => a-b);
    return [round(ns.reduce((sum,n)=>sum+n, 0)/ns.length),rank(ns,.95)];
  };
  return {n:rows.length, callsMean95:values('calls'),trianglesMean95:values('triangles')};
};
const times = rows => {
  const series = key => rows.map(t => t[key]).sort((a,b) => a-b);
  const ms = series('dt');
  const range = k => [.5, 1].map(q => rank(series(k), q));
  return {
    frames:rows.length, ms50_95_99_max:[.5,.95,.99,1].map(p=>round(rank(ms,p))),
    over33:ms.filter(t=>t>33).length, over50:ms.filter(t=>t>50).length,
    calls50_max:range('calls'), triangles50_max:range('triangles'),
  };
};
for (const dir of dirs) {
  const name=basename(dir), live=join(dir,'trace.json');
  if (!existsSync(live)) {
    for (const { id, view, draws, triangles, pixels, page, pageSlow, whole, wholeSlow } of json(join(dir,'gaps','measures.json')))
      console.log(name, id, view, draws, triangles, pixels, page, pageSlow, whole, wholeSlow);
    continue;
  }
  const record=json(live);
  const { route, layout, warnings, errors, failure, stats, trace, frames }=record;
  console.log(name, route, layout, JSON.stringify({ warnings, errors, failure, stats, final:trace.at(-1) }));
  if (trace.length) console.log(name,'trace',JSON.stringify(counters(trace)));
  if (frames?.length) console.log(name,'rest',JSON.stringify(counters(frames)));
  if (frames?.length) console.log(name, JSON.stringify(times(frames)));
  for (const [step, p] of Object.entries(record)) {
    if(!p?.at || typeof p.at !== 'object') continue;
    const {x,y,z,yaw,pitch,calls,triangles,hp}=p.at;
    const lots=(p.lots??[]).filter(l=>l.cast).map(l=>[l.full,l.range]);
    console.log(step, [x,y,z,yaw,pitch,p.hour].map(round).join(','), calls, triangles, hp, p.coins,
      p.found?'opened':'sealed', p.shade?.visible ? p.shade.count/3 : '–', JSON.stringify(lots));
  }
}
