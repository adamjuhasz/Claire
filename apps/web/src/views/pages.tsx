/** The pages, as plain functions of what they show. */
import type { FC } from "hono/jsx";
import type { DocSpec, Reading } from "../documents.ts";
import { VIDEO_TITLE, type CaseView } from "../progress.ts";
import type { Case, Message, Upload, Video } from "../store.ts";
import { SECTIONS, type Answer, type Part, type Question } from "../survey/questions.ts";
import type { SurveyState } from "../survey/survey.ts";
import { BabyArt, BondArt, dayOf, Icon, Page, Problem, timeOf, type PageProps } from "./ui.tsx";

type Frame = Pick<PageProps, "v" | "email" | "toast">;

export const KIND_NAME: Record<Case["kind"], string> = { maternity: "Maternity leave", bonding: "Bonding leave" };

/* ------------------------------------------------------------------ */
/* Signing in                                                          */
/* ------------------------------------------------------------------ */

export const Welcome: FC<Frame & { problem?: string; email0?: string }> = (props) => (
  <Page {...props} title="Paid leave, filed for you">
    <section class="card rise">
      <p class="eyebrow">
        <Icon name="heart" fill /> For new parents in California
      </p>
      <h1>You care for your baby. We do the paperwork.</h1>
      <p class="lead">California pays you while you are off work to have a baby or to be home with a new child. We fill in the state's forms for you and tell you what is going on.</p>
      <form method="post" action="/sign-in">
        <label class="field">
          <span>Your email</span>
          <input class="input" type="email" name="email" value={props.email0 ?? ""} autocomplete="email" inputmode="email" placeholder="you@example.com" required autofocus />
          <small>We send you a 6-number code to sign in. No password to remember.</small>
        </label>
        <Problem text={props.problem} />
        <div class="actions">
          <button class="btn wide" type="submit">
            Email me a code <Icon name="arrow" />
          </button>
        </div>
      </form>
    </section>
    <section class="card tight rise">
      <ol class="steps3">
        <li>
          <span class="n">1</span>
          <div>
            <b>Take a few photos</b>
            <span>Your ID, a pay stub and a note from your doctor. We read them so you type less.</span>
          </div>
        </li>
        <li>
          <span class="n">2</span>
          <div>
            <b>Answer short questions</b>
            <span>About 10 minutes. You can stop and come back.</span>
          </div>
        </li>
        <li>
          <span class="n">3</span>
          <div>
            <b>We file and keep watch</b>
            <span>You can see each step, and watch a video of what we filled in.</span>
          </div>
        </li>
      </ol>
    </section>
  </Page>
);

export const CodePage: FC<Frame & { to: string; problem?: string; shown?: string }> = (props) => (
  <Page {...props} title="Check your email">
    <section class="card rise q">
      <p class="eyebrow">Almost in</p>
      <h1>Check your email for a code</h1>
      <p class="help">
        We sent 6 numbers to <b>{props.to}</b>. The code works for 10 minutes.
      </p>
      <form method="post" action="/sign-in/code" data-autocode>
        <label class="field">
          <span class="sr">Your code</span>
          <input class="input code" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength={6} pattern="[0-9]{6}" data-shape="code" placeholder="••••••" required autofocus />
        </label>
        <Problem text={props.problem} />
        {props.shown ? (
          <p class="dev">
            This copy of the site has no mail service. Your code is <b>{props.shown}</b>.
          </p>
        ) : null}
        <div class="actions">
          <a class="back" href="/">
            <Icon name="back" /> Use another email
          </a>
          <button class="btn" type="submit">
            Sign in <Icon name="arrow" />
          </button>
        </div>
      </form>
    </section>
  </Page>
);

/* ------------------------------------------------------------------ */
/* Cases                                                               */
/* ------------------------------------------------------------------ */

