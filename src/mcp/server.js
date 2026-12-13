/**
 * MCP JSON-RPC 2.0 Server (`POST /mcp`) exposing GeckoSentinel's grounded agent tools.
 */

import {
  explainTokenMove,
  runNewPoolScout,
  runTokenDueDiligence,
  runTradePriceGuardAndSwap,
} from "../agent/orchestrator.js";

export const MCP_TOOLS = [
  {
    name: "coingecko_token_due_diligence",
    description:
      "Gather CoinGecko Onchain pools/prices and Solana Mainnet RPC mint/holder concentration to produce a citation-grounded due-diligence memo.",
    inputSchema: {
      type: "object",
      properties: { mint: { type: "string", description: "Solana Base58 SPL mint address" } },
      required: ["mint"],
    },
  },
  {
    name: "solana_new_pool_scout",
    description:
      "Screen newly created Solana DEX pools from CoinGecko Onchain against liquidity, float coverage, and SPL authority safety rules.",
    inputSchema: {
      type: "object",
      properties: { minReserveUsd: { type: "number", default: 25000 } },
    },
  },
  {
    name: "check_trade_price_guard",
    description:
      "Compare a Jupiter swap quote against CoinGecko reference price, pool reserve depth, and SPL mint authority before executing.",
    inputSchema: {
      type: "object",
      properties: {
        inputMint: { type: "string" },
        outputMint: { type: "string" },
        amountAtomic: { type: "string" },
        inputDecimals: { type: "number", default: 6 },
        outputDecimals: { type: "number", default: 6 },
        slippageBps: { type: "number", default: 50 },
      },
      required: ["inputMint", "outputMint", "amountAtomic"],
    },
  },
  {
    name: "prepare_guarded_solana_swap",
    description:
      "Run CoinGecko price guardrails and return a non-custodial unsigned Jupiter swap transaction only when all safety checks pass.",
    inputSchema: {
      type: "object",
      properties: {
        inputMint: { type: "string" },
        outputMint: { type: "string" },
        amountAtomic: { type: "string" },
        userPublicKey: { type: "string" },
        inputDecimals: { type: "number", default: 6 },
        outputDecimals: { type: "number", default: 6 },
        slippageBps: { type: "number", default: 50 },
      },
      required: ["inputMint", "outputMint", "amountAtomic", "userPublicKey"],
    },
  },
  {
    name: "explain_token_move",
    description:
      "Explain a Solana token's 24h move using CoinGecko pool order flow, OHLCV, and Solana ecosystem benchmark context.",
    inputSchema: {
      type: "object",
      properties: { mint: { type: "string" } },
      required: ["mint"],
    },
  },
];

export async function handleMcpRpc(body, deps) {
  const { id = null, method, params = {} } = body || {};

  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2025-03-26",
        capabilities: { tools: {} },
        serverInfo: { name: "geckosentinel-mcp-agent", version: "1.0.0" },
      },
    };
  }

  if (method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: MCP_TOOLS } };
  }

  if (method === "tools/call") {
    const toolName = params.name;
    const args = params.arguments || {};
    try {
      let data;
      if (toolName === "coingecko_token_due_diligence") {
        data = await runTokenDueDiligence({ mint: args.mint, ...deps });
      } else if (toolName === "solana_new_pool_scout") {
        data = await runNewPoolScout({ minReserveUsd: args.minReserveUsd ?? 25_000, ...deps });
      } else if (toolName === "check_trade_price_guard") {
        data = await runTradePriceGuardAndSwap({ ...args, executeSwap: false, ...deps });
      } else if (toolName === "prepare_guarded_solana_swap") {
        data = await runTradePriceGuardAndSwap({ ...args, executeSwap: true, ...deps });
      } else if (toolName === "explain_token_move") {
        data = await explainTokenMove({ mint: args.mint, ...deps });
      } else {
        return {
          jsonrpc: "2.0",
          id,
          error: { code: -32601, message: `Unknown tool: ${toolName}` },
        };
      }
      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
          isError: false,
        },
      };
    } catch (err) {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: err.message || "Tool execution failed" }],
          isError: true,
        },
      };
    }
  }

  return {
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Unsupported MCP method: ${method}` },
  };
}
