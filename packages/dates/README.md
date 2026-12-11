# @claire/dates

Reads the days a piece of text names, and tells an absolute date from a relative one. No dependencies, and nothing in here knows about EDD.

People write a day many ways: "10/26/2026", "October 26", "yesterday". The first names it whole. The other two need the day they were written on: one for its year, one for everything. This package reads all of them into one form, `YYYY-MM-DD`, and says for each which kind it was.

Two parts of the system use it, and must agree on what a date is:

- A loop step in [`@claire/workflow`](../workflow) checks the dates a model passes on against what was said.
- The store in [`@claire/knowledge`](../knowledge) keeps no relative date as a fact. It turns each into the day itself, written as ISO 8601 with the zone in it, and notes what it was read from.

```ts
import { datesIn, dayOf, dayStart, withOffset, wholeDate } from "@claire/dates";

const at = new Date("2026-10-15T05:00:00Z"); // 10 pm on October 14 in California
const timeZone = "America/Los_Angeles";

datesIn("Born yesterday. The due date was 11/02/2026, and we go home on Oct 16.", { at, timeZone }).found;
// [ { date: "2026-11-02", words: "11/02/2026", kind: "absolute", index: 33 },
//   { date: "2026-10-16", words: "Oct 16",     kind: "no_year",  index: 63 },
//   { date: "2026-10-13", words: "yesterday",  kind: "relative", index: 5 } ]

wholeDate("yesterday morning", { at, timeZone }); // { date: "2026-10-13", kind: "relative", ... }
wholeDate("born yesterday", { at, timeZone });    // undefined: more than a day is written there
withOffset("2026-10-26T09:30", timeZone);         // "2026-10-26T09:30:00-07:00"
dayStart("2026-11-02", timeZone);                 // "2026-11-02T00:00:00-08:00"
dayOf("2026-11-02T00:00:00-08:00");               // "2026-11-02"
```

## What it reads

| Kind | Forms | Needs the day of writing for |
| --- | --- | --- |
| `absolute` | `2026-10-26`, `10/26/2026`, `10/26/26`, `October 26, 2026`, `26 Oct 2026`, a timestamp with its offset | nothing |
| `no_year` | `10/26`, `October 26`, `Oct 26th` | the year: the one that puts the date nearest that day |
| `relative` | `today`, `tonight`, `this morning`, `yesterday`, `tomorrow` | all of it |

The forms are those of US English: in `10/26`, the month comes first. `found` lists the dates in the order the forms are tried (whole dates first, relative words last), each with its `index` in the text.

## The rules it keeps

- **A day is a day somewhere.** "Today" at 10 pm in California is already tomorrow in UTC. Every reading takes the time zone it is made in, as an IANA name, and the instant the text was written. It never reads the machine's clock or zone.
- **It does not guess.** A weekday alone, "last week", "two days ago", "the 18th" and "last night" (yesterday before midnight, today after it) name no day here. `isVagueDay` tells a caller that the words are about a day and give none, so it can ask the person and not store the words.
- **A fraction is not always a date.** With `fractions: "let_be"`, a plain "1/2" or "3/4" in running text is left alone unless a word before it makes it a day ("on 1/2"). Use it for text where a writer may mean a half.
- **A time gets its offset.** `withOffset` turns a date and time with no zone into ISO 8601 with the zone's offset on that day, so it means one instant. `isZonedTime` tells whether a time already says its own.
- **A day with its zone is ISO 8601 too.** The standard has no bare date with a zone, so `dayStart` writes a day as the start of that day in the zone, with the offset: a form any date library reads. `dayOf` reads the day back, and `isDayStart` tells such a value from a time of day.

`datesIn` also gives back `rest`: the text with each date blanked out by spaces of the same length, so a caller can read other things (an amount, say) without reading "10/26" twice.
