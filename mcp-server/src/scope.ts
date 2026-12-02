// Guardrail 5 (scope limits): which tools this server instance may expose.
//   read     -> only safe, read-only tools (default)
//   dispatch -> read tools plus the two write tools (reserve_part, release_part)

export type Scope = "read" | "dispatch";

export const WRITE_TOOLS = ["reserve_part", "release_part"] as const;

/** Unset or empty means "read". Any other unknown value is an error, never silently upgraded to write access. */
export function parseScope(value: string | undefined): Scope {
  const v = (value ?? "").trim().toLowerCase();
  if (v === "" || v === "read") return "read";
  if (v === "dispatch") return "dispatch";
  throw new Error(`invalid SERVICEFORGE_SCOPE '${value}'; use 'read' (default) or 'dispatch'`);
}
