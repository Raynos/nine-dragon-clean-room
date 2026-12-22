import type { Quests } from '../quests';

/** He has been paid that thing by name: the quest that pays it is done (story/quests, `pays`). For what is no gear but can be used somewhere */
export const owns = (quests: Pick<Quests, 'book' | 'done'>, thing: string): boolean => quests.book.quests.some((q) => q.pays === thing && quests.done(q.id));
