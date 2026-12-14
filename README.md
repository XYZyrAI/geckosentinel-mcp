# GeckoSentinel MCP — Grounded Solana Due-Diligence & Guardrailed Swap Agent

> Superteam Earn × CoinGecko Long Tail Hackathon — **AI Agents with CoinGecko Data** track.
>
> **Live Demo & MCP Server:** https://geckosentinel-mcp.vercel.app (`POST /mcp`, `GET /`)

GeckoSentinel MCP is an autonomous, non-custodial Solana research and trade-safety agent exposing 5 Model Context Protocol (MCP) tools over `POST /mcp` plus an interactive Web Console (`GET /`). Every number in its memos and decisions traces directly to live **CoinGecko API** responses and **Solana Mainnet JSON-RPC** state—never invented.

## Screenshots

![Agent Console & Due Diligence](./assets/agent-console.png)

![Trade Price-Check Guardrail](./assets/trade-guard.png)

![Solana New-Pool Safety Scout](./assets/new-pool-scout.png)

![MCP JSON-RPC 2.0 Console](./assets/mcp-console.png)

## How CoinGecko API Is Used

All CoinGecko requests flow through the server-side caching proxy (`src/proxy/coingeckoClient.js`) so API keys never reach browser clients:

- **Token Due-Diligence (`coingecko_token_due_diligence`)**: Queries `/onchain/networks/solana/tokens/{mint}`, `/pools`, and `/simple/token_price/solana` to gather grounded spot price, 24h change, top DEX reserve depth, and 24h volume with source citations.
- **New-Pool Scout (`solana_new_pool_scout`)**: Screens `/onchain/networks/solana/new_pools` against reserve depth (`>= $25,000`) and float coverage (`reserve / FDV >= 1%`) rules.
- **Price-Check Guardrail (`check_trade_price_guard`, `prepare_guarded_solana_swap`)**: Cross-checks Jupiter v6 execution quotes against CoinGecko reference prices (`/simple/token_price/solana`) and pool liquidity depth, blocking trades when the execution gap exceeds `MAX_PRICE_GAP_BPS` (default `150 bps`).
- **Move Explainer (`explain_token_move`)**: Combines CoinGecko pool OHLCV (`/ohlcv/hour`), buy/sell trade counts, and `/coins/markets?category=solana-ecosystem` benchmark averages.

Supports `COINGECKO_PRO_API_KEY` (`pro-api.coingecko.com`), `COINGECKO_DEMO_API_KEY`, or key-free public CoinGecko/GeckoTerminal fallback.

## How Solana Is Used

- **Solana Mainnet RPC Security Inspection (`src/solana/rpcClient.js`)**: Validates 32-byte Base58 mints (`isValidSolanaAddress`), decodes the raw 82-byte SPL Token Mint binary layout (`parseSplMintAccountData`) to check `mintAuthorityRevoked` / `freezeAuthorityRevoked`, and calculates top-10 holder concentration from `getTokenSupply` + `getTokenLargestAccounts`.
- **Non-Custodial Guardrailed Swaps (`src/solana/jupiterClient.js`, `src/solana/guardrails.js`)**: Never stores private keys; only requests an unsigned Jupiter v6 swap transaction (`/v6/swap`) for Phantom/Solflare signing after all CoinGecko + Solana RPC policy guardrails return `ALLOW`.

## Attribution

Data powered by [CoinGecko API](https://www.coingecko.com/en/api) & [GeckoTerminal](https://www.geckoterminal.com) + Solana RPC & Jupiter v6. Explicit CoinGecko attribution is included on every UI panel, MCP tool output, and API response.

## Setup & Usage

Requires **Node.js 20+**. Zero external npm dependencies required.

```bash
cp .env.example .env
# Optional: add COINGECKO_PRO_API_KEY or COINGECKO_DEMO_API_KEY in .env

# Run unit and integration tests (offline)
npm test

# Start the MCP & Agent Console server (http://127.0.0.1:3090)
npm start
```

### MCP Tools (`POST /mcp`)

1. `coingecko_token_due_diligence`
2. `solana_new_pool_scout`
3. `check_trade_price_guard`
4. `prepare_guarded_solana_swap`
5. `explain_token_move`
