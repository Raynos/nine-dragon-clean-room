// The plan counts height from 0 to 500 m, because today's engine takes anything below -12 for the void under the world. People
// count from the start square: -250 at the bottom, 250 at the top. This is the only place that turns one into the other.
export const START = 250;
/** a height in the data, as a screen or a document shows it */
export const shown = (y: number): number => y - START;
/** a height read in a document, for the data: shown() the other way round */
export const data = (metres: number): number => metres + START;
