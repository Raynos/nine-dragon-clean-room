import { mission } from '../zone/mission-kit.mjs';
// Mission 17, The Cut, in the city by real keys: up along the ledge past the red lines; the black coat and the dance with Miss Kwan; over the red bridge to his hat, to Ho and the iron
// door; the two cells and the long one; the footbridge, lost once; and General Mok on the last lawn, lost to him once. The page is opened again in the ballroom and before the general.
const HANDS = 'tests/one/m17-hands.ts', FOOT = [198.1, 410.1, -148.4], HALL = [168, 412.1, -123.8], GARDEN = [210, 412.1, -122.4], DOOR = [226.5, 412.1, -119.5], BRIDGE = [229.8, 421.7, -120], LAWN = [238.1, 421.7, -64.1];
const M = mission({ id: 'm17', hands: HANDS, begins: {
  'cloud to coat': ['climb', 'cloud', FOOT], 'in the hall again': ['dance', 'coat', HALL], 'coat to figure': ['dance', 'coat', HALL], 'figure to chorus': ['dance', 'figure', HALL], 'chorus to stair': ['dance', 'chorus', HALL],
  'stair to doors': ['cells', 'stair', GARDEN], 'doors to footbridge': ['cells', 'doors', DOOR], 'footbridge to before': ['cells', 'footbridge', BRIDGE], 'before to cut': ['mok', 'before', LAWN], 'before the general again': ['mok', 'cut', LAWN], 'beaten by the general': ['mok', 'cut', LAWN],
  'cut to break': ['mok', 'cut', LAWN], 'break to stamp': ['mok', 'break', LAWN], 'stamp to end': ['tonight', 'stamp', LAWN],
} }), { plays } = M;
export const save = 'night-market', url = M.page, brings = [HANDS];
export default M.parts([
  M.opens(), plays('cloud', 'coat', 150), M.again('in the hall again', 150), plays('coat', 'figure', 200), plays('figure', 'chorus', 260), plays('chorus', 'stair', 260), plays('stair', 'doors', 200), plays('doors', 'footbridge', 200),
  plays('footbridge', 'before', 200), plays('before', 'cut', 100), M.again('before the general again', 150), M.beaten('beaten by the general', 150), plays('cut', 'break', 300), plays('break', 'stamp', 240), plays('stamp', 'end', 160), M.ends(),
]);
