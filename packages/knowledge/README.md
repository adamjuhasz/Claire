# @claire/knowledge

What is known about a person, in two layers. One SQLite file (`node:sqlite`), one dependency ([`@claire/dates`](../dates), to read dates), and nothing in here knows about EDD.

1. **Records** are the ground truth: primary material, kept as it came. What the person entered, a message they wrote, a piece of mail, a scanned document, what a browser session read off a site. A record is never changed. Adding the same one twice keeps one.
2. **The profile** is derived: facts about the person, each tied to the records it rests on, with the words it was read from when there are any. A fact is never typed in from nowhere. When two records disagree, the newer one wins and the older value stays in the fact's history.

So every fact can be traced to its source, and the whole profile can be thrown away and built again from the records.

```ts
import { createSealer, entryDeriver, Knowledge } from "@claire/knowledge";

const knowledge = new Knowledge({
  store: "data/knowledge.sqlite",
  derivers: [entryDeriver({ name: "entry", when: (record) => record.kind === "entry" })],
  level: (key) => (/password|ssn/i.test(key) ? "secret" : /email/i.test(key) ? "private" : "open"),
  sealer: createSealer(key), // 32 bytes. Leave it out and nothing is sealed.
  timeZone: "America/Los_Angeles",
});

// Layer 1: keep what arrived.
knowledge.add({ id: "intake-1", subject: "maya", kind: "entry", from: "person", at, title: "Intake file", data: { leave: { babyDueDate: "11/02/2026" } } });
const message = knowledge.add({ subject: "maya", kind: "message", from: "person", at, title: "Message", text: "Lucia was born yesterday." });

// Layer 2: derived by code as the record is added...
knowledge.profile("maya").facts["leave.babyDueDate"];
// { value: "2026-11-02T00:00:00-08:00", by: "code:entry", standing: "stated", sources: [{ record: "intake-1" }], at }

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
- **A date in a fact is ISO 8601, with its time zone in it.** A record says what it says: "11/02/2026", "October 26", "yesterday". A fact never holds a day that depends on when or where it is read. `keep`, the one gate every fact passes, writes each date the one standard way:
  - A day is the start of that day in the person's zone, with the offset in force there on that day: `2026-11-02T00:00:00-08:00`. ISO 8601 puts a zone on a time, never on a bare date, so this is its form for "this day, there". The zone is the store's (`timeZone`, an IANA name, default `UTC`), or the one a fact is handed in with. `dayOf` from [`@claire/dates`](../dates) gives the day back.
  - A time of day with no zone gets the offset (`2026-10-24T23:40` becomes `2026-10-24T23:40:00-07:00`). One that has an offset or `Z` is left as it is.
  - A relative day ("yesterday") or a date with no year ("Oct 26") is worked out from the time of the record that says it, in that zone. The fact then holds the day, its standing is `inferred`, and its `note` says what it was read from: `Read from "yesterday" in msg-1, written 2026-10-20: a day counted from then.` The same note is written when a reader hands in the day itself and the record gives it only in relative words.
  - Text written as a date that is not one (`2026-13-45`) is turned down.
  - Words that name no day ("Saturday night", "last week", "last night") are turned down with `NotAbsolute`, as is a relative day that two records of different days would settle differently. The reader has to find the date, or ask.
  - With `days`, whoever runs the store names the keys it knows to be days. Such a fact holds a date and nothing else: "born yesterday" is kept as the day, and "soon" is turned down. For any other key, a value is made a date only when the whole of it reads as one, so a name or a sentence stays as written ("May 5 Bakery", "She told her boss yesterday").
  - A record is kept whatever it says. When a deriver finds in it a date that names no day, that one fact is not made; `leftOut(subject)` lists such gaps with the reason.
  - A private or secret value is not a date, whatever it looks like: it is kept as written.
  - `audit` also lists a fact whose date is not in this form, for a store written before the rule.
- **The database holds the same line.** For a write that does not come through this class, triggers turn down:
  - a fact row whose sources are not a list of one or more records of that person;
  - a fact row whose value has a bare date (`2026-11-02`) or a time with no zone (`2026-10-24T23:40`) anywhere in it;
  - a row whose own times (`at`, `received_at`, `noted_at`) are not ISO 8601 in UTC, to the millisecond (`2026-10-20T16:30:00.000Z`). `add` turns the time a record comes with into that form, whatever zone it was written in, so rows sort in order of time;
  - any change to a fact row, and any change to or removal of a record row. So a fact cannot lose its source after it was written.
- **A store can be checked.** `audit(subject?)` lists every fact whose sources do not hold up, with the reason: no source, a record that is not there, or a quote not in its record. It is empty for a store written through this class. Use it on a file made before these rules, or as an invariant in a test.
- **Who derived it is kept**: `code:<deriver>`, `model:<step>`, `process:<step>` or `operator`, with a standing of `stated` (the record says it) or `inferred`.
- **Derivers** are plain functions from a record to facts. They run as a record is added. `rebuild(subject)` drops every fact code derived and derives them again, for when a deriver changes.
- **The newest record's word stands.** A profile takes, for each key, the fact that rests on the newest record. When two rest on records of the same instant (often the same record), what code derived goes first and what was noted goes over it. The order does not hang on when a row was written, so `rebuild` and a snapshot put back with `seed` give the same profile.

## Levels: the store is the vault

There is no second store for sensitive things. A Social Security number is a fact like a name is, resting on a record like any other. What differs is its **level**:

| Level | On disk | A model (`view`, `shown`) | The person | Code |
| --- | --- | --- | --- | --- |
| `open` | as written | sees it | sees it | reads it |
| `private` | sealed | does not | sees it whole | reads it with `clearance: "private"` |
| `secret` | sealed | does not | sees part of it, if the host shows any | reads it only with `clearance: "secret"` |

- **The level comes from the key.** `level(key)` is yours to write: the store knows no domain. A record or a fact can also be given a level (`add({ level })`, `note({ level })`), which raises everything in it to at least that. A scanned ID is `private` as a whole, whatever its fields are called.
- **A sealed value sits where the plain one would**: in the record's `data`, in the fact's `value`, in the record's `text` when the record is above `open`, and in the quote a private fact was read from. It is the text `sealed:<level>:<key id>:<...>`, AES-256-GCM under the sealer's key, bound to the person and the level. Moved to another person's row, it does not open.
- **The same value seals to the same text**, so a record added twice is still one record and a fact noted twice is one fact. Someone with the file can therefore tell that two sealed values of one person at one level are equal, and nothing more.
- **Reading asks for a clearance.** `record`, `records` and `profile` give sealed values back sealed. Pass `{ clearance: "private" }` or `{ clearance: "secret" }` to have them opened as far as that reaches. `open(subject, value, clearance)` does the same for any value that carries sealed texts, such as a task a workflow built from the profile: the sealed text can travel through other stores and logs and be opened at the last moment, by the code that types it.
- **A model never sees past `open`.** `view(subject)` gives the profile with each private or secret value replaced by a marker, and a list of the records. `shown(subject, id)` gives one record the same way, without its text when the record is above `open`. A value is hidden however deep it sits: in an object, in a list of them (`dependents: [{ ssn }]`), and in what a fact held before.
- **Without a sealer** nothing is sealed, and the levels still decide what a model is shown. That is for tests and evals with made-up people.
- **Changing the key**: `createSealer(newKey, { retired: [oldKey] })` seals with the new key and still opens what the old one sealed.
- **Files** are sealed by the host with the same sealer (`sealBytes`, `openBytes`), each bound to its place.

What belongs here is what is known about a person. What a platform needs to run (its own sign-in codes, session tokens, API keys) is not about anyone and does not go in.

## What is not a record

What a system did is activity, not primary material: a workflow's steps, a model's turns, what it told someone. That belongs in the run's own history. A record is something that came from outside: the person, their mail, a document, a site.

A session's reading of a site is a record in the same way the text of a scan is: a reading of the source, by a machine, that may be wrong. Such a record should say how it was read. The EDD process does this in [`@claire/edd-process`](../edd-process) (`src/knowledge.ts`), which also decides what is written when.

## Not here yet

Files are referenced (`file: { path, mediaType }`), not stored. There is no text extraction for scans: whoever adds a scanned document supplies its text. Facts are keyed by dotted paths, with no schema.
