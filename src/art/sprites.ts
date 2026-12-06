import type { InventionId } from '../content/facts';
import { PixelGrid, drawText, greyscale, makeCanvas, textWidth, type Pal, FONT_H } from './pixel';

type Canvas = HTMLCanvasElement;
type Dots = [number, number][];

const EP: Pal = {
  K: '#1b1428',
  H: '#ecebf2',
  h: '#a6a6bd',
  S: '#f6c7a0',
  s: '#d9966c',
  W: '#fbfbff',
  R: '#c0283c',
  C: '#2e3352',
  c: '#4b5180',
  V: '#7a5236',
  P: '#3a3a52',
  B: '#2a1c14',
  m: '#a8584a',
};

const HEAD = [
  '................',
  '.....KKKKKK.....',
  '...KKHHHHHHKK...',
  '..KHHHHHHHHHHK..',
  '..KHhHHHHHHHHK..',
  '..KhhHHSSSSSSK..',
  '..KhHSSSSSSSSK..',
  '..KhSShhSShhSK..',
  '..KSsSSKSSSKSK..',
  '...KsSSSSSSSSSK.',
  '...KssSSSmmSSK..',
  '....KKsSSSSKK...',
];

const TORSO = [
  '....KKWRRRWKK...',
  '...KCCWWRWWCCK..',
  '..KCCCCWWWCCCCK.',
  '..KCcCCVWVCCcCK.',
  '..KCcCCVVVCCcCK.',
  '..KSKCCCCCCCKSK.',
  '...KCCCCCCCCCK..',
];

const TORSO_JUMP = [
  '....KKWRRRWKK.KS',
  '...KCCWWRWWCCKCK',
  '..KCCCCWWWCCCCK.',
  '..KCcCCVWVCCcCK.',
  '..KCcCCVVVCCcCK.',
  '.KSKCCCCCCCCCK..',
  '...KCCCCCCCCCK..',
];

const LEGS_IDLE = ['....KPPPPPPK....', '....KPPKKPPK....', '....KPPKKPPK....', '....KBBBKBBBK...', '....KKKKKKKKK...'];
const LEGS_A = ['....KPPPPPPK....', '...KPPKKKPPK....', '..KPPK...KPPK...', '.KBBBK....KBBBK.', '.KKKKK....KKKKK.'];
const LEGS_B = ['....KPPPPPPK....', '.....KPPPPK.....', '.....KPPPPK.....', '.....KBBBBBK....', '.....KKKKKKK....'];
const LEGS_C = ['....KPPPPPPK....', '....KPPKKPPK....', '...KPPK.KPPK....', '..KBBBK.KBBBK...', '..KKKKK.KKKKK...'];

export type EdisonFrame = 'idle' | 'walk1' | 'walk2' | 'walk3' | 'jump';

function edisonGrid(frame: EdisonFrame): PixelGrid {
  const torso = frame === 'jump' ? TORSO_JUMP : TORSO;
  const legs = { idle: LEGS_IDLE, walk1: LEGS_A, walk2: LEGS_B, walk3: LEGS_C, jump: LEGS_A }[frame];
  return PixelGrid.parse([...HEAD, ...torso, ...legs], EP);
}

const BULB_PAL: Pal = { K: '#3a2a10', Y: '#fff2a0', W: '#ffffff', O: '#ff9a2a', G: '#b8bccb', g: '#7d8196' };

const COIN = ['..KKKK..', '.KYYWYK.', 'KYYYYWYK', 'KYYOOYYK', 'KYOYYOYK', '.KYOOYK.', '..KYYK..', '..KGGK..', '..KggK..', '...KK...'];

const BIG_BULB = [
  '......KKKK......',
  '....KKYYYYKK....',
  '...KYYWWYYYYK...',
  '..KYWWYYYYYYYK..',
  '..KYWYYYYYYYYK..',
  '..KYWYYOOOYYYK..',
  '..KYYYOYYYOYYK..',
  '...KYYOYYYOYK...',
  '....KYYOYOYK....',
  '.....KYYYYK.....',
  '.....KGGGGK.....',
  '.....KgggGK.....',
  '.....KGGGGK.....',
  '.....KgggGK.....',
  '......KggK......',
  '.......KK.......',
];

