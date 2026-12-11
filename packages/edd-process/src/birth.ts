/**
 * What a piece of the person's writing says of the birth, read by fixed code.
 *
 * A loop step's model picks the type of delivery it reports. This is the floor
 * under that choice: EDD is told a type only when her own words name it.
 */
import type { Delivery } from "./tasks.ts";

const TYPES: Array<[type: Delivery["type"], words: RegExp]> = [
  ["vaginal", /\b(?:vaginal(?:ly)?|vbac|(?:natural|normal)\s+(?:birth|delivery|labou?r)|delivered\s+naturally)\b/gi],
  ["cesarean", /\b(?:c[\s-]?sections?|c\/s|ca?esar(?:e|i)an)\b/gi],
];

/** "No c-section", "not a cesarean": the words just before a type that say it was not that. */
const DENIED = /\b(?:no|not|without|didn't|did not|wasn't|was not|never)\s+(?:(?:have|had|need|needed|get|got)\s+)?(?:an?\s+|the\s+)?$/i;

/**
 * The types of delivery a text names, in the order above. A type she says it
 * was not ("no c-section needed") is left out. A text that names both gives
 * both: which one she means is then the reader's call.
 */
export function deliveryTypesIn(text: string): Array<Delivery["type"]> {
  return TYPES.flatMap(([type, words]) => ([...text.matchAll(words)].some((match) => !DENIED.test(text.slice(0, match.index))) ? [type] : []));
}
