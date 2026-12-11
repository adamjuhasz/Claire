/** Named lists of models, so an eval can say `--models default` instead of six long names. */
import { modelName, parseModel, readsPictures, viewSendsPictures, type AgentModel, type PageView } from "@claire/agent";

/**
 * All through OpenRouter, so one key covers every vendor. Each can read
 * pictures, which the screenshot views need.
 */
export const MODEL_SETS: Record<string, string[]> = {
  /** Two from each vendor: its strongest and its mid-priced one. */
  default: [
    "openrouter/anthropic/claude-fable-5.2",
    "openrouter/anthropic/claude-sonnet-5.5",
    "openrouter/openai/gpt-6.2-sol",
    "openrouter/openai/gpt-6.2-astra",
    "openrouter/google/gemini-4-carbon",
    "openrouter/google/gemini-4-hydrogen",
  ],
  /** One strong model from each vendor. */
  top: ["openrouter/anthropic/claude-fable-5.2", "openrouter/openai/gpt-6.2-sol", "openrouter/google/gemini-4-carbon"],
  /** Ten models from six vendors, strong and cheap ones mixed. DeepSeek V4 Pro reads no pictures: use it with dom or accessibility. */
  wide: [
    "openrouter/openai/gpt-6.2-sol",
    "openrouter/openai/gpt-6.1-terra",
    "openrouter/openai/gpt-6-luna",
    "openrouter/deepseek/deepseek-v4.1-flash-1017",
    "openrouter/deepseek/deepseek-v4-pro-0813",
    "openrouter/z-ai/glm-5.3-flash",
    "openrouter/moonshotai/kimi-k3.1-pro",
    "openrouter/google/gemini-4-neon",
    "openrouter/google/gemini-4-hydrogen",
    "openrouter/meta/muse-spark-1.3",
  ],
  /** Cheap and fast, for checking that an eval is set up right before spending on it. */
  smoke: ["openrouter/anthropic/claude-haiku-5.5"],
};

/** A set name, or a comma-separated list of `provider/model[@thinking]`. */
export function resolveModels(text: string): AgentModel[] {
  const names = MODEL_SETS[text] ?? text.split(",").map((part) => part.trim()).filter(Boolean);
  if (names.length === 0) throw new Error("No model was named.");
  return names.map(parseModel);
}

/**
 * Why this model cannot be tried with this page view, or nothing when it can.
 * A view that is a picture, given to a model that reads none, tests nothing.
 */
export function mismatch(model: AgentModel, view: PageView, seesPictures: (model: AgentModel) => boolean = readsPictures): string | undefined {
  if (!viewSendsPictures(view) || seesPictures(model)) return undefined;
  return `${modelName(model)} reads no pictures, and the ${view} view is a picture. Use dom or accessibility with it.`;
}
