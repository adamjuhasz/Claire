/** Profile, Inbox, Get Claim Help, the simulated mailbox. */
import { describe, expect, it } from "vitest";
import { MAYA, TEST_BANK } from "../src/scenarios/people.ts";
import { codeFrom, startTrial } from "./support/browser.ts";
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
    await b.click("My Profile");
    expect(b.path).toBe("/myedd/s/scpprofile");
    await b.click('[aria-label="Change Password"]');
    await b.submit({ "current-password": "wrong", "new-password": "Juniper!Rain2026", "confirm-new-password": "Juniper!Rain2026" });
    expect(b.fieldErrors()).toEqual({ "current-password": "Enter your current password." });
    expect(t.ep.state.accounts[0]!.password).toBe(MAYA.password);
    await b.submit({ "current-password": MAYA.password, "new-password": "weak", "confirm-new-password": "weak" });
    expect(b.fieldErrors()).toEqual({ "new-password": "New Password must meet all requirements." });
    await b.submit({ "current-password": MAYA.password, "new-password": MAYA.password, "confirm-new-password": MAYA.password });
    expect(b.fieldErrors()).toEqual({ "new-password": "Password cannot be your current password." });
    expect(t.ep.state.accounts[0]!.password).toBe(MAYA.password);
    await b.submit({ "current-password": MAYA.password, "new-password": "Juniper!Rain2026", "confirm-new-password": "Juniper!Rain2026" });
    expect(t.ep.state.accounts[0]!.password).toBe("Juniper!Rain2026");
    expect(b.path).toBe("/myedd/s/scpprofile");
    expect(b.card("successCard")?.header).toBe("Password Updated");
  });

  it("changes the security question and the login verification from the profile", async () => {
    const t = await startTrial("di-pregnancy-standard");
    await loginAs(t, MAYA);
    const b = t.browser;
    const account = t.ep.state.accounts[0]!;
    await b.goto("/myedd/s/scpprofile");
    await b.click('[aria-label="Change Security Question"]');
    expect(b.h1()).toBe("Change Security Question");
    await b.submit({ answer: "abc" }); // nothing picked in the dropdown
    expect(b.fieldErrors()).toEqual({ question: "Select a security question from the list.", answer: "Answer must include 4 to 60 characters." });
    await b.submit({ question: "In what city did your parents meet?", answer: "Fresno" });
    expect(b.h1()).toBe("Security Question Saved");
    expect(account.securityQuestion).toEqual({ question: "In what city did your parents meet?", answer: "Fresno" });

    await b.goto("/myedd/s/scpprofile");
    await b.click('[aria-label="Change Login Verification"]');
    expect(b.h1()).toBe("Set Up Login Verification");
    await b.click("Text Message");
    expect(b.h1()).toBe("Set Up Text Verification");
    await b.submit({ phone: "555" });
    expect(b.fieldErrors()).toEqual({ phone: "Enter a 10-digit phone number." });
    await b.submit({ phone: "(510) 555-0142" });
    expect(b.h1()).toBe("Enter Verification Code");
    expect(b.text()).toContain("We texted a verification code to ***-***-0142.");
    await b.submit({ "Verification Code": "000000" });
    expect(b.card("errorCard")?.header).toBe("Incorrect Code");
    await b.click("Text again");
    await b.submit({ "Verification Code": codeFrom(t.ep, "sms") });
    expect(b.h1()).toBe("Login Verification Confirmed");
    expect(account.verification).toEqual({ method: "text", phone: "5105550142" });

    // The next login sends the code by text, with email as the other choice.
    await b.click("myEDD Home");
    await b.click("Log Out");
    await b.submit({ email: MAYA.email, "Login password": MAYA.password });
    expect(b.text()).toContain("We will text you a verification code to keep your account secure.");
    await b.click("Text Code");
    await b.submit({ "Verification Code": codeFrom(t.ep, "sms") });
    expect(b.h1()).toBe("Select Your EDD Service");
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
    expect(b.doc.querySelector("#mail-link")?.getAttribute("href")).toMatch(/^\/myedd\/s\/forgotpasswordverification\?token=/);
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
    expect(b.path).toBe("/myedd/s/verifysecurityquestion");
    await b.submit({ answer: "Rex" });
    expect(b.fieldErrors()).toEqual({ answer: "Answer must include 4 to 60 characters." });
    await b.submit({ answer: "Rexford" });
    expect(b.card("errorCard")?.header).toBe("Something Went Wrong");
    await b.goto("/myedd/s/resetpassword");
    expect(b.path).toBe("/myedd/s/verifysecurityquestion"); // no skipping the question
    t.ep.advanceTo(new Date(t.ep.nowMs() + 61 * 60_000));
    await b.goto(href);
    expect(b.h1()).toBe("Email Link is Expired");

    // A fresh link, then three wrong answers.
    await b.goto("/myedd/s/scpforgotpassword");
    await b.submit({ email: MAYA.email });
    await b.goto(t.ep.state.mail.at(-1)!.link!.href);
    for (let i = 0; i < 3; i++) await b.submit({ answer: "Rexford" });
    expect(b.h1()).toBe("Account Locked");
    expect(b.text()).toContain("1-833-876-9333");
    await b.goto(t.ep.state.mail.at(-1)!.link!.href);
    expect(b.h1()).toBe("Email Link is Expired");
  });
});
