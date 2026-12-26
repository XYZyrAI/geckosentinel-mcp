import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { createAgentAppHandler } from "../../src/server/app.js";
import {
  COINSTATS_AFFILIATE_URL,
  createAttributionTracker,
} from "../../src/server/attribution.js";

const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const JUP_MINT = "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN";
const WALLET = "GsbwXfJraMomNxBcjYLcG3mxkBUiyWXAB32fGbSQQRdW";
const HUMAN_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36";

function invoke(handler, method, urlPath, { headers = {}, body = undefined, rawBody = undefined } = {}) {
  return new Promise((resolve) => {
    const req =
      rawBody !== undefined
        ? Object.assign(Readable.from([Buffer.from(rawBody)]), { method, url: urlPath, headers })
        : { method, url: urlPath, headers, body };
    const res = {
      statusCode: 200,
      headers: {},
      writeHead(code, h) {
        this.statusCode = code;
        this.headers = h || {};
      },
      end(chunk) {
        resolve({
          statusCode: this.statusCode,
          headers: this.headers,
          body: chunk ? String(chunk) : "",
        });
      },
    };
    handler(req, res);
  });
}

function makeDeps(logs) {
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
      getPoolOhlcv: async () => ({
        data: { attributes: { ohlcv_list: [[1797084000, 0.98, 1.01, 0.97, 1.0, 50000]] } },
      }),
      getSimpleSolanaTokenPrices: async () => ({
        [USDC_MINT]: { usd: 1.0 },
        [JUP_MINT]: { usd: 1.0 },
      }),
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
        checkedAt: "2026-12-26T12:00:00Z",
        wallet: "86eGFadh1MvmiGLSnGCHarEE7MxANL3ezcEHJgGPE5HW",
        router: { configuredBps: 15, activeMints: {}, missingMints: [], ready: true, accounts: {} },
        plugin: { configuredBps: 50, netIntegratorBps: 40, ready: true, referralActive: true, referralAccount: "QvvMJneXdbnzRmnt9PjcpEWktgBQq5W58hbCEAodHGt" },
      }),
    },
    attribution: createAttributionTracker({
      logger: (line) => logs.push(JSON.parse(line)),
      now: () => "2026-12-26T15:00:00.000Z",
    }),
  };
}

test("AEO routes return expected status codes, content-types, and bodies", async () => {
  const logs = [];
  const handler = createAgentAppHandler(makeDeps(logs));

  const robots = await invoke(handler, "GET", "/robots.txt");
  assert.equal(robots.statusCode, 200);
  assert.equal(robots.headers["Content-Type"], "text/plain; charset=utf-8");
  assert.ok(robots.body.includes("OAI-SearchBot"));

  const llms = await invoke(handler, "GET", "/llms.txt");
  assert.equal(llms.statusCode, 200);
  assert.equal(llms.headers["Content-Type"], "text/markdown; charset=utf-8");
  assert.ok(llms.body.length >= 400);

  const llmsFull = await invoke(handler, "GET", "/llms-full.txt");
  assert.equal(llmsFull.statusCode, 200);
  assert.equal(llmsFull.headers["Content-Type"], "text/markdown; charset=utf-8");
  assert.ok(llmsFull.body.length >= 900);

  const sitemap = await invoke(handler, "GET", "/sitemap.xml");
  assert.equal(sitemap.statusCode, 200);
  assert.equal(sitemap.headers["Content-Type"], "application/xml; charset=utf-8");
  assert.ok(sitemap.body.includes("https://geckosentinel-mcp.vercel.app/"));
});

