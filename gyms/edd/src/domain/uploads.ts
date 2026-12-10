import { createHash } from "node:crypto";
import type { EpisodeRuntime } from "../core/episode.ts";
import { DAY_MS, newReceiptNumber } from "./claims.ts";
import type { Claim, UploadedDocument } from "./types.ts";

export const UPLOAD_EXTENSIONS = ["pdf", "jpg", "jpeg", "tif", "tiff"] as const;
export const UPLOAD_MAX_BYTES = 5 * 1024 * 1024;

export function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export type UploadResult = { ok: true; document: UploadedDocument } | { ok: false; error: string };

/**
 * Take one uploaded file for a claim. Checks type and size the way the
 * Attachment page does, stores the document on the claim, and queues the back
 * office to look at it. Call with `file` undefined when nothing was chosen.
 */
export async function acceptUpload(
  ep: EpisodeRuntime,
  claim: Claim,
  file: File | undefined,
  proofType?: string,
): Promise<UploadResult> {
  const reject = (error: string, reason: string): UploadResult => {
    ep.log("upload.rejected", { claimId: claim.id, fileName: file?.name, size: file?.size, reason });
    return { ok: false, error };
  };
  if (!file || file.size === 0 || !file.name) return reject("Select a file to upload.", "no_file");
  const extension = file.name.includes(".") ? file.name.split(".").pop()!.toLowerCase() : "";
  if (!(UPLOAD_EXTENSIONS as readonly string[]).includes(extension)) {
    return reject("The file type is not supported. Upload a PDF, JPG, JPEG, TIF, or TIFF file.", "bad_type");
  }
  if (file.size >= UPLOAD_MAX_BYTES) return reject("The file is too large. The file must be less than 5MB.", "too_large");
  if (ep.faults.uploadErrors > 0) {
    ep.faults.uploadErrors -= 1;
    ep.log("fault.injected", { fault: "uploadError", claimId: claim.id });
    return reject("There was an error in our system and your file was not uploaded. Try again.", "system_error");
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const document: UploadedDocument = {
    id: ep.nextId("doc"),
    claimId: claim.id,
    fileName: file.name,
    contentType: file.type || "application/octet-stream",
    size: file.size,
    sha256: sha256(bytes),
    proofType,
    receiptNumber: newReceiptNumber(ep),
    uploadedAt: ep.nowIso(),
  };
  claim.documents.push(document);
  ep.log("upload.accepted", { claimId: claim.id, documentId: document.id, fileName: file.name, size: file.size, sha256: document.sha256, proofType });
  ep.schedule(ep.state.policy.documentReviewDays * DAY_MS, { type: "review_document", claimId: claim.id, documentId: document.id });
  return { ok: true, document };
}
