import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  COINSTATS_AFFILIATE_URL,
  MAX_COUNTER_KEYS,
  buildJupFallbackUrl,
  createAttributionTracker,
  isBotUserAgent,
  sanitizePath,
  sanitizeSymbol,
  sanitizeToken,
} from "../../src/server/attribution.js";
import {
  AI_BOT_ALLOWLIST,
  SITE_ORIGIN,
  renderLlmsFullTxt,
  renderLlmsTxt,
  renderRobotsTxt,
  renderSitemapXml,
} from "../../src/web/aeoAssets.js";
import { renderAgentConsoleHtml } from "../../src/web/consoleUi.js";

const HUMAN_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

test("isBotUserAgent flags all required bot/preview UAs and empty UAs", () => {
  const bots = [
    "",
    "   ",
    null,
    undefined,
    "Discordbot/2.0",
    "TelegramBot (like TwitterBot)",
    "Twitterbot/1.0",
    "Slackbot-LinkExpanding 1.0",
    "WhatsApp/2.23",
    "facebookexternalhit/1.1",
    "LinkedInBot/1.0",
    "Googlebot/2.1",
    "Mozilla/5.0 (compatible; AEOAuditor/1.0)",
    "CustomCrawler/1.0",
    "SomeSpider/1.0",
    "crawl-service",
    "Yahoo! Slurp",
    "curl/8.5.0",
    "Wget/1.21",
    "python-requests/2.31.0",
    "node-fetch/3.3.0",
    "undici",
    "HeadlessChrome/131.0",
    "Chrome-Lighthouse",
    "LinkPreview/1.0",
    "fetcher-service",
  ];
  for (const ua of bots) {
    assert.equal(isBotUserAgent(ua), true, `Expected bot UA for: ${JSON.stringify(ua)}`);
  }
  assert.equal(isBotUserAgent(HUMAN_UA), false);
});

test("sanitizers strip addresses, tx signatures, query strings, and unsafe characters", () => {
  assert.equal(sanitizeToken("twitter_launch.v1-ok"), "twitter_launch.v1-ok");
  assert.equal(sanitizeToken("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"), null);
  assert.equal(sanitizeToken("0x7dA66ca0D44B08f11C03dA324915A3a4316c949b"), null);
  assert.equal(sanitizeToken("bad value<script>"), null);
  assert.equal(sanitizeToken("a".repeat(65)), null);

  assert.equal(sanitizeSymbol("SOL"), "SOL");
  assert.equal(sanitizeSymbol("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"), null);

  assert.equal(sanitizePath("/api/trade-guard"), "/api/trade-guard");
  assert.equal(sanitizePath("/token/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"), null);
  assert.equal(sanitizePath("/?wallet=abc"), null);

  assert.equal(
    buildJupFallbackUrl("https://jup.ag/portfolio"),
    "https://jup.ag/portfolio?utm_source=geckosentinel-mcp&utm_medium=referral&utm_campaign=fallback"
  );
});

test("bounded in-memory counters cap keys cleanly using __other__", () => {
  const logs = [];
  const tracker = createAttributionTracker({
    logger: (line) => logs.push(JSON.parse(line)),
    now: () => "2026-12-26T12:00:00.000Z",
  });
  for (let i = 0; i < MAX_COUNTER_KEYS + 15; i += 1) {
    tracker.recordTelemetryEvent({
      event: "swap_quote",
      userAgent: HUMAN_UA,
      utm_source: `src_${i}`,
    });
  }
  const summary = tracker.getSummary();
  assert.equal(summary.telemetryEvents.human, MAX_COUNTER_KEYS + 15);
  assert.equal(Object.keys(summary.telemetryEvents.bySourceHuman).length, MAX_COUNTER_KEYS + 1);
  assert.equal(summary.telemetryEvents.bySourceHuman.__other__, 15);
});

