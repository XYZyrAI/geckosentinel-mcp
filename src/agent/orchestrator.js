/**
 * Grounded Autonomous Agent Workflows:
 * Every numerical claim in the output memo is traced directly to CoinGecko API
 * or Solana Mainnet RPC responses, with an explicit tool-execution audit trace.
 */

import { COINGECKO_ATTRIBUTION } from "../proxy/coingeckoClient.js";
import { evaluateTradeGuardrails, screenNewPoolSafety } from "../solana/guardrails.js";
import { isValidSolanaAddress } from "../solana/rpcClient.js";

function num(v, def = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : def;
}

export function normalizePools(raw) {
  const items = Array.isArray(raw?.data) ? raw.data : [];
  const incMap = new Map();
  for (const inc of raw?.included || []) {
    if (inc?.id) incMap.set(inc.id, inc);
  }
  return items.map((item) => {
    const a = item.attributes || {};
    const r = item.relationships || {};
    const baseId = r.base_token?.data?.id || "";
    const dexId = r.dex?.data?.id || a.dex_id || "unknown";
    const baseMint =
      incMap.get(baseId)?.attributes?.address ||
      (baseId.startsWith("solana_") ? baseId.slice("solana_".length) : "");
    const tx24 = a.transactions?.h24 || {};
    return {
      poolAddress: a.address || item.id?.replace(/^solana_/, "") || "",
      name: a.name || "Unknown Pool",
      dex: dexId,
      baseMint,
      priceUsd: num(a.base_token_price_usd),
      fdvUsd: num(a.fdv_usd),
      reserveUsd: num(a.reserve_in_usd),
      volume24hUsd: num(a.volume_usd?.h24),
      priceChange24hPct: num(a.price_change_percentage?.h24),
      buys24h: num(tx24.buys),
      sells24h: num(tx24.sells),
    };
  });
}

export async function runTokenDueDiligence({ mint, coingecko, solanaRpc }) {
  if (!isValidSolanaAddress(mint)) {
    throw new Error(`Invalid Solana mint address: ${mint}`);
  }
  const trace = [];
  const t0 = Date.now();

  const [tokenRaw, poolsRaw, priceMap, onchain] = await Promise.all([
    coingecko.getSolanaToken(mint),
    coingecko.getSolanaTokenPools(mint),
    coingecko.getSimpleSolanaTokenPrices([mint]).catch(() => ({})),
    solanaRpc.inspectMint(mint).catch((err) => ({ mintAddress: mint, error: err.message })),
  ]);
  trace.push({ step: "coingecko_onchain_token_and_pools", ms: Date.now() - t0, mint });
  trace.push({ step: "solana_rpc_inspect_mint", ms: Date.now() - t0, mint });

  const pools = normalizePools(poolsRaw);
  const topPool = pools[0] || null;
  const tokenAttr = tokenRaw?.data?.attributes || {};
  const simpleEntry = priceMap?.[mint] || priceMap?.[mint.toLowerCase()] || null;
  const spotUsd = num(simpleEntry?.usd, topPool?.priceUsd || 0);
  const change24h = num(simpleEntry?.usd_24h_change, topPool?.priceChange24hPct || 0);

  const citations = [
    {
      source: "CoinGecko Onchain Token & Pools API",
      url: `https://www.geckoterminal.com/solana/tokens/${mint}`,
      observed: {
        spotUsd,
        topPoolAddress: topPool?.poolAddress || null,
        topPoolReserveUsd: topPool?.reserveUsd || 0,
        topPoolVolume24hUsd: topPool?.volume24hUsd || 0,
      },
    },
    {
      source: "Solana Mainnet RPC (getTokenSupply, getTokenLargestAccounts, getAccountInfo)",
      mint,
      observed: {
        mintAuthorityRevoked: onchain.mintAuthorityRevoked ?? null,
        freezeAuthorityRevoked: onchain.freezeAuthorityRevoked ?? null,
        top10ConcentrationPct: onchain.top10ConcentrationPct ?? null,
      },
    },
  ];

  const warnings = [];
  if (!topPool || topPool.reserveUsd < 25_000) warnings.push("Low top pool liquidity (< $25K)");
  if (onchain.mintAuthorityRevoked === false) warnings.push("Active SPL mintAuthority");
  if (onchain.freezeAuthorityRevoked === false) warnings.push("Active SPL freezeAuthority");
  if ((onchain.top10ConcentrationPct ?? 0) > 65) warnings.push("High top-10 concentration (> 65%)");

  const symbol = (tokenAttr.symbol || topPool?.name?.split("/")[0] || "TOKEN").trim();
  const memo = [
    `Due Diligence Memo — ${symbol} (${mint})`,
    `Spot Price: $${spotUsd} (24h: ${change24h.toFixed(2)}%) [CoinGecko]`,
    `Top Pool: ${topPool ? `${topPool.name} (${topPool.dex}) reserve=$${Math.round(topPool.reserveUsd)}, 24h vol=$${Math.round(topPool.volume24hUsd)}` : "None found"} [CoinGecko Onchain]`,
    `Solana Security: mintAuthorityRevoked=${onchain.mintAuthorityRevoked}, freezeAuthorityRevoked=${onchain.freezeAuthorityRevoked}, top10Holders=${onchain.top10ConcentrationPct ?? "N/A"}% [Solana RPC]`,
    `Verdict: ${warnings.length === 0 ? "CLEAR — passes baseline liquidity & SPL authority checks" : `CAUTION — ${warnings.join("; ")}`}`,
  ].join("\n");

  return {
    mint,
    symbol,
    spotUsd,
    change24h,
    topPool,
    onchain,
    warnings,
    memo,
    citations,
    trace,
    attribution: COINGECKO_ATTRIBUTION,
  };
}