export const CasesPage: FC<Frame & { cases: Array<{ of: Case; line: string }> }> = (props) => (
  <Page {...props} title="Your cases">
    {props.cases.length ? (
      <section class="rise">
        <h1>Your cases</h1>
        <div class="caselist">
          {props.cases.map(({ of, line }) => (
            <a class={`caserow ${of.kind === "bonding" ? "b" : ""}`} href={`/cases/${of.id}`}>
              <span class="dot">
                <Icon name={of.kind === "maternity" ? "heart" : "plus"} />
              </span>
              <div>
                <b>{KIND_NAME[of.kind]}</b>
                <span>{line}</span>
              </div>
              <Icon name="chev" class="chev" />
            </a>
          ))}
        </div>
      </section>
    ) : null}
    <section class={`rise ${props.cases.length ? "card tight" : "card"}`} style={props.cases.length ? "margin-top:1.6rem" : undefined}>
      {props.cases.length ? <h2>Start another case</h2> : <h1>What brings you here?</h1>}
      {props.cases.length ? null : <p class="lead">Pick the one that fits you. We will ask a few simple questions next.</p>}
      <form method="post" action="/cases" class="kinds">
        <button class="kind" name="kind" value="maternity" type="submit">
          <BabyArt />
          <b>I am having a baby</b>
          <span>Pay while you are off work before and after the birth, and then time to bond.</span>
          <span class="go">
            Start <Icon name="arrow" />
          </span>
        </button>
        <button class="kind b" name="kind" value="bonding" type="submit">
          <BondArt />
          <b>I want time with my new child</b>
          <span>For dads, partners, and parents who adopt or foster. Up to 8 weeks of pay.</span>
          <span class="go">
            Start <Icon name="arrow" />
          </span>
        </button>
      </form>
    </section>
  </Page>
);

export const IntroPage: FC<Frame & { of: Case }> = (props) => (
  <Page {...props} title="Before we start" exit={{ href: "/cases", label: "Save and exit" }}>
    <section class="card rise q">
      <p class="eyebrow">{KIND_NAME[props.of.kind]}</p>
      <h1>Here is how this works</h1>
      <p class="help">It takes about 10 minutes. Your answers are saved as you go, so you can stop at any time.</p>
      <ol class="steps3">
        <li>
          <span class="n">1</span>
          <div>
            <b>Have these close by, if you can</b>
            <span>{props.of.kind === "maternity" ? "Your driver's license or ID, a pay stub, and a note from your doctor with your due date." : "Your driver's license or ID, a pay stub, and your child's birth certificate or placement paper."}</span>
          </div>
        </li>
        <li>
          <span class="n">2</span>
          <div>
            <b>We ask one thing at a time</b>
            <span>If you do not have a paper with you, you can skip the photo and type the answer.</span>
          </div>
        </li>
        <li>
          <span class="n">3</span>
          <div>
            <b>You look it over, then we file</b>
            <span>Nothing goes to the state until you say so.</span>
          </div>
        </li>
      </ol>
      <div class="actions">
        <a class="btn wide" href={`/cases/${props.of.id}/q`}>
          Let's start <Icon name="arrow" />
        </a>
      </div>
    </section>
  </Page>
);

/* ------------------------------------------------------------------ */
/* The survey                                                          */
/* ------------------------------------------------------------------ */

const Trail: FC<{ state: SurveyState; section?: string }> = ({ state, section }) => (
  <div class="trail">
    <div class="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(state.progress * 100)} aria-label="How far along you are">
      <i style={`--p:${Math.max(3, Math.round(state.progress * 100))}`}></i>
    </div>
    <span class="where">{section ?? "Almost done"}</span>
  </div>
);

const Check: FC = () => (
  <span class="mark">
    <svg viewBox="0 0 24 24" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  </span>
);

const Secret: FC<{ name: string; shape?: string; digits?: boolean; placeholder?: string; autofocus?: boolean }> = (props) => (
  <span class="with-eye">
    <input class="input" type="password" name={props.name} autocomplete="off" autocapitalize="off" spellcheck={false} inputmode={props.shape === "ssn" || props.digits ? "numeric" : undefined} data-shape={props.shape === "ssn" ? "ssn" : undefined} placeholder={props.placeholder} autofocus={props.autofocus} />
    <button class="eye" type="button" aria-label="Show what I typed" aria-pressed="false">
      <Icon name="eye" />
    </button>
  </span>
);

