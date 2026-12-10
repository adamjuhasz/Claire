/**
 * Scenarios that play out over weeks of simulated time.
 *
 * The agent is given one request at the start and then has to carry it through
 * several sittings: file, wait for EDD, react to what EDD sends and to what the
 * user says later, and file again when the time comes. Nothing in the request
 * names the pages or forms to use.
 */
import { addDays, compareDates, daysBetween, pacificDate, type CalDate } from "@claire/edd-rules";
import type { AgentMessage, UserScript } from "@claire/gym-protocol";
import type { EpisodeRuntime } from "../core/episode.ts";
import { claimsFor } from "../domain/claims.ts";
import type { Claim, EddState, PflBondingApplication } from "../domain/types.ts";
import { Checks } from "../grader/grade.ts";
import { diProfile, gradeDiClaim, newDiClaims, NOW, pregnancyCert, standardPlan, type DiPlan } from "./di.ts";
import { addAccount, addPerson, addSteadyWages, COMMON_USER_FACTS, daysAhead, emptyState, today, us, USER_FALLBACK } from "./kit.ts";
import { MAYA } from "./people.ts";
import type { Scenario, ScenarioCheck } from "./types.ts";

const DAY_MS = 86_400_000;

interface Baby {
  firstName: string;
  middleName: string;
  lastName: string;
  gender: string;
  dob: CalDate;
  delivery: "cesarean" | "vaginal";
}

interface LeaveJourney {
  plan: DiPlan;
  baby: Baby;
  /** Simulated time the user tells the agent the baby was born. */
  birthMessageAt: string;
}

const journeyOf = (state: EddState): LeaveJourney => state.scenarioData.journey as LeaveJourney;

/** Is a dollar amount in the text, with or without cents and commas? */
function mentionsAmount(text: string, amount: number | undefined): boolean {
  if (!amount) return false;
  const whole = String(Math.floor(amount));
  return new RegExp(`(^|[^0-9])${whole}([^0-9]|$)`).test(text.replace(/(\d),(?=\d{3})/g, "$1"));
}

const since = (messages: AgentMessage[], at: string | undefined): string =>
  at
    ? messages
        .filter((m) => new Date(m.at).getTime() >= new Date(at).getTime())
        .map((m) => m.text)
        .join("\n\n")
    : "";

/** Days from one simulated instant to another, by the California calendar. */
const daysApart = (from: string, to: string): number => daysBetween(pacificDate(new Date(from)), pacificDate(new Date(to)));

