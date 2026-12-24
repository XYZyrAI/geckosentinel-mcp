/**
 * Interactive Agent Console UI for GeckoSentinel MCP.
 * Zero API keys in frontend; explicit CoinGecko & GeckoTerminal attribution on every view.
 * Integrates Jupiter Plugin Quick-Swap gated behind CLEAR / ALLOW guardrail results.
 */

import { COINGECKO_ATTRIBUTION } from "../proxy/coingeckoClient.js";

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
  return `<!doctype html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>GeckoSentinel MCP — Guardrailed Solana AI Agent</title>
  <script src="https://plugin.jup.ag/plugin-v1.js" data-preload defer></script>
  <style>
    :root { --bg:#070b14; --header-bg:#0a101d; --card:#0e1627; --surface:#070b14; --border:#1e2d4a; --text:#e2e8f0; --pre-text:#cbd5e1; --muted:#94a3b8; --accent:#4ade80; --accent-ink:#052e16; --blue:#38bdf8; --blue-ink:#082f49; --sec-bg:#1e293b; }
    :root[data-theme="light"] { --bg:#f8fafc; --header-bg:#ffffff; --card:#ffffff; --surface:#f1f5f9; --border:#cbd5e1; --text:#0f172a; --pre-text:#1e293b; --muted:#475569; --accent:#059669; --accent-ink:#ffffff; --blue:#0284c7; --blue-ink:#ffffff; --sec-bg:#e2e8f0; }
    * { box-sizing: border-box; }
    body { margin:0; background:var(--bg); color:var(--text); font-family: system-ui, -apple-system, sans-serif; line-height:1.5; transition: background 0.15s ease, color 0.15s ease; }
    header { border-bottom:1px solid var(--border); padding:16px 24px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; background:var(--header-bg); }
    .brand { font-size:20px; font-weight:800; }
    .brand span { color:var(--accent); }
    .cg-attribution { font-size:12px; color:var(--muted); display:flex; gap:6px; align-items:center; flex-wrap:wrap; }
    .cg-attribution a { color:var(--accent); text-decoration:none; font-weight:600; }
    main { max-width:1160px; margin:0 auto; padding:20px 24px 48px; }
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
    .app-footer { max-width:1160px; margin:0 auto 28px; padding:14px 24px 0; border-top:1px solid var(--border); font-size:12px; color:var(--muted); }
    .app-footer a { color:var(--accent); text-decoration:none; font-weight:600; }
    .app-footer a:hover { text-decoration:underline; }
  </style>
</head>
<body>
  <header>
    <div>
      <div class="brand">Gecko<span>Sentinel</span> MCP</div>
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
  </main>

  <footer class="app-footer" data-partner="coinstats">
    <span>Optional multi-chain tracking (watch-only public addresses only — never share seed phrases): <a href="https://coinstats.app/r/partner/?utm_source=CoinStatsAffiliate&amp;utm_medium=aff&amp;utm_campaign=inf&amp;utm_id=CoinStatsAffiliate&amp;fpr=xyzyrai-35ccf9" target="_blank" rel="noopener noreferrer sponsored">CoinStats</a> (affiliate link — free tier available) · Free Solana-only: <a href="https://jup.ag/portfolio" target="_blank" rel="noopener noreferrer">Jupiter Portfolio</a></span>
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
      if (!window.Jupiter || typeof window.Jupiter.init !== "function") {
        host.innerHTML = '<div style="padding:14px;font-size:13px;">Jupiter Plugin is loading. Retry shortly or <a style="color:#4ade80" target="_blank" rel="noopener noreferrer" href="https://jup.ag/swap/' + encodeURIComponent(inputMint) + '-' + encodeURIComponent(outputMint) + '">open on jup.ag</a>.</div>';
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
