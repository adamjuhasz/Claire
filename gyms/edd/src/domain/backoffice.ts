/**
 * The people behind the website: the claimant's physician and EDD claims
 * staff. Everything here runs as scheduled jobs on the episode's simulated
 * clock, or on demand through the control API.
 */
import {
  addDays,
  addMonths,
  basePeriodFor,
  basePeriodWages,
  compareDates,
  computeBenefit,
  daysBetween,
  diFilingWindow,
  DI_WAITING_PERIOD_DAYS,
  formatLongDate,
  maxDate,
  minDate,
  PFL_MAX_WEEKS,
  pflFilingWindow,
  type CalDate,
} from "@claire/edd-rules";
import type { EpisodeRuntime } from "../core/episode.ts";
import {
  accountById,
  DAY_MS,
  deliverInbox,
  diClaimStart,
  employerById,
  fullName,
  matchEmployerByName,
  pflClaimStart,
  purgeExpiredDrafts,
  setPhase,
  type Records,
} from "./claims.ts";
import type {
  Claim,
  ClaimEmployer,
  Determination,
  DiApplication,
  Employer,
  Job,
  MedicalCertification,
  PflBondingApplication,
  SdioProfile,
  UploadedDocument,
} from "./types.ts";
import { money, showDate } from "./validate.ts";

const round2 = (n: number) => Math.round(n * 100) / 100;

export function runJob(ep: EpisodeRuntime, job: Job): void {
  switch (job.type) {
    case "physician_certifies":
      return certify(ep, job.claimId, job.cert ?? {});
    case "adjudicate":
      return adjudicate(ep, job.claimId);
    case "issue_payment":
      return issuePayment(ep, job.claimId);
    case "send_de2501fp":
      return sendNewMotherForm(ep, job.claimId);
    case "review_document":
      return reviewDocument(ep, job.claimId, job.documentId);
    case "review_request":
      return reviewRequest(ep, job.claimId, job.requestId);
    case "expire_drafts":
      return purgeExpiredDrafts(ep);
  }
}

function findClaim(ep: EpisodeRuntime, claimId: string): Claim | undefined {
  return ep.state.claims.find((c) => c.id === claimId);
}

function profileOf(ep: Records, claim: Claim): SdioProfile | undefined {
  return accountById(ep, claim.accountId)?.sdio;
}

/* ------------------------------------------------------------------ */
/* Physician                                                           */
/* ------------------------------------------------------------------ */

export function certify(ep: EpisodeRuntime, claimId: string, overrides: Partial<MedicalCertification>): void {
  const claim = findClaim(ep, claimId);
  if (!claim || claim.program !== "DI") return;
  const app = claim.application as DiApplication;
  const start = app.disabilityStart ?? claim.submittedOn;
  // A later certificate builds on the one already on file.
  const merged = { ...ep.state.policy.certification, ...claim.medical, ...overrides };
  const cert: MedicalCertification = {
    receivedAt: ep.nowIso(),
    practitionerName: merged.practitionerName ?? app.healthProfessionalName ?? "Treating Physician",
    licenseNumber: merged.licenseNumber ?? "A123456",
    practitionerType: merged.practitionerType ?? "Physician/Surgeon",
    diagnosis: merged.diagnosis ?? "Disabling condition",
    icd10: merged.icd10 ?? "R69",
    pregnancy: merged.pregnancy ?? false,
    disabilityStart: merged.disabilityStart ?? start,
    estimatedDelivery: merged.estimatedDelivery,
    actualDelivery: merged.actualDelivery,
    deliveryType: merged.deliveryType,
    expectedRelease: merged.expectedRelease ?? addDays(start, 42),
    submittedVia: merged.submittedVia ?? "SDI Online",
  };
  // Once the baby is born the usual recovery period sets the return date:
  // six weeks after a vaginal delivery, eight after a cesarean.
  if (cert.pregnancy && cert.actualDelivery && !overrides.expectedRelease) {
    cert.expectedRelease = addDays(cert.actualDelivery, cert.deliveryType === "cesarean" ? 56 : 42);
  }
  const first = !claim.medical;
  claim.medical = cert;
  ep.log("backoffice.action", { action: "medical_certification_received", claimId, certification: cert });
  if (claim.phase === "pending_medical") {
    setPhase(ep, claim, "pending_review", "No Action Needed");
    ep.schedule(ep.state.policy.decisionAfterDays * DAY_MS, { type: "adjudicate", claimId });
  } else if (!first && (claim.phase === "active" || claim.phase === "payments_stopped")) {
    extendBenefits(ep, claim, cert.expectedRelease);
  }
}

