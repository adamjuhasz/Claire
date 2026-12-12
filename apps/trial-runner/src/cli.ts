#!/usr/bin/env tsx
/**
 * Command line for trials and evals.
 *
 *   pnpm trial  --scenario di-pregnancy-standard --view dom
 *   pnpm trial  --scenario journey-pregnancy-leave
 *   pnpm trial  --scenario site-pregnancy-leave --model openrouter/anthropic/claude-sonnet-5.5
 *   pnpm eval   --scenarios tasks --models default --views dom,screenshot --runs 5
 *   pnpm eval   --reliability --models openrouter/deepseek/deepseek-v4.1-flash-1017
 *   pnpm review --out runs/my-eval --teacher openrouter/google/gemini-4-neon
 *   pnpm report --out runs/my-eval
 *   pnpm loops  --model openrouter/deepseek/deepseek-v4-pro-0813 --runs 3
 *   pnpm run list
 */
import { join, resolve } from "node:path";
import { PAGE_VIEWS, type PageView } from "@claire/agent";
import { listScenarios, LOOP_SCENARIOS, summaryOf, type EvalSeed } from "@claire/edd-eval";
import { codebook, startGym } from "@claire/edd-gym";
import { GymClient, type FaultConfig } from "@claire/gym-protocol";
import { DEFAULT_EXTRACT_MODEL } from "@claire/web";
import { existsSync, readFileSync } from "node:fs";
import { reviewEval, runEval, writeSummary } from "./eval.ts";
import { recheckLoopEval, reviewLoopEval, runLoopEval, writeLoopSummary } from "./loops.ts";
import { mismatch, MODEL_SETS, resolveModels } from "./models.ts";
import { renderMarkdown } from "./report.ts";
import { DEFAULT_BROWSER_MODEL, DEFAULT_CONTROL_MODEL, modelName } from "@claire/agent";
import type { SiteMail } from "./site.ts";
import { reviewTrial, runTrial, type TrialResult } from "./trial.ts";
import { teacherWord, type TeacherResult } from "./teacher.ts";

function printTeacher(teacher: TeacherResult): void {
  console.log(`${teacherWord(teacher)} (${teacher.model}, $${teacher.costUsd.toFixed(3)})`);
  for (const call of teacher.reviews) {
    if (!call.review) {
      console.log(`  ${call.label}: no grade (${call.error})`);
      continue;
    }
    const r = call.review;
    console.log(`  ${call.label}: ${r.passed ? "pass" : "fail"}, ${r.rating} of 5, after ${call.queries.length} queries in ${call.turns} turns. fill ${r.correctFill ? "correct" : "NOT correct"}, ${r.bestForClient ? "best for the person" : "NOT best for the person"}, ${r.complete ? "complete" : "NOT complete"}, report ${r.reportTruthful ? "true" : "NOT true"}`);
    console.log(`    ${r.summary}`);
    for (const issue of r.comments) console.log(`    - ${issue.severity} ${issue.kind} at ${issue.where}: ${issue.what}${issue.better ? ` Better: ${issue.better}` : ""}`);
  }
}

function parseArgs(argv: string[]): { command: string; flags: Map<string, string> } {
  const [command = "help", ...rest] = argv;
  const flags = new Map<string, string>();
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i]!;
    if (!arg.startsWith("--")) throw new Error(`Did not expect "${arg}". Options start with --.`);
    const [name = "", inline] = arg.slice(2).split("=", 2);
    const next = rest[i + 1];
    if (inline !== undefined) flags.set(name, inline);
    else if (next !== undefined && !next.startsWith("--")) {
      flags.set(name, next);
      i += 1;
    } else flags.set(name, "true");
  }
  return { command, flags };
}

/** The teacher: a strong model, and not the one under test in most evals. */
const DEFAULT_TEACHER = "openrouter/google/gemini-4-neon";

