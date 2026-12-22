// The scenes in grey, by name.
import type { SceneData } from '../scene/data';
import { ANSWER } from './scenes/answer';
import { C02 } from './scenes/c02';
import { HOOK } from './scenes/hook';

export const SCENES: Readonly<Record<string, SceneData>> = { c02: C02, hook: HOOK, answer: ANSWER };