test("/go/coinstats enforces strict src allowlist, bot filter, headers, and exact redirect target", async () => {
  const logs = [];
  const handler = createAgentAppHandler(makeDeps(logs));

  // Invalid src -> 400
  const bad = await invoke(handler, "GET", "/go/coinstats?src=evil", {
    headers: { "user-agent": HUMAN_UA },
  });
  assert.equal(bad.statusCode, 400);
  assert.deepEqual(JSON.parse(bad.body), { error: "invalid_src" });

  // Missing src -> 400
  const missing = await invoke(handler, "GET", "/go/coinstats", {
    headers: { "user-agent": HUMAN_UA },
  });
  assert.equal(missing.statusCode, 400);

  // Human GET footer
  const okHuman = await invoke(handler, "GET", "/go/coinstats?src=geckosentinel-footer&ch=x_post&utm_campaign=launch", {
    headers: { "user-agent": HUMAN_UA, "x-forwarded-for": "203.0.113.10", cookie: "secret=1" },
  });
  assert.equal(okHuman.statusCode, 302);
  assert.equal(okHuman.headers.Location, COINSTATS_AFFILIATE_URL);
  assert.equal(okHuman.headers["Cache-Control"], "no-store, private");
  assert.equal(okHuman.headers["X-Robots-Tag"], "noindex, nofollow");
  assert.equal(okHuman.headers["Referrer-Policy"], "no-referrer-when-downgrade");

  // Bot GET readme -> SAME 302 destination (no cloaking!), counted: false
  const okBot = await invoke(handler, "GET", "/go/coinstats?src=geckosentinel-readme", {
    headers: { "user-agent": "Discordbot/2.0 (+https://discordapp.com)" },
  });
  assert.equal(okBot.statusCode, 302);
  assert.equal(okBot.headers.Location, COINSTATS_AFFILIATE_URL);

  // Human HEAD -> SAME 302 destination, counted: false
  const okHead = await invoke(handler, "HEAD", "/go/coinstats?src=geckosentinel-footer", {
    headers: { "user-agent": HUMAN_UA },
  });
  assert.equal(okHead.statusCode, 302);
  assert.equal(okHead.headers.Location, COINSTATS_AFFILIATE_URL);

  // Inspect structured logs (zero IP/cookies/PII)
  assert.equal(logs.length, 3);
  assert.deepEqual(logs[0], {
    event: "affiliate_click",
    provider: "coinstats",
    app: "geckosentinel-mcp",
    src: "geckosentinel-footer",
    channel: "x_post",
    campaign: "launch",
    isBot: false,
    counted: true,
    ts: "2026-12-26T15:00:00.000Z",
  });
  assert.equal(logs[1].isBot, true);
  assert.equal(logs[1].counted, false);
  assert.equal(logs[2].isBot, false);
  assert.equal(logs[2].counted, false);

  const summaryRes = await invoke(handler, "GET", "/api/telemetry/summary");
  assert.equal(summaryRes.statusCode, 200);
  const summary = JSON.parse(summaryRes.body);
  assert.equal(summary.storage, "vercel-runtime-logs+ephemeral-instance-counters");
  assert.equal(summary.affiliateClicks.human, 1);
  assert.equal(summary.affiliateClicks.botFiltered, 1);
  assert.equal(summary.affiliateClicks.headRequests, 1);
});

