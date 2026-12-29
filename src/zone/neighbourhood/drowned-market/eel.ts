import { Y } from '../../../districts/market-bank/plan';
import type { Tool } from '../hands';

export const EEL = 'market-bank.eel';
export const tank = { x:191.62, y:Y+.02, z:176.71 };
const screen: Tool = {
  kind:'dial', face:{...tank,y:Y+1.05,z:tank.z+.254},
  stops:['basket','tail under cover','net','open water'], aim:2, do:'Lift the net', pace:.41,
};

export const prepare = {
  at:{...tank,y:Y+.05,z:tank.z+1.02},
  word:'Turn the tank screen',
  guide:'At the short wall opposite the stair, turn the screen. The eel follows the shadow into the net.',
  tool: screen,
};
