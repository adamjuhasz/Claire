/**
 * Leaving the amount of thinking to the provider.
 *
 * A model named without a thinking level (`openrouter/openai/gpt-6-luna`) runs
 * on its provider's own default. pi-ai has no word for that: to it, no level
 * means off, and for a model that can think it writes "off" (or the lowest
 * level the model takes) into the request. So the request is edited on its way
 * out and what it says about thinking is dropped. A model named with a level,
 * `@off` included, is sent as pi-ai builds it.
 *
 * Each request format says it in its own place:
 * - OpenAI style, which OpenRouter takes too: `reasoning` or `reasoning_effort`.
 * - Google: `config.thinkingConfig`, or `generation_config.thinking_level`.
 * - Anthropic: `thinking: { type: "disabled" }`.
 *
 * Only the OpenRouter path has been run against live models. The other
 * formats are covered by tests of the request's shape.
 */
export function leaveThinkingToProvider(payload: unknown): unknown {
  if (!isRecord(payload)) return payload;
  let body = payload;
  if (body.reasoning !== undefined || body.reasoning_effort !== undefined) {
    const { reasoning: _reasoning, reasoning_effort: _effort, ...rest } = body;
    body = rest;
  }
  if (isRecord(body.thinking) && body.thinking.type === "disabled") {
    const { thinking: _thinking, ...rest } = body;
    body = rest;
  }
  if (isRecord(body.config) && body.config.thinkingConfig !== undefined) {
    const { thinkingConfig: _config, ...config } = body.config;
    body = { ...body, config };
  }
  if (isRecord(body.generation_config) && (body.generation_config.thinking_level !== undefined || body.generation_config.thinking_summaries !== undefined)) {
    const { thinking_level: _level, thinking_summaries: _summaries, ...rest } = body.generation_config;
    const { generation_config: _old, ...others } = body;
    body = Object.keys(rest).length > 0 ? { ...others, generation_config: rest } : others;
  }
  return body;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
