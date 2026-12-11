/**
 * How a research cycle's result is put in front of a person.
 *
 * Research never changes the rules. It proposes: the cycle's folder goes onto
 * a branch of its own, and a person reviews the branch and merges it or does
 * not. `Proposer` is that step as a port, so what stands behind it can change.
 *
 * Today one thing stands behind it: `localBranchProposer`, which commits the
 * folder to a new branch of a repository on this machine and pushes nothing.
 * The one to come runs in a sandbox with its own git access, pushes the
 * branch and opens a pull request. The workflow will not know the difference.
 */
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export interface Proposal {
  /** The branch to put it on. Made when it is not there. */
  branch: string;
  /** The first line of the commit, and of a pull request. */
  title: string;
  /** The rest of it: what a reviewer should read first. */
  body: string;
  /** The folder with the files, on this machine. */
  from: string;
  /** Where the files go in the repository, from its top: `rules/us-ca/research/2026-12-11`. */
  into: string;
}

export interface ProposalResult {
  /** `local-branch`: a commit on a branch on this machine, not pushed. `pull-request`: pushed, with a request to merge. */
  kind: "local-branch" | "pull-request";
  branch: string;
  /** The commit that holds the proposal. Empty when the branch already held exactly these files. */
  commit: string;
  into: string;
  pushed: boolean;
  /** The pull request, when there is one. */
  url?: string;
}

export interface Proposer {
  propose(proposal: Proposal): Promise<ProposalResult>;
}

const BRANCH = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/;
const PATH = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/;

export interface LocalBranchOptions {
  /** A git repository on this machine. Its checked-out files are not touched. */
  repo: string;
  /** What a new branch starts from. Default: the repository's current commit. */
  base?: string;
  author?: { name: string; email: string };
}

/**
 * Commits a proposal to a branch of a local repository, in a work tree of its
 * own beside the repository's, so whatever is checked out there stays as it
 * is. Nothing is pushed.
 */
export function localBranchProposer(options: LocalBranchOptions): Proposer {
  const author = options.author ?? { name: "Claire rule research", email: "rule-research@claire.invalid" };
  const git = (cwd: string, args: string[]): string => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  const has = (cwd: string, args: string[]): boolean => {
    try {
      git(cwd, args);
      return true;
    } catch {
      return false;
    }
  };
  return {
    async propose(proposal) {
      if (!BRANCH.test(proposal.branch) || proposal.branch.includes("..")) throw new Error(`"${proposal.branch}" is not a branch name this proposer takes.`);
      if (!PATH.test(proposal.into) || proposal.into.includes("..")) throw new Error(`"${proposal.into}" is not a path inside the repository.`);
      const tree = mkdtempSync(join(tmpdir(), "claire-proposal-"));
      const exists = has(options.repo, ["rev-parse", "--verify", "--quiet", `refs/heads/${proposal.branch}`]);
      // A work tree whose folder is gone, left by a run that was cut off, no longer holds its branch.
      git(options.repo, ["worktree", "prune"]);
      // A commit here would move a checked-out branch under the files of whoever has it open, so that is refused.
      const open = git(options.repo, ["worktree", "list", "--porcelain"]).split("\n\n").find((entry) => entry.split("\n").includes(`branch refs/heads/${proposal.branch}`));
      if (open) throw new Error(`The branch ${proposal.branch} is checked out at ${open.split("\n")[0]!.replace(/^worktree /, "")}. Check out another branch there, then propose again.`);
      git(options.repo, exists ? ["worktree", "add", tree, proposal.branch] : ["worktree", "add", "-b", proposal.branch, tree, options.base ?? "HEAD"]);
      try {
        rmSync(join(tree, proposal.into), { recursive: true, force: true });
        cpSync(proposal.from, join(tree, proposal.into), { recursive: true });
        git(tree, ["add", "--all", "--", proposal.into]);
        if (has(tree, ["diff", "--cached", "--quiet"])) return { kind: "local-branch", branch: proposal.branch, commit: "", into: proposal.into, pushed: false };
        git(tree, ["-c", `user.name=${author.name}`, "-c", `user.email=${author.email}`, "-c", "commit.gpgsign=false", "commit", "--quiet", "-m", proposal.title, "-m", proposal.body]);
        return { kind: "local-branch", branch: proposal.branch, commit: git(tree, ["rev-parse", "HEAD"]), into: proposal.into, pushed: false };
      } finally {
        git(options.repo, ["worktree", "remove", "--force", tree]);
      }
    },
  };
}
