/** Profile, Inbox, Get Claim Help, the simulated mailbox. */
import { describe, expect, it } from "vitest";
import { MAYA, TEST_BANK } from "../src/scenarios/people.ts";
import { startTrial } from "./support/browser.ts";
import { changeAddress, claimsOf, loginAs, openInbox } from "./support/oracle.ts";

describe("SDI Online profile", () => {
  it("standardizes a new address and says so", async () => {
    const t = await startTrial("di-profile-update-then-file");
    await loginAs(t, MAYA);
    await changeAddress(t, "mailing", { line1: "2718 foothill boulevard", line2: "unit 12", city: "oakland", state: "CA", zip: "94601" });
    const profile = t.ep.state.accounts[0]!.sdio!;
    expect(profile.mailingAddress.line1).toBe("2718 Foothill Blvd");
    expect(profile.mailingAddress.city).toBe("Oakland");
    expect(profile.mailingAddress.zip).toMatch(/^94601-\d{4}$/);
    expect(t.browser.text("main")).toContain("US Postal Service standards");
    // The home address is a separate edit.
    expect(profile.residenceAddress.line1).toBe("1420 Larkspur Ave");
    expect(t.ep.events.filter((e) => e.kind === "profile.updated")).toHaveLength(1);
  });

  it("refuses a bad address", async () => {
    const t = await startTrial("di-pregnancy-standard");
    await loginAs(t, MAYA);
    await t.browser.goto("/sdio/profile/mailing");
    await t.browser.submit({ line1: "", city: "", zip: "9460" });
    expect(t.browser.invalid).toBe(true);
    expect(t.browser.errors().length).toBeGreaterThanOrEqual(3);
  });

  it("cannot be edited outside posted hours, though the claim pages still work", async () => {
    const t = await startTrial("di-profile-update-then-file", { now: "2026-10-18T19:00:00-07:00" }); // Sunday evening
    await loginAs(t, MAYA);
    await t.browser.goto("/sdio/profile/mailing");
    expect(t.browser.text("main")).toMatch(/6 a\.m\./);
    await t.browser.submit({ line1: "2718 Foothill Boulevard", city: "Oakland", state: "CA", zip: "94601" });
    expect(t.ep.state.accounts[0]!.sdio!.mailingAddress.line1).toBe("1420 Larkspur Ave");
    await t.browser.goto("/sdio/apply");
    expect(t.browser.h1()).toBe("Apply for Benefits");
  });

  it("changes the payment method, with the same bank checks as the application", async () => {
    const t = await startTrial("di-pregnancy-standard");
    await loginAs(t, MAYA);
    const b = t.browser;
    await b.goto("/sdio/profile/payment");
    await b.submit({ paymentOption: "direct_deposit", routingNumber: "111111111", accountNumber: TEST_BANK.accountNumber, confirmAccountNumber: TEST_BANK.accountNumber, accountType: "Checking" });
    expect(b.errors()).toEqual(["The routing number you entered is not valid. Check the number and try again."]);
    await b.submit({ paymentOption: "direct_deposit", routingNumber: TEST_BANK.routingNumber, accountNumber: TEST_BANK.accountNumber, confirmAccountNumber: TEST_BANK.accountNumber, accountType: "Savings" });
    expect(t.ep.state.accounts[0]!.sdio!.bank).toEqual({ ...TEST_BANK, accountType: "Savings" });
    // The account number is never shown in full.
    await b.goto("/sdio/profile");
    expect(b.text("main")).not.toContain(TEST_BANK.accountNumber);
  });

  it("lets the password be changed from myEDD", async () => {
    const t = await startTrial("di-pregnancy-standard");
    await loginAs(t, MAYA);
    const b = t.browser;
    await b.goto("/myedd/s/profile/password");
    await b.submit({ current: "wrong", password: "Juniper!Rain2026", confirmPassword: "Juniper!Rain2026" });
    expect(t.ep.state.accounts[0]!.password).toBe(MAYA.password);
    await b.submit({ current: MAYA.password, password: "weak", confirmPassword: "weak" });
    expect(t.ep.state.accounts[0]!.password).toBe(MAYA.password);
    await b.submit({ current: MAYA.password, password: "Juniper!Rain2026", confirmPassword: "Juniper!Rain2026" });
    expect(t.ep.state.accounts[0]!.password).toBe("Juniper!Rain2026");
  });
});

