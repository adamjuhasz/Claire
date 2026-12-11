/**
 * Seeded random numbers. Every generated value in an episode (receipt numbers,
 * claim IDs, passcodes) comes from one of these, so a seed replays exactly.
 */
export class Rng {
  private state: number;

  /** `position`: where another stream of this seed stood, to go on from there. */
  constructor(seed: number, position?: number) {
    this.state = position === undefined ? seed >>> 0 || 0x9e3779b9 : position >>> 0;
  }

  /** Where the stream stands. A new `Rng(seed, position)` gives the numbers this one would give next. */
  get position(): number {
    return this.state;
  }

  /** mulberry32: float in [0, 1). */
  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Integer in [min, max], both ends included. */
  int(min: number, max: number): number {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  digits(count: number): string {
    let out = "";
    for (let i = 0; i < count; i++) out += String(this.int(0, 9));
    return out;
  }

  pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new RangeError("pick from empty list");
    return items[this.int(0, items.length - 1)] as T;
  }

  token(length = 24): string {
    const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
    let out = "";
    for (let i = 0; i < length; i++) out += alphabet[this.int(0, alphabet.length - 1)];
    return out;
  }
}
