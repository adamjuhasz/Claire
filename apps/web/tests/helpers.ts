import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach } from "vitest";
import type { Mail } from "../src/auth.ts";
import type { Reader } from "../src/documents.ts";
import { Service, type ServiceOptions } from "../src/service.ts";
import type { Case, User } from "../src/store.ts";
import type { Answer } from "../src/survey/questions.ts";

const made: Array<{ service: Service; dir: string }> = [];

afterEach(async () => {
  for (const each of made.splice(0)) {
    await each.service.close();
    rmSync(each.dir, { recursive: true, force: true });
  }
});

/** A service in a folder of its own, with no engine and mail kept in a list. */
export function testService(options: Partial<ServiceOptions> = {}): { service: Service; mail: Mail[]; dir: string } {
  const dir = mkdtempSync(join(tmpdir(), "claire-web-"));
  const mail: Mail[] = [];
  const service = new Service({ dataDir: dir, startUrl: "http://site.test/login", mailer: (one) => void mail.push(one), ...options });
  made.push({ service, dir });
  return { service, mail, dir };
}

export function person(service: Service, email = "maya@example.com"): User {
  return service.store.userFor(email, new Date());
}

/** A reader that finds what it is told to find. */
export const fixedReader =
  (found: Record<string, { value: string; quote: string }>): Reader =>
  async () =>
    found;

/** The answers of a made-up mother, by question. */
export const MOTHER: Record<string, Answer> = {
  name: "Maya L Reyes",
  birthday: "1993-04-17",
  license: { number: "d4410291" },
  mail_address: "1420 Larkspur Ave, Apt 3, Oakland, CA 94610",
  live_there: "yes",
  ssn: "601-55-0142",
  phone: "(510) 555-0118",
  other_names: "no",
  gender: "Female",
  employer: { name: "Golden Poppy Logistics LLC", address: "2150 Harbor Bay Pkwy, Alameda, CA 94502" },
  employer_phone: "5105550142",
  job: "Marketing Coordinator",
  duties: "Desk job.",
  work_kind: ["none"],
  last_day: "2026-12-02",
  pay_while_out: "none",
  share: "yes",
  due: "2026-12-31",
  off_work: "2026-12-03",
  worked_since: "no",
  special: ["none"],
  after_birth: "yes",
  doctor: { name: "Dr. Amara Okafor", phone: "5105550164", practice: "Bayside Women's Health, Oakland" },
  pay_how: "direct_deposit",
  bank: { routing: "123456780", account: "40012398765", type: "Checking" },
  account: "registered",
  login: { email: "Maya.Reyes@example.com", password: "Sunflower#2026x" },
};

/** Answer every question a case is asked, skipping the papers and what may be skipped. */
export function answerAll(service: Service, of: Case, answers: Record<string, Answer> = MOTHER): void {
  for (let i = 0; i < 100; i++) {
    const next = service.survey.state(of).next;
    if (!next) return;
    if (answers[next.id] === undefined) {
      if (!service.survey.skip(of, next.id)) throw new Error(`No answer for ${next.id}.`);
      continue;
    }
    const saved = service.survey.save(of, next.id, answers[next.id]!);
    if (!saved.ok) throw new Error(`${next.id}: ${saved.problem}`);
  }
  throw new Error("The survey did not end.");
}
