/**
 * The foot of the old city's rim stairs, where the first scene is played there. The scene's own set (tools/hero/scene-data.ts) has
 * its stairs climb toward +z from z = -2 between x = -9 and x = -6: put that set's origin at `origin` and turn it
 * by `yaw` about +y, and its stairs lie on these. (Here by itself: whoever asks for it does not bring the old city's dresser.)
 */
export const STAIRS = { foot: [24, -34] as [number, number], yaw: -0.927, origin: [26.9, 260, -26.8] as [number, number, number] };
