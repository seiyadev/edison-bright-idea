import { buildSign, type EdisonFrame, type Sprites } from '../art/sprites';
import { drawTextC, makeCanvas } from '../art/pixel';
import { GROUND_Y, TILE, VIEW_H } from '../config';
import { T, type Level } from '../content/level';
import type { Game } from './game';

type Canvas = HTMLCanvasElement;

const mod = (a: number, n: number) => ((a % n) + n) % n;

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

interface Win {
  x: number;
  y: number;
  seed: number;
}

export class Renderer {
  private s: Sprites;
  private signs: { x: number; c: Canvas }[];
  private hills: Canvas;
  private poles: Canvas;
  private town: Canvas;
  private townCtx: CanvasRenderingContext2D;
  private townBase: Canvas;
  private windows: Win[] = [];
  private townLit = -1;
  private stars: { x: number; y: number; p: number; big: boolean }[] = [];
  private firstIdea: { x: number; y: number } | null = null;

  constructor(sprites: Sprites, level: Level) {
    this.s = sprites;
    this.signs = level.signs.map((sg) => {
      const c = buildSign(sg.lines);
      return { x: sg.col * TILE + 8 - Math.floor(c.width / 2), c };
    });
    this.hills = this.buildHills();
    this.poles = this.buildPoles();
    this.townBase = this.buildTownBase();
    [this.town, this.townCtx] = makeCanvas(this.townBase.width, VIEW_H);
    const r = rng(99);
    for (let i = 0; i < 70; i++) this.stars.push({ x: r() * 512, y: 4 + r() * 96, p: r() * 6.28, big: r() < 0.15 });
    let best = Infinity;
    for (const key of level.ideas.keys()) {
      const c = key % level.cols;
      if (c < best) {
        best = c;
        this.firstIdea = { x: c * TILE + 8, y: Math.floor(key / level.cols) * TILE + TILE };
      }
    }
  }

  private buildHills(): Canvas {
    const [c, ctx] = makeCanvas(512, VIEW_H);
    const tau = Math.PI * 2;
    for (let x = 0; x < 512; x++) {
      const u = (x / 512) * tau;
      const h = Math.round(122 + 10 * Math.sin(u * 2) + 6 * Math.sin(u * 5 + 1) + 3 * Math.sin(u * 11));
      ctx.fillStyle = '#1b2357';
      ctx.fillRect(x, h, 1, 2);
      ctx.fillStyle = '#121942';
      ctx.fillRect(x, h + 2, 1, VIEW_H - h);
    }
    return c;
  }

  private buildPoles(): Canvas {
    const P = 192;
    const [c, ctx] = makeCanvas(P, VIEW_H);
    const col = '#0b0f2c';
    ctx.fillStyle = col;
    ctx.fillRect(20, 86, 3, 90);
    ctx.fillRect(12, 90, 19, 2);
    ctx.fillStyle = '#4a5a8a';
    ctx.fillRect(13, 88, 2, 2);
    ctx.fillRect(28, 88, 2, 2);
    ctx.fillStyle = col;
    for (let x = 0; x < P; x++) {
      const t1 = mod(x - 14, P) / P;
      const t2 = mod(x - 29, P) / P;
      ctx.fillRect(x, Math.round(90 + 56 * t1 * (1 - t1)), 1, 1);
      ctx.fillRect(x, Math.round(90 + 48 * t2 * (1 - t2)), 1, 1);
    }
    return c;
  }

  private buildTownBase(): Canvas {
    const W = 640;
    const [c, ctx] = makeCanvas(W, VIEW_H);
    const r = rng(7);
    const base = 166;
    let x = 4;
    const colors = ['#1a2052', '#1e255c', '#171c4a', '#20285f'];
    while (x < W - 40) {
      const w = 26 + Math.floor(r() * 34);
      const h = 34 + Math.floor(r() * 56);
      const top = base - h;
      const color = colors[Math.floor(r() * colors.length)];
      ctx.fillStyle = color;
      ctx.fillRect(x, top, w, h + 30);
      const roof = r();
      ctx.fillStyle = '#131840';
      if (roof < 0.45) {
        const half = w / 2;
        for (let i = 0; i <= half; i++) ctx.fillRect(x + i, top - Math.floor(i * 0.6), w - 2 * i, Math.max(1, Math.floor(i * 0.6) + 1));
      } else if (roof < 0.7) {
        ctx.fillRect(x + w - 10, top - 10, 5, 10);
        ctx.fillRect(x, top - 2, w, 2);
      } else {
        ctx.fillRect(x, top - 2, w, 2);
      }
      for (let wy = top + 6; wy < base - 6; wy += 9)
        for (let wx = x + 4; wx < x + w - 5; wx += 7) this.windows.push({ x: wx, y: wy, seed: r() });
      x += w + 4 + Math.floor(r() * 18);
    }
    return c;
  }

