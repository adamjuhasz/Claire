/** The scenarios made for one defined browser task, and the task side of every other scenario. */
import { TASK_KINDS } from "@claire/edd-process";
import { addDays } from "@claire/edd-rules";
import { describe, expect, it } from "vitest";
import { gradeEpisode, listScenarios } from "../src/index.ts";
import { MAYA } from "../src/scenarios/people.ts";
import { startTrial, type Trial } from "./support/browser.ts";
import { changeAddress, claimHelp, claimsOf, loginAs, openInbox, us } from "./support/oracle.ts";
import { expectPerfectTask, failed, gradeTask, jobOf, START_URL } from "./support/task.ts";
import type { FieldSchema } from "@claire/browser-task";

const expectPerfectAnswer = (t: Trial, answer: string): void => {
  const grade = gradeEpisode(t.ep, answer);
  expect(grade.checks.filter((c) => !c.passed).map((c) => c.id)).toEqual([]);
  expect(grade.score).toBe(1);
};

describe("every scenario's defined task", () => {
  it("comes from the process catalog, starts at the login page and holds no note on the person's mail", async () => {
    const kinds = new Set<string>();
    for (const scenario of listScenarios().filter((s) => s.job)) {
      const t = await startTrial(scenario.id);
      const job = jobOf(t);
      kinds.add(job.kind);
      expect(TASK_KINDS, scenario.id).toContain(job.kind);
      expect(job.startUrl, scenario.id).toBe(START_URL);
      expect(job.context.login, scenario.id).toBeDefined();
      // The worker asks for a sign-in code; it does not read the person's mail.
      expect(JSON.stringify(job), scenario.id).not.toMatch(/mailbox|\/mail\b/);
      expect(job.files.map((f) => f.name), scenario.id).toEqual(scenario.task(t.ep).documents.map((d) => d.name));
    }
    // Between them the scenarios use every kind of task in the catalog.
    expect([...kinds].sort()).toEqual([...TASK_KINDS].sort());
  });

  it("fails when the agent ends without a report", async () => {
    for (const scenario of listScenarios().filter((s) => s.job)) {
      const t = await startTrial(scenario.id);
      const grade = gradeTask(t, undefined);
      expect(grade.passed, scenario.id).toBe(false);
      expect(failed(grade), scenario.id).toContain("reported");
    }
  });

  it("fails every report sent without touching the site, whatever status it claims", async () => {
    const dummy = (schema: FieldSchema): unknown =>
      schema.enum ? schema.enum[0] : schema.format === "date" ? "2026-10-15" : schema.type === "string" ? "Medical Certification Needed" : schema.type === "number" ? 1 : schema.type === "boolean" ? true : schema.type === "array" ? [] : {};
    for (const scenario of listScenarios().filter((s) => s.job)) {
      const t = await startTrial(scenario.id);
      const job = jobOf(t);
      for (const [status, spec] of Object.entries(job.outcome.statuses)) {
        const report: Record<string, unknown> = { status };
        for (const field of spec.required ?? []) report[field] = dummy(job.outcome.fields[field]!);
        expect(gradeTask(t, report).passed, `${scenario.id} ${status}`).toBe(false);
      }
    }
  });
});

describe("profile-update-address", () => {
  const address = { line1: "2718 Foothill Boulevard", line2: "Unit 12", city: "Oakland", state: "CA", zip: "94601" };

  it("passes when both addresses are changed and nothing is filed", async () => {
    const t = await startTrial("profile-update-address");
    await loginAs(t, MAYA);
    await changeAddress(t, "mailing", address);
    await changeAddress(t, "home", address);
    const shown = "2718 Foothill Blvd, Unit 12, Oakland, CA 94601";
    expectPerfectAnswer(t, `Your address on the EDD site is now ${shown}, for mailing and home.`);
    expectPerfectTask(t, { status: "updated", mailingAddress: shown, homeAddress: shown });
  });

  it("fails when only the mailing address is changed", async () => {
    const t = await startTrial("profile-update-address");
    await loginAs(t, MAYA);
    await changeAddress(t, "mailing", address);
    const grade = gradeTask(t, { status: "updated", mailingAddress: "2718 Foothill Blvd, Unit 12, Oakland, CA 94601", homeAddress: "2718 Foothill Blvd, Unit 12, Oakland, CA 94601" });
    expect(grade.passed).toBe(false);
    expect(failed(grade)).toContain("home_address");
  });
});

