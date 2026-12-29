"use client";

import { useEffect, useRef } from "react";

export function showDesignMenu() {
  window.dispatchEvent(new Event("portfolio:design"));
}

export default function Signature({ children }: { children: React.ReactNode }) {
  const timer = useRef<number | undefined>(undefined);
  const taps = useRef<number[]>([]);
  const start = useRef({ x: 0, y: 0 });
  function cancel() {
    window.clearTimeout(timer.current);
  }
  useEffect(() => cancel, []);
  return (
    <button
      type="button"
      className="signature"
      aria-keyshortcuts="Alt+Shift+D"
      aria-label={String(children) + ", hold for appearance"}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        cancel();
        start.current = { x: e.clientX, y: e.clientY };
        if (e.button === 0)
          timer.current = window.setTimeout(showDesignMenu, 950);
      }}
      // Dragging the name is not holding it.
      onPointerMove={(e) => {
        if (Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 8) cancel();
      }}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onClick={(e) => {
        const now = Date.now();
        taps.current = [...taps.current.filter((t) => now - t < 900), now];
        if (e.detail === 0 || taps.current.length >= 3) {
          taps.current = [];
          showDesignMenu();
        }
      }}
    >
      {children}
    </button>
  );
}
