import { CREDITS } from '../../credits';
import type { Page } from '../data';

export const credits = (): Page => ({ id: 'credits', title: 'Credits', han: '鳴謝', rows: () => CREDITS.flatMap((c) => [{ head: c.what }, { text: c.text }]) });
