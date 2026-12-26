/**
 * Interactive Agent Console UI for GeckoSentinel MCP.
 * Zero API keys in frontend; explicit CoinGecko & GeckoTerminal attribution on every view.
 * Integrates Jupiter Plugin Quick-Swap gated behind CLEAR / ALLOW guardrail results.
 * Includes server-rendered AEO structured data, comparison tables, FAQ, and privacy-safe web telemetry.
 * Note: MCP JSON-RPC tool outputs (`src/mcp/server.js`) remain 100% affiliate-free.
 */

import { COINGECKO_ATTRIBUTION } from "../proxy/coingeckoClient.js";
import { LAST_UPDATED, REPO_URL, SITE_ORIGIN } from "./aeoAssets.js";

const JUP_FALLBACK_QS =
  "utm_source=geckosentinel-mcp&utm_medium=referral&utm_campaign=fallback";

const FAQ_ITEMS = Object.freeze([
  {
    q: "What is GeckoSentinel MCP?",
    a: "GeckoSentinel MCP is a non-custodial Solana research and trade-safety agent exposing five Model Context Protocol (MCP) tools over POST /mcp alongside an interactive Web Console. Every memo and guardrail decision traces directly to live CoinGecko API market data and Solana Mainnet JSON-RPC SPL mint inspections rather than guesses.",
  },
  {
    q: "Are affiliate links included in GeckoSentinel MCP tool outputs?",
    a: "No. All MCP JSON-RPC 2.0 responses returned by POST /mcp are 100% affiliate-free, with zero CoinStats URLs, zero /go/ redirects, and zero promotional copy. An optional FTC-disclosed watch-only CoinStats affiliate link appears only in the Web Console footer and GitHub README next to the free Jupiter Portfolio alternative.",
  },
  {
    q: "How much does it cost to use GeckoSentinel MCP swaps?",
    a: "Running due-diligence memos, pool scouting, and price checks is free in the Web Console. Optional swap execution uses Jupiter Swap V2/v1 Router (15 bps / 0.15% with 0% Jupiter cut on initialized WSOL, USDC, and USDT fee accounts) or Jupiter Plugin Quick-Swap (50 bps / 0.50%, 40 bps net after Jupiter's 20% cut), failing safe to 0 bps if ATAs or the referral PDA are uninitialized. Direct jup.ag/swap fallback links do not charge on-chain referral fees.",
  },
  {
    q: "How are Solana wallets and portfolio trackers handled safely?",
    a: "GeckoSentinel MCP is strictly non-custodial and never stores private keys, seed phrases, or wallet signatures. Unsigned swap transactions and the integrated Jupiter Plugin Quick-Swap widget always require explicit user signing in Phantom or Solflare. For portfolio tracking, only use watch-only public wallet addresses or read-only exchange API keys.",
  },
]);

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildJsonLdString() {
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_ORIGIN}/#org`,
        name: "XYZyrAI",
        url: "https://specforge.dev",
        description:
          "Independent developer studio building verifiable Solana agents, MCP tooling, and developer APIs.",
        sameAs: [
          "https://github.com/XYZyrAI",
          REPO_URL,
          "https://x.com/XYZyrA0",
          "https://bsky.app/profile/xyzyrai.bsky.social",
          "https://www.youtube.com/@XYZyrAI",
          "https://specforge.dev",
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_ORIGIN}/#website`,
        url: `${SITE_ORIGIN}/`,
        name: "GeckoSentinel MCP",
        publisher: { "@id": `${SITE_ORIGIN}/#org` },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${SITE_ORIGIN}/#app`,
        name: "GeckoSentinel MCP",
        url: `${SITE_ORIGIN}/`,
        applicationCategory: "FinanceApplication",
        operatingSystem: "Web",
        codeRepository: REPO_URL,
        description:
          "Grounded Solana token due-diligence, new-pool safety scout, and guardrailed Jupiter swap MCP agent powered by CoinGecko API and Solana Mainnet RPC.",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
          url: `${SITE_ORIGIN}/`,
        },
        provider: { "@id": `${SITE_ORIGIN}/#org` },
      },
      {
        "@type": "FAQPage",
        "@id": `${SITE_ORIGIN}/#faq`,
        mainEntity: FAQ_ITEMS.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      },
    ],
  };
  return JSON.stringify(graph).replace(/</g, "\\u003c");
}

