// Who can be heard in a street, by the names the voices are cast under.
/** `voice`: for whoever casts it. The names are what the subtitles call them */
export const STREET_VOICES = {
  bun: { name: 'Bun seller', voice: 'Woman, fifties. Big carrying market voice, warm, quick, always busy with her hands.' },
  skewer: { name: 'Skewer man', voice: 'Man, thirties. Bright, cheeky patter over a hot grill, a little hoarse from shouting.' },
  tout: { name: "Dentist's tout", voice: 'Man, forties. Smooth and confiding, a salesman; sounds as if every word is a favour to you.' },
  granny: { name: 'Granny', voice: 'Woman, late seventies. Dry, small, slow voice. Misses nothing and is surprised by nothing.' },
  tiles: { name: 'Mahjong player', voice: 'Man, sixties. Lazy baritone, half his mind on the tiles. Sure there is a simple reason for everything.' },
  shop: { name: 'Shop girl', voice: 'Woman, early twenties. Quick and light, likes a story, lowers her voice for the good part.' },
  porter: { name: 'Porter', voice: 'Man, late twenties. Out of breath, good-natured, plain. Always carrying something heavy.' },
  station: { name: 'Station', voice: 'Woman, recorded announcement. Clear, even and polite; every word the same size. Says it once.' },
} as const;
export type StreetVoiceId = keyof typeof STREET_VOICES;