export async function runNewPoolScout({ coingecko, solanaRpc, minReserveUsd = 25_000 }) {
  const raw = await coingecko.getSolanaNewPools();
  const pools = normalizePools(raw);
  const accepted = [];
  const rejected = [];

  for (const pool of pools.slice(0, 12)) {
    let onchain = null;
    if (pool.baseMint && isValidSolanaAddress(pool.baseMint)) {
      onchain = await solanaRpc.inspectMint(pool.baseMint).catch(() => null);
    }
    const screen = screenNewPoolSafety(pool, { minReserveUsd, onchain });
    const item = { ...pool, onchain, screen };
    if (screen.passed) accepted.push(item);
    else rejected.push(item);
  }

  return {
    scannedCount: accepted.length + rejected.length,
    acceptedCount: accepted.length,
    rejectedCount: rejected.length,
    accepted,
    rejected,
    attribution: COINGECKO_ATTRIBUTION,
  };
}

export async function runTradePriceGuardAndSwap({
  inputMint,
  outputMint,
  amountAtomic,
  inputDecimals = 6,
  outputDecimals = 6,
  slippageBps = 50,
  userPublicKey = "",
  executeSwap = false,
  policy = {},
  coingecko,
  solanaRpc,
  jupiter,
}) {
  if (!isValidSolanaAddress(inputMint) || !isValidSolanaAddress(outputMint)) {
    throw new Error("Valid Solana inputMint and outputMint are required");
  }

  const feeInfo =
    typeof jupiter.resolveFee === "function"
      ? await jupiter.resolveFee({ inputMint, outputMint })
      : { platformFeeBps: 0, feeAccount: null, feeMint: null, configuredBps: 0, status: "unconfigured" };

  const trace = [];
  const [priceMap, outPoolsRaw, outOnchain, quote] = await Promise.all([
    coingecko.getSimpleSolanaTokenPrices([inputMint, outputMint]),
    coingecko.getSolanaTokenPools(outputMint),
    solanaRpc.inspectMint(outputMint).catch(() => null),
    jupiter.getQuote({ inputMint, outputMint, amountAtomic, slippageBps, feeInfo }),
  ]);

  trace.push({ step: "coingecko_reference_prices", inputMint, outputMint });
  trace.push({ step: "solana_rpc_target_mint_check", outputMint });
  trace.push({ step: "jupiter_quote", inAmount: quote.inAmount, outAmount: quote.outAmount });

  const appliedFeeBps = Number(quote?.platformFee?.feeBps || 0);
  const inPriceUsd = num(priceMap?.[inputMint]?.usd || priceMap?.[inputMint.toLowerCase()]?.usd);
  const outPriceUsd = num(priceMap?.[outputMint]?.usd || priceMap?.[outputMint.toLowerCase()]?.usd);

  const inUi = Number(amountAtomic) / 10 ** Number(inputDecimals);
  const outUi = Number(quote.outAmount || 0) / 10 ** Number(outputDecimals);
  const tradeUsd = inUi * inPriceUsd;
  const quotePriceUsd = outUi > 0 ? tradeUsd / outUi : 0;

  const pools = normalizePools(outPoolsRaw);
  const topReserveUsd = pools[0]?.reserveUsd || 0;

  const guard = evaluateTradeGuardrails({
    tradeUsd,
    slippageBps,
    quotePriceUsd,
    coingeckoPriceUsd: outPriceUsd,
    poolReserveUsd: topReserveUsd,
    platformFeeBps: appliedFeeBps,
    solanaOnchain: outOnchain,
    policy,
  });

  let swapTransaction = null;
  if (guard.allowed && executeSwap && userPublicKey) {
    const swapRes = await jupiter.buildSwapTransaction({
      quoteResponse: quote,
      userPublicKey,
      feeAccount: feeInfo.status === "active" && appliedFeeBps > 0 ? feeInfo.feeAccount : null,
    });
    swapTransaction = swapRes.swapTransaction || null;
    trace.push({ step: "jupiter_build_unsigned_swap_tx", userPublicKey });
  }

  return {
    guard,
    referralFee: {
      status: feeInfo.status,
      configuredBps: feeInfo.configuredBps,
      feeBpsApplied: appliedFeeBps,
      feeAccount: feeInfo.status === "active" ? feeInfo.feeAccount : null,
      feeMint: feeInfo.feeMint,
    },
    quoteSummary: {
      inputUiAmount: inUi,
      outputUiAmount: outUi,
      tradeUsd: Number(tradeUsd.toFixed(2)),
      quotePriceUsd: Number(quotePriceUsd.toFixed(6)),
      coingeckoPriceUsd: outPriceUsd,
      topPoolReserveUsd: topReserveUsd,
    },
    swapTransaction,
    trace,
    attribution: COINGECKO_ATTRIBUTION,
  };
}

