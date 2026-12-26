/**
 * AEO / GEO static discovery endpoints for GeckoSentinel MCP:
 * `/robots.txt`, `/llms.txt`, `/llms-full.txt`, and `/sitemap.xml`.
 */

export const SITE_ORIGIN = "https://geckosentinel-mcp.vercel.app";
export const REPO_URL = "https://github.com/XYZyrAI/geckosentinel-mcp";
export const LAST_UPDATED = "2026-12-26";

export const AI_BOT_ALLOWLIST = Object.freeze([
  "OAI-SearchBot",
  "GPTBot",
  "ChatGPT-User",
  "PerplexityBot",
  "Perplexity-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "Google-Extended",
  "Googlebot",
  "Bingbot",
  "Applebot-Extended",
]);

export function renderRobotsTxt() {
  const blocks = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /go/",
    "Disallow: /api/telemetry/",
    "",
  ];
  for (const bot of AI_BOT_ALLOWLIST) {
    blocks.push(
      `User-agent: ${bot}`,
      "Allow: /",
      "Disallow: /go/",
      "Disallow: /api/telemetry/",
      ""
    );
  }
  blocks.push(
    `Sitemap: ${SITE_ORIGIN}/sitemap.xml`,
    "# LLM Discovery Index",
    `# llms.txt: ${SITE_ORIGIN}/llms.txt`,
    `# llms-full.txt: ${SITE_ORIGIN}/llms-full.txt`,
    ""
  );
  return blocks.join("\n");
}

export function renderSitemapXml() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE_ORIGIN}/</loc>
    <lastmod>${LAST_UPDATED}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;
}

export function renderLlmsTxt() {
  return `# GeckoSentinel MCP

> Autonomous, non-custodial Solana token due-diligence, new-pool safety scout, and guardrailed swap agent exposing 5 MCP tools over POST /mcp plus an interactive Web Console. Every metric traces to live CoinGecko API data and Solana Mainnet JSON-RPC state.

## Core Endpoints
- [Web Console](${SITE_ORIGIN}/): Interactive token due-diligence memo, price-check guardrail, new-pool scout, and MCP JSON-RPC tester.
- MCP JSON-RPC 2.0 Endpoint: \`POST ${SITE_ORIGIN}/mcp\` (5 tools; 100% affiliate-free JSON responses).
- Referral Fee Readiness: \`GET ${SITE_ORIGIN}/api/referral-config\` (live on-chain ATA & PDA status).
- Health Check: \`GET ${SITE_ORIGIN}/api/health\`.
- [Full Reference](${SITE_ORIGIN}/llms-full.txt): Complete MCP tool specs, policy guardrails, fee disclosures, and REST routes.
- [Source Repository](${REPO_URL}): MIT-licensed Node.js 20+ zero-dependency ESM codebase.

## MCP Tools (Affiliate-Free JSON-RPC)
- \`coingecko_token_due_diligence\`
- \`solana_new_pool_scout\`
- \`check_trade_price_guard\`
- \`prepare_guarded_solana_swap\`
- \`explain_token_move\`

## Key Facts
- Swaps & Fees: Uses Jupiter Swap V2/v1 Router (\`https://api.jup.ag/swap/v1\`: 15 bps / 0.15%, 0% Jupiter cut on initialized WSOL/USDC/USDT ATAs) and Jupiter Plugin Quick-Swap (50 bps / 0.50%, 40 bps net integrator after 20% Jupiter cut). Fails safe to 0 bps if ATAs or referral PDA are uninitialized. Direct \`jup.ag/swap/\` fallback links do not charge on-chain referral fees.
- Non-Custodial: Never stores private keys or seed phrases; users sign in Phantom or Solflare.
- Optional Affiliate Disclosure: Web console footer and README include an FTC-disclosed watch-only CoinStats affiliate link alongside the free Jupiter Portfolio alternative. MCP JSON-RPC tool outputs contain zero affiliate links.
- Sibling Apps: [LongTail Microstructure Terminal](https://longtail-microstructure-terminal.vercel.app/) | [GeckoPulse Studio](https://geckopulse-studio.vercel.app/)
- Builder: [XYZyrAI](https://github.com/XYZyrAI) | [SpecForge](https://specforge.dev)
- Last updated: ${LAST_UPDATED}
`;
}

