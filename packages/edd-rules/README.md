# @claire/edd-rules

California SDI rules as pure functions: dates, base period, benefit amounts, filing windows and identifier formats. No dependencies, no I/O, no clock. Every function takes the dates it needs.

The gym uses these to decide claims. The agent can use the same functions to check a user's dates or tell them what to expect, so the two sides cannot drift apart on the rules.

```ts
import { basePeriodFor, basePeriodWages, computeBenefit, diFilingWindow } from "@claire/edd-rules";

const basePeriod = basePeriodFor("2026-11-02");
const wages = basePeriodWages(basePeriod, [{ "2025Q3": 23400, "2025Q4": 23400 }]);
const benefit = computeBenefit("DI", "2026-11-02", wages);   // weekly, daily, maxBenefit, valid
const window = diFilingWindow("2026-11-02", "2026-11-12");   // timing, earliest, latest, lateDays
```

Dates are `CalDate` strings, `YYYY-MM-DD`, with no time zone. Quarter keys look like `2025Q3` and come from `quarterKey`.

## What is in it

| File | Holds |
| --- | --- |
| `src/dates.ts` | `CalDate`, parsing and printing US dates, date arithmetic, Pacific-time "today" |
| `src/base-period.ts` | Which four quarters count for a claim start date, and wage sums over them |
| `src/benefits.ts` | Benefit-year figures, weekly and daily amounts, maximum benefit |
| `src/filing.ts` | Waiting period, earliest and latest filing days, bonding deadline, usual pregnancy disability period |
| `src/identifiers.ts` | SSN, claim ID, receipt number, California ID and phone formats |

Sources for the figures are in [gyms/edd/docs/research](../../gyms/edd/docs/research). When EDD publishes a new year's amounts, add a row to `BENEFIT_YEARS`.

```sh
pnpm --filter @claire/edd-rules test
```
