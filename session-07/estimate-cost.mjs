// Refund-agent cost estimator. Usage: node estimate-cost.mjs [chatsPerDay] [turnsPerChat] [retryRate]
// Planning numbers only (chars / 4 = tokens). PRICE_* are ASSUMPTIONS in USD per million tokens; use your provider's.
const PRICE_IN = 3, PRICE_OUT = 15;
const SYSTEM_CHARS = 2400, TOOLS_CHARS = 3000, POLICY_CHARS = 8000;   // system prompt, tool definitions, refund policy doc
const USER_CHARS = 400, REPLY_CHARS = 600, TOOL_RESULT_CHARS = 1200;  // per turn
const CEILING_TOKENS_PER_CHAT = 60000;                                 // hard stop per conversation (guardrail 1)
const [chats = 1000, turns = 5, retryRate = 0.1] = process.argv.slice(2).map(Number);
const tok = (chars) => Math.ceil(chars / 4);

function chatCost(zoned) {
  let input = 0, output = 0, history = 0;
  for (let t = 1; t <= turns; t++) {
    const policy = zoned ? tok(1500) : tok(POLICY_CHARS);               // zoned: only the relevant policy excerpt
    input += tok(SYSTEM_CHARS) + tok(TOOLS_CHARS) + policy + history + tok(USER_CHARS) + tok(TOOL_RESULT_CHARS);
    output += tok(REPLY_CHARS);
    history += tok(USER_CHARS) + tok(TOOL_RESULT_CHARS) + tok(REPLY_CHARS); // history is resent every turn (leak 1)
    if (zoned) history = Math.min(history, 1500);                       // fix: summarise old turns into a capped zone
  }
  return { input: Math.round(input * (1 + retryRate)), output: Math.round(output * (1 + retryRate)) };
}
const dollars = (c) => (c.input * PRICE_IN + c.output * PRICE_OUT) / 1e6;

for (const [label, zoned] of [["Naive (full policy, full history)", false], ["Zoned (policy excerpt, capped history)", true]]) {
  const c = chatCost(zoned), total = c.input + c.output;
  console.log(`${label}: ${c.input} in + ${c.output} out = ${total} tokens/chat, ~$${dollars(c).toFixed(4)}` +
    `${total > CEILING_TOKENS_PER_CHAT ? "  OVER CEILING" : ""}`);
  console.log(`  per day (${chats} chats): ${(total * chats / 1e6).toFixed(2)}M tokens, ~$${(dollars(c) * chats).toFixed(2)}`);
}
const stuck = CEILING_TOKENS_PER_CHAT * chats;   // worst case: every chat loops until the per-chat ceiling stops it
console.log(`Runaway loop, all ${chats} chats stuck: capped at ${(stuck / 1e6).toFixed(0)}M tokens, ~$${(stuck * (PRICE_IN * 0.8 + PRICE_OUT * 0.2) / 1e6).toFixed(0)} (no ceiling = open-ended).`);
