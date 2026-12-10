# Canary — Solana Exit-Trap Simulator, Zero-Day Phishing Guard & SPL Revoke

**Pre-sign Solana security desk: interactive "If I Ape" AMM exit-trap simulator, CoinGecko trending & DEX volume radar, zero-day website code scanner, 1-click SPL token revoke, Solana Blink, and Chrome extension.**

Built for **Long Tail: a CoinGecko API Hackathon on Solana (Consumer Apps Track)**.

> Data powered by [CoinGecko API](https://www.coingecko.com/en/api).

---

## Features

1. **Clean Swiss-Precision Security Desk (`web/`):**
   - **Zero-Day Phishing & Live Website Code Scanner:** Inspects up to 200 KB of live page HTML/JS for seed-phrase forms, hardcoded Telegram/Discord exfiltration webhooks, obfuscated `eval(atob)` Solana drainers, and brand-title spoofing, plus ICANN RDAP domain age and 55+ verified Solana dApp typosquat checks.
   - **Pre-Swap Token & Impersonator Audit:** Live CoinGecko token security score, liquidity depth, whale concentration, active LP removals, and fake-symbol impersonator checks.
   - **Wallet Scam Cleaner + 1-Click SPL Token Revoke:** Connect Phantom/Solflare (or paste any wallet) to audit SPL holdings & PnL for scam airdrops/dust AND scan Solana Mainnet SPL Token / Token-2022 delegate approvals with real 1-click onchain `Revoke` transactions.
   - **Live Solana New Pools Tab:** Real-time CoinGecko new pools feed with 1-click full security audit.
2. **Chrome Extension — Manifest V3 (`extension/`):**
   - Automatically injects an animated floating **SolShield Pill** on Solana dApps & suspicious lookalike domains.
   - Animated radar popup with instant current-tab phishing check + quick token mint audit.
3. **Shareable Solana Blink (`server/`):**
   - Implements Solana Actions spec (`GET /actions.json` and `GET /api/actions/check?mint=<address>`) so users can share a live pre-swap safety card anywhere.

---

## How Coingecko API is used

All CoinGecko requests are routed through `server/src/index.js` (`https://pro-api.coingecko.com/api/v3` with `x-cg-pro-api-key`, with graceful fallback to public GeckoTerminal endpoints):

- `GET /onchain/networks/solana/tokens/{address}/info` (GT Score, holder distribution, launchpad graduation, verified CoinGecko ID)
- `GET /onchain/networks/solana/tokens/{address}?include=top_pools&include_composition=true` (price, liquidity reserves, 24h volume, top pool)
- `GET /onchain/networks/solana/tokens/{address}/top_holders?holders=20` (Analyst+ whale concentration)
- `GET /onchain/networks/solana/pools/{pool_address}/liquidity_events` (Analyst+ active rug-pull liquidity removals)
- `GET /onchain/networks/solana/tokens/{address}/trades` (Analyst+ buy/sell dump pressure)
- `GET /onchain/wallets/{address}/balances?networks=solana` & `/onchain/wallets/{address}/pnl?networks=solana` (Analyst+ wallet toxic/dust scanner & PnL)
- `GET /onchain/networks/solana/new_pools` (Live threat ticker feed)

---

## How Solana is used

- **Browser Wallet Integration:** Connects directly to Phantom / Solflare (`window.solana`) to scan live Solana wallet holdings.
- **Solana Actions / Blinks:** Serves `GET /actions.json` and `GET /api/actions/check?mint=<address>` with Solana mainnet headers for shareable pre-swap safety checks.
- **Solana Ecosystem Anti-Phishing Registry:** Protects users against typosquatting and drainer domains targeting Jupiter, Raydium, Phantom, Solflare, Pump.fun, Meteora, Orca, Tensor, and Magic Eden.

---

## Setup & Run Locally

### 1. Start the Backend API + Solana Blink Server

```bash
cd server
cp .env.example .env
# Add your COINGECKO_API_KEY to server/.env
npm install
npm start
```

### 2. Start the Animated Web App

```bash
cd web
npm install
npm run dev
# Open http://localhost:5173
```

### 3. Load the Chrome Extension (MV3)

1. Open `chrome://extensions` in Chrome.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select `solshield-web/extension`.

---

## Attribution

All token, pool, holder, liquidity-event, and wallet data is powered by the **CoinGecko API** (`https://www.coingecko.com/en/api`).
