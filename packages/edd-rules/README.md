# @claire/edd-rules

California's State Disability Insurance rules (DI and PFL), in the shape [`@claire/leave-rules`](../leave-rules) gives a rule. No I/O and no clock: every function takes the dates it needs.

Two layers:

- **Records**, in `src/params.ts` and `src/rules.ts`. Every figure (a waiting period, a deadline, a benefit cap) is a record with its source and the days its values held from. Every rule (the filing window, the first payable day, the usual pregnancy period, the last day to appeal, the weekly benefit) reads those figures and carries its own source and worked examples.
- **Plain functions** on top, for callers that want a value and no ceremony: `basePeriodFor`, `computeBenefit`, `diFilingWindow` and the rest. They read the same figures, so the two cannot drift apart.

```ts
import { decide } from "@claire/leave-rules";
import { basePeriodFor, basePeriodWages, computeBenefit, DI_FILING_WINDOW, figures } from "@claire/edd-rules";

decide(DI_FILING_WINDOW, { disabilityStart: "2026-11-02" });
// { status: "decided", value: { earliest: "2026-11-11", latest: "2026-12-21" }, standing: "agency", ... }

const basePeriod = basePeriodFor("2026-11-02");
const wages = basePeriodWages(basePeriod, [{ "2025Q3": 23400, "2025Q4": 23400 }]);
const benefit = computeBenefit("DI", "2026-11-02", wages);   // weekly, daily, maxBenefit, valid

figures.DI_WAITING_PERIOD;   // the record: its values by date, its source, the words relied on
```

Dates are `YYYY-MM-DD` strings with no time zone. Quarter keys look like `2025Q3`.

The gym uses these to decide claims, the eval to work out its answer keys, and the EDD process to tell a person a date or put one in a filing. One set of records, so no two parts disagree on the rules.

## The ledger

[`RULES.md`](RULES.md) lists every figure and rule with its source level, citation, the words relied on, the day it was checked, who reviewed it and what is still open. It is written from the records:

```sh
pnpm --filter @claire/edd-rules ledger
```

Do not edit it by hand. Change the record and write it again. A test fails when the file and the records differ.

At the top it names the records not yet good enough for a real filing. No specialist has reviewed any record yet: `reviewedBy` is empty throughout.

## A new year

When EDD publishes next year's amounts, add a row to the figure in `src/params.ts` with the day it holds from and its source. Claims that began earlier keep computing under the old row. Background on the figures is in [gyms/edd/docs/research](../../gyms/edd/docs/research).
