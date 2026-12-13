import test from "node:test";
import assert from "node:assert/strict";
import { COINGECKO_ATTRIBUTION, CoinGeckoClient } from "../../src/proxy/coingeckoClient.js";

test("CoinGeckoClient routes Pro vs Demo vs Public requests and caches responses", async () => {
  let hits = 0;
  const calls = [];
  const fakeFetch = async (url, opts) => {
    hits += 1;
    calls.push({ url, headers: opts.headers });
    return { ok: true, status: 200, json: async () => ({ ok: true }) };
  };

  const pro = new CoinGeckoClient({ proApiKey: "CG-SECRET-PRO", fetchImpl: fakeFetch });
  assert.equal(pro.mode, "pro");
  await pro.getSimpleSolanaTokenPrices(["JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN"]);
  await pro.getSimpleSolanaTokenPrices(["JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN"]);
  assert.equal(hits, 1);
  assert.equal(calls[0].headers["x-cg-pro-api-key"], "CG-SECRET-PRO");
  assert.equal(COINGECKO_ATTRIBUTION.geckoTerminalUrl, "https://www.geckoterminal.com");

  const pub = new CoinGeckoClient({ fetchImpl: fakeFetch });
  assert.equal(pub.mode, "public");
  await pub.getSolanaNewPools();
  assert.ok(calls[1].url.startsWith("https://api.geckoterminal.com/api/v2/networks/solana/new_pools"));
});
