// The voices of what is said in passing (src/zone/aside): their words stand in the code and not in story/. So their names hold the words themselves, and a line
// that is written anew asks for another name. No voice of old words can be heard, and src/talk/rules.ts can tell by the name alone.
export const ASIDES: readonly string[] = ['counters', 'givers', 'asks', 'rooms', 'gangs'];
/** the name of a voice, out of who says it and the words */
export function asideOf(list: string, body: string, text: string): string {
  let n = 0x811c9dc5; for (const c of text) n = Math.imul(n ^ c.codePointAt(0)!, 0x01000193) >>> 0; return `${list}/${body}.${n.toString(36)}`;
}
/** is this the name of these words? (The gangs' calls are few and have plain names: tests/zone/calls.test.ts holds them to their list) */
export const isOf = (clip: string, text: string): boolean => { const [, list, body] = /^([^/]+)\/([^.]+)\./.exec(clip) ?? []; return list === 'gangs' || (!!list && !!body && asideOf(list, body, text) === clip); };