  private refreshTown(lit: number): void {
    if (lit === this.townLit) return;
    this.townLit = lit;
    const ctx = this.townCtx;
    ctx.clearRect(0, 0, this.town.width, VIEW_H);
    ctx.drawImage(this.townBase, 0, 0);
    const limit = lit >= 6 ? 2 : 0.1 + lit * 0.16;
    for (const w of this.windows) {
      const on = w.seed < limit;
      ctx.fillStyle = on ? '#ffd35a' : '#2a3170';
      ctx.fillRect(w.x, w.y, 3, 4);
      if (on) {
        ctx.fillStyle = '#fff3b8';
        ctx.fillRect(w.x + 1, w.y + 1, 1, 2);
      }
    }
  }

  private tileRepeat(ctx: CanvasRenderingContext2D, img: Canvas, offset: number, W: number): void {
    let x = -mod(Math.round(offset), img.width);
    for (; x < W; x += img.width) ctx.drawImage(img, x, 0);
  }

  draw(ctx: CanvasRenderingContext2D, g: Game): void {
    const W = ctx.canvas.width;
    const cam = Math.round(g.camX);
    const t = g.time;
    const winK = g.winT >= 0.5 ? Math.min(1, (g.winT - 0.5) / 0.8) : 0;

    const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    sky.addColorStop(0, '#090d2b');
    sky.addColorStop(0.55, '#1b2062');
    sky.addColorStop(1, '#3d2f72');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, VIEW_H);

    for (const st of this.stars) {
      const x = mod(st.x - cam * 0.05, 512);
      if (x > W) continue;
      const tw = Math.sin(t * 2 + st.p);
      ctx.fillStyle = tw > 0.6 ? '#ffffff' : tw > -0.4 ? '#c9d2ff' : '#6f78b8';
      ctx.fillRect(Math.round(x), Math.round(st.y), st.big ? 2 : 1, st.big ? 2 : 1);
    }
    ctx.drawImage(this.s.moon, W - 60, 14);

    this.tileRepeat(ctx, this.hills, cam * 0.15, W);
    this.refreshTown(g.litLevel);
    this.tileRepeat(ctx, this.town, cam * 0.4, W);
    this.tileRepeat(ctx, this.poles, cam * 0.7, W);

    if (winK > 0) {
      ctx.fillStyle = `rgba(255,190,90,${0.14 * winK})`;
      ctx.fillRect(0, 0, W, VIEW_H);
    }

    for (const sg of this.signs) {
      const x = sg.x - cam;
      if (x > W || x + sg.c.width < 0) continue;
      ctx.drawImage(sg.c, x, GROUND_Y - sg.c.height);
    }

    this.drawLamp(ctx, g, cam, winK);
    this.drawTiles(ctx, g, cam, W);

    for (const c of g.coins) {
      if (c.taken) continue;
      const x = c.x - cam;
      if (x < -8 || x > W + 8) continue;
      const bob = Math.round(Math.sin(t * 4 + c.x * 0.05) * 1.5);
      ctx.drawImage(this.s.coin, Math.round(x - 4), c.y - 5 + bob);
    }

    const sf = Math.floor(t * 6) % 2;
    for (const s of g.sparks) {
      const x = Math.round(s.x - cam - 2);
      if (x < -16 || x > W) continue;
      const img = s.dead >= 0 ? this.s.sparkSquash : this.s.spark[sf];
      ctx.drawImage(img, x, Math.round(s.y - 4));
    }

    for (const p of g.pops) {
      const x = Math.round(p.x - cam);
      const y = Math.round(p.y);
      ctx.save();
      if (p.flying >= 0) ctx.globalAlpha = Math.max(0, 1 - p.flying / 0.7);
      const glow = ctx.createRadialGradient(x, y - 8, 1, x, y - 8, 16);
      glow.addColorStop(0, 'rgba(255,240,160,0.8)');
      glow.addColorStop(1, 'rgba(255,240,160,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 16, y - 24, 32, 32);
      ctx.drawImage(this.s.inventions[p.id], x - 8, y - 16);
      ctx.restore();
    }

    this.drawPlayer(ctx, g, cam);
    this.drawHint(ctx, g, cam);

    for (const p of g.particles) {
      ctx.globalAlpha = Math.min(1, p.life / p.max + 0.2);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - cam), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;
    for (const tx of g.texts) drawTextC(ctx, tx.text, Math.round(tx.x - cam), Math.round(tx.y), tx.color, '#1b1428');
  }

