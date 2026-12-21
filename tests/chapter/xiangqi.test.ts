import { expect, it } from 'vitest';
import { attempt, man, mark, options, PROBLEMS } from '../../src/chapter/xiangqi';

it('accepts exactly one mate in each of the three tea room positions', () => {
  const answers = PROBLEMS.map(({board}) => board.flatMap(p =>
    options(board,p.at).filter(to => attempt(board,p.at,to)?.mate)
      .map(to => p.kind+' '+mark(p.at)+'–'+mark(to))));
  expect(answers).toEqual([['chariot B4–D4'],['soldier G7–F7'],['horse B7–C9']]);
});

it('shows real escapes, including taking an unprotected attacker', () => {
  const { board }=PROBLEMS[0];
  const row=attempt(board,55,1)!;
  expect(row.check).toBe(true);
  expect(row.mate).toBe(false);
  expect(row.escapes.map(mark)).toEqual(['D9']);
  const bare=[man('black',3,0),man('general',4,9),man('chariot',1,1)];
  expect(attempt(bare,10,12)!.escapes.map(mark)).toContain('D9');
  expect(attempt(board,55,56)?.check).toBe(false);
  expect(attempt(board,55,65)).toBeNull();
  expect(options(board,3)).toEqual([]);
});

it('keeps generals in the palace, prevents facing and honours a blocked horse leg', () => {
  const { board }=PROBLEMS[2];
  expect(options(board,84).map(mark)).toEqual(['D2']);
  expect(options([...board,man('soldier',1,2)],28).map(mark)).not.toContain('C9');
  const line=[man('black',4,0),man('general',4,9),man('chariot',4,5)];
  expect(options(line,49)).not.toContain(50);
  expect(options(line,49)).toContain(40);
});

it('requires one screen for a cannon and a river crossing before a sideways step', () => {
  const {board}=PROBLEMS[1];
  expect(attempt(board,33,32)?.check).toBe(true);
  expect(attempt([...board,man('soldier',5,5)],33,32)?.check).toBe(false);
  expect(options([...board,man('soldier',0,6)],54)).toEqual([45]);
  expect(options(board,68)).not.toContain(4);
});
