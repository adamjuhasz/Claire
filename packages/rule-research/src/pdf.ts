/**
 * Reading a PDF.
 *
 * Agencies put a good part of what they say in PDFs: a form's instructions,
 * a fact sheet, a tutorial with screenshots. A browser shows a PDF as a
 * picture of pages, with no text to save. So a PDF takes another road to the
 * same place: it is downloaded, a reader turns it into text, and the text is
 * saved as a source like any page. From there nothing differs. The model
 * quotes from the saved copy and the same code checks the quote.
 *
 * The parts, each a port so a test needs no network:
 *
 * - `downloadPdf` gets the bytes. It keeps the rules the research browser
 *   keeps: public `https` addresses only, and never a host on the block list,
 *   also not by way of a redirect.
 * - A `PdfReader` turns bytes into text. `openRouterPdfReader` asks
 *   OpenRouter, which the model calls already go through. Its free parser
 *   reads a PDF that holds text. A scan holds none, so a near-empty answer is
 *   read again with the OCR parser, which is paid by the page.
 * - A `PdfByAddress` reads a PDF where it is, for a site that will not give
 *   this machine the file. Some agency sites answer a cloud machine's address
 *   with 403, the PDF included. That is why research browses in Firecrawl's
 *   browser, and `firecrawlPdfReader` is the same road for a PDF: Firecrawl
 *   fetches it and gives back its text. It is paid by the page, so it is used
 *   only after our own download was refused.
 */

export class PdfError extends Error {
  override name = "PdfError";
  /** The HTTP status the site gave, when the site's answer is the reason. */
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    if (status !== undefined) this.status = status;
  }
}

export interface PdfText {
  text: string;
  /** The document's own title, when it has one. */
  title?: string;
  pages?: number;
  /** What read it: "OpenRouter cloudflare-ai". Kept with the saved copy. */
  by: string;
  /** What the reading cost, when the reader knows. */
  costUsd?: number;
  /** For a reader paid in credits: how many this took. */
  credits?: number;
  /** Where the PDF was in the end, when the reader followed a redirect. */
  url?: string;
}

export type PdfReader = (pdf: { url: string; bytes: Uint8Array }) => Promise<PdfText>;
/** Reads a PDF where it is, without this machine downloading it. */
export type PdfByAddress = (url: string) => Promise<PdfText>;

export interface DownloadOptions {
  fetch?: typeof fetch;
  /** Hosts never asked for anything: `example.com` also covers every name under it. */
  blockHosts?: readonly string[];
  /** The largest file taken. A PDF past this is refused, not cut. */
  maxBytes?: number;
  timeoutMs?: number;
}

const MAX_PDF_BYTES = 30 * 1024 * 1024;
const MAX_REDIRECTS = 5;

/** The address, when research may ask it for a file. Throws a `PdfError` that says why not. */
export function publicAddress(address: string, blockHosts: readonly string[] = []): URL {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    throw new PdfError(`"${address}" is not an address. Give the PDF's full address, starting with https://.`);
  }
  if (url.protocol !== "https:") throw new PdfError(`Only https addresses are read. "${address}" is not one.`);
  const host = url.hostname.toLowerCase();
  // A name, not a number: research reads the public web, never a machine by its address.
  if (host === "localhost" || /^[\d.]+$/.test(host) || host.includes(":") || !host.includes(".")) throw new PdfError(`"${host}" is not a public site.`);
  if (blockHosts.some((blocked) => host === blocked.toLowerCase() || host.endsWith(`.${blocked.toLowerCase()}`))) throw new PdfError(`Research does not read ${host}.`);
  return url;
}

