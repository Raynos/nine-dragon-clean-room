import { file, mark, options, PROBLEMS, rank, type Piece } from './xiangqi';
import { east, FACES, LENGTH, south, WIDTH } from './tea-layout';
import type { TeaTable } from './tea-table';

const rules: Record<Piece,string> = {
  general: 'One step along a palace line. The generals can never face each other down an empty column.',
  black: 'Black can take one step along a palace line. Attack this general and cover every exit.',
  chariot: 'Slide straight along a row or column. The chariot attacks everything up to the first piece.',
  horse: 'Go two steps along a line, then one sideways. The first step must be clear.',
  cannon: 'Slide like a chariot. To attack, the cannon must jump over exactly one piece.',
  soldier: 'Step forward. Across the river, the soldier can also step left or right.',
};
const name = (kind:Piece) => kind==='black' ? 'Black general' : 'Red '+kind;
const keys: Record<string,number> = { ArrowRight:1, ArrowLeft:-1, ArrowDown:9, ArrowUp:-9 };

type Table = Pick<TeaTable,'count'|'next'|'stamped'|'solved'|'play'>;
interface Host {
  sound(cue:'ui_tap'|'ui_piece'|'ui_deny'|'ui_confirm'): void;
  book(): void;
}

/** Keep the same ninety buttons through moves. Tab crosses the whole board
 * in one stop. The arrows move between intersections without wrapping. */
