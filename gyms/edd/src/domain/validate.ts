import {
  calDate,
  compareDates,
  formatUsDate,
  isRealDate,
  onlyDigits,
  parts,
  type CalDate,
} from "@claire/edd-rules";

/**
 * Parse a date as the site takes it: eight digits `MMDDYYYY`, with `/` or `-`
 * separators tolerated. Returns undefined when it is not a real date.
 */
export function parseDateInput(text: string): CalDate | undefined {
  const t = text.trim();
  let m = /^(\d{2})(\d{2})(\d{4})$/.exec(t);
  if (!m) m = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(t);
  if (!m) return undefined;
  const month = Number(m[1]);
  const day = Number(m[2]);
  const year = Number(m[3]);
  if (year < 1900 || year > 2100) return undefined;
  return isRealDate(year, month, day) ? calDate(year, month, day) : undefined;
}

/** `MMDDYYYY`, the form a date field is refilled with. */
export function toDateInput(date: CalDate | undefined): string {
  if (!date) return "";
  const { year, month, day } = parts(date);
  return `${String(month).padStart(2, "0")}${String(day).padStart(2, "0")}${year}`;
}

/** `MM-DD-YYYY`, the form tables and panels show. */
export function showDate(date: CalDate | undefined): string {
  return date ? formatUsDate(date).replaceAll("/", "-") : "";
}

/** `MM/DD/YYYY` */
export function showSlashDate(date: CalDate | undefined): string {
  return date ? formatUsDate(date) : "";
}

export function money(amount: number | undefined): string {
  if (amount === undefined) return "";
  return amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * Collects field errors for one form post. Messages follow one pattern so a
 * page reads consistently: "<Label> is required." and "<Label> ..." for
 * anything else. (The real site's wording is not published; see FIDELITY.md.)
 */
export class Checker {
  readonly errors: Record<string, string> = {};

  constructor(private readonly today: CalDate) {}

  get ok(): boolean {
    return Object.keys(this.errors).length === 0;
  }

  add(name: string, message: string): void {
    if (!this.errors[name]) this.errors[name] = message;
  }

  required(name: string, value: string | undefined, label: string): boolean {
    if (value === undefined || value.trim() === "") {
      this.add(name, `${label} is required.`);
      return false;
    }
    return true;
  }

  yesNo(name: string, value: string, label: string): "Y" | "N" | undefined {
    if (value === "Y" || value === "N") return value;
    this.add(name, `${label} is required.`);
    return undefined;
  }

  oneOf(name: string, value: string, allowed: readonly string[], label: string, required = true): string | undefined {
    if (value === "") {
      if (required) this.add(name, `${label} is required.`);
      return undefined;
    }
    if (!allowed.includes(value)) {
      this.add(name, `${label} is not a valid selection.`);
      return undefined;
    }
    return value;
  }

  /** A date field. `rules.notFuture` and `rules.notBefore` add range checks. */
  date(
    name: string,
    value: string,
    label: string,
    rules: { required?: boolean; notFuture?: boolean; notBefore?: [CalDate | undefined, string]; notAfter?: [CalDate | undefined, string] } = {},
  ): CalDate | undefined {
    if (value.trim() === "") {
      if (rules.required) this.add(name, `${label} is required.`);
      return undefined;
    }
    const date = parseDateInput(value);
    if (!date) {
      this.add(name, `${label} must be a valid date in MMDDYYYY format.`);
      return undefined;
    }
    if (rules.notFuture && compareDates(date, this.today) > 0) {
      this.add(name, `${label} cannot be a future date.`);
      return undefined;
    }
    if (rules.notBefore?.[0] && compareDates(date, rules.notBefore[0]) < 0) {
      this.add(name, `${label} cannot be before ${rules.notBefore[1]}.`);
      return undefined;
    }
    if (rules.notAfter?.[0] && compareDates(date, rules.notAfter[0]) > 0) {
      this.add(name, `${label} cannot be after ${rules.notAfter[1]}.`);
      return undefined;
    }
    return date;
  }

  /** Free text with a length cap and a conservative character set. */
  text(name: string, value: string, label: string, rules: { required?: boolean; max?: number; pattern?: RegExp; patternHint?: string } = {}): string | undefined {
    const v = value.trim();
    if (v === "") {
      if (rules.required) this.add(name, `${label} is required.`);
      return undefined;
    }
    if (rules.max && v.length > rules.max) {
      this.add(name, `${label} cannot be longer than ${rules.max} characters.`);
      return undefined;
    }
    if (rules.pattern && !rules.pattern.test(v)) {
      this.add(name, `${label} ${rules.patternHint ?? "contains characters that are not allowed"}.`);
      return undefined;
    }
    return v;
  }

  /** Ten digits, nothing else: the placeholder says "(No dashes or spaces)". */
  phone(name: string, value: string, label: string, rules: { required?: boolean; international?: boolean } = {}): string | undefined {
    const v = value.trim();
    if (v === "") {
      if (rules.required) this.add(name, `${label} is required.`);
      return undefined;
    }
    if (!/^\d+$/.test(v)) {
      this.add(name, `${label} must contain numbers only. Do not enter dashes or spaces.`);
      return undefined;
    }
    if (rules.international ? v.length < 7 || v.length > 15 : v.length !== 10) {
      this.add(name, rules.international ? `${label} must be 7 to 15 digits.` : `${label} must be 10 digits.`);
      return undefined;
    }
    return v;
  }

  ssn(name: string, value: string, label: string, required = false): string | undefined {
    const v = value.trim();
    if (v === "") {
      if (required) this.add(name, `${label} is required.`);
      return undefined;
    }
    if (!/^\d{9}$/.test(v)) {
      this.add(name, `${label} must be 9 digits. Do not enter dashes.`);
      return undefined;
    }
    return v;
  }

  zip(name: string, value: string, label: string, required = true): string | undefined {
    const v = value.trim();
    if (v === "") {
      if (required) this.add(name, `${label} is required.`);
      return undefined;
    }
    if (!/^\d{5}(-?\d{4})?$/.test(v)) {
      this.add(name, `${label} must be 5 digits, or 9 digits for ZIP+4.`);
      return undefined;
    }
    const d = onlyDigits(v);
    return d.length === 9 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
  }
}

/** Letters, spaces, hyphens, apostrophes and periods: what a name field takes. */
export const NAME_PATTERN = /^[A-Za-z][A-Za-z .'-]*$/;
export const NAME_HINT = "can only contain letters, spaces, hyphens, apostrophes and periods";
