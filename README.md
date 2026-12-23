# Trade India | Simulated Trading Platform

A modern, high-performance simulated trading workstation and broker client portal built with **Next.js 16 (App Router)**, **TypeScript**, **MongoDB/Mongoose**, and **TradingView Charts**. 

---

## 🌟 Key Features

### 💻 Client Portal & Dashboard
- **Live Market Feeds**: Integration of TradingView's ticker tape and advanced interactive charting on the client dashboard and trading desk.
- **Dynamic Asset Tabs**: Toggle tracking between **FOREX** (EUR/USD, GBP/USD, USD/JPY) and **CRYPTO** (BTC/USD, ETH/USD) with live chart intervals (`1m`–`1W`) wired into TradingView Advanced Charts.
- **TradingView Suite**: Ticker tape (portal-wide), advanced charts, technical analysis, symbol overview, market overview board, and forex cross-rates matrix.
- **Responsive Layout**: A sidebar layout on desktop that collapses into a custom bottom navigation bar on mobile interfaces.

### ⚡ Real-Time Trade Execution Engine
- **Live Price Feeds**: Server-side price aggregator fetching real-time market rates from Binance (Crypto) and ExchangeRate API (Forex), with randomized micro-fluctuation fallbacks to guarantee 100% uptime.
- **Trade Execution Ticket**: simulated trade execution calculating units (`margin / entryPrice`), verifying margin availability, and capturing live entry execution prices.
- **Real-Time P&L Tracking**: The Open Positions book polls live pricing every 4 seconds, computing active floating profits/losses (PnL) on the fly.
- **Simulated Position Closing**: Instant close triggers executing positions at live rates, locking in realized profits/losses, and crediting updated margins back to the user's wallet.
- **Wallet & Funds Manager**: Provision mock demo funds (presets of `+$1k`, `+$10k`, `+$50k` or custom entries) to top up simulated margin balances.

### 🛡️ Secure Admin Portal (`/admin`)
- **Master Ledger**: Role-protected table displaying simulated positions opened by all users system-wide.
- **Live Analytics**: Real-time stats panels tracking total trades executed, trades logged today, and active trial user count.
- **CSV Data Exporter**: Quick utility to download master trade history files on both admin and client order pages.

---

## 🛠️ Technology Stack

- **Framework**: Next.js 16.3 (App Router with Turbopack compiler)
- **Programming Language**: TypeScript
- **Database**: MongoDB + Mongoose ODM (configured with global connection caching for serverless hot-reloads)
- **Styling**: Tailwind CSS + Custom CSS Variables matching the brand's premium gold theme
- **Authentication**: JWT-based secure authorization with HttpOnly cookie sessions
- **UI Components**: shadcn/ui primitives + Lucide Icons + Framer Motion animations

---

## 📂 Project Structure

```
├── app/
│   ├── admin/                  # Admin portal dashboard
│   ├── api/
│   │   ├── admin/trades/       # Admin global trade analytics
│   │   ├── auth/               # User authentication endpoints (login/register)
│   │   ├── market/prices/      # Multi-asset live price feed resolver
│   │   ├── trades/             # simulated orders GET/POST handlers
│   │   └── wallet/             # Mock balances and deposit endpoints
│   ├── app/
│   │   ├── dashboard/          # Client area main dashboard
│   │   ├── fund/               # Wallet fund deposit manager
│   │   ├── orders/             # Open positions & trade logs book
│   │   ├── settings/           # Theme preferences and alert preferences
│   │   ├── trading/            # Live chart simulated trading desk
│   │   ├── layout.tsx          # Client area layout router & auth guards
│   │   └── page.tsx            # Login area UI
│   ├── globals.css             # Main styling rules & color design tokens
│   └── layout.tsx              # Root HTML wrapper
├── components/
│   ├── ui/                     # Primitives (button, card, select, input, etc.)
│   ├── dashboard-layout.tsx    # Responsive desktop sidebar / mobile bottom nav
│   ├── site-header.tsx         # Sticky navigation header
│   ├── tradingview-chart.tsx              # Advanced Chart (tv.js)
│   ├── tradingview-ticker-tape.tsx        # Portal + marketing ticker
│   ├── tradingview-technical-analysis.tsx # Oscillator / MA consensus
│   ├── tradingview-symbol-overview.tsx    # Single-symbol area overview
│   ├── tradingview-market-overview.tsx    # Multi-tab market board
│   └── tradingview-forex-cross-rates.tsx  # Majors cross-rate matrix
├── lib/
│   ├── auth.ts                 # Secure token encryption helper
│   ├── models.ts               # Mongoose DB schemas (User, Order, Wallet)
│   ├── mongoose.ts             # Connection management caching
│   ├── price-service.ts        # Server-side Binance & ExchangeRate API connector
│   └── wallet.ts               # Wallet auto-provisioning helper
```

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js**: v18.x or higher
- **MongoDB**: A running MongoDB instance (local or Atlas)

### 2. Environment Variables Setup
Create a `.env.local` file in the root directory and configure the variables:
```env
MONGODB_URI=mongodb+srv://your-mongodb-connection-string
MONGODB_DB=globlefx
JWT_SECRET=your-secure-jwt-random-string
```

### 3. Installation
Install the project dependencies:
```bash
npm install
```

### 4. Running the App
Start the development server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) with your browser to load the landing page. Click **Sign In** to log in or create a simulated account to access the client portal.

### 5. Production Build
Compile and verify the TypeScript build structure:
```bash
npm run typecheck
npm run build
```
