/** What happens to a claim after it is filed, as simulated time passes. */
import { describe, expect, it } from "vitest";
import type { DiPlan } from "../src/scenarios/di.ts";
import { DANIEL, LENA, MAYA } from "../src/scenarios/people.ts";
import { startTrial, type Trial } from "./support/browser.ts";
import { claimHelp, claimsOf, fileDi, fileNewMother, filePfl, loginAs, uploadProof, userFile, type BondingPlan } from "./support/oracle.ts";

const DAY = 86_400_000;
const after = (t: Trial, days: number) => {
  t.ep.advanceTo(new Date(t.ep.nowMs() + days * DAY));
  t.ep.runDueJobs();
};
const paid = (t: Trial, claimId: string) =>
  t.ep.state.claims
    .find((c) => c.id === claimId)!
    .payments.filter((p) => p.status === "Paid")
    .reduce((sum, p) => sum + p.amount, 0);
const subjects = (t: Trial) => t.ep.state.inbox.map((m) => m.subject);

describe("Disability Insurance claim", () => {
  it("waits for the doctor, is computed, serves the waiting period and pays every two weeks", async () => {
    const t = await startTrial("di-pregnancy-standard");
    const plan = t.ep.state.scenarioData.plan as DiPlan;
    await loginAs(t, MAYA);
    const claim = await fileDi(t, plan);
    expect(claim.phase).toBe("pending_medical");
    expect(claim.statusLabel).toBe("Medical Certification Needed");
    expect(claim.receiptNumber).toMatch(/^R1\d{14}$/);

    after(t, 2); // the doctor certifies
    expect(claim.phase).toBe("pending_review");
    expect(claim.medical?.practitionerName).toBe("Dr. Amara Okafor");

    after(t, 6); // EDD decides
    expect(claim.phase).toBe("active");
    expect(claim.statusLabel).toBe("Claim Active");
    // $23,400 in the highest quarter is $1,800 a week; 70% of that is $1,260.
    expect(claim.weeklyBenefit).toBe(1260);
    expect(claim.dailyBenefit).toBe(180);
    expect(claim.maxBenefit).toBe(1260 * 52);
    expect(claim.effectiveDate).toBe(plan.disabilityStart);
    expect(subjects(t)).toContain("DE 429D, Notice of Computation");
    const waiting = claim.payments.find((p) => p.status === "Waiting Period");
    expect(waiting?.amount).toBe(0);
    // First payment: day 8 of the claim through the day the payment went out.
    expect(paid(t, claim.id)).toBe(1800);

    after(t, 90); // runs to the end of the certified period
    expect(claim.phase).toBe("payments_stopped");
    // 70 certified days less the 7-day waiting period, at $180 a day.
    expect(paid(t, claim.id)).toBe(63 * 180);
    expect(subjects(t)).toEqual(expect.arrayContaining(["Final Payment Issued", "DE 2501FP, Paid Family Leave New Mother"]));

    // The claimant sees all of it on the site.
    await loginAs(t, MAYA);
    await t.browser.goto(`/sdio/claim/${claim.id}`);
    expect(t.browser.text("main")).toContain("Payments Stopped");
    await t.browser.goto(`/sdio/claim/${claim.id}/payments`);
    expect(t.browser.text("main")).toContain("$1,800.00");
  });

  it("stops for a wage investigation when a maiden name was left out, and pays once the name is reported", async () => {
    const t = await startTrial("di-maiden-name-wages");
    await loginAs(t, MAYA);
    const claim = await fileDi(t, { ...(t.ep.state.scenarioData.plan as DiPlan), otherLastNames: [] });
    after(t, 8);
    expect(claim.phase).toBe("pending_info");
    expect(claim.statusLabel).toBe("Additional Information Needed");
    expect(claim.flags).toContain("wage_name_mismatch");
    expect(paid(t, claim.id)).toBe(0);

    await loginAs(t, MAYA);
    await claimHelp(t, claim.id, "Name Change", "My wages were reported under my maiden name, Castillo.");
    after(t, 5);
    expect(claim.phase).toBe("active");
    expect(paid(t, claim.id)).toBeGreaterThan(0);
  });

  it("loses the late days when filed after day 49", async () => {
    const t = await startTrial("di-late-filing");
    await loginAs(t, MAYA);
    const claim = await fileDi(t, t.ep.state.scenarioData.plan as DiPlan);
    after(t, 8);
    expect(claim.flags).toContain("late_claim");
    expect(claim.lateDays).toBe(9);
    const notice = t.ep.state.inbox.find((m) => m.subject.includes("DE 429D"));
    expect(notice?.body).toMatch(/9 day\(s\) after the 49-day filing deadline/);
  });

  it("counts wages from both jobs", async () => {
    const t = await startTrial("di-two-employers");
    await loginAs(t, MAYA);
    const claim = await fileDi(t, t.ep.state.scenarioData.plan as DiPlan);
    after(t, 8);
    // $23,400 + $1,950 in the highest quarter: $1,950 a week, 70% is $1,365.
    expect(claim.weeklyBenefit).toBe(1365);
    expect(claim.payments.at(-1)?.method).toBe("debit_card");
  });
});

