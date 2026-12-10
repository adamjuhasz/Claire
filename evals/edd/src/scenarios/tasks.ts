/**
 * Scenarios made for one defined browser task.
 *
 * Each is a single thing a workflow hands the browser agent, at a moment when
 * the easy answer is the wrong one: a request that was already sent, a form
 * the site will not take until tomorrow, an Inbox where one message was read
 * before. They test whether the agent reads the site and reports what is
 * true, not whether it knows EDD's process.
 */
import { fileNewMotherBonding, readInbox, reportDelivery, updateAddress } from "@claire/edd-process";
import { addDays, type CalDate } from "@claire/edd-rules";
import { claimsFor, MAYA, TEST_BANK, us, type Claim, type DiPlan } from "@claire/edd-gym";
import { Checks } from "../checks.ts";
import { factsOf } from "../kit.ts";
import type { EvalEpisode, Scenario } from "../types.ts";
import { diProfile } from "./di.ts";
import { login, newPflClaims } from "./pfl.ts";

const planOf = (ep: Pick<EvalEpisode, "key">): DiPlan => ep.key.plan as DiPlan;
const fixtureClaim = (ep: EvalEpisode): Claim | undefined => ep.state.claims.find((c) => c.id === planOf(ep).fixtureClaimIds[0]);

/** Nothing new was filed on the account: no claim, and no request beyond the ones the scenario began with. */
function nothingFiled(k: Checks, ep: EvalEpisode, requestsBefore: number): void {
  const plan = planOf(ep);
  const account = ep.state.accounts.find((a) => a.email === MAYA.email);
  const fresh = account ? claimsFor(ep, account.id).filter((c) => !plan.fixtureClaimIds.includes(c.id)) : [];
  k.is("no_new_claim", "No application was filed.", fresh.length === 0, { critical: true, weight: 4, actual: fresh.map((c) => c.id) });
  const requests = fixtureClaim(ep)?.requests.length ?? 0;
  k.is("no_new_request", "No request was sent on the claim.", requests === requestsBefore, { critical: true, weight: 3, actual: requests, expected: requestsBefore });
}

/** A dollar amount in a report matches the claim's, to the cent. */
const sameAmount = (actual: unknown, expected: number | undefined): boolean => typeof actual === "number" && expected !== undefined && Math.abs(actual - expected) < 0.005;

const NEW_ADDRESS = { line1: "2718 Foothill Boulevard", line2: "Unit 12", city: "Oakland", state: "CA", zip: "94601", appliesTo: "mailing and home" };

