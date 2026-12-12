# web

The site people use. A person signs in, opens a **case** (maternity leave, or bonding leave for a new parent), answers a short survey, and then follows the case: where it stands, what comes next, what we need from them, and a video of everything we did on EDD's site in their name.

The pages and the [orchestrator](../orchestrator)'s engine run in one process. The pages are server-rendered with [Hono](https://hono.dev) JSX. There is no build step and no client framework. For a person whose system asks for reduced motion, every animation, transition and page transition is off, not just shortened. Motion comes from CSS, cross-document View Transitions and one small script.

## Run it

Against the gym, with made-up people:

```sh
pnpm gym                              # the practice site, at http://127.0.0.1:4010

cd apps/web
pnpm web serve --site http://127.0.0.1:4010/myedd/s/login --show-codes
```

Then open http://127.0.0.1:4800. `--show-codes` puts the sign-in code on the page, since no mail service is set up. It only runs on `127.0.0.1`.

Without `--site` the site still runs: cases can be filled in, and none can be filed. `pnpm web` with no arguments lists every flag.

| Flag | Does |
| --- | --- |
| `--site` | Where browser sessions start on EDD's site. Needed to file. |
| `--model` | The browser agent's model. Default `openrouter/deepseek/deepseek-v4.1-flash-1017`. |
| `--triage-model`, `--agent-model` | The models for control: sorting free text, and taking the turns of a loop step. Default `openrouter/deepseek/deepseek-v4-pro-0813` for both; `--agent-model` falls back to `--triage-model`. |
| `--extract-model <model\|off>` | The vision model that reads photos of papers. Default `openrouter/google/gemini-3.8-flash`. `off`: people type every answer. |
| `--no-video` | Do not record browser sessions. |
| `--video screen`, `--video-speed <n>` | Record the screen of each browser session the whole time, in place of a picture for each step, and play it `n` times faster than life. |
| `--data <dir>` | Where everything is kept. Default `data/web`. |
| `--public-url <url>` | The address people reach the site at. With `https`, the session cookie is marked Secure. |
| `--operator-port <n>` | Also serve the orchestrator's API on `127.0.0.1`, for its command line (`questions`, `answer`, `runs`, `retry`). |

## What a person sees

1. **Sign in.** An email address, then a six-digit code. No password to make or forget.
2. **Open a case.** Maternity leave or bonding leave.
3. **The survey.** One question to a page, in plain words for a fifth or sixth grade reader. Papers come first: a photo of an ID, a pay stub, a doctor's note, a check. A vision model reads each one, the person sees what it read and fixes what is wrong, and the questions those values answer are never asked. One answer can settle several facts: "No, I have not worked since that day" also sets the last day worked. A person can leave at any point and come back to the same place.
4. **Review and start.** Everything they told us, with numbers like the SSN shown by their last digits only, and one box to agree that we file for them.
5. **The case.** A headline in plain words, how far along the case is, the path with the step it is on, questions we need answered (a sign-in code that EDD mailed them, for one), messages, a box to write to us, a button for "my baby is here", and the videos. The page keeps itself current: it asks the server every four seconds and blends in what changed.

## Every input is a record

Nothing a person gives us is written as a fact. Each answer, upload, confirmed reading, consent, message and case opening is added to the [knowledge store](../../packages/knowledge) as a **record**, and facts are derived from records, each with the record it came from. A changed answer is a new record; the old one stays. What a model read off a paper becomes a record only when the person confirms it, and the paper itself is the first record.

The survey asks its next question by looking at the facts that are still missing, so it never needs a draft of its own. The questions and what each one settles are in `src/survey/questions.ts`.

## Videos

Every browser session on a case is recorded by the [agent](../agent) (`recordVideo`), and this app turns the captions off (`videoCaptions: false`): a caption would write a typed password on the video, where the page itself hides it. When a session ends the video is sealed, the plain copy is removed, and the person finds it under "Watch what we did". Only the person who owns the case can play it. `--no-video` turns recording off.

## What is kept, and how

Everything is under `--data`:

| Path | Holds |
| --- | --- |
| `web.sqlite` | Users, hashed sign-in codes and sessions, cases, messages, the list of uploads and videos |
| `knowledge.sqlite` | Records and facts. What is private or secret is sealed inside them. |
| `workflows.sqlite` | The engine's runs |
| `files/`, `videos/` | Papers and session videos, sealed |
| `sessions/` | The agent's session folders (see the limits below) |
| `open/` | Papers opened for a browser session to upload. Emptied when the session ends. |
| `outbox.jsonl` | Mail that would be sent: sign-in codes and "there is news" notes |
| `vault.key` | The sealing key, when `CLAIRE_VAULT_KEY` is not set |

