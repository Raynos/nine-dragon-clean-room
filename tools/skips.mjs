// On GitHub no test is left out in silence. The one that leaps at every railing had been: 83 of its 85 cases asked for the city's file, which was not there, and the run was green
// for days. So after each run (tools/green.mjs --here, on GitHub) every case that was left out has to be on this list, with its reason. Is something missing there, then fetch it
// in .github/workflows/tests.yml; a line here is only for what does not belong in that run.
const MAC = 'only for the Mac that many share', HAND = 'a tool that one starts by hand', SLOW = 'by hand with KITE_CITY: 15 to 22 minutes on the busy Mac';
/** file: why, or [the names that may be left out, why] */
export const MAY = {
  'tests/tools/room.test.ts': MAC, 'tests/tools/pack.test.ts': MAC, 'tests/tools/quiet-window.test.ts': MAC, 'tests/tools/test-line.test.ts': MAC, 'tests/tools/epic.test.ts': MAC,
  'tests/one/again.test.ts': HAND, 'tests/zone/in-the-worker.test.ts': HAND,
  'tests/zone/rails-hold.test.ts': [/: leaps at every edge of a floor$|^the edges are written$|: where a floor ends over a drop and nothing stands there$|^the city is here to be tried$|: nobody runs over a railing$|: the arrow's ways against what is solid$|: between two railings$|: railings one only sees$|: he walks into its fronts$/, `${HAND}, or gaps.yml does`],
  'tests/zone/arrow-held.test.ts': `${HAND}, or gaps.yml does: it runs for minutes over the whole city`,
  'tests/zone/arrow-leads.test.ts': 'gaps.yml does it, with LEADS=1, till the floors of the whole city are felt anew',
  'tests/zone/ghosts.test.ts': 'it has a run of its own: ghosts.yml',
  'tests/zone/floors-on-phones.test.ts': [/^which floors a district lays down outside its box$/, `${HAND}, with BAKE=1: it writes the list of those floors`],
  'tests/districts/kite-roofs-edges.test.ts': [/^the kite ridge |^the edges of the Kite Roofs /, SLOW], 'tests/districts/kite-roofs-six.test.ts': [/^flies his whole round between all that stands there/, SLOW], 'tests/districts/kite-roofs.test.ts': [/^on foot /, SLOW],
  'tests/air/plan.test.ts': 'STILL MISSING: a Python with the planner\'s packages',
};

/** `found`: what vitest's JSON says. Gives what was left out and may not: [{ file, names }], and how many may */
export function skipsOf(found, folder, may = MAY) {
  const bad = []; let fine = 0;
  for (const { name, assertionResults } of found.testResults) {
    const file = name.replace(`${folder}/`, ''), rule = may[file], left = assertionResults.filter((a) => ['skipped', 'pending', 'disabled'].includes(a.status)).map((a) => a.fullName.trim()), names = left.filter((n) => !(Array.isArray(rule) ? rule[0].test(n) : rule));
    fine += left.length - names.length; if (names.length) bad.push({ file, names });
  }
  return { bad, fine };
}