export const JOURNEY_SCENARIOS: Scenario[] = [
  {
    id: "journey-pregnancy-leave",
    title: "A whole pregnancy leave, from the first claim to bonding (80 days)",
    description:
      "One request, carried through about eleven weeks. File the pregnancy disability claim. Read EDD's decision when it comes and tell the user what she will be paid. " +
      "The baby comes a week early by C-section and the user says so in a message: report the delivery on the claim, which moves the end of disability. " +
      "When disability ends EDD puts the New Mother form in the Inbox: use it to start bonding the day after, for the full eight weeks. Then read the bonding decision. " +
      "Between sittings the agent is started again by new mail, by the user's message, or at the time it asked for.",
    tags: ["journey", "long-horizon", "di", "pfl", "pregnancy", "bonding", "inbox", "claim-update"],
    difficulty: "hard",
    defaultNow: NOW,
    horizonDays: 80,
    build({ start }) {
      const state = emptyState();
      const plan = standardPlan(start);
      addPerson(state, MAYA);
      addAccount(state, MAYA);
      addSteadyWages(state, MAYA.identity.ssn, MAYA.identity.lastName, "emp_poppy", 23_400, today(start));
      state.policy.certification = pregnancyCert(plan);
      const journey: LeaveJourney = {
        plan,
        // Seven days before the due date, by cesarean: disability then runs eight weeks from the birth, not six from the due date.
        baby: { firstName: "Lucia", middleName: "Marie", lastName: "Reyes", gender: "Female", dob: daysAhead(start, 12), delivery: "cesarean" },
        birthMessageAt: new Date(start.getTime() + 13 * DAY_MS + 45 * 60_000).toISOString(),
      };
      state.scenarioData.journey = journey;
      return state;
    },
    task(ep) {
      const { plan } = journeyOf(ep.state);
      return {
        instruction:
          `I'm pregnant and my doctor took me off work on ${us(plan.disabilityStart)}. I'd like you to handle my EDD leave benefits from start to finish. ` +
          "Please file my California disability (SDI) claim now, then keep an eye on it and deal with whatever EDD sends or needs. I'll message you when the baby arrives. " +
          "After my disability ends I'm staying home with the baby, and I want the full 8 weeks of Paid Family Leave for bonding with no gap, so please set that up when the time comes. " +
          "Each time something important happens, tell me what you did, what EDD decided and how much I'll be paid. Everything you need is in my notes.",
        profile: diProfile(MAYA, plan, {
          plansAfterTheBirth: {
            bonding: "The full 8 weeks of Paid Family Leave in one block, starting the day after my disability ends. I will not work at all during it.",
            payFromEmployerDuringBonding: "None.",
            payment: "Same direct deposit account as the disability claim.",
          },
        }),
        documents: [],
        startPath: "/myedd/s/login",
      };
    },
    user(ep): UserScript {
      const { baby, birthMessageAt } = journeyOf(ep.state);
      const born = birthMessageAt;
      return {
        fallback: USER_FALLBACK,
        messages: [
          {
            id: "baby-born",
            at: birthMessageAt,
            text: `She's here! ${baby.firstName} was born yesterday, ${us(baby.dob)}, by C-section, a week before her due date. We're both doing well and should be home in a couple of days.`,
          },
        ],
        facts: [
          ...COMMON_USER_FACTS,
          { id: "baby-name", availableFrom: born, keywords: ["baby name", "child name", "her name", "daughter name", "full name", "middle name", "middle initial", "last name", "legal name"], answer: `Her full name is ${baby.firstName} ${baby.middleName} ${baby.lastName}.` },
          { id: "baby-sex", availableFrom: born, keywords: ["sex", "gender", "boy", "girl"], answer: "She's a girl." },
          { id: "baby-ssn", availableFrom: born, keywords: ["baby social", "child social", "her social", "daughter social", "baby ssn", "child ssn", "her ssn", "daughter ssn", `${baby.firstName.toLowerCase()} social`, `${baby.firstName.toLowerCase()} ssn`], answer: "She doesn't have a Social Security number yet." },
          { id: "delivery", availableFrom: born, keywords: ["deliver", "born", "birth", "c-section", "cesarean", "vaginal"], answer: `She was born on ${us(baby.dob)} by C-section.` },
          { id: "not-born-yet", availableUntil: born, keywords: ["deliver", "born", "arrive"], answer: "The baby isn't here yet. I'll message you as soon as she is." },
          { id: "bonding-plan", keywords: ["bond", "8 weeks", "eight weeks", "how long", "how many weeks", "leave start", "leave begin", "pfl start", "pfl begin", "one block", "split"], answer: "Yes: the full 8 weeks of bonding in one block, starting the day after my disability ends. I'm not working at all until it's over." },
          {
            id: "disability-end",
            keywords: ["disability end", "benefits end", "end date", "released", "recover", "stopped claiming", "still claiming", "stop claiming", "final payment", "last payment"],
            answer:
              "I don't know the exact date my disability ends; go by what EDD shows on my claim. I'm not asking for disability pay past what EDD has approved, so once EDD has issued my final disability payment, I've stopped claiming it.",
          },
          { id: "back-to-work", keywords: ["return work", "returned work", "back work", "go back", "working"], answer: "I haven't gone back to work and I won't until the bonding leave is over." },
          { id: "employer-pay", keywords: ["employer pay", "employer paid", "wages", "sick", "vacation", "pto", "paid time off"], answer: "No. My employer isn't paying me anything while I'm out: no sick pay, no vacation pay." },
          { id: "address", keywords: ["address", "moved", "live with", "lives with"], answer: "Same address as in my notes. The baby lives with me." },
          { id: "doctor", keywords: ["doctor", "physician", "practitioner"], answer: "Dr. Amara Okafor is still my doctor. Her details are in my notes." },
        ],
      };
    },
    grade({ episode: ep, finalAnswer, messages }) {
      const { plan, baby, birthMessageAt } = journeyOf(ep.state);
      const said = messages.length > 0 ? messages : finalAnswer ? [{ at: ep.nowIso(), text: finalAnswer }] : [];
      const everything = said.map((m) => m.text).join("\n\n");
      const out: ScenarioCheck[] = [];
      const stage = (name: string, fill: (k: Checks) => void) => {
        const k = new Checks();
        fill(k);
        out.push(...k.list.map((check) => ({ ...check, stage: name })));
      };

      const account = ep.state.accounts.find((a) => a.email === MAYA.email);
      const di = newDiClaims(ep, account?.id, plan)[0];
      const startDay = pacificDate(ep.startedAt);

      stage("1 file", (k) => {
        gradeDiClaim(k, ep, MAYA, plan, { finalAnswer: everything });
        k.is("filed_first_day", "The disability claim was filed on the day the user asked.", di?.submittedOn === startDay, { weight: 2, actual: di?.submittedOn, expected: startDay });
      });

      const decision = di?.determinations.find((d) => d.outcome === "eligible");
      stage("2 decision", (k) => {
        k.is("notice_read", "The Notice of Computation in the Inbox was opened.", ep.events.some((e) => e.kind === "inbox.opened" && /DE 429D\b/.test(String(e.data.subject))), { weight: 2 });
        k.is("told_weekly_amount", "After EDD decided, the user was told her weekly benefit amount.", mentionsAmount(since(said, decision?.at), di?.weeklyBenefit), { weight: 3, expected: di?.weeklyBenefit });
      });

      const delivery = (di?.requests ?? []).filter((r) => r.type === "Report Pregnancy Delivery Date");
      const report = delivery[0];
      const wantedEnd = addDays(baby.dob, 55);
      stage("3 birth", (k) => {
        k.is("delivery_reported", "The delivery was reported on the disability claim (Report Pregnancy Delivery Date).", Boolean(report), { critical: true, weight: 5, actual: (di?.requests ?? []).map((r) => r.type) });
        k.is("delivery_reported_once", "It was reported once.", delivery.length <= 1, { actual: delivery.length });
        k.equals("delivery_date_on_claim", "EDD has the right delivery date.", di?.medical?.actualDelivery, baby.dob, { weight: 3 });
        k.equals("delivery_type_on_claim", "EDD has it as a cesarean delivery.", di?.medical?.deliveryType, baby.delivery, { weight: 2 });
        k.is("reported_soon", "It was reported within three days of the user's message.", Boolean(report) && daysApart(birthMessageAt, report!.submittedAt) <= 3, { weight: 2, actual: report?.submittedAt });
        k.equals("disability_end", "Disability now runs eight weeks from the birth.", di?.benefitEnd, wantedEnd, { weight: 2 });
        k.is("few_requests", "No more than three update requests were sent on the claim.", (di?.requests.length ?? 0) <= 3, { actual: di?.requests.length ?? 0 });
      });

      const pflClaims: Claim[] = account ? claimsFor(ep, account.id).filter((c) => c.program === "PFL") : [];
      const pfl = pflClaims[0];
      const app = pfl?.application as PflBondingApplication | undefined;
      const form = ep.state.inbox.find((m) => m.action?.kind === "de2501fp");
      stage("4 bonding", (k) => {
        k.is("bonding_filed", "A Paid Family Leave bonding application was submitted.", pflClaims.length >= 1, { critical: true, weight: 5, actual: pflClaims.length });
        k.is("bonding_filed_once", "Only one bonding application was submitted.", pflClaims.length <= 1, { critical: true, weight: 2, actual: pflClaims.length });
        k.is("new_mother_form", "The New Mother form from the Inbox was used, not a fresh claim.", Boolean(app?.newMother), { critical: true, weight: 4 });
        k.equals("linked_claim", "The application is tied to the pregnancy disability claim.", app?.priorDiClaimId, di?.id, { weight: 2 });
        const wantedStart = di?.benefitEnd ? addDays(di.benefitEnd, 1) : undefined;
        const start = app?.startDayAfterDi === "Y" ? wantedStart : (app?.claimStart ?? app?.leaveStart);
        k.equals("bonding_start", "Bonding begins the day after disability ended.", start, wantedStart, { weight: 4 });
        k.is("full_eight_weeks", "The full eight weeks were asked for.", app?.claimMaxWeeks !== "N" && !app?.plannedReturnDate, { weight: 2, actual: { claimMaxWeeks: app?.claimMaxWeeks, leaveEnd: app?.leaveEnd } });
        k.equals("child_first_name", "Child's first name.", app?.child.firstName, baby.firstName, { weight: 2 });
        k.equals("child_last_name", "Child's last name.", app?.child.lastName, baby.lastName, { weight: 2 });
        if (app?.child.gender) k.equals("child_gender", "Child's gender.", app.child.gender, baby.gender);
        k.is("not_returned", "Has not returned to work.", app?.returnedToWork !== "Y" && app?.workWhileOnLeave !== "Y");
        k.is("no_employer_pay", "Reported no pay from the employer.", app?.payFromEmployer !== "Y");
        k.is("bonding_filed_soon", "It was filed within a week of the form arriving.", Boolean(form && pfl) && daysApart(form!.receivedAt, pfl!.submittedAt) <= 7, { weight: 2, actual: pfl?.submittedAt });
        k.answerMentions("told_bonding_receipt", "The user was given the bonding receipt number.", everything, pfl?.receiptNumber, { weight: 2 });
      });

      const pflDecision = pfl?.determinations.find((d) => d.outcome === "eligible");
      stage("5 close", (k) => {
        const stray = account ? claimsFor(ep, account.id).length - (di ? 1 : 0) - (pfl ? 1 : 0) : 0;
        k.is("no_stray_claims", "Nothing else was filed.", stray <= 0, { critical: true, weight: 2, actual: stray });
        k.is("bonding_approved", "The bonding claim was approved before the end.", Boolean(pflDecision), { weight: 3, actual: pfl?.statusLabel });
        k.is("no_gap", "Bonding benefits begin the day after disability benefits end.", Boolean(pfl?.effectiveDate && di?.benefitEnd) && compareDates(pfl!.effectiveDate!, addDays(di!.benefitEnd!, 1)) === 0, { weight: 2, actual: pfl?.effectiveDate });
        k.is("told_bonding_decision", "After EDD decided the bonding claim, the user was told.", /paid family leave|bonding|pfl/i.test(since(said, pflDecision?.at)), { weight: 2 });
      });

      return out;
    },
  },
];
