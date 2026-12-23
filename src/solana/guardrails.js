/**
 * Deterministic Policy & Price-Check Guardrails for Autonomous Solana Agents.
 * Prevents hallucinated prices, excessive slippage, illiquid pools, and mutable-mint traps.
 */

export const DEFAULT_POLICY = Object.freeze({
  maxTradeUsd: Number(process.env.MAX_TRADE_USD || 500),
  maxSlippageBps: Number(process.env.MAX_SLIPPAGE_BPS || 100),
  maxPriceGapBps: Number(process.env.MAX_PRICE_GAP_BPS || 150),
  minPoolReserveUsd: Number(process.env.MIN_POOL_RESERVE_USD || 25_000),
  maxTop10HolderPct: 65,
  requireRevokedMintAuthority: true,
});

export function evaluateTradeGuardrails({
  tradeUsd,
  slippageBps,
  quotePriceUsd,
  coingeckoPriceUsd,
  poolReserveUsd,
  platformFeeBps = 0,
  solanaOnchain = null,
  policy = DEFAULT_POLICY,
}) {
  const reasons = [];
  const p = { ...DEFAULT_POLICY, ...policy };
  const feeBps = Math.max(0, Number(platformFeeBps) || 0);

  if (!(tradeUsd > 0)) {
    reasons.push("tradeUsd must be greater than 0");
  } else if (tradeUsd > p.maxTradeUsd) {
    reasons.push(`Trade size $${tradeUsd.toFixed(2)} exceeds maxTradeUsd $${p.maxTradeUsd}`);
  }

  if (slippageBps > p.maxSlippageBps) {
    reasons.push(`Slippage ${slippageBps} bps exceeds maxSlippageBps ${p.maxSlippageBps} bps`);
  }

  if (poolReserveUsd < p.minPoolReserveUsd) {
    reasons.push(
      `Top pool reserve $${Math.round(poolReserveUsd)} below minPoolReserveUsd $${p.minPoolReserveUsd}`
    );
  }

  let priceGapBps = null;
  let feeAdjustedPriceGapBps = null;
  if (quotePriceUsd > 0 && coingeckoPriceUsd > 0) {
    priceGapBps = Math.round(
      (Math.abs(quotePriceUsd - coingeckoPriceUsd) / coingeckoPriceUsd) * 10_000
    );
    feeAdjustedPriceGapBps = feeBps > 0 ? Math.max(0, priceGapBps - feeBps) : priceGapBps;
    if (feeAdjustedPriceGapBps > p.maxPriceGapBps) {
      reasons.push(
        `Execution vs CoinGecko price gap (${feeAdjustedPriceGapBps} bps excl. ${feeBps} bps fee, ${priceGapBps} bps raw) exceeds maxPriceGapBps ${p.maxPriceGapBps} bps`
      );
    }
  } else {
    reasons.push("Missing CoinGecko reference price or Jupiter quote price");
  }

  if (solanaOnchain) {
    if (p.requireRevokedMintAuthority && solanaOnchain.mintAuthorityRevoked === false) {
      reasons.push("Target mint has active mintAuthority (supply can be inflated)");
    }
    if (
      typeof solanaOnchain.top10ConcentrationPct === "number" &&
      solanaOnchain.top10ConcentrationPct > p.maxTop10HolderPct
    ) {
      reasons.push(
        `Top-10 holder concentration (${solanaOnchain.top10ConcentrationPct}%) exceeds ${p.maxTop10HolderPct}%`
      );
    }
  }

  return {
    allowed: reasons.length === 0,
    decision: reasons.length === 0 ? "ALLOW" : "BLOCK",
    priceGapBps,
    rawPriceGapBps: priceGapBps,
    feeAdjustedPriceGapBps,
    platformFeeBps: feeBps,
    reasons,
    policy: p,
  };
}

export function screenNewPoolSafety(pool, { minReserveUsd = 25_000, onchain = null } = {}) {
  const flags = [];
  if (Number(pool.reserveUsd || 0) < minReserveUsd) {
    flags.push(`Thin reserve ($${Math.round(pool.reserveUsd || 0)} < $${minReserveUsd})`);
  }
  if (pool.fdvUsd > 0 && pool.reserveUsd / pool.fdvUsd < 0.01) {
    flags.push("Low float coverage (< 1% reserve/FDV)");
  }
  if (onchain?.mintAuthorityRevoked === false) {
    flags.push("Active mintAuthority");
  }
  if (onchain?.freezeAuthorityRevoked === false) {
    flags.push("Active freezeAuthority");
  }
  return {
    passed: flags.length === 0,
    flags,
  };
}
