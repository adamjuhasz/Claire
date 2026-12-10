export { plan, readResults, reviewEval, runEval, writeSummary, type EvalOptions, type StoredTrial, type TrialSpec } from "./eval.ts";
export { MODEL_SETS, resolveModels } from "./models.ts";
export { quantile, renderMarkdown, summarize, wilson, type Cell, type Disagreement, type Outcomes, type Summary, type TeacherCell } from "./report.ts";
export { diffRecords, fieldKey, ISSUE_KINDS, NOT_RECORDS, readReview, readTrace, recordsOf, review, TEACHER_ROLE, teacherMessage, VERDICTS, worst, type IssueKind, type SiteLogLine, type StepRecord, type TeacherCall, type TeacherInput, type TeacherIssue, type TeacherOptions, type TeacherResult, type TeacherReview, type Verdict } from "./teacher.ts";
export { modelName, parseModel } from "@claire/agent";
export { reviewTrial, runTrial, stagesOf, TEACHER_INPUT, type Claim, type SessionRecord, type StageScore, type StepStats, type TrialMode, type TrialOptions, type TrialResult } from "./trial.ts";
