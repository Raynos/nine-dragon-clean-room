// One switch for everything that was made by a model whose terms the owner has not confirmed yet: MiniMax-Music3 (music) and Drama 3
// (voices). `?own=1`, or OFF = true here, and the game plays with wind, drums and hums computed in code, and captions without voices.
const OFF = false;
export const OWN_ONLY: boolean = OFF || (typeof location !== 'undefined' && new URLSearchParams(location.search).get('own') === '1');
/** shown wherever the game is shown, as long as the switch is off */
export const CREDITS = 'Voices: built with Fish Audio. Music: MiniMax-Music3, machine-made.';
