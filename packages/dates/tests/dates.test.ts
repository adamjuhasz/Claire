import { describe, expect, it } from "vitest";
import { datesIn, dayIn, dayOf, dayStart, isDayStart, isIsoDay, isVagueDay, isZonedTime, shiftDay, wholeDate, withOffset } from "../src/index.ts";

const LA = "America/Los_Angeles";
/** Tuesday, October 27, 2026, 9:30 in California. */
const at = new Date("2026-10-27T16:30:00.000Z");
const read = (text: string, options: Partial<Parameters<typeof datesIn>[1]> = {}) => datesIn(text, { at, timeZone: LA, ...options }).found.map((one) => `${one.date} ${one.kind} "${one.words}"`);

describe("the day an instant falls on", () => {
  it("depends on where: late evening in California is the next day in UTC", () => {
    const late = new Date("2026-10-25T06:40:00.000Z"); // 11:40 pm on the 24th in California
    expect(dayIn(late, LA)).toBe("2026-10-24");
    expect(dayIn(late, "UTC")).toBe("2026-10-25");
    expect(shiftDay("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("reading days out of text", () => {
  it("reads a date however it is written, and says it was given whole", () => {
    expect(read("Born 10/26/2026.")).toEqual(['2026-10-26 absolute "10/26/2026"']);
    expect(read("October 26, 2026; 26th of Oct 2026; 2026-10-26")).toEqual(['2026-10-26 absolute "2026-10-26"', '2026-10-26 absolute "October 26, 2026"', '2026-10-26 absolute "26th of Oct 2026"']);
    // A timestamp is the day it was where the writer is.
    expect(read("sent 2026-10-25T06:40:00.000Z")).toEqual(['2026-10-24 absolute "2026-10-25T06:40:00.000Z"']);
    expect(read("on 2/30/2026")).toEqual([]);
  });

  it("takes the year of a month and day from the day of writing, and says so", () => {
    expect(read("She arrived on October 19.")).toEqual(['2026-10-19 no_year "October 19"']);
    expect(read("Due 1/4.")).toEqual(['2027-01-04 no_year "1/4"']);
  });

  it("counts relative words from the day of writing, in the writer's zone", () => {
    expect(read("She was born yesterday")).toEqual(['2026-10-26 relative "yesterday"']);
    expect(read("this morning, and again tomorrow")).toEqual(['2026-10-27 relative "this morning"', '2026-10-28 relative "tomorrow"']);
    // 11:40 pm on the 24th in California: "today" is the 24th, though UTC is a day on.
    expect(datesIn("today", { at: new Date("2026-10-25T06:40:00.000Z"), timeZone: LA }).found[0]!.date).toBe("2026-10-24");
    expect(read("She was born yesterday", { relativeWords: false })).toEqual([]);
  });

  it("can let a plain fraction be, unless a word says it is a day", () => {
    const narrow = { fractions: "let_be" as const };
    expect(read("That is 2/3 of your pay for 6/8 weeks.", narrow)).toEqual([]);
    expect(read("Benefits start on 12/31.", narrow)).toEqual(['2026-12-31 no_year "on 12/31"']);
    expect(read("The form is due by 1/2.", narrow)).toEqual(['2027-01-02 no_year "by 1/2"']);
    expect(read("half is 1/2")).toEqual(['2027-01-02 no_year "1/2"']);
  });

  it("leaves the rest of the text where it was, with the dates blanked", () => {
    const { rest } = datesIn("Paid $50 on 10/26/2026.", { at, timeZone: LA });
    expect(rest).toBe("Paid $50 on           .");
  });
});

describe("a text that is one day and no more", () => {
  const whole = (text: string) => {
    const one = wholeDate(text, { at, timeZone: LA });
    return one && `${one.date} ${one.kind}`;
  };

  it("is read as that day, with how it was given", () => {
    expect(whole("10/26/2026")).toBe("2026-10-26 absolute");
    expect(whole(" Oct 26 ")).toBe("2026-10-26 no_year");
    expect(whole("10/19")).toBe("2026-10-19 no_year");
    expect(whole("yesterday")).toBe("2026-10-26 relative");
    expect(whole("yesterday morning")).toBe("2026-10-26 relative");
    expect(whole("earlier today")).toBe("2026-10-27 relative");
    expect(whole("sometime yesterday")).toBe("2026-10-26 relative");
    // Said two ways that agree, it is as good as its fullest form.
    expect(whole("October 26th, yesterday")).toBe("2026-10-26 no_year");
  });

  it("is not a sentence with a date in it, two days, or a fraction", () => {
    expect(whole("Lucia was born yesterday")).toBeUndefined();
    expect(whole("10/26 or 10/27")).toBeUndefined();
    expect(whole("1/2")).toBeUndefined();
    expect(whole("Lucia")).toBeUndefined();
    expect(whole("the day before yesterday")).toBeUndefined();
  });
});

describe("a text that names a day this cannot work out", () => {
  it("is known for what it is", () => {
    for (const text of ["Saturday night", "last Saturday", "next week", "two days ago", "in 3 weeks", "the 18th", "the day before yesterday", "Sat", "last night"]) expect(isVagueDay(text), text).toBe(true);
  });

  it("is not a name, an address, a date or a sentence", () => {
    for (const text of ["Lucia", "12 Sunday Lane", "2026-10-26", "yesterday", "She came on Saturday night by C-section", "cesarean", "female", "Golden Poppy Logistics LLC"]) expect(isVagueDay(text), text).toBe(false);
  });
});

describe("a time of day", () => {
  it("is whole when it carries its offset, and is given one when it does not", () => {
    expect(isZonedTime("2026-10-24T23:40:00-07:00")).toBe(true);
    expect(isZonedTime("2026-10-25T06:40:00.000Z")).toBe(true);
    expect(isZonedTime("2026-10-24T23:40")).toBe(false);
    expect(withOffset("2026-10-24T23:40", LA)).toBe("2026-10-24T23:40:00-07:00");
    expect(withOffset("2026-12-24 08:05:09", LA)).toBe("2026-12-24T08:05:09-08:00");
    expect(withOffset("2026-10-24T23:40", "UTC")).toBe("2026-10-24T23:40:00+00:00");
    expect(withOffset("2026-10-24", LA)).toBeUndefined();
    expect(new Date(withOffset("2026-10-24T23:40", LA)!).toISOString()).toBe("2026-10-25T06:40:00.000Z");
  });

  it("knows the one form a day is kept in", () => {
    expect(isIsoDay("2026-10-26")).toBe(true);
    expect(isIsoDay("2026-02-30")).toBe(false);
    expect(isIsoDay("10/26/2026")).toBe(false);
  });
});

describe("a day with its zone, as ISO 8601 writes it", () => {
  it("is the start of that day there, with the offset in force on that day", () => {
    expect(dayStart("2026-10-26", LA)).toBe("2026-10-26T00:00:00-07:00");
    // Daylight time ends on November 1, 2026.
    expect(dayStart("2026-11-02", LA)).toBe("2026-11-02T00:00:00-08:00");
    expect(dayStart("2026-10-26", "UTC")).toBe("2026-10-26T00:00:00+00:00");
    expect(dayStart("2026-10-26", "Asia/Kolkata")).toBe("2026-10-26T00:00:00+05:30");
    expect(() => dayStart("2026-13-45", LA)).toThrow(RangeError);
    // It is an instant any reader of ISO 8601 takes.
    expect(new Date(dayStart("2026-10-26", LA)).toISOString()).toBe("2026-10-26T07:00:00.000Z");
  });

  it("gives its day back, and is told from a time of day", () => {
    expect(dayOf("2026-11-02T00:00:00-08:00")).toBe("2026-11-02");
    expect(dayOf("2026-11-02")).toBeUndefined();
    expect(dayOf("yesterday")).toBeUndefined();
    expect(isDayStart("2026-11-02T00:00:00-08:00", LA)).toBe(true);
    expect(isDayStart("2026-11-02T09:30:00-08:00", LA)).toBe(false);
    // Midnight at another place's offset is not the start of a day here.
    expect(isDayStart("2026-11-02T00:00:00+00:00", LA)).toBe(false);
  });
});