/** A supplementary certificate (DE 2525XX) moves the return-to-work date, later or earlier, but never to before what was already paid. */
function extendBenefits(ep: EpisodeRuntime, claim: Claim, expectedRelease: CalDate): void {
  let newEnd = addDays(expectedRelease, -1);
  if (claim.paidThrough && compareDates(newEnd, claim.paidThrough) < 0) newEnd = claim.paidThrough;
  if (claim.benefitEnd && newEnd === claim.benefitEnd) return;
  const longer = !claim.benefitEnd || compareDates(newEnd, claim.benefitEnd) > 0;
  claim.benefitEnd = newEnd;
  if (!longer) {
    deliverInbox(ep, {
      accountId: claim.accountId,
      claimId: claim.id,
      subject: "Your Disability Insurance claim was updated",
      body:
        `We received a supplementary certificate from your physician/practitioner. ` +
        `Your expected return to work date is now ${showDate(expectedRelease)}.`,
    });
    return;
  }
  if (claim.phase === "payments_stopped") {
    setPhase(ep, claim, "active", "Claim Active");
    ep.schedule(0, { type: "issue_payment", claimId: claim.id });
  }
  deliverInbox(ep, {
    accountId: claim.accountId,
    claimId: claim.id,
    subject: "Your Disability Insurance claim was extended",
    body:
      `We received a supplementary certificate from your physician/practitioner. ` +
      `Your expected return to work date is now ${showDate(expectedRelease)}.`,
  });
}

/* ------------------------------------------------------------------ */
/* Wages                                                               */
/* ------------------------------------------------------------------ */

function acceptedLastNames(profile: SdioProfile, claim: Claim): Set<string> {
  const names = new Set<string>();
  const add = (n: string | undefined) => n && names.add(n.trim().toLowerCase());
  add(profile.lastName);
  profile.otherLastNames.forEach(add);
  claim.application.otherNames.forEach((o) => add(o.lastName));
  for (const flag of claim.flags) if (flag.startsWith("name_ok:")) add(flag.slice(8));
  return names;
}

function wageFacts(ep: EpisodeRuntime, profile: SdioProfile, claim: Claim, start: CalDate) {
  const basePeriod = basePeriodFor(start);
  const names = acceptedLastNames(profile, claim);
  const counted: Array<Record<string, number>> = [];
  const mismatched: string[] = [];
  for (const record of ep.state.wages) {
    if (record.ssn !== profile.ssn) continue;
    const employer = employerById(ep, record.employerId);
    if (employer && employer.coverage !== "state_plan") continue;
    const inPeriod = basePeriod.quarters.some((q) => (record.quarters[q] ?? 0) > 0);
    if (!inPeriod) continue;
    if (!names.has(record.lastName.toLowerCase())) {
      if (!mismatched.includes(record.lastName)) mismatched.push(record.lastName);
      continue;
    }
    counted.push(record.quarters);
  }
  return { basePeriod, mismatched, ...basePeriodWages(basePeriod, counted) };
}

function lastEmployer(ep: EpisodeRuntime, employers: ClaimEmployer[]): { typed?: ClaimEmployer; onFile?: Employer } {
  const typed = [...employers].sort((a, b) => compareDates(b.lastDayWorked, a.lastDayWorked))[0];
  if (!typed) return {};
  return { typed, onFile: employerById(ep, typed.employerId) ?? matchEmployerByName(ep, typed.name) };
}

/* ------------------------------------------------------------------ */
/* Decisions                                                           */
/* ------------------------------------------------------------------ */

function decide(
  ep: EpisodeRuntime,
  claim: Claim,
  outcome: Determination["outcome"],
  reason: string,
  explanation: string,
  formNumber: string,
): void {
  claim.determinations.push({ at: ep.nowIso(), outcome, reason, explanation, formNumber });
  ep.log("backoffice.action", { action: "determination", claimId: claim.id, outcome, reason });
}

const APPEAL_NOTE =
  "If you disagree with this decision, you have the right to appeal. Your appeal must be received within 30 days of the date this notice was sent. " +
  "Complete the Appeal Form (DE 1000A) or send a letter with your name, Claim ID, and the reason you disagree.";

export function deny(ep: EpisodeRuntime, claim: Claim, reason: string, explanation: string): void {
  decide(ep, claim, "not_eligible", reason, explanation, "DE 2517");
  setPhase(ep, claim, "denied", "Not Eligible");
  deliverInbox(ep, {
    accountId: claim.accountId,
    claimId: claim.id,
    subject: "DE 2517, Notice of Determination",
    formNumber: "DE 2517",
    body: `Claim ID: ${claim.id}\n\n${explanation}\n\n${APPEAL_NOTE}`,
  });
}

