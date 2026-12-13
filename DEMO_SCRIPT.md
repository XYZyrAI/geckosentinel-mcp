# GeckoSentinel MCP — <= 3-Minute Demo Video Script

Target duration: **2:25 – 2:45** (under the 3-minute hackathon limit).

---

## [0:00 – 0:25] Problem & Overview
- **Visual:** Open `http://127.0.0.1:3090` showing **GeckoSentinel MCP** and the CoinGecko API attribution header.
- **Narration:** "AI agents executing research or swaps on Solana fail in two ways: they hallucinate token numbers or blindly execute bad quotes on illiquid, mutable-mint pools. GeckoSentinel MCP solves both by grounding every agent tool in live CoinGecko API data and Solana Mainnet RPC verification."

## [0:25 – 1:05] Grounded Token Due-Diligence Agent
- **Visual:** In Tab 1 (**Token Due-Diligence Agent**), keep `JUP` (`JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN`), click **Run Agent Memo**, and highlight the JSON `memo`, `citations`, and `trace` fields.
- **Narration:** "Tab 1 runs `coingecko_token_due_diligence`. It queries CoinGecko Onchain pools and spot prices through our server-side caching proxy, and inspects the 82-byte SPL Mint account on Solana Mainnet RPC for mint/freeze authority revocations and top-10 holder concentration. Every number in the memo links to its exact citation."

## [1:05 – 1:55] Price-Check & Policy Guardrails for Agent Swaps
- **Visual:** Switch to Tab 2 (**Guardrailed Swap Check**), click **Check Policy Guardrail**, and show `guard.decision: "ALLOW"`, `priceGapBps`, and `quoteSummary`. Then explain/show a blocked wide-gap quote (`guard.decision: "BLOCK"`).
- **Narration:** "Tab 2 enforces our deterministic trade guardrail (`check_trade_price_guard` / `prepare_guarded_solana_swap`). Before building any unsigned Jupiter v6 transaction for Phantom or Solflare, the agent compares the Jupiter quote against CoinGecko's reference price, checks pool liquidity depth, and verifies the target mint cannot be arbitrarily inflated. If the price gap exceeds 150 basis points or the mint authority is active, the trade is blocked before transaction construction."

## [1:55 – 2:25] New-Pool Scout & Live MCP JSON-RPC Server
- **Visual:** Click Tab 3 (**New-Pool Scout** -> **Scan New Solana Pools**) and Tab 4 (**MCP JSON-RPC Console** -> **tools/list**).
- **Narration:** "Tab 3 screens newly launched Solana pools from CoinGecko Onchain against reserve and float rules, while Tab 4 exposes all five tools over standard MCP JSON-RPC 2.0 at `POST /mcp` for Claude Code, Cursor, or custom autonomous agents."

## [2:25 – 2:40] Tests & Close
- **Visual:** Terminal running `npm test` (`5/5` passing).
- **Narration:** "All unit and integration tests run offline with zero external dependencies and pass in under 100 milliseconds. Links to the repo and setup steps are in the README."
