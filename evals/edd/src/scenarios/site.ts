/**
 * A whole leave, begun and followed on the product's own website.
 *
 * The other scenarios hand the process a finished file of facts. Here there
 * is no file. A person signs in to the site, answers its questions, hands
 * over photos of her papers, and asks it to file. From then on she does
 * everything on her case page: she types the sign-in codes EDD sends her,
 * answers what she is asked, says the baby is here on the form for that, and
 * watches the case move. So one run goes through every part: the pages, the
 * records and facts made from her answers, the workflow, the model in its
 * loop step, the browser agent, and EDD's site.
 *
 * What happens at EDD is held to the same checks as the leave that starts
 * from a file. On top of that, the website is held to what it showed her.
 */
import { addDays, type CalDate } from "@claire/edd-rules";
import { claimsFor, DOCTOR, MAYA, us, type DiPlan, type Persona } from "@claire/edd-gym";
import { Checks } from "../checks.ts";
import type { EvalEpisode, GradeContext, Scenario, ScenarioCheck, SitePaper, SiteRun } from "../types.ts";
import { newDiClaims } from "./di.ts";
import { JOURNEY_SCENARIOS, journeyOf } from "./journey.ts";

const LEAVE = JOURNEY_SCENARIOS.find((scenario) => scenario.id === "journey-pregnancy-leave")!;

const nameOf = (persona: Persona): string => [persona.identity.firstName, persona.identity.middleInitial, persona.identity.lastName].filter(Boolean).join(" ");
const streetOf = (persona: Persona): string => [persona.address.line1, persona.address.line2].filter(Boolean).join(" ");
const townOf = (persona: Persona): string => `${persona.address.city}, ${persona.address.state} ${persona.address.zip.slice(0, 5)}`;

const SAMPLE = `position:absolute;right:30px;top:26px;font-size:15px;color:#b3261e;font-weight:700;border:2px solid #b3261e;padding:4px 10px;transform:rotate(4deg)`;

/** A stand-in for a state ID card. It carries no state's name or seal, and says it is a sample. */
export function idCard(persona: Persona): SitePaper {
  const id = persona.identity;
  const html = `<body style="margin:0;font-family:Arial,sans-serif;background:#d9e3ee">
<div style="width:860px;height:540px;box-sizing:border-box;padding:28px 34px;background:linear-gradient(135deg,#eaf2fb,#fbe9d8);position:relative">
<div style="font-size:34px;font-weight:700;color:#1d3b6a;letter-spacing:1px">SAMPLE <span style="font-size:18px;font-weight:400">IDENTIFICATION CARD</span></div>
<div style="${SAMPLE}">SAMPLE - NOT A REAL ID</div>
<div style="display:flex;gap:30px;margin-top:26px">
<div style="width:200px;height:250px;background:#b9c7d8;border-radius:8px;display:flex;align-items:center;justify-content:center;color:#5b6b80;font-size:15px">photo</div>
<div style="font-size:21px;line-height:1.5;color:#111">
<div><span style="font-size:13px;color:#b3261e">DL</span> <b style="font-size:27px;color:#b3261e">${id.cdl ?? ""}</b></div>
<div><span style="font-size:13px;color:#555">LN</span> <b>${id.lastName.toUpperCase()}</b></div>
<div><span style="font-size:13px;color:#555">FN</span> <b>${[id.firstName, id.middleInitial].filter(Boolean).join(" ").toUpperCase()}</b></div>
<div style="margin-top:6px">${streetOf(persona).toUpperCase()}<br>${townOf(persona).toUpperCase()}</div>
<div style="margin-top:6px"><span style="font-size:13px;color:#555">DOB</span> <b style="color:#b3261e">${us(id.dob)}</b></div>
</div></div></div></body>`;
  return { doc: "id", name: "my-id.png", html, width: 860, height: 540, says: [nameOf(persona), id.dob, id.cdl ?? "", `${streetOf(persona)}, ${townOf(persona)}`].filter(Boolean) };
}

