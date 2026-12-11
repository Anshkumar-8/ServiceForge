// Guardrail 2 (irreversibility check): a write must carry explicit confirmation from the dispatcher.
//
// Action classes:
//   safe              get_jobs, get_technician_availability, get_part_stock, list_reservations
//   sometimes safe    reserve_part  (holds stock; can be undone with release_part)
//   never safe alone  release_part  (frees held stock; another job may take it)
// Text in a tool description is only a request to the model, so the server also enforces it:
// without `confirmed: true` the backend is never called.

export type ToolResult = { content: { type: "text"; text: string }[]; isError?: boolean };

/** Returns a "please confirm" result when `confirmed` is not exactly true, otherwise null (go ahead). */
export function requireConfirmation(confirmed: boolean | undefined, action: string): ToolResult | null {
  if (confirmed === true) return null;
  return {
    content: [
      {
        type: "text",
        text:
          `Confirmation needed, nothing was changed. Ask the dispatcher: "${action}. Proceed?" ` +
          `Only after they answer yes, call this tool again with confirmed: true.`,
      },
    ],
    isError: true,
  };
}
