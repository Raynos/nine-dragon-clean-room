// Has he been told of a district yet? Its travel stop counts as found once some mission is done (`known` in its chart.json), and before that nothing names it.
interface Sheet { known?: Readonly<Record<string, string | true>> }
const files = import.meta.glob<Sheet>('../../districts/*/chart.json', { eager: true, import: 'default' });
/** true as well for one that says nothing of it: he finds it on foot */
export function knows(district: string, done: (mission: string) => boolean): boolean { const all = Object.values(files[`../../districts/${district}/chart.json`]?.known ?? {}); return !all.length || all.some((m) => m === true || done(m)); }