function dots(g: PixelGrid, pts: Dots, c: string): void {
  for (const [x, y] of pts) g.set(x, y, c);
}

function sparkGrid(frame: number): PixelGrid {
  const g = new PixelGrid(16, 16);
  const cx = 8;
  const cy = 9;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + (frame ? Math.PI / 8 : 0);
    if (Math.sin(a) > 0.6) continue;
    for (let r = 4.5; r <= 7; r += 0.5) g.set(Math.floor(cx + Math.cos(a) * r), Math.floor(cy + Math.sin(a) * r), '#ffe14a');
  }
  g.circle(cx, cy, 4.6, '#5fe8ff');
  g.circle(cx - 0.8, cy - 0.8, 2.6, '#d8fdff');
  g.rect(6, 8, 1, 2, '#141238');
  g.rect(10, 8, 1, 2, '#141238');
  if (frame) {
    g.rect(5, 14, 2, 1, '#141238');
    g.rect(10, 14, 2, 1, '#141238');
  } else {
    g.rect(4, 14, 2, 1, '#141238');
    g.rect(9, 14, 2, 1, '#141238');
  }
  return g.outline('#141238');
}

function sparkSquashGrid(): PixelGrid {
  const g = new PixelGrid(16, 16);
  g.ellipse(8, 13, 6.5, 2.6, '#5fe8ff');
  g.ellipse(7, 12.6, 3.5, 1.2, '#d8fdff');
  dots(g, [[5, 12], [6, 13], [10, 12], [11, 13], [5, 13], [6, 12], [10, 13], [11, 12]], '#141238');
  return g.outline('#141238');
}

function phonographGrid(): PixelGrid {
  const g = new PixelGrid(16, 16);
  g.poly([[4, 11], [6, 11], [11, 6], [8.5, 3.5]], '#e0a030');
  g.circle(11, 5, 4, '#e8ac38');
  g.circle(11.6, 5, 2.6, '#8a5414');
  g.circle(12, 5, 1.4, '#4a2a08');
  g.rect(2, 11, 10, 4, '#8a5a2a');
  g.rect(2, 11, 10, 1, '#c08a50');
  g.rect(2, 14, 10, 1, '#6a4020');
  g.rect(3, 10, 8, 1, '#30303c');
  g.rect(12, 12, 2, 1, '#c8ccd6');
  g.set(13, 11, '#c8ccd6');
  g.set(9, 7, '#ffe08a');
  g.set(8, 5, '#ffe08a');
  return g.outline('#22150a');
}

function microphoneGrid(): PixelGrid {
  const g = new PixelGrid(16, 16);
  g.rect(4, 13, 8, 2, '#30303c');
  g.rect(5, 12, 6, 1, '#4a4a5c');
  g.rect(7, 6, 2, 6, '#30303c');
  g.rect(7, 6, 1, 6, '#5a5a70');
  g.circle(8, 4, 3.2, '#d9a640');
  g.circle(8, 4, 1.6, '#30303c');
  g.set(6, 2, '#ffe08a');
  g.rect(1, 6, 3, 5, '#30303c');
  g.rect(1, 6, 1, 5, '#5a5a70');
  g.rect(4, 8, 3, 1, '#d9a640');
  return g.outline('#120e1a');
}

function kinetoscopeGrid(): PixelGrid {
  const g = new PixelGrid(16, 16);
  g.circle(5, 4, 2.9, '#30303c');
  g.circle(5, 4, 1, '#c8ccd6');
  g.circle(10.5, 3.5, 2.9, '#30303c');
  g.circle(10.5, 3.5, 1, '#c8ccd6');
  g.rect(2, 7, 9, 6, '#8a5a2a');
  g.rect(2, 7, 9, 1, '#c08a50');
  g.rect(3, 9, 5, 2, '#6a4020');
  g.rect(11, 8, 2, 4, '#30303c');
  g.rect(13, 7, 2, 6, '#30303c');
  g.set(14, 9, '#7fd0ff');
  g.set(14, 10, '#7fd0ff');
  g.rect(1, 9, 1, 2, '#c8ccd6');
  g.line(4, 13, 3, 14, '#5a3818');
  g.line(8, 13, 9, 14, '#5a3818');
  return g.outline('#120e1a');
}

