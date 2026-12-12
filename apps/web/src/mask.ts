/**
 * How a secret looks on its owner's screen.
 *
 * A number is told apart by its last digits, so the person can see it is the
 * right one. A password or the answer to a security question is not shown at
 * all: a few characters of one give too much away.
 */

export const showsTail = (key: string): boolean => !/password|passcode|answer/i.test(key);

/** A secret with all but its last `keep` characters covered. `keep` 0 covers all of it. */
export function masked(value: string, keep = 4): string {
  const plain = value.replace(/\s/g, "");
  if (keep <= 0) return "•".repeat(8);
  if (plain.length <= keep) return "•".repeat(plain.length);
  return `${"•".repeat(Math.min(plain.length - keep, 8))}${plain.slice(-keep)}`;
}
