// Where missions 1 to 6 go in the city, stop by stop, out of the game's own files: the same constants the missions stand their people on. Between two stops the
// survey walks over the game's floors; a leg in `flies` goes through the air (a cable car, a glide, a hook), so there it goes straight.
const named = (name, p) => ({ name, x: p.x, y: p.y, z: p.z });

/** `load`: a file of the repo, as the game has it; `cards`: every district's card */
export async function stations(load, cards) {
  const spot = (id, name) => { const s = cards.find((c) => c.id === id)?.spots?.[name]; if (!s) throw new Error(`no spot ${id}/${name}: a mission of the survey goes there`); return named(`${id}/${name}`, s.at); };
  const [{ LIES }, line, rent, m4, m5, m6] = await Promise.all(['src/kit/wreck-hall.ts', 'src/one/m1/line.ts', 'src/one/stories/city/the-rent.ts', 'src/one/m4/where.ts', 'src/one/m5-where.ts', 'src/one/m6/where.ts'].map(load));
  const to = (door, m) => door.to(m.at.x, m.at.y, m.at.z), car = (z) => named(`the cable car at z ${z}`, { x: line.X, y: line.FLOOR, z }), market = named('Night Market, the hall', LIES), corners = (all, what) => [all[0], all[all.length >> 1], all.at(-1)].map((p, i) => named(`${what} ${i + 1}`, p));
  const { tea, footbridge } = rent.story.ways;
  return [
    { mission: 1, stops: [spot('dragon-gate', 'stop'), spot('dragon-gate', 'start'), car(line.STOPS.home), car(line.STOPS.out), market], flies: [2, 3] },
    { mission: 2, stops: [market, spot('red-door', 'stop')], flies: [] },
    { mission: 2, stops: [named('the cliff', rent.ROADSIDE.at), ...corners(tea, 'the way to the tea house'), ...corners(footbridge, 'the way to the footbridge'), spot('station-road', 'travel')], flies: [] },
    { mission: 2, stops: [spot('station-road', 'travel'), spot('kitchen-line', 'station'), named('the seat by the wreck', rent.WAITS.at), spot('red-door', 'foot')], flies: [0] },
    { mission: 3, stops: [spot('red-door', 'foot'), spot('red-door', 'stair'), spot('red-door', 'door')], flies: [] },
    { mission: 4, stops: [spot('red-door', 'door'), named('the table on the roof', m4.TABLE.at), named('over the gorge', m4.OUT), named('the first landing', m4.DOWN[0].at), named('the market\'s bridge', m4.DOWN[1].at), named('the flooded hall', to(m4.HALL_DOOR, m4.HALL_MARKS.foot)), spot('red-door', 'door')], flies: [0, 1, 2, 3] },
    { mission: 5, stops: [named('home', m5.HOME.at), named('the hole in the roof', to(m5.HOLE, m5.HOLE_MARKS.start)), spot('hum-street', 'stop'), named('the street door of the switches', m5.STREET_DOOR), named('the switches', to(m5.SWITCH, m5.SWITCH_MARKS.inside))], flies: [0, 1, 3] },
    { mission: 5, stops: [named('the street door of the switches', m5.STREET_DOOR), spot('hum-street', 'stop'), spot('red-door', 'door'), named('the roof at nine', to(m5.PARAPET, m5.ROOF_MARKS5.roof))], flies: [2] },
    { mission: 6, stops: [spot('red-door', 'door'), named('the foot of the block', to(m6.ROOF_AT, m6.ROOF_MARKS.foot)), named('the roof of the block', to(m6.ROOF_AT, m6.ROOF_MARKS.doorway)), named('the street after the fall', to(m6.HEAP_AT, m6.HEAP_MARKS.start)), spot('red-door', 'foot')], flies: [1, 2] },
  ];
}