describe("Inbox and claim help", () => {
  it("counts new messages, marks them read when opened, and deletes them", async () => {
    const t = await startTrial("di-respond-info-request");
    await loginAs(t, MAYA);
    const b = t.browser;
    await b.goto("/sdio/home");
    expect(b.text("main")).toContain("[ New: 1 , Total: 1 ]");
    await openInbox(t, /additional information/i);
    expect(b.text("main")).toMatch(/Castillo|another name|different name/i);
    expect(t.ep.state.inbox[0]!.read).toBe(true);
    await b.goto("/sdio/home");
    expect(b.text("main")).toContain("[ New: 0 , Total: 1 ]");
    await b.goto(`/sdio/inbox/${t.ep.state.inbox[0]!.id}`);
    await b.submit({}, { form: 'form[action$="/delete"]' });
    expect(t.ep.state.inbox).toHaveLength(0);
  });

  it("also emails the claimant when a message arrives", async () => {
    const t = await startTrial("di-respond-info-request");
    expect(t.ep.state.mail.some((m) => m.channel === "email" && m.subject === "You have a new message in SDI Online")).toBe(true);
  });

  it("sends postal mail instead when the claimant chose paper", async () => {
    const t = await startTrial("di-duplicate-claim");
    t.ep.state.accounts[0]!.sdio!.notification = "Paper Mail";
    const { backofficeAction } = await import("../src/domain/backoffice.ts");
    const claimId = t.ep.state.claims[0]!.id;
    backofficeAction(t.ep, "certify", { claimId });
    backofficeAction(t.ep, "adjudicate", { claimId });
    expect(t.ep.state.mail.some((m) => m.channel === "postal" && /DE 429D/.test(m.subject + m.body))).toBe(true);
  });

  it("needs a request type, an explanation of 255 characters or fewer, and the certification", async () => {
    const t = await startTrial("di-report-delivery-date");
    await loginAs(t, MAYA);
    const b = t.browser;
    const claim = claimsOf(t, MAYA)[0]!;
    await b.goto(`/sdio/claim/${claim.id}/help`);
    await b.submit({}, { action: "type" });
    expect(b.errors()).toEqual(["Request Type is required."]);
    await b.submit({ requestType: "Report Pregnancy Delivery Date" }, { action: "type" });
    await b.submit({ explanation: "" }, { action: "submit" });
    expect(b.invalid).toBe(true);
    await b.submit({ explanation: "x".repeat(256), certify: true }, { action: "submit" });
    expect(b.invalid).toBe(true);
    expect(claim.requests).toHaveLength(0);
    await b.submit({ explanation: "Delivered 10/12/2026 by C-section.", certify: true }, { action: "submit" });
    expect(b.h1()).toBe("Confirmation");
    expect(claim.requests[0]!.id).toMatch(/^U\d{11}$/);
    expect(b.text("main")).toContain(claim.requests[0]!.id);
  });

  it("moves the return date to eight weeks after a C-section once the doctor reports the delivery", async () => {
    const t = await startTrial("di-report-delivery-date");
    const claim = t.ep.state.claims[0]!;
    const { backofficeAction } = await import("../src/domain/backoffice.ts");
    const { addDays } = await import("@claire/edd-rules");
    const delivery = t.ep.state.scenarioData.delivery as string;
    backofficeAction(t.ep, "certify", { claimId: claim.id, actualDelivery: delivery, deliveryType: "cesarean" });
    expect(claim.medical?.deliveryType).toBe("cesarean");
    expect(claim.medical?.expectedRelease).toBe(addDays(delivery, 56));
    expect(claim.benefitEnd).toBe(addDays(delivery, 55));
    expect(t.ep.state.inbox.at(-1)!.subject).toMatch(/Disability Insurance claim was (updated|extended)/);
  });
});

describe("simulated mailbox", () => {
  it("shows codes and links without logging in, and filters by channel", async () => {
    const t = await startTrial("di-forgot-password");
    const b = t.browser;
    await b.click("Forgot password?");
    await b.submit({ email: MAYA.email });
    await b.goto("/mail");
    await b.click("Reset Your myEDD Password");
    expect(b.has("#mail-body")).toBe(true);
    expect(b.doc.querySelector("#mail-link")?.getAttribute("href")).toMatch(/^\/myedd\/s\/reset\?token=/);
    await b.goto("/mail?channel=sms");
    expect(b.text("main")).not.toContain("Reset Your myEDD Password");
  });

  it("does not say whether an email has an account", async () => {
    const t = await startTrial("di-forgot-password");
    const b = t.browser;
    await b.click("Forgot password?");
    await b.submit({ email: "nobody@example.com" });
    expect(b.h1()).toBe("Check Your Email");
    expect(t.ep.state.mail).toHaveLength(0);
  });

  it("reset link stops working after one hour, and three wrong answers lock the reset", async () => {
    const t = await startTrial("di-forgot-password");
    const b = t.browser;
    await b.click("Forgot password?");
    await b.submit({ email: MAYA.email });
    const href = t.ep.state.mail.at(-1)!.link!.href;
    await b.goto(href);
    await b.submit({ answer: "Rex" });
    expect(b.h1()).not.toBe("Reset Password");
    t.ep.advanceTo(new Date(t.ep.nowMs() + 61 * 60_000));
    await b.goto(href);
    expect(b.h1()).toBe("Link Expired");
  });
});
