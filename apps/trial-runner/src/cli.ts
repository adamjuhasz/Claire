#!/usr/bin/env tsx
/**
 * Command line for trials and evals.
 *
 *   pnpm trial  --scenario di-pregnancy-standard --model openrouter/anthropic/claude-haiku-5.5 --view dom
 *   pnpm trial  --scenario journey-pregnancy-leave --model openrouter/anthropic/claude-haiku-5.5
 *   pnpm eval   --scenarios tasks --models default --views dom,screenshot --runs 5
 *   pnpm report --out runs/my-eval
 *   pnpm list
 */
import { join, resolve } from "node:path";
import { PAGE_VIEWS, type PageView } from "@claire/agent";
import { startGym } from "@claire/edd-gym";
import { GymClient } from "@claire/gym-protocol";
import { runEval, writeSummary } from "./eval.ts";
import { MODEL_SETS, resolveModels } from "./models.ts";
import { renderMarkdown } from "./report.ts";
import { modelName } from "@claire/agent";
import { runTrial, type TrialMode } from "./trial.ts";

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

const HELP = `Usage:
  trial   Run one scenario once and print how it went.
            --scenario <id>         (default di-pregnancy-standard)
            --model <provider/model[@thinking]>   (default openrouter/anthropic/claude-haiku-5.5)
            --view <${PAGE_VIEWS.join("|")}>   (default dom)
  eval    Run every scenario with every model and view, several times.
            --scenarios <id,id|tasks|long|short|all>
                                    tasks: every scenario with a defined browser task (the default)
                                    long:  the ones that run over weeks, driven by the workflow engine
                                    short: every one-sitting scenario, with or without a defined task
            --models <model,model|set name>       (default: the set named "default")
            --views <view,view|all>               (default dom)
            --runs <n>                            (default 3)
            --concurrency <n>                     (default 2)
            --resume                              keep the trials already in --out and run the rest
  report  Write summary.md again from the results in --out.
  list    Show the scenarios, model sets and page views.

Options for trial and eval:
  --mode <task|process|request>
                         how a trial is run. Left out, each scenario runs its own way:
                           task     one defined browser task, graded on its report and the site
                                    (every one-sitting scenario that has one)
                           process  the leave workflow drives the scenario and hands out tasks
                                    (the scenarios that run over weeks)
                           request  the agent gets the person's request and decides everything
                                    (the older way; any scenario can be forced into it)
  --triage-model <model> in process mode, the model that sorts free text for the workflow (default: --model)
  --out <dir>            where results go (default runs/<time>)
  --gym <url>            use a gym that is already running, instead of starting one
  --seed <n>             first seed (default 1)
  --max-sessions <n>     request mode: most sessions in one trial (default 16; for a long scenario, its days plus 16)
  --max-cost <dollars>   start nothing further in a trial once its model spend reaches this
  --max-turns <n>        most rounds of tool calls in one session (default 150)
  --session-minutes <n>  real-time limit of one session (default 30)
  --keep-views <n>       newest page views kept in the model's context (default 3)
  --no-shots             do not save a picture after each browser action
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

  if (command === "report") {
    if (!flags.has("out")) throw new Error("report needs --out <dir>.");
    console.log(renderMarkdown(writeSummary(outDir)));
    return;
  }

  const server = flags.has("gym") ? undefined : await startGym();
  const gym = new GymClient({ baseUrl: flag("gym") ?? server!.origin });
  try {
    const scenarios = await gym.listScenarios();
    if (command === "list") {
      console.log("Scenarios:");
      for (const s of scenarios) console.log(`  ${s.id.padEnd(32)} ${s.difficulty.padEnd(7)} ${(s.horizonDays ? `${s.horizonDays} days` : "one sitting").padEnd(11)} ${(s.horizonDays ? "process" : s.definedTask ? "task" : "request").padEnd(8)} ${s.title}`);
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
    const modeText = flag("mode");
    if (modeText !== undefined && !["task", "process", "request"].includes(modeText)) throw new Error(`--mode is one of task, process, request; not "${modeText}".`);
    const mode = modeText as TrialMode | undefined;
    const trial = {
      triageModel: flags.has("triage-model") ? resolveModels(flag("triage-model")!)[0] : undefined,
      maxSessions: num("max-sessions"),
      maxCostUsd: num("max-cost"),
      maxTurns: num("max-turns"),
      sessionTimeoutMs: num("session-minutes") !== undefined ? num("session-minutes")! * 60_000 : undefined,
      keepViews: num("keep-views"),
      headless: !flags.has("headed"),
      showGymNotice: flags.has("show-notice"),
      recordShots: !flags.has("no-shots"),
    };

    if (command === "trial") {
      const [model] = resolveModels(flag("model", "openrouter/anthropic/claude-haiku-5.5")!);
      const [view] = views(flag("view", "dom")!);
      const [scenarioId] = known([flag("scenario", "di-pregnancy-standard")!]);
      console.log(`${scenarioId} with ${modelName(model!)} (${view}). Results: ${outDir}`);
      const result = await runTrial({ ...trial, mode, gym, scenarioId: scenarioId!, model: model!, view: view!, seed: num("seed"), outDir, onProgress: (line) => console.log(line) });
      console.log(`\n${result.status === "error" ? "COULD NOT RUN" : result.passed ? "PASSED" : "FAILED"}  score ${result.score.toFixed(3)}`);
      if (result.error) console.log(`error: ${result.error}`);
      if (result.stages.length > 1) for (const s of result.stages) console.log(`  ${s.stage}: ${s.passed}/${s.total} checks, score ${s.score.toFixed(2)}`);
      if (result.failedChecks.length) console.log(`failed checks: ${result.failedChecks.join(", ")}`);
      if (result.mode === "task") console.log(`report: ${result.report ? JSON.stringify(result.report, null, 1) : "none"}`);
      console.log(`${result.mode} mode: ${result.sessions.length} session(s), ${result.turns} turns, ${result.browserSteps} browser steps, ${result.questions} question(s) to the user`);
      console.log(`tokens: ${result.usage.inputTokens + result.usage.cacheReadTokens + result.usage.cacheWriteTokens} in, ${result.usage.outputTokens} out; cost $${result.usage.costUsd.toFixed(4)}; ${(result.wallMs / 60_000).toFixed(1)} min`);
      if (result.mode === "request") for (const s of result.sessions) console.log(`\nsession ${s.n} (${s.outcome}) said:\n${s.message || "(nothing)"}`);
      else for (const s of result.sessions) console.log(`  ${s.n}. ${s.reasons.join("; ")}: ${s.reported ?? `no report (${s.outcome})`}, ${s.turns} turns, $${s.usage.costUsd.toFixed(3)}`);
      process.exitCode = result.status === "graded" && result.passed ? 0 : 1;
      return;
    }

    if (command === "eval") {
      // Forced into request mode, the natural set is every one-sitting scenario; otherwise the defined tasks.
      const which = flag("scenarios", mode === "request" ? "short" : mode === "process" ? "long" : "tasks")!;
      const ids =
        which === "all"
          ? scenarios.map((s) => s.id)
          : which === "tasks"
            ? scenarios.filter((s) => !s.horizonDays && s.definedTask).map((s) => s.id)
            : which === "short"
              ? scenarios.filter((s) => !s.horizonDays).map((s) => s.id)
              : which === "long"
                ? scenarios.filter((s) => s.horizonDays).map((s) => s.id)
                : known(which.split(",").map((s) => s.trim()));
      if (mode === "task") for (const id of ids) if (!scenarios.find((s) => s.id === id)?.definedTask) throw new Error(`Scenario "${id}" has no defined task, so it cannot run in task mode.`);
      const models = resolveModels(flag("models", "default")!);
      const viewList = views(flag("views", "dom")!);
      const runs = num("runs") ?? 3;
      if (flags.has("out") && !flags.has("resume")) console.log("Note: trials already in --out that were scored are kept and not run again.");
      console.log(`${ids.length} scenario(s) x ${models.length} model(s) x ${viewList.length} view(s) x ${runs} run(s) = ${ids.length * models.length * viewList.length * runs} trials. Results: ${outDir}`);
      const summary = await runEval({ gym, outDir, scenarios: ids, models, views: viewList, runs, mode, seed: num("seed"), concurrency: num("concurrency"), trial, onProgress: (line) => console.log(line) });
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