export function requestInfo(ep: EpisodeRuntime, claim: Claim, reason: string, explanation: string): void {
  decide(ep, claim, "more_info", reason, explanation, "");
  setPhase(ep, claim, "pending_info", "Additional Information Needed");
  deliverInbox(ep, {
    accountId: claim.accountId,
    claimId: claim.id,
    subject: "Request for Additional Information",
    body:
      `Claim ID: ${claim.id}\n\n${explanation}\n\n` +
      `To respond, go to SDI Online Home, select your Claim ID, then select Get Claim Help. ` +
      `Respond within 10 days of the date of this message to avoid a delay or denial of benefits.`,
  });
}

export function adjudicate(ep: EpisodeRuntime, claimId: string): void {
  const claim = findClaim(ep, claimId);
  if (!claim || !claim.phase.startsWith("pending")) return;
  // A claim waiting on the claimant stays put until their answer is reviewed.
  if (claim.phase === "pending_info") return;
  const profile = profileOf(ep, claim);
  if (!profile) return;
  if (claim.program === "DI") adjudicateDi(ep, claim, profile);
  else adjudicatePfl(ep, claim, profile);
}

function wageInvestigation(ep: EpisodeRuntime, claim: Claim, mismatched: string[]): void {
  if (!claim.flags.includes("wage_name_mismatch")) claim.flags.push("wage_name_mismatch");
  requestInfo(
    ep,
    claim,
    "wage_name_mismatch",
    `We found wages reported under your Social Security number with a different last name (${mismatched.join(", ")}). ` +
      `We cannot use these wages until you confirm they are yours. ` +
      `Tell us every other name you have used, including a maiden or married name, and the employers you worked for in the last 18 months.`,
  );
}

function adjudicateDi(ep: EpisodeRuntime, claim: Claim, profile: SdioProfile): void {
  const app = claim.application as DiApplication;
  const cert = claim.medical;
  if (!cert) return; // still waiting on the physician

  const employer = lastEmployer(ep, app.employers);
  if (employer.onFile?.coverage === "voluntary_plan") {
    return deny(
      ep,
      claim,
      "voluntary_plan",
      `Our records show that your employer, ${employer.onFile.name}, covers its employees under a Voluntary Plan instead of State Disability Insurance. ` +
        `You are not eligible for State Disability Insurance benefits for this period. Contact your employer or its plan administrator to file a Voluntary Plan claim.`,
    );
  }

  // The claim begins on the first full day of disability the physician supports.
  let start = diClaimStart(app) ?? cert.disabilityStart;
  const adjustments: string[] = [];
  if (compareDates(cert.disabilityStart, start) > 0) {
    start = cert.disabilityStart;
    adjustments.push(`your physician/practitioner certified that your disability began on ${showDate(start)}`);
  }
  const lastWorked = employer.typed?.lastDayWorked ?? app.lastDayWorked;
  if (lastWorked && compareDates(lastWorked, start) >= 0) {
    start = addDays(lastWorked, 1);
    adjustments.push(`you reported that you worked through ${showDate(lastWorked)}`);
  }
  if (adjustments.length > 0 && !claim.flags.includes("claim_date_adjusted")) claim.flags.push("claim_date_adjusted");

  const wages = wageFacts(ep, profile, claim, start);
  const benefit = computeBenefit("DI", start, { highestQuarter: wages.highestQuarter, total: wages.total });
  if (wages.mismatched.length > 0) {
    return wageInvestigation(ep, claim, wages.mismatched);
  }
  claim.effectiveDate = start;
  claim.basePeriod = wages.basePeriod;
  if (!benefit.valid) {
    return deny(
      ep,
      claim,
      "insufficient_wages",
      `Notice of Computation (DE 429D): You do not have enough wages in your base period (${showDate(wages.basePeriod.start)} to ${showDate(wages.basePeriod.end)}) to establish a valid claim. ` +
        `You must have been paid at least $300 in wages subject to State Disability Insurance deductions during the base period. Wages we found: $${money(wages.total)}. ` +
        `If you had wages that are not shown, select Get Claim Help on your claim and choose Protest Information on the DE 429D.`,
    );
  }

  let end = addDays(cert.expectedRelease, -1);
  if (app.recovered === "Y" && app.recoveredDate) end = minDate(end, addDays(app.recoveredDate, -1));
  if (app.returnedToWork === "Y" && app.returnedDate) end = minDate(end, addDays(app.returnedDate, -1));

  let payableFrom = addDays(start, DI_WAITING_PERIOD_DAYS);
  const window = diFilingWindow(start, claim.submittedOn);
  if (window.timing === "late") {
    claim.lateDays = window.lateDays;
    claim.flags.push("late_claim");
    payableFrom = maxDate(payableFrom, addDays(start, window.lateDays));
  }

  claim.weeklyBenefit = benefit.weekly;
  claim.dailyBenefit = benefit.daily;
  claim.maxBenefit = benefit.maxBenefit;
  claim.benefitEnd = end;
  claim.payableFrom = payableFrom;

  const lines = [
    `Claim ID: ${claim.id}`,
    `Claim Effective Date: ${showDate(start)}`,
    `Base Period: ${showDate(wages.basePeriod.start)} to ${showDate(wages.basePeriod.end)}`,
    ...wages.basePeriod.quarters.map((q, i) => `  ${q.replace("Q", " Quarter ")}: $${money(wages.byQuarter[i])}`),
    `Total Base Period Wages: $${money(wages.total)}`,
    `Weekly Benefit Amount: $${money(benefit.weekly)}`,
    `Daily Benefit Amount: $${money(benefit.daily)}`,
    `Maximum Benefit Amount: $${money(benefit.maxBenefit)}`,
    "",
    "The first seven days of your claim are a non-payable waiting period.",
  ];
  if (adjustments.length > 0) {
    lines.push("", `Claim date adjustment: your claim effective date is ${showDate(start)} because ${adjustments.join(" and ")}.`);
  }
  if (window.timing === "late") {
    lines.push(
      "",
      `Your claim was filed ${window.lateDays} day(s) after the 49-day filing deadline. Benefits are not payable for the late days unless you show good cause. ` +
        `To explain why you filed late, select Get Claim Help on your claim.`,
    );
  }
  decide(ep, claim, "eligible", "eligible", lines.join("\n"), "DE 429D");
  if (compareDates(end, payableFrom) < 0) {
    setPhase(ep, claim, "payments_stopped", "Payments Stopped", "Your disability period ended within the seven-day waiting period. No benefits are payable.");
  } else {
    setPhase(ep, claim, "active", "Claim Active");
  }
  deliverInbox(ep, {
    accountId: claim.accountId,
    claimId: claim.id,
    subject: "DE 429D, Notice of Computation",
    formNumber: "DE 429D",
    body: lines.join("\n"),
  });
  claim.payments.push({
    id: ep.nextId("pay"),
    issuedOn: ep.today(),
    periodStart: start,
    periodEnd: addDays(start, DI_WAITING_PERIOD_DAYS - 1),
    amount: 0,
    method: profile.paymentOption ?? "debit_card",
    status: "Waiting Period",
  });
  claim.paidThrough = addDays(payableFrom, -1);
  if (claim.phase === "active") ep.schedule(0, { type: "issue_payment", claimId: claim.id });
  else finishDi(ep, claim);
}

