import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { SessionRecord } from "@claire/orchestrator";
import type { RunInfo } from "@claire/workflow";
import { describe, expect, it } from "vitest";
import { caseView, type ProgressInput } from "../src/progress.ts";
import type { Case, Message } from "../src/store.ts";
import { person, testService } from "./helpers.ts";

const CASE: Case = { id: "case-1", userId: "usr_1", kind: "maternity", status: "active", createdAt: "2026-12-01T10:00:00Z" };
const RUN = { id: "edd.maternity-leave:case-1", status: "running" } as RunInfo;
let n = 0;
const told = (kind: string, at = "2026-12-02T10:00:00Z"): Message => ({ id: ++n, caseId: "case-1", kind, text: kind, at });
const look = (over: Partial<ProgressInput> = {}, facts: Record<string, unknown> = {}) => caseView({ case: CASE, known: (key) => facts[key], messages: [], runs: [RUN], questions: [], working: [], needsReview: false, ...over });

describe("where a case stands, in words for the person", () => {
  it("starts with the claim being filed", () => {
    const view = look({ working: ["file-disability-claim"] });
    expect(view.headline).toBe("We are filing your claim right now.");
    expect(view.doing).toBe("Filling in your claim on EDD's website");
    expect(view.stages.map((stage) => stage.state)).toEqual(["done", "now", "next", "next", "next", "next", "next"]);
    expect(view.tone).toBe("calm");
    expect(view.canReportBirth).toBe(false);
  });

  it("gives a likely day for EDD's answer once the claim is filed", () => {
    const view = look({ messages: [told("disability_filed", "2026-12-02T10:00:00Z")] });
    expect(view.headline).toBe("Your claim is with EDD.");
    expect(view.stages.find((stage) => stage.state === "now")?.id).toBe("decided");
    expect(view.decisionBy).toBe("2026-12-16T10:00:00.000Z");
    expect(view.canReportBirth).toBe(true);
  });

  it("says the weekly pay when EDD approves, in a glad tone", () => {
    const view = look({ messages: [told("disability_filed"), told("disability_approved")] }, { "claim.di.weeklyBenefitAmount": 1260 });
    expect(view.tone).toBe("good");
    expect(view.headline).toBe("Good news. EDD approved your claim. You get $1,260 a week.");
    expect(view.weekly).toBe(1260);
    expect(view.stages.find((stage) => stage.id === "decided")).toMatchObject({ state: "done", note: "Approved. You get $1,260 a week." });
  });

  it("leaves bonding out of the path when the person does not want it", () => {
    const view = look({}, { "plansAfterTheBirth.wantsBonding": false });
    expect(view.stages.map((stage) => stage.id)).toEqual(["ready", "filed", "decided", "born", "healed"]);
  });

  it("counts an earlier stage as done when a later one is", () => {
    const view = look({ messages: [told("disability_ended")] });
    expect(view.stages.slice(0, 5).every((stage) => stage.state === "done")).toBe(true);
  });

  it("does not call the claim approved because the baby came first", () => {
    // The person told us. A browser session is telling EDD, and EDD has not decided the claim.
    const telling = look({ messages: [told("disability_filed")], working: ["report-delivery"] }, { "baby.dateOfBirth": "2026-12-11" });
    expect(telling.headline).toBe("Your claim is with EDD.");
    expect(telling.stages.find((stage) => stage.id === "decided")).toMatchObject({ state: "now" });
    expect(telling.stages.find((stage) => stage.id === "born")).toMatchObject({ state: "next", note: "Congratulations. We are telling EDD your baby is here." });
    expect(telling.canReportBirth).toBe(false);
    // EDD has been told. It still has not decided.
    const toldEdd = look({ messages: [told("disability_filed"), told("delivery_reported")] }, { "baby.dateOfBirth": "2026-12-11" });
    expect(toldEdd.headline).toBe("Your claim is with EDD.");
    expect(toldEdd.stages.find((stage) => stage.id === "decided")).toMatchObject({ state: "now" });
    expect(toldEdd.stages.find((stage) => stage.id === "born")).toMatchObject({ state: "done", note: "Congratulations. EDD knows your baby is here." });
  });

  it("puts a question for the person first, and a code before everything", () => {
    const asks = look({ questions: [{ id: "q1", kind: "missing_fact", question: "What is your doctor's phone number?", urgent: false }] });
    expect(asks).toMatchObject({ tone: "you", headline: "We have one question for you." });
    const code = look({ working: ["file-disability-claim"], questions: [{ id: "q2", kind: "sign_in_code", question: "code?", urgent: true }] });
    expect(code).toMatchObject({ tone: "you", headline: "EDD sent you a code. We need it to sign in." });
  });

  it("is plain about a no from EDD and about a snag, without asking the person to act", () => {
    expect(look({ messages: [told("disability_filed"), told("denied")] })).toMatchObject({ tone: "care", headline: "EDD said no to this claim." });
    expect(look({ needsReview: true })).toMatchObject({ tone: "care", headline: "We hit a snag, and a person on our team is on it." });
    // Work that ended short of the end is not shown as still under way.
    expect(look({ runs: [{ ...RUN, status: "completed" } as RunInfo] })).toMatchObject({ tone: "care", headline: "We stopped before this case was done.", ended: true });
    expect(look({ runs: [{ ...RUN, status: "completed" } as RunInfo], messages: [told("disability_filed")] }).headline).toBe("We stopped before this case was done.");
    expect(look({ runs: [{ ...RUN, status: "failed" } as RunInfo] }).tone).toBe("care");
  });

  it("names the bonding pay, and not the recovery pay that has ended, when a case with bonding is done", () => {
    const done = { messages: [told("disability_filed"), told("disability_approved"), told("delivery_reported"), told("disability_ended"), told("bonding_filed"), told("bonding_approved")], runs: [{ ...RUN, status: "completed" } as RunInfo] };
    const view = look(done, { "claim.di.weeklyBenefitAmount": 1620, "claim.pfl.weeklyBenefitAmount": 1540 });
    expect(view).toMatchObject({ tone: "good", headline: "You are all set. Your bonding pay is approved.", detail: "EDD pays you $1,540 a week. There is nothing more you need to do." });
    // The stage where EDD said yes to her recovery pay keeps that pay's own amount.
    expect(view.stages.find((stage) => stage.id === "decided")!.note).toBe("Approved. You get $1,620 a week.");
    // When EDD gave no amount for the bonding pay, none is named.
    expect(look(done, { "claim.di.weeklyBenefitAmount": 1620 }).detail).toBe("There is nothing more you need to do.");
  });

  it("has a short path for a bonding case", () => {
    const view = caseView({ case: { ...CASE, kind: "bonding" }, known: () => undefined, messages: [told("bonding_filed"), told("bonding_approved")], runs: [{ ...RUN, status: "completed" } as RunInfo], questions: [], working: [], needsReview: false });
    expect(view.stages.map((stage) => stage.state)).toEqual(["done", "done", "done"]);
    expect(view).toMatchObject({ percent: 100, tone: "good", ended: true, canReportBirth: false });
  });
});

