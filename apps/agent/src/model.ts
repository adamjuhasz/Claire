/** Writing a model down as one text, and reading it back. */
import type { AgentModel } from "./session.ts";

/**
 * The model that works a website when none is named. A browser session takes
 * many small turns, so it gets the fast, cheap one.
 */
export const DEFAULT_BROWSER_MODEL = "openrouter/deepseek/deepseek-v4.1-flash-1017";

/**
 * The model for control when none is named: sorting free text for a workflow
 * and taking the turns of a loop step. Few turns, each one a decision, so it
 * gets the stronger one.
 */
export const DEFAULT_CONTROL_MODEL = "openrouter/deepseek/deepseek-v4-pro-0813";

/** `openrouter/anthropic/claude-sonnet-5.5@high`: provider, model id, and the thinking level when one is set. */
export function modelName(model: AgentModel): string {
  return `${model.provider}/${model.modelId}${model.thinkingLevel ? `@${model.thinkingLevel}` : ""}`;
}

/** `openrouter/anthropic/claude-sonnet-5.5@high` as its parts. The provider is the first path segment. */
export function parseModel(text: string): AgentModel {
  const [path = "", thinking] = text.trim().split("@");
  const slash = path.indexOf("/");
  if (slash <= 0 || slash === path.length - 1) throw new Error(`"${text}" is not a model. Write it as provider/model, for example openrouter/anthropic/claude-sonnet-5.5.`);
  const levels = ["off", "minimal", "low", "medium", "high", "xhigh"] as const;
  if (thinking !== undefined && !levels.includes(thinking as (typeof levels)[number])) throw new Error(`"${thinking}" is not a thinking level. Use one of: ${levels.join(", ")}.`);
  return { provider: path.slice(0, slash), modelId: path.slice(slash + 1), thinkingLevel: thinking as AgentModel["thinkingLevel"] };
}
