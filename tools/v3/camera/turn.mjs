// Let the game map real mouse or finger motion into a turn. With a
// narrow phone it may take several swipes to see the other direction.
const wait = ms => new Promise(ok => setTimeout(ok, ms));
const angle = a => Math.atan2(Math.sin(a), Math.cos(a));
export function turning(page, width, height, touch) {
  const { send, eval: read } = page;
  let x = width - 50;
  const mouse = type => send('Input.dispatchMouseEvent', { type, x, y: height / 2,
    button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 });
  const swipe = (type, dx = 0) => send('Input.dispatchTouchEvent', { type,
    touchPoints: type === 'touchEnd' ? [] : [{ x: width * .6 + dx, y: height * .4, id: 1 }] });
  return async yaw => {
    if (!touch && !(await read('!!document.pointerLockElement'))) {
      for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await mouse(type);
      await wait(250);
      if (!await read('!!document.pointerLockElement')) throw new Error('No pointer lock');
    }
    for (let i = 0; i < 16; i++) {
      const gap = angle(await read('one.game.cam.yaw') - yaw);
      if (Math.abs(gap) < .052) return;
      if (touch) {
        // touchTurn applies a gain from .75 to 1.85 as a swipe speeds up.
        const pixels = Math.abs(gap) / .0052;
        const drag = Math.min(width * .2, pixels / 1.85 > 32 ? pixels / 1.85 : (Math.sqrt(.75 ** 2 + .14 * pixels) - .75) / .07);
        await swipe('touchStart');
        await swipe('touchMove', Math.sign(gap) * drag);
        await swipe('touchEnd');
      } else {
        x += Math.max(-180, Math.min(180, Math.round(gap / .0023)));
        await mouse('mouseMoved');
      }
      await wait(140);
    }
    throw new Error('Turn did not reach ' + yaw);
  };
}
