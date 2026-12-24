// What each district sounds like by itself. `bed`: how much of the layers that go on all the time (src/one/sound.ts, LAYERS); what is left out stays as it is
// at that height in the whole city (src/one/city-bed.ts). `calls`: small sounds of its own (src/sound/calls.ts), [which, least and most s between two, and where:
// spots of its card; none: somewhere round him]. A part of a district sounds like the whole one until it has a line of its own.
import type { CallId } from '../sound/calls';

export interface Hears { readonly bed?: Readonly<Partial<Record<'market' | 'town' | 'hum' | 'below' | 'drips' | 'wind' | 'pumps' | 'inside' | 'hush' | 'rain', number>>>; readonly calls?: readonly (readonly [id: CallId, least: number, most: number, at?: readonly string[], loud?: number])[] }
export const HEARD: Readonly<Record<string, Hears>> = {
  'dragon-gate': { bed: { market: .6, below: .09 }, calls: [['bell', 26, 55, ['incense']], ['cup', 6, 15, ['tea', 'noodles']], ['small-bell', 18, 40]] },
  'west-market': { bed: { market: .72, wind: .16 }, calls: [['pulley', 9, 22, ['hoist']], ['wood', 7, 18, ['loads', 'rice']], ['cup', 9, 20, ['tea', 'noodles']]] },
  'porters-row': { bed: { market: .5, town: 1.1, drips: .1 }, calls: [['wood', 5, 13, ['hall']], ['cloth', 9, 21], ['chopsticks', 9, 22, ['noodles']]] },
  'kitchen-line': { bed: { market: .62, hum: .08 }, calls: [['cleaver', 6, 15, ['food', 'noodle-wall']], ['sizzle', 6, 14, ['food', 'shop']], ['plates', 9, 21, ['square']], ['steam', 14, 30, ['shop']]] },
  'red-door': { bed: { market: .26, town: 1.1, drips: .12 }, calls: [['plates', 10, 24, ['lane', 'noodles']], ['drop', 6, 15], ['cloth', 14, 30, ['roof']]] },
  'mask-yard': { bed: { market: .34, town: 1.2, wind: .1 }, calls: [['bell', 18, 40, ['camp'], .8], ['wood', 7, 17, ['camp'], 1.3], ['cup', 12, 26, ['tea']]] },
  'drowned-market': { bed: { market: .1, below: .24, drips: .52, hum: .07 }, calls: [['drop', 3, 9], ['wood', 11, 26, ['boat', 'hall']]] },
  'hum-street': { bed: { market: .16, hum: .19, town: .9 }, calls: [['tuning', 16, 36, ['radio']], ['click', 4, 11, ['meter', 'shop']]] },
  'the-well': { bed: { market: .42, below: .11, drips: .12 }, calls: [['pulley', 7, 18, ['rope']], ['small-bell', 14, 32], ['cup', 12, 26, ['noodles']]] },
  'coffin-row': { bed: { market: .22, town: .6, inside: .1 }, calls: [['cloth', 9, 22], ['wood', 12, 28], ['cup', 14, 30, ['tea']]] },
  'temple-street': { bed: { market: .07, drips: .16, below: .2, hush: .4 }, calls: [['bell', 16, 36, ['burial', 'hollow']], ['gold-hammers', 9, 22, ['trader', 'paper']]] },
  riverside: { bed: { market: .34, pumps: .4, drips: .14 }, calls: [['wood', 6, 16, ['quay', 'steps']], ['siren', 70, 140, undefined, .5]] },
  foundry: { bed: { market: .1, below: .28, drips: .08 } },
  'black-streets': { bed: { market: .03, pumps: .42, drips: .36, below: .24, hum: .05 }, calls: [['drop', 5, 13], ['rope', 16, 38, ['deck', 'edge']]] },
  'first-station': { bed: { market: .24, below: .36, drips: .1 }, calls: [['chopsticks', 4, 11, ['story', 'noodles']], ['cup', 7, 17, ['story']], /* (behind the shut red doors the wheels go round) */ ['thud', 3.4, 3.4, ['doors'], 1.2]] },
  'first-station-wheels': { bed: { below: .5, pumps: .5, drips: .3 }, calls: [['thud', 3.4, 3.4, ['start']], ['drop', 3, 8], ['rope', 14, 30]] },
  'night-market': { bed: { market: .85, hum: .13 }, calls: [['sizzle', 5, 12, ['noodles', 'fish']], ['cleaver', 10, 24, ['fish', 'scale-fish']], ['cup', 9, 20, ['tea']]] },
  'white-wards': { bed: { market: .08, hum: .12, pumps: .3, town: .5 }, calls: [['click', 2.4, 2.4, ['ward', 'pumps'], 1.3], ['steam', 9, 21, ['pumps']], ['wood', 24, 50]] },
  'hanging-village': { bed: { market: .14, wind: .19, town: 1.2 }, calls: [['rope', 6, 16], ['mallet', 16, 36, ['work']], ['plates', 18, 40, ['kitchens']]] },
  'steel-door': { bed: { market: .06, wind: .2, town: 1, hum: .22, pumps: .12 }, /* (engine 4's heart behind the steel) */ calls: [['thud', 5.2, 5.2, ['door'], .8], ['rope', 9, 22, ['edge']]] },
  'sparrow-town': { bed: { market: .3, wind: .15 }, calls: [['hammer', 8, 19, ['forge', 'strip']], ['cup', 12, 28, ['supper', 'noodles']]] },
  'bird-market': { bed: { market: .44, wind: .12, town: .9 }, calls: [['trill', 3, 8], ['chirp', 2.2, 6], ['trill', 5, 12, ['contest'], 1.3], ['chirp', 4, 10, ['tea', 'stop']], ['wings', 9, 22], ['cup', 12, 26, ['tea']]] },
  'east-stairs': { bed: { market: .2, wind: .19, town: 1.1 }, calls: [['cup', 11, 25, ['noodles']], ['wood', 12, 28], ['cloth', 11, 26]] },
  'swallow-walk': { bed: { market: .22, wind: .2, town: 1.1 }, calls: [['paper', 3, 8], ['cup', 12, 26, ['tea']], ['rope', 14, 32, ['bridge']]] },
  'kite-roofs': { bed: { market: .1, wind: .22, town: 1.2, hum: .1 }, calls: [['paper', 4, 11], ['cloth', 9, 22, ['lane', 'yard']]] },
  'four-towers': { bed: { market: .02, town: .9, wind: .12, hush: .4 }, calls: [['broom', 14, 32, ['start', 'basin']], ['cup', 16, 36, ['lane', 'noodles']], ['steam', 18, 40, ['lane']]] },
  'cloud-gardens': { bed: { market: .02, town: .6, wind: .1, hum: .03 } },
  'new-tower': { bed: { market: .03, town: 1, wind: .1, hush: .45 }, calls: [['mallet', 18, 40, ['gate']]] },
  'letter-walk': { bed: { market: .14, town: 1.2, wind: .12 }, calls: [['paper', 7, 18, ['letters']], ['mallet', 20, 44, ['yard']]] },
  'goodnight-bridge': { bed: { market: .3, wind: .23, hum: .1 }, calls: [['saw', 14, 32, ['hall']], ['cup', 10, 24], ['cloth', 9, 22, ['edge', 'gap']]] },
  'engine-row': { bed: { market: .26, wind: .17, below: .16 }, calls: [['thud', 3.1, 3.1, ['wheels', 'meters']], ['cloth', 9, 22], ['hammer', 24, 52, ['yard']]] },
  'station-road': { bed: { market: .4, town: 1.4 }, calls: [['small-bell', 13, 30, ['road']], ['wood', 12, 28, ['arch-end']], ['cup', 14, 30]] },
  'station-road-end': { bed: { market: .24, town: 1.4, wind: .17 }, calls: [['sizzle', 8, 18, ['noodles']], ['cloth', 11, 26], ['small-bell', 18, 40]] },
};