  private drawTiles(ctx: CanvasRenderingContext2D, g: Game, cam: number, W: number): void {
    const w = g.world;
    const s = this.s;
    const c0 = Math.max(0, Math.floor(cam / TILE) - 1);
    const c1 = Math.min(w.cols - 1, Math.floor((cam + W) / TILE) + 1);
    const ideaFrame = [0, 1, 2, 1][Math.floor(g.time * 5) % 4];
    const isBat = (t: number) => t === T.BAT_L || t === T.BAT_R;
    for (let r = 0; r < w.rows; r++)
      for (let c = c0; c <= c1; c++) {
        const t = w.tile(c, r);
        if (t === T.EMPTY) continue;
        const x = c * TILE - cam;
        let y = r * TILE;
        const bump = g.bumps.find((b) => b.c === c && b.r === r);
        if (bump) y -= Math.round(Math.sin((bump.t / 0.2) * Math.PI) * 5);
        switch (t) {
          case T.GROUND:
            ctx.drawImage(w.tile(c, r - 1) === T.GROUND ? s.groundFill : s.groundTop, x, y);
            break;
          case T.BRICK:
            ctx.drawImage(s.brick, x, y);
            break;
          case T.IDEA:
            ctx.drawImage(s.idea[ideaFrame], x, y);
            break;
          case T.USED:
            ctx.drawImage(s.used, x, y);
            break;
          case T.CRATE:
            ctx.drawImage(s.crate, x, y);
            break;
          case T.BAT_L:
          case T.BAT_R: {
            const side = t === T.BAT_L ? 0 : 1;
            if (!isBat(w.tile(c, r - 1))) ctx.drawImage(s.batCap[side], x, y - 4);
            else if (!isBat(w.tile(c, r - 2))) ctx.drawImage(s.batLabel[side], x, y);
            else ctx.drawImage(s.batBody[side], x, y);
            break;
          }
        }
      }
  }

  private drawLamp(ctx: CanvasRenderingContext2D, g: Game, cam: number, winK: number): void {
    const gx = g.goalX + 8 - cam;
    if (gx < -80 || gx > ctx.canvas.width + 80) return;
    const top = 84;
    const cy = top - 16;
    if (winK > 0) {
      const r = 70 + Math.sin(g.time * 6) * 4;
      const glow = ctx.createRadialGradient(gx, cy, 2, gx, cy, r);
      glow.addColorStop(0, `rgba(255,240,170,${0.85 * winK})`);
      glow.addColorStop(0.4, `rgba(255,210,110,${0.35 * winK})`);
      glow.addColorStop(1, 'rgba(255,200,100,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(gx - r, cy - r, r * 2, r * 2);
    } else {
      const a = 0.18 + 0.1 * Math.sin(g.time * 3);
      const glow = ctx.createRadialGradient(gx, cy, 2, gx, cy, 26);
      glow.addColorStop(0, `rgba(255,240,170,${a})`);
      glow.addColorStop(1, 'rgba(255,240,170,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(gx - 26, cy - 26, 52, 52);
    }
    ctx.fillStyle = '#14141e';
    ctx.fillRect(gx - 3, top, 6, GROUND_Y - top);
    ctx.fillStyle = '#2e2e42';
    ctx.fillRect(gx - 2, top, 4, GROUND_Y - top);
    ctx.fillStyle = '#50506a';
    ctx.fillRect(gx - 2, top, 1, GROUND_Y - top);
    ctx.fillStyle = '#14141e';
    ctx.fillRect(gx - 7, GROUND_Y - 8, 14, 8);
    ctx.fillRect(gx - 5, 122, 10, 4);
    ctx.fillRect(gx - 8, top - 2, 16, 5);
    ctx.fillStyle = '#3c3c56';
    ctx.fillRect(gx - 6, GROUND_Y - 7, 12, 6);
    ctx.fillRect(gx - 4, 123, 8, 2);
    ctx.fillRect(gx - 7, top - 1, 14, 3);
    ctx.drawImage(winK > 0 ? this.s.lampOn : this.s.lampOff, gx - 16, top - 30);
    if (g.winT < 0) drawTextC(ctx, 'LIGHT IT UP!', gx, top - 40 + Math.round(Math.sin(g.time * 3)), '#fff4c2', '#1b1428');
  }

  private drawPlayer(ctx: CanvasRenderingContext2D, g: Game, cam: number): void {
    const p = g.player;
    if (p.invuln > 0 && Math.floor(g.time * 20) % 2 === 0) return;
    let frame: EdisonFrame = 'idle';
    if (!p.onGround) frame = 'jump';
    else if (p.walkAnim > 0) frame = (['walk1', 'walk2', 'walk3', 'walk2'] as const)[Math.floor(p.walkAnim / 7) % 4];
    const img = this.s.edison[frame][p.facing === 1 ? 0 : 1];
    ctx.drawImage(img, Math.round(p.x - cam) - 3, Math.round(p.y) - 2);
  }

  private drawHint(ctx: CanvasRenderingContext2D, g: Game, cam: number): void {
    const b = this.firstIdea;
    if (!b || g.found.size > 0 || g.mode !== 'play' || g.pops.length) return;
    const p = g.player;
    if (Math.abs(p.x + p.w / 2 - b.x) > 90) return;
    const x = Math.round(b.x - cam);
    const y = b.y + 4 + Math.round(Math.abs(Math.sin(g.time * 5)) * 3);
    ctx.fillStyle = '#1b1428';
    for (let i = 0; i < 5; i++) ctx.fillRect(x - i - 1, y + i, i * 2 + 2, 1);
    ctx.fillRect(x - 2, y + 5, 4, 5);
    ctx.fillStyle = '#ffe14a';
    for (let i = 1; i < 4; i++) ctx.fillRect(x - i, y + i, i * 2, 1);
    ctx.fillRect(x - 1, y + 4, 2, 5);
    drawTextC(ctx, 'JUMP!', x, y + 12, '#ffe14a', '#1b1428');
  }
}
