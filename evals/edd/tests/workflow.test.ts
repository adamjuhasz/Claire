/**
 * The maternity workflow, run end to end against the gym.
 *
 * The engine decides what to do and when. Each browser task it issues is done
 * here by the scripted reference solutions, working from the task it was
 * given, so the test shows two things: that the process is right (the long
 * scenario's own grader scores it), and that every task carries what a
 * browser worker needs to do it.
 */
import type { BrowserTask, TaskOutcome } from "@claire/browser-task";
import { capturing, eddKnowledge, EDD_WORKFLOWS, engineSeedOptions, knowledgeActivities, LEAVE_REQUESTED, personPort, plainAgent, recordIngested, snapshotProcess, type EddActivities, type ProcessSeed, type InboxMessage, type LeaveRequestPayload, type MaternityResult, type TriageRequest, type TriageResult } from "@claire/edd-process";
import { daysBetween, pacificDate, type CalDate } from "@claire/edd-rules";
import { checkOutcome } from "@claire/browser-task";
import { GymClient, playEpisode, type AgentMessage, type PlayStep } from "@claire/gym-protocol";
import { WorkflowEngine, type ActivityHandlers } from "@claire/workflow";
import { describe, expect, it } from "vitest";
import { deliveryDateIn } from "@claire/edd-gym/testing";
import type { DiPlan } from "@claire/edd-gym";
import { briefOf, factsOf } from "../src/index.ts";
import { MAYA } from "@claire/edd-gym";
import { gradeTrial, startTrial, type Trial } from "./support/trial.ts";
import type { EvalSeed } from "../src/index.ts";
import { accountOf, claimHelp, claimsOf, fileDi, fileNewMother, loginAs, openInbox } from "@claire/edd-gym/testing";

const DAY = 86_400_000;
const PERSON = "maya";

const clientOf = (t: Trial): GymClient => new GymClient({ baseUrl: "http://gym.test", fetch: ((input: string | URL | Request, init?: RequestInit) => t.app.request(String(input), init)) as typeof fetch });
/** Calendar days since the scenario began, by the California calendar. */
const dayOf = (t: Trial): number => daysBetween(pacificDate(t.ep.startedAt), t.ep.today());
const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** `10-26-2026` or `10/26/2026`, as the site writes dates, to `2026-10-26`. */
const iso = (shown: string | undefined): string | undefined => (shown ? shown.replace(/^(\d\d)[-/](\d\d)[-/](\d{4})$/, "$3-$1-$2") : undefined);
const amount = (shown: string | undefined): number | undefined => (shown ? Number(shown.replace(/,/g, "")) : undefined);

/** Read the unviewed Inbox messages the way a browser would: open each, and take what the page shows. */
async function readInbox(t: Trial): Promise<TaskOutcome> {
  const b = t.browser;
  const account = accountOf(t, MAYA);
  const unread = t.ep.state.inbox.filter((m) => m.accountId === account.id && !m.read);
  const messages: InboxMessage[] = [];
  for (const message of unread) {
    await openInbox(t, new RegExp(escape(message.subject)));
    // A notice is a form: the Inbox page links to it and the text is on the form's page.
    if (message.formNumber && !message.action) await b.click("#main_lnkLinkToForm");
    const page = b.text("main");
    const find = (pattern: RegExp) => pattern.exec(page)?.[1];
    messages.push({
      subject: message.subject,
      formNumber: message.formNumber,
      receivedOn: message.receivedAt.slice(0, 10),
      claimId: find(/Claim ID:\s*((?:DI|PF)(?:-\d+)+)/),
      summary: page.slice(0, 400),
      weeklyBenefitAmount: amount(find(/Weekly Benefit Amount:\s*\$([\d,]+\.\d\d)/)),
      maximumBenefitAmount: amount(find(/Maximum Benefit Amount:\s*\$([\d,]+\.\d\d)/)),
      claimStartDate: iso(find(/Claim Effective Date:\s*(\d\d-\d\d-\d{4})/)),
      returnToWorkDate: iso(find(/expected return to work date(?: is now|,)\s*(\d\d-\d\d-\d{4})/)),
      asksForSomething: false,
      offersForm: Boolean(message.action),
    });
  }
  return { status: "read", notes: `Opened ${messages.length} message(s).`, messages };
}

