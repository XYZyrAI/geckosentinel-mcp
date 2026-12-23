/**
 * Non-custodial Jupiter Swap API v1 quote & swap transaction builder.
 * Returns unsigned serialized base64 transactions for Phantom/Solflare signing.
 * Supports live on-chain verified referral fees via `referralChecker` (fail-safe 0 bps when ATAs aren't initialized).
 */

import { DEFAULT_SWAP_V1_BASE } from "./referralConfig.js";
import { isValidSolanaAddress } from "./rpcClient.js";

export const DEFAULT_JUPITER_API_URL = DEFAULT_SWAP_V1_BASE;

export class JupiterClient {
  constructor({
    baseUrl = process.env.JUPITER_API_URL || process.env.JUPITER_API_BASE || DEFAULT_JUPITER_API_URL,
    apiKey = process.env.JUPITER_API_KEY || "",
    referralChecker = null,
    fetchImpl = globalThis.fetch,
  } = {}) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.apiKey = String(apiKey || "").trim();
    this.referralChecker = referralChecker;
    this.fetchImpl = fetchImpl;
  }

  _headers(extra = {}) {
    const headers = { Accept: "application/json", ...extra };
    if (this.apiKey) headers["x-api-key"] = this.apiKey;
    return headers;
  }

  async resolveFee({ inputMint, outputMint }) {
    if (!this.referralChecker) {
      return {
        platformFeeBps: 0,
        feeAccount: null,
        feeMint: null,
        configuredBps: 0,
        status: "unconfigured",
      };
    }
    return this.referralChecker.resolveRouterFeeForPair({ inputMint, outputMint });
  }

  async getQuote({ inputMint, outputMint, amountAtomic, slippageBps = 50, feeInfo = null }) {
    if (!isValidSolanaAddress(inputMint) || !isValidSolanaAddress(outputMint)) {
      throw new Error("Invalid Solana inputMint or outputMint");
    }
    const amt = BigInt(amountAtomic);
    if (amt <= 0n) throw new Error("amountAtomic must be positive");

    const fee = feeInfo || (await this.resolveFee({ inputMint, outputMint }));
    const qs = new URLSearchParams({
      inputMint,
      outputMint,
      amount: amt.toString(),
      slippageBps: String(Number(slippageBps)),
    });
    if (fee.platformFeeBps > 0 && fee.feeAccount) {
      qs.set("platformFeeBps", String(fee.platformFeeBps));
    }

    const resp = await this.fetchImpl(`${this.baseUrl}/quote?${qs.toString()}`, {
      headers: this._headers(),
    });
    if (!resp.ok) {
      const body = await resp.text().catch(() => "");
      throw new Error(`Jupiter quote HTTP ${resp.status}: ${body.slice(0, 200)}`);
    }
    return resp.json();
  }

  async buildSwapTransaction({ quoteResponse, userPublicKey, feeAccount = null }) {
    if (!isValidSolanaAddress(userPublicKey)) {
      throw new Error(`Invalid userPublicKey: ${userPublicKey}`);
    }
    const body = {
      quoteResponse,
      userPublicKey,
      wrapAndUnwrapSol: true,
      dynamicComputeUnitLimit: true,
    };
    if (feeAccount && isValidSolanaAddress(feeAccount)) {
      body.feeAccount = feeAccount;
    }
    const resp = await this.fetchImpl(`${this.baseUrl}/swap`, {
      method: "POST",
      headers: this._headers({ "Content-Type": "application/json" }),
      body: JSON.stringify(body),
    });
    if (!resp.ok) {
      const bodyText = await resp.text().catch(() => "");
      throw new Error(`Jupiter swap HTTP ${resp.status}: ${bodyText.slice(0, 200)}`);
    }
    return resp.json();
  }
}