function renderFaqHtml() {
  return FAQ_ITEMS.map(
    (item) => `<div class="faq-item">
          <h3>${escapeHtml(item.q)}</h3>
          <p class="muted">${escapeHtml(item.a)}</p>
        </div>`
  ).join("\n        ");
}

export function renderAttributionBanner() {
  return `<div class="cg-attribution" data-attribution="coingecko">
  <span>Data powered by</span>
  <a href="${COINGECKO_ATTRIBUTION.coingeckoApiUrl}" target="_blank" rel="noopener noreferrer">CoinGecko API</a>
  <span>&amp;</span>
  <a href="${COINGECKO_ATTRIBUTION.geckoTerminalUrl}" target="_blank" rel="noopener noreferrer">GeckoTerminal</a>
  <span>+ Solana RPC &amp; Jupiter Swap</span>
</div>`;
}

export function renderAgentConsoleHtml() {
  const pageTitle = "GeckoSentinel MCP — Guardrailed Solana AI Agent";
  const pageDescription =
    "Grounded Solana token due-diligence, new-pool safety scout, and guardrailed Jupiter swap MCP agent powered by CoinGecko API and Solana Mainnet RPC.";

  return `<!doctype html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(pageDescription)}" />
  <link rel="canonical" href="${SITE_ORIGIN}/" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="GeckoSentinel MCP" />
  <meta property="og:title" content="${escapeHtml(pageTitle)}" />
  <meta property="og:description" content="${escapeHtml(pageDescription)}" />
  <meta property="og:url" content="${SITE_ORIGIN}/" />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="${escapeHtml(pageTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(pageDescription)}" />
  <script type="application/ld+json">${buildJsonLdString()}</script>
  <script src="https://plugin.jup.ag/plugin-v1.js" data-preload defer></script>
  <style>
    :root { --bg:#070b14; --header-bg:#0a101d; --card:#0e1627; --surface:#070b14; --border:#1e2d4a; --text:#e2e8f0; --pre-text:#cbd5e1; --muted:#94a3b8; --accent:#4ade80; --accent-ink:#052e16; --blue:#38bdf8; --blue-ink:#082f49; --sec-bg:#1e293b; }
    :root[data-theme="light"] { --bg:#f8fafc; --header-bg:#ffffff; --card:#ffffff; --surface:#f1f5f9; --border:#cbd5e1; --text:#0f172a; --pre-text:#1e293b; --muted:#475569; --accent:#059669; --accent-ink:#ffffff; --blue:#0284c7; --blue-ink:#ffffff; --sec-bg:#e2e8f0; }
    * { box-sizing: border-box; }
    body { margin:0; background:var(--bg); color:var(--text); font-family: system-ui, -apple-system, sans-serif; line-height:1.5; transition: background 0.15s ease, color 0.15s ease; }
    header { border-bottom:1px solid var(--border); padding:16px 24px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; background:var(--header-bg); }
    .brand { margin:0; font-size:20px; font-weight:800; line-height:1.25; }
    .brand span { color:var(--accent); }
    .cg-attribution { font-size:12px; color:var(--muted); display:flex; gap:6px; align-items:center; flex-wrap:wrap; }
    .cg-attribution a { color:var(--accent); text-decoration:none; font-weight:600; }
    main { max-width:1160px; margin:0 auto; padding:20px 24px 32px; }
    .tabs { display:flex; gap:8px; margin-bottom:16px; flex-wrap:wrap; }
    .tab-btn { background:var(--card); color:var(--muted); border:1px solid var(--border); border-radius:8px; padding:9px 14px; cursor:pointer; font-weight:600; }
    .tab-btn.active { background:var(--accent); color:var(--accent-ink); border-color:var(--accent); }
    .panel { display:none; }
    .panel.active { display:block; }
    .card { background:var(--card); border:1px solid var(--border); border-radius:12px; padding:16px; margin-bottom:16px; }
    .row { display:flex; gap:10px; flex-wrap:wrap; align-items:center; }
    input, select { background:var(--surface); border:1px solid var(--border); color:var(--text); border-radius:8px; padding:9px 12px; font-family:ui-monospace, monospace; font-size:13px; }
    input.wide { flex:1; min-width:260px; }
    button.primary { background:var(--blue); color:var(--blue-ink); border:none; border-radius:8px; padding:10px 16px; font-weight:700; cursor:pointer; }
    button.go-swap { background:var(--accent); color:var(--accent-ink); border:none; border-radius:8px; padding:10px 16px; font-weight:700; cursor:pointer; }
    button.secondary { background:var(--sec-bg); color:var(--text); border:1px solid var(--border); border-radius:8px; padding:8px 12px; font-weight:600; cursor:pointer; }
    pre { background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:12px; overflow-x:auto; font-size:12px; color:var(--pre-text); white-space:pre-wrap; }
    .muted { color:var(--muted); font-size:13px; }
    .fee-pill { display:inline-block; margin-top:10px; padding:5px 10px; border-radius:6px; background:var(--surface); border:1px solid var(--border); font-size:12px; color:var(--muted); }
    .plugin-host { margin-top:12px; border:1px solid var(--border); border-radius:10px; overflow:hidden; background:var(--surface); }
    .aeo-guide { margin-top:24px; }
    .aeo-tldr { border-left:3px solid var(--accent); padding:10px 14px; background:var(--surface); border-radius:0 8px 8px 0; font-size:14px; color:var(--text); margin:0 0 14px; }
    .aeo-guide h2 { font-size:16px; margin:16px 0 8px; }
    .aeo-guide h3 { font-size:14px; margin:12px 0 4px; color:var(--text); }
    .aeo-guide p { margin:0 0 8px; }
    .spec-table-wrap { overflow-x:auto; margin:10px 0 14px; }
    table.spec-table { width:100%; border-collapse:collapse; font-size:13px; }
    table.spec-table th, table.spec-table td { text-align:left; padding:8px 10px; border:1px solid var(--border); vertical-align:top; }
    table.spec-table th { background:var(--surface); color:var(--text); font-weight:700; }
    table.spec-table td { color:var(--pre-text); }
    .faq-item { border-top:1px solid var(--border); padding-top:8px; margin-top:8px; }
    .faq-item:first-of-type { border-top:none; padding-top:0; margin-top:0; }
    .aeo-links { display:flex; gap:14px; flex-wrap:wrap; font-size:12px; margin-top:12px; color:var(--muted); }
    .aeo-links a, .app-footer a { color:var(--accent); text-decoration:none; font-weight:600; }
    .aeo-links a:hover, .app-footer a:hover { text-decoration:underline; }
    .app-footer { max-width:1160px; margin:0 auto 28px; padding:14px 24px 0; border-top:1px solid var(--border); font-size:12px; color:var(--muted); }
  </style>
</head>
<body>
  <header>
    <div>
      <h1 class="brand">Gecko<span>Sentinel</span> MCP</h1>
      <div class="muted">Grounded Solana Due-Diligence, Pool Scout &amp; Guardrailed Swap Agent</div>
    </div>
    <div class="row">
      <button id="themeToggleBtn" class="secondary" type="button">☀️ Light</button>
      <button id="walletBtn" class="secondary" type="button">Connect Phantom / Solflare</button>
      ${renderAttributionBanner()}
    </div>
  </header>

  <main>
    <div class="tabs">
      <button class="tab-btn active" data-tab="dd">1. Token Due-Diligence Agent</button>
      <button class="tab-btn" data-tab="guard">2. Guardrailed Swap Check</button>
      <button class="tab-btn" data-tab="scout">3. New-Pool Scout</button>
      <button class="tab-btn" data-tab="mcp">4. MCP JSON-RPC Console</button>
    </div>

    <section id="tab-dd" class="panel active">
      <div class="card">
        <h2 style="margin-top:0;font-size:17px;">Grounded Token Due-Diligence Memo</h2>
        <p class="muted">Cross-checks CoinGecko Onchain pools &amp; prices with Solana Mainnet RPC SPL Mint authorities and top-10 concentration.</p>
        <div class="row">
          <input id="ddMint" class="wide" value="JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN" />
          <button id="runDdBtn" class="primary" type="button">Run Agent Memo</button>
          <button id="ddSwapHandoffBtn" class="go-swap" type="button" style="display:none;">Pass Check -&gt; Swap Safely</button>
        </div>
        <pre id="ddOut" style="margin-top:12px;">Click "Run Agent Memo" to inspect a Solana mint.</pre>
        <div style="margin-top:10px;">${renderAttributionBanner()}</div>
      </div>
    </section>

    <section id="tab-guard" class="panel">
      <div class="card">
        <h2 style="margin-top:0;font-size:17px;">Price-Check &amp; Policy Guardrail Engine</h2>
        <p class="muted">Compares Jupiter quote against CoinGecko reference price, pool reserve depth, and SPL mint authority before enabling swap execution.</p>
        <div class="row">
          <input id="inMint" class="wide" value="EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v" placeholder="Input Mint (USDC)" />
          <input id="outMint" class="wide" value="JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN" placeholder="Output Mint (JUP)" />
          <input id="amtAtomic" value="100000000" placeholder="Atomic amount (100 USDC = 100000000)" />
          <button id="runGuardBtn" class="primary" type="button">Check Policy Guardrail</button>
          <button id="execGuardSwapBtn" class="go-swap" type="button" style="display:none;">Execute Guarded Swap</button>
        </div>
        <div id="guardFeeBadge" class="fee-pill">Checking on-chain fee readiness...</div>
        <div id="guardPluginHost" class="plugin-host" style="display:none;"></div>
        <pre id="guardOut" style="margin-top:12px;">Policy defaults: maxTradeUsd=$500, maxSlippage=100bps, maxPriceGap=150bps (fee-adjusted), minReserve=$25,000.</pre>
        <div style="margin-top:10px;">${renderAttributionBanner()}</div>
      </div>
    </section>

    <section id="tab-scout" class="panel">
      <div class="card">
        <div class="row" style="justify-content:space-between;">
          <h2 style="margin:0;font-size:17px;">Solana New-Pool Safety Scout</h2>
          <button id="runScoutBtn" class="primary" type="button">Scan New Solana Pools</button>
        </div>
        <pre id="scoutOut" style="margin-top:12px;">Click "Scan New Solana Pools" to screen recent pools against liquidity &amp; SPL authority checks.</pre>
        <div style="margin-top:10px;">${renderAttributionBanner()}</div>
      </div>
    </section>

    <section id="tab-mcp" class="panel">
      <div class="card">
        <h2 style="margin-top:0;font-size:17px;">MCP JSON-RPC 2.0 Endpoint (<code>POST /mcp</code>)</h2>
        <div class="row">
          <button id="mcpListBtn" class="secondary" type="button">tools/list</button>
        </div>
        <pre id="mcpOut" style="margin-top:12px;">Inspect available MCP tools via POST /mcp.</pre>
        <div style="margin-top:10px;">${renderAttributionBanner()}</div>
      </div>
    </section>

    <section class="card aeo-guide" aria-label="Technical Overview and FAQ">
      <div class="aeo-tldr">
        <strong>Quick Summary (TL;DR):</strong> GeckoSentinel MCP is a non-custodial Solana due-diligence, new-pool safety scout, and guardrailed swap agent exposing five Model Context Protocol (MCP) tools over <code>POST /mcp</code>. It cross-checks live CoinGecko Onchain prices against Solana Mainnet RPC SPL mint authorities before unlocking Jupiter Swap V2/v1 execution. MCP tool outputs remain 100% affiliate-free.
      </div>

      <h2>How Does GeckoSentinel MCP Work and Which Tools Are Included?</h2>
      <p class="muted">All CoinGecko requests execute server-side with TTL caching so API keys never reach browser clients. Solana Mainnet RPC decodes raw 82-byte SPL Token Mint layouts to verify revoked mint and freeze authorities plus top-10 holder concentration before any swap transaction is returned or unlocked.</p>
      <div class="spec-table-wrap">
        <table class="spec-table">
          <thead>
            <tr>
              <th>MCP Tool</th>
              <th>Primary Sources</th>
              <th>Core Safety Output</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>coingecko_token_due_diligence</code></td>
              <td>CoinGecko Onchain tokens/pools + Solana RPC</td>
              <td>Citation-grounded memo, spot price, liquidity depth, SPL authorities, and top-10 holder share.</td>
            </tr>
            <tr>
              <td><code>solana_new_pool_scout</code></td>
              <td>CoinGecko <code>new_pools</code> + Solana RPC</td>
              <td>Screens pools against reserve floor ($25,000), float coverage (&gt;= 1% reserve/FDV), and authority flags.</td>
            </tr>
            <tr>
              <td><code>check_trade_price_guard</code></td>
              <td>CoinGecko price + Jupiter Swap v1 quote + RPC</td>
              <td>Evaluates fee-adjusted price gap, trade cap, slippage, depth, and mint authority without building a tx.</td>
            </tr>
            <tr>
              <td><code>prepare_guarded_solana_swap</code></td>
              <td>Same guardrail checks + Jupiter <code>/swap</code></td>
              <td>Returns an unsigned base64 transaction only when <code>guard.allowed === true</code>; never touches keys.</td>
            </tr>
            <tr>
              <td><code>explain_token_move</code></td>
              <td>Pool OHLCV + buy/sell flow + category markets</td>
              <td>Compares 24h token action against Solana ecosystem benchmark averages and DEX order flow.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>What Are the Default Trade Guardrails and Swap Fees?</h2>
      <p class="muted">Deterministic guardrails run before any swap transaction is built or unlocked: <code>maxTradeUsd=$500</code>, <code>maxSlippageBps=100</code> (1.00%), <code>maxPriceGapBps=150</code> (1.50% fee-adjusted), <code>minPoolReserveUsd=$25,000</code>, <code>maxTop10HolderPct=65%</code>, and <code>requireRevokedMintAuthority=true</code>. Jupiter fees auto-activate only when on-chain ATAs and referral PDAs verify via <code>/api/referral-config</code>; otherwise swaps fail safe to 0 bps.</p>
      <div class="spec-table-wrap">
        <table class="spec-table">
          <thead>
            <tr>
              <th>Execution Path</th>
              <th>Configured Fee</th>
              <th>Jupiter Cut</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Jupiter Swap V2/v1 Router API (<code>/swap/v1</code>)</td>
              <td>15 bps (0.15%)</td>
              <td>0% (15 bps net)</td>
              <td>Applies on initialized WSOL, USDC, and USDT fee accounts.</td>
            </tr>
            <tr>
              <td>Jupiter Plugin Quick-Swap (<code>plugin.jup.ag</code>)</td>
              <td>50 bps (0.50%)</td>
              <td>20% (40 bps net)</td>
              <td>Active when the referral PDA and fee ATAs pass live RPC checks.</td>
            </tr>
            <tr>
              <td>Direct <code>jup.ag/swap/</code> Fallback Link</td>
              <td>0 bps</td>
              <td>N/A</td>
              <td>Carries UTM referral attribution only; does not charge on-chain fees.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>Frequently Asked Questions</h2>
      ${renderFaqHtml()}

      <div class="aeo-links">
        <span>Last updated: ${LAST_UPDATED}</span>
        <a href="${REPO_URL}" target="_blank" rel="noopener noreferrer">GitHub Repo</a>
        <a href="/llms.txt">llms.txt</a>
        <a href="/llms-full.txt">llms-full.txt</a>
        <a href="/api/referral-config">Live Fee Readiness</a>
        <a href="https://longtail-microstructure-terminal.vercel.app/" target="_blank" rel="noopener noreferrer">LongTail Terminal</a>
        <a href="https://geckopulse-studio.vercel.app/" target="_blank" rel="noopener noreferrer">GeckoPulse Studio</a>
      </div>
    </section>
  </main>

  <footer class="app-footer" data-partner="coinstats">
    <span>Optional multi-chain tracking (watch-only public addresses only — never share seed phrases): <a href="/go/coinstats?src=geckosentinel-footer" target="_blank" rel="noopener noreferrer sponsored" data-coinstats-link="true">CoinStats</a> (affiliate link — free tier available) · Free Solana-only: <a href="https://jup.ag/portfolio?${JUP_FALLBACK_QS}" target="_blank" rel="noopener noreferrer" data-jup-fallback="portfolio">Jupiter Portfolio</a></span>
  </footer>

  <script>
    (function initTheme() {
      const btn = document.getElementById("themeToggleBtn");
      const apply = (t) => {
        const next = t === "light" ? "light" : "dark";
        document.documentElement.dataset.theme = next;
        btn.textContent = next === "dark" ? "☀️ Light" : "🌙 Dark";
      };
      let saved = "dark";
      try { saved = localStorage.getItem("gs_theme") || "dark"; } catch {}
      apply(saved);
      btn.addEventListener("click", () => {
        const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        apply(next);
        try { localStorage.setItem("gs_theme", next); } catch {}
      });
    })();

    const SAFE_PARAM_RE = /^[a-z0-9._-]{1,64}$/i;
    const ADDRESS_LIKE_RE = /^(0x[a-f0-9]{38,}|[1-9A-HJ-NP-Za-km-z]{32,120})$/i;
    const JUP_FALLBACK_QS = "${JUP_FALLBACK_QS}";

    function cleanAttrParam(val) {
      const s = String(val || "").trim();
      if (!s || !SAFE_PARAM_RE.test(s) || ADDRESS_LIKE_RE.test(s)) return "";
      return s;
    }

    const pageAttribution = (function readPageAttribution() {
      try {
        const qs = new URLSearchParams(window.location.search || "");
        return {
          utm_source: cleanAttrParam(qs.get("utm_source")),
          utm_medium: cleanAttrParam(qs.get("utm_medium")),
          utm_campaign: cleanAttrParam(qs.get("utm_campaign")),
          src: cleanAttrParam(qs.get("src")),
        };
      } catch {
        return { utm_source: "", utm_medium: "", utm_campaign: "", src: "" };
      }
    })();

    (function decorateCoinStatsLinks() {
      const ch = pageAttribution.utm_source || pageAttribution.src;
      if (!ch) return;
      document.querySelectorAll('a[href^="/go/coinstats"]').forEach((anchor) => {
        try {
          const u = new URL(anchor.getAttribute("href"), window.location.origin);
          if (!u.searchParams.get("ch")) {
            u.searchParams.set("ch", ch);
            anchor.setAttribute("href", u.pathname + u.search);
          }
        } catch {}
      });
    })();

    function sendTelemetry(event, extra) {
      try {
        const payload = {
          event,
          slot: cleanAttrParam(extra && extra.slot),
          utm_source: pageAttribution.utm_source || pageAttribution.src || undefined,
          utm_medium: pageAttribution.utm_medium || undefined,
          utm_campaign: pageAttribution.utm_campaign || undefined,
          path: (extra && extra.path) || window.location.pathname || "/",
          symbol: cleanAttrParam(extra && extra.symbol) || undefined,
        };
        const body = JSON.stringify(payload);
        if (navigator.sendBeacon) {
          const blob = new Blob([body], { type: "application/json" });
          if (navigator.sendBeacon("/api/telemetry/event", blob)) return;
        }
        fetch("/api/telemetry/event", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          keepalive: true,
        }).catch(() => {});
      } catch {}
    }

    document.addEventListener("click", (ev) => {
      const anchor = ev.target && ev.target.closest ? ev.target.closest('a[href^="https://jup.ag/"]') : null;
      if (!anchor) return;
      const slot = anchor.getAttribute("data-jup-fallback") || "jup-link";
      sendTelemetry("jup_fallback_click", { slot, path: "/" });
    });

    let connectedPubkey = null;
    let referralCfg = null;
    let lastDdMint = "";

    async function loadReferralConfig() {
      const badge = document.getElementById("guardFeeBadge");
      try {
        const res = await fetch("/api/referral-config");
        referralCfg = await res.json();
        const r = referralCfg.router || {};
        const p = referralCfg.plugin || {};
        if (p.ready && r.ready) {
          badge.textContent = "Fees live: " + r.configuredBps + " bps API (0% Jup cut) · " + p.configuredBps + " bps Quick-Swap (" + p.netIntegratorBps + " bps net)";
        } else if (r.ready) {
          badge.textContent = "API fee live: " + r.configuredBps + " bps (0% Jup cut) · Quick-Swap 0 bps (pending referral PDA)";
        } else if (p.ready) {
          badge.textContent = "Quick-Swap fee live: " + p.configuredBps + " bps (" + p.netIntegratorBps + " bps net)";
        } else {
          badge.textContent = "0 bps active today (guardrailed swap works immediately; fee auto-activates after wallet ATAs/PDA init).";
        }
      } catch {
        badge.textContent = "0 bps active (fee readiness check unavailable).";
      }
    }

    document.querySelectorAll(".tab-btn").forEach((b) => {
      b.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach((x) => x.classList.remove("active"));
        document.querySelectorAll(".panel").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        document.getElementById("tab-" + b.dataset.tab).classList.add("active");
      });
    });

    document.getElementById("walletBtn").addEventListener("click", async () => {
      const p = (window.phantom && window.phantom.solana) || window.solana || window.solflare;
      if (!p?.connect) { alert("Install Phantom or Solflare to sign guarded swaps."); return; }
      const res = await p.connect();
      connectedPubkey = res.publicKey?.toString() || null;
      document.getElementById("walletBtn").textContent = connectedPubkey ? connectedPubkey.slice(0, 4) + "..." + connectedPubkey.slice(-4) : "Connected";
    });

    document.getElementById("runDdBtn").addEventListener("click", async () => {
      const mint = document.getElementById("ddMint").value.trim();
      const handoffBtn = document.getElementById("ddSwapHandoffBtn");
      handoffBtn.style.display = "none";
      const res = await fetch("/api/due-diligence?mint=" + encodeURIComponent(mint));
      const data = await res.json();
      document.getElementById("ddOut").textContent = JSON.stringify(data, null, 2);
      if (res.ok && Array.isArray(data.warnings) && data.warnings.length === 0) {
        lastDdMint = mint;
        handoffBtn.style.display = "inline-block";
      }
    });

    document.getElementById("ddSwapHandoffBtn").addEventListener("click", () => {
      if (!lastDdMint) return;
      document.getElementById("outMint").value = lastDdMint;
      document.querySelector('[data-tab="guard"]').click();
    });

    document.getElementById("runGuardBtn").addEventListener("click", async () => {
      const swapBtn = document.getElementById("execGuardSwapBtn");
      const host = document.getElementById("guardPluginHost");
      swapBtn.style.display = "none";
      host.style.display = "none";
      const payload = {
        inputMint: document.getElementById("inMint").value.trim(),
        outputMint: document.getElementById("outMint").value.trim(),
        amountAtomic: document.getElementById("amtAtomic").value.trim(),
      };
      if (connectedPubkey) {
        payload.userPublicKey = connectedPubkey;
      }
      const res = await fetch("/api/trade-guard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      document.getElementById("guardOut").textContent = JSON.stringify(data, null, 2);
      sendTelemetry("swap_quote", { slot: "client-guard", path: "/api/trade-guard" });
      if (data && data.swapTransaction) {
        sendTelemetry("swap_tx_built", { slot: "client-guard", path: "/api/trade-guard" });
      }
      if (data && data.guard && data.guard.allowed === true) {
        swapBtn.style.display = "inline-block";
      }
    });

    document.getElementById("execGuardSwapBtn").addEventListener("click", () => {
      const host = document.getElementById("guardPluginHost");
      const inputMint = document.getElementById("inMint").value.trim();
      const outputMint = document.getElementById("outMint").value.trim();
      host.style.display = "block";
      host.style.height = "480px";
      sendTelemetry("swap_widget_open", { slot: "guard-plugin", path: "/" });
      if (!window.Jupiter || typeof window.Jupiter.init !== "function") {
        const fallbackHref = "https://jup.ag/swap/" + encodeURIComponent(inputMint) + "-" + encodeURIComponent(outputMint) + "?" + JUP_FALLBACK_QS;
        host.innerHTML = '<div style="padding:14px;font-size:13px;">Jupiter Plugin is loading. Retry shortly or <a style="color:var(--accent)" target="_blank" rel="noopener noreferrer" data-jup-fallback="swap" href="' + fallbackHref + '">open on jup.ag</a>.</div>';
        return;
      }
      const formProps = {
        initialInputMint: inputMint,
        initialOutputMint: outputMint,
      };
      if (referralCfg && referralCfg.plugin && referralCfg.plugin.ready && referralCfg.plugin.referralAccount) {
        formProps.referralAccount = referralCfg.plugin.referralAccount;
        formProps.referralFee = referralCfg.plugin.configuredBps;
      }
      window.Jupiter.init({
        displayMode: "integrated",
        integratedTargetId: "guardPluginHost",
        containerStyles: { height: "480px" },
        defaultExplorer: "Solscan",
        formProps,
        onSuccess: () => sendTelemetry("swap_tx_built", { slot: "guard-plugin", path: "/" }),
      });
    });

    document.getElementById("runScoutBtn").addEventListener("click", async () => {
      const res = await fetch("/api/scout");
      document.getElementById("scoutOut").textContent = JSON.stringify(await res.json(), null, 2);
    });

    document.getElementById("mcpListBtn").addEventListener("click", async () => {
      const res = await fetch("/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
      });
      document.getElementById("mcpOut").textContent = JSON.stringify(await res.json(), null, 2);
    });

    loadReferralConfig();
  </script>
</body>
</html>`;
}
