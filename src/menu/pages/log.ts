// The quests he is on, the ones that are over, and the one the screen shows him.
import type { Quests } from '../../zone/quests';
import type { Quest } from '../../zone/quest';
import type { Page, Row } from '../data';

const KIND: Record<Quest['kind'], string> = { main: 'The story', side: 'People', job: 'Jobs' };

export const logPage = (quests: Quests): Page => ({
  id: 'log', title: 'Quests', han: '任務',
  rows: () => {
    const live = quests.live(), shown = quests.tracked()?.quest.id, over = [...quests.save.over].reverse().flatMap((o) => { const quest = quests.book.get(o.id); return quest ? [{ quest, how: o.how }] : []; });
    const open = (quest: Quest): (() => Page) => () => questPage(quests, quest);
    return [
      ...(Object.keys(KIND) as Quest['kind'][]).flatMap((k): Row[] => {
        const mine = live.filter((l) => l.quest.kind === k);
        return mine.length ? [{ head: KIND[k] }, ...mine.map(({ quest, step }): Row => ({ go: quest.name, note: quest.id === shown ? `Shown · ${step.text}` : step.text, open: open(quest), main: quest.id === shown }))] : [];
      }),
      ...(live.length ? [] : [{ text: 'Nobody is waiting for you. Walk about, and somebody will be.', quiet: true }]),
      ...(over.length ? [{ head: 'Over' }, ...over.map(({ quest, how }): Row => ({ go: quest.name, note: how === 'late' ? 'You came too late' : 'Done', open: open(quest) }))] : []),
    ];
  },
});

const questPage = (quests: Quests, quest: Quest): Page => ({
  id: 'quest', title: quest.name,
  rows: () => {
    const now = quests.step(quest.id), past = quests.save.past[quest.id] ?? [], shown = quests.tracked()?.quest.id === quest.id;
    return [
      ...(now ? [{ head: 'Now' }, { text: now.text }, shown ? { text: 'This one is shown on the screen.', quiet: true } : { act: 'Show this one on the screen', main: true, do: () => quests.track(quest.id) }] : []),
      ...(past.length ? [{ head: now ? 'Before' : 'What you did' }, ...quest.steps.filter((s) => s.text && past.includes(s.id)).map((s): Row => ({ text: s.text, quiet: true }))] : []),
      { text: `Level ${quest.level}.`, quiet: true },
    ];
  },
});
