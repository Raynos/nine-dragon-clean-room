// All of a city's glass tubes, one letter to each square. Same drawing in the worker and on the page if the worker cannot draw type.
export const CELL = 96, COLS = 10;
export function tubes(c: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, cells: readonly string[]): void {
  c.globalCompositeOperation = 'source-over'; c.shadowBlur = 0; c.fillStyle = '#000'; c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  c.globalCompositeOperation = 'lighter'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  cells.forEach((is, i) => {
    const kai = is.startsWith('kai'), letter = is.slice(kai ? 3 : 4), x = (i % COLS + 0.5) * CELL, y = (Math.floor(i / COLS) + 0.53) * CELL;
    c.save(); c.beginPath(); c.rect(x - CELL / 2 + 1, y - CELL * 0.53 + 1, CELL - 2, CELL - 2); c.clip();
    c.font = kai ? `700 ${CELL * 0.8}px "Nine Dragon Kai", serif` : `900 ${CELL * 0.76}px "Nine Dragon Song", serif`;
    c.shadowColor = c.strokeStyle = '#f00'; c.shadowBlur = 11; c.lineWidth = 3; c.strokeText(letter, x, y);
    c.shadowBlur = 0; c.strokeStyle = '#0f0'; c.lineWidth = 3.4; c.strokeText(letter, x, y); c.fillStyle = '#00f'; c.fillText(letter, x, y); c.restore();
  });
}
