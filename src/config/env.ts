export const VITE_NETWORK = import.meta.env.VITE_NETWORK || "testnet";
export const isMainnet = VITE_NETWORK === "mainnet";

export const OMNISTON_WS_URL = isMainnet
  ? "wss://omni-ws.ston.fi"
  : "wss://omni-ws-sandbox.ston.fi";

export const TONCENTER_ENDPOINT = isMainnet
  ? "https://toncenter.com/api/v2/jsonRPC"
  : "https://testnet.toncenter.com/api/v2/jsonRPC";

export const EXPLORER_BASE = isMainnet
  ? "https://tonviewer.com"
  : "https://testnet.tonviewer.com";

export const TONCENTER_API_KEY = import.meta.env.VITE_TONCENTER_API_KEY || "";

console.log("[StableSaver] Network configuration resolved:", {
  VITE_NETWORK,
  OMNISTON_WS_URL,
  TONCENTER_ENDPOINT,
  EXPLORER_BASE,
  isMainnet,
  hasApiKey: !!TONCENTER_API_KEY,
});
