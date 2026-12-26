// The work list, the worst first, on foot and from the air by their weight: one line for each cube, so that a lane takes its share by a filter. In the .tsv the lanes stand between commas in the first column, first the one with the most to do:
//   awk -F'\t' '$1 ~ /(^|,)things(,|$)/' ways-1-6.tsv
const SAYS = { 'picture of a room': 'pictures of rooms behind glass', 'picture of a shop': 'pictures of shops', 'one-colour part': 'district parts of one colour', 'painted roof': 'bare roofs', 'baked towers': 'plain baked towers' };
/** what is missing beside what is drawn, and whose it is */
const LACK = { people: ['nobody who is always there within 40 m', 'people'], lamp: ['no lamp in sight', 'light'], bare: ['empty floor', 'things'] };

/** `cubes`: with missions, legs and how bad; `laneOf` and `real`: of a kind, by its name; `nameOf`: a district's */
export function worklist(cubes, { laneOf, real, nameOf }) {
  const rows = cubes.map((c) => {
    // (under 3% of what is seen there, or 10 m2, is nobody's first work)
    const least = Math.max(10, c.m2 * .03), poor = c.seen.filter(([n, a]) => !real(n) && a >= least), m2 = Object.fromEntries(Object.entries(c.lanes).filter(([, a]) => a >= least).sort((a, b) => b[1] - a[1]).map(([l, a]) => [l, Math.round(a)])), lacks = c.lack.filter((w) => LACK[w]).map((w) => LACK[w]);
    // (a lane may have only small things there, none of them worth a word, and together they are)
    const named = new Set(poor.map(([n]) => laneOf(n))), small = Object.entries(m2).filter(([l]) => !named.has(l)).map(([l, a]) => `many small things ${a} m2 (${l})`);
    const wrong = [...poor.map(([n, a]) => `${SAYS[n] ?? n.replace('city: ', 'plain ')} ${Math.round(a)} m2 (${laneOf(n)})`), ...small, ...lacks.map(([w, l]) => `${w} (${l})`)];
    return { id: c.id, lanes: [...new Set([...Object.keys(m2), ...lacks.map(([, l]) => l)])], state: c.passed ? 'seen and passed' : c.state, bad: c.bad, district: c.of, name: c.of ? nameOf(c.of) : null, place: (c.stands ?? c.mid).map(Math.round), stands: !!c.stands, missions: c.missions, way: c.legs[0] ?? '', real: c.real, would: c.then?.real ?? null, sees: c.view?.standIn ?? null, air: c.fly?.standIn ?? null, share: c.share, m2, wrong: wrong.length ? wrong : ['nothing by data: somebody has to look at it'] };
  }).sort((a, b) => b.bad - a.bad || a.real - b.real);
  const head = ['lanes', 'id', 'state', 'x y z', 'district', 'missions', 'on the way', 'real %', 'would be %', 'stand-in seen on foot %', 'and from the air %', 'what is wrong'];
  const line = (r) => [r.lanes.join(',') || 'look', r.id, r.state, `${r.place.join(' ')}${r.stands ? '' : ' (in the air)'}`, r.name ? `${r.name} (${r.district})` : 'none', r.missions.join(','), r.way, r.real, r.would ?? '', r.sees ?? '', r.air ?? '', r.wrong.join('; ')].join('\t');
  return { rows, tsv: `${[head.join('\t'), ...rows.map(line)].join('\n')}\n` };
}