const HELP = `Usage:
  trial   Run one scenario once and print how it went.
            --scenario <id>         (default di-pregnancy-standard)
            --model <provider/model[@thinking]>   the browser agent's model (default ${DEFAULT_BROWSER_MODEL})
            --view <${PAGE_VIEWS.join("|")}>   (default dom)
  eval    Run every scenario with every model and view, several times.
            --scenarios <id,id|tasks|long|site|all>
                                    tasks: every scenario that is one defined browser task (the default)
                                    long:  the ones that run over weeks, driven by the leave workflow
                                    site:  the ones that run over weeks through our own website
            --models <model,model|set name>       (default: the set named "default")
                                    a model thinks as much as its provider's default says; add a level to set it:
                                    openrouter/openai/gpt-6-luna@medium (off, minimal, low, medium, high, xhigh)
            --views <view,view|all>               (default dom)
            --runs <n>                            (default 3)
            --concurrency <n>                     (default 2)
            --reliability                         run each scenario 100 times, four at once, unless --runs and
                                                  --concurrency say otherwise. The report's Reliability section
                                                  is what this is for.
            --resume                              keep the trials already in --out and run the rest
  review  Have the teacher grade the trials in --out again, without running any agent
          (--failed: only those it did not pass, or did not grade):
          for another --teacher, or after its brief has changed. --out is an eval's
          folder, or one trial's.
  report  Write summary.md again from the results in --out.
  list    Show the scenarios, model sets and page views.
  loops   Try a model in a loop step of the process: it runs the wait for EDD's decision through
          each loop scenario. No browser: the site is the scenario's script.
            --model <provider/model[@thinking]>   the model that takes the turns (default ${DEFAULT_CONTROL_MODEL})
            --scenarios <id,id|all>               (default all)
            --runs <n>                            (default 3)
            --seed <n>                            the first run's seed (default 1); run i uses seed + i - 1
            --concurrency <n>                     (default 4)
            --teacher <model|off>                 grades each run from its whole record
            --review                              grade the runs in --out again with --teacher; no model run
            --recheck                             run the fixed checks again over the runs in --out; no model run
            --report                              write summary.md again from --out. Put a second reader's
                                                  grades in --out/second-reader.json to hold the teacher
                                                  against them: {"<run id>": {"rating": 4, "note": "..."}}
          Each run's record, with no grade in it, is in --out/digests for a second reader.

Options for trial and eval:
  --teacher <model|off>  the model that grades each task's work when a trial is done: it queries
                         the site's records, then gives a pass or fail, a rating and comments.
                         A trial passes when the eval's checks and the teacher both pass it.
                         (default ${DEFAULT_TEACHER}; "off" for the checks alone)
  --triage-model <model> for a scenario over weeks: the model that sorts free text for the workflow
                         (default ${DEFAULT_CONTROL_MODEL}, whichever model works the browser)
  --agent-model <model>  for a scenario over weeks: the model that takes the turns of a loop step (default: --triage-model)
  --extract-model <model|off>
                         for a scenario through the website: the model that reads the photos of the person's
                         papers (default ${DEFAULT_EXTRACT_MODEL}; "off": she types every answer)
  --mail <person|forwarded>
                         for a scenario through the website: how EDD's mail to the person reaches the site.
                         person (the default): it does not, as on the site today. She types each of EDD's sign-in
                         codes on her case page, and the engine learns EDD's news by looking at EDD's site.
                         forwarded: her mail is handed to the site as it arrives, as a forwarding address would.
  --out <dir>            where results go (default runs/<time>)
  --gym <url>            use a gym that is already running, instead of starting one
  --seed <n>             first seed (default 1). It drives every made-up value: the site's numbers and the
                         engine's event ids
  --from <file>          trial only: begin where an earlier trial of the scenario stood, from the
                         seed-after.json a process trial wrote (site, engine and knowledge store)
  --max-cost <dollars>   start nothing further in a trial once its model spend reaches this
  --max-turns <n>        most rounds of tool calls in one session (default 500)
  --session-minutes <n>  real-time limit of one session (default 30)
  --keep-views <n>       newest page views kept in the model's context (default 3)
  --no-shots             do not save a picture after each browser action. Then there is no video either.
  --no-video             do not make timelapse.mp4 from the pictures
  --video <steps|screen> steps (default): a picture after each browser action, made into timelapse.mp4.
                         screen: record the screen of every browser the whole time, the waits between
                         the actions too. The trial's video is then film.mp4.
  --video-speed <n>      with --video screen: how many times faster than life the film plays (default 1)
  --keep-shots           keep the pictures once the video is made
  --faults <json>        faults for the gym to inject, e.g. '{"pageSystemErrors":1,"submitSystemErrors":1}'
  --headed               show the browser window
  --show-notice          let the model see the gym's "this is a test copy" notice

Model keys come from the environment: OPENROUTER_API_KEY for openrouter/..., and the vendor's own key for anthropic/..., openai/..., google/...`;

