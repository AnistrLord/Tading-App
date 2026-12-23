"use client";

import { useEffect, useState } from "react";

const lines = [
  "Zero Brokerage & Upto 500X Margin",
  "200K+ customer base",
  "4Cr brokerage saved till now",
];

export function HeroProof() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setIndex((current) => (current + 1) % lines.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="hero-proof" aria-live="polite">
      <span className="hero-proof-line">{lines[index]}</span>
    </div>
  );
}
