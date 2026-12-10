/** Format and check the identifiers SDI Online shows or asks for. */

export function onlyDigits(text: string): string {
  return text.replace(/\D+/g, "");
}

/**
 * Structural SSN check: 9 digits, area not 000/666/9xx, group not 00, serial
 * not 0000. (An ITIN starts with 9 and is not accepted online.)
 */
export function isValidSsn(text: string): boolean {
  const d = onlyDigits(text);
  if (d.length !== 9) return false;
  const area = d.slice(0, 3);
  if (area === "000" || area === "666" || area.startsWith("9")) return false;
  if (d.slice(3, 5) === "00") return false;
  if (d.slice(5) === "0000") return false;
  return true;
}

export function formatSsn(ssn: string): string {
  const d = onlyDigits(ssn);
  return `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5)}`;
}

/** `XXX-XX-1234` */
export function maskSsn(ssn: string): string {
  return `XXX-XX-${onlyDigits(ssn).slice(-4)}`;
}

/** Receipt numbers start with R followed by 15 digits. */
export function isReceiptNumber(text: string): boolean {
  return /^R\d{15}$/.test(text.trim());
}

/** Claim IDs display as `DI-1000-027-802` or `PF-1000-027-806`. */
export function isClaimId(text: string): boolean {
  return /^(DI|PF)-\d{4}-\d{3}-\d{3}$/.test(text.trim());
}

export function formatClaimId(program: "DI" | "PFL", tenDigits: string): string {
  const d = onlyDigits(tenDigits).padStart(10, "0").slice(-10);
  return `${program === "DI" ? "DI" : "PF"}-${d.slice(0, 4)}-${d.slice(4, 7)}-${d.slice(7)}`;
}

/** California driver license or ID card: one letter then seven digits. */
export function isCaliforniaId(text: string): boolean {
  return /^[A-Za-z]\d{7}$/.test(text.trim());
}

export function isUsPhone(text: string): boolean {
  const d = onlyDigits(text);
  return d.length === 10 && !/^[01]/.test(d) && !/^\d{3}[01]/.test(d);
}

/** `555-123-4567` */
export function formatPhone(text: string): string {
  const d = onlyDigits(text);
  return d.length === 10 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : text;
}

export function isZip(text: string): boolean {
  return /^\d{5}(-?\d{4})?$/.test(text.trim());
}

/** ABA routing number checksum. */
export function isRoutingNumber(text: string): boolean {
  if (!/^\d{9}$/.test(text)) return false;
  const d = [...text].map(Number) as [number, number, number, number, number, number, number, number, number];
  const sum = 3 * (d[0] + d[3] + d[6]) + 7 * (d[1] + d[4] + d[7]) + (d[2] + d[5] + d[8]);
  return sum % 10 === 0 && text !== "000000000";
}

export const US_STATES: ReadonlyArray<readonly [code: string, name: string]> = [
  ["AL", "Alabama"], ["AK", "Alaska"], ["AZ", "Arizona"], ["AR", "Arkansas"], ["CA", "California"],
  ["CO", "Colorado"], ["CT", "Connecticut"], ["DE", "Delaware"], ["DC", "District of Columbia"],
  ["FL", "Florida"], ["GA", "Georgia"], ["HI", "Hawaii"], ["ID", "Idaho"], ["IL", "Illinois"],
  ["IN", "Indiana"], ["IA", "Iowa"], ["KS", "Kansas"], ["KY", "Kentucky"], ["LA", "Louisiana"],
  ["ME", "Maine"], ["MD", "Maryland"], ["MA", "Massachusetts"], ["MI", "Michigan"], ["MN", "Minnesota"],
  ["MS", "Mississippi"], ["MO", "Missouri"], ["MT", "Montana"], ["NE", "Nebraska"], ["NV", "Nevada"],
  ["NH", "New Hampshire"], ["NJ", "New Jersey"], ["NM", "New Mexico"], ["NY", "New York"],
  ["NC", "North Carolina"], ["ND", "North Dakota"], ["OH", "Ohio"], ["OK", "Oklahoma"], ["OR", "Oregon"],
  ["PA", "Pennsylvania"], ["RI", "Rhode Island"], ["SC", "South Carolina"], ["SD", "South Dakota"],
  ["TN", "Tennessee"], ["TX", "Texas"], ["UT", "Utah"], ["VT", "Vermont"], ["VA", "Virginia"],
  ["WA", "Washington"], ["WV", "West Virginia"], ["WI", "Wisconsin"], ["WY", "Wyoming"],
];
