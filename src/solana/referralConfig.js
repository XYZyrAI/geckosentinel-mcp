import { isValidSolanaAddress } from "./rpcClient.js";

export const WSOL_MINT = "So11111111111111111111111111111111111111112";
export const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
export const USDT_MINT = "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB";
export const TOKEN_PROGRAM_ID = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
export const TOKEN_2022_PROGRAM_ID = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
export const REFERRAL_PROGRAM_ID = "REFER4ZgmyYx9c6He5XfaTMiGfdLwRnkV4RPp9t9iF3";
export const ULTRA_PROJECT_PUBKEY = "DkiqsTrw1u1bYFumumC7sCG2S8K25qc2vemJFHyW2wJc";
export const DEFAULT_SWAP_V1_BASE = "https://api.jup.ag/swap/v1";
export const PLUGIN_SCRIPT_URL = "https://plugin.jup.ag/plugin-v1.js";
export const DEFAULT_SOLANA_RPC_URL = "https://api.mainnet-beta.solana.com";

function cleanPubkey(val) {
  const s = String(val ?? "").trim();
  return isValidSolanaAddress(s) ? s : "";
}

function clampInt(val, min, max, fallback) {
  const n = Number.parseInt(String(val ?? ""), 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function isTokenProgramOwner(owner) {
  return owner === TOKEN_PROGRAM_ID || owner === TOKEN_2022_PROGRAM_ID;
}

export function loadReferralSettings(env = process.env) {
  const routerAtas = {};
  const wsolAta = cleanPubkey(env.JUPITER_FEE_ATA_WSOL);
  const usdcAta = cleanPubkey(env.JUPITER_FEE_ATA_USDC);
  const usdtAta = cleanPubkey(env.JUPITER_FEE_ATA_USDT);
  if (wsolAta) routerAtas[WSOL_MINT] = wsolAta;
  if (usdcAta) routerAtas[USDC_MINT] = usdcAta;
  if (usdtAta) routerAtas[USDT_MINT] = usdtAta;

  const pluginAtas = {};
  const refWsolAta = cleanPubkey(env.JUPITER_REFERRAL_ATA_WSOL);
  const refUsdcAta = cleanPubkey(env.JUPITER_REFERRAL_ATA_USDC);
  if (refWsolAta) pluginAtas[WSOL_MINT] = refWsolAta;
  if (refUsdcAta) pluginAtas[USDC_MINT] = refUsdcAta;

  return {
    wallet: cleanPubkey(env.JUPITER_FEE_WALLET),
    routerFeeBps: clampInt(env.JUPITER_FEE_BPS, 0, 1000, 15),
    routerAtas,
    referralAccount: cleanPubkey(env.JUPITER_REFERRAL_ACCOUNT),
    pluginAtas,
    pluginFeeBps: clampInt(env.JUPITER_PLUGIN_FEE_BPS, 50, 255, 50),
    rpcUrl: String(env.SOLANA_RPC_URL || DEFAULT_SOLANA_RPC_URL).trim() || DEFAULT_SOLANA_RPC_URL,
    apiKey: String(env.JUPITER_API_KEY || "").trim(),
  };
}

export function computeNetPluginBps(bps) {
  return Math.floor((Number(bps) * 8000) / 10_000);
}

export function createReferralReadinessChecker({
  settings = loadReferralSettings(process.env),
  fetchImpl = globalThis.fetch,
  ttlMs = 300_000,
  errorTtlMs = 30_000,
  timeoutMs = 5_000,
} = {}) {
  let cachedStatus = null;
  let expiresAt = 0;

  function buildUnconfiguredOrFailed(rpcError = null) {
    const routerEntries = Object.entries(settings.routerAtas);
    const pluginEntries = Object.entries(settings.pluginAtas);
    return {
      checkedAt: new Date().toISOString(),
      rpcUrl: settings.rpcUrl,
      rpcError,
      wallet: settings.wallet || null,
      router: {
        configuredBps: settings.routerFeeBps,
        activeMints: {},
        missingMints: routerEntries.map(([mint]) => mint),
        ready: false,
        accounts: settings.routerAtas,
      },
      plugin: {
        configuredBps: settings.pluginFeeBps,
        netIntegratorBps: computeNetPluginBps(settings.pluginFeeBps),
        jupiterCutPct: 20,
        ultraProject: ULTRA_PROJECT_PUBKEY,
        referralAccount: settings.referralAccount || null,
        referralAccountInitialized: false,
        initializedFeeAtas: [],
        missingFeeAtas: pluginEntries.map(([mint]) => mint),
        ready: false,
        referralActive: false,
        scriptUrl: PLUGIN_SCRIPT_URL,
      },
    };
  }

  async function getStatus({ forceRefresh = false } = {}) {
    const now = Date.now();
    if (!forceRefresh && cachedStatus && now < expiresAt) {
      return cachedStatus;
    }

    const routerEntries = Object.entries(settings.routerAtas);
    const pluginEntries = Object.entries(settings.pluginAtas);
    const pubkeys = [];
    const addKey = (k) => {
      if (!k) return -1;
      const existing = pubkeys.indexOf(k);
      if (existing >= 0) return existing;
      pubkeys.push(k);
      return pubkeys.length - 1;
    };

    const routerIdx = routerEntries.map(([mint, ata]) => [mint, ata, addKey(ata)]);
    const refAcctIdx = addKey(settings.referralAccount);
    const pluginAtaIdx = pluginEntries.map(([mint, ata]) => [mint, ata, addKey(ata)]);

    if (pubkeys.length === 0) {
      const status = buildUnconfiguredOrFailed(null);
      cachedStatus = status;
      expiresAt = now + ttlMs;
      return status;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetchImpl(settings.rpcUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "getMultipleAccounts",
          params: [pubkeys, { encoding: "base64", dataSlice: { offset: 0, length: 0 } }],
        }),
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`RPC HTTP ${res.status}`);
      }
      const json = await res.json();
      const values = json?.result?.value;
      if (!Array.isArray(values) || values.length !== pubkeys.length) {
        throw new Error("Malformed RPC getMultipleAccounts response");
      }

      const activeMints = {};
      const missingMints = [];
      for (const [mint, ata, idx] of routerIdx) {
        const acct = values[idx];
        if (acct && isTokenProgramOwner(acct.owner)) {
          activeMints[mint] = ata;
        } else {
          missingMints.push(mint);
        }
      }

      const refAcct = refAcctIdx >= 0 ? values[refAcctIdx] : null;
      const referralAccountInitialized = Boolean(refAcct && refAcct.owner === REFERRAL_PROGRAM_ID);

      const initializedFeeAtas = [];
      const missingFeeAtas = [];
      for (const [mint, ata, idx] of pluginAtaIdx) {
        const acct = values[idx];
        if (acct && isTokenProgramOwner(acct.owner)) {
          initializedFeeAtas.push({ mint, ata });
        } else {
          missingFeeAtas.push(mint);
        }
      }

      const pluginReady = Boolean(
        settings.referralAccount &&
          referralAccountInitialized &&
          initializedFeeAtas.length > 0 &&
          settings.pluginFeeBps >= 50 &&
          settings.pluginFeeBps <= 255
      );

      const status = {
        checkedAt: new Date().toISOString(),
        rpcUrl: settings.rpcUrl,
        rpcError: null,
        wallet: settings.wallet || null,
        router: {
          configuredBps: settings.routerFeeBps,
          activeMints,
          missingMints,
          ready: settings.routerFeeBps > 0 && Object.keys(activeMints).length > 0,
          accounts: settings.routerAtas,
        },
        plugin: {
          configuredBps: settings.pluginFeeBps,
          netIntegratorBps: computeNetPluginBps(settings.pluginFeeBps),
          jupiterCutPct: 20,
          ultraProject: ULTRA_PROJECT_PUBKEY,
          referralAccount: settings.referralAccount || null,
          referralAccountInitialized,
          initializedFeeAtas,
          missingFeeAtas,
          ready: pluginReady,
          referralActive: pluginReady,
          scriptUrl: PLUGIN_SCRIPT_URL,
        },
      };
      cachedStatus = status;
      expiresAt = now + ttlMs;
      return status;
    } catch (err) {
      const status = buildUnconfiguredOrFailed(err?.message || "RPC readiness check failed");
      cachedStatus = status;
      expiresAt = now + errorTtlMs;
      return status;
    } finally {
      clearTimeout(timer);
    }
  }

  async function resolveRouterFeeForPair({ inputMint, outputMint } = {}) {
    if (!settings.routerFeeBps || Object.keys(settings.routerAtas).length === 0) {
      return {
        platformFeeBps: 0,
        feeAccount: null,
        feeMint: null,
        configuredBps: settings.routerFeeBps,
        status: "unconfigured",
      };
    }
    const status = await getStatus();
    const active = status.router.activeMints;
    if (outputMint && active[outputMint]) {
      return {
        platformFeeBps: settings.routerFeeBps,
        feeAccount: active[outputMint],
        feeMint: outputMint,
        configuredBps: settings.routerFeeBps,
        status: "active",
      };
    }
    if (inputMint && active[inputMint]) {
      return {
        platformFeeBps: settings.routerFeeBps,
        feeAccount: active[inputMint],
        feeMint: inputMint,
        configuredBps: settings.routerFeeBps,
        status: "active",
      };
    }
    return {
      platformFeeBps: 0,
      feeAccount: null,
      feeMint: null,
      configuredBps: settings.routerFeeBps,
      status: "pending_ata_init",
    };
  }

  return {
    settings,
    getStatus,
    resolveRouterFeeForPair,
  };
}
