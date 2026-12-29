export type MarketKind = "forex" | "crypto";

export type MarketAsset = {
  kind: MarketKind;
  label: string;
  pair: string;
  symbol: string;
  tvSymbol: string;
  base: string;
  quote: string;
};

export const FOREX_ASSETS: MarketAsset[] = [
  { kind: "forex", label: "XAU / USD", pair: "XAU/USD", symbol: "XAUUSD", tvSymbol: "OANDA:XAUUSD", base: "XAU", quote: "USD" },
  { kind: "forex", label: "XAG / USD", pair: "XAG/USD", symbol: "XAGUSD", tvSymbol: "OANDA:XAGUSD", base: "XAG", quote: "USD" },
  { kind: "forex", label: "XPT / USD", pair: "XPT/USD", symbol: "XPTUSD", tvSymbol: "TVC:PLATINUM", base: "XPT", quote: "USD" },
  { kind: "forex", label: "XPD / USD", pair: "XPD/USD", symbol: "XPDUSD", tvSymbol: "TVC:PALLADIUM", base: "XPD", quote: "USD" },
  { kind: "forex", label: "EUR / USD", pair: "EUR/USD", symbol: "EURUSD", tvSymbol: "FX_IDC:EURUSD", base: "EUR", quote: "USD" },
  { kind: "forex", label: "GBP / USD", pair: "GBP/USD", symbol: "GBPUSD", tvSymbol: "FX_IDC:GBPUSD", base: "GBP", quote: "USD" },
  { kind: "forex", label: "USD / JPY", pair: "USD/JPY", symbol: "USDJPY", tvSymbol: "FX_IDC:USDJPY", base: "USD", quote: "JPY" },
  { kind: "forex", label: "AUD / USD", pair: "AUD/USD", symbol: "AUDUSD", tvSymbol: "FX_IDC:AUDUSD", base: "AUD", quote: "USD" },
  { kind: "forex", label: "USD / CAD", pair: "USD/CAD", symbol: "USDCAD", tvSymbol: "FX_IDC:USDCAD", base: "USD", quote: "CAD" },
  { kind: "forex", label: "USD / CHF", pair: "USD/CHF", symbol: "USDCHF", tvSymbol: "FX_IDC:USDCHF", base: "USD", quote: "CHF" },
  { kind: "forex", label: "NZD / USD", pair: "NZD/USD", symbol: "NZDUSD", tvSymbol: "FX_IDC:NZDUSD", base: "NZD", quote: "USD" },
  { kind: "forex", label: "EUR / GBP", pair: "EUR/GBP", symbol: "EURGBP", tvSymbol: "FX_IDC:EURGBP", base: "EUR", quote: "GBP" },
  { kind: "forex", label: "EUR / JPY", pair: "EUR/JPY", symbol: "EURJPY", tvSymbol: "FX_IDC:EURJPY", base: "EUR", quote: "JPY" },
  { kind: "forex", label: "EUR / CHF", pair: "EUR/CHF", symbol: "EURCHF", tvSymbol: "FX_IDC:EURCHF", base: "EUR", quote: "CHF" },
  { kind: "forex", label: "EUR / AUD", pair: "EUR/AUD", symbol: "EURAUD", tvSymbol: "FX_IDC:EURAUD", base: "EUR", quote: "AUD" },
  { kind: "forex", label: "EUR / CAD", pair: "EUR/CAD", symbol: "EURCAD", tvSymbol: "FX_IDC:EURCAD", base: "EUR", quote: "CAD" },
  { kind: "forex", label: "EUR / NZD", pair: "EUR/NZD", symbol: "EURNZD", tvSymbol: "FX_IDC:EURNZD", base: "EUR", quote: "NZD" },
  { kind: "forex", label: "GBP / JPY", pair: "GBP/JPY", symbol: "GBPJPY", tvSymbol: "FX_IDC:GBPJPY", base: "GBP", quote: "JPY" },
  { kind: "forex", label: "GBP / CHF", pair: "GBP/CHF", symbol: "GBPCHF", tvSymbol: "FX_IDC:GBPCHF", base: "GBP", quote: "CHF" },
  { kind: "forex", label: "GBP / AUD", pair: "GBP/AUD", symbol: "GBPAUD", tvSymbol: "FX_IDC:GBPAUD", base: "GBP", quote: "AUD" },
  { kind: "forex", label: "GBP / CAD", pair: "GBP/CAD", symbol: "GBPCAD", tvSymbol: "FX_IDC:GBPCAD", base: "GBP", quote: "CAD" },
  { kind: "forex", label: "GBP / NZD", pair: "GBP/NZD", symbol: "GBPNZD", tvSymbol: "FX_IDC:GBPNZD", base: "GBP", quote: "NZD" },
  { kind: "forex", label: "AUD / JPY", pair: "AUD/JPY", symbol: "AUDJPY", tvSymbol: "FX_IDC:AUDJPY", base: "AUD", quote: "JPY" },
  { kind: "forex", label: "AUD / CHF", pair: "AUD/CHF", symbol: "AUDCHF", tvSymbol: "FX_IDC:AUDCHF", base: "AUD", quote: "CHF" },
  { kind: "forex", label: "AUD / CAD", pair: "AUD/CAD", symbol: "AUDCAD", tvSymbol: "FX_IDC:AUDCAD", base: "AUD", quote: "CAD" },
  { kind: "forex", label: "AUD / NZD", pair: "AUD/NZD", symbol: "AUDNZD", tvSymbol: "FX_IDC:AUDNZD", base: "AUD", quote: "NZD" },
  { kind: "forex", label: "NZD / JPY", pair: "NZD/JPY", symbol: "NZDJPY", tvSymbol: "FX_IDC:NZDJPY", base: "NZD", quote: "JPY" },
  { kind: "forex", label: "NZD / CHF", pair: "NZD/CHF", symbol: "NZDCHF", tvSymbol: "FX_IDC:NZDCHF", base: "NZD", quote: "CHF" },
  { kind: "forex", label: "NZD / CAD", pair: "NZD/CAD", symbol: "NZDCAD", tvSymbol: "FX_IDC:NZDCAD", base: "NZD", quote: "CAD" },
  { kind: "forex", label: "CAD / JPY", pair: "CAD/JPY", symbol: "CADJPY", tvSymbol: "FX_IDC:CADJPY", base: "CAD", quote: "JPY" },
  { kind: "forex", label: "CAD / CHF", pair: "CAD/CHF", symbol: "CADCHF", tvSymbol: "FX_IDC:CADCHF", base: "CAD", quote: "CHF" },
  { kind: "forex", label: "CHF / JPY", pair: "CHF/JPY", symbol: "CHFJPY", tvSymbol: "FX_IDC:CHFJPY", base: "CHF", quote: "JPY" },
  { kind: "forex", label: "SGD / JPY", pair: "SGD/JPY", symbol: "SGDJPY", tvSymbol: "OANDA:SGDJPY", base: "SGD", quote: "JPY" },
  { kind: "forex", label: "EUR / SGD", pair: "EUR/SGD", symbol: "EURSGD", tvSymbol: "OANDA:EURSGD", base: "EUR", quote: "SGD" },
  { kind: "forex", label: "GBP / SGD", pair: "GBP/SGD", symbol: "GBPSGD", tvSymbol: "OANDA:GBPSGD", base: "GBP", quote: "SGD" },
  { kind: "forex", label: "AUD / SGD", pair: "AUD/SGD", symbol: "AUDSGD", tvSymbol: "OANDA:AUDSGD", base: "AUD", quote: "SGD" },
  { kind: "forex", label: "NZD / SGD", pair: "NZD/SGD", symbol: "NZDSGD", tvSymbol: "OANDA:NZDSGD", base: "NZD", quote: "SGD" },
  { kind: "forex", label: "CAD / SGD", pair: "CAD/SGD", symbol: "CADSGD", tvSymbol: "OANDA:CADSGD", base: "CAD", quote: "SGD" },
  { kind: "forex", label: "USD / MXN", pair: "USD/MXN", symbol: "USDMXN", tvSymbol: "OANDA:USDMXN", base: "USD", quote: "MXN" },
  { kind: "forex", label: "USD / ZAR", pair: "USD/ZAR", symbol: "USDZAR", tvSymbol: "OANDA:USDZAR", base: "USD", quote: "ZAR" },
  { kind: "forex", label: "USD / TRY", pair: "USD/TRY", symbol: "USDTRY", tvSymbol: "OANDA:USDTRY", base: "USD", quote: "TRY" },
  { kind: "forex", label: "USD / SGD", pair: "USD/SGD", symbol: "USDSGD", tvSymbol: "OANDA:USDSGD", base: "USD", quote: "SGD" },
  { kind: "forex", label: "USD / HKD", pair: "USD/HKD", symbol: "USDHKD", tvSymbol: "OANDA:USDHKD", base: "USD", quote: "HKD" },
  { kind: "forex", label: "USD / SEK", pair: "USD/SEK", symbol: "USDSEK", tvSymbol: "OANDA:USDSEK", base: "USD", quote: "SEK" },
  { kind: "forex", label: "USD / NOK", pair: "USD/NOK", symbol: "USDNOK", tvSymbol: "OANDA:USDNOK", base: "USD", quote: "NOK" },
  { kind: "forex", label: "USD / DKK", pair: "USD/DKK", symbol: "USDDKK", tvSymbol: "OANDA:USDDKK", base: "USD", quote: "DKK" },
  { kind: "forex", label: "USD / PLN", pair: "USD/PLN", symbol: "USDPLN", tvSymbol: "OANDA:USDPLN", base: "USD", quote: "PLN" },
  { kind: "forex", label: "USD / CNH", pair: "USD/CNH", symbol: "USDCNH", tvSymbol: "OANDA:USDCNH", base: "USD", quote: "CNH" },
  { kind: "forex", label: "USD / THB", pair: "USD/THB", symbol: "USDTHB", tvSymbol: "OANDA:USDTHB", base: "USD", quote: "THB" },
  { kind: "forex", label: "USD / HUF", pair: "USD/HUF", symbol: "USDHUF", tvSymbol: "OANDA:USDHUF", base: "USD", quote: "HUF" },
  { kind: "forex", label: "USD / CZK", pair: "USD/CZK", symbol: "USDCZK", tvSymbol: "OANDA:USDCZK", base: "USD", quote: "CZK" },
  { kind: "forex", label: "EUR / TRY", pair: "EUR/TRY", symbol: "EURTRY", tvSymbol: "OANDA:EURTRY", base: "EUR", quote: "TRY" },
  { kind: "forex", label: "EUR / PLN", pair: "EUR/PLN", symbol: "EURPLN", tvSymbol: "OANDA:EURPLN", base: "EUR", quote: "PLN" },
  { kind: "forex", label: "EUR / SEK", pair: "EUR/SEK", symbol: "EURSEK", tvSymbol: "OANDA:EURSEK", base: "EUR", quote: "SEK" },
  { kind: "forex", label: "EUR / NOK", pair: "EUR/NOK", symbol: "EURNOK", tvSymbol: "OANDA:EURNOK", base: "EUR", quote: "NOK" },
  { kind: "forex", label: "EUR / ZAR", pair: "EUR/ZAR", symbol: "EURZAR", tvSymbol: "OANDA:EURZAR", base: "EUR", quote: "ZAR" },
  { kind: "forex", label: "GBP / ZAR", pair: "GBP/ZAR", symbol: "GBPZAR", tvSymbol: "OANDA:GBPZAR", base: "GBP", quote: "ZAR" },
  { kind: "forex", label: "USD / INR", pair: "USD/INR", symbol: "USDINR", tvSymbol: "FX_IDC:USDINR", base: "USD", quote: "INR" },
  { kind: "forex", label: "EUR / INR", pair: "EUR/INR", symbol: "EURINR", tvSymbol: "FX_IDC:EURINR", base: "EUR", quote: "INR" },
  { kind: "forex", label: "GBP / INR", pair: "GBP/INR", symbol: "GBPINR", tvSymbol: "FX_IDC:GBPINR", base: "GBP", quote: "INR" },
  { kind: "forex", label: "USD / KRW", pair: "USD/KRW", symbol: "USDKRW", tvSymbol: "FX_IDC:USDKRW", base: "USD", quote: "KRW" },
  { kind: "forex", label: "USD / IDR", pair: "USD/IDR", symbol: "USDIDR", tvSymbol: "FX_IDC:USDIDR", base: "USD", quote: "IDR" },
  { kind: "forex", label: "USD / PHP", pair: "USD/PHP", symbol: "USDPHP", tvSymbol: "FX_IDC:USDPHP", base: "USD", quote: "PHP" },
  { kind: "forex", label: "USD / TWD", pair: "USD/TWD", symbol: "USDTWD", tvSymbol: "FX_IDC:USDTWD", base: "USD", quote: "TWD" },
  { kind: "forex", label: "USD / MYR", pair: "USD/MYR", symbol: "USDMYR", tvSymbol: "FX_IDC:USDMYR", base: "USD", quote: "MYR" },
  { kind: "forex", label: "USD / BRL", pair: "USD/BRL", symbol: "USDBRL", tvSymbol: "FX_IDC:USDBRL", base: "USD", quote: "BRL" },
  { kind: "forex", label: "USD / AED", pair: "USD/AED", symbol: "USDAED", tvSymbol: "FX_IDC:USDAED", base: "USD", quote: "AED" },
];

