/** The three positions at Seven's table. Only Black's general remains.
 * A problem ends after one red move. Try every legal black reply, including
 * capturing the piece giving check, before accepting mate. */
export type Piece = 'general' | 'chariot' | 'horse' | 'cannon' | 'soldier' | 'black';
export interface Man { kind: Piece; at: number }
export type Board = readonly Man[];
export const file = (at: number) => at%9;
export const rank = (at: number) => Math.floor(at/9);
export const mark = (at: number) => String.fromCharCode(65+file(at)) + (10-rank(at));
export const man = (kind: Piece, x: number, y: number): Man => ({ kind, at: y*9+x });

function palace(at: number, black: boolean) {
  return file(at)>=3 && file(at)<=5 && (black ? rank(at)<=2 : rank(at)>=7);
}
function between(board: Board, from: number, to: number) {
  const start=Math.min(from,to), end=Math.max(from,to);
  const vertical=file(from)===file(to);
  return board.filter(p=>p.at>start && p.at<end &&
    (vertical ? file(p.at)===file(from) : rank(p.at)===rank(from))).length;
}
function reaches(board: Board, piece: Man, to: number, capture: boolean) {
  const { at, kind }=piece;
  if (to<0 || to>=90 || at===to) return false;
  const x=file(to)-file(at), y=rank(to)-rank(at);
  const dx=Math.abs(x), dy=Math.abs(y);
  switch (kind) {
    case 'black': return palace(to,true) && dx+dy===1;
    case 'general':
      if (capture) return x===0 && between(board,at,to)===0;
      return palace(to,false) && dx+dy===1;
    case 'soldier': return y===-1 && x===0 || (rank(at)<5 && y===0 && dx===1);
    case 'horse': {
      if (dx*dy!==2) return false;
      const leg=at+(dx===2 ? Math.sign(x) : 9*Math.sign(y));
      return !board.some(p=>p.at===leg);
    }
    case 'chariot':
    case 'cannon': return (dx===0 || dy===0) && between(board,at,to)===(kind==='cannon' && capture ? 1 : 0);
  }
}

const checking = (board: Board, kind?: Piece) => {
  const black=board.find(p=>p.kind==='black')!;
  return board.some(p=>p.kind!=='black' && (!kind || kind===p.kind) && reaches(board,p,black.at,true));
};

function move(board: Board, from: number, to: number): Board {
  return board.filter(p=>p.at!==to).map(p=>p.at===from ? {kind:p.kind,at:to} : p);
}

export function options(board: Board, from: number): number[] {
  const piece=board.find(p=>p.at===from);
  if (!piece || piece.kind==='black') return [];
  const targets:number[]=[];
  for (let to=0;to<90;to++) {
    if (board.some(p=>p.at===to) || !reaches(board,piece,to,false)) continue;
    // Neither general may leave the other staring down an empty file.
    if (!checking(move(board,from,to),'general')) targets.push(to);
  }
  return targets;
}

export function attempt(board: Board, from: number, to: number) {
  if (!options(board,from).includes(to)) return null;
  const after=move(board,from,to), king=after.find(p=>p.kind==='black')!;
  const check=checking(after);
  const escapes=[-9,1,9,-1].map(d=>king.at+d).filter(exit=>
    reaches(after,king,exit,true) && !checking(move(after,king.at,exit)));
  return { after, check, escapes, mate:check && !escapes.length };
}

export const PROBLEMS = [
  {
    id: 'tea-chariot', title: 'The long street',
    board: [man('black',3,0),man('general',4,9),man('chariot',1,6)],
    clue: 'Your general watches the centre file. Line the chariot up with Black on the next file over.',
    finish: 'The chariot seals the whole file. A step towards the centre would leave the two generals facing.',
  },
  {
    id: 'tea-cannon', title: 'Across the river',
    board: [man('black',5,0),man('general',4,9),man('cannon',5,7),man('soldier',6,3)],
    clue: 'A cannon needs one piece between it and its target. This soldier has crossed the river and can step sideways.',
    finish: 'The soldier becomes the screen. The cannon covers both the general and the step in front of him.',
  },
  {
    id: 'tea-horse', title: 'The last turn',
    board: [man('black',4,0),man('general',3,9),man('chariot',5,1),man('horse',1,3)],
    clue: 'Keep the chariot on guard. Ride the horse two steps up and one to the right.',
    finish: 'The horse attacks from outside the palace. The chariot and your general cover all three exits.',
  },
] as const;
