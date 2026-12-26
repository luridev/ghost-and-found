// Coordinates are canvas pixels. Only a clear starting point can become a pan or a tap.
export class Gesture {
  kind: 'wipe' | 'tap' | 'swipe';
  private x: number;
  private readonly y: number;
  private readonly threshold: number;

  constructor(x: number, y: number, dpr: number, blocked: boolean) {
    this.x = x;
    this.y = y;
    this.threshold = 8 * dpr;
    this.kind = blocked ? 'wipe' : 'tap';
  }

  move(x: number, y: number) {
    const dx = x - this.x;

    if (this.kind === 'tap' && Math.hypot(dx, y - this.y) >= this.threshold) {
      this.kind = 'swipe';
    }

    if (this.kind !== 'swipe') {
      return 0;
    }

    // Consume every delta even at an edge, so reversal works without a dead zone.
    this.x = x;

    return dx;
  }
}
