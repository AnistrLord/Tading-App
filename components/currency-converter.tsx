"use client";

import { ArrowLeftRight } from "lucide-react";
import { useMemo, useState } from "react";
import { BorderBeam } from "@/components/ui/border-beam";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const rates: Record<string, number> = {
  USD: 1,
  INR: 83.25,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 151.4,
  AED: 3.67,
  AUD: 1.53,
  CAD: 1.36,
  CHF: 0.88,
  SGD: 1.34,
};

const currencyMeta: Record<string, string> = {
  USD: "US Dollar",
  INR: "Indian Rupee",
  EUR: "Euro",
  GBP: "British Pound",
  JPY: "Japanese Yen",
  AED: "UAE Dirham",
  AUD: "Australian Dollar",
  CAD: "Canadian Dollar",
  CHF: "Swiss Franc",
  SGD: "Singapore Dollar",
};

export function CurrencyConverter() {
  const [amount, setAmount] = useState("1000");
  const [from, setFrom] = useState("USD");
  const [to, setTo] = useState("INR");

  const parsedAmount = Number(amount);
  const safeAmount = Number.isFinite(parsedAmount) ? parsedAmount : 0;

  const result = useMemo(() => {
    const usd = safeAmount / rates[from];
    return usd * rates[to];
  }, [from, safeAmount, to]);

  const rate = useMemo(() => rates[to] / rates[from], [from, to]);

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  return (
    <div className="converter-card">
      <BorderBeam
        size={90}
        duration={8}
        colorFrom="#d3a82f"
        colorTo="#f0d078"
        borderWidth={1}
      />
      <div className="converter-grid">
        <label className="converter-field">
          <span>Amount</span>
          <input
            type="number"
            min="0"
            step="any"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            inputMode="decimal"
          />
        </label>

        <label className="converter-field">
          <span>From</span>
          <Select value={from} onValueChange={(value) => value && setFrom(value)}>
            <SelectTrigger className="h-11 w-full justify-between">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.keys(rates).map((code) => (
                <SelectItem key={code} value={code}>
                  {code} — {currencyMeta[code]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>

        <button className="converter-swap" type="button" onClick={swap} aria-label="Swap currencies">
          <ArrowLeftRight size={18} />
        </button>

        <label className="converter-field">
          <span>To</span>
          <Select value={to} onValueChange={(value) => value && setTo(value)}>
            <SelectTrigger className="h-11 w-full justify-between">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.keys(rates).map((code) => (
                <SelectItem key={code} value={code}>
                  {code} — {currencyMeta[code]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
      </div>

      <div className="converter-result">
        <p>
          {safeAmount.toLocaleString(undefined, { maximumFractionDigits: 4 })} {from} =
        </p>
        <strong>
          {result.toLocaleString(undefined, {
            maximumFractionDigits: 4,
          })}{" "}
          {to}
        </strong>
        <small>
          1 {from} = {rate.toLocaleString(undefined, { maximumFractionDigits: 6 })} {to}
        </small>
      </div>
    </div>
  );
}