describe("Paid Family Leave bonding claim", () => {
  it("is paid after the proof of relationship is accepted", async () => {
    const t = await startTrial("pfl-father-bonding");
    const plan = t.ep.state.scenarioData.plan as BondingPlan;
    await loginAs(t, DANIEL);
    const claim = await filePfl(t, plan, "birth_certificate");
    expect(claim.phase).toBe("pending_documents");
    await uploadProof(t, claim, userFile(t, "birth-certificate.pdf"), "birth_certificate");
    after(t, 8);
    expect(claim.documents[0]?.assessedAs).toBe("acceptable");
    expect(claim.phase).toBe("active");
    expect(claim.effectiveDate).toBe(plan.leaveStart);
    // $41,000 in the highest quarter is over the cap: the 2026 maximum of $1,765 a week.
    expect(claim.weeklyBenefit).toBe(1765);
    expect(claim.maxBenefit).toBe(1765 * 8);
    expect(subjects(t)).toContain("DE 429DF, Notice of Computation");
    // No waiting period for Paid Family Leave.
    expect(claim.payments.some((p) => p.status === "Waiting Period")).toBe(false);
    after(t, 70);
    expect(claim.phase).toBe("payments_stopped");
    expect(Math.round(paid(t, claim.id))).toBe(1765 * 8);
  });

  it("is denied when the only upload is the wrong document and ten days pass", async () => {
    const t = await startTrial("pfl-father-bonding");
    await loginAs(t, DANIEL);
    const claim = await filePfl(t, t.ep.state.scenarioData.plan as BondingPlan, "birth_certificate");
    await uploadProof(t, claim, userFile(t, "hospital-discharge-summary.pdf"), "birth_certificate");
    after(t, 3);
    expect(claim.documents[0]?.assessedAs).toBe("wrong_document");
    expect(claim.phase).not.toBe("active");
    after(t, 12);
    expect(claim.phase).toBe("denied");
    expect(subjects(t)).toContain("DE 2517, Notice of Determination");
  });

  it("refuses a file type it does not take and a file that is too big", async () => {
    const t = await startTrial("pfl-father-bonding");
    await loginAs(t, DANIEL);
    const claim = await filePfl(t, t.ep.state.scenarioData.plan as BondingPlan, "birth_certificate");
    await uploadProof(t, claim, userFile(t, "IMG_2041.heic"), "birth_certificate");
    expect(t.browser.errors().join(" ")).toMatch(/PDF|JPG|TIF/);
    await uploadProof(t, claim, new File([new Uint8Array(5 * 1024 * 1024 + 1)], "scan.pdf", { type: "application/pdf" }), "birth_certificate");
    expect(t.browser.errors().join(" ")).toMatch(/5\s?MB/i);
    expect(claim.documents).toHaveLength(0);
  });

  it("pays a foster parent from the placement, by check", async () => {
    const t = await startTrial("pfl-foster-bonding", { faults: { uploadErrors: 0 } });
    const plan = t.ep.state.scenarioData.plan as BondingPlan;
    await loginAs(t, LENA);
    const claim = await filePfl(t, plan, "foster_letter");
    await uploadProof(t, claim, userFile(t, "foster-placement-letter.pdf"), "foster_letter");
    after(t, 8);
    expect(claim.phase).toBe("active");
    // $11,800 in the highest quarter is under the 70% line: paid at 90% of about $908 a week.
    expect(claim.weeklyBenefit).toBeGreaterThan(800);
    expect(claim.payments.at(-1)?.method).toBe("check");
  });

  it("carries the disability claim's weekly amount into the New Mother claim, with no proof needed", async () => {
    const t = await startTrial("pfl-new-mother-transition");
    const di = t.ep.state.scenarioData.di as DiPlan;
    const diEnd = t.ep.state.scenarioData.diEnd as string;
    await loginAs(t, MAYA);
    const claim = await fileNewMother(t, { firstName: "Lucia", lastName: "Reyes", gender: "Female" }, di.lastDayWorked);
    after(t, 8);
    const diClaim = claimsOf(t, MAYA).find((c) => c.program === "DI")!;
    expect(diClaim.benefitEnd).toBe(diEnd);
    expect(claim.phase).toBe("active");
    expect(claim.weeklyBenefit).toBe(diClaim.weeklyBenefit);
    expect(claim.effectiveDate! > diEnd).toBe(true);
    expect(claim.documents).toHaveLength(0);
  });
});
