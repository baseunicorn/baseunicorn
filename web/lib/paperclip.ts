/**
 * Paperclip integration through its CLI (`paperclipai`), which ships JSON output for every command we use:
 *   company import <path> --target new --new-company-name <brand> --yes --json
 *   agent list -C <companyId> --json
 *   issue create -C <companyId> --title … --description … --assignee-agent-id <ceo> --json
 *   approval list / approve / reject -C <companyId> --json
 * Requires PAPERCLIP_API_BASE. Runs only where a shell is available (docker-compose, self-host), not on Vercel.
 */
import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);

export const paperclipEnabled = () => Boolean(process.env.PAPERCLIP_API_BASE) && process.env.VERCEL !== "1";
export const companyPath = () => process.env.BASEUNICORN_COMPANY_PATH ?? path.resolve(process.cwd(), "..", "company");

function baseArgs() {
  const args = ["--api-base", process.env.PAPERCLIP_API_BASE!, "--json"];
  if (process.env.PAPERCLIP_API_KEY) args.push("--api-key", process.env.PAPERCLIP_API_KEY);
  return args;
}

async function cli(args: string[]): Promise<unknown> {
  const bin = process.env.PAPERCLIP_CLI ?? "npx";
  const pre = bin === "npx" ? ["-y", "paperclipai"] : [];
  const { stdout } = await run(bin, [...pre, ...args, ...baseArgs()], { timeout: 180_000, maxBuffer: 20 * 1024 * 1024 });
  const text = stdout.trim();
  const start = text.search(/[[{]/);
  if (start < 0) throw new Error(`Paperclip CLI returned no JSON: ${text.slice(0, 300)}`);
  return JSON.parse(text.slice(start));
}

/** Depth-first search for the first object that looks like it has an id (and optional predicate). */
function findObj(v: unknown, pred: (o: Record<string, unknown>) => boolean): Record<string, unknown> | null {
  if (Array.isArray(v)) {
    for (const x of v) {
      const r = findObj(x, pred);
      if (r) return r;
    }
  } else if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    if (pred(o)) return o;
    for (const x of Object.values(o)) {
      const r = findObj(x, pred);
      if (r) return r;
    }
  }
  return null;
}
function listOf(v: unknown): Record<string, unknown>[] {
  if (Array.isArray(v)) return v as Record<string, unknown>[];
  if (v && typeof v === "object") for (const x of Object.values(v)) if (Array.isArray(x)) return x as Record<string, unknown>[];
  return [];
}

export async function importCompany(brandName: string): Promise<{ companyId: string; raw: unknown }> {
  const raw = await cli(["company", "import", companyPath(), "--target", "new", "--new-company-name", brandName, "--yes"]);
  const company = findObj(raw, (o) => typeof o.id === "string" && ("name" in o || "slug" in o || "companyId" in o)) ?? findObj(raw, (o) => typeof o.companyId === "string");
  const companyId = (company?.companyId as string) ?? (company?.id as string);
  if (!companyId) throw new Error("Could not read the new company id from Paperclip's response");
  return { companyId, raw };
}

export async function createKickoffTask(companyId: string, title: string, description: string) {
  const agents = listOf(await cli(["agent", "list", "-C", companyId]));
  const ceo = agents.find((a) => a.slug === "brand-ceo" || a.urlKey === "brand-ceo" || a.name === "Brand CEO");
  const args = ["issue", "create", "-C", companyId, "--title", title, "--description", description, "--priority", "high"];
  if (ceo?.id) args.push("--assignee-agent-id", String(ceo.id));
  return cli(args);
}

export type PaperclipApproval = { id: string; title: string; status: string; detail: Record<string, unknown> };
export async function listApprovals(companyId: string): Promise<PaperclipApproval[]> {
  return listOf(await cli(["approval", "list", "-C", companyId])).map((a) => ({
    id: String(a.id),
    title: String(a.title ?? a.summary ?? a.type ?? "Approval request"),
    status: String(a.status ?? "pending"),
    detail: a,
  }));
}
export async function decideApproval(companyId: string, approvalId: string, decision: "approve" | "reject") {
  return cli(["approval", decision, approvalId, "-C", companyId]);
}