test("AEO discovery endpoints satisfy bot rules, content length, and live fee/cleanliness rules", () => {
  const robots = renderRobotsTxt();
  for (const bot of AI_BOT_ALLOWLIST) {
    assert.ok(robots.includes(`User-agent: ${bot}`), `Missing bot ${bot}`);
  }
  assert.equal(AI_BOT_ALLOWLIST.length, 12);
  assert.ok(robots.includes("Disallow: /go/"));
  assert.ok(robots.includes("Disallow: /api/telemetry/"));
  assert.ok(robots.includes(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`));
  assert.ok(robots.includes(`# llms.txt: ${SITE_ORIGIN}/llms.txt`));
  assert.ok(robots.includes(`# llms-full.txt: ${SITE_ORIGIN}/llms-full.txt`));

  const llms = renderLlmsTxt();
  assert.ok(llms.length >= 400);
  assert.equal(/jupiter\s+v6/i.test(llms), false);
  assert.ok(llms.includes("15 bps"));
  assert.ok(llms.includes("50 bps"));
  assert.ok(llms.includes("40 bps"));
  assert.ok(llms.includes("100% affiliate-free"));

  const llmsFull = renderLlmsFullTxt();
  assert.ok(llmsFull.length >= 900);
  assert.equal(/jupiter\s+v6/i.test(llmsFull), false);
  assert.ok(llmsFull.includes("coingecko_token_due_diligence"));
  assert.ok(llmsFull.includes("prepare_guarded_solana_swap"));

  const sitemap = renderSitemapXml();
  assert.ok(sitemap.includes(`<loc>${SITE_ORIGIN}/</loc>`));
  assert.equal(sitemap.includes("/go/"), false);
  assert.equal(sitemap.includes("noindex"), false);
});

test("console HTML passes Rule #15 script/JSON-LD validation, AEO structure, theme, and FTC disclosure checks", () => {
  const html = renderAgentConsoleHtml();

  // Head meta & canonical
  assert.ok(html.includes("<title>GeckoSentinel MCP"));
  const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i);
  assert.ok(descMatch, "Missing meta description");
  assert.ok(
    descMatch[1].length >= 120 && descMatch[1].length <= 160,
    `Description length ${descMatch[1].length} outside 120-160`
  );
  assert.ok(html.includes(`<link rel="canonical" href="${SITE_ORIGIN}/" />`));
  assert.ok(html.includes('property="og:title"'));

  // Exact 1 H1, question headings, table, TL;DR, raw word count >= 420
  const h1s = [...html.matchAll(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi)];
  assert.equal(h1s.length, 1);
  assert.ok(/<table\b/i.test(html));
  assert.ok(/Quick Summary \(TL;DR\)/i.test(html));

  const subheadings = [
    ...html.matchAll(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/gi),
  ].map((m) => m[1].replace(/<[^>]+>/g, " ").trim());
  const qHeadings = subheadings.filter((h) => h.includes("?"));
  assert.ok(qHeadings.length >= 2, `Expected >= 2 question headings, got ${qHeadings.length}`);

  const visibleText = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const wordCount = visibleText.split(/\s+/).length;
  assert.ok(wordCount >= 420, `Expected >= 420 words, got ${wordCount}`);

  // JSON-LD parse + required @graph types + FAQ parity with visible HTML
  const ldMatches = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  assert.equal(ldMatches.length, 1);
  const parsedLd = JSON.parse(ldMatches[0][1].trim());
  const types = new Set(parsedLd["@graph"].map((n) => n["@type"]));
  for (const required of ["Organization", "WebSite", "SoftwareApplication", "FAQPage"]) {
    assert.ok(types.has(required), `Missing JSON-LD type ${required}`);
  }
  const org = parsedLd["@graph"].find((n) => n["@type"] === "Organization");
  assert.ok(Array.isArray(org.sameAs) && org.sameAs.length >= 5);
  assert.ok(org.sameAs.includes("https://x.com/XYZyrA0"));
  assert.ok(org.sameAs.includes("https://www.youtube.com/@XYZyrAI"));
  assert.ok(org.sameAs.includes("https://specforge.dev"));

  const faq = parsedLd["@graph"].find((n) => n["@type"] === "FAQPage");
  assert.ok(faq.mainEntity.length >= 3);
  for (const qItem of faq.mainEntity) {
    assert.ok(visibleText.includes(qItem.name), `FAQ question missing in visible HTML: ${qItem.name}`);
  }

  // Rule #15: Validate every inline <script> block via new Function
  const jsRe =
    /<script(?![^>]*type=["']application\/ld\+json["'])(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/gi;
  let jsCount = 0;
  let m;
  while ((m = jsRe.exec(html)) !== null) {
    jsCount += 1;
    assert.doesNotThrow(() => new Function(m[1]), `Inline script #${jsCount} has syntax error`);
  }
  assert.ok(jsCount >= 1);

  // Dark theme default, no prefers-color-scheme: light, explicit toggle
  assert.ok(html.includes('data-theme="dark"'));
  assert.equal(html.includes("prefers-color-scheme"), false);
  assert.ok(html.includes('id="themeToggleBtn"'));
  assert.ok(html.includes("localStorage.getItem"));

  // Attribution, FTC disclosure, Plugin direct, jup.ag UTM tags
  assert.ok(html.includes('href="/go/coinstats?src=geckosentinel-footer"'));
  assert.ok(html.includes('rel="noopener noreferrer sponsored"'));
  assert.ok(html.includes("affiliate link"));
  assert.ok(html.includes("watch-only public addresses only"));
  assert.ok(html.includes("never share seed phrases"));
  assert.ok(html.includes("https://plugin.jup.ag/plugin-v1.js"));
  assert.ok(
    html.includes(
      "https://jup.ag/portfolio?utm_source=geckosentinel-mcp&utm_medium=referral&utm_campaign=fallback"
    )
  );
  assert.equal(html.includes(COINSTATS_AFFILIATE_URL), false);
});

test("no private emails, phone numbers, or secrets appear in src/web or src/server", () => {
  const files = [
    "src/server/attribution.js",
    "src/server/app.js",
    "src/web/aeoAssets.js",
    "src/web/consoleUi.js",
    "src/mcp/server.js",
  ];
  const forbiddenPatterns = [
    /@proton\.me\b/i,
    /@gmail\.com\b/i,
    /\+?1[\s.-]?\d{3}[\s.-]?\d{3}[\s.-]?\d{4}/,
    /CG-[A-Za-z0-9]{10,}/,
    /COINGECKO_PRO_API_KEY\s*=/,
    /JUPITER_API_KEY\s*=/,
  ];
  for (const rel of files) {
    const content = fs.readFileSync(path.resolve(rel), "utf8");
    for (const bad of forbiddenPatterns) {
      assert.equal(bad.test(content), false, `Found forbidden pattern ${bad} in ${rel}`);
    }
  }
  const mcpSrc = fs.readFileSync(path.resolve("src/mcp/server.js"), "utf8");
  assert.equal(/coinstats/i.test(mcpSrc), false);
  assert.equal(mcpSrc.includes("/go/"), false);
});
