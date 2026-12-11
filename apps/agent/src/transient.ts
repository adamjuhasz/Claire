/**
 * Provider errors that a second try gets past, but that the harness does not
 * know to try again.
 *
 * pi retries a failed model call only when the error's text matches its own
 * list of passing failures (rate limits, 5xx, dropped connections). The list
 * cannot be added to from outside. What can be done is to mark the error
 * before pi reads it: its `afterResponse` hook gets the message "before
 * classification", and the same message is then classified. So an error named
 * here has a phrase added that pi's list does have, and pi's own retry, with
 * its backoff and its count, takes over from the same turn.
 *
 * This leans on the hook being handed the message itself and not a copy, which
 * pi's types do not promise. The session test for it fails if that changes.
 */

/** Add to this only an error that is the provider's or the network's, never one the same request would meet again. */
export const TRANSIENT_ERRORS: readonly RegExp[] = [
  // OpenRouter, when the upstream provider's stream breaks part way through an answer.
  /JSON error injected into SSE stream/i,
];

/** A phrase on pi's list of errors to retry. */
const RETRY_PHRASE = "stream was interrupted";

/** Marks a model error for another try when it is one of `TRANSIENT_ERRORS`. Says whether it did. */
export function markTransient(message: { stopReason?: string; errorMessage?: string }): boolean {
  if (message.stopReason !== "error" || !message.errorMessage) return false;
  if (message.errorMessage.includes(RETRY_PHRASE)) return false;
  if (!TRANSIENT_ERRORS.some((pattern) => pattern.test(message.errorMessage!))) return false;
  message.errorMessage = `${message.errorMessage} (${RETRY_PHRASE})`;
  return true;
}
