import test from "node:test";
import assert from "node:assert/strict";
import { createAgentAppHandler } from "../../src/server/app.js";

const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const JUP_MINT = "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN";

function invoke(handler, method, urlPath, bodyObj = null) {
  return new Promise((resolve) => {
    const req = { method, url: urlPath, body: bodyObj };
    const res = {
      statusCode: 200,
      headers: {},
      writeHead(code, headers) {
        this.statusCode = code;
        this.headers = headers || {};
      },
      end(body) {
        resolve({ statusCode: this.statusCode, body: String(body || "") });
      },
    };
    handler(req, res);
  });
}

function makeDeps() {
  const pool = {
    id: "solana_PoolJup",
    attributes: {
      address: "PoolJup",
      name: "JUP / USDC",
      base_token_price_usd: "1.0",
      fdv_usd: "1000000000",
      reserve_in_usd: "15000000",
      volume_usd: { h24: "2000000" },
      price_change_percentage: { h24: "4.1" },
      transactions: { h24: { buys: 300, sells: 250 } },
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
      getPoolOhlcv: async () => ({ data: { attributes: { ohlcv_list: [[1797084000, 0.98, 1.01, 0.97, 1.0, 50000]] } } }),
      getSimpleSolanaTokenPrices: async () => ({ [USDC_MINT]: { usd: 1.0 }, [JUP_MINT]: { usd: 1.0 } }),
      getSolanaCategoryMarkets: async () => [{ price_change_percentage_24h: 2.0 }],
    },
    solanaRpc: {
      inspectMint: async (mint) => ({
        mintAddress: mint,
        mintAuthorityRevoked: true,
        freezeAuthorityRevoked: true,
        top10ConcentrationPct: 33.0,
      }),
    },
    jupiter: {
      baseUrl: "https://api.jup.ag/swap/v1",
      getQuote: async () => ({ inAmount: "100000000", outAmount: "99500000" }),
      buildSwapTransaction: async () => ({ swapTransaction: "UNSIGNED_TX" }),
    },
    referralChecker: {
      getStatus: async () => ({
        checkedAt: "2026-12-23T17:00:00Z",
        wallet: "86eGFadh1MvmiGLSnGCHarEE7MxANL3ezcEHJgGPE5HW",
        router: { configuredBps: 15, activeMints: {}, missingMints: [], ready: false, accounts: {} },
        plugin: { configuredBps: 50, netIntegratorBps: 40, ready: false, referralActive: false, referralAccount: null },
      }),
    },
  };
}

test("Agent HTTP endpoints serve UI, due-diligence, scout, move explanation, trade-guard, and MCP", async () => {
  const handler = createAgentAppHandler(makeDeps());

  const ui = await invoke(handler, "GET", "/");
  assert.equal(ui.statusCode, 200);
  assert.ok(ui.body.includes("https://www.coingecko.com/en/api"));
  assert.ok(ui.body.includes("https://plugin.jup.ag/plugin-v1.js"));
  assert.ok(ui.body.includes('data-theme="dark"'));
  assert.ok(ui.body.includes("themeToggleBtn"));
  assert.equal(ui.body.includes("prefers-color-scheme"), false);
  assert.ok(!ui.body.includes("COINGECKO_PRO_API_KEY"));

  const refCfg = await invoke(handler, "GET", "/api/referral-config");
  assert.equal(refCfg.statusCode, 200);
  assert.equal(JSON.parse(refCfg.body).router.ready, false);

  const dd = await invoke(handler, "GET", `/api/due-diligence?mint=${JUP_MINT}`);
  assert.equal(dd.statusCode, 200);
  assert.equal(JSON.parse(dd.body).attribution.coingeckoApiUrl, "https://www.coingecko.com/en/api");

  const scout = await invoke(handler, "GET", "/api/scout");
  assert.equal(scout.statusCode, 200);
  assert.equal(JSON.parse(scout.body).acceptedCount, 1);

  const move = await invoke(handler, "GET", `/api/explain-move?mint=${JUP_MINT}`);
  assert.equal(move.statusCode, 200);
  assert.ok(JSON.parse(move.body).explanation.includes("JUP / USDC"));

  const guard = await invoke(handler, "POST", "/api/trade-guard", {
    inputMint: USDC_MINT,
    outputMint: JUP_MINT,
    amountAtomic: "100000000",
  });
  assert.equal(guard.statusCode, 200);
  assert.equal(JSON.parse(guard.body).guard.decision, "ALLOW");

  const mcp = await invoke(handler, "POST", "/mcp", { jsonrpc: "2.0", id: 9, method: "tools/list" });
  assert.equal(mcp.statusCode, 200);
  assert.equal(JSON.parse(mcp.body).result.tools.length, 5);
});
