/**
 * Interactive Agent Console UI for GeckoSentinel MCP.
 * Zero API keys in frontend; explicit CoinGecko & GeckoTerminal attribution on every view.
 */

import { COINGECKO_ATTRIBUTION } from "../proxy/coingeckoClient.js";

export function renderAttributionBanner() {
  return `<div class="cg-attribution" data-attribution="coingecko">
  <span>Data powered by</span>
  <a href="${COINGECKO_ATTRIBUTION.coingeckoApiUrl}" target="_blank" rel="noopener noreferrer">CoinGecko API</a>
  <span>&amp;</span>
  <a href="${COINGECKO_ATTRIBUTION.geckoTerminalUrl}" target="_blank" rel="noopener noreferrer">GeckoTerminal</a>
  <span>+ Solana RPC &amp; Jupiter v6</span>
</div>`;
}

export function renderAgentConsoleHtml() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>GeckoSentinel MCP — Guardrailed Solana AI Agent</title>
  <style>
    :root { --bg:#070b14; --card:#0e1627; --border:#1e2d4a; --text:#e2e8f0; --muted:#94a3b8; --accent:#4ade80; --blue:#38bdf8; }
    * { box-sizing: border-box; }
    body { margin:0; background:var(--bg); color:var(--text); font-family: system-ui, -apple-system, sans-serif; line-height:1.5; }
    header { border-bottom:1px solid var(--border); padding:16px 24px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; background:#0a101d; }
    .brand { font-size:20px; font-weight:800; }
    .brand span { color:var(--accent); }
    .cg-attribution { font-size:12px; color:var(--muted); display:flex; gap:6px; align-items:center; flex-wrap:wrap; }
    .cg-attribution a { color:var(--accent); text-decoration:none; font-weight:600; }
    main { max-width:1160px; margin:0 auto; padding:20px 24px 48px; }
    .tabs { display:flex; gap:8px; margin-bottom:16px; flex-wrap:wrap; }
    .tab-btn { background:var(--card); color:var(--muted); border:1px solid var(--border); border-radius:8px; padding:9px 14px; cursor:pointer; font-weight:600; }
    .tab-btn.active { background:var(--accent); color:#052e16; border-color:var(--accent); }
    .panel { display:none; }
    .panel.active { display:block; }
    .card { background:var(--card); border:1px solid var(--border); border-radius:12px; padding:16px; margin-bottom:16px; }
    .row { display:flex; gap:10px; flex-wrap:wrap; align-items:center; }
    input, select { background:#070b14; border:1px solid var(--border); color:var(--text); border-radius:8px; padding:9px 12px; font-family:ui-monospace, monospace; font-size:13px; }
    input.wide { flex:1; min-width:260px; }
    button.primary { background:var(--blue); color:#082f49; border:none; border-radius:8px; padding:10px 16px; font-weight:700; cursor:pointer; }
    button.secondary { background:#1e293b; color:var(--text); border:1px solid var(--border); border-radius:8px; padding:8px 12px; font-weight:600; cursor:pointer; }
    pre { background:#070b14; border:1px solid var(--border); border-radius:8px; padding:12px; overflow-x:auto; font-size:12px; color:#cbd5e1; white-space:pre-wrap; }
    .muted { color:var(--muted); font-size:13px; }
  </style>
</head>
<body>
  <header>
    <div>
      <div class="brand">Gecko<span>Sentinel</span> MCP</div>
      <div class="muted">Grounded Solana Due-Diligence, Pool Scout &amp; Guardrailed Swap Agent</div>
    </div>
    <div class="row">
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
        </div>
        <pre id="ddOut" style="margin-top:12px;">Click "Run Agent Memo" to inspect a Solana mint.</pre>
        <div style="margin-top:10px;">${renderAttributionBanner()}</div>
      </div>
    </section>

    <section id="tab-guard" class="panel">
      <div class="card">
        <h2 style="margin-top:0;font-size:17px;">Price-Check &amp; Policy Guardrail Engine</h2>
        <p class="muted">Compares Jupiter quote against CoinGecko reference price, pool reserve depth, and SPL mint authority before returning an unsigned tx.</p>
        <div class="row">
          <input id="inMint" class="wide" value="EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v" placeholder="Input Mint (USDC)" />
          <input id="outMint" class="wide" value="JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN" placeholder="Output Mint (JUP)" />
          <input id="amtAtomic" value="100000000" placeholder="Atomic amount (100 USDC = 100000000)" />
          <button id="runGuardBtn" class="primary" type="button">Check Policy Guardrail</button>
        </div>
        <pre id="guardOut" style="margin-top:12px;">Policy defaults: maxTradeUsd=$500, maxSlippage=100bps, maxPriceGap=150bps, minReserve=$25,000.</pre>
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

  <script>
    document.querySelectorAll(".tab-btn").forEach((b) => {
      b.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach((x) => x.classList.remove("active"));
        document.querySelectorAll(".panel").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        document.getElementById("tab-" + b.dataset.tab).classList.add("active");
      });
    });

    document.getElementById("walletBtn").addEventListener("click", async () => {
      const p = window.solana || window.solflare;
      if (!p?.connect) { alert("Install Phantom or Solflare to sign guarded swaps."); return; }
      const res = await p.connect();
      const pk = res.publicKey?.toString() || "Connected";
      document.getElementById("walletBtn").textContent = pk.slice(0, 4) + "..." + pk.slice(-4);
    });

    document.getElementById("runDdBtn").addEventListener("click", async () => {
      const mint = document.getElementById("ddMint").value.trim();
      const res = await fetch("/api/due-diligence?mint=" + encodeURIComponent(mint));
      document.getElementById("ddOut").textContent = JSON.stringify(await res.json(), null, 2);
    });

    document.getElementById("runGuardBtn").addEventListener("click", async () => {
      const res = await fetch("/api/trade-guard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inputMint: document.getElementById("inMint").value.trim(),
          outputMint: document.getElementById("outMint").value.trim(),
          amountAtomic: document.getElementById("amtAtomic").value.trim(),
        }),
      });
      document.getElementById("guardOut").textContent = JSON.stringify(await res.json(), null, 2);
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
  </script>
</body>
</html>`;
}
