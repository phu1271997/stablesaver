# StableSaver Project Presentation & Pitch Script 🚀
*A comprehensive speaking and visual script for the STON.fi Vibe Coding Hackathon submission.*

---

## 📋 Presentation Overview
* **Target Duration:** 3 to 5 minutes
* **Audience:** Hackathon judges, STON.fi core developers, and potential DeFi users
* **Presenter Role:** Product Lead & Lead Architect
* **Tone:** Professional, technical, innovative, and user-centric

---

## 🎬 Act I: The Pitch & The Problem (0:00 - 1:00)

### Slide 1: Title & Vision
* **Visual:** StableSaver logo on a premium dark glassmorphic card, glowing indigo/cyan gradient background. 
* **Text on Screen:** 
  * **StableSaver** - *Set-and-forget cross-chain stablecoin yield optimizer on TON.*
  * Built using STON.fi Omniston v1beta8 SDK.
* **Visual Action:** Presenter starts on camera or sharing the static cover slide.

> **Voiceover (Script):**
> "Hello judges and fellow builders! Today, we are thrilled to present **StableSaver**—a set-and-forget cross-chain stablecoin saver that brings optimized decentralized yield to the TON ecosystem. 
> 
> In DeFi today, everyday users face two major hurdles: first, high friction in moving assets from chains like Base, Polygon, or Ethereum to TON to seek yield; and second, the complexity of manually finding the best swap routes and staking rates across multiple decentralized exchanges."

---

### Slide 2: The Solution & Value Proposition
* **Visual:** A high-level flowchart diagram:
  * **Inputs:** TON, USDT (TON), USDC (Base), USDT (Polygon) ──▶ **Omniston v1beta8 Router** ──▶ **Yield Strategies** (USDT-USDC LP / Staking).
* **Text on Screen:**
  * **Cross-chain Native:** Tap into liquidity on Base/Polygon/Ethereum.
  * **Best Price execution:** RFQ routing powered by STON.fi Omniston.
  * **Non-custodial Yield:** Direct deposit into STON.fi staking & pools.

> **Voiceover (Script):**
> "StableSaver solves this by abstracting the complexities of cross-chain routing and yield optimization into a unified, glassmorphic dashboard. 
> 
> Leveraging the new cross-chain capabilities of **Omniston v1beta8 SDK**, StableSaver allows users to choose their source token from multiple networks, fetches real-time RFQ quotes directly from solvers, and routes them to high-yield stablecoin saving plans on TON. 
> 
> It's designed to be simple, transparent, and completely non-custodial."

---

## 🖥️ Act II: Technical Deep-Dive & Architecture (1:00 - 2:00)

### Slide 3: Under the Hood (The Tech Stack)
* **Visual:** Icons or block diagrams representing:
  * React 19 + TypeScript + Vite
  * Tailwind CSS v4 (Glassmorphic theme)
  * `@ston-fi/omniston-sdk-react` (Hooks: `useRfq`, `useOmniston`)
  * `@tonconnect/ui-react` (Embedded wallets)
  * Vercel Serverless (Dynamic manifest origin resolution)
* **Text on Screen:**
  * **Frontend:** Built with React 19 for ultra-fast rendering.
  * **Routing:** WebSocket integration to Omniston Sandbox resolvers.
  * **Safety:** Strictly validated Base64 BOC serialization preventing wallet errors.

> **Voiceover (Script):**
> "Let’s take a look under the hood. StableSaver is built on React 19 and Tailwind CSS v4. 
> 
> Our core routing engine uses the **Omniston v1beta8 SDK**. When a user types an input amount, the app initiates a WebSocket stream using the `useRfq` hook to query real-time quotes from resolvers. 
> 
> For native TON swaps, we call `tonBuildSwap` to generate transaction payloads. A common blocker in TON dApps is wallet validation failure. We solved this by implementing a custom, browser-safe hexadecimal-to-base64 parser that converts raw message payloads into valid BOC cells starting with the `te6cc` prefix before passing them to **TonConnect**. This ensures that wallet signing prompts trigger instantly without validation errors."

---

### Slide 4: Transparency & Honesty Badges
* **Visual:** Zoom-in on the dashboard badges: `🟢 Live on TON` vs `⚙️ Simulated EVM`.
* **Text on Screen:**
  * **Absolute Transparency:** Clear distinction between on-chain execution and sandboxed simulations.
  * **No Fake Data:** No fake transaction hashes or misleading explorer links.

> **Voiceover (Script):**
> "Because we are building this during the hackathon sandbox stage, we operate on a principle of absolute transparency. We created **Honesty Badges** throughout the UI. 
> 
> Swaps from native TON or Jettons execute live on testnet/mainnet with real hashes, verified via the `swapTrack` WebSocket observable. 
> 
> For EVM networks like Base or Polygon, we query live RFQ quotes from solvers to show real exchange rates, but simulate the cross-chain settlement lock steps. There are no fake hashes or fake explorer links. Users know exactly what is simulated and what is live on-chain."

