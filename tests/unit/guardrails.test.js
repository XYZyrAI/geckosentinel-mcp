import test from "node:test";
import assert from "node:assert/strict";
import { evaluateTradeGuardrails, screenNewPoolSafety } from "../../src/solana/guardrails.js";
import {
  decodeBase58,
  isValidSolanaAddress,
  parseSplMintAccountData,
} from "../../src/solana/rpcClient.js";

const JUP_MINT = "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN";

test("evaluateTradeGuardrails enforces price gap, trade cap, reserve floor, and SPL authority", () => {
  const ok = evaluateTradeGuardrails({
    tradeUsd: 100,
    slippageBps: 50,
    quotePriceUsd: 1.005,
    coingeckoPriceUsd: 1.0,
    poolReserveUsd: 120_000,
    solanaOnchain: { mintAuthorityRevoked: true, top10ConcentrationPct: 35 },
  });
  assert.equal(ok.allowed, true);
  assert.equal(ok.decision, "ALLOW");
  assert.equal(ok.priceGapBps, 50);

  const blockedGap = evaluateTradeGuardrails({
    tradeUsd: 100,
    slippageBps: 50,
    quotePriceUsd: 1.08, // 800 bps above CoinGecko reference
    coingeckoPriceUsd: 1.0,
    poolReserveUsd: 120_000,
    solanaOnchain: { mintAuthorityRevoked: true, top10ConcentrationPct: 35 },
  });
  assert.equal(blockedGap.allowed, false);
  assert.equal(blockedGap.decision, "BLOCK");
  assert.ok(blockedGap.reasons.some((r) => r.includes("price gap")));

  const blockedMint = evaluateTradeGuardrails({
    tradeUsd: 100,
    slippageBps: 50,
    quotePriceUsd: 1.0,
    coingeckoPriceUsd: 1.0,
    poolReserveUsd: 120_000,
    solanaOnchain: { mintAuthorityRevoked: false, top10ConcentrationPct: 82 },
  });
  assert.equal(blockedMint.allowed, false);
  assert.equal(blockedMint.reasons.length, 2);

  // Disclosed 15 bps referral fee should prevent false-positive BLOCK at 160 bps raw spread
  const feeAdjustedAllow = evaluateTradeGuardrails({
    tradeUsd: 100,
    slippageBps: 50,
    quotePriceUsd: 1.016, // 160 bps raw gap
    coingeckoPriceUsd: 1.0,
    poolReserveUsd: 120_000,
    platformFeeBps: 15,
    solanaOnchain: { mintAuthorityRevoked: true, top10ConcentrationPct: 35 },
  });
  assert.equal(feeAdjustedAllow.allowed, true);
  assert.equal(feeAdjustedAllow.rawPriceGapBps, 160);
  assert.equal(feeAdjustedAllow.feeAdjustedPriceGapBps, 145);
  assert.equal(feeAdjustedAllow.platformFeeBps, 15);
});

test("screenNewPoolSafety & SPL Mint parser flag mutable authorities and thin liquidity", () => {
  assert.equal(isValidSolanaAddress(JUP_MINT), true);
  assert.equal(isValidSolanaAddress("bad!mint"), false);

  const buf = Buffer.alloc(82, 0);
  buf.writeUInt32LE(1, 0); // active mintAuthority
  Buffer.from(decodeBase58(JUP_MINT)).copy(buf, 4);
  buf.writeBigUInt64LE(500_000n, 36);
  buf.writeUInt8(6, 44);
  buf.writeUInt8(1, 45);
  buf.writeUInt32LE(0, 46); // revoked freezeAuthority

  const parsed = parseSplMintAccountData(buf.toString("base64"));
  assert.equal(parsed.mintAuthorityRevoked, false);
  assert.equal(parsed.mintAuthority, JUP_MINT);
  assert.equal(parsed.freezeAuthorityRevoked, true);

  const screen = screenNewPoolSafety(
    { reserveUsd: 9_000, fdvUsd: 5_000_000 },
    { minReserveUsd: 25_000, onchain: parsed }
  );
  assert.equal(screen.passed, false);
  assert.ok(screen.flags.some((f) => f.includes("Active mintAuthority")));
  assert.ok(screen.flags.some((f) => f.includes("Thin reserve")));
});
