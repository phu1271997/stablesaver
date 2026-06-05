# StableSaver Demo Video Script 🎥
*A 60–90 second screen recording script for STON.fi Vibe Coding Hackathon submission.*

---

### [0:00 - 0:15] Introduction & Dashboard
**Visual:** Show the landing Dashboard tab with the connected wallet. Hover over the Total saver balance card, highlighting the division between "🟢 Live TON Savings" and "⚙️ Simulated EVM Savings". Hover over the SVG Donut chart and the SVG Growth Line chart.

**Audio:**
> "Hello! Today we are introducing StableSaver, a premium cross-chain stablecoin yield aggregator on TON, built using the STON.fi Omniston v1beta8 React SDK.
> Our dashboard keeps allocations completely transparent with separate trackers for Live TON assets and Simulated EVM assets, and shows projected growth over time."

---

### [0:15 - 0:35] Exploring Yield Strategies
**Visual:** Click the **Yield Strategies** tab. Scroll through the cards showing estimated APYs and Pool TVL. Show the green `🟢 Live STON.fi API` badges and the `⚙️ Simulated TVL` badges. Click **Select Yield Strategy** on the USDT-USDC Stable Pool LP.

**Audio:**
> "In our Yield Strategies tab, users can explore high-liquidity stablecoin positions on STON.fi. Metrics like TVL and APY are queried live from the STON.fi API. Clicking a strategy automatically pre-fills our deposit configuration and redirects us to the deposit flow."

---

### [0:35 - 1:10] Real-Time Quoting & Wallet Prompt
**Visual:** Switch to the **Deposit / Save** tab. Enter `5` TON. Point out the live Quote panel displaying resolver name (Omniston), the best route, and the estimated ask output. Click **Create Plan & Deposit** and show the Tonkeeper signing modal popping up immediately without validation errors.

**Audio:**
> "Here in the Deposit tab, StableSaver opens a live WebSocket stream to the Omniston sandbox resolvers. When we input an amount, it streams a real-time RFQ quote, displaying the exact route and resolver.
> When we click Deposit, our application maps the transaction payload into base64 BOC cells conforming strictly to TonConnect's validation schemas, triggering the Tonkeeper signing modal instantly."

---

### [1:10 - 1:30] Activity Ledger & Wrap-up
**Visual:** Close the signature prompt (cancel signing) and switch to the **Activity Ledger** tab. Scroll through the transactions. Point to the clickable `testnet.tonviewer.com` links on native TON swaps, and the `Simulated (EVM)` status tags.

**Audio:**
> "Finally, the Activity Ledger tracks deposit state transitions. Real TON swaps display on-chain transaction hashes linking directly to Tonviewer, while simulated cross-chain transactions carry a simulated label with no fake links.
> StableSaver delivers a secure, set-and-forget saving experience on TON. Thank you!"
