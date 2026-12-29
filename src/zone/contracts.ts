// Choosing a job and choosing a destination are different actions. Record the
// latter when the button is pressed, even if a menu still has the game paused.
import type { Page } from '../menu/data';
import type { Zone } from './open';
import errandPart from './parts/errand';
import jobsPart from './parts/jobs';

type Here = Pick<Zone, 'mmo' | 'visit' | 'soon'>;
export function rememberJob(o: Here): () => void {
  const { mmo, visit } = o, saved = visit.file.hero.get(jobsPart);
  if (mmo.tracks) return () => {};
  const active = (id: string): boolean => Object.values(saved.on).some(j => j.id === id) || visit.file.hero.get(errandPart).id === id;
  if (saved.mine && active(saved.mine)) mmo.job ??= saved.mine;
  const keep = (id: string | null): void => {
    if (saved.mine === id) return;
    saved.mine = id; o.soon();
  };
  mmo.tracks = keep;
  return () => { if (mmo.tracks === keep) mmo.tracks = null; };
}

/** The first page is still only an offer. A second press on the default
 * action after acceptance closes it without replacing the current goal. */
export function contractPage(o: Here, job: { id: string; name: string }, terms: readonly string[], accept: () => boolean, shut: () => void): Page {
  let accepted = false, closed = false;
  const leave = (): void => { closed = true; shut(); };
  return {
    id: 'work-' + job.id, title: job.name, back: leave,
    rows() {
      if (closed) return [{ text: 'This offer is no longer available.' }, { act: 'Close', do: leave }];
      if (accepted) return [
        { text: 'Accepted. Choose what to track now or later in the quest log.' },
        { act: 'Keep current goal', do: leave },
        { act: 'Track', do: () => { if (!closed) { o.mmo.chooseJob(job.id); leave(); } } },
      ];
      return [
        ...terms.filter(Boolean).map(text => ({ text })),
        { act: 'Accept', do: () => { if (!closed && !accepted) { accepted = accept(); closed = !accepted; } } },
        { act: 'Not now', do: leave },
      ];
    },
  };
}
