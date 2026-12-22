import { browser, type Shelf } from '../zone/saves';

/** a test page keeps its saves apart from everybody's, under its own name */
export async function apart(name: string): Promise<Shelf | null> {
  const store = await browser(), key = (k: string): string => `test-${name}.${k}`;
  return store && { getItem: (k) => store.getItem(key(k)), setItem: (k, v) => store.setItem(key(k), v), removeItem: (k) => store.removeItem(key(k)) };
}
