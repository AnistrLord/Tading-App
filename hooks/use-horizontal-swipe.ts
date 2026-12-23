"use client";

import { useCallback, useRef } from "react";

const MIN_DISTANCE = 40;
const AXIS_LOCK = 8;

function point(event: TouchEvent | PointerEvent) {
  if ("changedTouches" in event) {
    const touch = event.changedTouches[0] ?? event.touches[0];
    return touch ? { x: touch.clientX, y: touch.clientY } : null;
  }
  return { x: event.clientX, y: event.clientY };
}

export function useHorizontalSwipe(onSwipe: (direction: "left" | "right") => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const axis = useRef<"x" | "y" | null>(null);
  const onSwipeRef = useRef(onSwipe);
  const cleanup = useRef<(() => void) | null>(null);
  onSwipeRef.current = onSwipe;

  return useCallback((el: HTMLDivElement | null) => {
    cleanup.current?.();
    cleanup.current = null;
    if (!el) return;

    const begin = (event: TouchEvent | PointerEvent) => {
      const next = point(event);
      if (!next) return;
      start.current = next;
      axis.current = null;
    };

    const moveTouch = (event: TouchEvent) => {
      if (!start.current || event.touches.length !== 1) return;
      const next = point(event);
      if (!next) return;
      const dx = next.x - start.current.x;
      const dy = next.y - start.current.y;
      if (!axis.current) {
        if (Math.abs(dx) < AXIS_LOCK && Math.abs(dy) < AXIS_LOCK) return;
        axis.current = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      }
      if (axis.current === "x") event.preventDefault();
    };

    const end = (event: TouchEvent | PointerEvent) => {
      const origin = start.current;
      const next = point(event);
      start.current = null;
      const locked = axis.current;
      axis.current = null;
      if (!origin || !next) return;
      const dx = next.x - origin.x;
      const dy = next.y - origin.y;
      const horizontal =
        locked === "x" || (locked == null && Math.abs(dx) > Math.abs(dy));
      if (!horizontal || Math.abs(dx) < MIN_DISTANCE) return;
      if (Math.abs(dy) > Math.abs(dx) * 0.9) return;
      onSwipeRef.current(dx < 0 ? "left" : "right");
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      if (event.button !== 0) return;
      begin(event);
      try {
        el.setPointerCapture(event.pointerId);
      } catch {
        /* ignore */
      }
    };

    const onPointerEnd = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      end(event);
    };

    el.addEventListener("touchstart", begin, { passive: true });
    el.addEventListener("touchmove", moveTouch, { passive: false });
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", end);
    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointerup", onPointerEnd);
    el.addEventListener("pointercancel", onPointerEnd);

    cleanup.current = () => {
      el.removeEventListener("touchstart", begin);
      el.removeEventListener("touchmove", moveTouch);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", end);
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointerup", onPointerEnd);
      el.removeEventListener("pointercancel", onPointerEnd);
    };
  }, []);
}