/** Get a PDF's bytes from a public address. Every hop of a redirect is held to the same rules. */
export async function downloadPdf(address: string, options: DownloadOptions = {}): Promise<{ url: string; bytes: Uint8Array }> {
  const get = options.fetch ?? fetch;
  const most = options.maxBytes ?? MAX_PDF_BYTES;
  let url = publicAddress(address, options.blockHosts ?? []);
  for (let hop = 0; ; hop++) {
    let response: Response;
    try {
      response = await get(url, { redirect: "manual", headers: { accept: "application/pdf,*/*;q=0.5" }, signal: AbortSignal.timeout(options.timeoutMs ?? 60_000) });
    } catch (error) {
      throw new PdfError(`${url.hostname} could not be reached: ${error instanceof Error ? error.message : String(error)}`);
    }
    const next = response.status >= 300 && response.status < 400 ? response.headers.get("location") : null;
    if (next) {
      await response.body?.cancel().catch(() => undefined);
      if (hop >= MAX_REDIRECTS) throw new PdfError(`${address} redirects too many times.`);
      url = publicAddress(new URL(next, url).href, options.blockHosts ?? []);
      continue;
    }
    if (!response.ok) throw new PdfError(`${url.hostname} answered HTTP ${response.status} for that address.`, response.status);
    if (Number(response.headers.get("content-length") ?? 0) > most) throw new PdfError(`That file is larger than ${Math.round(most / 1024 / 1024)} MB and was not read.`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length > most) throw new PdfError(`That file is larger than ${Math.round(most / 1024 / 1024)} MB and was not read.`);
    // A PDF says so in its first bytes. A web page at a ".pdf" address does not.
    if (!new TextDecoder("latin1").decode(bytes.subarray(0, 1024)).includes("%PDF-")) {
      throw new PdfError(`That address did not give a PDF (it gave ${response.headers.get("content-type") ?? "something else"}). If it is a web page, open it in the browser.`);
    }
    return { url: url.href, bytes };
  }
}

/**
 * Text from a PDF, made fit to search and to quote from. A PDF breaks a
 * sentence wherever its column ends, so the lines of one paragraph are joined
 * into one. Headings and list items keep their own line.
 */
export function reflow(text: string): string {
  const own = /^(#{1,6} |[-*] |\d+[.)] |\||!\[)/;
  return text
    .replace(/\r\n?/g, "\n")
    // Control characters a PDF's text layer can carry, and pictures with no address.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/!\[[^\]]*\]\(\s*\)/g, "")
    .split(/\n[ \t]*\n+/)
    .map((block) => {
      const lines: string[] = [];
      for (const raw of block.split("\n")) {
        const line = raw.trim();
        if (!line) continue;
        const last = lines.length - 1;
        if (last < 0 || own.test(line) || /^#{1,6} /.test(lines[last]!)) lines.push(line);
        else lines[last] = `${lines[last]} ${line}`;
      }
      return lines.join("\n");
    })
    .filter(Boolean)
    .join("\n\n");
}

export interface OpenRouterPdfOptions {
  /** Read from `OPENROUTER_API_KEY` when left out. */
  apiKey?: string;
  apiUrl?: string;
  /**
   * The parse rides on a chat request, so a model has to be named. It is
   * asked for one word; a small, cheap one is right.
   */
  model?: string;
  /** Read a PDF with almost no text again with the paid OCR parser. On unless set to false. */
  ocr?: boolean;
  /** Fewer characters than this from the free parser means a scan. */
  minChars?: number;
  fetch?: typeof fetch;
}

export const PDF_PARSE_MODEL = "deepseek/deepseek-v4.1-flash-1017";
type Engine = "cloudflare-ai" | "mistral-ocr";

interface ChatAnswer {
  error?: { message?: string; code?: number | string };
  choices?: Array<{ message?: { annotations?: Array<{ type?: string; file?: { content?: Array<{ type?: string; text?: string }> } }> } }>;
  usage?: { cost?: number; cost_details?: { upstream_inference_cost?: number } };
}

/** The parser's answer, down to the document's own text. */
function documentText(parts: string[]): { text: string; title?: string; pages?: number } {
  let text = parts
    .filter((part) => !/^\s*<\/?file\b[^>]*>\s*$/.test(part))
    .join("\n\n")
    .replace(/^\s*<file\b[^>]*>\s*/, "")
    .replace(/\s*<\/file>\s*$/, "");
  let title: string | undefined;
  // The free parser opens with the file's name and a list of its metadata. Neither is the document.
  const contents = /^## Contents[ \t]*$/m.exec(text);
  if (contents && /^## Metadata[ \t]*$/m.test(text.slice(0, contents.index))) {
    title = /^- (?:dc:title|Title)=(.+)$/m.exec(text.slice(0, contents.index))?.[1]?.trim();
    text = text.slice(contents.index + contents[0].length);
  }
  const pages = text.match(/^### Page \d+[ \t]*$/gm)?.length;
  return { text: reflow(text), ...(title ? { title } : {}), ...(pages ? { pages } : {}) };
}

/** A reader that has OpenRouter parse the PDF. The text comes back beside the model's answer, and only the text is used. */
export function openRouterPdfReader(options: OpenRouterPdfOptions = {}): PdfReader {
  const api = (options.apiUrl ?? "https://openrouter.ai/api/v1").replace(/\/+$/, "");
  const post = options.fetch ?? fetch;

  async function parse(bytes: Uint8Array, engine: Engine): Promise<PdfText> {
    const apiKey = options.apiKey ?? process.env.OPENROUTER_API_KEY;
    if (!apiKey) throw new PdfError("Set OPENROUTER_API_KEY to read PDFs.");
    const body = {
      model: options.model ?? PDF_PARSE_MODEL,
      max_tokens: 8,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: "Reply with the one word: read." },
            { type: "file", file: { filename: "document.pdf", file_data: `data:application/pdf;base64,${Buffer.from(bytes).toString("base64")}` } },
          ],
        },
      ],
      plugins: [{ id: "file-parser", pdf: { engine } }],
    };
    let response: Response;
    try {
      response = await post(`${api}/chat/completions`, { method: "POST", headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(180_000) });
    } catch (error) {
      throw new PdfError(`The PDF parser could not be reached: ${error instanceof Error ? error.message : String(error)}`);
    }
    const answer = (await response.json().catch(() => ({}))) as ChatAnswer;
    if (!response.ok || answer.error) throw new PdfError(`The PDF parser refused the file (HTTP ${response.status}): ${answer.error?.message ?? "no reason given"}`);
    const parts = (answer.choices?.[0]?.message?.annotations ?? []).filter((a) => a.type === "file").flatMap((a) => (a.file?.content ?? []).flatMap((part) => (part.type === "text" && part.text ? [part.text] : [])));
    if (parts.length === 0) throw new PdfError("The PDF parser gave no text back.");
    const costUsd = (answer.usage?.cost ?? 0) + (answer.usage?.cost_details?.upstream_inference_cost ?? 0);
    return { ...documentText(parts), by: `OpenRouter ${engine}`, costUsd };
  }

  return async ({ bytes }) => {
    const first = await parse(bytes, "cloudflare-ai");
    if (first.text.length >= (options.minChars ?? 200) || options.ocr === false) return first;
    const second = await parse(bytes, "mistral-ocr");
    return { ...second, costUsd: (first.costUsd ?? 0) + (second.costUsd ?? 0) };
  };
}

