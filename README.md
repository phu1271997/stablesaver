# StableSaver ⚡

**StableSaver** is a cross-chain stablecoin yield aggregator on the TON blockchain, built for the **STON.fi Vibe Coding Hackathon**. It leverages the **Omniston cross-chain SDK (v1beta8)** to query real-time quotes and route deposits into high-liquidity stablecoin yield positions.

## 🔗 Live Application
- **Production URL**: [https://stablesaver.vercel.app](https://stablesaver.vercel.app)
- **Omniston Endpoint**: `wss://omni-ws-sandbox.ston.fi` (Sandbox / Testnet)

---

## 💡 Live vs. Simulated Disclosures (Honesty Badges)

StableSaver is fully transparent about what mechanics are live and what is simulated in the sandbox environment:

- **🟢 Live TON Transactions**: Native TON-to-Jetton swaps are executed on **TON Testnet**. The transaction payload is built using Omniston's `tonBuildSwap` method, encoded into a base64 BOC format, and submitted via **TonConnect**. Once approved, the transaction is tracked via its BOC hash on-chain, resolving to a live transaction link on `testnet.tonviewer.com`.
- **⚙️ Simulated EVM Transactions**: Cross-chain stablecoin deposits from EVM blockchains (USDC on Base or Polygon) retrieve real-time RFQ quotes from Omniston resolvers to calculate rates. However, because cross-chain settlement locks are restricted in the sandbox environment, the EVM-side locking and on-chain settlement are fully simulated in the UI. No fake hashes or block explorer links are generated.
- **📊 Savings Dashboards**: Separate totals are maintained for **Live Savings (TON)** and **Simulated Savings (EVM)** to ensure visual distinction. Growth projections and line charts are labeled as **Projected / Illustrative Growth (Yield is Simulated)**.

---

## 🚀 Key Features

1. **Multi-Section Premium Dashboard**:
   - Total Balance summary with a breakdown of live TON vs. simulated EVM savings.
   - Interactive custom **SVG Donut Chart** showing stablecoin asset allocation.
   - Interactive custom **SVG Line Chart** illustrating projected savings growth over 6 months based on average strategy APY.
2. **Stable Yield Market Browser**:
   - Browse pools (e.g. STON.fi V2 USDT-USDC LP) with TVL and APY metrics fetched live from the STON.fi API.
   - Clicking "Select Yield Strategy" pre-fills the deposit configuration and routes the user directly to the Deposit tab.
3. **Omniston RFQ Quoting Integration**:
   - Integrates `useRfq` react-query hook to stream real-time quotes directly from sandbox resolvers.
   - Transparently displays best rate, fee breakdown, and resolver name.
4. **Activity Ledger**:
   - Chronological list of all deposits.
   - Real TON transactions feature direct transaction status monitoring (pending -> settled) and links to the TON block explorer.
   - Simulated transactions display a `Simulated (EVM)` status pill with no fake explorer links.

---

## 🛠️ Technical Stack

- **Core**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS v4 (Glassmorphism theme, curated HSL color palette, dark mode defaults)
- **SDKs**:
  - `@ston-fi/omniston-sdk-react` (release `v0.8.3` - using Omniston v1beta8 protocol)
  - `@ston-fi/api` (for querying pool stats)
  - `@tonconnect/ui-react` (for TON wallet handshakes and signing)
  - `@ton/ton` & `@ton/core` (for transaction utilities and BOC parsing)
- **Polyfills**: `vite-plugin-node-polyfills` to support Buffer and event streams.

---

## ⚙️ Project Setup

### 1. Prerequisites
Ensure you have Node.js and `pnpm` installed:
```bash
npm install -g pnpm
```

### 2. Environment Variables
Create a `.env` file in the root directory (refer to `.env.example`):
```env
VITE_OMNISTON_WS_URL=wss://omni-ws-sandbox.ston.fi
VITE_MANIFEST_URL=https://stablesaver.vercel.app/tonconnect-manifest.json
```

### 3. Install Dependencies
```bash
pnpm install
```

### 4. Run Development Server
```bash
pnpm dev
```

### 5. Build for Production
```bash
pnpm build
```

---

## 📐 Wallet Connection Configuration (Dynamic Manifest)

To prevent wallet connection failures (e.g. Tonkeeper extension closing modal automatically or failing client-side handshake), StableSaver serves its `tonconnect-manifest.json` dynamically so the manifest URL matches the page's host origin:
- **Local Dev Server**: Handled via custom dev middleware intercepting `/tonconnect-manifest.json` in `vite.config.ts`.
- **Production Vercel**: Handled via serverless API route in `api/manifest.ts` and rewritten via `vercel.json`.
