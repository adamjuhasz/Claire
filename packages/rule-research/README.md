# @claire/rule-research

Keeps the [rule records](../leave-rules) true to the law. A process reads official pages with a browser, keeps a copy of each page it relies on, checks every finding against the copy, and proposes the result on a branch for a person to review.

It holds no person's data. It has no knowledge store, no mail and no sign-in. Everything it produces is files in git.

## One cycle

```
recheck    ask for every figure the pack holds again, with the values hidden
discover   ask what the pack does not answer yet: the law under the programs, job protection
propose    hold the findings against the pack, write records and a report, put them on a branch
```

The first two steps are browser sessions, each on one assignment (`src/assignment.ts`). The third is code. The workflow is `rules.research` (`src/process.ts`), on the same [engine](../workflow) the EDD work runs on. The event `rules.research.requested` starts it. With `everyDays` in the payload it sleeps on the engine's timer after a cycle and goes again, which is all "monthly" means for now.

## What a model does, and what code does

| | Model | Code |
| --- | --- | --- |
| Where to look | Follows links from the seed pages, uses a site's search, reads the law a page cites | Blocks the hosts where a person signs in |
| Whether a page is official | Decides, and writes down who publishes it and why | Flags any page not at a `.gov` address for the reviewer |
| What the page says | Writes the statement, the value, the citation | Refuses a finding whose quote is not in the saved copy, or whose number is not in its quote |
| Whether we were right | Never sees the value we hold | Compares each finding with the pack: `confirmed`, `differs`, `upcoming`, `not-found`. A page that states an older row of ours confirms that row, not the value we hold today |
| Changing the rules | Cannot | Cannot. It writes a proposal. A person merges it or does not. |

No site is on an allow list. The researcher is told what makes a source official (the law itself, or the agency that runs the program), that anything else can only point the way, and that a bill that has not passed is not the law (`src/prompt.ts`).

## The tools of a research session

