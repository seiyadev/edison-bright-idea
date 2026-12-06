import { TILE } from '../config';
import type { InventionId } from '../content/facts';
import { buildLevel, T, type Level } from '../content/level';
import { audio } from './audio';
import type { Input, Pad } from './input';
import { Player } from './player';
import { moveX, moveY, overlap, World, type Body } from './world';

export type Mode = 'idle' | 'play' | 'paused' | 'goal' | 'done';

export interface Coin {
  x: number;
  y: number;
  taken: boolean;
}

export interface Spark extends Body {
  vx: number;
  vy: number;
  active: boolean;
  onGround: boolean;
  dead: number; // -1 = alive
}

export interface Pop {
  id: InventionId;
  x: number;
  y: number;
  baseY: number;
  t: number;
  announced: boolean;
  flying: number; // -1 = not flying yet
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
  grav: number;
}

export interface FloatText {
  x: number;
  y: number;
  text: string;
  life: number;
  color: string;
}

export interface Bump {
  c: number;
  r: number;
  t: number;
}

export interface GameEvents {
  onReveal(id: InventionId): void;
  onHud(): void;
  onGoal(): void;
  onWinDone(): void;
}

const NO_INPUT: Pad = { left: false, right: false, jumpHeld: false };

export class Game {
  level: Level;
  world!: World;
  player = new Player();
  coins: Coin[] = [];
  sparks: Spark[] = [];
  pops: Pop[] = [];
  particles: Particle[] = [];
  texts: FloatText[] = [];
  bumps: Bump[] = [];
  found = new Set<InventionId>();
  bulbs = 0;
  time = 0;
  camX = 0;
  viewW = 320;
  mode: Mode = 'idle';
  winT = -1;
  private events: GameEvents;
  private fireworkT = 0;

  constructor(events: GameEvents) {
    this.events = events;
    this.level = buildLevel();
    this.reset();
  }

  get goalX(): number {
    return this.level.goalCol * TILE;
  }

  get litLevel(): number {
    return this.winT >= 0.5 ? 6 : this.found.size;
  }

  reset(): void {
    this.world = new World(this.level);
    this.player.spawn(this.level.spawn.x, this.level.spawn.y);
    this.coins = this.level.coins.map((c) => ({ ...c, taken: false }));
    this.sparks = this.level.enemies.map((e) => ({ x: e.x, y: e.y, w: 12, h: 12, vx: -26, vy: 0, active: false, onGround: false, dead: -1 }));
    this.pops = [];
    this.particles = [];
    this.texts = [];
    this.bumps = [];
    this.found = new Set();
    this.bulbs = 0;
    this.camX = 0;
    this.winT = -1;
    this.mode = 'idle';
  }

  resume(): void {
    for (const p of this.pops) if (p.announced && p.flying < 0) p.flying = 0;
    this.mode = 'play';
    this.events.onHud();
  }

  update(dt: number, input: Input): void {
    this.time += dt;
    if (this.mode === 'paused') return;

    this.updateParticles(dt);
    if (this.mode === 'idle' || this.mode === 'done') return;

    const p = this.player;
    if (this.mode === 'play') {
      const head = p.update(dt, input, input.consumeJump(), this.world, () => audio.jump());
      if (head) this.hitBlock(head.col, head.row);
      if (p.y > this.world.rows * TILE + 24) this.respawn();
      if (p.x + p.w >= this.goalX + 4) this.startGoal();
    } else if (this.mode === 'goal') {
      const prev = this.winT;
      this.winT += dt;
      const hop = (t: number) => prev < t && this.winT >= t;
      p.update(dt, NO_INPUT, hop(1.0) || hop(1.7), this.world, () => audio.jump());
      p.facing = 1;
      if (hop(0.5)) {
        audio.win();
        this.burst(this.goalX + 8, 68, 40, ['#fff6b0', '#ffd35a', '#ffffff'], 140, 60);
        this.events.onHud();
      }
      if (this.winT > 0.5) {
        this.fireworkT -= dt;
        if (this.fireworkT <= 0) {
          this.fireworkT = 0.35;
          const fx = this.camX + 30 + Math.random() * (this.viewW - 60);
          const colors = [['#ffd35a', '#fff6b0'], ['#7ff6ff', '#ffffff'], ['#ff8a5a', '#ffe08a']][Math.floor(Math.random() * 3)];
          this.burst(fx, 20 + Math.random() * 50, 24, colors, 90, 40);
        }
      }
      if (this.winT > 3.4) {
        this.mode = 'done';
        this.events.onWinDone();
      }
    }

    this.updateCoins();
    this.updateSparks(dt);
    this.updatePops(dt);
    for (const b of this.bumps) b.t += dt;
    this.bumps = this.bumps.filter((b) => b.t < 0.2);
    this.updateCamera(dt);
  }

  private startGoal(): void {
    this.mode = 'goal';
    this.winT = 0;
    this.fireworkT = 0;
    this.events.onGoal();
  }

  private respawn(): void {
    const p = this.player;
    p.x = p.safeX;
    p.y = p.safeY - 2;
    p.vx = p.vy = 0;
    p.invuln = 1.2;
    audio.fall();
    this.texts.push({ x: p.x + p.w / 2, y: p.y - 10, text: 'OOPS!', life: 1, color: '#ffffff' });
  }

