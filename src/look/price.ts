// A cut rectangle of sugar paper, a name in running script and a
// single brush numeral. Kept on the existing district signs sheet.
export function priceCard(c: CanvasRenderingContext2D, x: number, y: number, name: string, cost: 1 | 2 | 3 | 4,
    ink: string, paper: string, backup: string): void {
  const phase = name.charCodeAt(1);
  c.translate(x, y);
  c.fillStyle = paper;
  c.fillRect(0, 0, 118, 84);
  // The lower edge has wicked up some water. The cardboard nearer
  // the nail is rubbed pale by the seller changing it.
  for (let i = 0; i < 30; i++) {
    c.fillStyle = i % 2 ? '#fff9bd40' : '#6d3d1c50';
    c.fillRect(4 * i, 83 - 1.6 * Math.sin(i * .7 + phase), 4, 4);
  }
  c.fillStyle = '#fffdd84a';
  c.fillRect(41, 0, 29, 15);
  c.fillStyle = '#241925';
  c.font = '700 39px "Nine Dragon Kai", ' + backup;
  for (let i = 0; i < 2; ++i) {
    c.save();
    c.translate(26, 23 + i * 37);
    c.rotate(.09 * Math.sin(i + phase));
    c.fillText(name[i]!, 0, 0);
    c.restore();
  }
  c.strokeStyle = ink;
  c.lineCap = 'round';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(68, 30); c.bezierCurveTo(57, 24, 50, 35, 60, 39);
  c.bezierCurveTo(70, 44, 65, 54, 52, 49);
  c.moveTo(63, 23); c.lineTo(57, 56); c.stroke();
  c.lineWidth = 10;
  c.beginPath();
  if (cost === 1) {
    c.moveTo(81, 27); c.lineTo(99, 15); c.lineTo(87, 66);
  } else if (cost === 2) {
    c.moveTo(81, 27); c.bezierCurveTo(102, -4, 124, 27, 77, 62);
    c.lineTo(106, 59);
  } else if (cost === 3) {
    c.moveTo(83, 19); c.bezierCurveTo(111, 6, 114, 25, 90, 36);
    c.bezierCurveTo(117, 33, 103, 72, 77, 62);
  } else {
    c.moveTo(91, 15); c.lineTo(74, 47); c.lineTo(109, 45);
    c.moveTo(105, 23); c.lineTo(97, 67);
  }
  c.stroke();
  // A second, dry stroke underneath.
  c.lineWidth = 3;
  c.beginPath(); c.moveTo(51, 76); c.lineTo(107, 72 + Math.sin(phase)); c.stroke();
}
