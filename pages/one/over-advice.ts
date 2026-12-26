// One box says what he can do: the beat's own prompt goes before what is offered where he stands. But a word of advice that is no button ('walk') never covers an offer he can press:
// on glass that box is the only button there is ("Keep behind the stone" lay over "Climb in" for 6 s, and a finger could do nothing. M17, 25 December 2026)
import type { Playing } from './types';

type Prompt = NonNullable<Playing['prompt']>;
/** the prompt, or none where it is only advice and `offer` can be pressed. (An offer that is mute only says why nothing can be done: it can wait) */
export const overAdvice = (prompt: Prompt | null, offer: { readonly mute?: boolean } | null): Prompt | null => (prompt?.press === 'walk' && offer && !offer.mute ? null : prompt);