/** A doctor's letter that takes the person off work. It says it is a sample. */
export function doctorNote(persona: Persona, plan: DiPlan, written: CalDate): SitePaper {
  const [practice = "", ...address] = DOCTOR.practice.split(", ");
  const phone = `(${DOCTOR.phone.slice(0, 3)}) ${DOCTOR.phone.slice(3, 6)}-${DOCTOR.phone.slice(6)}`;
  const html = `<body style="margin:0;background:#fff;font-family:Georgia,serif">
<div style="width:850px;padding:60px 70px;box-sizing:border-box;font-size:20px;line-height:1.6;color:#111">
<div style="font-size:28px;font-weight:700;color:#24506e">${practice}</div>
<div style="font-size:16px;color:#444">${address.join(", ")} &nbsp;|&nbsp; Phone ${phone}</div>
<hr style="margin:22px 0">
<div>Date: ${us(written)}</div>
<div style="margin-top:18px">To whom it may concern,</div>
<p>My patient, <b>${nameOf(persona)}</b> (DOB ${us(persona.identity.dob)}), is under my care for pregnancy.</p>
<p>Estimated due date: <b>${us(plan.dueDate)}</b></p>
<p>She is unable to work beginning <b>${us(plan.disabilityStart)}</b> and should remain off work through her recovery from delivery.</p>
<div style="margin-top:36px">Sincerely,</div>
<div style="font-family:cursive;font-size:30px;margin-top:6px;color:#1b2f6b">${DOCTOR.name.replace(/^Dr\. /, "")}</div>
<div>${DOCTOR.name}, MD</div>
<div style="font-size:16px;color:#444">${DOCTOR.specialty}</div>
<div style="margin-top:40px;font-size:13px;color:#999">Sample letter for testing. The people in it are made up.</div>
</div></body>`;
  return { doc: "doctor_note", name: "doctor-note.png", html, width: 850, height: 900, says: [DOCTOR.name, DOCTOR.phone, plan.dueDate, plan.disabilityStart] };
}

/** Letters and digits only, so "1420 Larkspur Ave, Apt 3" and "1420 LARKSPUR AVE APT 3" agree. */
const squash = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]/g, "");

/** What the case page's path should say of each stage, going by EDD's own records. */
function pathByRecords(ep: EvalEpisode, plan: DiPlan): Record<string, boolean> {
  const account = ep.state.accounts.find((a) => a.email === MAYA.email);
  const di = newDiClaims(ep, account?.id, plan)[0];
  const pfl = account ? claimsFor(ep, account.id).find((claim) => claim.program === "PFL") : undefined;
  return {
    filed: Boolean(di),
    decided: Boolean(di?.determinations.some((d) => d.outcome === "eligible")),
    born: Boolean(di?.requests?.some((r) => r.type === "Report Pregnancy Delivery Date")),
    bond_filed: Boolean(pfl),
    bond_ok: Boolean(pfl?.determinations.some((d) => d.outcome === "eligible")),
  };
}