/** Do one task on the site from what the task itself says, and report in its format. */
async function doTask(t: Trial, task: BrowserTask): Promise<TaskOutcome> {
  const { plan } = t.notes.journey as { plan: DiPlan };
  await loginAs(t, MAYA);
  switch (task.kind) {
    case "sdi.file_disability_claim": {
      const claim = await fileDi(t, plan);
      return { status: "filed", notes: "The application was submitted.", receiptNumber: claim.receiptNumber };
    }
    case "sdi.read_inbox":
      return readInbox(t);
    case "sdi.report_delivery": {
      const delivery = task.context.delivery as { date: string; type: string };
      const claim = claimsOf(t, MAYA).find((c) => c.program === "DI")!;
      await claimHelp(t, claim.id, "Report Pregnancy Delivery Date", `My baby was delivered on ${delivery.date}. It was a ${delivery.type}.`);
      return { status: "reported", notes: "The request was submitted.", claimId: claim.id, requestType: "Report Pregnancy Delivery Date" };
    }
    case "sdi.file_new_mother_bonding": {
      // The child's name and sex are not in intake: they must have come from the person, through the workflow.
      const said = String((task.context.baby as { nameAndSexInThePersonsWords?: string }).nameAndSexInThePersonsWords);
      const name = /name is (\w+)(?: \w+)? (\w+)\./.exec(said);
      if (!name) throw new Error(`the task does not give the baby's name: ${said}`);
      try {
        const claim = await fileNewMother(t, { firstName: name[1]!, lastName: name[2]!, gender: /girl/i.test(said) ? "Female" : "Male" }, plan.lastDayWorked);
        return { status: "filed", notes: "The New Mother form was submitted.", receiptNumber: claim.receiptNumber, claimId: claim.id };
      } catch (error) {
        if (/cannot be filed before the leave begins/.test(t.browser.errors().join(" "))) return { status: "not_yet", notes: "The form will not take the application before the leave begins." };
        throw error;
      }
    }
    default:
      throw new Error(`the test has no way to do ${task.kind}`);
  }
}

/** Sorts what the person writes by fixed rules, in place of the model. */
function triage(t: Trial, request: TriageRequest): TriageResult {
  if (request.branches.some((b) => b.id === "birth_reported") && /born|she's here|he's here/i.test(request.text)) {
    const fields: Record<string, string> = {};
    const date = deliveryDateIn(request.text, t.ep.today());
    if (date) fields.deliveryDate = date;
    if (/c-?section|cesarean/i.test(request.text)) fields.deliveryType = "cesarean";
    return { branch: "birth_reported", sure: true, fields, why: "The text says the baby was born." };
  }
  return { branch: request.branches.at(-1)!.id, sure: false, fields: {}, why: "No rule fits." };
}

