/** One file of project/looks/. Its name is the id. tools/ship/checks/looks.mjs holds the rules. */
export interface Look {
  id: string; row: string; title: string; on: string;
  state: 'waiting' | 'yes' | 'no' | 'try' | 'shown';
  says?: string; question?: string; commit?: string;
  link?: string; film?: string; pictures?: { file: string; says: string }[];
  answer?: string; changes?: string;
}

const files = import.meta.glob<Omit<Look, 'id'>>('../../project/looks/*.json', { import: 'default', eager: true });

/** The newest first. */
export const looks: Look[] = Object.entries(files)
  .map(([path, look]) => ({ ...look, id: path.split('/').pop()!.replace('.json', '') }))
  .sort((a, b) => b.on.localeCompare(a.on));
