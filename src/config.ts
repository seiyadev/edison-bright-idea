export const TILE = 16;
export const VIEW_H = 192;
export const ROWS = 12;
export const GROUND_ROW = 10;
export const GROUND_Y = GROUND_ROW * TILE;
export const MIN_W = 256;
export const MAX_W = 432;

export const PHYS = {
  maxSpeed: 105,
  accelGround: 900,
  accelAir: 650,
  decelGround: 1100,
  decelAir: 350,
  jumpVel: 410,
  gravityHeld: 950, // jump held
  gravityCut: 1700, // jump released
  gravityFall: 1500,
  maxFall: 480,
  coyote: 0.1,
  jumpBuffer: 0.14,
};
