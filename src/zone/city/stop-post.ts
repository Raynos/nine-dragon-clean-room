// Where the post of a travel stop stands. He looks at the district as he comes out, and nothing of ours may stand before it: so the post stands level with
// the lens, beside it, and he sees it when he turns round. Where there is no floor behind him it stands at the edge of what he sees.
interface Out { readonly at: { readonly x: number; readonly y: number; readonly z: number }; /** the way he looks */ readonly facing: number }
/** m: to his right (left: less than 0), and behind him. The lens is 4.2 m behind him */
export type Beside = readonly [side: number, back: number];
export const BEHIND: Beside = [1.5, 4.2];
/** its place in the city: the usual one, unless the district's chart.json has another (`post`), for a wall, a drop or a step is behind him there. 2.9 m to the side is 32 degrees off the middle, of the 41 the picture shows.
 *  Where two streets of a district both have a `stop`, the chart names the one it means by its street as well: `ring-foot/stop` */
export const besideOf = (own: Readonly<Record<string, readonly number[]>> | undefined, name: string, street = ''): Beside => ((own?.[`${street}/${name}`] ?? own?.[name]) as Beside | undefined) ?? BEHIND;
export function postAt({ at, facing }: Out, [side, back]: Beside): readonly [number, number, number] {
  const s = Math.sin(facing), c = Math.cos(facing); return [at.x - c * side - s * back, at.y, at.z + s * side - c * back];
}