function electricGrid(): PixelGrid {
  const g = new PixelGrid(16, 16);
  g.rect(3, 2, 2, 13, '#8a5a2a');
  g.rect(3, 2, 1, 13, '#b07a44');
  g.rect(1, 4, 6, 1, '#8a5a2a');
  g.poly([[8.5, 9.5], [12, 6], [15.5, 9.5]], '#c0283c');
  g.rect(9, 9, 6, 6, '#e6dcc0');
  g.rect(11, 11, 2, 2, '#ffd84a');
  g.rect(9, 14, 6, 1, '#b8ac90');
  g.outline('#120e1a');
  g.set(7, 4, '#120e1a');
  g.line(7, 4, 11, 6, '#120e1a');
  dots(g, [[1, 3], [6, 3]], '#e8f0ff');
  return g;
}

function bulbGrid(): PixelGrid {
  return PixelGrid.parse(BIG_BULB, BULB_PAL);
}

export const INVENTION_GRIDS: Record<InventionId, () => PixelGrid> = {
  microphone: microphoneGrid,
  phonograph: phonographGrid,
  bulb: bulbGrid,
  electric: electricGrid,
  kinetoscope: kinetoscopeGrid,
};

function dirt(g: PixelGrid, variant: number): void {
  g.rect(0, 0, 16, 16, '#714428');
  const dark: Dots = variant
    ? [[3, 2], [10, 4], [14, 9], [6, 10], [1, 12], [12, 14], [8, 7]]
    : [[2, 8], [9, 10], [13, 7], [5, 13], [11, 14], [1, 15], [7, 6], [14, 12]];
  const light: Dots = variant ? [[6, 3], [12, 11], [2, 6]] : [[4, 10], [12, 11], [8, 14], [0, 11]];
  dots(g, dark, '#55311c');
  dots(g, light, '#8f5e3a');
}

function groundTop(): PixelGrid {
  const g = new PixelGrid(16, 16);
  dirt(g, 0);
  g.rect(0, 0, 16, 4, '#3f8a3a');
  g.rect(0, 0, 16, 1, '#79cf5c');
  g.rect(0, 1, 16, 1, '#5bb04a');
  for (const x of [1, 2, 5, 9, 10, 13]) g.set(x, 4, '#3f8a3a');
  for (const x of [2, 10]) g.set(x, 5, '#2f6e2c');
  return g;
}

function groundFill(): PixelGrid {
  const g = new PixelGrid(16, 16);
  dirt(g, 1);
  return g;
}

function brick(): PixelGrid {
  const g = new PixelGrid(16, 16);
  g.rect(0, 0, 16, 16, '#b4532c');
  for (let b = 0; b < 4; b++) {
    const y0 = b * 4;
    g.rect(0, y0, 16, 1, '#de8455');
    for (const x of b % 2 === 0 ? [7, 15] : [3, 11]) g.rect(x, y0, 1, 3, '#5c2414');
    g.rect(0, y0 + 3, 16, 1, '#5c2414');
  }
  return g;
}

function blockFrame(g: PixelGrid, border: string, fill: string, hi: string, lo: string): void {
  g.rect(0, 0, 16, 16, border);
  g.rect(1, 1, 14, 14, fill);
  g.rect(1, 1, 14, 1, hi);
  g.rect(1, 1, 1, 14, hi);
  g.rect(1, 14, 14, 1, lo);
  g.rect(14, 1, 1, 14, lo);
  dots(g, [[2, 2], [13, 2], [2, 13], [13, 13]], border);
}

