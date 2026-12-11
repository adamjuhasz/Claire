# rules

What [rule research](../packages/rule-research) proposed, one folder per cycle:

```
rules/<jurisdiction>/research/<day>/
  report.md        start here
  records.json     the findings as rule records, each with its source, its quote and its saved page
  findings.jsonl   every finding as it was handed in and checked
  cycle.json       what was asked, and how each session went
  sources/         a copy of every page a finding quotes, as it read that day
```

Nothing in this folder is a rule yet. The rules the product uses are the records in [`packages/edd-rules`](../packages/edd-rules). A cycle here is evidence and a proposal: a person reads the report, and what they accept they carry into the records by hand, with their name in `reviewedBy`.

The pages under `sources/` are public pages of government sites, saved as plain text with their address, the time and a hash. `pnpm check:sources` verifies that every quote in a cycle is in its saved page.
