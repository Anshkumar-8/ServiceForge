// Thin HTTP client for the ServiceForge backend. The MCP server is a CLIENT of ServiceForge.
// All failures are turned into short messages the model can act on (never stack traces or bare codes).

export const BASE_URL = (process.env.SERVICEFORGE_BASE_URL ?? "http://localhost:8080").replace(/\/+$/, "");
const TIMEOUT_MS = 5000;

export class ToolError extends Error {}

type Fetch = typeof fetch;

/** Pulls the ApiError message out of a response body, if there is one. */
function messageFrom(body: unknown): string | undefined {
  if (body && typeof body === "object" && "message" in body) {
    const m = (body as { message: unknown }).message;
    if (typeof m === "string" && m.trim()) return m;
  }
  return undefined;
}

/** Maps a non-2xx backend response to an actionable message. */
export function mapHttpError(status: number, body: unknown): string {
  const detail = messageFrom(body);
  switch (status) {
    case 400:
      return `invalid request: ${detail ?? "the backend rejected the input"}. Fix the arguments and try again.`;
    case 404:
      return detail ?? "not found. Check the id or sku and try again.";
    case 409:
      return detail ?? "conflict with the current ServiceForge state.";
    default:
      return `ServiceForge returned an unexpected error (HTTP ${status}). ${detail ?? ""}`.trim();
  }
}

export async function callBackend(
  path: string,
  init: { method?: "GET" | "POST" | "DELETE"; body?: unknown } = {},
  fetchImpl: Fetch = fetch
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetchImpl(`${BASE_URL}${path}`, {
      method: init.method ?? "GET",
      headers: init.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      signal: controller.signal,
    });
    let parsed: unknown = undefined;
    const text = await res.text();
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = undefined;
      }
    }
    if (!res.ok) throw new ToolError(mapHttpError(res.status, parsed));
    return parsed;
  } catch (err) {
    if (err instanceof ToolError) throw err;
    throw new ToolError(
      "ServiceForge at " +
        BASE_URL.replace(/^https?:\/\//, "") +
        " did not respond; is mvn spring-boot:run up?"
    );
  } finally {
    clearTimeout(timer);
  }
}