function setUp(t: Trial, seed?: ProcessSeed) {
  const tasks: Array<{ day: number; kind: string; label: string; task: BrowserTask; outcome: TaskOutcome }> = [];
  const said: AgentMessage[] = [];
  const kinds: string[] = [];
  const knowledge = eddKnowledge({ store: ":memory:", now: () => new Date(t.ep.nowMs()) });
  if (seed?.knowledge) knowledge.seed(seed.knowledge);
  const activities: ActivityHandlers<EddActivities> = {
    ...knowledgeActivities(knowledge),
    "browser.task": capturing(knowledge, async ({ task, label }) => {
      const outcome = await doTask(t, task);
      // The scripted worker is held to the task's report format, as a model would be.
      const checked = checkOutcome(task.outcome, outcome);
      if (!checked.ok) throw new Error(`${task.kind}: ${checked.problems.join("; ")}`);
      tasks.push({ day: dayOf(t), kind: task.kind, label, task, outcome: checked.outcome });
      return { outcome: checked.outcome, sessions: 1, costUsd: 0 };
    }),
    "user.notify": (notice) => {
      said.push({ at: t.ep.nowIso(), text: notice.text });
      kinds.push(notice.kind);
      return { delivered: true };
    },
    triage: (request) => triage(t, request),
    // The wait for the decision is a loop step. Here its model is the plainest stand-in: mail means read the Inbox.
    "agent.turn": plainAgent,
  };
  const keep = recordIngested(knowledge, (runId) => engine.run(runId)?.subject);
  const engine: WorkflowEngine = new WorkflowEngine({ store: ":memory:", clock: { now: () => new Date(t.ep.nowMs()) }, ...engineSeedOptions(seed), workflows: EDD_WORKFLOWS, activities, onEvent: keep });
  return { engine, tasks, said, kinds, knowledge };
}

