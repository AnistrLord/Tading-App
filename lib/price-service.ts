import { ALL_ASSETS, CRYPTO_ASSETS, getAssetBySymbol } from "@/lib/markets";

export type LiveQuote = {
  price: number;
  change: number;
  percent: number;
  asOf: number;
};

const TV_QUOTE_OVERRIDE: Record<string, string> = {
  XAGUSD: "TVC:SILVER",
};

const COINBASE_PRODUCTS: Record<string, string> = {
  BTCUSD: "BTC-USD",
  ETHUSD: "ETH-USD",
  SOLUSD: "SOL-USD",
  XRPUSD: "XRP-USD",
};

// Everything crypto that Coinbase does not cover is quoted off Binance's USDT
// pairs, batched into a single request.
const BINANCE_TICKERS: Record<string, string> = Object.fromEntries(
  CRYPTO_ASSETS.filter((asset) => !COINBASE_PRODUCTS[asset.symbol]).map((asset) => [
    asset.symbol,
    `${asset.base}USDT`,
  ])
);

const TV_SCAN_URL = "https://scanner.tradingview.com/global/scan";
const COINBASE_URL = "https://api.exchange.coinbase.com/products";
const BINANCE_24H_URL = "https://data-api.binance.vision/api/v3/ticker/24hr";
const CACHE_MS = 1000;
const FRESH_MS = 10_000;
// A delisted Binance pair keeps answering with its last traded price forever,
// so drop rows the exchange itself has not updated recently.
const EXCHANGE_STALE_MS = 15 * 60 * 1000;

type ScanRow = {
  s: string;
  d: [number | null, number | null, number | null];
};

type ScanResponse = {
  data?: ScanRow[];
};

type CoinbaseTicker = { price?: string };
type CoinbaseStats = { open?: string };

type Binance24h = {
  symbol: string;
  lastPrice: string;
  priceChange: string;
  priceChangePercent: string;
  closeTime?: number;
};

let cache: { at: number; quotes: Record<string, LiveQuote> } | null = null;
let inflight: Promise<Record<string, LiveQuote>> | null = null;

function normalizeSymbol(symbol: string): string {
  return symbol.toUpperCase().replace(/[^A-Z]/g, "");
}

function tvTickerFor(normSymbol: string): string {
  return TV_QUOTE_OVERRIDE[normSymbol] ?? getAssetBySymbol(normSymbol)?.tvSymbol ?? normSymbol;
}

function isFresh(quote: LiveQuote | undefined): quote is LiveQuote {
  return Boolean(quote && quote.price > 0 && Date.now() - quote.asOf < FRESH_MS);
}

export async function getLivePrice(symbol: string): Promise<number> {
  const quotes = await getLiveQuotes([symbol]);
  const quote = quotes[normalizeSymbol(symbol)];
  return isFresh(quote) ? quote.price : 0;
}

export async function getLivePrices(symbols: string[]): Promise<Record<string, number>> {
  const quotes = await getLiveQuotes(symbols);
  return Object.fromEntries(
    Object.entries(quotes)
      .filter(([, quote]) => isFresh(quote))
      .map(([symbol, quote]) => [symbol, quote.price])
  );
}

export async function getLiveQuotes(symbols: string[]): Promise<Record<string, LiveQuote>> {
  const unique = [...new Set(symbols.map(normalizeSymbol))];
  const snapshot = await refreshQuotes();
  const result: Record<string, LiveQuote> = {};
  for (const symbol of unique) {
    const quote = snapshot[symbol];
    if (quote && quote.price > 0) result[symbol] = quote;
  }
  return result;
}

async function refreshQuotes(): Promise<Record<string, LiveQuote>> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.quotes;
  if (inflight) return inflight;

  inflight = (async () => {
    const symbols = ALL_ASSETS.map((asset) => asset.symbol);
    const fresh: Record<string, LiveQuote> = {};
    await Promise.all([
      fillCoinbaseQuotes(symbols.filter((symbol) => COINBASE_PRODUCTS[symbol]), fresh),
      fillBinanceQuotes(symbols.filter((symbol) => BINANCE_TICKERS[symbol]), fresh),
      fillTradingViewQuotes(
        symbols.filter((symbol) => !COINBASE_PRODUCTS[symbol] && !BINANCE_TICKERS[symbol]),
        fresh
      ),
    ]);

    const quotes = { ...(cache?.quotes ?? {}) };
    for (const [symbol, quote] of Object.entries(fresh)) {
      if (quote.price > 0) quotes[symbol] = quote;
    }
    cache = { at: Date.now(), quotes };
    return quotes;
  })().finally(() => {
    inflight = null;
  });

  return inflight;
}