describe("secrets on their way to a browser session, and back", () => {
  it("hands a session the values, and takes them out of what it reports", () => {
    const { service } = testService();
    const of = service.open(person(service), "maternity");
    service.survey.save(of, "ssn", "601550142");
    service.survey.save(of, "login", { email: "maya@example.com", password: "Sunflower#2026x" });
    // The engine is handed the facts as the store holds them: sealed.
    const known = service.knowledge.profile(of.id).facts;
    const [email, password, ssn] = [known["login.email"]!.value, known["login.password"]!.value, known["me.socialSecurityNumber"]!.value] as string[];
    const task = { kind: "sdi.file_di_claim", facts: { login: { email, password }, me: { socialSecurityNumber: ssn } } };
    expect(JSON.stringify(task)).not.toMatch(/Sunflower|601-55-0142|maya@example/);
    const ready = service.reveal(of.id, task);
    expect(ready.facts.login).toEqual({ email: "maya@example.com", password: "Sunflower#2026x" });
    expect(ready.facts.me.socialSecurityNumber).toBe("601-55-0142");
    // The task the engine holds is untouched.
    expect(task.facts.login.password).toBe(password);
    const report = { status: "filed", notes: "Signed in as maya@example.com with Sunflower#2026x and entered SSN 601-55-0142.", claim: { id: "DI-1" } };
    expect(service.conceal(of.id, report)).toEqual({ status: "filed", notes: `Signed in as ${email} with ${password} and entered SSN ${ssn}.`, claim: { id: "DI-1" } });
    // Another case's session cannot open what was sealed for this one.
    const other = service.open(person(service, "other@example.com"), "bonding");
    expect(service.reveal(other.id, task).facts.login.password).toBe(password);
  });

  it("seals a session's video, lists it for the person, and takes the plain copy away", () => {
    const { service, dir } = testService();
    const of = service.open(person(service), "maternity");
    const plain = join(dir, "session.mp4");
    writeFileSync(plain, "not really a video, but bytes all the same");
    const record = {
      runId: "edd.maternity-leave:" + of.id,
      subject: of.id,
      label: "file-disability-claim",
      kind: "sdi.file_di_claim",
      attempt: 1,
      dir,
      startedAt: "2026-12-12T10:00:00.000Z",
      endedAt: "2026-12-12T10:09:00.000Z",
      result: { outcome: "complete", taskOutcome: { status: "filed" }, browserSteps: 84, video: { path: plain, frames: 84, seconds: 126, bytes: 42 } },
      video: plain,
    } as unknown as SessionRecord;
    service.sessionEnded(record);
    const [video] = service.store.videos(of.id);
    expect(video).toMatchObject({ label: "file-disability-claim", outcome: "filed", seconds: 126, steps: 84 });
    expect(existsSync(plain)).toBe(false);
    expect(readFileSync(video!.path!).toString("latin1")).not.toContain("not really a video");
    expect(service.videoBytes(video!)!.toString()).toBe("not really a video, but bytes all the same");
    // A session that left no video is still listed.
    service.sessionEnded({ ...record, startedAt: "2026-12-12T11:00:00.000Z", video: undefined, result: { ...record.result, video: undefined, taskOutcome: undefined, outcome: "failed" } } as unknown as SessionRecord);
    expect(service.store.videos(of.id)[1]).toMatchObject({ outcome: "failed", path: undefined });
  });

  it("will not start a case that is not finished, not agreed to, or on a site that cannot file", async () => {
    const { service } = testService();
    const of = service.open(person(service), "maternity");
    expect(await service.start(of, true)).toEqual({ ok: false, problem: "There are still a few questions to answer." });
  });
});
