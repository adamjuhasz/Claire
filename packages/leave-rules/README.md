# @claire/leave-rules

The shape of a leave rule, for any state or plan. It holds no rules itself: California's are in [`@claire/edd-rules`](../edd-rules), and another state would be another package of the same shape.

Four kinds of record:

- **A figure** (`Param`): a number in the law, such as a waiting period of 7 days or a weekly cap of $1,765. Each has the days its values held from, so a new year's amount is a new row, and a claim that began last year still computes under last year's row.
- **A rule** (`Rule`): logic that turns facts about a case into one answer, reading figures as they stood on the day the rule decides for. A rule never guesses. It decides, or names the facts it lacks (`needs`), or hands the case to a person (`review`).
- **A principle** (`Principle`): what the law does, in plain words, under the figures and rules: which law creates a program, who runs it, who it covers, how one program meets another. It decides nothing. It is what a person or a model reads for a case no rule covers.
- **A source** (`Source`), on every figure, rule and principle: what to look up, the words relied on, the day someone last checked it, who reviewed it, and what is still open.

```ts
import { decide, explain, goodForFiling } from "@claire/leave-rules";
import { DI_FIRST_PAYABLE_DAY } from "@claire/edd-rules";

const decision = decide(DI_FIRST_PAYABLE_DAY, { claimStart: "2026-10-05" });
// { status: "decided", value: "2026-10-12",
//   because: ["us-ca.di.first-payable-day", "us-ca.di.waiting-period-days"],
//   standing: "agency", asOf: "2026-10-05" }

decide(DI_FIRST_PAYABLE_DAY, {});          // { status: "needs", missing: ["claimStart"] }
explain(DI_FIRST_PAYABLE_DAY, decision);   // "The first 7 days are an unpaid waiting period. Benefits are payable from October 12, 2026."
goodForFiling(decision.standing);          // true
```

## How good is an answer

A source has a level, strongest first: `statute`, `agency` (what the agency publishes), `observed` (seen on the real site or a real notice), `inferred` (our own reading or arithmetic), `simulator` (made up for a test site).

A decision's `standing` is the weakest level among the rule and every figure it read. A real filing may rest on the first three levels only. So a caller can ask a rule anything, and still refuse to put an answer in a filing when part of it is a guess. The loop step in [`@claire/workflow`](../workflow) does exactly that.

## A pack

A `RulePack` is one jurisdiction's figures and rules. `problems(pack)` finds what is wrong with it: an id used twice, a figure with no value, a rule whose worked example gives another answer. `ledger(pack)` and `ledgerMarkdown(pack)` write every figure and rule out with its source, for a specialist to review. `notForFiling(pack)` lists the records too weak to file on.

A rule's worked examples (`cases`) run as tests, the agency's own examples where there are any.
