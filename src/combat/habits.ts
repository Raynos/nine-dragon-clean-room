// What he does in a fight, in words: as it stands on a card (foes/bosses/tsui.ts). The counting is src/zone/habits.ts, and the names are its own.
import formsFile from '../../story/forms.json';
import { type SkillId, SKILLS } from './skills';

const WORDS: Readonly<Record<string, string>> = {
  cut: 'Cut', thrust: 'Thrust', heavy: 'Heavy blow', counter: 'Counter', drop: 'From above', shot: 'Crossbow', parry: 'Parry', hold: 'Hold the guard', jump: 'Jump', hook: 'Hook',
  'dodge-left': 'Dash left', 'dodge-right': 'Dash right', 'dodge-back': 'Dash back', 'dodge-forward': 'Dash in',
};
const FORMS: readonly { id: string; name: string }[] = Array.isArray(formsFile) ? formsFile : (formsFile as { forms: { id: string; name: string }[] }).forms;
/** 'dodge-left': Dash left; 'skill-rise': Rising Cut; 'lesson-yoke': as the lesson is called */
export function called(what: string): string {
  const [kind, ...rest] = what.split('-'), id = rest.join('-');
  return WORDS[what] ?? (kind === 'skill' ? SKILLS[id as SkillId]?.name : kind === 'lesson' ? FORMS.find((f) => f.id === id)?.name : undefined) ?? what;
}
