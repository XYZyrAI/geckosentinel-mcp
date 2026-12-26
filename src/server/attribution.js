/**
 * Privacy-safe attribution, transparent first-party affiliate redirect, and
 * bot-filtered telemetry helpers for GeckoSentinel MCP (web routes only).
 * MCP JSON-RPC tool outputs (`src/mcp/server.js`) never import this module.
 */

export const APP_ID = "geckosentinel-mcp";

export const COINSTATS_AFFILIATE_URL =
  "https://coinstats.app/r/partner/?utm_source=CoinStatsAffiliate&utm_medium=aff&utm_campaign=inf&utm_id=CoinStatsAffiliate&fpr=xyzyrai-35ccf9";

export const ALLOWED_COINSTATS_SOURCES = Object.freeze([
  "geckosentinel-footer",
  "geckosentinel-readme",
]);

export const ALLOWED_TELEMETRY_EVENTS = Object.freeze([
  "swap_widget_open",
  "swap_quote",
  "swap_tx_built",
  "jup_fallback_click",
]);

export const JUP_FALLBACK_UTM_PARAMS =
  "utm_source=geckosentinel-mcp&utm_medium=referral&utm_campaign=fallback";

export const MAX_TELEMETRY_BODY_BYTES = 4096;
export const MAX_COUNTER_KEYS = 200;

export const BOT_UA_PATTERN =
  /Discordbot|TelegramBot|Twitterbot|Slackbot|WhatsApp|facebookexternalhit|LinkedInBot|bot|crawler|spider|crawl|slurp|curl|wget|python-requests|node-fetch|undici|HeadlessChrome|Lighthouse|AEOAuditor|preview|fetch/i;

const COINSTATS_SRC_SET = new Set(ALLOWED_COINSTATS_SOURCES);
const TELEMETRY_EVENT_SET = new Set(ALLOWED_TELEMETRY_EVENTS);
const SAFE_TOKEN_RE = /^[a-z0-9._-]{1,64}$/i;
const SAFE_SYMBOL_RE = /^[a-z0-9._-]{1,16}$/i;
const SAFE_PATH_RE = /^\/[a-z0-9/_-]{0,63}$/i;
const EVM_ADDR_RE = /^0x[a-f0-9]{38,}$/i;
const BASE58_PUBKEY_OR_SIG_RE = /^[1-9A-HJ-NP-Za-km-z]{32,120}$/;

function looksLikeAddressOrSignature(str) {
  return EVM_ADDR_RE.test(str) || BASE58_PUBKEY_OR_SIG_RE.test(str);
}

export function isBotUserAgent(userAgent) {
  const ua = String(userAgent ?? "").trim();
  if (!ua) return true;
  return BOT_UA_PATTERN.test(ua);
}

export function sanitizeToken(value) {
  const s = String(value ?? "").trim();
  if (!s || !SAFE_TOKEN_RE.test(s) || looksLikeAddressOrSignature(s)) return null;
  return s;
}

export function sanitizeSymbol(value) {
  const s = String(value ?? "").trim();
  if (!s || !SAFE_SYMBOL_RE.test(s)) return null;
  return s;
}

export function sanitizePath(value) {
  const s = String(value ?? "").trim();
  if (!s || !SAFE_PATH_RE.test(s)) return null;
  const segments = s.split("/").filter(Boolean);
  if (segments.some((seg) => looksLikeAddressOrSignature(seg))) return null;
  return s;
}

export function buildJupFallbackUrl(baseUrl) {
  const u = new URL(baseUrl);
  u.searchParams.set("utm_source", "geckosentinel-mcp");
  u.searchParams.set("utm_medium", "referral");
  u.searchParams.set("utm_campaign", "fallback");
  return u.toString();
}

function bumpBoundedCounter(map, key) {
  if (!key) return;
  if (!map.has(key) && map.size >= MAX_COUNTER_KEYS) {
    map.set("__other__", (map.get("__other__") || 0) + 1);
    return;
  }
  map.set(key, (map.get(key) || 0) + 1);
}

