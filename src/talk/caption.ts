// What is said while he moves, on the screen: one caption, with the name of whoever says it. It takes no key and no touch,
// and it stays clear of the thumbs. The rules are moving.ts's.
import { PEOPLE } from './book';
import type { Known } from '../zone/when';
import type { Scene } from './lines';
import type { Log } from './log';
import { Moving, type Around } from './moving';
import type { Voices } from './voice';
import { fits } from './fit';
import './caption.css';

export interface CaptionOptions { log: Log; voices?: Voices | null; known?: Known; /** what he has heard of it before */ heard?: Iterable<string>; home?: HTMLElement }

export class Captions {
  readonly root = document.createElement('div');
  readonly talk: Moving;
  private readonly name = document.createElement('b'); private readonly han = document.createElement('span'); private readonly words = document.createElement('p');

  constructor(quest: string, scene: Scene, private readonly o: CaptionOptions) {
    this.root.className = 'caption';
    this.root.setAttribute('role', 'status');
    this.han.lang = 'zh-Hant'; this.han.className = 'caption-han';
    this.root.append(this.name, this.han, this.words);
    (o.home ?? document.body).append(this.root);
    let logged = '';
    this.talk = new Moving(quest, scene, o.known, {
      line: ({ said, how }) => {
        const who = PEOPLE[said.who];
        this.name.textContent = who?.name ?? said.who;
        this.han.textContent = said.han ?? '';
        // ("seventy-three" stays on one line)
        this.words.textContent = said.text.replace(/(\w)-(?=\w)/g, '$1\u2011');
        this.root.classList.toggle('his', !!who?.hero);
        this.root.classList.toggle('shout', how === 'shout');
        this.root.classList.toggle('spoken-han', !!said.han);
        fits(this.root, this.words.textContent, !!said.han);
        this.root.classList.add('on');
        // (a line that is begun again is in the log already)
        if (logged !== said.voice && o.log.lines.at(-1)?.voice !== said.voice) o.log.add(said);
        logged = said.voice;
        void o.voices?.say(said.voice).then((secs) => { if (secs && this.talk.caption?.said === said) this.talk.lasts(secs); });
      },
      hush: (cut) => { this.root.classList.remove('on'); if (cut) o.voices?.stop(); },
    }, o.heard);
    o.voices?.warm(scene.lines.flatMap((l) => ('who' in l ? [`${quest}/${scene.id}.${l.id}`] : [])));
  }
  cue(name: string): void { this.talk.cue(name); }
  tick(dt: number, around: Around): void { this.talk.tick(dt, around); }
  remove(): void { this.o.voices?.stop(); this.o.log.keep(); this.root.remove(); }
}
