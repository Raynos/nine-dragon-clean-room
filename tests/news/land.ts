// Nine made-up districts, three by three, for news to travel over until the city has its own (districts/<id>/share.json: near).
export const ROWS = [['kites', 'orchard', 'tower'], ['stairs', 'square', 'temple'], ['river', 'foundry', 'drains']] as const;
export type District = (typeof ROWS)[number][number];
export const DISTRICTS: readonly District[] = ROWS.flat();
/** next door is what shares a side */
export const NEAR = Object.fromEntries(ROWS.flatMap((row, r) => row.map((id, c) => [id, [ROWS[r - 1]?.[c], ROWS[r + 1]?.[c], row[c - 1], row[c + 1]].filter(Boolean)]))) as unknown as Readonly<Record<District, readonly District[]>>;
