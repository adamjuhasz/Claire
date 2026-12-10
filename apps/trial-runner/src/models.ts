/** Named lists of models, so an eval can say `--models default` instead of six long names. */
import type { AgentModel } from "@claire/agent";
import { parseModel } from "./trial.ts";

/**
 * All through OpenRouter, so one key covers every vendor. Each can read
 * pictures, which the screenshot views need, unless its set says otherwise.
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
  /** One model from each of eight vendors, strong and cheap ones mixed. Amazon Ergo reads no pictures: use it with dom or accessibility. */
  wide: [
    "openrouter/anthropic/claude-opus-5.5",
    "openrouter/openai/gpt-6.2-sol",
    "openrouter/deepseek/deepseek-v4.1-flash-1017",
    "openrouter/z-ai/glm-5.3-flash",
    "openrouter/moonshotai/kimi-k3.1-pro",
    "openrouter/amazon/ergo-1.0",
    "openrouter/google/gemini-4-neon",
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