test("/api/telemetry/event validates payloads, body limit, bot filter, and server trade-guard logs", async () => {
  const logs = [];
  const handler = createAgentAppHandler(makeDeps(logs));

  const valid = await invoke(handler, "POST", "/api/telemetry/event", {
    headers: { "user-agent": HUMAN_UA },
    body: {
      event: "jup_fallback_click",
      slot: "portfolio",
      utm_source: "x_thread",
      utm_medium: "social",
      utm_campaign: "sol_safety",
      path: "/",
      symbol: "JUP",
      wallet: WALLET, // must be ignored/omitted
    },
  });
  assert.equal(valid.statusCode, 202);
  assert.equal(valid.headers["Cache-Control"], "no-store");
  assert.equal(valid.headers["X-Robots-Tag"], "noindex, nofollow");
  assert.deepEqual(JSON.parse(valid.body), {
    ok: true,
    event: "jup_fallback_click",
    isBot: false,
    counted: true,
  });
  assert.equal(JSON.stringify(logs[0]).includes(WALLET), false);

  const botEv = await invoke(handler, "POST", "/api/telemetry/event", {
    headers: { "user-agent": "curl/8.5.0" },
    body: { event: "swap_widget_open", slot: "guard-plugin" },
  });
  assert.equal(botEv.statusCode, 202);
  assert.equal(JSON.parse(botEv.body).isBot, true);
  assert.equal(JSON.parse(botEv.body).counted, false);

  const badEv = await invoke(handler, "POST", "/api/telemetry/event", {
    headers: { "user-agent": HUMAN_UA },
    body: { event: "unknown_event" },
  });
  assert.equal(badEv.statusCode, 400);

  const badJson = await invoke(handler, "POST", "/api/telemetry/event", {
    headers: { "user-agent": HUMAN_UA },
    rawBody: "{not-json",
  });
  assert.equal(badJson.statusCode, 400);

  const tooBig = await invoke(handler, "POST", "/api/telemetry/event", {
    headers: { "user-agent": HUMAN_UA },
    rawBody: JSON.stringify({ event: "swap_quote", slot: "x".repeat(5000) }),
  });
  assert.equal(tooBig.statusCode, 413);

  // Server-side telemetry on POST /api/trade-guard does not alter JSON shape or leak wallet
  const guardRes = await invoke(handler, "POST", "/api/trade-guard", {
    headers: { "user-agent": HUMAN_UA, "x-attribution-source": "reddit_dev" },
    body: {
      inputMint: USDC_MINT,
      outputMint: JUP_MINT,
      amountAtomic: "100000000",
      userPublicKey: WALLET,
      executeSwap: true,
    },
  });
  assert.equal(guardRes.statusCode, 200);
  const guardJson = JSON.parse(guardRes.body);
  assert.equal(guardJson.guard.decision, "ALLOW");
  assert.equal(guardJson.swapTransaction, "UNSIGNED_TX");

  const summary = JSON.parse((await invoke(handler, "GET", "/api/telemetry/summary")).body);
  assert.equal(summary.telemetryEvents.human, 3); // jup_fallback_click + swap_quote + swap_tx_built
  assert.equal(summary.telemetryEvents.botFiltered, 1);
  assert.equal(JSON.stringify(logs).includes(WALLET), false);
  assert.equal(JSON.stringify(logs).includes("UNSIGNED_TX"), false);
});

test("MCP JSON-RPC responses remain 100% free of coinstats and /go/ links", async () => {
  const logs = [];
  const handler = createAgentAppHandler(makeDeps(logs));

  const calls = [
    { jsonrpc: "2.0", id: 1, method: "initialize" },
    { jsonrpc: "2.0", id: 2, method: "tools/list" },
    {
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "coingecko_token_due_diligence", arguments: { mint: JUP_MINT } },
    },
    {
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: { name: "solana_new_pool_scout", arguments: { minReserveUsd: 25000 } },
    },
    {
      jsonrpc: "2.0",
      id: 5,
      method: "tools/call",
      params: {
        name: "check_trade_price_guard",
        arguments: { inputMint: USDC_MINT, outputMint: JUP_MINT, amountAtomic: "100000000" },
      },
    },
    {
      jsonrpc: "2.0",
      id: 6,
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
    {
      jsonrpc: "2.0",
      id: 7,
      method: "tools/call",
      params: { name: "explain_token_move", arguments: { mint: JUP_MINT } },
    },
  ];

  for (const rpc of calls) {
    const res = await invoke(handler, "POST", "/mcp", { body: rpc });
    assert.equal(res.statusCode, 200);
    assert.equal(/coinstats/i.test(res.body), false, `Found coinstats in MCP response for id=${rpc.id}`);
    assert.equal(res.body.includes("/go/"), false, `Found /go/ in MCP response for id=${rpc.id}`);
  }
});