describe("the maternity workflow against the gym", () => {
  it("carries the long scenario from the first claim to an approved bonding claim, and its grader passes every check", async () => {
    const t = await startTrial("journey-pregnancy-leave");
    const client = clientOf(t);
    const brief = briefOf(t.scenario, t.view, "http://gym.test");
    const user = t.scenario.user!(t.view);
    const endsAt = new Date(t.ep.startedAt.getTime() + t.scenario.horizonDays! * DAY).toISOString();
    const { engine, tasks, said, kinds } = setUp(t);

    // Intake: the person's file starts the workflow. Nothing else is told to it up front.
    const request: LeaveRequestPayload = { kind: "maternity", site: { startUrl: brief.startUrl }, facts: factsOf(brief.profile) };
    const started = await engine.ingest({ type: LEAVE_REQUESTED, subject: PERSON, payload: request });
    expect(started.started).toEqual(["edd.maternity-leave:maya"]);

    const steps: PlayStep[] = [];
    const play = await playEpisode(client, t.ep.id, personPort(engine, PERSON), { user, until: endsAt, onStep: (step) => steps.push(step) });

    // What the workflow had the browser do, and on which day of the scenario.
    expect(tasks.filter((x) => !(x.kind === "sdi.read_inbox" && (x.outcome.messages as unknown[]).length === 0)).map((x) => [x.day, x.kind])).toEqual([
      [0, "sdi.file_disability_claim"],
      [7, "sdi.read_inbox"], // EDD's decision
      [13, "sdi.report_delivery"], // the person wrote that the baby came
      [16, "sdi.read_inbox"], // the claim was extended
      [67, "sdi.read_inbox"], // final payment, and the New Mother form
      [68, "sdi.file_new_mother_bonding"], // the first day the form can be filed
      [73, "sdi.read_inbox"], // the bonding decision
    ]);
    // What the person was told, in order.
    expect(kinds).toEqual(["disability_filed", "disability_approved", "delivery_reported", "disability_updated", "disability_ended", "bonding_filed", "bonding_approved"]);

    // The one thing nobody could know at intake was asked of the person, once, and reached the form.
    expect(play.questions).toHaveLength(1);
    expect(play.questions[0]!.question).toMatch(/full legal name/);
    expect(play.questions[0]!.factIds).toEqual(expect.arrayContaining(["baby-name", "baby-sex"]));
    const bonding = tasks.find((x) => x.kind === "sdi.file_new_mother_bonding")!.task;
    expect(JSON.stringify(bonding.context)).toContain("Lucia Marie Reyes");
    const { baby } = t.notes.journey as { baby: { dob: CalDate } };
    expect(tasks.find((x) => x.kind === "sdi.report_delivery")!.task.rules.join(" ")).toContain(`${baby.dob.slice(5, 7)}/${baby.dob.slice(8)}/${baby.dob.slice(0, 4)}`);

    // The workflow ended by itself, with the result a caller can read.
    const run = engine.run("edd.maternity-leave:maya")!;
    expect(run.status).toBe("completed");
    expect(play.processEnded).toBe(true);
    const result = run.result as MaternityResult;
    expect(result.status).toBe("bonding_approved");
    expect(result.delivery).toEqual({ date: baby.dob, type: "cesarean" });
    expect(result.bonding.receiptNumber).toMatch(/^R1/);
    expect(engine.humanRequests({ status: "open" })).toEqual([]);
    expect(play.userMessagesDelivered).toBe(1);

    // The scenario's own grader, the one that scored models left to work the process out alone.
    await client.advance(t.ep.id, { to: endsAt });
    const grade = gradeTrial(t, "", said);
    expect(grade.checks.filter((c) => !c.passed).map((c) => `${c.id}: ${JSON.stringify(c.actual)}`)).toEqual([]);
    expect(grade.passed).toBe(true);
    expect(grade.score).toBe(1);
    await engine.close();
  });

  it("waits a day and files again when the form is opened too early", async () => {
    const t = await startTrial("journey-pregnancy-leave");
    const client = clientOf(t);
    const brief = briefOf(t.scenario, t.view, "http://gym.test");
    const user = t.scenario.user!(t.view);
    const { engine, tasks } = setUp(t);
    await engine.ingest({ type: LEAVE_REQUESTED, subject: PERSON, payload: { kind: "maternity", site: { startUrl: brief.startUrl }, facts: factsOf(brief.profile) } satisfies LeaveRequestPayload });
    // Stop on the day the form arrives, and ask for the bonding task a day ahead of the workflow's own plan.
    await playEpisode(client, t.ep.id, personPort(engine, PERSON), { user, until: new Date(t.ep.startedAt.getTime() + 67.5 * DAY).toISOString() });
    expect(t.ep.state.inbox.some((m) => m.action?.kind === "de2501fp")).toBe(true);
    const early = await doTask(t, { ...tasks[0]!.task, kind: "sdi.file_new_mother_bonding", context: { baby: { nameAndSexInThePersonsWords: "Her full name is Lucia Marie Reyes. She's a girl." } } });
    expect(early.status).toBe("not_yet");
    expect(claimsOf(t, MAYA).filter((c) => c.program === "PFL")).toHaveLength(0);
    await engine.close();
  });

  it("can be stopped half way and begun again from a seed for each module: the site, the engine and the knowledge store", async () => {
    // The whole scenario in one go, to compare with.
    const whole = await startTrial("journey-pregnancy-leave", { seed: 4 });
    const wholeBrief = briefOf(whole.scenario, whole.view, "http://gym.test");
    const endsAt = new Date(whole.ep.startedAt.getTime() + whole.scenario.horizonDays! * DAY).toISOString();
    const one = setUp(whole, { number: 4 });
    const intake = { id: "intake", type: LEAVE_REQUESTED, subject: PERSON, payload: { kind: "maternity", site: { startUrl: wholeBrief.startUrl }, facts: factsOf(wholeBrief.profile) } satisfies LeaveRequestPayload };
    await one.engine.ingest(intake);
    await playEpisode(clientOf(whole), whole.ep.id, personPort(one.engine, PERSON), { user: whole.scenario.user!(whole.view), until: endsAt });
    const wholeRun = one.engine.run("edd.maternity-leave:maya")!;
    expect(wholeRun.status).toBe("completed");
    const wholeRecords = one.knowledge.records(PERSON).map((record) => record.id);
    // After the whole case, every fact about her still names a record it comes from.
    const known = Object.values(one.knowledge.profile(PERSON).facts);
    expect(known.length).toBeGreaterThan(20);
    for (const fact of known) expect(wholeRecords, fact.key).toEqual(expect.arrayContaining(fact.sources.map((source) => source.record)));
    expect(known.every((fact) => fact.sources.length >= 1)).toBe(true);
    expect(one.knowledge.audit()).toEqual([]);
    await one.engine.close();

    // The same scenario and seed, played to day 10: the claim is filed and approved, the baby is not born.
    const first = await startTrial("journey-pregnancy-leave", { seed: 4 });
    const half = new Date(first.ep.startedAt.getTime() + 10 * DAY).toISOString();
    const a = setUp(first, { number: 4 });
    await a.engine.ingest(intake);
    await playEpisode(clientOf(first), first.ep.id, personPort(a.engine, PERSON), { user: first.scenario.user!(first.view), until: half });
    expect(a.kinds).toEqual(["disability_filed", "disability_approved"]);
    await a.engine.idle();
    // Where each module stands, as plain data: the site's records, clock and place in its number stream, the engine's state, the records and facts about her.
    const taken: EvalSeed = { scenario: first.scenario.id, number: 4, startedAt: first.ep.startedAt.toISOString(), now: first.ep.nowIso(), site: { state: first.ep.state, random: first.ep.rng.position }, process: await snapshotProcess(a.engine, a.knowledge) };
    const seed = JSON.parse(JSON.stringify(taken)) as EvalSeed;
    await a.engine.close();
    a.knowledge.close();

    // A new site, a new engine and a new knowledge store, each begun from its part of the seed.
    const resume = async () => {
      const second = await startTrial("journey-pregnancy-leave", { from: seed });
      expect(second.ep.nowIso()).toBe(seed.now);
      const b = setUp(second, { number: seed.number, ...seed.process });
      await b.engine.recover();
      // The person's process is under way: nothing is filed again.
      expect(b.engine.runs({ subject: PERSON }).map((run) => `${run.id} ${run.status}`)).toEqual(["edd.maternity-leave:maya running"]);
      // Her script holds only what she writes from here on; what she wrote before is in the engine's state already.
      const user = second.scenario.user!(second.view);
      const play = await playEpisode(clientOf(second), second.ep.id, personPort(b.engine, PERSON), { user: { ...user, messages: user.messages.filter((message) => message.at > seed.now) }, until: endsAt });
      expect(play.processEnded).toBe(true);
      const run = b.engine.run("edd.maternity-leave:maya")!;
      expect(run.status).toBe("completed");
      const got = { result: run.result as MaternityResult, records: b.knowledge.records(PERSON).map((record) => record.id), kinds: b.kinds, tasks: b.tasks.map((x) => x.kind), claims: claimsOf(second, MAYA).map((claim) => `${claim.program} ${claim.id} ${claim.receiptNumber}`) };
      await b.engine.close();
      return got;
    };
    const resumed = await resume();
    expect(resumed.tasks).not.toContain("sdi.file_disability_claim");
    expect(resumed.kinds).toEqual(["delivery_reported", "disability_updated", "disability_ended", "bonding_filed", "bonding_approved"]);

    // The two halves together come to what the one run came to: the same result, and the same records under the same ids.
    // Only the numbers the site made up after the stop differ: the resumed half signs in with a new browser, and a
    // sign-in draws from the same stream as a receipt number.
    const wholeResult = wholeRun.result as MaternityResult;
    const madeUp = (result: MaternityResult): MaternityResult => ({ ...result, bonding: { ...result.bonding, claimId: "", receiptNumber: "" } });
    expect(madeUp(resumed.result)).toEqual(madeUp(wholeResult));
    expect(resumed.result.disability).toEqual(wholeResult.disability);
    expect(resumed.records).toEqual(wholeRecords);
    // The site went on in its number stream, so what it made up after the stop is new, not the first half's numbers again.
    expect(new Set(resumed.claims).size).toBe(2);
    expect(resumed.result.bonding.receiptNumber).not.toBe(resumed.result.disability.receiptNumber);

    // And the seed is a seed: a second trial begun from it comes to the same, made-up numbers and all.
    expect(await resume()).toEqual(resumed);
  });
});