function adjudicatePfl(ep: EpisodeRuntime, claim: Claim, profile: SdioProfile): void {
  const app = claim.application as PflBondingApplication;

  if (!app.newMother) {
    const accepted = claim.documents.some((d) => d.assessedAs === "acceptable");
    const waiting = claim.documents.some((d) => d.assessedAs === undefined);
    if (!accepted) {
      if (waiting) return;
      if (daysBetween(claim.submittedOn, ep.today()) < 10) return;
      return deny(
        ep,
        claim,
        "no_proof_of_relationship",
        `We did not receive an acceptable document showing your relationship to the child within 10 days of the date you applied. You are not eligible for Paid Family Leave bonding benefits on this claim.`,
      );
    }
  }

  const employer = lastEmployer(ep, app.employers);
  if (employer.onFile?.coverage === "voluntary_plan") {
    return deny(
      ep,
      claim,
      "voluntary_plan",
      `Our records show that your employer, ${employer.onFile.name}, covers its employees under a Voluntary Plan. Contact your employer or its plan administrator to file for family leave benefits.`,
    );
  }

  let start = pflClaimStart(app) ?? app.leaveStart ?? claim.submittedOn;
  const event = app.bondingType === "newborn" || !app.placementDate ? app.child.dob : app.placementDate;
  if (event) {
    const windowEnd = addDays(addMonths(event, 12), -1);
    if (compareDates(start, windowEnd) > 0 || compareDates(start, event) < 0) {
      return deny(
        ep,
        claim,
        "outside_bonding_window",
        `Paid Family Leave bonding benefits are payable only within the first 12 months after the child's birth, adoption, or foster care placement (${showDate(event)} to ${showDate(windowEnd)}). ` +
          `The leave period you reported begins on ${showDate(start)}.`,
      );
    }
  }

  const prior = app.priorDiClaimId ? findClaim(ep, app.priorDiClaimId) : undefined;
  const diClaims = ep.state.claims.filter((c) => c.accountId === claim.accountId && c.program === "DI" && c.benefitEnd);
  for (const di of diClaims) {
    if (di.benefitEnd && (di.phase === "active" || di.phase === "payments_stopped") && compareDates(start, di.benefitEnd) <= 0) {
      start = addDays(di.benefitEnd, 1);
      if (!claim.flags.includes("claim_date_adjusted")) claim.flags.push("claim_date_adjusted");
    }
  }

  let weekly: number;
  let daily: number;
  let total = 0;
  let basePeriod = basePeriodFor(start);
  if (prior?.weeklyBenefit && prior.dailyBenefit) {
    weekly = prior.weeklyBenefit;
    daily = prior.dailyBenefit;
    basePeriod = prior.basePeriod ?? basePeriod;
    total = Number.POSITIVE_INFINITY;
  } else {
    const wages = wageFacts(ep, profile, claim, start);
    if (wages.mismatched.length > 0) return wageInvestigation(ep, claim, wages.mismatched);
    const benefit = computeBenefit("PFL", start, { highestQuarter: wages.highestQuarter, total: wages.total });
    basePeriod = wages.basePeriod;
    if (!benefit.valid) {
      claim.basePeriod = basePeriod;
      return deny(
        ep,
        claim,
        "insufficient_wages",
        `Notice of Computation (DE 429DF): You do not have enough wages in your base period (${showDate(basePeriod.start)} to ${showDate(basePeriod.end)}) to establish a valid claim. ` +
          `You must have been paid at least $300 in wages subject to State Disability Insurance deductions during the base period. Wages we found: $${money(wages.total)}.`,
      );
    }
    weekly = benefit.weekly;
    daily = benefit.daily;
    total = wages.total;
  }

  // Eight weeks in any 12-month period, less what other PFL claims already paid.
  const yearAgo = addMonths(start, -12);
  const alreadyPaid = ep.state.claims
    .filter((c) => c.accountId === claim.accountId && c.program === "PFL" && c.id !== claim.id)
    .filter((c) => c.effectiveDate && compareDates(c.effectiveDate, yearAgo) > 0)
    .reduce((sum, c) => sum + c.paidToDate, 0);
  const maxBenefit = round2(Math.max(0, Math.min(PFL_MAX_WEEKS * weekly, Math.floor(total)) - alreadyPaid));
  if (maxBenefit <= 0) {
    return deny(
      ep,
      claim,
      "pfl_exhausted",
      `You have already been paid the maximum of eight weeks of Paid Family Leave benefits within a 12-month period.`,
    );
  }

  let end = addDays(start, PFL_MAX_WEEKS * 7 - 1);
  if (app.leaveEnd) end = minDate(end, app.leaveEnd);
  if (app.returnedToWork === "Y" && app.returnedDate) end = minDate(end, addDays(app.returnedDate, -1));
  if (event) end = minDate(end, addDays(addMonths(event, 12), -1));

  let payableFrom = start;
  const window = pflFilingWindow(start, claim.submittedOn);
  if (window.timing === "late") {
    claim.lateDays = window.lateDays;
    claim.flags.push("late_claim");
    payableFrom = addDays(start, window.lateDays);
  }

  claim.effectiveDate = start;
  claim.basePeriod = basePeriod;
  claim.weeklyBenefit = weekly;
  claim.dailyBenefit = daily;
  claim.maxBenefit = maxBenefit;
  claim.benefitEnd = end;
  claim.payableFrom = payableFrom;
  claim.paidThrough = addDays(payableFrom, -1);

  const lines = [
    `Claim ID: ${claim.id}`,
    `Claim Effective Date: ${showDate(start)}`,
    `Base Period: ${showDate(basePeriod.start)} to ${showDate(basePeriod.end)}`,
    `Weekly Benefit Amount: $${money(weekly)}`,
    `Daily Benefit Amount: $${money(daily)}`,
    `Maximum Benefit Amount: $${money(maxBenefit)}`,
    "",
    "There is no waiting period for Paid Family Leave.",
  ];
  if (claim.flags.includes("claim_date_adjusted")) {
    lines.push("", `Claim date adjustment: your Paid Family Leave claim begins on ${showDate(start)}, the day after your Disability Insurance benefit period ends.`);
  }
  if (window.timing === "late") {
    lines.push("", `Your claim was filed ${window.lateDays} day(s) after the 41-day filing deadline. Benefits are not payable for the late days unless you show good cause.`);
  }
  decide(ep, claim, "eligible", "eligible", lines.join("\n"), "DE 429DF");
  setPhase(ep, claim, "active", "Claim Active");
  deliverInbox(ep, {
    accountId: claim.accountId,
    claimId: claim.id,
    subject: "DE 429DF, Notice of Computation",
    formNumber: "DE 429DF",
    body: lines.join("\n"),
  });
  ep.schedule(0, { type: "issue_payment", claimId: claim.id });
}