  private hitBlock(c: number, r: number): void {
    const t = this.world.tile(c, r);
    if (t === T.IDEA) {
      const id = this.world.ideaAt(c, r);
      this.world.setTile(c, r, T.USED);
      this.bumps.push({ c, r, t: 0 });
      if (id) this.pops.push({ id, x: c * TILE + 8, y: r * TILE, baseY: r * TILE, t: 0, announced: false, flying: -1 });
      audio.reveal();
      this.burst(c * TILE + 8, r * TILE, 14, ['#fff6b0', '#ffd35a'], 70, 200);
    } else {
      if (t === T.BRICK || t === T.USED) this.bumps.push({ c, r, t: 0 });
      audio.bump();
    }
    for (const s of this.sparks) {
      if (s.dead >= 0) continue;
      const onTop = Math.abs(s.y + s.h - r * TILE) < 2 && s.x + s.w > c * TILE && s.x < (c + 1) * TILE;
      if (onTop) this.killSpark(s);
    }
  }

  private updateCoins(): void {
    const p = this.player;
    for (const c of this.coins) {
      if (c.taken) continue;
      if (overlap(p, { x: c.x - 4, y: c.y - 5, w: 8, h: 10 })) {
        c.taken = true;
        this.bulbs++;
        audio.coin();
        this.burst(c.x, c.y, 6, ['#fff6b0', '#ffffff'], 50, 0);
        this.events.onHud();
      }
    }
  }

  private killSpark(s: Spark): void {
    s.dead = 0;
    audio.stomp();
    this.burst(s.x + 6, s.y + 8, 12, ['#7ff6ff', '#ffe14a', '#ffffff'], 80, 150);
    this.texts.push({ x: s.x + 6, y: s.y - 6, text: 'ZAP!', life: 0.8, color: '#ffe14a' });
  }

  private updateSparks(dt: number): void {
    const p = this.player;
    const w = this.world;
    for (const s of this.sparks) {
      if (s.dead >= 0) {
        s.dead += dt;
        continue;
      }
      if (!s.active) {
        if (s.x < this.camX + this.viewW + 24) s.active = true;
        else continue;
      }
      s.vy = Math.min(s.vy + 1500 * dt, 400);
      if (moveX(w, s, s.vx * dt)) s.vx = -s.vx;
      const falling = s.vy > 0;
      const hy = moveY(w, s, s.vy * dt);
      s.onGround = hy.hit && falling;
      if (hy.hit) s.vy = 0;
      if (s.onGround) {
        const fx = s.vx > 0 ? s.x + s.w + 1 : s.x - 1;
        if (!w.solid(Math.floor(fx / TILE), Math.floor((s.y + s.h + 1) / TILE))) s.vx = -s.vx;
      }
      if (s.y > w.rows * TILE + 32) s.dead = 99;

      if (this.mode !== 'play') continue;
      const box = { x: s.x + 1, y: s.y + 2, w: s.w - 2, h: s.h - 2 };
      if (!overlap(p, box)) continue;
      if (p.vy > 0 && p.prevBottom <= s.y + 7) {
        this.killSpark(s);
        p.vy = -300;
      } else if (p.invuln <= 0) {
        const away = p.x + p.w / 2 < s.x + s.w / 2 ? -1 : 1;
        p.vx = away * 170;
        p.vy = -230;
        p.invuln = 1.3;
        audio.hurt();
        this.texts.push({ x: p.x + p.w / 2, y: p.y - 8, text: 'OUCH!', life: 0.9, color: '#ff8a8a' });
      }
    }
    this.sparks = this.sparks.filter((s) => s.dead < 0.5);
  }

  private updatePops(dt: number): void {
    for (const pop of this.pops) {
      pop.t += dt;
      if (pop.flying < 0) {
        const k = Math.min(1, pop.t / 0.35);
        pop.y = pop.baseY - 20 * (1 - (1 - k) * (1 - k));
        if (pop.t > 0.75 && !pop.announced && this.mode === 'play') {
          pop.announced = true;
          this.found.add(pop.id);
          this.mode = 'paused';
          this.events.onReveal(pop.id);
        }
      } else {
        pop.flying += dt;
        pop.y -= 170 * dt;
        if (Math.random() < 0.5) this.burst(pop.x, pop.y + 8, 1, ['#fff6b0', '#ffd35a'], 20, 0);
      }
    }
    this.pops = this.pops.filter((p) => p.flying < 0.7);
  }

  private updateCamera(dt: number): void {
    const p = this.player;
    const target = p.x + p.w / 2 - this.viewW * 0.42;
    this.camX += (target - this.camX) * Math.min(1, dt * 6);
    this.camX = Math.max(0, Math.min(this.world.pixelWidth - this.viewW, this.camX));
  }

  burst(x: number, y: number, n: number, colors: string[], speed: number, grav: number): void {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.6);
      const life = 0.4 + Math.random() * 0.5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life,
        max: life,
        color: colors[i % colors.length],
        size: Math.random() < 0.3 ? 2 : 1,
        grav,
      });
    }
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      p.life -= dt;
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const t of this.texts) {
      t.life -= dt;
      t.y -= 18 * dt;
    }
    this.texts = this.texts.filter((t) => t.life > 0);
  }
}
