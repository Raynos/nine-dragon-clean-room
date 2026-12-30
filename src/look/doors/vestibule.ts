import { turned } from '../things/make';
import type { Paint, Shape } from '../parts/shape';

// Recessed entrances have a real collision face behind the threshold.
// Keep the passage free on the light kit too. A shallow display
// cupboard leaves room for the player to look round the battens.
export function vestibule(s: Shape, half: number, high: number, depth: number): void {
  const w = half-.03, z = -depth, top = high-.29, rail = 1.24;
  const tile: Paint = { scan:'tile-worn', tint:[.63,1.06,.91], wet:.38, grime:.61 };
  const dado: Paint = { scan:'plaster-teal', tint:[.92,.91,.76], grime:.67 };
  const frame: Paint = { scan:'wood-dark', tint:[1.35,.73,.48], wet:.2, grime:.43 };
  const edge: Paint = { ...frame, tint:[1.87,1.12,.62], turn:true };
  const panel: Paint = { scan:'wood-planks', tint:[.78,.34,.22], wet:.23, grime:.42, turn:true };
  const brass: Paint = { scan:'metal-sheet', tint:[1.42,1.07,.59], wet:.38, metal:.78, grime:.59 };
  s.quad([-w,.04,0],[w,.04,0],[w,.04,z],[-w,.04,z], { ...tile, scan:'tile-mosaic' });
  s.quad([-w,high,z],[w,high,z],[w,high,0],[-w,high,0],dado);
  for (const side of [-1,1]) {
    const x = side*w, a = side>0 ? z : 0, b = side>0 ? 0 : z;
    s.quad([x,0,a],[x,0,b],[x,rail,b],[x,rail,a],tile);
    s.quad([x,rail,a],[x,rail,b],[x,high,b],[x,high,a],dado);
    s.box([x-.014,rail-.023,z],[x+.014,rail+.023,-.05],edge,{ skip:'zZ' });
  }

  // The frame is housed into the wall. No free-floating sliver
  // of light between the step, leaf and head when seen from inside.
  s.box([-w,.035,z-.074],[w,rail,z-.004],frame,{ skip:'xyXzY' });
  s.box([-w,top,z-.074],[w,high,z-.004],frame,{ skip:'xyXzY' });
  s.box([.085-w,.15,z-.005],[w-.085,rail-.07,z+.002],panel,{ skip:'z' });
  for (const x of [-w,w-.08]) s.box([x,.04,z-.005],[x+.08,high,z+.017],frame,{ skip:'zyY' });
  for (const y of [.045,rail-.07,top]) {
    s.box([.08-w,y,z-.004],[w-.08,y+.10,z+.015],frame,{ skip:'xzX' });
    s.box([.08-w,y+.092,z+.015],[w-.08,y+.098,z+.018],edge,{ skip:'xzX' });
  }
  const grid = w-.08, bottom = rail+.03;
  // One shelf back from the grille. Lamp above the caddies, reflected
  // in brass rims and the glazed crackle of the big tea jar.
  const back = z-.27, lit: Paint = { scan:'plaster-pink', tint:[.82,.61,.4], grime:.58 };
  s.quad([-grid,bottom,back],[grid,bottom,back],[grid,top,back],[-grid,top,back],lit);
  s.quad([-grid,bottom,z],[-grid,bottom,back],[-grid,top,back],[-grid,top,z],frame);
  s.quad([grid,bottom,back],[grid,bottom,z],[grid,top,z],[grid,top,back],frame);
  s.quad([-grid,top,back],[grid,top,back],[grid,top,z],[-grid,top,z],frame);
  for (const y of [bottom,bottom+.45]) s.box([-grid,y-.018,back],[grid,y,z],frame,{ skip:'xzX' });
  const warm: Paint = { scan:'plain', tint:[.76,.46,.16], glow:.17 };
  s.box([-.31,top-.016,back+.06],[.31,top,back+.095],warm);
  const jar: Paint = { scan:'tile-worn', tint:[.59,1.14,.98], wet:.42, grime:.14 };
  const x0 = -grid/8, centre = z-.134;
  turned(s,[x0,bottom,centre],[[.067,0],[.095,.067],[.106,.224],[.093,.265],[.072,.286],[.072,.308],[0,.31]],jar,14);
  turned(s,[x0,bottom+.306,centre],[[.078,0],[.078,.012],[.015,.032],[.015,.054],[0,.054]],brass,12);
  s.board({id:'tea', at:[x0-.04,bottom+.122,centre+.104], wide:.08, tall:.08, glow:0});
  for (const [x,y,d,h] of [[-.325,0,.074,.265],[-.208,0,.036,.166],[.171,0,.065,.182],[.33,0,.072,.26],[-.275,.45,.093,.27],[.098,.45,.076,.24],[.28,.45,.073,.24]] as const) {
    const at = y+bottom;
    s.box([x-d,at,centre-d],[x+d,at+h,centre+d],x>.1?panel:edge,{ skip:'zy' });
    s.box([x-d-.003,at+h-.024,centre-d-.003],[x+d+.003,at+h+.004,centre+d+.003],brass,{ skip:'zy' });
  }
  for (let i=-3;i<=3;i++) {
    const x = grid*i/4;
    s.box([x-.012,bottom,z],[x+.012,top,z+.014],frame,{ skip:'yzY' });
  }
  // Broad rails at chest and eye level to protect the wares.
  for (const y of [bottom+.357,bottom+.454,top-.181]) {
    const half = y < bottom+.4 ? .035 : .018;
    s.box([-grid,y-half,z+.001],[grid,y+half,z+.015],frame,{ skip:'xzX' });
  }
  // A broad plate rubbed clean around the pull, away from the
  // middle of the panel where the blade and its cuts meet.
  const x = grid-.092;
  s.box([x-.051,.884,z+.002],[x+.051,1.168,z+.008],brass,{ skip:'z' });
  s.tube([[x,.94,z+.008],[x,.952,z+.052],[x,1.10,z+.052],[x,1.112,z+.008]],.011,brass,6);
}
