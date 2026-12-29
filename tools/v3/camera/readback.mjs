// Summarise the renderer's own last frame, not what the spring asked for.
// NDC runs from -1 to +1. Height is in fractions of the viewport height.
const count = (list, flag) => list.reduce((n, p) => n + Number(!!flag(p)), 0);
const span = (list, get) => {
  const values = list.map(get).filter(Number.isFinite);
  return values.length ? [Math.min(...values), Math.max(...values)] : null;
};
const hidden = p => !p.drawn || !p.head.inFrame || !p.chest.inFrame || p.head.afterCut !== null || p.chest.afterCut !== null;
export function describe(list) {
  const feet = list.filter(p => p.grounded);
  const fighting = list.filter(p => p.striking);
  const pulls = list.filter(p => p.peak?.suspect);
  const surveys = list.filter(p => !p.film);
  return {
    count: list.length, fov: span(list, p => p.fov), arm: span(surveys, p => p.arm), requested: span(surveys, p => p.boom),
    actual: span(surveys, p => p.actual), side: span(surveys, p => p.side), near: span(list, p => p.near),
    frames: surveys.reduce((n, p) => n + (p.frames ?? 0), 0), pulls: pulls.map(p => p.peak),
    bodyHeight: span(list.filter(p => p.head.inFrame && p.soles.inFrame), p => (p.head.y - p.soles.y) / 2),
    behind: count(surveys, p => p.behind), inside: count(list, p => p.inside), touches: count(list, p => p.touches),
    shoulderContacts: count(surveys, p => p.shoulderTouches),
    freeLeft: span(surveys, p => p.shoulders?.left), freeRight: span(surveys, p => p.shoulders?.right),
    inputHits: count(surveys, p => p.inputRay && p.inputRay.hit !== null),
    centre: count(list, p => p.centre !== null && p.centre < 4), blockedBeforeCut: count(list, p => p.head.blocked !== null || p.chest.blocked !== null),
    blockedAfterCut: count(list, p => p.head.afterCut !== null || p.chest.afterCut !== null), hidden: count(list, hidden),
    drawn: count(list, p => p.drawn), ground: feet.length, feetVisible: count(feet, p => p.soles.inFrame && p.soles.afterCut === null),
    striking: fighting.length, handVisible: count(fighting, p => p.hand.inFrame && p.hand.afterCut === null),
    hook: count(list, p => p.hook), engaged: count(list, p => p.hook?.engaged),
    lineClear: count(list, p => p.hook?.clear),
    hookVisible: count(list, p => p.hook?.aim.inFrame && p.hook.aim.afterCut === null),
    landingVisible: count(list, p => p.hook?.land.inFrame && p.hook.land.afterCut === null),
    targeting: count(list, p => p.target), targetVisible: count(list, p => p.target?.chest.inFrame && p.target.chest.afterCut === null),
    tells: list.flatMap(p => p.attackers ?? []).length,
    tellsVisible: list.flatMap(p => p.attackers ?? []).filter(a => a.chest.inFrame && a.chest.afterCut === null).length,
    calls: span(list, p => p.draws), triangles: span(list, p => p.triangles),
  };
}

// Invert the production lookout's boom and shoulder. This checks the seat
// identity independently of a prompt or a prior visit which already paid.
export function seatOf({ eye, yaw }) {
  return {
    x: eye.x - 3 * Math.sin(yaw) - .7 * Math.cos(yaw),
    y: eye.y - 2.5,
    z: eye.z - 3 * Math.cos(yaw) + .7 * Math.sin(yaw),
  };
}

export function cover(trace) {
  const follow = trace.filter(p => !p.film), modes = {
    follow, glide: follow.filter(p => p.state === 'glide'), fights: follow.filter(p => p.fighting),
    air: follow.filter(p => !p.grounded), film: trace.filter(p => p.film), hooks: follow.filter(p => p.hook?.engaged),
  };
  const gaps = trace.slice(1).map((s, i) => s.ms - trace[i].ms);
  return { maxGapMs: Math.max(0, ...gaps), ...Object.fromEntries(Object.entries(modes).filter(([, rows]) => rows.length).map(([mode, rows]) => [mode, describe(rows)])) };
}

// Check beginning, sweep and release against the named mark. A screenshot
// of a good moment or a second nearby Look out prompt cannot stand in for it.
export function inspect(trace, { p, from, to, down = .1 }) {
  const movie = trace.filter(t => t.film);
  if (!movie.length) return { problems: ['no pan'] };
  const seat = frame => {
    const at = seatOf(frame);
    return Math.hypot(at.x - p.x, at.y - p.y, at.z - p.z);
  };
  const wrong = movie.filter(t => seat(t) > .01 || Math.abs(t.pitch + down) > .001 || t.fov !== 55);
  const arc = movie.map(t => (t.yaw - Math.PI - from) / (to - from));
  const first = arc[0], last = arc.at(-1), backwards = arc.some((a, i) => i && a < arc[i - 1] - .001);
  const gap = Math.max(0, ...movie.slice(1).map((t, i) => t.ms - movie[i].ms));
  const result = describe(movie);
  const problems = [];
  if (wrong.length) problems.push('lens or seat');
  if (backwards || Math.abs(first) > .02 || Math.abs(last - 1) > .02) problems.push('partial sweep');
  if (gap > 250) problems.push('sampling gap');
  if (result.blockedAfterCut) problems.push('body ray');
  if (result.centre) problems.push('foreground');
  if (result.inside) problems.push('inside');
  if (result.touches) problems.push('22 cm contact');
  if (result.hidden) problems.push('player');
  return { problems, first, last, gap, duration: movie.at(-1).ms - movie[0].ms, ...result };
}