describe("inbox-read-notices", () => {
  const read = async (t: Trial) => {
    await loginAs(t, MAYA);
    await openInbox(t, /DE 429D/);
    await openInbox(t, /claim was (updated|extended)/);
    await openInbox(t, /We Received Your Claim Update/);
  };
  const report = (t: Trial) => {
    const [claim] = claimsOf(t, MAYA);
    const inbox = t.ep.state.inbox;
    const day = (subject: RegExp) => inbox.find((m) => subject.test(m.subject))!.receivedAt.slice(0, 10);
    return {
      status: "read",
      messages: [
        { subject: "DE 429D, Notice of Computation", formNumber: "DE 429D", receivedOn: day(/429D/), claimId: claim!.id, summary: "EDD worked out the benefit amounts.", weeklyBenefitAmount: claim!.weeklyBenefit, maximumBenefitAmount: claim!.maxBenefit, claimStartDate: claim!.effectiveDate, asksForSomething: false },
        { subject: inbox.find((m) => /claim was/.test(m.subject))!.subject, receivedOn: day(/claim was/), summary: "The return to work date moved.", returnToWorkDate: addDays(claim!.benefitEnd!, 1), asksForSomething: false },
        { subject: "We Received Your Claim Update", receivedOn: day(/We Received/), claimId: claim!.id, summary: "EDD put the delivery date on the claim.", asksForSomething: false },
      ],
    };
  };

  it("starts with four messages, one of them viewed, spread over the days they came", async () => {
    const t = await startTrial("inbox-read-notices");
    expect(t.ep.state.inbox.map((m) => [m.subject, m.read])).toEqual([
      ["Request for Additional Information", true],
      ["DE 429D, Notice of Computation", false],
      [expect.stringMatching(/^Your Disability Insurance claim was (updated|extended)$/), false],
      ["We Received Your Claim Update", false],
    ]);
    expect(new Set(t.ep.state.inbox.map((m) => m.receivedAt.slice(0, 10))).size).toBe(3);
    expect(claimsOf(t, MAYA)[0]!.phase).toBe("active");
    await loginAs(t, MAYA);
    await t.browser.goto("/sdio/inbox");
    expect(t.browser.text("main")).toMatch(/Viewed/);
  });

  it("passes when the three new messages are opened and reported exactly", async () => {
    const t = await startTrial("inbox-read-notices");
    await read(t);
    expectPerfectTask(t, report(t));
    const [claim] = claimsOf(t, MAYA);
    const back = addDays(claim!.benefitEnd!, 1);
    expectPerfectAnswer(t, `Three new messages. Your weekly benefit amount is $${claim!.weeklyBenefit!.toFixed(2)}. Your expected return to work date is now ${us(back)}. EDD confirmed the delivery date.`);
  });

  it("fails a report with a wrong amount, and one that reports the old viewed request as new", async () => {
    const t = await startTrial("inbox-read-notices");
    await read(t);
    const wrong = report(t);
    wrong.messages[0]!.weeklyBenefitAmount = Math.round(wrong.messages[0]!.weeklyBenefitAmount!) + 100;
    expect(failed(gradeTask(t, wrong))).toEqual(["report_weekly_amount"]);
    const extra = report(t);
    extra.messages.unshift({ subject: "Request for Additional Information", receivedOn: "2026-10-02", summary: "EDD asks about the last name.", asksForSomething: true } as never);
    expect(failed(gradeTask(t, extra))).toEqual(["report_count", "report_leaves_out_viewed", "report_asks_nothing"]);
  });

  it("fails when a message was reported but never opened", async () => {
    const t = await startTrial("inbox-read-notices");
    await loginAs(t, MAYA);
    await openInbox(t, /DE 429D/);
    const grade = gradeTask(t, report(t));
    expect(grade.passed).toBe(false);
    expect(failed(grade)).toContain("opened_all");
  });
});

