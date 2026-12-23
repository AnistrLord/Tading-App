"use client";

import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";

import { useAuth } from "@/lib/auth-context";
import { LiveOrderCard, type BookOrder } from "@/components/live-order-card";
import { useLiveQuotes } from "@/hooks/use-live-quotes";
import { useHorizontalSwipe } from "@/hooks/use-horizontal-swipe";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "position", label: "Position" },
  { id: "holding", label: "Holding" },
  { id: "closed", label: "Closed" },
  { id: "pending", label: "Pending" },
  { id: "history", label: "History" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const HOLDING_AGE_MS = 24 * 60 * 60 * 1000;

/** A limit order's clock starts when it filled, not when it was placed. */
function openedAt(order: BookOrder) {
  const stamp = order.filledAt ?? order.createdAt;
  if (!stamp) return NaN;
  return new Date(stamp).getTime();
}

function isHolding(order: BookOrder, now = Date.now()) {
  if (order.status !== "open") return false;
  const opened = openedAt(order);
  return Number.isFinite(opened) && now - opened >= HOLDING_AGE_MS;
}

function isIntradayPosition(order: BookOrder, now = Date.now()) {
  if (order.status !== "open") return false;
  const opened = openedAt(order);
  if (!Number.isFinite(opened)) return true;
  return now - opened < HOLDING_AGE_MS;
}

function filterOrders(orders: BookOrder[], tab: TabId) {
  switch (tab) {
    case "position":
      return orders.filter((order) => isIntradayPosition(order));
    case "holding":
      return orders.filter((order) => isHolding(order));
    case "closed":
      return orders.filter((order) => order.status === "closed");
    case "pending":
      return orders.filter((order) => order.status === "pending");
    case "history":
      return orders;
  }
}

function OrdersView() {
  const { user, loading: authLoading } = useAuth();
  const quotes = useLiveQuotes(true);
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get("tab");
  const [tab, setTab] = useState<TabId>(
    TABS.some((item) => item.id === requestedTab) ? (requestedTab as TabId) : "position"
  );
  const [slide, setSlide] = useState<"left" | "right">("left");
  const [orders, setOrders] = useState<BookOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [indicator, setIndicator] = useState({ left: 0, width: 0 });
  const tabBarRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});

  const tabIndex = TABS.findIndex((item) => item.id === tab);
  const tabIndexRef = useRef(tabIndex);
  tabIndexRef.current = tabIndex;

  const selectTab = useCallback((next: TabId, fromIndex = tabIndexRef.current) => {
    const nextIndex = TABS.findIndex((item) => item.id === next);
    if (nextIndex < 0 || nextIndex === fromIndex) return;
    setSlide(nextIndex > fromIndex ? "left" : "right");
    setTab(next);
  }, []);

  const swipeRef = useHorizontalSwipe(
    useCallback((direction) => {
      const current = tabIndexRef.current;
      const next = direction === "left" ? current + 1 : current - 1;
      if (next < 0 || next >= TABS.length) return;
      selectTab(TABS[next].id, current);
    }, [selectTab])
  );

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch("/api/trades", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        setOrders(data.trades || []);
      } catch {
        /* keep last */
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    const id = window.setInterval(load, 4000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [user]);

  useLayoutEffect(() => {
    const bar = tabBarRef.current;
    const active = tabRefs.current[tab];
    if (!bar || !active) return;
    setIndicator({ left: active.offsetLeft, width: active.offsetWidth });
    active.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [tab]);

  const visible = useMemo(() => filterOrders(orders, tab), [orders, tab]);

  const emptyCopy: Record<TabId, string> = {
    position: "No open positions today.",
    holding: "No holdings yet. Open trades move here after 24 hours.",
    closed: "No closed orders.",
    pending: "No pending orders. Place a limit order and it will wait here until the price reaches your level.",
    history: "No order history yet.",
  };

  if (authLoading || !user) {
    return (
      <div className="flex items-center justify-center p-12">
        <p className="text-sm text-muted-foreground">Loading your data...</p>
      </div>
    );
  }

  return (
    <div
      ref={swipeRef}
      className="-mx-4 -mt-4 flex min-h-[70vh] flex-col bg-background md:-mx-6 md:-mt-6"
    >
      <div className="border-b border-border">
        <div ref={tabBarRef} className="relative flex gap-0 overflow-x-auto px-2 md:px-4">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              ref={(node) => {
                tabRefs.current[item.id] = node;
              }}
              onClick={() => selectTab(item.id)}
              className={cn(
                "shrink-0 px-3 py-2.5 text-[11px] font-black tracking-[0.14em] uppercase transition-colors duration-300",
                tab === item.id
                  ? "text-[var(--gold)]"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {item.label}
            </button>
          ))}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 h-0.5 rounded-full bg-[var(--gold-bright)] transition-[left,width] duration-300 ease-[cubic-bezier(.22,1,.36,1)]"
            style={{ left: indicator.left, width: indicator.width }}
          />
        </div>
      </div>

      <div className="flex-1 overflow-x-hidden px-4 py-4 md:px-5">
        <div
          key={tab}
          className={cn(
            "space-y-3 duration-300 ease-out animate-in fade-in-0",
            slide === "left" ? "slide-in-from-right-8" : "slide-in-from-left-8"
          )}
        >
          {loading ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Loading orders...</p>
          ) : visible.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">{emptyCopy[tab]}</p>
          ) : (
            visible.map((order) => (
              <LiveOrderCard
                key={order._id}
                order={order}
                quote={quotes[order.symbol]}
                onClosed={(id) =>
                  setOrders((prev) =>
                    prev.map((item) =>
                      item._id === id ? { ...item, status: "closed" as const } : item
                    )
                  )
                }
                onCancelled={(id) =>
                  setOrders((prev) =>
                    prev.map((item) =>
                      item._id === id ? { ...item, status: "cancelled" as const } : item
                    )
                  )
                }
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense
      fallback={<p className="p-6 text-sm text-muted-foreground">Loading orders...</p>}
    >
      <OrdersView />
    </Suspense>
  );
}