function sendAttributionJson(res, statusCode, payload, extraHeaders = {}) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Robots-Tag": "noindex, nofollow",
    ...extraHeaders,
  });
  res.end(JSON.stringify(payload, null, 2));
}

async function readBoundedJsonBody(req, maxBytes = MAX_TELEMETRY_BODY_BYTES) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === "string") {
      if (Buffer.byteLength(req.body, "utf8") > maxBytes) {
        return { error: "payload_too_large", status: 413 };
      }
      const trimmed = req.body.trim();
      if (!trimmed) return { error: "invalid_json", status: 400 };
      try {
        return { data: JSON.parse(trimmed) };
      } catch {
        return { error: "invalid_json", status: 400 };
      }
    }
    if (Buffer.isBuffer(req.body)) {
      if (req.body.length > maxBytes) {
        return { error: "payload_too_large", status: 413 };
      }
      const trimmed = req.body.toString("utf8").trim();
      if (!trimmed) return { error: "invalid_json", status: 400 };
      try {
        return { data: JSON.parse(trimmed) };
      } catch {
        return { error: "invalid_json", status: 400 };
      }
    }
    if (typeof req.body === "object") {
      const serialized = JSON.stringify(req.body);
      if (Buffer.byteLength(serialized, "utf8") > maxBytes) {
        return { error: "payload_too_large", status: 413 };
      }
      return { data: req.body };
    }
    return { error: "invalid_json", status: 400 };
  }

  const contentLength = Number(req.headers?.["content-length"] || 0);
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    return { error: "payload_too_large", status: 413 };
  }

  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > maxBytes) {
      return { error: "payload_too_large", status: 413 };
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return { error: "invalid_json", status: 400 };
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { error: "invalid_json", status: 400 };
    }
    return { data: parsed };
  } catch {
    return { error: "invalid_json", status: 400 };
  }
}

