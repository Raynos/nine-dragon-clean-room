// Reads the build plans' tables: which rows exist, what they need, and what state they are in.
export const REMAKE = 'docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-29-codex-v3-remake-PLAN.md';
/** The open zone and earlier work have separate histories for matching names. */
export const PLAN = 'docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-22-opus-open-zone-PLAN.md';
/** The one before it, kept for the names the new one doesn't have. Its D1 to D24 were other work: the new plan's count. */
export const BEFORE = 'docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-22-opus-both-hands-mega-build-PLAN.md';

/** Every row of every table that has the columns Row, Needs and State: Map of id to { id, work, needs, state }. */
export function rows(plan) {
  const found = new Map();
  let columns = null;
  for (const line of plan.split('\n')) {
    if (!line.startsWith('|')) { columns = null; continue; }
    const cells = line.split('|').slice(1, -1).map((cell) => cell.trim());
    if (cells.includes('Row') && cells.includes('Needs') && cells.includes('State')) { columns = cells; continue; }
    if (!columns || !/^[A-Z]\d+[a-z]?$/.test(cells[0])) continue;
    const cell = (name) => cells[columns.indexOf(name)] ?? '';
    found.set(cells[0], { id: cells[0], work: cell('Work') || cells[1], needs: cell('Needs'), state: cell('State') });
  }
  return found;
}

const parts = (id) => { const [, letter, number, step] = id.match(/^([A-Z])(\d+)([a-z]?)$/); return { letter, number: Number(number), step }; };

/** The rows a Needs cell names. "B7" means all of B7a to B7d, "G3–G5" all three. `unclear` holds what it cannot read. */
export function needed(cell, all) {
  const ids = new Set(), unclear = [];
  for (const part of cell.split(',').map((text) => text.trim()).filter((text) => text && !/^[—–-]$/.test(text))) {
    const match = part.match(/^([A-Z]\d+[a-z]?)(?:\s*[–-]\s*([A-Z]\d+[a-z]?))?$/);
    if (!match) { unclear.push(part); continue; }
    const from = parts(match[1]), to = parts(match[2] ?? match[1]);
    const inside = [...all.keys()].filter((id) => {
      const at = parts(id);
      if (at.letter !== from.letter || at.number < from.number || at.number > to.number) return false;
      if (at.number === from.number && from.step && at.step < from.step) return false;
      return !(at.number === to.number && to.step && at.step > to.step);
    });
    if (inside.length) for (const id of inside) ids.add(id); else unclear.push(part);
  }
  return { ids: [...ids], unclear };
}

/** The newest commit that names each row at the end of its subject. A commit for "W2" counts for W2a to W2d. */
export function landed(log, all) {
  const found = new Map();
  for (const line of log.split('\n')) {
    const [, hash, names] = line.match(/^(\w+) .*\(([A-Z]\d+[a-z]?(?:, ?[A-Z]\d+[a-z]?)*)\)$/) ?? [];
    for (const name of names?.split(/, ?/) ?? []) for (const id of needed(name, all).ids) if (!found.has(id)) found.set(id, hash);
  }
  return found;
}

/**
 * May this row start? { yes, says: [lines] }. `goOn` is the lead's word that landed work may be built on. `before`, { plan, since },
 * is the plan before this one, asked for names this one doesn't have; `since` is the commit that brought this plan. Until then a
 * name of both meant the old row, and from there on it means this one's.
 */
export function mayStart(id, plan, log, goOn = false, before = null) {
  if (before) {
    const now = rows(plan), lines = log.split('\n'), cut = lines.findIndex((line) => before.since && line.startsWith(`${before.since} `)), fresh = cut < 0 ? lines : lines.slice(0, cut);
    if (now.has(id) || !rows(before.plan).has(id)) return mayStart(id, plan, fresh.join('\n'), goOn);
    const ofNew = (line) => (line.match(/\(([^()]*)\)$/)?.[1].split(/, ?/) ?? []).some((name) => now.has(name));
    const answer = mayStart(id, before.plan, lines.filter((line, i) => i >= fresh.length || !ofNew(line)).join('\n'), goOn);
    return { ...answer, says: [`${id} is a row of the plan before (${BEFORE}). The one we build is ${PLAN}.`, ...answer.says] };
  }
  const all = rows(plan), row = all.get(id), says = [];
  if (!row) return { yes: false, says: [`${id} is not a row of the plan.`] };
  if (row.state === 'Waits') return { yes: false, says: [`${id} is marked Waits: ${row.work}. It belongs to a later stage; the lead opens it.`] };
  if (row.state !== 'Open') return { yes: false, says: [`${id} is marked ${row.state || 'nothing'}, not Open: ${row.work}.`] };
  const done = landed(log, all), { ids, unclear } = needed(row.needs, all);
  let yes = true;
  for (const need of ids) {
    const { state } = all.get(need), hash = done.get(need);
    if (state === 'Done') says.push(`  ${need}: Done.`);
    else if (state === 'Built' && goOn) says.push(`  ${need}: built, not proven live yet. You say the lead lets this row go on.`);
    else if (hash && goOn) says.push(`  ${need}: landed in ${hash}, not passed yet. You say the lead lets this row go on.`);
    else {
      yes = false;
      says.push(state === 'Built' ? `  ${need}: built, but not proven live yet. If the lead or your brief says to go on, add --lead-says-go.` : hash ? `  ${need}: landed in ${hash}, but not passed yet. If the lead or your brief says to go on, add --lead-says-go.` : `  ${need}: marked ${state}, and nothing has landed.`);
    }
  }
  for (const text of unclear) { yes = false; says.push(`  "${text}": cannot be read as a row. Ask the lead.`); }
  says.unshift(ids.length || unclear.length ? `${id} needs ${row.needs}:` : `${id} needs nothing.`);
  if (done.has(id)) says.push(`Note: work on ${id} has landed already, in ${done.get(id)}. Make sure nobody else has it.`);
  return { yes, says };
}
