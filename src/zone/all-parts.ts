// Every part of the three saves, found by folder. Apart from saves.ts, because the parts themselves need that one:
// together they would wait for each other, and which came up empty would hang on who was asked for first.
import type { AnyPart } from './saves';

const files = import.meta.glob<AnyPart>('./parts/*.ts', { eager: true, import: 'default' });
export const PARTS: readonly AnyPart[] = Object.values(files);
