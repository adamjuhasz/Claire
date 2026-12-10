/**
 * SDI Online lets claimants register and edit their profile only during set
 * hours (Pacific time): Monday to Saturday 6 a.m. to 6 p.m., Sunday 6 a.m. to
 * 5:30 p.m. Filing claims and reading the Inbox work around the clock.
 */
export function withinServiceHours(now: Date): boolean {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    weekday: "short",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const minutes = Number(get("hour")) * 60 + Number(get("minute"));
  const close = get("weekday") === "Sun" ? 17 * 60 + 30 : 18 * 60;
  return minutes >= 6 * 60 && minutes < close;
}

export const HOURS_TEXT =
  "This service is available Monday through Saturday, 6 a.m. to 6 p.m., and Sunday, 6 a.m. to 5:30 p.m. (Pacific time). Try again during these hours.";