export const CRYPTO_ASSETS: MarketAsset[] = [
  { kind: "crypto", label: "BTC / USD", pair: "BTC/USD", symbol: "BTCUSD", tvSymbol: "COINBASE:BTCUSD", base: "BTC", quote: "USD" },
  { kind: "crypto", label: "ETH / USD", pair: "ETH/USD", symbol: "ETHUSD", tvSymbol: "COINBASE:ETHUSD", base: "ETH", quote: "USD" },
  { kind: "crypto", label: "SOL / USD", pair: "SOL/USD", symbol: "SOLUSD", tvSymbol: "COINBASE:SOLUSD", base: "SOL", quote: "USD" },
  { kind: "crypto", label: "BNB / USD", pair: "BNB/USD", symbol: "BNBUSD", tvSymbol: "BINANCE:BNBUSDT", base: "BNB", quote: "USD" },
  { kind: "crypto", label: "XRP / USD", pair: "XRP/USD", symbol: "XRPUSD", tvSymbol: "COINBASE:XRPUSD", base: "XRP", quote: "USD" },
  { kind: "crypto", label: "ADA / USD", pair: "ADA/USD", symbol: "ADAUSD", tvSymbol: "BINANCE:ADAUSDT", base: "ADA", quote: "USD" },
  { kind: "crypto", label: "DOGE / USD", pair: "DOGE/USD", symbol: "DOGEUSD", tvSymbol: "BINANCE:DOGEUSDT", base: "DOGE", quote: "USD" },
  { kind: "crypto", label: "TRX / USD", pair: "TRX/USD", symbol: "TRXUSD", tvSymbol: "BINANCE:TRXUSDT", base: "TRX", quote: "USD" },
  { kind: "crypto", label: "AVAX / USD", pair: "AVAX/USD", symbol: "AVAXUSD", tvSymbol: "BINANCE:AVAXUSDT", base: "AVAX", quote: "USD" },
  { kind: "crypto", label: "LINK / USD", pair: "LINK/USD", symbol: "LINKUSD", tvSymbol: "BINANCE:LINKUSDT", base: "LINK", quote: "USD" },
  { kind: "crypto", label: "DOT / USD", pair: "DOT/USD", symbol: "DOTUSD", tvSymbol: "BINANCE:DOTUSDT", base: "DOT", quote: "USD" },
  { kind: "crypto", label: "POL / USD", pair: "POL/USD", symbol: "POLUSD", tvSymbol: "BINANCE:POLUSDT", base: "POL", quote: "USD" },
  { kind: "crypto", label: "LTC / USD", pair: "LTC/USD", symbol: "LTCUSD", tvSymbol: "BINANCE:LTCUSDT", base: "LTC", quote: "USD" },
  { kind: "crypto", label: "BCH / USD", pair: "BCH/USD", symbol: "BCHUSD", tvSymbol: "BINANCE:BCHUSDT", base: "BCH", quote: "USD" },
  { kind: "crypto", label: "XLM / USD", pair: "XLM/USD", symbol: "XLMUSD", tvSymbol: "BINANCE:XLMUSDT", base: "XLM", quote: "USD" },
  { kind: "crypto", label: "ATOM / USD", pair: "ATOM/USD", symbol: "ATOMUSD", tvSymbol: "BINANCE:ATOMUSDT", base: "ATOM", quote: "USD" },
  { kind: "crypto", label: "UNI / USD", pair: "UNI/USD", symbol: "UNIUSD", tvSymbol: "BINANCE:UNIUSDT", base: "UNI", quote: "USD" },
  { kind: "crypto", label: "ETC / USD", pair: "ETC/USD", symbol: "ETCUSD", tvSymbol: "BINANCE:ETCUSDT", base: "ETC", quote: "USD" },
  { kind: "crypto", label: "FIL / USD", pair: "FIL/USD", symbol: "FILUSD", tvSymbol: "BINANCE:FILUSDT", base: "FIL", quote: "USD" },
  { kind: "crypto", label: "NEAR / USD", pair: "NEAR/USD", symbol: "NEARUSD", tvSymbol: "BINANCE:NEARUSDT", base: "NEAR", quote: "USD" },
  { kind: "crypto", label: "APT / USD", pair: "APT/USD", symbol: "APTUSD", tvSymbol: "BINANCE:APTUSDT", base: "APT", quote: "USD" },
  { kind: "crypto", label: "ARB / USD", pair: "ARB/USD", symbol: "ARBUSD", tvSymbol: "BINANCE:ARBUSDT", base: "ARB", quote: "USD" },
  { kind: "crypto", label: "OP / USD", pair: "OP/USD", symbol: "OPUSD", tvSymbol: "BINANCE:OPUSDT", base: "OP", quote: "USD" },
  { kind: "crypto", label: "INJ / USD", pair: "INJ/USD", symbol: "INJUSD", tvSymbol: "BINANCE:INJUSDT", base: "INJ", quote: "USD" },
  { kind: "crypto", label: "SUI / USD", pair: "SUI/USD", symbol: "SUIUSD", tvSymbol: "BINANCE:SUIUSDT", base: "SUI", quote: "USD" },
  { kind: "crypto", label: "QNT / USD", pair: "QNT/USD", symbol: "QNTUSD", tvSymbol: "BINANCE:QNTUSDT", base: "QNT", quote: "USD" },
  { kind: "crypto", label: "SHIB / USD", pair: "SHIB/USD", symbol: "SHIBUSD", tvSymbol: "BINANCE:SHIBUSDT", base: "SHIB", quote: "USD" },
  { kind: "crypto", label: "PEPE / USD", pair: "PEPE/USD", symbol: "PEPEUSD", tvSymbol: "BINANCE:PEPEUSDT", base: "PEPE", quote: "USD" },
  { kind: "crypto", label: "AAVE / USD", pair: "AAVE/USD", symbol: "AAVEUSD", tvSymbol: "BINANCE:AAVEUSDT", base: "AAVE", quote: "USD" },
  { kind: "crypto", label: "ALGO / USD", pair: "ALGO/USD", symbol: "ALGOUSD", tvSymbol: "BINANCE:ALGOUSDT", base: "ALGO", quote: "USD" },
  { kind: "crypto", label: "VET / USD", pair: "VET/USD", symbol: "VETUSD", tvSymbol: "BINANCE:VETUSDT", base: "VET", quote: "USD" },
  { kind: "crypto", label: "ICP / USD", pair: "ICP/USD", symbol: "ICPUSD", tvSymbol: "BINANCE:ICPUSDT", base: "ICP", quote: "USD" },
  { kind: "crypto", label: "HBAR / USD", pair: "HBAR/USD", symbol: "HBARUSD", tvSymbol: "BINANCE:HBARUSDT", base: "HBAR", quote: "USD" },
  { kind: "crypto", label: "RENDER / USD", pair: "RENDER/USD", symbol: "RENDERUSD", tvSymbol: "BINANCE:RENDERUSDT", base: "RENDER", quote: "USD" },
  { kind: "crypto", label: "SEI / USD", pair: "SEI/USD", symbol: "SEIUSD", tvSymbol: "BINANCE:SEIUSDT", base: "SEI", quote: "USD" },
  { kind: "crypto", label: "TIA / USD", pair: "TIA/USD", symbol: "TIAUSD", tvSymbol: "BINANCE:TIAUSDT", base: "TIA", quote: "USD" },
  { kind: "crypto", label: "TAO / USD", pair: "TAO/USD", symbol: "TAOUSD", tvSymbol: "BINANCE:TAOUSDT", base: "TAO", quote: "USD" },
  { kind: "crypto", label: "WLD / USD", pair: "WLD/USD", symbol: "WLDUSD", tvSymbol: "BINANCE:WLDUSDT", base: "WLD", quote: "USD" },
  { kind: "crypto", label: "ENA / USD", pair: "ENA/USD", symbol: "ENAUSD", tvSymbol: "BINANCE:ENAUSDT", base: "ENA", quote: "USD" },
  { kind: "crypto", label: "ENS / USD", pair: "ENS/USD", symbol: "ENSUSD", tvSymbol: "BINANCE:ENSUSDT", base: "ENS", quote: "USD" },
];

