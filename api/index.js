import { createAgentAppHandler } from "../src/server/app.js";
import { JupiterClient } from "../src/solana/jupiterClient.js";
import {
  DEFAULT_SWAP_V1_BASE,
  createReferralReadinessChecker,
  loadReferralSettings,
} from "../src/solana/referralConfig.js";

const referralSettings = loadReferralSettings(process.env);
const referralChecker = createReferralReadinessChecker({ settings: referralSettings });
const jupiter = new JupiterClient({
  baseUrl: process.env.JUPITER_API_URL || process.env.JUPITER_API_BASE || DEFAULT_SWAP_V1_BASE,
  apiKey: referralSettings.apiKey,
  referralChecker,
});

export default createAgentAppHandler({ jupiter, referralChecker });
