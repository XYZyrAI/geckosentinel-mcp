/**
 * Non-custodial Jupiter v6 quote & swap transaction builder.
 * Returns unsigned serialized base64 transactions for Phantom/Solflare signing.
 */

import { isValidSolanaAddress } from "./rpcClient.js";

export const DEFAULT_JUPITER_API_URL = "https://quote-api.jup.ag/v6";

export class JupiterClient {
  constructor({
    baseUrl = process.env.JUPITER_API_URL || DEFAULT_JUPITER_API_URL,
    fetchImpl = globalThis.fetch,
  } = {}) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.fetchImpl = fetchImpl;
  }

  async getQuote({ inputMint, outputMint, amountAtomic, slippageBps = 50 }) {
    if (!isValidSolanaAddress(inputMint) || !isValidSolanaAddress(outputMint)) {
      throw new Error("Invalid Solana inputMint or outputMint");
    }
    const amt = BigInt(amountAtomic);
    if (amt <= 0n) throw new Error("amountAtomic must be positive");

    const url =
      `${this.baseUrl}/quote?inputMint=${encodeURIComponent(inputMint)}` +
      `&outputMint=${encodeURIComponent(outputMint)}` +
      `&amount=${amt.toString()}` +
      `&slippageBps=${Number(slippageBps)}`;

    const resp = await this.fetchImpl(url, { headers: { Accept: "application/json" } });
    if (!resp.ok) {
      const body = await resp.text().catch(() => "");
      throw new Error(`Jupiter quote HTTP ${resp.status}: ${body.slice(0, 200)}`);
    }
    return resp.json();
  }

  async buildSwapTransaction({ quoteResponse, userPublicKey }) {
    if (!isValidSolanaAddress(userPublicKey)) {
      throw new Error(`Invalid userPublicKey: ${userPublicKey}`);
    }
    const resp = await this.fetchImpl(`${this.baseUrl}/swap`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        quoteResponse,
        userPublicKey,
        wrapAndUnwrapSol: true,
        dynamicComputeUnitLimit: true,
      }),
    });
    if (!resp.ok) {
      const body = await resp.text().catch(() => "");
      throw new Error(`Jupiter swap HTTP ${resp.status}: ${body.slice(0, 200)}`);
    }
    return resp.json();
  }
}
