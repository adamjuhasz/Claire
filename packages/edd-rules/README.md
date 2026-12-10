# @claire/edd-rules

California SDI rules as pure functions: dates, the base period, benefit amounts, filing windows and identifier formats. No dependencies, no I/O, no clock. Every function takes the dates it needs.

The gym uses these to decide claims, and the eval uses them to work out its answer keys. Anything else that needs a date or an amount can use them too, so no two parts drift apart on the rules.

```ts
import { basePeriodFor, basePeriodWages, computeBenefit, diFilingWindow } from "@claire/edd-rules";

const basePeriod = basePeriodFor("2026-11-02");
const wages = basePeriodWages(basePeriod, [{ "2025Q3": 23400, "2025Q4": 23400 }]);
const benefit = computeBenefit("DI", "2026-11-02", wages);   // weekly, daily, maxBenefit, valid
const window = diFilingWindow("2026-11-02", "2026-11-12");   // timing, earliest, latest, lateDays
```

Dates are `YYYY-MM-DD` strings with no time zone. Quarter keys look like `2025Q3`.

Sources for the figures are in [gyms/edd/docs/research](../../gyms/edd/docs/research). When EDD publishes a new year's amounts, add a row to `BENEFIT_YEARS` in `src/benefits.ts`.