function ideaBlock(f: number): PixelGrid {
  const g = new PixelGrid(16, 16);
  blockFrame(g, '#6b3a0a', '#f2b01e', '#ffe08a', '#c07a12');
  const glass = ['#fff6c8', '#ffffff', '#fff0a0'][f];
  g.circle(8, 6.5, 4.4, '#6b3a0a');
  g.circle(8, 6.5, 3.4, glass);
  g.rect(5, 10, 6, 3, '#6b3a0a');
  g.rect(6, 10, 4, 1, '#d6d8e2');
  g.rect(6, 11, 4, 1, '#8a8ea0');
  g.rect(7, 12, 2, 1, '#d6d8e2');
  dots(g, [[6, 7], [7, 6], [8, 7], [9, 6]], f === 1 ? '#ff6a00' : '#ff9a2a');
  if (f === 1) dots(g, [[6, 4], [6, 5]], '#ffffff');
  return g;
}

function usedBlock(): PixelGrid {
  const g = new PixelGrid(16, 16);
  blockFrame(g, '#4a2a10', '#8d5f35', '#a87a4c', '#6e4523');
  return g;
}

function crate(): PixelGrid {
  const g = new PixelGrid(16, 16);
  blockFrame(g, '#4f3214', '#b37a3d', '#d49a5a', '#80521f');
  g.rect(1, 5, 14, 1, '#80521f');
  g.rect(1, 10, 14, 1, '#80521f');
  g.line(2, 13, 13, 2, '#80521f');
  return g;
}

function batteryBody(g: PixelGrid, y0: number, h: number): void {
  g.rect(0, y0, 32, h, '#2a4f8f');
  g.rect(1, y0, 3, h, '#4f7fd0');
  g.rect(5, y0, 2, h, '#3a66b2');
  g.rect(24, y0, 7, h, '#1f3a6d');
  g.rect(0, y0, 1, h, '#101c36');
  g.rect(31, y0, 1, h, '#101c36');
}

function batteryCap(): PixelGrid {
  const g = new PixelGrid(32, 20); // terminal sticks 4px above the tile
  g.rect(11, 0, 10, 4, '#3c404c');
  g.rect(12, 1, 8, 3, '#c8ccd6');
  g.rect(12, 1, 8, 1, '#f2f4f8');
  batteryBody(g, 9, 11);
  g.rect(0, 4, 32, 5, '#3c404c');
  g.rect(1, 5, 30, 3, '#b8bcc8');
  g.rect(1, 5, 30, 1, '#eceef4');
  return g;
}

function batteryLabel(): PixelGrid {
  const g = new PixelGrid(32, 16);
  batteryBody(g, 0, 16);
  g.rect(1, 4, 30, 8, '#f2c230');
  g.rect(1, 4, 30, 1, '#ffe07a');
  g.rect(1, 11, 30, 1, '#b8891a');
  g.rect(8, 7, 5, 1, '#2a1a10');
  g.rect(10, 5, 1, 5, '#2a1a10');
  dots(g, [[20, 5], [19, 6], [18, 7], [19, 7], [20, 7], [21, 7], [20, 8], [19, 9], [17, 7]], '#2a1a10');
  return g;
}

function batteryPlain(): PixelGrid {
  const g = new PixelGrid(32, 16);
  batteryBody(g, 0, 16);
  return g;
}

function halves(g: PixelGrid): [Canvas, Canvas] {
  const full = g.toCanvas();
  const out: Canvas[] = [0, 1].map((i) => {
    const [c, ctx] = makeCanvas(16, g.h);
    ctx.drawImage(full, -16 * i, 0);
    return c;
  });
  return [out[0], out[1]];
}

function moonGrid(): PixelGrid {
  const g = new PixelGrid(24, 24);
  g.circle(12, 12, 10, '#f3edcf');
  g.circle(8, 9, 2.2, '#d9d1a8');
  g.circle(15, 14, 3, '#d9d1a8');
  g.circle(9.5, 17, 1.5, '#d9d1a8');
  g.circle(16, 7, 1.2, '#d9d1a8');
  return g;
}