Besides the [reading browser](../browser#a-browser-that-only-reads), which for research always runs on the `firecrawl` engine:

| Tool | Does |
| --- | --- |
| `save_source` | Keeps the text of the page the model is on, with its address, the time, which browser read it, and a hash. A copy is never written over. |
| `read_pdf` | Does for a PDF what `save_source` does for a page. The browser cannot show a PDF's text, so the PDF is downloaded, read into text, and saved as a source. See [PDFs](#pdfs). |
| `search_source` | Finds words in a saved copy and gives the passages back exactly, so a quote can be copied from a long page. |
| `record_finding` | Hands in one finding. `checkFinding` holds it against the saved copy and refuses it with the reason, while the model still has the page. |
| `finish_research` | Ends the session. Refused until every question has a finding or is listed as not found, with what was tried. |

## Helpers

A session may start helpers. A helper is a [background agent](../background-agents): a second researcher in the same session, with a conversation and a browser of its own. The [orchestrator](../../apps/orchestrator#rule-research) turns helpers on unless told `--no-helpers`. `researchProfile({ helpers: true })` is the switch in code.

Which assignments a cycle has is decided in code, before any model runs. Inside a session, the agent splits the reading by body of law: it starts one helper for each (the state code, the state's regulations, a federal law, another agency), gives each only the questions that law can answer, and reads the agency's own pages itself. Something that turns up later in a law a helper already reads goes to that helper.

Why by body of law: in a run of the same cycle both ways (Gemini Neon, 2026-12-11), sessions with helpers kept 223 findings against 105, 65% of them from the law itself against 53%, in 30 minutes against 49, for $31.63 of model cost against $21.90. The helpers found the sections behind figures that a session alone confirmed from the agency page only. In four cases the law counts the same deadline from a different day than the agency does, which the report lists as `differs` for a person to read.

Three rules keep a helper's work as checkable as the session's own:

1. **Whoever read the page records the finding.** A helper has `save_source`, `read_pdf`, `search_source` and `record_finding`, and its findings go into the same work folder, through the same gate. Each carries the helper's name (`by`). The session's agent is told never to record a figure on a helper's word, and `record_finding` refuses a finding whose saved copy another agent made: to record it, an agent has to open the page and save it itself.
2. **A helper starts fresh and is not told the value.** It gets the question's id, what to find and where to start. It does not see the session's conversation. So its finding is a second reading, not an echo.
3. **One helper for one body of law.** The agent names a helper after what it reads (`ca-ui-code`, `ca-regs`, `federal`) and sends later questions on that law to the same helper, which keeps its history.

What code holds, whatever the model does:

| Limit | Where |
| --- | --- |
| At most 3 helpers at work and 6 in a session (`HELPER_LIMITS`). Each holds a cloud browser that is paid by the minute. | `pi-background-agents` |
| A finding is taken only from a copy its recorder saved. | `record_finding`, in `src/tools.ts` |
| A helper cannot end the session, start helpers of its own, or take more than 500 tool rounds on one piece of work. | its type, in `researchProfile` |
| A script cannot record a finding or end the session. A helper cannot run scripts. | `callers` on the two tools, in `src/tools.ts`, and [`runSession`](../../apps/agent) |
| `finish_research` is refused while a helper is at work or its answer is on its way. | `src/tools.ts` |
| A helper's browser is closed when its work ends, and every browser when the session ends. A helper still at work when the session ends is stopped. | [`runSession`](../../apps/agent) |

The report lists each helper with its answers, findings, steps and cost.

Two sessions, or a session and its helper, often record the same sentence of the same page. When the sessions' work is merged (`mergeWork`), a finding that repeats an earlier one exactly is dropped: the same question, kind, value, unit and day it holds from, the same saved page, and the same quote. The same value from another page, or from other words, is kept. The report says how many were dropped.

A finding is a `figure` (a number, with its unit and the day it holds from when the page gives one) or a `principle` (what the law does, in plain words). Principles are part of the rules: [`Principle`](../leave-rules/src/principle.ts) is a record beside `Param` and `Rule`.

## Scripts

A session with helpers controls more than it reads, so its own agent has [code mode](../../apps/agent): a `codemode` tool that runs a script the agent wrote. The script calls the session's tools, and only what it prints comes back. It is for work with many steps and little to keep: looking through several saved sources for one passage, or starting helpers and waiting for them. A session that works alone has none, and neither has a helper. `--no-codemode` turns it off, and `researchProfile({ codemode })` is the switch in code.

A script can open pages, save them, search saved copies, read PDFs, and start and reach helpers. It cannot record a finding or end the session: `record_finding` and `finish_research` take calls from the model alone. A finding says who publishes a page and what a passage means, and the model has to have read both. The gate on a finding is the same as before, whoever found the passage.

Code mode has been tested with a scripted model, and tried once with a real one on made-up pages. No research cycle has been run with it yet, so whether it finds more, or the same for less, is not known.

## What a cycle leaves

One folder, which is what goes on the branch (`src/cycle.ts`):

```
rules/us-ca/research/2026-12-11/
  report.md            for the reviewer: what disagrees first, then what is new, then what was not found
  records.json         the findings as rule records: confirmed figures, rows that differ, new Params, Principles
  findings.jsonl       every finding as it was handed in and checked
  cycle.json           what was asked, and how each session went
  sources/             a copy of every page a finding quotes
  second-reader.json   added by a reviewer who read each finding against its quote
```

`pnpm check:sources` reads every committed cycle back with no network: each copy matches its hash, each quote is in its copy, each figure's number is in its quote, each record names a copy that holds its quote. It is part of `pnpm check`.

## The proposal

`Proposer` (`src/propose.ts`) is the port. `localBranchProposer` commits the cycle's folder to a new branch of a local repository, in a work tree of its own, and pushes nothing. It refuses a branch that is checked out somewhere, since a commit would move the branch under that checkout's files. The one to come runs in a sandbox with git access, pushes the branch and opens a pull request. The workflow does not change.

## How we know it is accurate

Three measures, each of something real. None uses made-up pages.

1. **Agreement with figures a person checked.** The recheck asks for the pack's own figures with the values hidden. The share of answered figures that agree with the pack is the score. A disagreement is read by a person: it is either the model's mistake, our mistake, or a change in the law, and the report gives the page and the words to tell which.
2. **The gate.** Every finding that is kept has its quote in a saved copy, and for a figure the number in the quote. The count of findings the gate refused shows how often the model tried to write something its page does not say.
3. **A second reading.** A person, or another model, reads each finding's statement against its quote and marks it supported, partly or unsupported. This catches what the gate cannot: a true quote under a statement that says more than the quote does.

What these do not measure: whether something the law says was missed altogether. Coverage is only as good as the questions asked.

## PDFs

Agencies put forms, instructions, fact sheets and tutorials in PDFs, and some figures are only there. EDD's 60-day alert for an earlier claim is one: it is in the SDI Online tutorial and on no web page.

`read_pdf` takes a PDF's address and ends where `save_source` ends, with a saved copy the gate can check a quote against. The copy's header says how the text was read (`via: PDF text by ...`).

| Step | What does it | Cost |
| --- | --- | --- |
| Download | `downloadPdf`: public `https` addresses only, never a host on the research browser's block list, also not by way of a redirect. The file must start as a PDF does. | none |
| Read into text | `openRouterPdfReader`: OpenRouter's `cloudflare-ai` parser, through the same account the model calls use. A PDF that comes back with almost no text is a scan, and is read again with `mistral-ocr`. | The first is free apart from one small model request. OCR is paid by the page. |
| When the site refuses the download (HTTP 403) | `firecrawlPdfReader`: Firecrawl fetches the PDF and gives back its text. Some agency sites refuse a cloud machine's address, the same reason research browses in Firecrawl's browser. Used only after a 403. | about one credit a page |

A PDF's text is what a program read out of it. Lines broken by a column are joined into paragraphs (`reflow`) so a sentence can be searched for and quoted. Tables and side-by-side columns can still come out of order, so a quote from a table may be refused and need another passage.

## Limits

- **PDF text is as good as the parser.** See [PDFs](#pdfs). A figure that is only in a picture inside a PDF is not read unless the OCR pass runs.
- **Sites that refuse a browser.** The legislature's code site and the regulations site refuse a headless browser on a cloud machine, so research sessions run in the [Firecrawl browser](../browser#where-the-browser-runs), where they open. The researcher is still told never to get past a refusal: when a page will not open, it looks for another official page and reports the lead.
- **A page's own date.** A finding carries a day it holds from only when the page states one.
- **Present law only.** Pending bills are left out on purpose.

## Run it

```sh
cd apps/orchestrator
pnpm orchestrator research list
pnpm orchestrator research --model openrouter/deepseek/deepseek-v4-pro-0813
pnpm orchestrator research --model ... --only recheck-us-ca.sdi-1      # one assignment
pnpm orchestrator research --model ... --no-helpers                    # each session works alone
pnpm orchestrator research --model ... --no-codemode                   # a session with helpers writes no scripts
pnpm orchestrator research --model ... --every 30                      # stay running, go again every 30 days
pnpm orchestrator research report rules/us-ca/research/2026-12-11      # after adding second-reader.json
```

The [orchestrator](../../apps/orchestrator#rule-research) hosts it on an engine of its own.

## Tests

```sh
pnpm --filter @claire/rule-research test
```

They cover the code: the saved copy, the gate, the comparison with a pack, the cycle folder and its check, the PDF road against a made-up site and made-up parsers, the branch proposer on a scratch repository, and the workflow with a clock moved by hand. They use no model and no network. A test with made-up pages cannot show that a model reads the real law right, so there is none.