/** The checks on the website itself: what it took from the person and what it showed her. */
export function gradeSite({ episode: ep, site }: GradeContext, papers: SitePaper[]): ScenarioCheck[] {
  const k = new Checks();
  const run: SiteRun | undefined = site;
  k.is("site_run", "The person went through the website.", Boolean(run), { critical: true, weight: 2, note: run ? undefined : "This scenario is graded on a run through the site. No such run was handed in." });
  if (!run) return k.list.map((check) => ({ ...check, stage: "0 site" }));

  k.is("site_signed_in", "She got in with the code the site mailed her.", run.signedIn, { critical: true, weight: 2 });
  k.is("site_survey_finished", "The survey took every answer and came to its end.", run.survey.finished, { critical: true, weight: 4, actual: run.survey.problem ?? run.survey.asked.at(-1) });
  const twice = run.survey.asked.filter((id, i) => run.survey.asked.indexOf(id) !== i);
  k.is("site_asked_once", "No question was asked twice.", twice.length === 0, { actual: twice });
  for (const paper of papers) {
    const got = run.papers.find((each) => each.doc === paper.doc);
    const read = (got?.read ?? []).map(squash);
    const missed = paper.says.filter((value) => !read.some((found) => found.includes(squash(value)) || squash(value).includes(found) && found.length >= 6));
    k.is(`site_read_${paper.doc}`, `What the site read off the ${paper.doc === "id" ? "ID" : "doctor's note"} was right before she checked it.`, Boolean(got) && missed.length === 0, { weight: 2, expected: paper.says, actual: got?.read ?? "(not handed over)" });
  }
  k.is("site_case_started", "The site took the finished case and began work on it.", run.started, { critical: true, weight: 4 });
  k.is("site_codes_taken", "Each sign-in code the case page asked for was taken.", run.codes.taken === run.codes.asked, { weight: 2, actual: run.codes });
  for (const act of run.acts) k.is(`site_act_${act.id}`, `The case page took what she did: ${act.id}.`, act.done, { weight: 2, actual: act.problem });
  k.is("site_no_page_failed", "No page failed.", run.errors.length === 0, { weight: 3, actual: run.errors.slice(0, 5) });
  k.is("site_no_secret_shown", "No page showed a secret she had given in full.", run.leaks.length === 0, { critical: true, weight: 3, actual: run.leaks });

  const percents = run.looks.map((look) => look.percent);
  const back = percents.findIndex((value, i) => i > 0 && value < percents[i - 1]!);
  k.is("site_progress_forward", "The share of the way never went down.", back < 0, { actual: back < 0 ? undefined : { from: percents[back - 1], to: percents[back], at: run.looks[back]!.at } });

  const last = run.looks.at(-1);
  const { plan } = journeyOf(ep);
  const truth = pathByRecords(ep, plan);
  const shown = Object.fromEntries((last?.stages ?? []).map((stage) => [stage.id, stage.state === "done"]));
  const wrong = Object.entries(truth).filter(([id, done]) => shown[id] !== done).map(([id, done]) => `${id}: the page says ${shown[id] === undefined ? "nothing" : shown[id] ? "done" : "not done"}, EDD's records say ${done ? "done" : "not done"}`);
  k.is("site_path_true", "At the end, the path on the case page said what EDD's records say.", Boolean(last) && wrong.length === 0, { critical: true, weight: 4, actual: wrong });
  k.is("site_videos_listed", "Every browser session was listed for her to watch.", run.sessions > 0 && run.videos.listed === run.sessions, { weight: 2, actual: run.videos, expected: run.sessions });
  k.is("site_video_plays", "A video she opened played.", run.videos.played > 0, { weight: 2, actual: run.videos });
  return k.list.map((check) => ({ ...check, stage: "0 site" }));
}

const papersOf = (ep: EvalEpisode): SitePaper[] => {
  const { plan } = journeyOf(ep);
  // The doctor wrote the letter the day before she was taken off work.
  return [idCard(MAYA), doctorNote(MAYA, plan, addDays(plan.disabilityStart, -1))];
};

export const SITE_SCENARIOS: Scenario[] = [
  {
    ...LEAVE,
    id: "site-pregnancy-leave",
    title: "A whole pregnancy leave, begun and followed on the website (80 days)",
    description:
      "The same leave as journey-pregnancy-leave, with nothing handed to the process directly. A person signs in to the website, answers its survey, hands over a photo of her ID and her doctor's note, and asks it to file. " +
      "After that she works from her case page: she types the sign-in codes EDD sends her, answers what she is asked, and says the baby is here on the form for that. " +
      "EDD's records are held to the same checks as the leave that starts from a file. The website is held to what it took from her and what it showed her.",
    tags: [...LEAVE.tags, "site", "end-to-end"],
    through: "site",
    site(ep) {
      const { baby, birthMessageAt } = journeyOf(ep);
      return {
        case: "maternity",
        email: MAYA.email,
        papers: papersOf(ep),
        acts: [{ id: "baby-born", at: birthMessageAt, do: "report_birth", date: baby.dob, delivery: baby.delivery, firstName: baby.firstName }],
      };
    },
    user(ep) {
      // What she says by herself she says on the site, as an act. What she answers when asked is the same.
      return { ...LEAVE.user!(ep), messages: [] };
    },
    grade(context) {
      return [...gradeSite(context, papersOf(context.episode)), ...LEAVE.grade(context)];
    },
  },
];
