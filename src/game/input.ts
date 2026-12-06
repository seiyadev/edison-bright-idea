export interface Pad {
  left: boolean;
  right: boolean;
  jumpHeld: boolean;
}

const LEFT_KEYS = new Set(['ArrowLeft', 'KeyA']);
const RIGHT_KEYS = new Set(['ArrowRight', 'KeyD']);
const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW', 'KeyZ', 'KeyK']);

function capture(el: HTMLElement, id: number): void {
  try {
    el.setPointerCapture(id);
  } catch {
    // pointer already released
  }
}

export class Input implements Pad {
  left = false;
  right = false;
  jumpHeld = false;
  enabled = true;

  private keys = new Set<string>();
  private dpad = new Map<number, -1 | 1>();
  private jumpPointers = new Set<number>();
  private jumpQueued = false;
  private els: { left: HTMLElement; right: HTMLElement; jump: HTMLElement } | null = null;

  attach(dpadZone: HTMLElement, jumpZone: HTMLElement, leftBtn: HTMLElement, rightBtn: HTMLElement, jumpBtn: HTMLElement): void {
    this.els = { left: leftBtn, right: rightBtn, jump: jumpBtn };

    const dirAt = (clientX: number): -1 | 1 => {
      const a = leftBtn.getBoundingClientRect();
      const b = rightBtn.getBoundingClientRect();
      return clientX < (a.right + b.left) / 2 ? -1 : 1;
    };

    dpadZone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      capture(dpadZone, e.pointerId);
      this.dpad.set(e.pointerId, dirAt(e.clientX));
      this.sync();
    });
    dpadZone.addEventListener('pointermove', (e) => {
      if (!this.dpad.has(e.pointerId)) return;
      this.dpad.set(e.pointerId, dirAt(e.clientX));
      this.sync();
    });
    const endDpad = (e: PointerEvent) => {
      if (this.dpad.delete(e.pointerId)) this.sync();
    };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) dpadZone.addEventListener(ev, endDpad);

    jumpZone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      capture(jumpZone, e.pointerId);
      if (this.jumpPointers.size === 0) this.jumpQueued = true;
      this.jumpPointers.add(e.pointerId);
      this.sync();
    });
    const endJump = (e: PointerEvent) => {
      if (this.jumpPointers.delete(e.pointerId)) this.sync();
    };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) jumpZone.addEventListener(ev, endJump);

    window.addEventListener('keydown', (e) => {
      if (!(LEFT_KEYS.has(e.code) || RIGHT_KEYS.has(e.code) || JUMP_KEYS.has(e.code))) return;
      if (e.code === 'Space' && document.activeElement instanceof HTMLButtonElement) return;
      e.preventDefault();
      if (!e.repeat && JUMP_KEYS.has(e.code)) this.jumpQueued = true;
      this.keys.add(e.code);
      this.sync();
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      this.sync();
    });
    window.addEventListener('blur', () => this.reset());
  }

  private sync(): void {
    let l = false;
    let r = false;
    for (const d of this.dpad.values()) {
      if (d < 0) l = true;
      else r = true;
    }
    for (const k of this.keys) {
      if (LEFT_KEYS.has(k)) l = true;
      if (RIGHT_KEYS.has(k)) r = true;
    }
    this.left = l;
    this.right = r;
    this.jumpHeld = this.jumpPointers.size > 0 || [...this.keys].some((k) => JUMP_KEYS.has(k));
    if (this.els) {
      this.els.left.classList.toggle('on', l);
      this.els.right.classList.toggle('on', r);
      this.els.jump.classList.toggle('on', this.jumpHeld);
    }
  }

  consumeJump(): boolean {
    const j = this.jumpQueued && this.enabled;
    this.jumpQueued = false;
    return j;
  }

  reset(): void {
    this.keys.clear();
    this.dpad.clear();
    this.jumpPointers.clear();
    this.jumpQueued = false;
    this.sync();
  }
}
