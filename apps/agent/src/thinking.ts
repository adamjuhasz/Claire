/**
 * Leaving the amount of thinking to the provider.
 *
 * A model named without a thinking level (`openrouter/openai/gpt-6-luna`) runs
 * on its provider's own default. pi-ai has no word for that: to it, no level
 * means off, and for a model that can be switched off it writes that into the
 * request. So the request is edited on its way out and the field is dropped.
 * A model named with a level, `@off` included, is sent as pi-ai builds it.
 *
 * The fields are those of the OpenAI-style request, which OpenRouter takes too.
 * The Anthropic and Google request formats say nothing about thinking when it
 * is off, so there is nothing to drop from them.
 */
export function leaveThinkingToProvider(payload: unknown): unknown {
  if (payload === null || typeof payload !== "object" || Array.isArray(payload)) return payload;
  const body = payload as Record<string, unknown>;
  if (body.reasoning === undefined && body.reasoning_effort === undefined) return payload;
  const { reasoning: _reasoning, reasoning_effort: _effort, ...rest } = body;
  return rest;
}