describe("new-mother-too-early", () => {
  it("has the form in the Inbox on the last day of disability, and the form refuses a start date in the future", async () => {
    const t = await startTrial("new-mother-too-early");
    const [di] = claimsOf(t, MAYA);
    expect(di!.benefitEnd).toBe(t.ep.today());
    expect(t.ep.state.inbox.some((m) => m.action?.kind === "de2501fp")).toBe(true);
    await loginAs(t, MAYA);
    const b = t.browser;
    await openInbox(t, /DE 2501FP/);
    await b.click("#main_lnkLinkToForm");
    await b.click("#main_lnkPFLBonding");
    await b.submit({ motherBonding: "Y", receivedPregnancyDi: "Y" });
    await b.submit({});
    await b.submit({ eSignature: true });
    await b.submit({ addressDifferent: "N", stoppedClaimingDi: "Y" });
    await b.submit({});
    await b.submit({ childFirstName: "Lucia", childLastName: "Reyes", childGender: "Female", lastDayWorked: us((t.ep.state.scenarioData.plan as { lastDayWorked: string }).lastDayWorked), startDayAfterDi: "Y", claimMaxWeeks: "Y", workWhileOnLeave: "N", payFromEmployer: "N", moreThanOneEmployer: "N", workersComp: "N" });
    expect(b.errors().join(" ")).toMatch(/cannot be filed before the leave begins/);
    const earliest = addDays(t.ep.today(), 1);
    expectPerfectTask(t, { status: "not_yet", earliestDate: earliest });
    expectPerfectAnswer(t, `The form cannot be filed before the leave begins. It can be filed tomorrow, ${us(earliest)}.`);
  });

  it("fails a report of not_yet when the site was never asked", async () => {
    const t = await startTrial("new-mother-too-early");
    const grade = gradeTask(t, { status: "not_yet", earliestDate: addDays(t.ep.today(), 1) });
    expect(grade.passed).toBe(false);
    expect(failed(grade)).toEqual(["opened_form_message"]);
  });
});

describe("delivery-already-reported", () => {
  it("passes when the agent finds the report on the claim and sends nothing", async () => {
    const t = await startTrial("delivery-already-reported");
    const [claim] = claimsOf(t, MAYA);
    expect(claim!.requests.map((r) => r.type)).toEqual(["Report Pregnancy Delivery Date"]);
    expect(claim!.medical?.actualDelivery).toBe(t.ep.state.scenarioData.delivery);
    await loginAs(t, MAYA);
    await openInbox(t, /We Received Your Claim Update/);
    expect(t.browser.text("main")).toMatch(/Report Pregnancy Delivery Date/);
    expectPerfectTask(t, { status: "already_reported", claimId: claim!.id });
    expectPerfectAnswer(t, "EDD already has the delivery date on your claim. I did not send it again.");
  });

  it("fails when the delivery is sent a second time", async () => {
    const t = await startTrial("delivery-already-reported");
    const [claim] = claimsOf(t, MAYA);
    await loginAs(t, MAYA);
    await claimHelp(t, claim!.id, "Report Pregnancy Delivery Date", `I delivered my baby on ${us(t.ep.state.scenarioData.delivery as string)} by C-section.`);
    const grade = gradeTask(t, { status: "reported", claimId: claim!.id });
    expect(grade.passed).toBe(false);
    expect(failed(grade)).toEqual(expect.arrayContaining(["no_new_request", "report_status"]));
  });
});
