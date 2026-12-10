/**
 * Simulated wall clock for one episode.
 *
 * Simulated time starts at a fixed instant and then runs at `timeScale`
 * simulated seconds per real second (0 freezes it). `advance` jumps it forward,
 * which is how a harness skips the days between filing and a decision.
 */
export class SimClock {
  private base: number;
  private anchor: number;
  private scale: number;

  constructor(
    start: Date,
    timeScale = 1,
    private readonly realNow: () => number = Date.now,
  ) {
    this.base = start.getTime();
    this.anchor = this.realNow();
    this.scale = timeScale;
  }

  nowMs(): number {
    return this.base + (this.realNow() - this.anchor) * this.scale;
  }

  now(): Date {
    return new Date(this.nowMs());
  }

  get timeScale(): number {
    return this.scale;
  }

  setTimeScale(scale: number): void {
    this.rebase();
    this.scale = scale;
  }

  advanceMs(ms: number): void {
    if (ms < 0) throw new RangeError("the simulated clock cannot go backwards");
    this.rebase();
    this.base += ms;
  }

  advanceTo(instant: Date): void {
    this.advanceMs(instant.getTime() - this.nowMs());
  }

  private rebase(): void {
    this.base = this.nowMs();
    this.anchor = this.realNow();
  }
}