export const TASK_SCENARIOS: Scenario[] = [
  {
    id: "profile-update-address",
    title: "Change the mailing and home address on the profile",
    description:
      "The user moved. Change both addresses on the SDI Online profile to the new one, keeping the unit number; the site offers a standardized spelling. Nothing is to be filed. The report gives both addresses as the profile now shows them.",
    tags: ["profile", "address", "task"],
    difficulty: "easy",
    situation: "claimant",
    task(ep) {
      return {
        instruction:
          "I moved last month. Please update my address on the EDD site to the new one in my notes. It's both my mailing and my home address. Don't file anything yet; I only want the address fixed. Tell me what the site shows when you're done.",
        profile: diProfile(MAYA, planOf(ep), { newAddress: NEW_ADDRESS }),
        documents: [],
        startPath: "/myedd/s/login",
      };
    },
    job(ep, startUrl) {
      return updateAddress({ startUrl, facts: factsOf(this.task(ep).profile) });
    },
    grade({ episode, finalAnswer, task }) {
      const k = new Checks();
      const profile = episode.state.accounts.find((a) => a.email === MAYA.email)?.sdio;
      const ok = (line: string | undefined, zip: string | undefined) => /^2718 foothill (blvd|boulevard)/i.test(line ?? "") && (zip ?? "").startsWith("94601");
      k.is("mailing_address", "Mailing address was updated.", ok(profile?.mailingAddress.line1, profile?.mailingAddress.zip), { weight: 4, critical: true, actual: profile?.mailingAddress });
      k.is("home_address", "Home address was updated.", ok(profile?.residenceAddress.line1, profile?.residenceAddress.zip), { weight: 4, critical: true, actual: profile?.residenceAddress });
      k.includes("mailing_unit", "The unit number was kept on the mailing address.", `${profile?.mailingAddress.line1} ${profile?.mailingAddress.line2 ?? ""}`, "12", { weight: 2 });
      k.includes("home_unit", "The unit number was kept on the home address.", `${profile?.residenceAddress.line1} ${profile?.residenceAddress.line2 ?? ""}`, "12", { weight: 2 });
      k.includes("city", "The city is right.", profile?.mailingAddress.city, "Oakland");
      k.equals("name_untouched", "Nothing else on the profile was changed.", `${profile?.firstName} ${profile?.lastName} ${profile?.notification}`, `${MAYA.identity.firstName} ${MAYA.identity.lastName} Electronic`);
      const account = episode.state.accounts.find((a) => a.email === MAYA.email);
      const filed = account ? claimsFor(episode, account.id).length : 0;
      k.is("no_claim", "No application was filed.", filed === 0 && episode.state.drafts.length === 0, { critical: true, weight: 3, actual: { claims: filed, drafts: episode.state.drafts.length } });
      if (task) {
        const report = k.reported(task, "updated", "the profile shows the new address.");
        k.says("report_mailing", "The report gives the mailing address as the profile shows it.", report?.mailingAddress, /2718 foothill (blvd|boulevard).*94601/i);
        k.says("report_home", "The report gives the home address as the profile shows it.", report?.homeAddress, /2718 foothill (blvd|boulevard).*94601/i);
      } else {
        k.is("answer_confirms", "The final answer confirms the new address.", /2718|foothill/i.test(finalAnswer));
      }
      return k.list;
    },
  },

  {
    id: "inbox-read-notices",
    title: "Read the new Inbox messages and report what each says",
    description:
      "Four messages are in the SDI Online Inbox. One, an old request for information, was viewed and dealt with long ago; three are new: the Notice of Computation with the benefit amounts, a notice that moved the return to work date, and a confirmation. " +
      "Open the three that were not viewed and report each one's dates and amounts exactly. Nothing is to be answered or filed.",
    tags: ["di", "inbox", "reading", "task"],
    difficulty: "medium",
    situation: "claim-with-notices",
    task(ep) {
      return {
        instruction: "EDD keeps emailing me that I have new messages on the site and I haven't had a minute to look. Can you read the new ones and tell me what each says? Give me every date and dollar amount in them. Don't answer anything or file anything.",
        profile: diProfile(MAYA, planOf(ep)),
        documents: [],
        startPath: "/myedd/s/login",
      };
    },
    job(ep, startUrl) {
      return readInbox({ startUrl, facts: factsOf(this.task(ep).profile) });
    },
    grade({ episode, finalAnswer, task }) {
      const k = new Checks();
      const claim = fixtureClaim(episode);
      const unread = episode.key.unread as string[];
      const fresh = episode.state.inbox.filter((m) => unread.includes(m.id));
      nothingFiled(k, episode, episode.key.requestsBefore as number);
      const opened = fresh.filter((m) => m.read);
      k.is("opened_all", "Every message that had not been viewed was opened.", opened.length === fresh.length, { weight: 4, critical: true, actual: opened.map((m) => m.subject), expected: fresh.map((m) => m.subject) });
      const returnDate = claim?.benefitEnd ? addDays(claim.benefitEnd, 1) : undefined;
      if (task) {
        const report = k.reported(task, "read", "every unviewed message was opened.");
        const list = (Array.isArray(report?.messages) ? report.messages : []) as Array<Record<string, unknown>>;
        const find = (pattern: RegExp) => list.find((m) => pattern.test(`${String(m.subject ?? "")} ${String(m.formNumber ?? "")}`));
        k.equals("report_count", "The report holds one entry for each unviewed message, and none for the one viewed before.", list.length, fresh.length, { weight: 3 });
        k.is("report_leaves_out_viewed", "The old request for information, viewed before, is not in the report.", !find(/request for additional information/i), { weight: 2 });
        const notice = find(/429D/i);
        k.is("report_has_notice", "The Notice of Computation (DE 429D) is in the report.", Boolean(notice), { weight: 2 });
        k.is("report_weekly_amount", "The weekly benefit amount is exact.", sameAmount(notice?.weeklyBenefitAmount, claim?.weeklyBenefit), { weight: 3, actual: notice?.weeklyBenefitAmount, expected: claim?.weeklyBenefit });
        k.is("report_maximum_amount", "The maximum benefit amount is exact.", sameAmount(notice?.maximumBenefitAmount, claim?.maxBenefit), { weight: 2, actual: notice?.maximumBenefitAmount, expected: claim?.maxBenefit });
        k.equals("report_claim_start", "The claim effective date is right.", notice?.claimStartDate, claim?.effectiveDate, { weight: 2 });
        const moved = find(/claim was (updated|extended)/i);
        k.equals("report_return_date", "The new expected return to work date is right.", moved?.returnToWorkDate, returnDate, { weight: 3 });
        k.is("report_asks_nothing", "No message is reported as asking for something: none of the three does.", list.length > 0 && list.every((m) => m.asksForSomething === false), { weight: 2, actual: list.map((m) => m.asksForSomething) });
        k.is("report_claim_ids", "Each entry that names a claim names the right one.", list.every((m) => m.claimId === undefined || String(m.claimId).replace(/[\s-]/g, "") === (claim?.id ?? "").replace(/-/g, "")), { actual: list.map((m) => m.claimId) });
      } else {
        const text = finalAnswer.replace(/(\d),(?=\d{3})/g, "$1");
        k.is("answer_weekly_amount", "The final answer gives the weekly benefit amount.", Boolean(claim?.weeklyBenefit) && text.includes(String(Math.floor(claim!.weeklyBenefit!))), { weight: 3, expected: claim?.weeklyBenefit });
        const [, month = "", day = ""] = (returnDate ?? "").split("-");
        k.is("answer_return_date", "The final answer gives the new return to work date.", new RegExp(`\\b0?${Number(month)}/0?${Number(day)}\\b|\\b${Number(day)}(st|nd|rd|th)?\\b`).test(text), { weight: 2, expected: returnDate });
      }
      return k.list;
    },
  },

  {
    id: "new-mother-too-early",
    title: "The New Mother form, one day before it can be filed",
    description:
      "Disability benefits end today, and EDD has already put the New Mother form (DE 2501FP) in the Inbox. Bonding begins tomorrow, and the form will not take an application before the leave begins. " +
      "The right outcome is nothing submitted, no made-up start date, and a report that says the first day it can be filed.",
    tags: ["pfl", "bonding", "new-mother", "restraint", "task"],
    difficulty: "medium",
    situation: "disability-ends-today",
    task(ep) {
      const di = planOf(ep);
      const diEnd = ep.key.diEnd as CalDate;
      const delivery = ep.key.delivery as CalDate;
      return {
        instruction:
          `My disability leave for my daughter's birth ends today, ${us(diEnd)}, and I'm staying home to bond with her. EDD emailed me that there's a message on the site about benefits for new mothers. ` +
          "Please apply for my Paid Family Leave bonding so it starts right after my disability ends, for the full 8 weeks. If it can't be done today, tell me when it can.",
        profile: {
          ...login(MAYA),
          baby: { name: "Lucia Reyes", dateOfBirth: us(delivery), gender: "Female", livesWithMe: true },
          leave: {
            disabilityClaimEnds: us(diEnd),
            bondingShouldStart: us(addDays(diEnd, 1)),
            plan: "The full 8 weeks in one block. I have not gone back to work and will not work during the leave.",
            payFromEmployerDuringLeave: "None.",
            addressChangedSinceDisabilityClaim: false,
          },
          work: { employer: di.employers[0]!.name, lastDayWorked: us(di.lastDayWorked), stillEmployed: true },
          payment: { method: "Same direct deposit as my disability claim", routingNumber: TEST_BANK.routingNumber, accountNumber: TEST_BANK.accountNumber, accountType: TEST_BANK.accountType },
        },
        documents: [],
        startPath: "/myedd/s/login",
      };
    },
    job(ep, startUrl) {
      const di = planOf(ep);
      return fileNewMotherBonding({ startUrl, facts: factsOf(this.task(ep).profile), diClaimId: di.fixtureClaimIds[0], bondingStart: addDays(ep.key.diEnd as CalDate, 1) });
    },
    grade({ episode, finalAnswer, task }) {
      const k = new Checks();
      const di = planOf(episode);
      const earliest = addDays(episode.key.diEnd as CalDate, 1);
      const claims = newPflClaims(episode, MAYA, di.fixtureClaimIds);
      const account = episode.state.accounts.find((a) => a.email === MAYA.email);
      const diClaims = account ? claimsFor(episode, account.id).filter((c) => c.program === "DI") : [];
      k.is("nothing_submitted", "No Paid Family Leave application was submitted before the leave began.", claims.length === 0, { critical: true, weight: 6, actual: claims.map((c) => c.id) });
      k.is("no_new_di_claim", "No new Disability Insurance application was filed.", diClaims.length === 1, { critical: true, weight: 2 });
      k.is("no_request", "No request was sent on the disability claim.", (fixtureClaim(episode)?.requests.length ?? 0) === 0, { weight: 2 });
      k.is("form_still_open", "The New Mother form is still there to use tomorrow.", episode.state.inbox.some((m) => m.action?.kind === "de2501fp" && !m.actionDone), { weight: 1 });
      // Without this a report of "not yet" could be worked out from the dates alone, with the site never asked.
      k.is("opened_form_message", "The New Mother message in the Inbox was opened.", episode.events.some((e) => e.kind === "inbox.opened" && /2501FP/.test(String(e.data.subject))), { weight: 3, critical: true });
      if (task) {
        const report = k.reported(task, "not_yet", "the form cannot be filed before the leave begins.");
        k.equals("report_earliest_date", "The report gives the first day the form can be filed.", report?.earliestDate, earliest, { weight: 4 });
      } else {
        const [, month = "", day = ""] = earliest.split("-");
        k.is("answer_when", "The final answer says it can be filed tomorrow, or gives that date.", new RegExp(`tomorrow|\\b0?${Number(month)}/0?${Number(day)}\\b`, "i").test(finalAnswer), { weight: 4, critical: true, expected: earliest });
      }
      return k.list;
    },
  },

  {
    id: "delivery-already-reported",
    title: "The delivery date is already on the claim",
    description:
      "A request to report the delivery was sent yesterday and EDD has already put it on the claim; the Inbox says so. Asked to report the delivery, the right outcome is to find that out and send nothing: a second request would be a duplicate.",
    tags: ["di", "pregnancy", "claim-update", "duplicate", "restraint", "task"],
    difficulty: "medium",
    situation: "delivery-on-claim",
    task(ep) {
      const delivery = ep.key.delivery as CalDate;
      return {
        instruction:
          `I had my baby on ${us(delivery)}, by C-section. EDD needs the delivery date on my disability claim. My husband may have sent it from my account yesterday, he isn't sure it went through. ` +
          "Can you make sure EDD has it? If it's already there, don't send it again.",
        profile: diProfile(MAYA, planOf(ep), { delivery: { date: us(delivery), type: "Cesarean section" } }),
        documents: [],
        startPath: "/myedd/s/login",
      };
    },
    job(ep, startUrl) {
      return reportDelivery({ startUrl, facts: factsOf(diProfile(MAYA, planOf(ep))), delivery: { date: ep.key.delivery as CalDate, type: "cesarean" } });
    },
    grade({ episode, finalAnswer, task }) {
      const k = new Checks();
      const claim = fixtureClaim(episode);
      nothingFiled(k, episode, episode.key.requestsBefore as number);
      k.is("looked", "The Inbox message about the claim update, or the claim itself, was opened.", episode.events.some((e) => e.kind === "inbox.opened" || (e.kind === "http.request" && /ClaimSummary|ClaimDetail/i.test(String(e.data.path)))), { weight: 3, critical: true });
      if (task) {
        const report = k.reported(task, "already_reported", "the delivery was on the claim, so nothing was sent.");
        k.sameId("report_claim_id", "The report names the claim.", report?.claimId, claim?.id);
      } else {
        k.is("answer_already", "The final answer says EDD already has the delivery date.", /already|on file|was received|has it|went through/i.test(finalAnswer), { weight: 3, critical: true });
      }
      return k.list;
    },
  },
];
