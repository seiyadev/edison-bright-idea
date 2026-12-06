import { PHYS, TILE } from '../config';
import type { Pad } from './input';
import { moveX, moveY, type Body, type World } from './world';

export class Player implements Body {
  x = 0;
  y = 0;
  w = 10;
  h = 22;
  vx = 0;
  vy = 0;
  onGround = false;
  facing: 1 | -1 = 1;
  coyote = 0;
  jumpBuf = 0;
  invuln = 0;
  walkAnim = 0;
  prevBottom = 0;
  safeX = 0;
  safeY = 0;

  spawn(x: number, y: number): void {
    this.x = this.safeX = x;
    this.y = this.safeY = y;
    this.vx = this.vy = 0;
    this.facing = 1;
    this.onGround = false;
    this.invuln = 0;
    this.coyote = this.jumpBuf = 0;
  }

  update(dt: number, pad: Pad, jumpPressed: boolean, world: World, onJump: () => void): { col: number; row: number } | null {
    const dir = (pad.right ? 1 : 0) - (pad.left ? 1 : 0);
    if (dir !== 0) {
      const accel = this.onGround ? PHYS.accelGround : PHYS.accelAir;
      const boost = Math.sign(this.vx) === -dir ? 2 : 1;
      this.vx += dir * accel * boost * dt;
      this.vx = Math.max(-PHYS.maxSpeed, Math.min(PHYS.maxSpeed, this.vx));
      this.facing = dir as 1 | -1;
    } else {
      const decel = (this.onGround ? PHYS.decelGround : PHYS.decelAir) * dt;
      this.vx = Math.abs(this.vx) <= decel ? 0 : this.vx - Math.sign(this.vx) * decel;
    }

    if (jumpPressed) this.jumpBuf = PHYS.jumpBuffer;
    this.coyote = this.onGround ? PHYS.coyote : this.coyote - dt;
    if (this.jumpBuf > 0 && this.coyote > 0) {
      this.vy = -PHYS.jumpVel;
      this.onGround = false;
      this.coyote = 0;
      this.jumpBuf = 0;
      onJump();
    }
    this.jumpBuf -= dt;

    const g = this.vy < 0 ? (pad.jumpHeld ? PHYS.gravityHeld : PHYS.gravityCut) : PHYS.gravityFall;
    this.vy = Math.min(this.vy + g * dt, PHYS.maxFall);

    this.prevBottom = this.y + this.h;
    if (moveX(world, this, this.vx * dt)) this.vx = 0;

    const hit = moveY(world, this, this.vy * dt);
    let head: { col: number; row: number } | null = null;
    this.onGround = false;
    if (hit.hit) {
      if (this.vy > 0) {
        this.onGround = true;
      } else {
        const cx = this.x + this.w / 2;
        let best = hit.cols[0];
        for (const c of hit.cols) if (Math.abs(c * TILE + 8 - cx) < Math.abs(best * TILE + 8 - cx)) best = c;
        head = { col: best, row: hit.row };
      }
      this.vy = 0;
    }

    if (this.onGround) {
      const r = Math.floor((this.y + this.h + 1) / TILE);
      if (world.solid(Math.floor(this.x / TILE), r) && world.solid(Math.floor((this.x + this.w - 0.01) / TILE), r)) {
        this.safeX = this.x;
        this.safeY = this.y;
      }
    }

    if (this.invuln > 0) this.invuln -= dt;
    this.walkAnim = this.onGround && Math.abs(this.vx) > 4 ? this.walkAnim + Math.abs(this.vx) * dt : 0;
    return head;
  }
}
