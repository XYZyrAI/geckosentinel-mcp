/**
 * Solana Base58 validator, 82-byte SPL Mint binary parser, and Mainnet JSON-RPC client.
 */

const BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const BASE58_MAP = new Map(BASE58_ALPHABET.split("").map((ch, idx) => [ch, idx]));

export const DEFAULT_SOLANA_RPC_URL = "https://api.mainnet-beta.solana.com";

export function decodeBase58(input) {
  if (typeof input !== "string" || input.length === 0) {
    throw new Error("Base58 input must be a non-empty string");
  }
  const bytes = [0];
  for (const ch of input) {
    const val = BASE58_MAP.get(ch);
    if (val === undefined) throw new Error(`Invalid Base58 character: ${ch}`);
    let carry = val;
    for (let i = 0; i < bytes.length; i += 1) {
      carry += bytes[i] * 58;
      bytes[i] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  for (const ch of input) {
    if (ch !== "1") break;
    bytes.push(0);
  }
  return Uint8Array.from(bytes.reverse());
}

export function encodeBase58(bytes) {
  const digits = [0];
  for (const byte of bytes) {
    let carry = byte;
    for (let i = 0; i < digits.length; i += 1) {
      carry += digits[i] << 8;
      digits[i] = carry % 58;
      carry = Math.floor(carry / 58);
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = Math.floor(carry / 58);
    }
  }
  let out = "";
  for (const b of bytes) {
    if (b !== 0) break;
    out += "1";
  }
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    out += BASE58_ALPHABET[digits[i]];
  }
  return out;
}

export function isValidSolanaAddress(address) {
  try {
    return decodeBase58(address).length === 32;
  } catch {
    return false;
  }
}

export function parseSplMintAccountData(base64Data) {
  const buf = Buffer.from(base64Data, "base64");
  if (buf.length < 82) {
    throw new Error(`Expected >= 82 bytes for SPL Mint layout, got ${buf.length}`);
  }
  const mintAuthOpt = buf.readUInt32LE(0);
  const mintAuthority = mintAuthOpt === 1 ? encodeBase58(buf.subarray(4, 36)) : null;
  const supplyRaw = buf.readBigUInt64LE(36);
  const decimals = buf.readUInt8(44);
  const isInitialized = buf.readUInt8(45) === 1;
  const freezeAuthOpt = buf.readUInt32LE(46);
  const freezeAuthority = freezeAuthOpt === 1 ? encodeBase58(buf.subarray(50, 82)) : null;

  return {
    mintAuthorityRevoked: mintAuthority === null,
    mintAuthority,
    freezeAuthorityRevoked: freezeAuthority === null,
    freezeAuthority,
    supplyRaw: supplyRaw.toString(),
    decimals,
    isInitialized,
  };
}

export class SolanaRpcClient {
  constructor({
    rpcUrl = process.env.SOLANA_RPC_URL || DEFAULT_SOLANA_RPC_URL,
    fetchImpl = globalThis.fetch,
  } = {}) {
    this.rpcUrl = rpcUrl;
    this.fetchImpl = fetchImpl;
  }

  async _rpc(method, params) {
    const resp = await this.fetchImpl(this.rpcUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    });
    if (!resp.ok) throw new Error(`Solana RPC HTTP ${resp.status} on ${method}`);
    const payload = await resp.json();
    if (payload.error) {
      throw new Error(`Solana RPC error on ${method}: ${payload.error.message || "unknown"}`);
    }
    return payload.result;
  }

  async inspectMint(mintAddress) {
    if (!isValidSolanaAddress(mintAddress)) {
      throw new Error(`Invalid Solana mint address: ${mintAddress}`);
    }

    const [supplyRes, largestRes, acctRes] = await Promise.all([
      this._rpc("getTokenSupply", [mintAddress]),
      this._rpc("getTokenLargestAccounts", [mintAddress]),
      this._rpc("getAccountInfo", [mintAddress, { encoding: "base64" }]),
    ]);

    const totalSupplyUi = Number(supplyRes?.value?.uiAmount || 0);
    const decimals = Number(supplyRes?.value?.decimals ?? 0);
    const topHolders = (largestRes?.value || []).slice(0, 10).map((acc, idx) => {
      const uiAmount = Number(acc.uiAmount || 0);
      const pct = totalSupplyUi > 0 ? Number(((uiAmount / totalSupplyUi) * 100).toFixed(2)) : 0;
      return { rank: idx + 1, address: acc.address, uiAmount, pctOfSupply: pct };
    });

    const top10ConcentrationPct = Number(
      topHolders.reduce((sum, item) => sum + item.pctOfSupply, 0).toFixed(2)
    );

    let layout = null;
    const rawB64 = acctRes?.value?.data?.[0];
    if (typeof rawB64 === "string") {
      try {
        layout = parseSplMintAccountData(rawB64);
      } catch {
        layout = null;
      }
    }

    return {
      mintAddress,
      totalSupplyUi,
      decimals,
      top10ConcentrationPct,
      topHolders,
      mintAuthorityRevoked: layout?.mintAuthorityRevoked ?? null,
      freezeAuthorityRevoked: layout?.freezeAuthorityRevoked ?? null,
      mintAuthority: layout?.mintAuthority ?? null,
      freezeAuthority: layout?.freezeAuthority ?? null,
    };
  }
}
