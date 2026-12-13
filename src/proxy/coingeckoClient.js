/**
 * Server-side CoinGecko Pro / Demo / Public + GeckoTerminal client with TTL cache.
 * Secrets stay strictly on the server; every response carries CoinGecko attribution.
 */

export const COINGECKO_ATTRIBUTION = Object.freeze({
  text: "Powered by CoinGecko API & GeckoTerminal",
  coingeckoApiUrl: "https://www.coingecko.com/en/api",
  geckoTerminalUrl: "https://www.geckoterminal.com",
});

export class CoinGeckoClient {
  constructor({
    proApiKey = process.env.COINGECKO_PRO_API_KEY || "",
    demoApiKey = process.env.COINGECKO_DEMO_API_KEY || "",
    cacheTtlMs = Number(process.env.CACHE_TTL_MS || 30_000),
    fetchImpl = globalThis.fetch,
  } = {}) {
    this.proApiKey = proApiKey.trim();
    this.demoApiKey = demoApiKey.trim();
    this.cacheTtlMs = cacheTtlMs;
    this.fetchImpl = fetchImpl;
    this._cache = new Map();
  }

  get mode() {
    if (this.proApiKey) return "pro";
    if (this.demoApiKey) return "demo";
    return "public";
  }

  _buildRequest(path, { onchain = false } = {}) {
    if (this.proApiKey) {
      return {
        url: `https://pro-api.coingecko.com/api/v3${path}`,
        headers: {
          Accept: "application/json",
          "x-cg-pro-api-key": this.proApiKey,
        },
      };
    }
    if (onchain) {
      const gtPath = path.replace(/^\/onchain/, "");
      return {
        url: `https://api.geckoterminal.com/api/v2${gtPath}`,
        headers: { Accept: "application/json;version=20230302" },
      };
    }
    const headers = { Accept: "application/json" };
    if (this.demoApiKey) headers["x-cg-demo-api-key"] = this.demoApiKey;
    return { url: `https://api.coingecko.com/api/v3${path}`, headers };
  }

  async _getJson(path, { onchain = false } = {}) {
    const key = `${this.mode}:${onchain ? "oc" : "cg"}:${path}`;
    const now = Date.now();
    const cached = this._cache.get(key);
    if (cached && cached.expiresAt > now) return cached.value;

    const { url, headers } = this._buildRequest(path, { onchain });
    const resp = await this.fetchImpl(url, { headers });
    if (!resp.ok) {
      const text = await resp.text().catch(() => "");
      throw new Error(`CoinGecko API ${resp.status} for ${path}: ${text.slice(0, 200)}`);
    }
    const value = await resp.json();
    this._cache.set(key, { value, expiresAt: now + this.cacheTtlMs });
    return value;
  }

  async getSolanaToken(mint) {
    return this._getJson(
      `/onchain/networks/solana/tokens/${encodeURIComponent(mint)}?include=top_pools`,
      { onchain: true }
    );
  }

  async getSolanaTokenPools(mint) {
    return this._getJson(
      `/onchain/networks/solana/tokens/${encodeURIComponent(mint)}/pools?page=1`,
      { onchain: true }
    );
  }

  async getPoolOhlcv(poolAddress, timeframe = "hour", limit = 24) {
    return this._getJson(
      `/onchain/networks/solana/pools/${encodeURIComponent(poolAddress)}/ohlcv/${encodeURIComponent(timeframe)}?limit=${Number(limit)}`,
      { onchain: true }
    );
  }

  async getSolanaNewPools() {
    return this._getJson("/onchain/networks/solana/new_pools?include=base_token,dex", {
      onchain: true,
    });
  }

  async getSimpleSolanaTokenPrices(mints = []) {
    const joined = mints.map((m) => encodeURIComponent(m)).join(",");
    return this._getJson(
      `/simple/token_price/solana?contract_addresses=${joined}&vs_currencies=usd&include_24hr_change=true`,
      { onchain: false }
    );
  }

  async getSolanaCategoryMarkets(perPage = 25) {
    return this._getJson(
      `/coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=${Number(perPage)}&page=1&price_change_percentage=24h,7d`,
      { onchain: false }
    );
  }
}
