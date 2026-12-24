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
- **Price-Check Guardrail (`check_trade_price_guard`, `prepare_guarded_solana_swap`)**: Cross-checks Jupiter Swap API v1 execution quotes against CoinGecko reference prices (`/simple/token_price/solana`) and pool liquidity depth, blocking trades when the execution gap exceeds `MAX_PRICE_GAP_BPS` (default `150 bps`).
- **Move Explainer (`explain_token_move`)**: Combines CoinGecko pool OHLCV (`/ohlcv/hour`), buy/sell trade counts, and `/coins/markets?category=solana-ecosystem` benchmark averages.

Supports `COINGECKO_PRO_API_KEY` (`pro-api.coingecko.com`), `COINGECKO_DEMO_API_KEY`, or key-free public CoinGecko/GeckoTerminal fallback.

## How Solana Is Used

- **Solana Mainnet RPC Security Inspection (`src/solana/rpcClient.js`)**: Validates 32-byte Base58 mints (`isValidSolanaAddress`), decodes the raw 82-byte SPL Token Mint binary layout (`parseSplMintAccountData`) to check `mintAuthorityRevoked` / `freezeAuthorityRevoked`, and calculates top-10 holder concentration from `getTokenSupply` + `getTokenLargestAccounts`.
- **Non-Custodial Guardrailed Swaps (`src/solana/jupiterClient.js`, `src/solana/guardrails.js`)**: Never stores private keys; only requests an unsigned Jupiter Swap API v1 swap transaction (`/swap/v1/swap`) or unlocks the integrated Jupiter Plugin Quick-Swap widget for Phantom/Solflare signing after all CoinGecko + Solana RPC policy guardrails return `ALLOW`.

## Attribution

Data powered by [CoinGecko API](https://www.coingecko.com/en/api) & [GeckoTerminal](https://www.geckoterminal.com) + Solana RPC & Jupiter Swap API v1. Explicit CoinGecko attribution is included on every UI panel, MCP tool output, and API response.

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

## Optional: Multi-Chain Portfolio Tracking

*Disclosure: The CoinStats link below is an affiliate link. Upgrading to a paid CoinStats plan through it may earn XYZyrAI a commission at no extra cost to you. This app and its MCP JSON-RPC tool outputs work identically without it (affiliate links are never injected into MCP responses).*

For tracking holdings across Solana, EVM chains, and centralized exchanges, only ever use **watch-only public wallet addresses or read-only exchange API keys** — never import seed phrases or private keys into any tracker.

- **CoinStats** (multi-chain + read-only CEX API tracking, free tier available): [Open CoinStats](https://coinstats.app/r/partner/?utm_source=CoinStatsAffiliate&utm_medium=aff&utm_campaign=inf&utm_id=CoinStatsAffiliate&fpr=xyzyrai-35ccf9) *(affiliate link)*
- **Free Solana-only alternative:** [Jupiter Portfolio](https://jup.ag/portfolio)
- **Free unlimited watch-only SOL + EVM alternative:** [Zerion](https://app.zerion.io/)