export async function explainTokenMove({ mint, coingecko }) {
  if (!isValidSolanaAddress(mint)) {
    throw new Error(`Invalid Solana mint address: ${mint}`);
  }
  const [poolsRaw, markets] = await Promise.all([
    coingecko.getSolanaTokenPools(mint),
    coingecko.getSolanaCategoryMarkets(15).catch(() => []),
  ]);
  const pools = normalizePools(poolsRaw);
  const topPool = pools[0] || null;
  let candles = [];
  if (topPool) {
    const ohlcvRaw = await coingecko.getPoolOhlcv(topPool.poolAddress, "hour", 12).catch(() => null);
    const list = ohlcvRaw?.data?.attributes?.ohlcv_list || [];
    candles = list.map((r) => ({ ts: r[0], close: num(r[4]), volume: num(r[5]) }));
  }

  const avgMarket24h =
    markets.length > 0
      ? markets.reduce((s, m) => s + num(m.price_change_percentage_24h), 0) / markets.length
      : 0;
  const buyPct =
    topPool && topPool.buys24h + topPool.sells24h > 0
      ? ((topPool.buys24h / (topPool.buys24h + topPool.sells24h)) * 100).toFixed(1)
      : "50.0";

  const explanation = topPool
    ? `${topPool.name} moved ${topPool.priceChange24hPct >= 0 ? "+" : ""}${topPool.priceChange24hPct}% in 24h vs Solana large-cap avg ${avgMarket24h.toFixed(2)}%, driven by $${Math.round(topPool.volume24hUsd)} DEX volume (${buyPct}% buy-side across ${topPool.buys24h} buys / ${topPool.sells24h} sells).`
    : `No active Solana DEX pool found for ${mint}.`;

  return {
    mint,
    topPool,
    candlesCount: candles.length,
    solanaBenchmark24hPct: Number(avgMarket24h.toFixed(2)),
    explanation,
    attribution: COINGECKO_ATTRIBUTION,
  };
}
