// One switch for the voices: Drama 3 (Fish Audio) speaks them, and the owner has not confirmed yet that its terms fit. `?own=1`, or OFF = true
// here, and the game plays with captions alone. Everything else one hears in the first mission is computed, or by a model with a free licence.
const OFF = false;
export const OWN_ONLY: boolean = OFF || (typeof location !== 'undefined' && new URLSearchParams(location.search).get('own') === '1');
/** shown wherever the game is shown, as long as the switch is off */
export const CREDITS = 'Voices: built with Fish Audio, machine-made.';