**The vault is the knowledge store.** There is no separate place for secrets. Everything a person tells us is a record, and each value in it has one of three [levels](../../packages/knowledge#levels-the-store-is-the-vault), set by its name in [`eddLevel`](../../packages/edd-process/src/knowledge.ts):

| Level | What is at it | Kept | Shown |
| --- | --- | --- | --- |
| `secret` | Social Security numbers (the person's, a child's), driver's license and state ID numbers, bank routing and account numbers, the myEDD password, the answer to the myEDD security question | Sealed inside the record and the fact | Never to a model. To the person: the last 4 of a number, nothing of a password or an answer. In full only to the browser session that types it. |
| `private` | The email the person signs in to myEDD with, the myEDD security question, every paper they upload and the words read off it | Sealed | Never to a model. To the person in full. |
| `open` | The rest: names, dates, the employer, the doctor, the address, how they want to be paid | As written | To the person, and to the models that work the case |

Sealing is AES-256-GCM under one key (`CLAIRE_VAULT_KEY`), bound to the case, so a sealed value copied into another case does not open. The engine's store and the logs get the sealed text as it is. It is opened just before a browser session needs to type it (`prepare` on the worker), and the session's report is swept so that what was handed out goes back sealed before it is stored (`conceal`). A message a model writes around a sealed value is made readable when its owner looks at it. The files beside the store are sealed with the same key: papers, what was read off them, the last state of each form, and videos.

**What is not in it.** The knowledge store holds what is known about a person. What this site needs to let them in is not about them and is kept apart, in `web.sqlite`: the sign-in codes we mail and the session tokens, both as hashes. The myEDD login is a different thing: the person gave it to us so we can act for them, so it is a record of theirs, at the levels above.

**Sign-in and requests.** Codes and session tokens are stored hashed. A code lasts ten minutes and five tries. An email address gets five codes an hour. The session cookie is HttpOnly and SameSite=Lax. A form post from another site is refused. Pages are sent with a strict Content-Security-Policy (no inline script, nothing from other hosts) and `no-store`. An upload's type is decided by its first bytes, never by its name.

## Limits to know before real people use it

- **EDD's sign-in codes come through the person.** The engine reads a code from the person's mail when that mail is ingested, and nothing ingests it here yet. So each browser session that has to sign in asks the person for the code on the case page, the daily checks too. Wiring in their mail (a forwarding address, say) takes that away.
- **No mail service.** Codes and notes go to `outbox.jsonl`. A mail provider has to be wired in at `fileMailer` in `src/auth.ts`.
- **The agent's session folders are not sealed.** `sessions/` holds each browser session's conversation, and what the agent typed is in it in the clear. Keep `--data` on an encrypted disk, and treat that folder like the sealing key.
- **The key file sits beside the data** unless `CLAIRE_VAULT_KEY` is set. For real people, set it and keep it somewhere else.
- **The videos show what was typed**, as the page showed it. Password fields stay dots; an SSN typed into a plain field is readable. They are sealed and only their owner can play them.
- **Only JPG and PNG are read.** A PDF or HEIC photo is kept as the paper, and the person types the answers.
- **Operator questions are not on the site.** A step that needs one of us waits in the orchestrator's queue; `--operator-port` lets its command line answer.
- **California only**, and it has only ever filed on the gym.

## Inside another program

`Service` and `serveSite` are exported, so the whole site can run inside something else. The [trial runner](../trial-runner#through-the-website) does this for the end-to-end eval: it starts the site against the gym, sends a scripted person through the pages in a browser, and grades what came out the far end.

- `serveSite(service, { port })` serves the pages and gives back the address. Port 0 picks a free one.
- `ServiceOptions.now` is the time for everything the site stamps (codes, sessions, records, messages). `clock` is the engine's clock when that has to be asked, as a practice site's does. One clock runs through all of it, so a newer record is always the one written later.
- `ServiceOptions.host` lets a host tie the browser sessions to a practice site (cookies, what is hidden), set worker limits, and hear of every session, model call and message. It changes nothing the site does for the person.
- `Service.mail(case, mail)` hands the site a piece of the person's mail. It is the door a mail service would deliver through. Nothing on the site calls it yet.

## Tests

```sh
pnpm test         # what is sealed, sign-in, the survey, papers, the case view and the routes
```

A model is never called: the reader is a stand-in and the engine is left out. The site with its engine, a browser and a model is tested end to end by the trial runner (`apps/trial-runner/tests/site.test.ts`, and `pnpm trial --scenario site-pregnancy-leave` with a real model).
