// In play the catch system owns the web. Navigation needs its support even during a cold bake.
import { web } from './net';

export const floors = () => [{ ...web(), tone: 'floor' as const }];
