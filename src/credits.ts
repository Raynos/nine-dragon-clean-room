// Who the game must thank, and how. The credits page shows every entry as it is written; a voice licence asks for the first.
export interface Credit { what: string; text: string; /** the licence asks for it: it may not be left out or reworded */ must?: boolean }
export const CREDITS: readonly Credit[] = [
  { what: 'Voices', text: 'Built with Fish Audio', must: true },
  { what: 'Music', text: 'MiniMax-Music3. This music is machine-made.', must: true },
  { what: 'Sound effects', text: 'MOSS-SoundEffect v2 by OpenMOSS (Apache 2.0)' },
  { what: 'Recorded sounds', text: 'Kenney · TinyWorlds · rubberduck, from OpenGameArt (CC0)' },
  { what: 'New voices', text: 'VoxCPM2 by OpenBMB (Apache 2.0). Made from written descriptions. We gave the models no recording of a real person.' },
  { what: 'Music in layers', text: 'Demucs (code MIT; the model’s own terms are unclear)' },
  { what: 'Seven’s table', text: 'Board and pieces by Foundry · Noto Serif CJK HK' },
  { what: 'Hills beyond the harbour', text: 'SRTM data courtesy of the U.S. Geological Survey · Mapzen Terrain Tiles. Adapted to the fictional city.' },
];