async function fillCoinbaseQuotes(symbols: string[], result: Record<string, LiveQuote>) {
  if (symbols.length === 0) return;
  const asOf = Date.now();
  await Promise.all(
    symbols.map(async (symbol) => {
      try {
        const product = COINBASE_PRODUCTS[symbol];
        const [tickerRes, statsRes] = await Promise.all([
          fetch(`${COINBASE_URL}/${product}/ticker`, {
            cache: "no-store",
            signal: AbortSignal.timeout(4000),
          }),
          fetch(`${COINBASE_URL}/${product}/stats`, {
            cache: "no-store",
            signal: AbortSignal.timeout(4000),
          }),
        ]);
        if (!tickerRes.ok) return;
        const ticker: CoinbaseTicker = await tickerRes.json();
        const price = Number(ticker.price);
        if (!(price > 0)) return;
        let open = 0;
        if (statsRes.ok) {
          const stats: CoinbaseStats = await statsRes.json();
          open = Number(stats.open);
        }
        const change = open > 0 ? price - open : 0;
        const percent = open > 0 ? (change / open) * 100 : 0;
        result[symbol] = { price, change, percent, asOf };
      } catch (err) {
        console.warn(`Coinbase quote failed for ${symbol}:`, err);
      }
    })
  );
}

async function fillBinanceQuotes(symbols: string[], result: Record<string, LiveQuote>) {
  if (symbols.length === 0) return;
  try {
    const tickers = symbols.map((symbol) => BINANCE_TICKERS[symbol]);
    const encoded = encodeURIComponent(JSON.stringify(tickers));
    const res = await fetch(`${BINANCE_24H_URL}?symbols=${encoded}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`Binance 24h error ${res.status}`);
    const rows: Binance24h[] = await res.json();
    const byTicker = new Map(rows.map((row) => [row.symbol, row]));
    const asOf = Date.now();
    for (const symbol of symbols) {
      const row = byTicker.get(BINANCE_TICKERS[symbol]);
      const price = row ? Number(row.lastPrice) : NaN;
      if (!(price > 0)) continue;
      const closeTime = Number(row?.closeTime);
      if (Number.isFinite(closeTime) && asOf - closeTime > EXCHANGE_STALE_MS) continue;
      const change = Number(row?.priceChange);
      const percent = Number(row?.priceChangePercent);
      result[symbol] = {
        price,
        change: Number.isFinite(change) ? change : 0,
        percent: Number.isFinite(percent) ? percent : 0,
        asOf,
      };
    }
  } catch (err) {
    console.warn("Binance quote fetch failed:", err);
  }
}

async function fillTradingViewQuotes(symbols: string[], result: Record<string, LiveQuote>) {
  if (symbols.length === 0) return;

  const tickerToNorm = new Map<string, string>();
  for (const symbol of symbols) {
    tickerToNorm.set(tvTickerFor(symbol), symbol);
  }

  try {
    const res = await fetch(TV_SCAN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "User-Agent": "Mozilla/5.0 (compatible; GlobleFX/1.0)",
      },
      body: JSON.stringify({
        symbols: { tickers: [...tickerToNorm.keys()], query: { types: [] } },
        columns: ["close", "change", "change_abs"],
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });

    if (!res.ok) throw new Error(`TradingView scan error ${res.status}`);

    const payload: ScanResponse = await res.json();
    const asOf = Date.now();
    for (const row of payload.data ?? []) {
      const symbol = tickerToNorm.get(row.s);
      if (!symbol) continue;
      const [close, percent, changeAbs] = row.d;
      const price = Number(close);
      if (!(price > 0)) continue;
      const percentValue = Number(percent);
      const changeValue = Number(changeAbs);
      result[symbol] = {
        price,
        change: Number.isFinite(changeValue) ? changeValue : 0,
        percent: Number.isFinite(percentValue) ? percentValue : 0,
        asOf,
      };
    }
  } catch (err) {
    console.warn("TradingView quote fetch failed:", err);
  }
}
