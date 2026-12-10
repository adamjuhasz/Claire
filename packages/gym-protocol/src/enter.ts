/** Getting a browser ready for an episode. */
import type { Episode } from "./types.ts";

export interface EpisodeCookie {
  name: string;
  value: string;
  url: string;
}

/** The cookies that tie a browser to the episode, read from the gym's own entry link. */
export async function enterCookies(episode: Episode, fetchImpl: typeof fetch = fetch): Promise<EpisodeCookie[]> {
  const response = await fetchImpl(episode.enterUrl, { redirect: "manual" });
  const origin = new URL(episode.enterUrl).origin;
  return response.headers
    .getSetCookie()
    .map((line) => line.split(";")[0] ?? "")
    .map((pair) => ({ name: pair.slice(0, pair.indexOf("=")), value: pair.slice(pair.indexOf("=") + 1), url: origin }))
    .filter((cookie) => cookie.name && cookie.value);
}
