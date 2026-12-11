/**
 * A principle: what the law does, in plain words, under the figures and the
 * rules. Which law creates a program, who runs it, who it covers, what it
 * protects, and how one program meets another.
 *
 * A figure says "7 days" and a rule works out a date. A principle says why
 * there is a waiting period at all, and where the law says so. It decides
 * nothing by itself. It is what a person, or a model, reads to understand a
 * case no rule covers, and what a new rule is checked against.
 */
import type { IsoDate, Source } from "./source.ts";

export interface Principle {
  /** Jurisdiction first: "us-ca.pdl.what-it-protects". */
  id: string;
  /** A few words: "What Pregnancy Disability Leave protects". */
  label: string;
  /** The principle itself, in one or two plain sentences. */
  text: string;
  source: Source;
  /** The day it holds from, where the source says. */
  from?: IsoDate;
}