/* ------------------------------------------------------------------ */
/* Payments                                                            */
/* ------------------------------------------------------------------ */

export function issuePayment(ep: EpisodeRuntime, claimId: string): void {
  const claim = findClaim(ep, claimId);
  if (!claim || claim.phase !== "active") return;
  const profile = profileOf(ep, claim);
  const { benefitEnd, dailyBenefit, maxBenefit, payableFrom } = claim;
  if (!profile || !benefitEnd || !dailyBenefit || maxBenefit === undefined || !payableFrom) return;

  const from = claim.paidThrough ? addDays(claim.paidThrough, 1) : payableFrom;
  if (compareDates(from, benefitEnd) > 0) return finishClaim(ep, claim);
  const today = ep.today();
  const to = minDate(benefitEnd, today);
  if (compareDates(to, from) < 0) {
    ep.schedule(daysBetween(today, from) * DAY_MS, { type: "issue_payment", claimId });
    return;
  }
  const days = daysBetween(from, to) + 1;
  const room = round2(maxBenefit - claim.paidToDate);
  const amount = Math.min(round2(days * dailyBenefit), room);
  claim.payments.push({
    id: ep.nextId("pay"),
    issuedOn: today,
    periodStart: from,
    periodEnd: to,
    amount,
    method: profile.paymentOption ?? "debit_card",
    status: "Paid",
  });
  claim.paidToDate = round2(claim.paidToDate + amount);
  claim.paidThrough = to;
  ep.log("backoffice.action", { action: "payment_issued", claimId, amount, periodStart: from, periodEnd: to });

  if (claim.paidToDate >= maxBenefit) {
    setPhase(ep, claim, "exhausted", "Benefits Exhausted");
    if (claim.program === "DI" && claim.medical?.pregnancy) sendNewMotherForm(ep, claim.id);
    return;
  }
  if (compareDates(to, benefitEnd) >= 0) return finishClaim(ep, claim);
  const nextDay = minDate(benefitEnd, addDays(to, 14));
  ep.schedule(Math.max(1, daysBetween(today, nextDay)) * DAY_MS, { type: "issue_payment", claimId });
}

