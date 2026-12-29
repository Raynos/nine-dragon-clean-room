// Keep the strings exactly as stored. Continue readers accept them and the
// last-good copies can be compared without normalizing a second time.
const allowed = /^test-one\.(?:both-hands\.(?:hero|mine|city)\.1(?:\.was)?|stood|stay|world|shown|heard)$/;

export function record(storage, n, beat) {
  // Load counters, machine-specific options and independent wall-clock markers
  // do not belong in a campaign handoff.
  const kept = Object.fromEntries(Object.entries(storage).filter(([key]) => allowed.test(key)));
  const part = name => {
    const raw = kept['test-one.both-hands.' + name + '.1'];
    if (typeof raw !== 'string') return null;
    try { return JSON.parse(raw)?.parts; } catch { return null; }
  };
  const mine = part('mine'), hero = part('hero'), mission = 'm' + n;
  const done = mine?.story?.over ?? [], at = mine?.beat?.at;
  if (hero?.ease?.level !== 'normal' || !hero.person || !Array.isArray(done) || !Number.isInteger(n) || n < 1) return null;
  if (beat && (at?.[mission] !== beat || at[mission + ' amid'] !== 'yes')) return null;
  const through = beat ? n - 1 : n;
  for (let i = 1; i <= through; i++)
    if (!done.some(x => x.id === 'm' + i && x.how === 'done')) return null;
  if (done.some(x => /^m\d+$/.test(x.id) && +x.id.slice(1) > through)) return null;
  const { level, xp, coins, played } = hero.person;
  return {
    row: 'Continue', mission, ...(beat ? { beat } : { after: mission }),
    source: 'Continuous drawless bot with normal difficulty', kept,
    player: { level, xp, coins, played },
  };
}