export function seatAtBoard(body:HTMLElement, table:Table, host:Host) {
  body.innerHTML=`<div class="qi-room">
    <div class="qi-board" role="group" aria-label="Xiangqi board. Use arrow keys to move and Enter to choose."></div>
    <div class="qi-notes">
      <div class="qi-head"><span lang="zh-Hant">殘局</span> <span>Seven’s table</span><b></b></div>
      <div class="qi-leaves" role="group" aria-label="Choose an endgame">${PROBLEMS.map((p,i)=>
        `<button data-page="${i}" aria-label="${p.title}">${['I','II','III'][i]}</button>`).join('')}</div>
      <h3></h3>
      <div aria-live="polite" aria-atomic="true"><h4></h4><p></p></div>
      <div class="qi-actions">
        <button data-do="hint" aria-pressed="false">Hint</button>
        <button data-do="undo">Undo</button>
        <button data-do="next">Next puzzle</button>
        <button data-do="book">See seal</button>
      </div>
    </div></div>`;
  const el = <T extends HTMLElement=HTMLElement>(s:string) => body.querySelector<T>(s)!;
  const board=el('.qi-board'), head=el('h4'), note=el('p'), counter=el('.qi-head b');
  const leaves=[...body.querySelectorAll<HTMLButtonElement>('[data-page]')];
  const button=(act:string)=>el<HTMLButtonElement>('[data-do="'+act+'"]');
  const hint=button('hint'), undo=button('undo'), next=button('next'), book=button('book');
  const cells=Array.from({length:90},(_,at)=>{
    const cell=document.createElement('button');
    cell.dataset.at=String(at);
    cell.style.left=(50+east(at)*100/WIDTH)+'%';
    cell.style.top=(50+south(at)*100/LENGTH)+'%';
    cell.tabIndex=-1;
    cell.onclick=()=>choose(at);
    board.append(cell);
    return cell;
  });

  let index=table.next, cursor=0, from=-1, to=-1, clue=false;
  let result:ReturnType<Table['play']>=null;
  function point(at:number,focus:boolean) {
    cells[cursor].tabIndex=-1;
    cursor=at;
    cells[at].tabIndex=0;
    if (focus) cells[at].focus({preventScroll:true});
  }
  function explain() {
    const p=PROBLEMS[index], piece=p.board.find(m=>m.at===from);
    if (result) {
      const path=mark(from)+' → '+mark(to);
      if (result.mate) {
        head.textContent='Checkmate · '+(result.paid ? '+'+result.paid+' coins' : path);
        note.textContent=p.finish+(table.stamped ? ' A red horse marks your book.' : '');
      } else if (result.check) {
        const exit=result.escapes[0], takes=result.after.some(m=>m.at===exit);
        head.textContent='Check · '+path;
        note.textContent='Black can '+(takes ? 'take your piece on ' : 'escape to ')+mark(exit)+'. Undo and cover the exit marked with a cross.';
      } else {
        head.textContent='No check · '+path;
        note.textContent='Black’s general is safe. Undo and try a move that attacks him and covers his way out.';
      }
    } else if (clue) {
      head.textContent='A note in the margin';
      note.textContent=p.clue;
    } else if (piece) {
      head.textContent=name(piece.kind)+' · '+mark(from);
      note.textContent=rules[piece.kind]+' Choose a ring.';
    } else {
      head.textContent='Red to move · Mate in one';
      note.textContent='Pick a red piece. Move it to a ring to attack the black general and leave him no escape.';
    }
  }
  function draw() {
    const p=PROBLEMS[index], position=result?.after ?? p.board;
    const destinations=from<0 || result ? [] : options(position,from);
    const escape=result?.check ? result.escapes[0] : undefined;
    for (const [at,cell] of cells.entries()) {
      const man=position.find(m=>m.at===at);
      const legal=destinations.includes(at), selected=!result && from===at;
      cell.className=[man?'man':'',selected?'chosen':'',legal?'target':'',at===escape?'escape':'',
        at===to?'moved':'',result && at===from?'origin':''].join(' ').trim();
      const label=mark(at)+(man?' · '+name(man.kind):'')+(legal?' · legal move':'')+
        (at===escape?' · escape':'')+(selected?' · selected':'');
      cell.setAttribute('aria-label',label);
      cell.title=label;
      if (man && cell.dataset.face!==man.kind) {
        const [col,row,glyph]=FACES[man.kind];
        cell.innerHTML=`<span aria-hidden="true" lang="zh-Hant" style="--col:${col};--row:${row}">${glyph}</span>`;
        cell.dataset.face=man.kind;
      } else if (!man && cell.dataset.face) {
        cell.replaceChildren(); delete cell.dataset.face;
      }
    }
    counter.textContent=table.count+' / '+PROBLEMS.length+' solved';
    leaves.forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(i===index));
      b.setAttribute('aria-label',PROBLEMS[i].title+(table.solved(i)?' · solved':''));
      b.classList.toggle('solved',table.solved(i));
    });
    el('h3').textContent=p.title;
    hint.hidden=!!result;
    hint.setAttribute('aria-pressed',String(clue));
    hint.textContent=clue?'Hide hint':'Hint';
    undo.hidden=!result && from<0;
    undo.classList.toggle('retry',!!result && !result.mate);
    undo.textContent=result ? result.mate ? 'Replay':'Undo' : 'Deselect';
    next.hidden=!result?.mate || table.stamped;
    book.hidden=!table.stamped || !!result && !result.mate;
    board.classList.toggle('answered',!!result);
    explain();
  }
  function reset(i:number,at?:number) {
    result=null; from=-1; to=-1; clue=false; index=i;
    draw();
    point(at ?? PROBLEMS[i].board[2].at,true);
  }
  function choose(at:number) {
    if (result) { (result.mate ? table.stamped ? book : next : undo).focus(); return; }
    point(at,true);
    const p=PROBLEMS[index], piece=p.board.find(m=>m.at===at);
    if (piece && piece.kind!=='black') {
      from=at===from ? -1 : at;
      host.sound('ui_tap'); draw(); return;
    }
    result=from<0 ? null : table.play(index,from,at);
    if (!result) {
      host.sound('ui_deny');
      head.textContent=piece ? 'Black general · '+mark(at) : from<0 ? 'Choose a red piece' : 'Outside its reach';
      note.textContent=piece ? rules.black : from<0 ? 'Start on a red piece to see where it can go.' : 'Choose one of the rings or try another red piece.';
      return;
    }
    to=at; clue=false;
    host.sound('ui_piece');
    if (result.mate) host.sound('ui_confirm');
    draw();
    (result.mate ? table.stamped ? book : next : undo).focus({preventScroll:true});
  }
  leaves.forEach((b,i)=>b.onclick=()=>{ host.sound('ui_tap'); reset(i); });
  hint.onclick=()=>{ clue=!clue; host.sound('ui_tap'); draw(); };
  undo.onclick=()=>{ host.sound('ui_piece'); reset(index,from); };
  next.onclick=()=>{ host.sound('ui_tap'); reset(table.next); };
  book.onclick=()=>host.book();
  reset(index);
  return (e:KeyboardEvent, interact:string) => {
    if (!board.contains(e.target as Node)) return false;
    if (e.code in keys) {
      const at=cursor+keys[e.code];
      if (rank(at)>=0 && rank(at)<10 && Math.abs(file(at)-file(cursor))<=1) point(at,true);
      return true;
    }
    if (e.code===interact || e.code==='Enter' || e.code==='Space') {
      if (!e.repeat) choose(cursor);
      return true;
    }
    return false;
  };
}
