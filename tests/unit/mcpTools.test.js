import test from "node:test";
import assert from "node:assert/strict";
import { MCP_TOOLS, handleMcpRpc } from "../../src/mcp/server.js";

const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const JUP_MINT = "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN";
const WALLET = "GsbwXfJraMomNxBcjYLcG3mxkBUiyWXAB32fGbSQQRdW";

function makeDeps({ quoteOutAmount = "99500000", mintAuthorityRevoked = true } = {}) {
  const pool = {
    id: "solana_PoolJup",
    attributes: {
      address: "PoolJup",
      name: "JUP / USDC",
      base_token_price_usd: "1.0",
      fdv_usd: "1000000000",
      reserve_in_usd: "5000000",
      volume_usd: { h24: "2000000" },
      price_change_percentage: { h24: "6.4" },
      transactions: { h24: { buys: 420, sells: 310 } },
    },
    relationships: {
      base_token: { data: { id: `solana_${JUP_MINT}` } },
      dex: { data: { id: "raydium" } },
    },
  };

  return {
    coingecko: {
      mode: "pro",
      getSolanaToken: async () => ({ data: { attributes: { symbol: "JUP" } } }),
      getSolanaTokenPools: async () => ({ data: [pool] }),
      getSolanaNewPools: async () => ({ data: [pool] }),
      getPoolOhlcv: async () => ({ data: { attributes: { ohlcv_list: [[1797084000, 0.95, 1.02, 0.94, 1.0, 90000]] } } }),
      getSimpleSolanaTokenPrices: async () => ({
        [USDC_MINT]: { usd: 1.0, usd_24h_change: 0.0 },
        [JUP_MINT]: { usd: 1.0, usd_24h_change: 6.4 },
      }),
    },
    solanaRpc: {
      inspectMint: async (mint) => ({
        mintAddress: mint,
        mintAuthorityRevoked,
        freezeAuthorityRevoked: true,
        top10ConcentrationPct: 34.5,
      }),
    },
    jupiter: {
      getQuote: async () => ({ inAmount: "100000000", outAmount: quoteOutAmount }),
      buildSwapTransaction: async () => ({ swapTransaction: "BASE64_UNSIGNED_SOLANA_TX" }),
    },
  };
}

test("MCP server initializes, lists all 5 tools, and executes due-diligence & guarded swap", async () => {
  const deps = makeDeps();
  const init = await handleMcpRpc({ jsonrpc: "2.0", id: 1, method: "initialize" }, deps);
  assert.equal(init.result.serverInfo.name, "geckosentinel-mcp-agent");

  const listed = await handleMcpRpc({ jsonrpc: "2.0", id: 2, method: "tools/list" }, deps);
  assert.equal(listed.result.tools.length, MCP_TOOLS.length);

  const dd = await handleMcpRpc(
    {
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "coingecko_token_due_diligence", arguments: { mint: JUP_MINT } },
    },
    deps
  );
  assert.equal(dd.result.isError, false);
  const ddJson = JSON.parse(dd.result.content[0].text);
  assert.ok(ddJson.memo.includes("CLEAR"));
  assert.equal(ddJson.citations.length, 2);

  // Swap passes guardrails -> returns unsigned transaction
  const swapOk = await handleMcpRpc(
    {
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: {
        name: "prepare_guarded_solana_swap",
        arguments: {
          inputMint: USDC_MINT,
          outputMint: JUP_MINT,
          amountAtomic: "100000000",
          userPublicKey: WALLET,
        },
      },
    },
    deps
  );
  const swapOkJson = JSON.parse(swapOk.result.content[0].text);
  assert.equal(swapOkJson.guard.allowed, true);
  assert.equal(swapOkJson.swapTransaction, "BASE64_UNSIGNED_SOLANA_TX");

  // Bad Jupiter quote (10% worse than CoinGecko) -> BLOCKED before swap tx construction
  const badDeps = makeDeps({ quoteOutAmount: "88000000" });
  const swapBlocked = await handleMcpRpc(
    {
      jsonrpc: "2.0",
      id: 5,
      method: "tools/call",
      params: {
        name: "prepare_guarded_solana_swap",
        arguments: {
          inputMint: USDC_MINT,
          outputMint: JUP_MINT,
          amountAtomic: "100000000",
          userPublicKey: WALLET,
        },
      },
    },
    badDeps
  );
  const swapBlockedJson = JSON.parse(swapBlocked.result.content[0].text);
  assert.equal(swapBlockedJson.guard.allowed, false);
  assert.equal(swapBlockedJson.swapTransaction, null);
});
