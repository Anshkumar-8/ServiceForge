import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { callBackend, ToolError } from "./client.js";
import type { CallBudget } from "./budget.js";
import { cleanError, cleanValue, DATA_HEADER } from "./sanitize.js";

// B3 resources. Both are generated from the live backend, read-only, and pass through the same sanitizer as tool results.
export const CATALOG_URI = "serviceforge://catalog/parts";
export const BRIEF_URI = "serviceforge://session/dispatch-brief";
export const BRIEF_MAX_BYTES = 2048;

type Job = { id: number; technicianId: number; customerName: string; startTime: string; endTime: string; status: string };
type Reservation = { id: number; sku: string; jobId: number; quantity: number };

/** Open (SCHEDULED) jobs that start at or after 12:00 today, as the compact rows a dispatcher needs. Not a store dump. */
export function buildBrief(jobs: Job[], reservations: Reservation[], now: Date = new Date()): Record<string, unknown> {
  const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const afternoon = jobs
    .filter((j) => j.status === "SCHEDULED" && j.startTime.startsWith(day) && j.startTime.slice(11, 13) >= "12")
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  const ids = new Set(afternoon.map((j) => j.id));
  const brief = (jobRows: Job[], resRows: Reservation[], truncated: boolean) => ({
    note: DATA_HEADER,
    window: "today, afternoon (from 12:00)",
    jobs: jobRows.map((j) => ({ id: j.id, technicianId: j.technicianId, customer: j.customerName, start: j.startTime.slice(11, 16), end: j.endTime.slice(11, 16) })),
    reservations: resRows.map((r) => ({ id: r.id, sku: r.sku, jobId: r.jobId, qty: r.quantity })),
    ...(truncated ? { truncated: true } : {}),
  });
  let jobRows = afternoon;
  let resRows = reservations.filter((r) => ids.has(r.jobId));
  let truncated = false;
  // Hard size cap: drop rows from the end until the brief fits.
  while (Buffer.byteLength(JSON.stringify(cleanValue(brief(jobRows, resRows, truncated)))) > BRIEF_MAX_BYTES && (jobRows.length || resRows.length)) {
    truncated = true;
    if (resRows.length) resRows = resRows.slice(0, -1);
    else jobRows = jobRows.slice(0, -1);
  }
  return brief(jobRows, resRows, truncated);
}

export function registerBriefAndCatalog(server: McpServer, budget: CallBudget): void {
  const load = async (key: string, fn: () => Promise<unknown>): Promise<string> => {
    const stop = budget.begin(key);
    if (stop) return stop;
    try {
      const data = await fn();
      budget.succeeded(key);
      return JSON.stringify(cleanValue(data), null, 2);
    } catch (err) {
      budget.failed(key);
      return err instanceof ToolError ? cleanError(err.message) : "unexpected server error";
    }
  };

  server.registerResource(
    "parts-catalog",
    CATALOG_URI,
    {
      title: "Parts catalog",
      description: "Every part with sku, name and quantityOnHand. Use it to turn a part name into the sku that get_part_stock needs.",
      mimeType: "application/json",
    },
    async (uri) => ({
      contents: [{ uri: uri.href, mimeType: "application/json", text: await load("resource:catalog", () => callBackend("/api/parts")) }],
    })
  );

  server.registerResource(
    "dispatch-brief",
    BRIEF_URI,
    {
      title: "Dispatch brief",
      description: "Open jobs starting this afternoon with assignee and part reservations. Under 2 KB. Read it first, then check availability.",
      mimeType: "application/json",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: await load("resource:brief", async () => {
            const [jobs, reservations] = await Promise.all([callBackend("/api/jobs?status=SCHEDULED"), callBackend("/api/reservations")]);
            return buildBrief(jobs as Job[], reservations as Reservation[]);
          }),
        },
      ],
    })
  );
}
