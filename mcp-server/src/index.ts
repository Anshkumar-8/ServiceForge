import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createServer } from "./server.js";
import { parseScope } from "./scope.js";
import { CallBudget, parseMaxCalls } from "./budget.js";

// stdout is the MCP channel on stdio. Never console.log here; use console.error for diagnostics.
let scope;
let maxCalls;
try {
  scope = parseScope(process.env.SERVICEFORGE_SCOPE);
  maxCalls = parseMaxCalls(process.env.MAX_CALLS);
} catch (err) {
  console.error((err as Error).message);
  process.exit(1);
}

await createServer(scope, new CallBudget(maxCalls)).connect(new StdioServerTransport());
console.error(`serviceforge-dispatch MCP server running on stdio (scope: ${scope}, max ${maxCalls} calls)`);