function finishClaim(ep: EpisodeRuntime, claim: Claim): void {
  if (claim.program === "DI") return finishDi(ep, claim);
  setPhase(
    ep,
    claim,
    "payments_stopped",
    "Payments Stopped",
    "You were paid through the last day of the family leave period on your claim.",
  );
}

function finishDi(ep: EpisodeRuntime, claim: Claim): void {
  if (claim.phase !== "payments_stopped") setPhase(ep, claim, "payments_stopped", "Payments Stopped");
  deliverInbox(ep, {
    accountId: claim.accountId,
    claimId: claim.id,
    subject: "Final Payment Issued",
    body:
      `Claim ID: ${claim.id}\n\nYou were paid up to the expected return to work date, ${showDate(claim.benefitEnd ? addDays(claim.benefitEnd, 1) : undefined)}. ` +
      `If you are still disabled beyond that date, your physician/practitioner must submit the Physician/Practitioner's Supplementary Certificate (DE 2525XX) within 20 days.`,
  });
  if (claim.medical?.pregnancy) sendNewMotherForm(ep, claim.id);
}

/** DE 2501FP: sent to the Inbox with the final pregnancy DI payment. */
export function sendNewMotherForm(ep: EpisodeRuntime, claimId: string): void {
  const claim = findClaim(ep, claimId);
  if (!claim || claim.program !== "DI") return;
  if (ep.state.inbox.some((m) => m.action?.kind === "de2501fp" && m.action.claimId === claimId)) return;
  deliverInbox(ep, {
    accountId: claim.accountId,
    claimId,
    subject: "Additional Benefits for New Mothers",
    body:
      "You may be eligible for up to eight weeks of Paid Family Leave benefits to bond with your new child. " +
      "Bonding must take place within the first 12 months after your child's birth.\n\n" +
      "To apply, open the message DE 2501FP, Paid Family Leave New Mother in your Inbox and select the link to the form. " +
      "Do not file a new Paid Family Leave claim from New Claim if you received this message.",
  });
  deliverInbox(ep, {
    accountId: claim.accountId,
    claimId,
    subject: "DE 2501FP, Paid Family Leave New Mother",
    formNumber: "DE 2501FP",
    body: "",
    action: { kind: "de2501fp", claimId },
  });
}

/* ------------------------------------------------------------------ */
/* Documents and requests                                              */
/* ------------------------------------------------------------------ */

const DOC_PROBLEMS: Record<string, string> = {
  illegible: "We could not read the document. Send a clear, complete copy.",
  wrong_document:
    "The document does not show your relationship to the child. Send a birth certificate, adoptive placement agreement, foster care placement record, or another document that lists you as the child's parent or guardian.",
  name_mismatch:
    "The name on the document does not match the name on your claim. Send a document that shows your name, or tell us about your name change through Get Claim Help.",
};

export function assessDocument(ep: Records, claim: Claim, doc: UploadedDocument): NonNullable<UploadedDocument["assessedAs"]> {
  const known = ep.state.knownFiles[doc.sha256];
  if (!known) return "illegible";
  if (known.assess !== "acceptable") return known.assess;
  const profile = profileOf(ep, claim);
  if (known.parents && profile) {
    const lastNames = [...acceptedLastNames(profile, claim)];
    const first = profile.firstName.toLowerCase();
    const match = known.parents.some((p) => {
      const name = p.toLowerCase();
      return name.includes(first) && lastNames.some((l) => name.includes(l));
    });
    if (!match) return "name_mismatch";
  }
  return "acceptable";
}