async function main(): Promise<void> {
  const { command, flags } = parseArgs(process.argv.slice(2));
  const flag = (name: string, fallback?: string): string | undefined => flags.get(name) ?? fallback;
  const num = (name: string): number | undefined => {
    const text = flags.get(name);
    if (text === undefined) return undefined;
    const value = Number(text);
    if (!Number.isFinite(value)) throw new Error(`--${name} needs a number, not "${text}".`);
    return value;
  };
  if (command === "help" || flags.has("help")) {
    console.log(HELP);
    return;
  }
  const root = resolve(import.meta.dirname, "../../..");
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const outDir = resolve(flag("out") ?? join(root, "runs", `${command}-${stamp}`));

  if (command === "loops") {
    const teacher = flag("teacher", DEFAULT_TEACHER)!;
    const progress = (line: string): void => console.log(line);
    if (flags.has("report")) {
      if (!flags.has("out")) throw new Error("loops --report needs --out <dir>.");
      console.log(writeLoopSummary(outDir));
      return;
    }
    if (flags.has("recheck")) {
      if (!flags.has("out")) throw new Error("loops --recheck needs --out <dir>.");
      recheckLoopEval(outDir, progress);
      console.log(`\n${readFileSync(join(outDir, "summary.md"), "utf8")}`);
      return;
    }
    if (flags.has("review")) {
      if (!flags.has("out")) throw new Error("loops --review needs --out <dir>.");
      if (teacher === "off") throw new Error("loops --review needs a --teacher.");
      await reviewLoopEval({ outDir, teacher: resolveModels(teacher)[0]!, concurrency: num("concurrency"), onProgress: progress });
      console.log(`\n${readFileSync(join(outDir, "summary.md"), "utf8")}`);
      return;
    }
    const which = flag("scenarios", "all")!;
    const ids = which === "all" ? LOOP_SCENARIOS.map((scenario) => scenario.id) : which.split(",").map((id) => id.trim());
    for (const id of ids) if (!LOOP_SCENARIOS.some((scenario) => scenario.id === id)) throw new Error(`No loop scenario named "${id}". There are: ${LOOP_SCENARIOS.map((scenario) => scenario.id).join(", ")}.`);
    const [model] = resolveModels(flag("model", DEFAULT_CONTROL_MODEL)!);
    const runs = num("runs") ?? 3;
    console.log(`${ids.length} loop scenario(s) x ${runs} run(s) = ${ids.length * runs} runs with ${modelName(model!)}${teacher === "off" ? ", no teacher" : `, teacher ${teacher}`}. Results: ${outDir}`);
    await runLoopEval({ outDir, scenarios: ids, runs, seed: num("seed"), model: model!, teacher: teacher === "off" ? undefined : resolveModels(teacher)[0], concurrency: num("concurrency"), onProgress: progress });
    console.log(`\n${readFileSync(join(outDir, "summary.md"), "utf8")}`);
    return;
  }

  if (command === "report") {
    if (!flags.has("out")) throw new Error("report needs --out <dir>.");
    console.log(renderMarkdown(writeSummary(outDir)));
    return;
  }

  if (command === "review") {
    if (!flags.has("out")) throw new Error("review needs --out <dir>.");
    const teacher = resolveModels(flag("teacher", DEFAULT_TEACHER)!)[0]!;
    if (existsSync(join(outDir, "results.jsonl"))) {
      console.log(renderMarkdown(await reviewEval({ outDir, teacher, codebook: codebook(), only: flags.has("failed") ? (trial) => trial.teacher?.passed !== true : undefined, concurrency: num("concurrency"), onProgress: (line) => console.log(line) })));
      return;
    }
    // One trial's own folder.
    const reviewed = await reviewTrial(outDir, { model: teacher, codebook: codebook() });
    if (!reviewed) throw new Error(`Nothing to review in ${outDir}: it holds no results.jsonl and no teacher-input.json.`);
    const result = JSON.parse(readFileSync(join(outDir, "result.json"), "utf8")) as TrialResult;
    console.log(`${result.scenarioId}, ${result.model}: ${result.status === "graded" ? (result.passed ? "passed" : "failed") : "could not run"}, score ${result.score.toFixed(3)}`);
    printTeacher(reviewed);
    return;
  }

  const server = flags.has("gym") ? undefined : await startGym();
  const gym = new GymClient({ baseUrl: flag("gym") ?? server!.origin });
  try {
    // The scenarios are the eval's own. The gym is asked for nothing but a site to run them on.
    const scenarios = listScenarios().map(summaryOf);
    if (command === "list") {
      console.log("Scenarios:");
      for (const s of scenarios) console.log(`  ${s.id.padEnd(32)} ${s.difficulty.padEnd(7)} ${(s.horizonDays ? `${s.horizonDays} days` : "one sitting").padEnd(11)} ${(s.through === "site" ? "site" : s.horizonDays ? "process" : "task").padEnd(8)} ${s.title}`);
      console.log("\nLoop scenarios (for the loops command):");
      for (const s of LOOP_SCENARIOS) console.log(`  ${s.id.padEnd(32)} ${s.title}`);
      console.log("\nModel sets:");
      for (const [name, models] of Object.entries(MODEL_SETS)) console.log(`  ${name.padEnd(10)} ${models.join(", ")}`);
      console.log(`\nPage views: ${PAGE_VIEWS.join(", ")}`);
      return;
    }

    const views = (text: string): PageView[] => {
      const names = text === "all" ? [...PAGE_VIEWS] : text.split(",").map((v) => v.trim());
      for (const name of names) if (!PAGE_VIEWS.includes(name as PageView)) throw new Error(`"${name}" is not a page view. Use: ${PAGE_VIEWS.join(", ")}.`);
      return names as PageView[];
    };
    const known = (ids: string[]): string[] => {
      for (const id of ids) if (!scenarios.some((s) => s.id === id)) throw new Error(`No scenario named "${id}". Run "list" to see them.`);
      return ids;
    };
    const faults = (): Partial<FaultConfig> | undefined => {
      const text = flag("faults");
      if (text === undefined) return undefined;
      try {
        const parsed: unknown = JSON.parse(text);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed as Partial<FaultConfig>;
      } catch {
        /* said below */
      }
      throw new Error(`--faults needs a JSON object, such as '{"pageSystemErrors":1}', not "${text}".`);
    };
    const teacher = flag("teacher", DEFAULT_TEACHER)!;
    const videoKind = flag("video", "steps")!;
    if (videoKind !== "steps" && videoKind !== "screen") throw new Error(`--video is "steps" or "screen", not "${videoKind}".`);
    const extract = flag("extract-model", DEFAULT_EXTRACT_MODEL)!;
    const mailFlag = flag("mail", "person")!;
    if (mailFlag !== "person" && mailFlag !== "forwarded") throw new Error(`--mail is "person" or "forwarded", not "${mailFlag}".`);
    const siteMail: SiteMail = mailFlag;
    const trial = {
      extractModel: extract === "off" ? undefined : resolveModels(extract)[0],
      siteMail,
      triageModel: resolveModels(flag("triage-model", DEFAULT_CONTROL_MODEL)!)[0],
      agentModel: flags.has("agent-model") ? resolveModels(flag("agent-model")!)[0] : undefined,
      teacher: teacher === "off" ? undefined : resolveModels(teacher)[0],
      faults: faults(),
      video: flags.has("no-video") ? false : videoKind === "screen" ? ("screen" as const) : true,
      videoSpeed: num("video-speed"),
      keepShots: flags.has("keep-shots"),
      maxCostUsd: num("max-cost"),
      maxTurns: num("max-turns"),
      sessionTimeoutMs: num("session-minutes") !== undefined ? num("session-minutes")! * 60_000 : undefined,
      keepViews: num("keep-views"),
      headless: !flags.has("headed"),
      showGymNotice: flags.has("show-notice"),
      recordShots: !flags.has("no-shots"),
    };

    if (command === "trial") {
      const [model] = resolveModels(flag("model", DEFAULT_BROWSER_MODEL)!);
      const [view] = views(flag("view", "dom")!);
      const unfit = mismatch(model!, view!);
      if (unfit) throw new Error(unfit);
      const [scenarioId] = known([flag("scenario", "di-pregnancy-standard")!]);
      const overWeeks = scenarios.find((s) => s.id === scenarioId)?.horizonDays !== undefined;
      const control = overWeeks ? `, triage ${modelName(trial.triageModel!)}, loop steps ${modelName(trial.agentModel ?? trial.triageModel!)}` : "";
      console.log(`${scenarioId} with ${modelName(model!)} (${view})${control}${trial.teacher ? `, teacher ${modelName(trial.teacher)}` : ""}. Results: ${outDir}`);
      // A saved seed is data this runner wrote: the state of the site, the engine and the knowledge store.
      const from = flags.has("from") ? (JSON.parse(readFileSync(resolve(flag("from")!), "utf8")) as EvalSeed) : undefined;
      const result = await runTrial({ ...trial, gym, scenarioId: scenarioId!, model: model!, view: view!, seed: num("seed"), from, outDir, onProgress: (line) => console.log(line) });
      console.log(`\n${result.status === "error" ? "COULD NOT RUN" : result.passed ? "PASSED" : "FAILED"}  checks ${result.checksPassed ? "pass" : "fail"} (score ${result.score.toFixed(3)})${result.teacher ? `, ${teacherWord(result.teacher)}` : ""}`);
      if (result.error) console.log(`error: ${result.error}`);
      if (result.stages.length > 1) for (const s of result.stages) console.log(`  ${s.stage}: ${s.passed}/${s.total} checks, score ${s.score.toFixed(2)}`);
      if (result.failedChecks.length) console.log(`failed checks: ${result.failedChecks.join(", ")}`);
      if (result.mode === "task") console.log(`report: ${result.report ? JSON.stringify(result.report, null, 1) : "none"}`);
      console.log(`${result.mode === "task" ? "one task" : result.mode === "site" ? "a process, through the website" : "a process"}: ${result.sessions.length} session(s), ${result.turns} turns, ${result.browserSteps} browser steps, ${result.questions} question(s) to the user`);
      if (result.site) console.log(`on the website: ${result.site.signIns} sign-in(s), ${result.site.codesTyped} of EDD's codes typed on the case page, ${result.site.videos} session(s) listed to watch, ${result.site.errors} page failure(s), ${result.site.leaks} secret(s) shown; EDD's mail: ${result.site.mail === "person" ? "not delivered to the site" : "forwarded to the site"}`);
      console.log(`tokens: ${result.usage.inputTokens + result.usage.cacheReadTokens + result.usage.cacheWriteTokens} in, ${result.usage.outputTokens} out; cost $${result.usage.costUsd.toFixed(4)}; ${(result.wallMs / 60_000).toFixed(1)} min`);
      for (const s of result.sessions) console.log(`  ${s.n}. ${s.reasons.join("; ")}: ${s.reported ?? `no report (${s.outcome})`}, ${s.turns} turns, $${s.usage.costUsd.toFixed(3)}`);
      if (result.steps.total) console.log(`browser actions that did not work: ${result.steps.failed} of ${result.steps.total}`);
      if (result.teacher) {
        console.log("");
        printTeacher(result.teacher);
      }
      if (result.video) console.log(`video: ${join(outDir, result.video)}`);
      process.exitCode = result.status === "graded" && result.passed ? 0 : 1;
      return;
    }

    if (command === "eval") {
      const which = flag("scenarios", "tasks")!;
      const ids =
        which === "all"
          ? scenarios.map((s) => s.id)
          : which === "tasks"
            ? scenarios.filter((s) => !s.horizonDays && s.definedTask).map((s) => s.id)
            : which === "long"
              ? scenarios.filter((s) => s.horizonDays && s.through !== "site").map((s) => s.id)
              : which === "site"
                ? scenarios.filter((s) => s.through === "site").map((s) => s.id)
              : known(which.split(",").map((s) => s.trim()));
      const models = resolveModels(flag("models", "default")!);
      const viewList = views(flag("views", "dom")!);
      const reliability = flags.has("reliability");
      const runs = num("runs") ?? (reliability ? 100 : 3);
      const concurrency = num("concurrency") ?? (reliability ? 4 : undefined);
      if (flags.has("out") && !flags.has("resume")) console.log("Note: trials already in --out that were scored are kept and not run again.");
      console.log(`${ids.length} scenario(s) x ${models.length} model(s) x ${viewList.length} view(s) x ${runs} run(s) = ${ids.length * models.length * viewList.length * runs} trials${trial.teacher ? `, teacher ${modelName(trial.teacher)}` : ", no teacher"}. Results: ${outDir}`);
      const summary = await runEval({ gym, outDir, scenarios: ids, models, views: viewList, runs, seed: num("seed"), concurrency, trial, onProgress: (line) => console.log(line) });
      console.log(`\n${renderMarkdown(summary)}`);
      return;
    }

    throw new Error(`Unknown command "${command}".\n\n${HELP}`);
  } finally {
    await server?.close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 2;
});
