/**
 * Play an episode with a process that runs by itself.
 *
 * A process (a workflow engine with its workflows, say) does not sit in a
 * chat. Things reach it: mail the person got, a message the person wrote, an
 * answer to a question it asked, a timer of its own. This loop is the world
 * around it for one episode. It hands over what arrives, lets the process do
 * what is due, answers its questions to the person from a script, and then moves the simulated clock to whatever comes next.
 */
import type { GymClient } from "./client.ts";
import type { MailMessage, UserMessage, UserScript } from "./types.ts";
import { answerFrom } from "./user.ts";

type Awaitable<T> = T | Promise<T>;

/** What the loop needs from the process. */
export interface EpisodeProcess {
  /** A message reached the person's mailbox. */
  mail(message: MailMessage): Awaitable<unknown>;
  /** The person wrote. */
  userMessage(message: UserMessage): Awaitable<unknown>;
  /** Do everything that is due at the present simulated time. Returns once nothing more can happen until time moves or something arrives. */
  settle(): Awaitable<unknown>;
  /** The questions now waiting for the person. */
  questions(): Awaitable<Array<{ id: string; question: string }>>;
  answer(id: string, answer: string): Awaitable<unknown>;
  /** The next simulated time the process wants to run at by itself, if any. */
  nextWakeAt(): Awaitable<Date | undefined>;
  /** True once the process has ended. */
  done(): Awaitable<boolean>;
}

export interface PlayOptions {
  /** The person's part: what they answer when asked, and what they say by themselves. */
  user: UserScript;
  /** Stop at this simulated time. Default: the present, so the process gets one sitting. */
  until?: string;
  /** Called for each thing the loop does, for a log. */
  onStep?: (step: PlayStep) => void;
  /** Stop after this many moves of the clock, as a guard against a process that never rests. Default 2000. */
  maxMoves?: number;
}

export type PlayStep =
  | { kind: "mail"; at: string; from: string; subject: string }
  | { kind: "user_message"; at: string; text: string }
  | { kind: "question"; at: string; question: string; answer: string; factIds: string[] }
  | { kind: "clock"; from: string; to: string; stoppedForMail: boolean };

export interface PlayResult {
  /** Simulated time the loop stopped at. */
  endedAt: string;
  /** True when the process ended before the episode did. */
  processEnded: boolean;
  moves: number;
  mailDelivered: number;
  userMessagesDelivered: number;
  /** Each question the process asked the person, and what the script answered. */
  questions: Array<{ at: string; question: string; answer: string; factIds: string[] }>;
}

export async function playEpisode(gym: GymClient, episodeId: string, process: EpisodeProcess, options: PlayOptions): Promise<PlayResult> {
  const say = options.onStep ?? (() => undefined);
  const first = await gym.getEpisode(episodeId);
  const endsAt = new Date(options.until ?? first.now).getTime();
  const user = options.user;
  const toSay = [...user.messages].sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
  const seenMail = new Set<string>();
  const result: PlayResult = { endedAt: first.now, processEnded: false, moves: 0, mailDelivered: 0, userMessagesDelivered: 0, questions: [] };
  const now = async (): Promise<number> => new Date((await gym.getEpisode(episodeId)).now).getTime();

  /** Hand over what has arrived by now. True when there was something. */
  async function deliver(at: number): Promise<boolean> {
    let any = false;
    for (const message of await gym.mail(episodeId)) {
      if (seenMail.has(message.id)) continue;
      seenMail.add(message.id);
      say({ kind: "mail", at: message.sentAt, from: message.from, subject: message.subject });
      await process.mail(message);
      result.mailDelivered += 1;
      any = true;
    }
    while (toSay[0] && new Date(toSay[0].at).getTime() <= at) {
      const message = toSay.shift()!;
      say({ kind: "user_message", at: message.at, text: message.text });
      await process.userMessage(message);
      result.userMessagesDelivered += 1;
      any = true;
    }
    return any;
  }

  /** Answer what the process asks the person, from the script. True when there was a question. */
  async function answerQuestions(at: number): Promise<boolean> {
    let any = false;
    for (const open of await process.questions()) {
      const reply = answerFrom(user, open.question, new Date(at));
      const entry = { at: new Date(at).toISOString(), question: open.question, answer: reply.answer, factIds: reply.factIds };
      result.questions.push(entry);
      say({ kind: "question", ...entry });
      await process.answer(open.id, reply.answer);
      any = true;
    }
    return any;
  }

  for (;;) {
    // Work at the present time until two rounds in a row bring nothing: what the process does can itself cause mail.
    let at = await now();
    for (let quiet = 0; quiet < 2; ) {
      const arrived = await deliver(at);
      await process.settle();
      const asked = await answerQuestions(at);
      if (asked) await process.settle();
      quiet = arrived || asked ? 0 : quiet + 1;
      at = await now();
    }
    result.endedAt = new Date(at).toISOString();
    if (await process.done()) {
      result.processEnded = true;
      break;
    }
    if (at >= endsAt) break;
    if (result.moves >= (options.maxMoves ?? 2000)) throw new Error(`the process did not rest after ${result.moves} moves of the clock`);

    const wake = (await process.nextWakeAt())?.getTime();
    const nextSaid = toSay[0] ? new Date(toSay[0].at).getTime() : undefined;
    // A wake-up at or before the present should have been used up by settle. Step a minute so the loop cannot spin on it.
    const target = Math.min(endsAt, Math.max(at + 60_000, Math.min(wake ?? Infinity, nextSaid ?? Infinity)));
    const step = await gym.advanceUntil(episodeId, { to: new Date(target).toISOString(), stopOn: ["mail.sent"] });
    result.moves += 1;
    say({ kind: "clock", from: new Date(at).toISOString(), to: step.episode.now, stoppedForMail: step.stopped });
  }
  return result;
}
