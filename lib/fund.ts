export type DepositMethod = "upi" | "scanner" | "bank";

export const INR_PER_USD = 95.15;

export function inrToUsd(amountInr: number) {
  return amountInr / INR_PER_USD;
}

export function usdToInr(amountUsd: number) {
  return amountUsd * INR_PER_USD;
}

export function formatInr(amount: number) {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatUsd(amountUsd: number) {
  const abs = Math.abs(amountUsd);
  const formatted = abs.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return amountUsd < 0 ? `-$${formatted}` : `$${formatted}`;
}

export function formatUsdFromInr(amountInr: number) {
  return formatUsd(inrToUsd(amountInr));
}

export function methodLabel(method: DepositMethod) {
  if (method === "upi") return "UPI";
  if (method === "scanner") return "SCANNER";
  return "BANK";
}

export function upiPayUri(upiId: string, name: string, amount: number) {
  const params = new URLSearchParams({
    pa: upiId,
    pn: name,
    am: String(amount),
    cu: "INR",
  });
  return `upi://pay?${params.toString()}`;
}