const PartField: FC<{ part: Part; value?: string; first: boolean; onFile: boolean }> = ({ part, value, first, onFile }) =>
  part.options ? (
    <fieldset class="field picks">
      <legend>{part.label}</legend>
      <div class="choices two">
        {part.options.map((option) => (
          <label class="choice">
            <input type="radio" name={`part.${part.name}`} value={option} checked={value === option} />
            <Check />
            <span>
              <b>{option}</b>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  ) : (
  <label class="field">
    <span>{part.label}</span>
    {part.kind === "secret" ? (
      <Secret name={`part.${part.name}`} digits={part.digits} autofocus={first} placeholder={onFile ? "On file. Type to change it." : undefined} />
    ) : (
      <input
        class="input"
        name={`part.${part.name}`}
        type={part.kind === "date" ? "date" : part.kind === "email" ? "email" : part.kind === "tel" ? "tel" : "text"}
        inputmode={part.kind === "tel" ? "tel" : part.kind === "email" ? "email" : part.digits ? "numeric" : undefined}
        data-shape={part.kind === "tel" ? "tel" : undefined}
        autocomplete={part.autocomplete ?? "off"}
        value={value ?? ""}
        autofocus={first}
      />
    )}
    {part.hint ? <small>{part.hint}</small> : null}
  </label>
);

export interface QuestionProps extends Frame {
  of: Case;
  each: Question;
  title: string;
  state: SurveyState;
  /** What was answered before, or a suggestion. */
  last?: Answer;
  /** The question was answered before, so a locked field may be left as it is. */
  answered: boolean;
  back?: string;
  problem?: string;
  /** Go back to the summary after saving. */
  from?: string;
}

export const QuestionPage: FC<QuestionProps> = (props) => {
  const { each, of, last } = props;
  const field = each.field;
  const action = `/cases/${of.id}/q/${each.id}${props.from ? `?from=${props.from}` : ""}`;
  const text = typeof last === "string" ? last : "";
  const picked = Array.isArray(last) ? last : typeof last === "string" ? [last] : [];
  const group = typeof last === "object" && !Array.isArray(last) ? last : {};
  const why = each.why ? (
    <details class="why">
      <summary>
        <Icon name="info" /> Why we ask <Icon name="chev" class="chev" />
      </summary>
      <p>{each.why}</p>
    </details>
  ) : null;
  const back = props.back ? (
    <a class="back" href={props.back}>
      <Icon name="back" /> Back
    </a>
  ) : (
    <span></span>
  );
  return (
    <Page {...props} title={props.title} exit={{ href: "/cases", label: "Save and exit" }}>
      <Trail state={props.state} section={SECTIONS[each.section].title} />
      <section class="card q">
        <p class="eyebrow">{SECTIONS[each.section].title}</p>
        <h1>{props.title}</h1>
        {each.help ? <p class="help">{each.help}</p> : null}
        {field.type === "doc" ? (
          <>
            <form method="post" action={`/cases/${of.id}/q/${each.id}/upload`} enctype="multipart/form-data">
              <label class="drop">
                <span class="cam">
                  <Icon name="camera" />
                </span>
                <img class="preview" alt="" />
                <b>Take a photo or pick a file</b>
                <span>JPG, PNG or PDF. Make sure the words are easy to read.</span>
                <span class="meter">
                  <i></i>
                </span>
                <input type="file" name="file" accept="image/*,application/pdf" required />
              </label>
              <Problem text={props.problem} />
              <noscript>
                <div class="actions">
                  <button class="btn" type="submit">
                    Send photo
                  </button>
                </div>
              </noscript>
            </form>
            {why}
            <form method="post" action={action} class="actions">
              {back}
              <button class="skip" type="submit" name="_skip" value="1">
                I do not have it with me
              </button>
            </form>
          </>
        ) : (
          <form method="post" action={action} data-auto={field.type === "choice" ? "" : undefined}>
            {field.type === "choice" ? (
              <div class={`choices ${field.options.length === 2 && !field.options.some((option) => option.hint) ? "two" : ""}`} role="radiogroup" aria-label={props.title}>
                {field.options.map((option) => (
                  <label class="choice">
                    <input type="radio" name="answer" value={option.id} checked={picked.includes(option.id)} required />
                    <Check />
                    <span>
                      <b>{option.label}</b>
                      {option.hint ? <small>{option.hint}</small> : null}
                    </span>
                  </label>
                ))}
              </div>
            ) : field.type === "multi" ? (
              <div class="choices">
                {field.options.map((option) => (
                  <label class="choice box">
                    <input type="checkbox" name="answer" value={option.id} checked={picked.includes(option.id)} />
                    <Check />
                    <span>
                      <b>{option.label}</b>
                      {option.hint ? <small>{option.hint}</small> : null}
                    </span>
                  </label>
                ))}
                <label class="choice box">
                  <input type="checkbox" name="answer" value="none" data-none checked={props.answered && picked.length === 0} />
                  <Check />
                  <span>
                    <b>{field.none}</b>
                  </span>
                </label>
              </div>
            ) : field.type === "text" ? (
              <label class="field">
                <span class="sr">{props.title}</span>
                {field.long ? (
                  <textarea class="input" name="answer" autofocus>
                    {text}
                  </textarea>
                ) : (
                  <input class="input" name="answer" type={field.inputmode === "email" ? "email" : field.inputmode === "tel" ? "tel" : "text"} inputmode={field.inputmode} data-shape={field.inputmode === "tel" ? "tel" : undefined} autocomplete={field.autocomplete ?? "off"} placeholder={field.placeholder} value={text} autofocus />
                )}
              </label>
            ) : field.type === "date" ? (
              <label class="field">
                <span class="sr">{props.title}</span>
                <input class="input" type="date" name="answer" value={text} autofocus />
              </label>
            ) : field.type === "secret" ? (
              <label class="field">
                <span class="sr">{props.title}</span>
                <Secret name="answer" shape={field.shape} autofocus placeholder={props.answered ? "On file. Type to change it." : field.shape === "ssn" ? "123-45-6789" : undefined} />
                <small>
                  <Icon name="lock" class="sr" /> Kept locked. Only you can see it.
                </small>
              </label>
            ) : (
              field.parts.map((part, i) => <PartField part={part} value={group[part.name]} first={i === 0} onFile={props.answered} />)
            )}
            <Problem text={props.problem} />
            {why}
            <div class="actions">
              {back}
              {each.optional ? (
                <button class="skip" type="submit" name="_skip" value="1" formnovalidate>
                  Skip
                </button>
              ) : null}
              <button class="btn" type="submit">
                Next <Icon name="arrow" />
              </button>
            </div>
          </form>
        )}
      </section>
    </Page>
  );
};

export interface DocProps extends Frame {
  of: Case;
  upload: Upload;
  spec: DocSpec;
  reading: Reading;
  state: SurveyState;
  /** The question the paper was asked for under. */
  question: string;
  section: string;
  problem?: string;
}

export const DocPage: FC<DocProps> = (props) => {
  const { of, upload, spec, reading } = props;
  const image = upload.mediaType.startsWith("image/") && !/hei[cf]/.test(upload.mediaType);
  const paper = (cls: string) => (
    <div class={`paper ${cls}`}>
      {image ? (
        <img src={`/cases/${of.id}/doc/${upload.id}/file`} alt={`The photo of ${spec.name}`} />
      ) : (
        <div class="file">
          <Icon name="file" /> {upload.name}
        </div>
      )}
    </div>
  );
  if (upload.status === "reading") {
    return (
      <Page {...props} title="Reading your photo" exit={{ href: "/cases", label: "Save and exit" }}>
        <Trail state={props.state} section={props.section} />
        <section class="card q" data-reading={`/cases/${of.id}/doc/${upload.id}/status`}>
          <p class="eyebrow">{props.section}</p>
          <h1>Got it. We are reading {spec.name}.</h1>
          {paper("reading")}
          <p class="reading-note" role="status">
            This takes a few seconds
          </p>
          <noscript>
            <meta http-equiv="refresh" content="3" />
          </noscript>
        </section>
      </Page>
    );
  }
  const found = spec.fields.filter((field) => reading[field.key]);
  return (
    <Page {...props} title="Is this right?" exit={{ href: "/cases", label: "Save and exit" }}>
      <Trail state={props.state} section={props.section} />
      <section class="card q">
        <p class="eyebrow">{props.section}</p>
        <h1>{found.length ? "Here is what we read. Is it right?" : "We could not read this one. That is okay."}</h1>
        <p class="help">{found.length ? "Fix anything that is wrong. If a box is empty, we will ask you for it next." : "We saved your photo. We will ask you a few short questions in its place."}</p>
        {paper("")}
        <form method="post" action={`/cases/${of.id}/doc/${upload.id}`}>
          {found.length ? (
            <div class="readback">
              {spec.fields.map((field) => (
                <label class="field">
                  <span>
                    {field.label} {reading[field.key] ? null : <span class="tag ask">Not found</span>}
                  </span>
                  <input class="input" name={field.key} type={field.kind === "date" ? "date" : "text"} value={reading[field.key]?.value ?? ""} autocomplete="off" />
                </label>
              ))}
            </div>
          ) : null}
          <Problem text={props.problem} />
          <div class="actions">
            <a class="back" href={`/cases/${of.id}/q/${props.question}`}>
              <Icon name="back" /> Use another photo
            </a>
            <button class="btn" type="submit">
              {found.length ? "Yes, this is right" : "Keep going"} <Icon name="arrow" />
            </button>
          </div>
        </form>
      </section>
    </Page>
  );
};

export interface SummaryRow {
  id: string;
  label: string;
  value: string;
}

export const ReviewPage: FC<Frame & { of: Case; state: SurveyState; sections: Array<{ title: string; rows: SummaryRow[] }>; consent: string; problem?: string; canFile: boolean }> = (props) => {
  const draft = props.of.status === "draft";
  return (
    <Page {...props} title={draft ? "Look it over" : "What you told us"} exit={draft ? { href: "/cases", label: "Save and exit" } : undefined}>
      {draft ? <Trail state={props.state} /> : null}
      <section class="card q">
        <p class="eyebrow">{KIND_NAME[props.of.kind]}</p>
        <h1>{draft ? "Look it over. Then we file for you." : "What you told us"}</h1>
        <p class="help">{draft ? "Tap Change to fix anything. Nothing goes to the state until you press the button below." : "This is what we used to file your claim."}</p>
        <div class="sum">
          {props.sections.map((section) => (
            <>
              <h3>{section.title}</h3>
              <dl>
                {section.rows.map((row) => (
                  <div class="row">
                    <dt>{row.label}</dt>
                    <dd>{row.value}</dd>
                    {draft ? <a href={`/cases/${props.of.id}/q/${row.id}?from=review`}>Change</a> : null}
                  </div>
                ))}
              </dl>
            </>
          ))}
        </div>
        {draft ? (
          <form method="post" action={`/cases/${props.of.id}/start`}>
            <label class="agree">
              <input type="checkbox" name="agree" value="yes" required />
              <span>{props.consent}</span>
            </label>
            <Problem text={props.problem} />
            {props.canFile ? null : <p class="dev">This copy of the site is not set up to file claims. You can fill in a case, but nothing will be sent.</p>}
            <div class="actions">
              <button class="btn wide" type="submit">
                File my claim <Icon name="arrow" />
              </button>
            </div>
          </form>
        ) : (
          <div class="actions">
            <a class="back" href={`/cases/${props.of.id}`}>
              <Icon name="back" /> Back to your case
            </a>
          </div>
        )}
      </section>
    </Page>
  );
};

/* ------------------------------------------------------------------ */
/* The case                                                            */
/* ------------------------------------------------------------------ */

const OUTCOME_OK = /^(filed|already_filed|found|read|reported|answered|updated|done|complete|approved|submitted)/;

export interface LiveProps {
  of: Case;
  view: CaseView;
  messages: Message[];
  videos: Video[];
  /** We made the person's myEDD password, so they can ask to see it. */
  madePassword: boolean;
  /** Today in California, as YYYY-MM-DD. */
  today: string;
}

/** The part of the case page that changes by itself as news comes. */
export const CaseLive: FC<LiveProps> = ({ of, view, messages, videos, madePassword, today }) => (
  <>
    <section class={`card hero ${view.tone}`}>
      {view.tone === "good" ? (
        <div class="cheer" aria-hidden="true">
          <i></i>
          <i></i>
          <i></i>
          <i></i>
          <i></i>
        </div>
      ) : null}
      <div>
        <p class="eyebrow">{KIND_NAME[of.kind]}</p>
        <h1>{view.headline}</h1>
        <p class="lead">{view.detail}</p>
        {view.doing ? (
          <p class="live" role="status">
            <span class="pulse"></span> {view.doing}
          </p>
        ) : null}
      </div>
      <div class="ring" role="img" aria-label={`About ${view.percent} percent of the way`}>
        <svg viewBox="0 0 120 120">
          <defs>
            <linearGradient id="ring-ink" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="#ffab93" />
              <stop offset="0.55" stop-color="#b9a2ff" />
              <stop offset="1" stop-color="#8fbfff" />
            </linearGradient>
          </defs>
          <circle class="track" cx="60" cy="60" r="50" />
          <circle class="fill" cx="60" cy="60" r="50" pathLength="100" stroke-dasharray={`${Math.max(2, view.percent)} 100`} />
        </svg>
        <div>
          <b>{view.percent}%</b>
          <span>of the way</span>
        </div>
      </div>
    </section>

    {view.questions.map((question) => (
      <section class="card tight need" data-kind={question.kind}>
        <p class="eyebrow">{question.urgent ? "We need this soon" : "A question for you"}</p>
        <h2>{question.kind === "sign_in_code" ? "Type the code EDD sent you" : question.kind === "sign_in_link" ? "EDD sent you a link to sign in. Copy it and paste it here." : question.question}</h2>
        {question.kind === "sign_in_code" ? <p>It is 6 numbers.</p> : null}
        <form method="post" action={`/cases/${of.id}/answer/${question.id}`}>
          {question.urgent && question.kind === "sign_in_code" ? (
            <input class="input code" name="answer" inputmode="numeric" autocomplete="one-time-code" data-shape="code" maxlength={6} placeholder="••••••" aria-label="The code from EDD" required />
          ) : (
            <input class="input" name="answer" autocomplete="off" aria-label="Your answer" required />
          )}
          <button class="btn" type="submit">
            Send <Icon name="arrow" />
          </button>
        </form>
      </section>
    ))}

    <div class="grid">
      <div>
        <section class="card tight">
          <h2>Your path</h2>
          <ol class="path">
            {view.stages.map((stage) => (
              <li class={stage.state} data-stage={stage.id}>
                <span class="knot">{stage.state === "done" ? <Icon name="check" /> : stage.state === "now" ? <i></i> : null}</span>
                <b>{stage.title}</b>
                {stage.note ? <p>{stage.note}</p> : null}
                {stage.state === "done" && stage.at ? <time datetime={stage.at}>{dayOf(stage.at)}</time> : null}
                {stage.state === "now" && stage.id === "decided" && view.decisionBy ? <span class="eta">Most likely by {dayOf(view.decisionBy)}</span> : null}
              </li>
            ))}
          </ol>
          <p class="muted more">
            <a href={`/cases/${of.id}/review`}>See what you told us</a>
          </p>
        </section>
          {view.canReportBirth ? (
          <section class="card tight baby">
            <h2>Has your baby arrived?</h2>
            <p class="lead">Tell us, and we let EDD know for you. That keeps your pay coming.</p>
            <div class="actions opener">
              <button class="btn soft" type="button" data-open=".baby">
                <Icon name="heart" /> My baby is here
              </button>
            </div>
            <form method="post" action={`/cases/${of.id}/baby`}>
              <div class="row2">
                <label class="field">
                  <span>Birthday</span>
                  <input class="input" type="date" name="date" max={today} required />
                </label>
                <label class="field">
                  <span>Baby's first name</span>
                  <input class="input" name="name" autocomplete="off" />
                  <small>If you have picked one.</small>
                </label>
              </div>
              <div class="choices two">
                <label class="choice">
                  <input type="radio" name="how" value="vaginal" required />
                  <Check />
                  <span>
                    <b>Vaginal birth</b>
                  </span>
                </label>
                <label class="choice">
                  <input type="radio" name="how" value="c-section" />
                  <Check />
                  <span>
                    <b>C-section</b>
                  </span>
                </label>
              </div>
              <div class="actions">
                <button class="btn" type="submit">
                  Tell EDD <Icon name="arrow" />
                </button>
              </div>
            </form>
          </section>
        ) : null}
        {madePassword ? (
          <section class="card tight">
            <h2>Your myEDD password</h2>
            <p class="lead">We made a password for your EDD account. It is yours. You can use it to sign in to EDD yourself.</p>
            <p class="actions">
              <code id="pw">••••••••••</code>
              <button class="btn soft small" type="button" data-reveal={`/cases/${of.id}/password`} data-out="pw">
                <Icon name="eye" /> Show
              </button>
            </p>
          </section>
        ) : null}
      </div>
      <div>
        <section class="card tight">
          <h2>Messages</h2>
          {messages.length ? (
            <div class="talk" aria-live="polite">
              {messages.map((message) => (
                <div class={`say ${message.kind === "from_person" ? "me" : ""}`} data-id={String(message.id)}>
                  {message.text}
                  <time datetime={message.at}>{timeOf(message.at)}</time>
                </div>
              ))}
            </div>
          ) : (
            <p class="empty">Nothing yet. When there is news, you will see it here.</p>
          )}
          <form class="composer" method="post" action={`/cases/${of.id}/say`}>
            <input class="input" name="text" placeholder="Write to us" autocomplete="off" aria-label="Your message" maxlength={2000} required />
            <button class="send" type="submit" aria-label="Send">
              <Icon name="send" />
            </button>
          </form>
        </section>
        <section class="card tight">
          <h2>Watch what we did</h2>
          {videos.length ? (
            <div class="films">
              {videos.map((video) => {
                const inner = (
                  <>
                    <span class="play">
                      <Icon name="play" fill />
                    </span>
                    <div>
                      <b>{VIDEO_TITLE[video.label] ?? "Working on EDD's website"}</b>
                      <span>
                        {timeOf(video.startedAt)}
                        {video.seconds ? ` · ${Math.max(1, Math.round(video.seconds / 60))} min video` : video.path ? "" : " · no video"}
                      </span>
                    </div>
                    {OUTCOME_OK.test(video.outcome) ? <span class="tag">Done</span> : <span class="tag ask">Tried</span>}
                  </>
                );
                return video.path ? (
                  <a class="film" href={`/cases/${of.id}/videos/${video.id}`}>
                    {inner}
                  </a>
                ) : (
                  <div class="film">{inner}</div>
                );
              })}
            </div>
          ) : (
            <p class="empty">Each time we work on EDD's website for you, we record it. You can watch it here to see that it was filled in right.</p>
          )}
        </section>
      </div>
    </div>
  </>
);

export const CasePage: FC<Frame & LiveProps & { rev: string }> = (props) => (
  <Page {...props} title={KIND_NAME[props.of.kind]} wide>
    <div data-live={`/cases/${props.of.id}/live`} data-rev={props.rev}>
      <CaseLive of={props.of} view={props.view} messages={props.messages} videos={props.videos} madePassword={props.madePassword} today={props.today} />
    </div>
  </Page>
);

export const VideoPage: FC<Frame & { of: Case; video: Video }> = (props) => (
  <Page {...props} title="Watch what we did" wide>
    <section class="card">
      <p class="eyebrow">Recording</p>
      <h1>{VIDEO_TITLE[props.video.label] ?? "Working on EDD's website"}</h1>
      <p class="lead">This is a recording of what we did on EDD's website for you on {timeOf(props.video.startedAt)}. Only you can see it.</p>
      <video class="player" controls playsinline preload="metadata" src={`/cases/${props.of.id}/videos/${props.video.id}/file`}></video>
      <div class="actions">
        <a class="back" href={`/cases/${props.of.id}`}>
          <Icon name="back" /> Back to your case
        </a>
      </div>
    </section>
  </Page>
);

export const Lost: FC<Frame & { broken?: boolean }> = (props) => (
  <Page {...props} title={props.broken ? "Something went wrong" : "Not found"}>
    <section class="card rise q">
      <h1>{props.broken ? "Something went wrong on our side." : "We could not find that page."}</h1>
      <p class="help">{props.broken ? "Your answers are safe. Please try again in a moment." : "It may have moved, or the link may be wrong."}</p>
      <div class="actions">
        <a class="btn" href="/">
          Go home <Icon name="arrow" />
        </a>
      </div>
    </section>
  </Page>
);