export interface FirecrawlPdfOptions {
  /** Read from `FIRECRAWL_API_KEY` when left out. */
  apiKey?: string;
  apiUrl?: string;
  fetch?: typeof fetch;
}

interface ScrapeAnswer {
  success?: boolean;
  error?: string;
  data?: { markdown?: string; metadata?: { statusCode?: number; contentType?: string; title?: string; numPages?: number; url?: string; creditsUsed?: number } };
}

/** Reads a PDF by having Firecrawl fetch it and give back its text. About one credit a page. */
export function firecrawlPdfReader(options: FirecrawlPdfOptions = {}): PdfByAddress {
  const api = (options.apiUrl ?? "https://api.firecrawl.dev").replace(/\/+$/, "");
  const post = options.fetch ?? fetch;
  return async (url) => {
    const apiKey = options.apiKey ?? process.env.FIRECRAWL_API_KEY;
    if (!apiKey) throw new PdfError("Set FIRECRAWL_API_KEY to read a PDF from a site that refuses this machine.");
    let response: Response;
    try {
      response = await post(`${api}/v2/scrape`, { method: "POST", headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" }, body: JSON.stringify({ url, formats: ["markdown"] }), signal: AbortSignal.timeout(180_000) });
    } catch (error) {
      throw new PdfError(`Firecrawl could not be reached: ${error instanceof Error ? error.message : String(error)}`);
    }
    const answer = (await response.json().catch(() => ({}))) as ScrapeAnswer;
    if (!response.ok || !answer.success) throw new PdfError(`Firecrawl did not read the PDF (HTTP ${response.status}): ${answer.error ?? "no reason given"}`);
    const meta = answer.data?.metadata ?? {};
    if (meta.statusCode !== undefined && meta.statusCode >= 400) throw new PdfError(`The site answered HTTP ${meta.statusCode} to Firecrawl too.`, meta.statusCode);
    if (!/pdf/i.test(meta.contentType ?? "")) throw new PdfError(`That address did not give a PDF (it gave ${meta.contentType ?? "something else"}). If it is a web page, open it in the browser.`);
    return {
      text: reflow(answer.data?.markdown ?? ""),
      ...(meta.title ? { title: meta.title } : {}),
      ...(meta.numPages ? { pages: meta.numPages } : {}),
      ...(meta.creditsUsed !== undefined ? { credits: meta.creditsUsed } : {}),
      ...(meta.url ? { url: meta.url } : {}),
      by: "Firecrawl scrape",
    };
  };
}