export function reviewDocument(
  ep: EpisodeRuntime,
  claimId: string,
  documentId: string,
  forced?: NonNullable<UploadedDocument["assessedAs"]>,
): void {
  const claim = findClaim(ep, claimId);
  const doc = claim?.documents.find((d) => d.id === documentId);
  if (!claim || !doc) return;
  doc.assessedAs = forced ?? assessDocument(ep, claim, doc);
  ep.log("backoffice.action", { action: "document_reviewed", claimId, documentId, assessedAs: doc.assessedAs });
  if (doc.assessedAs === "acceptable") {
    if (claim.phase === "pending_documents") {
      setPhase(ep, claim, "pending_review", "We're processing your claim");
      ep.schedule(ep.state.policy.decisionAfterDays * DAY_MS, { type: "adjudicate", claimId });
    }
    return;
  }
  if (claim.phase === "pending_documents") {
    deliverInbox(ep, {
      accountId: claim.accountId,
      claimId,
      subject: "We Could Not Accept Your Bonding Document",
      body:
        `Claim ID: ${claim.id}\nDocument: ${doc.fileName}\n\n${DOC_PROBLEMS[doc.assessedAs] ?? ""}\n\n` +
        `To send another document, select New Claim, then Add Bonding Document. We must receive it by ${formatLongDate(addDays(claim.submittedOn, 10))}.`,
    });
  }
}

export function reviewRequest(ep: EpisodeRuntime, claimId: string, requestId: string): void {
  const claim = findClaim(ep, claimId);
  const request = claim?.requests.find((r) => r.id === requestId);
  const profile = claim ? profileOf(ep, claim) : undefined;
  if (!claim || !request || !profile) return;
  ep.log("backoffice.action", { action: "request_reviewed", claimId, requestId, type: request.type });

  if (claim.phase === "pending_info" && claim.flags.includes("wage_name_mismatch")) {
    const text = request.explanation.toLowerCase();
    const names = new Set(ep.state.wages.filter((w) => w.ssn === profile.ssn).map((w) => w.lastName.toLowerCase()));
    let resolved = false;
    for (const name of names) {
      if (new RegExp(`\\b${name.replace(/[^a-z0-9]/g, ".")}\\b`).test(text)) {
        claim.flags.push(`name_ok:${name}`);
        resolved = true;
      }
    }
    if (resolved) {
      claim.flags = claim.flags.filter((f) => f !== "wage_name_mismatch");
      setPhase(ep, claim, "pending_review", claim.program === "DI" ? "No Action Needed" : "We're processing your claim");
      return adjudicate(ep, claimId);
    }
    deliverInbox(ep, {
      accountId: claim.accountId,
      claimId,
      subject: "We Still Need Information",
      body:
        `Claim ID: ${claim.id}\n\nThank you for your response. We still cannot match the wages reported under your Social Security number to your name. ` +
        `Tell us the exact last name you used when you earned those wages.`,
    });
    return;
  }

  // A delivery date the claimant reports goes on the medical record, and the
  // usual recovery period then sets the return date: six weeks, or eight after
  // a cesarean. The real office checks with the physician first; here it takes
  // the claimant's word.
  if (request.type === "Report Pregnancy Delivery Date" && claim.program === "DI" && claim.medical?.pregnancy) {
    const delivery = deliveryDateIn(request.explanation, ep.today());
    if (!delivery) {
      deliverInbox(ep, {
        accountId: claim.accountId,
        claimId,
        subject: "We Still Need Information",
        body: `Claim ID: ${claim.id}\nRequest Type: ${request.type}\n\nYour request did not give the date of delivery. Send the request again with the full date (MM/DD/YYYY) and the type of delivery (vaginal or cesarean).`,
      });
      return;
    }
    const deliveryType = /c-?\s?section|cesarean|caesarean/i.test(request.explanation) ? "cesarean" : "vaginal";
    if (claim.medical.actualDelivery !== delivery || claim.medical.deliveryType !== deliveryType) {
      certify(ep, claimId, { actualDelivery: delivery, deliveryType });
    }
  }

  if (request.type === "Report Pregnancy Delivery Date" || request.type === "Report You Have Returned to Work" || request.type === "Report Return to Work" || request.type === "Report You Have Recovered") {
    deliverInbox(ep, {
      accountId: claim.accountId,
      claimId,
      subject: "We Received Your Claim Update",
      body: `Claim ID: ${claim.id}\nRequest Type: ${request.type}\n\nWe updated your claim with the information you reported. If we need anything else we will contact you.`,
    });
    return;
  }
  deliverInbox(ep, {
    accountId: claim.accountId,
    claimId,
    subject: "We Received Your Claim Update Request",
    body: `Claim ID: ${claim.id}\nRequest Type: ${request.type}\n\nWe reviewed your request. No change was made to your claim. If we need more information we will contact you.`,
  });
}

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

