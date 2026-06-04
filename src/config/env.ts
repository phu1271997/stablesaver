export const OMNISTON_WS_URL = import.meta.env.VITE_OMNISTON_WS_URL || "wss://omni-ws-sandbox.ston.fi";

// Automatically fallback to testnet Toncenter if sandbox endpoint is selected
export const TONCENTER_ENDPOINT = import.meta.env.VITE_TONCENTER_ENDPOINT || 
  (OMNISTON_WS_URL.includes("sandbox") 
    ? "https://testnet.toncenter.com/api/v2/jsonRPC" 
    : "https://toncenter.com/api/v2/jsonRPC");