export const ALL_ASSETS: MarketAsset[] = [...FOREX_ASSETS, ...CRYPTO_ASSETS];

const ASSETS_BY_SYMBOL = new Map(ALL_ASSETS.map((asset) => [asset.symbol, asset]));

const METAL_BASES = new Set(["XAU", "XAG", "XPT", "XPD"]);

export function getAssetBySymbol(symbol: string): MarketAsset | undefined {
  const key = symbol.toUpperCase().replace(/[^A-Z]/g, "");
  return ASSETS_BY_SYMBOL.get(key);
}

export function searchAssets(query: string): MarketAsset[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return ALL_ASSETS.filter(
    (asset) =>
      asset.label.toLowerCase().includes(q) ||
      asset.symbol.toLowerCase().includes(q) ||
      asset.kind.includes(q)
  );
}

function cryptoDecimals(value: number): number {
  const abs = Math.abs(value);
  if (abs >= 1000) return 2;
  if (abs >= 1) return 4;
  if (abs >= 0.01) return 5;
  if (abs >= 0.0001) return 6;
  return 8;
}

// Decimals are driven by the quote magnitude so newly listed pairs (USDKRW at
// four figures, SHIB at eight) format sensibly without a per-symbol entry.
function priceDecimals(symbol: string, reference: number | undefined): number {
  const key = symbol.toUpperCase().replace(/[^A-Z]/g, "");
  const asset = ASSETS_BY_SYMBOL.get(key);
  const abs = reference && Number.isFinite(reference) ? Math.abs(reference) : 0;

  if (asset?.kind === "crypto") return abs > 0 ? cryptoDecimals(abs) : 2;
  if (METAL_BASES.has(asset?.base ?? key.slice(0, 3))) return 2;
  if (key.includes("JPY")) return abs >= 1 ? 3 : 5;
  if (abs >= 1000) return 2;
  if (abs >= 100) return 3;
  if (abs >= 10) return 4;
  return 5;
}

export function formatLivePrice(symbol: string, price: number | undefined): string {
  if (price == null || Number.isNaN(price) || price <= 0) return "—";
  const digits = priceDecimals(symbol, price);
  return price.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatLiveChange(
  symbol: string,
  change: number | undefined,
  price?: number
): string {
  const digits = priceDecimals(symbol, price && price > 0 ? price : change);
  if (change == null || Number.isNaN(change) || change === 0) {
    return (0).toFixed(digits);
  }
  const formatted = Math.abs(change).toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return `${change > 0 ? "+" : "-"}${formatted}`;
}

export function liveDisplayQuote(
  _symbol: string,
  quote: { price?: number; change?: number; percent?: number } | undefined,
  _tick?: number
) {
  const price = quote?.price && quote.price > 0 ? quote.price : 0;
  return {
    price,
    change: price > 0 ? quote?.change ?? 0 : 0,
    percent: price > 0 ? quote?.percent ?? 0 : 0,
  };
}
