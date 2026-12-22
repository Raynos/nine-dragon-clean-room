// The finished heads of src/faces for the people of mission 2. Whoever has none yet keeps the plain one, and gets his own the day its folder is there.
import { Worn } from '../../faces/worn';
import type { Hero } from '../../hero/hero';

const HERE = import.meta.glob('../../faces/heads/*/head.json');
export async function head(body: Hero, name: string): Promise<void> {
  if (!(`../../faces/heads/${name}/head.json` in HERE)) return;
  await Worn.on(body, name, { close: true }).catch((e: unknown) => { console.warn(`the head of ${name} does not come:`, e); });
}