---

## 🕹️ Act III: Live Demo Walkthrough (2:00 - 4:00)

### Screen Walkthrough 1: Portfolio Dashboard
* **Visual:** The live dashboard tab is shown on screen. The presenter points out:
  * Total Saver Balance card showing `$X.XX` with a breakdown bar.
  * The custom SVG Donut Chart representing asset allocation ratios (USDT vs USDC).
  * The interactive SVG Projected Growth Trend Line Chart.
* **Presenter Action:** Type `2000` into the "Principal" box and `6.5` into the "APY" box on the chart panel. Watch the line redraw dynamically.

> **Voiceover (Script):**
> "Now, let’s jump into the live application. Here is our main dashboard. It's built with a custom glassmorphic premium theme. 
> 
> At the top, you can see your total saved balance, split dynamically between Live TON assets and Simulated EVM assets. 
> 
> To the right, our custom SVG Donut Chart shows your current stablecoin allocation ratio. 
> 
> Below that is our interactive Projected Growth Chart. Users can input their principal balance and target APY to visualize their compound earnings over 12 months, recalculated dynamically in the browser."

---

### Screen Walkthrough 2: Yield Strategies
* **Visual:** Presenter clicks on the **Save / Deposit** tab or **Strategies** tab.
* **Presenter Action:** Point out the different yield options (STON.fi LP Pool, USDT staking, USDC staking). Highlight the live TVL and APY metrics pulled from the STON.fi API.
* **Presenter Action:** Click the **Select Yield Strategy** on the `USDT-USDC Stable Pool LP` card.

> **Voiceover (Script):**
> "If we want to create a savings plan, we choose a target Yield Position. 
> 
> StableSaver pulls real-time pool metrics—like TVL and APY—directly from the STON.fi REST API. You can see the green 'Live Stats' badges. Let's select the STON.fi USDT-USDC Stable Pool LP strategy, which targets a high-liquidity yield pool."

---

### Screen Walkthrough 3: Real-Time RFQ Quoting & Deposit Execution
* **Visual:** The deposit configuration form is pre-filled.
* **Presenter Action:** 
  1. Click **TON Network** under source chain.
  2. Input `10` TON as the deposit amount.
  3. Point to the **Quote Panel** appearing immediately. Show the exchange rate, the resolver name, and the trade hops diagram (e.g. `TON ──▶ STON.fi V2 ──▶ USDT`).
  4. Click **Create Plan & Deposit**. The Tonkeeper wallet signature prompt modal immediately opens.

> **Voiceover (Script):**
> "We select our source chain. We’ll choose TON Network, select native TON token, and enter 10 TON. 
> 
> Instantly, the `useRfq` hook opens a WebSocket subscription. The Quote Panel appears, showing the real resolver quote, exchange rates, fee details, and the trade route hops. 
> 
> When I click 'Create Plan & Deposit', the app processes the Omniston payload, formats it into base64 BOC, and invokes TonConnect. The signing prompt triggers instantly, allowing the user to sign the transaction securely."

---

### Screen Walkthrough 4: Activity Ledger & Status Tracking
* **Visual:** Cancel the signing request to close the wallet modal. Navigate to the **Activity** tab.
* **Presenter Action:** Hover over the transaction list. Point out the clickable `testnet.tonviewer.com` transaction hash link and the status tags.

> **Voiceover (Script):**
> "Once submitted, the transaction appears in the Activity Ledger. 
> 
> For live TON transactions, we use the `swapTrack` WebSocket endpoint to follow the transaction progress. Once filled, it links directly to Tonviewer. 
> 
> For cross-chain transactions like USDC from Base, we showcase the quote, register the transaction, and simulate the lock state, showing a 'Simulated Settlement' status badge."

---

## 🚀 Act IV: Vision & Future Roadmap (4:00 - 4:30)

### Slide 5: The Roadmap & Conclusion
* **Visual:** A dark roadmap timeline graphic:
  * **Q3 2026:** Live HTLC cross-chain contract execution.
  * **Q4 2026:** Telegram Mira AI bot integration (chat-based saving).
  * **Q1 2027:** Additional TON yield platforms (LSDs, lending).
* **Text on Screen:**
  * **Omniston Cross-Chain Integration:** Full native EVM-TON settlement.
  * **Telegram Native:** Access savings directly through Mira AI bot commands.

> **Voiceover (Script):**
> "Looking ahead, our roadmap has two key milestones. First, we will expand the cross-chain settlement from a simulation to full production, integrating EVM smart contracts (HTLC locks) as Omniston cross-chain routes go live. 
> 
> Second, we are planning to build a **Mira AI bot integration**. By utilizing Mira's group memory and embedded TON wallets, users will be able to check their saving balances, top up their portfolios, and trigger swaps using simple chat commands like '@mira save 50 USDC from Polygon' directly inside Telegram.
> 
> StableSaver makes stablecoin saving secure, optimized, and cross-chain ready. Thank you for your time, and we'd love to hear your questions!"

---
*End of Script.*