export function createAttributionTracker({
  logger = (line) => console.info(line),
  now = () => new Date().toISOString(),
} = {}) {
  const startedAt = now();
  const state = {
    affiliate: {
      human: 0,
      botFiltered: 0,
      headRequests: 0,
      bySrcHuman: new Map(),
      bySrcBot: new Map(),
      byChannelHuman: new Map(),
    },
    telemetry: {
      human: 0,
      botFiltered: 0,
      byEventHuman: new Map(),
      byEventBot: new Map(),
      bySourceHuman: new Map(),
    },
  };

  function recordTelemetryEvent({
    event,
    userAgent = "",
    slot = null,
    utm_source = null,
    utm_medium = null,
    utm_campaign = null,
    path = null,
    symbol = null,
  } = {}) {
    const ev = String(event ?? "").trim();
    if (!TELEMETRY_EVENT_SET.has(ev)) {
      return null;
    }
    const isBot = isBotUserAgent(userAgent);
    const counted = !isBot;
    const cleanSlot = sanitizeToken(slot);
    const cleanUtmSource = sanitizeToken(utm_source);
    const cleanUtmMedium = sanitizeToken(utm_medium);
    const cleanUtmCampaign = sanitizeToken(utm_campaign);
    const cleanPath = sanitizePath(path);
    const cleanSymbol = sanitizeSymbol(symbol);

    if (counted) {
      state.telemetry.human += 1;
      bumpBoundedCounter(state.telemetry.byEventHuman, ev);
      if (cleanUtmSource) bumpBoundedCounter(state.telemetry.bySourceHuman, cleanUtmSource);
    } else {
      state.telemetry.botFiltered += 1;
      bumpBoundedCounter(state.telemetry.byEventBot, ev);
    }

    const record = {
      event: ev,
      category: "telemetry",
      app: APP_ID,
      slot: cleanSlot,
      utm_source: cleanUtmSource,
      utm_medium: cleanUtmMedium,
      utm_campaign: cleanUtmCampaign,
      path: cleanPath,
      symbol: cleanSymbol,
      isBot,
      counted,
      ts: now(),
    };
    try {
      logger(JSON.stringify(record));
    } catch {
      // Never fail user requests on log sink errors.
    }
    return { ok: true, event: ev, isBot, counted };
  }

  function handleCoinStatsRedirect(req, res, url) {
    const src = (url.searchParams.get("src") || "").trim();
    if (!COINSTATS_SRC_SET.has(src)) {
      return sendAttributionJson(res, 400, { error: "invalid_src" });
    }
    const channel = sanitizeToken(
      url.searchParams.get("ch") || url.searchParams.get("utm_source")
    );
    const campaign = sanitizeToken(url.searchParams.get("utm_campaign"));
    const isBot = isBotUserAgent(req.headers?.["user-agent"]);
    const isHead = req.method === "HEAD";
    const counted = !isBot && req.method === "GET";

    if (isHead) {
      state.affiliate.headRequests += 1;
    }
    if (counted) {
      state.affiliate.human += 1;
      bumpBoundedCounter(state.affiliate.bySrcHuman, src);
      if (channel) bumpBoundedCounter(state.affiliate.byChannelHuman, channel);
    } else if (isBot) {
      state.affiliate.botFiltered += 1;
      bumpBoundedCounter(state.affiliate.bySrcBot, src);
    }

    const record = {
      event: "affiliate_click",
      provider: "coinstats",
      app: APP_ID,
      src,
      channel,
      campaign,
      isBot,
      counted,
      ts: now(),
    };
    try {
      logger(JSON.stringify(record));
    } catch {
      // Never break redirect on log sink errors.
    }

    res.writeHead(302, {
      Location: COINSTATS_AFFILIATE_URL,
      "Cache-Control": "no-store, private",
      "X-Robots-Tag": "noindex, nofollow",
      "Referrer-Policy": "no-referrer-when-downgrade",
    });
    res.end();
  }

  async function handleTelemetryEvent(req, res) {
    const parsed = await readBoundedJsonBody(req, MAX_TELEMETRY_BODY_BYTES);
    if (parsed.error) {
      return sendAttributionJson(res, parsed.status, { error: parsed.error });
    }
    const body = parsed.data;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return sendAttributionJson(res, 400, { error: "invalid_json" });
    }
    const result = recordTelemetryEvent({
      event: body.event,
      userAgent: req.headers?.["user-agent"],
      slot: body.slot,
      utm_source: body.utm_source,
      utm_medium: body.utm_medium,
      utm_campaign: body.utm_campaign,
      path: body.path,
      symbol: body.symbol,
    });
    if (!result) {
      return sendAttributionJson(res, 400, { error: "invalid_event" });
    }
    return sendAttributionJson(res, 202, result);
  }

  function getSummary() {
    return {
      app: APP_ID,
      storage: "vercel-runtime-logs+ephemeral-instance-counters",
      startedAt,
      affiliateClicks: {
        provider: "coinstats",
        human: state.affiliate.human,
        botFiltered: state.affiliate.botFiltered,
        headRequests: state.affiliate.headRequests,
        bySrcHuman: Object.fromEntries(state.affiliate.bySrcHuman),
        bySrcBot: Object.fromEntries(state.affiliate.bySrcBot),
        byChannelHuman: Object.fromEntries(state.affiliate.byChannelHuman),
      },
      telemetryEvents: {
        human: state.telemetry.human,
        botFiltered: state.telemetry.botFiltered,
        byEventHuman: Object.fromEntries(state.telemetry.byEventHuman),
        byEventBot: Object.fromEntries(state.telemetry.byEventBot),
        bySourceHuman: Object.fromEntries(state.telemetry.bySourceHuman),
      },
    };
  }

  function handleTelemetrySummary(req, res) {
    return sendAttributionJson(res, 200, getSummary());
  }

  return {
    recordTelemetryEvent,
    handleCoinStatsRedirect,
    handleTelemetryEvent,
    handleTelemetrySummary,
    getSummary,
  };
}
