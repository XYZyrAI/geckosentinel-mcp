# Superteam Earn Submission Checklist — Long Tail: AI Agents with CoinGecko Data

- **Listing:** `https://superteam.fun/earn/listing/long-tail-ai-agents-with-coingecko-data/`
- **Deadline:** **December 15, 2026 (23:59 UTC)**

## Pre-Submission Checklist

- [x] **Zero leaked keys:** `.env.example` uses blank placeholders; CoinGecko keys stay strictly server-side.
- [x] **CoinGecko attribution:** Explicit links to `https://www.coingecko.com/en/api` and `https://www.geckoterminal.com` on every UI panel, MCP tool output, and JSON response.
- [x] **Solana integration:** Base58 32-byte validation, 82-byte SPL Mint binary authority decoder, top-10 holder concentration via Solana Mainnet RPC, Phantom/Solflare wallet connect, and non-custodial Jupiter v6 unsigned swap transaction builder gated by policy guardrails.
- [x] **README requirements:** Setup steps, `.env.example`, *"How CoinGecko API Is Used"*, *"How Solana Is Used"*, attribution, and 2 PNG screenshots in `assets/`.
- [x] **Tests pass:** `npm test` (5/5 tests passing, 0 skipped).
- [ ] Push `work/superteam-longtail-ai-agents/` to a public GitHub repository.
- [ ] Record <= 3-minute demo video following `DEMO_SCRIPT.md` and upload to YouTube/Loom/X (publicly viewable).
- [ ] Deploy live instance if sharing a live demo link alongside the GitHub repo.

## Draft Answers for Superteam Earn Submission Form

1. **Public GitHub repository:** `<YOUR_PUBLIC_GITHUB_REPO_URL>`
2. **Demo video (<= 3 min):** `<YOUR_PUBLIC_VIDEO_URL>`
3. **Project name and one-line pitch:** `GeckoSentinel MCP — Grounded Solana token due-diligence, new-pool scout, and CoinGecko price-checked trade guardrail agent over MCP JSON-RPC 2.0.`
4. **What role does Coingecko API play in your project?** `CoinGecko API powers all grounded market intelligence through a server-side caching proxy: /onchain/networks/solana/tokens/{mint}, /pools, /new_pools, /ohlcv/hour, /simple/token_price/solana, and /coins/markets?category=solana-ecosystem supply due-diligence citations, new-pool safety screening, move explanations, and reference prices for the Jupiter quote gap guardrail.`
5. **How does your project use Solana?** `GeckoSentinel inspects Solana Mainnet SPL Mint accounts directly via JSON-RPC (decoding the 82-byte Mint account layout for mintAuthority/freezeAuthority revocations and top-10 holder share via getTokenSupply + getTokenLargestAccounts), connects Phantom/Solflare wallets, and builds non-custodial unsigned Jupiter v6 swap transactions only after CoinGecko + Solana policy guardrails pass.`
6. **Team members' X handles:** `<YOUR_X_HANDLE>`
7. **Any feedback on building with Coingecko API?:** `Pairing CoinGecko /simple/token_price/solana with /onchain/networks/solana/tokens/{mint}/pools provides a reliable cross-check for autonomous agent swap guardrails.`