export function buildSign(lines: string[]): Canvas {
  const first = lines[0];
  const firstScale = textWidth(first, 2) <= 64 ? 2 : 1;
  const widths = lines.map((l, i) => textWidth(l, i === 0 ? firstScale : 1));
  const bw = Math.max(...widths) + 10;
  const lineH = (i: number) => (i === 0 ? FONT_H * firstScale : FONT_H);
  const bh = lines.reduce((s, _l, i) => s + lineH(i) + 2, 0) + 6;
  const postH = 14;
  const [c, ctx] = makeCanvas(bw, bh + postH);
  ctx.fillStyle = '#2a170a';
  ctx.fillRect(bw / 2 - 3, bh - 1, 6, postH + 1);
  ctx.fillStyle = '#6b4220';
  ctx.fillRect(bw / 2 - 2, bh - 1, 4, postH + 1);
  ctx.fillStyle = '#2a170a';
  ctx.fillRect(0, 0, bw, bh);
  ctx.fillStyle = '#9a6a38';
  ctx.fillRect(1, 1, bw - 2, bh - 2);
  ctx.fillStyle = '#c08a50';
  ctx.fillRect(1, 1, bw - 2, 1);
  ctx.fillStyle = '#7e5428';
  ctx.fillRect(1, bh - 2, bw - 2, 1);
  for (let y = 5; y < bh - 3; y += 6) ctx.fillRect(3, y, bw - 6, 1);
  let y = 4;
  lines.forEach((l, i) => {
    const s = i === 0 ? firstScale : 1;
    const x = Math.round((bw - widths[i]) / 2);
    drawText(ctx, l, x + 1, y + 1, '#3b2210', s);
    drawText(ctx, l, x, y, i === 0 ? '#fff4c2' : '#ffe7a8', s);
    y += lineH(i) + 2;
  });
  return c;
}

export interface Sprites {
  edison: Record<EdisonFrame, [Canvas, Canvas]>;
  edisonGrid: (f: EdisonFrame) => PixelGrid;
  groundTop: Canvas;
  groundFill: Canvas;
  brick: Canvas;
  idea: Canvas[];
  used: Canvas;
  crate: Canvas;
  batCap: [Canvas, Canvas];
  batLabel: [Canvas, Canvas];
  batBody: [Canvas, Canvas];
  coin: Canvas;
  spark: Canvas[];
  sparkSquash: Canvas;
  inventions: Record<InventionId, Canvas>;
  lampOff: Canvas;
  lampOn: Canvas;
  moon: Canvas;
}

export function buildSprites(): Sprites {
  const frames: EdisonFrame[] = ['idle', 'walk1', 'walk2', 'walk3', 'jump'];
  const edison = {} as Sprites['edison'];
  for (const f of frames) {
    const g = edisonGrid(f);
    edison[f] = [g.toCanvas(), g.flipX().toCanvas()];
  }
  const inventions = {} as Record<InventionId, Canvas>;
  for (const id of Object.keys(INVENTION_GRIDS) as InventionId[]) inventions[id] = INVENTION_GRIDS[id]().toCanvas();

  const lampOffGrid = bulbGrid().map((c) => ({ '#fff2a0': '#5d6386', '#ffffff': '#8a90b4', '#ff9a2a': '#34364a' })[c] ?? c);

  return {
    edison,
    edisonGrid,
    groundTop: groundTop().toCanvas(),
    groundFill: groundFill().toCanvas(),
    brick: brick().toCanvas(),
    idea: [0, 1, 2].map((f) => ideaBlock(f).toCanvas()),
    used: usedBlock().toCanvas(),
    crate: crate().toCanvas(),
    batCap: halves(batteryCap()),
    batLabel: halves(batteryLabel()),
    batBody: halves(batteryPlain()),
    coin: PixelGrid.parse(COIN, BULB_PAL).toCanvas(),
    spark: [0, 1].map((f) => sparkGrid(f).toCanvas()),
    sparkSquash: sparkSquashGrid().toCanvas(),
    inventions,
    lampOff: lampOffGrid.toCanvas(2),
    lampOn: bulbGrid().toCanvas(2),
    moon: moonGrid().toCanvas(),
  };
}

export function inventionCanvas(id: InventionId, found = true): Canvas {
  const g = INVENTION_GRIDS[id]();
  return (found ? g : g.map(greyscale)).toCanvas();
}