export function renderLlmsFullTxt() {
  return `# GeckoSentinel MCP — Full Technical Reference

> Grounded Solana token due-diligence, new-pool safety scout, and guardrailed swap agent powered by CoinGecko API, Solana Mainnet JSON-RPC, Jupiter Swap API v1, and Jupiter Plugin Quick-Swap. Zero external npm dependencies; runs on Node.js 20+ and Vercel serverless functions.

- Live Web Console: ${SITE_ORIGIN}/
- MCP Endpoint: \`POST ${SITE_ORIGIN}/mcp\` (protocolVersion \`2025-03-26\`)
- GitHub Repository: ${REPO_URL}
- License: MIT
- Builder: XYZyrAI (https://github.com/XYZyrAI | https://specforge.dev)
- Last updated: ${LAST_UPDATED}

## Architecture Overview
All CoinGecko requests flow through \`src/proxy/coingeckoClient.js\` with TTL caching so API keys remain strictly on the server. When \`COINGECKO_PRO_API_KEY\` is configured, requests route to \`pro-api.coingecko.com/api/v3\`; demo keys route to \`api.coingecko.com/api/v3\`; otherwise requests fall back to public CoinGecko and GeckoTerminal v2 endpoints.

On-chain verification runs in \`src/solana/rpcClient.js\`. It validates 32-byte Base58 Solana mints, decodes raw 82-byte SPL Token Mint binary layouts to check \`mintAuthorityRevoked\` and \`freezeAuthorityRevoked\`, and calculates top-10 holder concentration from \`getTokenSupply\` and \`getTokenLargestAccounts\`.

## MCP Tools (\`POST /mcp\`)
MCP JSON-RPC 2.0 responses are **100% affiliate-free**: zero CoinStats links, zero \`/go/\` redirect URLs, and zero promotional text are injected into tool outputs.

| Tool Name | Required Args | Optional Args | Data Sources & Purpose |
| :--- | :--- | :--- | :--- |
| \`coingecko_token_due_diligence\` | \`mint\` | none | Queries CoinGecko Onchain token/pools, simple token price, and Solana RPC mint/holder state to return a citation-grounded memo and warnings list. |
| \`solana_new_pool_scout\` | none | \`minReserveUsd\` (default \`25000\`) | Screens newly created Solana DEX pools against reserve depth, float coverage (\`reserve / FDV >= 1%\`), and SPL mint/freeze authority flags. |
| \`check_trade_price_guard\` | \`inputMint\`, \`outputMint\`, \`amountAtomic\` | \`inputDecimals\`, \`outputDecimals\`, \`slippageBps\` | Compares a Jupiter Swap API v1 quote against CoinGecko reference price, top pool reserve depth, and SPL mint authority without building a transaction. |
| \`prepare_guarded_solana_swap\` | \`inputMint\`, \`outputMint\`, \`amountAtomic\`, \`userPublicKey\` | \`inputDecimals\`, \`outputDecimals\`, \`slippageBps\` | Runs the same price-check and SPL authority guardrails and returns an unsigned serialized base64 Jupiter swap transaction only when \`guard.allowed === true\`. |
| \`explain_token_move\` | \`mint\` | none | Combines pool OHLCV candles, 24h buy/sell transaction counts, and Solana ecosystem category market averages to explain 24h price action. |

## REST Endpoints
- \`GET /api/health\` — Server status, active CoinGecko mode (\`pro\`, \`demo\`, or \`public\`), Jupiter API base (\`https://api.jup.ag/swap/v1\`), and attribution metadata.
- \`GET /api/referral-config\` — Live on-chain RPC readiness check returning \`router.ready\`, \`plugin.ready\`, configured bps, and net integrator bps (cached 5 minutes on success, 30 seconds on RPC error).
- \`GET /api/due-diligence?mint=<MINT>\` — HTTP wrapper for \`coingecko_token_due_diligence\`.
- \`GET /api/scout?minReserveUsd=25000\` — HTTP wrapper for \`solana_new_pool_scout\`.
- \`GET /api/explain-move?mint=<MINT>\` — HTTP wrapper for \`explain_token_move\`.
- \`POST /api/trade-guard\` — HTTP wrapper for price-check guardrail evaluation and optional unsigned swap transaction construction. Returns HTTP \`200\` on \`ALLOW\` and HTTP \`422\` on \`BLOCK\`.

## Default Deterministic Policy Guardrails
- \`maxTradeUsd\`: \`$500\`
- \`maxSlippageBps\`: \`100 bps\` (\`1.00%\`)
- \`maxPriceGapBps\`: \`150 bps\` (\`1.50%\`, fee-adjusted so disclosed referral fees do not trigger false-positive blocks)
- \`minPoolReserveUsd\`: \`$25,000\`
- \`maxTop10HolderPct\`: \`65%\`
- \`requireRevokedMintAuthority\`: \`true\`

## Honest Swap Fee & Non-Custodial Execution Disclosure
GeckoSentinel MCP is strictly non-custodial. It never accesses private keys or seed phrases; swaps are returned unsigned or launched inside the integrated Jupiter Plugin Quick-Swap widget for Phantom or Solflare wallet signing.

- **Jupiter Swap API v1 Router:** \`15 bps\` (\`0.15%\`) integrator fee with \`0%\` Jupiter protocol cut on initialized WSOL, USDC, and USDT fee token accounts.
- **Jupiter Plugin Quick-Swap (\`plugin.jup.ag/plugin-v1.js\`):** \`50 bps\` (\`0.50%\`) configured referral fee (\`40 bps\` net to integrator after Jupiter's \`20%\` cut) when the referral PDA and fee ATAs are initialized.
- **Fail-Safe Default:** If on-chain fee accounts or the referral PDA cannot be verified, execution automatically falls back to \`0 bps\`.
- **Direct Fallback Links:** Fallback links to \`jup.ag/swap/...\` carry UTM attribution parameters only and do not charge on-chain referral fees (Jupiter fees require the Swap API or Plugin).

## Optional Affiliate Disclosure & Privacy
The Web Console footer and GitHub README offer an optional, FTC-disclosed watch-only CoinStats affiliate link routed transparently via \`/go/coinstats?src=geckosentinel-footer\` alongside the free Solana-only Jupiter Portfolio alternative. Only watch-only public addresses or read-only exchange API keys should ever be used with portfolio trackers — never seed phrases. First-party attribution logs exclude IP addresses, cookies, wallet addresses, and transaction signatures, and filter known bots/crawlers.

## Sibling XYZyrAI Solana Apps
- [LongTail Microstructure Terminal](https://longtail-microstructure-terminal.vercel.app/) — Solana DEX microstructure, slippage, and liquidity analytics ([GitHub](https://github.com/XYZyrAI/longtail-microstructure-terminal)).
- [GeckoPulse Studio](https://geckopulse-studio.vercel.app/) — Solana analytics studio, token comparison, and embeddable pool charts ([GitHub](https://github.com/XYZyrAI/geckopulse-studio)).
`;
}
