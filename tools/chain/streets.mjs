// What stands in the streets because of what he did, beside what his story asks for. The game keeps a list of its own for that (src/zone/street.ts, made cheaper on 24 December 2026);
// here the same rule is worked out from the book each time, the slow way, so that a mistake in the quick one is seen.
//   (in the page) streetsNow(window.one.visit) -> { stands: ['place: what, what'], unlike: ['place: stands ..., his story asks for ...'] }
// While he is near, a place keeps its old face until he has gone: at the end of a mission one that is unlike can be right, just after the page has opened none can.

/** (it goes into the page as text: it uses nothing from out here) */
export function streetsNow({ quests, streets }) {
  const all = [...quests.book.quests.flatMap((q) => q.street ?? []), ...quests.book.leaves.streets], stands = [], unlike = [], words = (list) => list.join(', ') || 'nothing';
  for (const at of new Set(all.map((s) => s.at))) {
    const looks = all.filter((s) => s.at === at).flatMap((s) => s.looks.find((l) => quests.holds(l.when)) ?? []), due = [...new Set(looks.flatMap((l) => l.shows))].sort(), is = [...streets.at(at)];
    if (is.length) stands.push(`${at}: ${words(is)}`); if (is.join() !== due.join()) unlike.push(`${at}: stands ${words(is)}, his story asks for ${words(due)}`);
  }
  return { stands, unlike };
}
/** (in the page) the same for the page's own game, or null while there is none */
export const asks = `(() => { const v = window.one?.visit; return v?.streets && v.quests ? (${streetsNow})(v) : null; })()`;
