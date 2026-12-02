// Guardrail 1 (cost ceiling): stop runaway tool loops before they burn tokens.
//
//   soft warning  at 80% of MAX_CALLS  -> one line on stderr (never stdout)
//   hard stop     at MAX_CALLS         -> every further call returns "budget used, ask the dispatcher"
//   retry cap     same call failing 3x -> "needs a human decision", no further attempts of that exact call
// A new server process (a new chat session in the host) starts with a fresh budget.

export const DEFAULT_MAX_CALLS = 100;
export const MAX_REPEAT_FAILURES = 3;

export function parseMaxCalls(value: string | undefined): number {
  if (value === undefined || value.trim() === "") return DEFAULT_MAX_CALLS;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) {
    throw new Error(`invalid MAX_CALLS '${value}'; use a whole number of at least 1 (default ${DEFAULT_MAX_CALLS})`);
  }
  return n;
}

export class CallBudget {
  private used = 0;
  private warned = false;
  private failures = new Map<string, number>();

  constructor(
    readonly maxCalls: number = DEFAULT_MAX_CALLS,
    private readonly warn: (msg: string) => void = (m) => console.error(m)
  ) {}

  get callsUsed(): number {
    return this.used;
  }

  /** Call before doing any work. Returns a message to hand to the model if the call must not run, otherwise null. */
  begin(key: string): string | null {
    if (this.used >= this.maxCalls) {
      return (
        `Call budget used (${this.maxCalls} calls this session). Stop calling tools and tell the dispatcher; ` +
        `they can restart the session to continue.`
      );
    }
    if ((this.failures.get(key) ?? 0) >= MAX_REPEAT_FAILURES) {
      return (
        `This exact call already failed ${MAX_REPEAT_FAILURES} times. Do not retry it. ` +
        `Tell the dispatcher what failed and ask what to do next.`
      );
    }
    this.used++;
    if (!this.warned && this.used >= Math.ceil(this.maxCalls * 0.8)) {
      this.warned = true;
      this.warn(`budget warning: ${this.used} of ${this.maxCalls} calls used (80%)`);
    }
    return null;
  }

  succeeded(key: string): void {
    this.failures.delete(key);
  }

  failed(key: string): void {
    this.failures.set(key, (this.failures.get(key) ?? 0) + 1);
  }
}
