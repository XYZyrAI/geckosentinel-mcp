/**
 * HTTP Server & MCP Router for GeckoSentinel MCP Agent.
 */

import http from "node:http";
import {
  explainTokenMove,
  runNewPoolScout,
  runTokenDueDiligence,
  runTradePriceGuardAndSwap,
} from "../agent/orchestrator.js";
import { handleMcpRpc } from "../mcp/server.js";
import { COINGECKO_ATTRIBUTION, CoinGeckoClient } from "../proxy/coingeckoClient.js";
import { JupiterClient } from "../solana/jupiterClient.js";
import { createReferralReadinessChecker, loadReferralSettings } from "../solana/referralConfig.js";
import { SolanaRpcClient } from "../solana/rpcClient.js";
import {
  renderLlmsFullTxt,
  renderLlmsTxt,
  renderRobotsTxt,
  renderSitemapXml,
} from "../web/aeoAssets.js";
import { renderAgentConsoleHtml } from "../web/consoleUi.js";
import { createAttributionTracker } from "./attribution.js";

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(payload, null, 2));
}

function sendHtml(res, statusCode, html) {
  res.writeHead(statusCode, { "Content-Type": "text/html; charset=utf-8" });
  res.end(html);
}

function sendRaw(res, statusCode, contentType, body, cacheControl = "public, max-age=3600") {
  res.writeHead(statusCode, {
    "Content-Type": contentType,
    "Cache-Control": cacheControl,
  });
  res.end(body);
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  return raw ? JSON.parse(raw) : {};
}

export function createAgentAppHandler({
  coingecko = new CoinGeckoClient(),
  solanaRpc = new SolanaRpcClient(),
  referralChecker = createReferralReadinessChecker({ settings: loadReferralSettings(process.env) }),
  jupiter = new JupiterClient({ referralChecker }),
  attribution = createAttributionTracker(),
} = {}) {
  const deps = { coingecko, solanaRpc, jupiter };

  return async function handleRequest(req, res) {
    const url = new URL(req.url || "/", "http://127.0.0.1");
    const pathname = url.pathname;

    try {
      if (req.method === "GET" && pathname === "/") {
        return sendHtml(res, 200, renderAgentConsoleHtml());
      }

      if (req.method === "GET" && pathname === "/robots.txt") {
        return sendRaw(res, 200, "text/plain; charset=utf-8", renderRobotsTxt());
      }

      if (req.method === "GET" && pathname === "/llms.txt") {
        return sendRaw(res, 200, "text/markdown; charset=utf-8", renderLlmsTxt());
      }

      if (req.method === "GET" && pathname === "/llms-full.txt") {
        return sendRaw(res, 200, "text/markdown; charset=utf-8", renderLlmsFullTxt());
      }

      if (req.method === "GET" && pathname === "/sitemap.xml") {
        return sendRaw(res, 200, "application/xml; charset=utf-8", renderSitemapXml());
      }

      if ((req.method === "GET" || req.method === "HEAD") && pathname === "/go/coinstats") {
        return attribution.handleCoinStatsRedirect(req, res, url);
      }

      if (req.method === "POST" && pathname === "/api/telemetry/event") {
        return await attribution.handleTelemetryEvent(req, res);
      }

      if (req.method === "GET" && pathname === "/api/telemetry/summary") {
        return attribution.handleTelemetrySummary(req, res);
      }

      if (req.method === "GET" && pathname === "/api/health") {
        return sendJson(res, 200, {
          ok: true,
          coingeckoMode: coingecko.mode,
          jupiterApiBase: jupiter.baseUrl,
          attribution: COINGECKO_ATTRIBUTION,
        });
      }

      if (req.method === "GET" && pathname === "/api/referral-config") {
        return sendJson(res, 200, await referralChecker.getStatus());
      }

      if (req.method === "POST" && pathname === "/mcp") {
        const body = await readJsonBody(req);
        const rpcRes = await handleMcpRpc(body, deps);
        return sendJson(res, 200, rpcRes);
      }

      if (req.method === "GET" && pathname === "/api/due-diligence") {
        const mint = (url.searchParams.get("mint") || "").trim();
        const result = await runTokenDueDiligence({ mint, ...deps });
        return sendJson(res, 200, result);
      }

      if (req.method === "GET" && pathname === "/api/scout") {
        const minReserveUsd = Number(url.searchParams.get("minReserveUsd") || 25_000);
        const result = await runNewPoolScout({ minReserveUsd, ...deps });
        return sendJson(res, 200, result);
      }

      if (req.method === "GET" && pathname === "/api/explain-move") {
        const mint = (url.searchParams.get("mint") || "").trim();
        const result = await explainTokenMove({ mint, ...deps });
        return sendJson(res, 200, result);
      }

      if (req.method === "POST" && pathname === "/api/trade-guard") {
        const body = await readJsonBody(req);
        const result = await runTradePriceGuardAndSwap({ ...body, ...deps });
        const ua = req.headers?.["user-agent"];
        const srcHeader = req.headers?.["x-attribution-source"];
        const utmSource = srcHeader || url.searchParams.get("utm_source") || body?.utm_source || null;
        const utmMedium = url.searchParams.get("utm_medium") || body?.utm_medium || null;
        const utmCampaign = url.searchParams.get("utm_campaign") || body?.utm_campaign || null;
        attribution.recordTelemetryEvent({
          event: "swap_quote",
          userAgent: ua,
          slot: "server-trade-guard",
          utm_source: utmSource,
          utm_medium: utmMedium,
          utm_campaign: utmCampaign,
          path: "/api/trade-guard",
        });
        if (result?.swapTransaction) {
          attribution.recordTelemetryEvent({
            event: "swap_tx_built",
            userAgent: ua,
            slot: "server-trade-guard",
            utm_source: utmSource,
            utm_medium: utmMedium,
            utm_campaign: utmCampaign,
            path: "/api/trade-guard",
          });
        }
        return sendJson(res, result.guard.allowed ? 200 : 422, result);
      }

      return sendJson(res, 404, { error: "Not found" });
    } catch (err) {
      const msg = err.message || "Request error";
      const code = msg.includes("Invalid Solana") ? 400 : 502;
      return sendJson(res, code, { error: msg });
    }
  };
}

export function createAgentServer(deps = {}) {
  return http.createServer(createAgentAppHandler(deps));
}
