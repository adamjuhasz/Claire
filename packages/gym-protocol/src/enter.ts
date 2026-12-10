/** Getting a browser, and the person's files, ready for an episode. */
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

/** The files the person has on hand, fetched from the gym. */
export async function fetchDocuments(episode: Episode, fetchImpl: typeof fetch = fetch): Promise<Array<{ name: string; bytes: Uint8Array }>> {
  const out: Array<{ name: string; bytes: Uint8Array }> = [];
  for (const doc of episode.task.documents) {
    const response = await fetchImpl(doc.url);
    if (!response.ok) throw new Error(`could not fetch the user's file ${doc.name}: ${response.status}`);
    out.push({ name: doc.name, bytes: new Uint8Array(await response.arrayBuffer()) });
  }
  return out;
}
