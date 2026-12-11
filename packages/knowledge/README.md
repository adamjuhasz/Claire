# @claire/knowledge

What is known about a person, in two layers. One SQLite file (`node:sqlite`), no dependencies, and nothing in here knows about EDD.

1. **Records** are the ground truth: primary material, kept as it came. What the person entered, a message they wrote, a piece of mail, a scanned document, what a browser session read off a site. A record is never changed. Adding the same one twice keeps one.
2. **The profile** is derived: facts about the person, each tied to the records it rests on, with the words it was read from when there are any. A fact is never typed in from nowhere. When two records disagree, the newer one wins and the older value stays in the fact's history.

So every fact can be traced to its source, and the whole profile can be thrown away and built again from the records.

```ts
import { entryDeriver, Knowledge } from "@claire/knowledge";

const knowledge = new Knowledge({
  store: "data/knowledge.sqlite",
  derivers: [entryDeriver({ name: "entry", when: (record) => record.kind === "entry" })],
  secret: (key) => /password|ssn/i.test(key),
});

// Layer 1: keep what arrived.
knowledge.add({ id: "intake-1", subject: "maya", kind: "entry", from: "person", at, title: "Intake file", data: { leave: { babyDueDate: "2026-11-02" } } });
const message = knowledge.add({ subject: "maya", kind: "message", from: "person", at, title: "Message", text: "Lucia was born on October 24." });

// Layer 2: derived by code as the record is added...
knowledge.profile("maya").facts["leave.babyDueDate"];
// { value: "2026-11-02", by: "code:entry", standing: "stated", sources: [{ record: "intake-1" }], at }

// ...or noted by a reader, with the record and the words to show for it.
knowledge.note({ subject: "maya", key: "baby.firstName", value: "Lucia", by: "model:some-step", sources: [{ record: message.id, quote: "Lucia was born" }] }, { needsQuote: true });
```

`knowledge.seed({ records, facts })` puts in a starting state, for a test or an eval: all of it or none, and a seeded fact is held to its record like any other. `knowledge.snapshot()` gives the store's state in that shape: every record, and every fact that was noted and not derived by code (those are derived again as the records go in).

## The rules it keeps

- **A fact needs a record.** Every fact names the records it comes from: one or more, each a record of the same person. This holds for all of them, whoever derived the fact:
  - What a deriver finds in a record is kept with that record as its source. If a deriver gives a quote the record does not hold, `add` throws and keeps neither the record nor the facts.
  - `note` throws `NotInRecord` for a fact with no source, a source that is not a record of this person, or a quote that is not in that record's words. With `needsQuote`, a source with no quote is turned down too. This is the check on a model: it can add to the profile only what a record says. A fact may name several records, as when a date came in one message and a name in another.
  - A seed's facts go through `note`.
  - The type says it too: `sources` is `[FactSource, ...FactSource[]]`, so code that might pass an empty list does not compile.
- **The database holds the same line.** Triggers turn down a fact row whose sources are not a list of one or more records of that person, for a write that does not come through this class. They also turn down any change to a fact row, and any change to or removal of a record row. So a fact cannot lose its source after it was written.
- **A store can be checked.** `audit(subject?)` lists every fact whose sources do not hold up, with the reason: no source, a record that is not there, or a quote not in its record. It is empty for a store written through this class. Use it on a file made before these rules, or as an invariant in a test.
- **Who derived it is kept**: `code:<deriver>`, `model:<step>`, `process:<step>` or `operator`, with a standing of `stated` (the record says it) or `inferred`.
- **Derivers** are plain functions from a record to facts. They run as a record is added. `rebuild(subject)` drops every fact code derived and derives them again, for when a deriver changes.
- **The newest record's word stands.** A profile takes, for each key, the fact that rests on the newest record. When two rest on records of the same instant (often the same record), what code derived goes first and what was noted goes over it. The order does not hang on when a row was written, so `rebuild` and a snapshot put back with `seed` give the same profile.
- **Secrets stay out of a reader's view.** `view(subject)` gives the profile with each secret key's value replaced by a marker, and a list of the records. `shown(subject, id)` gives one record the same way. A secret is hidden however deep it sits: in an object, in a list of them (`dependents: [{ ssn }]`), and in what a fact held before. The store itself keeps everything: `records` and `profile` are for code that needs the real values, such as a task that signs in.

## What is not a record

What a system did is activity, not primary material: a workflow's steps, a model's turns, what it told someone. That belongs in the run's own history. A record is something that came from outside: the person, their mail, a document, a site.

A session's reading of a site is a record in the same way the text of a scan is: a reading of the source, by a machine, that may be wrong. Such a record should say how it was read. The EDD process does this in [`@claire/edd-process`](../edd-process) (`src/knowledge.ts`), which also decides what is written when.

## Not here yet

Files are referenced (`file: { path, mediaType }`), not stored. There is no text extraction for scans: whoever adds a scanned document supplies its text. Facts are keyed by dotted paths, with no schema.
