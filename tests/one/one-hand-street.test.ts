// People on the square speak of One Hand while he is near its lookout: the runner measures how near from the story's places (src/zone/stories/run.ts, `away`).
import { expect, it } from 'vitest';
import { story } from '../../src/one/stories/city/one-hand';
import { story as book } from '../../src/zone/book';
import { LINES } from '../../src/talk/book';
import { CARDS } from '../../src/zone/city/district';

it('has a place near the square, words for the street, and no step that is done by standing there', () => {
  const at = Object.entries(story.places), { stop } = CARDS.find((c) => c.id === 'dragon-gate')!.spots!; expect(at.length).toBeGreaterThan(0);
  for (const [name, p] of at) { expect(Math.hypot(p.x - stop!.at.x, (p.y - stop!.at.y) * 3, p.z - stop!.at.z)).toBeLessThan(45); expect(book().quests.find((q) => q.id === story.quest)!.steps.map((s) => s.goal.at)).not.toContain(name); }
  expect(LINES[story.quest]!.scenes.map((s) => s.id)).toContain('street-before');
});