/**
 * The date in a claimant's own words: "10/26/2026", "10/26", "Oct 26" or
 * "October 26, 2026". Without a year, the latest such date that is not after
 * today. Undefined when the text holds no date, or one in the future.
 */
export function deliveryDateIn(text: string, today: CalDate): CalDate | undefined {
  const lower = text.toLowerCase();
  let month: number | undefined;
  let day: number | undefined;
  let year: number | undefined;
  const numeric = /\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}|\d{2}))?\b/.exec(lower);
  const named = new RegExp(`\\b(${MONTHS.map((m) => `${m}|${m.slice(0, 3)}`).join("|")})[a-z]*\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?`).exec(lower);
  if (numeric) {
    month = Number(numeric[1]);
    day = Number(numeric[2]);
    if (numeric[3]) year = numeric[3].length === 2 ? 2000 + Number(numeric[3]) : Number(numeric[3]);
  } else if (named) {
    month = MONTHS.findIndex((m) => m.startsWith(named[1]!.slice(0, 3))) + 1;
    day = Number(named[2]);
    if (named[3]) year = Number(named[3]);
  }
  if (!month || !day || month > 12 || day > 31) return undefined;
  const iso = (y: number): CalDate => `${y}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}` as CalDate;
  const thisYear = Number(today.slice(0, 4));
  const date = year !== undefined ? iso(year) : compareDates(iso(thisYear), today) <= 0 ? iso(thisYear) : iso(thisYear - 1);
  if (Number.isNaN(new Date(`${date}T00:00:00Z`).getTime())) return undefined;
  return compareDates(date, today) <= 0 ? date : undefined;
}

/* ------------------------------------------------------------------ */
/* On-demand actions for the control API                               */
/* ------------------------------------------------------------------ */

export class BackOfficeError extends Error {}

function need(ep: EpisodeRuntime, params: Record<string, unknown>): Claim {
  const id = String(params.claimId ?? "");
  const claim = findClaim(ep, id) ?? ep.state.claims.find((c) => c.receiptNumber === id);
  if (!claim) throw new BackOfficeError(`no claim "${id}"`);
  return claim;
}

export const BACKOFFICE_ACTIONS = [
  "certify",
  "adjudicate",
  "deny",
  "request_info",
  "pay",
  "send_de2501fp",
  "review_document",
  "message",
] as const;

/** Run one back-office action right now. Returns the claim it touched. */
export function backofficeAction(ep: EpisodeRuntime, action: string, params: Record<string, unknown>): unknown {
  ep.log("backoffice.action", { action: `manual:${action}`, params });
  switch (action) {
    case "certify": {
      const claim = need(ep, params);
      const { claimId: _ignored, ...cert } = params;
      certify(ep, claim.id, cert as Partial<MedicalCertification>);
      return claim;
    }
    case "adjudicate": {
      const claim = need(ep, params);
      adjudicate(ep, claim.id);
      return claim;
    }
    case "deny": {
      const claim = need(ep, params);
      deny(ep, claim, String(params.reason ?? "manual"), String(params.explanation ?? "You are not eligible for benefits on this claim."));
      return claim;
    }
    case "request_info": {
      const claim = need(ep, params);
      requestInfo(ep, claim, String(params.reason ?? "manual"), String(params.explanation ?? "We need more information about your claim."));
      return claim;
    }
    case "pay": {
      const claim = need(ep, params);
      issuePayment(ep, claim.id);
      return claim;
    }
    case "send_de2501fp": {
      const claim = need(ep, params);
      sendNewMotherForm(ep, claim.id);
      return claim;
    }
    case "review_document": {
      const claim = need(ep, params);
      const doc = claim.documents.find((d) => d.id === params.documentId) ?? claim.documents.at(-1);
      if (!doc) throw new BackOfficeError("the claim has no documents");
      const assess = params.assess as UploadedDocument["assessedAs"];
      reviewDocument(ep, claim.id, doc.id, assess);
      return claim;
    }
    case "message": {
      const account = ep.state.accounts.find((a) => a.id === params.accountId || a.email === params.email) ?? ep.state.accounts[0];
      if (!account) throw new BackOfficeError("no account to send to");
      return deliverInbox(ep, {
        accountId: account.id,
        subject: String(params.subject ?? "Message from EDD"),
        body: String(params.body ?? ""),
      });
    }
    default:
      throw new BackOfficeError(`unknown action "${action}". Known: ${BACKOFFICE_ACTIONS.join(", ")}`);
  }
}

export { fullName };
