/** Flat brokerage taken from wallet on every fill. */
export const TRADE_CHARGE_INR = 10;
export const TRADE_FEE_INR = TRADE_CHARGE_INR;

export function roundTripFee() {
  return TRADE_CHARGE_INR * 2;
}

/** Closing a long is a sell; covering a short is a buy. */
export function chargeSide(
  direction: "buy" | "sell",
  leg: "open" | "close"
): "buy" | "sell" {
  if (leg === "open") return direction;
  return direction === "buy" ? "sell" : "buy";
}
