/**
 * Entry point for GeckoSentinel MCP Agent server.
 */

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createAgentServer } from "./server/app.js";

function loadEnv(envPath) {
  if (!existsSync(envPath)) return;
  for (const raw of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#") || !line.includes("=")) continue;
    const idx = line.indexOf("=");
    const key = line.slice(0, idx).trim();
    const val = line.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
    if (!(key in process.env)) process.env[key] = val;
  }
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
loadEnv(path.resolve(__dirname, "..", ".env"));

const port = Number(process.env.PORT || 3090);
const host = process.env.HOST || "127.0.0.1";

const server = createAgentServer();
server.listen(port, host, () => {
  console.log(`GeckoSentinel MCP listening at http://${host}:${port}`);
});
