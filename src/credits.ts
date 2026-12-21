// Who the game must thank, and how. The credits page shows every entry as it is written; a voice licence asks for the first.
export interface Credit { what: string; text: string; /** the licence asks for it: it may not be left out or reworded */ must?: boolean }
export const CREDITS: readonly Credit[] = [
  { what: 'Voices', text: 'Built with Fish Audio', must: true },
  { what: 'Seven’s table', text: 'Board and pieces by Foundry · Noto Serif CJK HK' },
];
