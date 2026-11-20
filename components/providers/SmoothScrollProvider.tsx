"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";

// ---------------------------------------------------------------------------
// SmoothScrollProvider — performance-hardened Lenis wrapper
//
// Optimisations:
//  1. ADMIN BYPASS  ─ When navigating inside /admin or /login, Lenis is disabled
//     completely so that native mouse wheel, trackpad, and nested container
//     scrolling in dashboard tables/views function with native performance.
//
//  2. LAZY INIT  ─ Lenis (and its RAF loop) is not created until the first
//     user interaction that could produce scrolling (wheel, touchstart,
//     keydown, pointerdown).
//
//  3. VISIBILITY PAUSE  ─ While document.visibilityState === "hidden" the RAF
//     handle is cancelled so the browser doesn't keep running physics
//     calculations in a background tab.
// ---------------------------------------------------------------------------

const INIT_EVENTS = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

export function SmoothScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);
  const rafIdRef = useRef<number | null>(null);

  const isAdmin = pathname?.startsWith("/admin") || pathname?.startsWith("/login");

  useEffect(() => {
    // If on admin or login routes, never run Lenis smooth scroll physics; allow native browser scrolling.
    if (isAdmin) {
      if (lenisRef.current) {
        if (rafIdRef.current !== null) {
          cancelAnimationFrame(rafIdRef.current);
          rafIdRef.current = null;
        }
        lenisRef.current.destroy();
        lenisRef.current = null;
      }
      return;
    }

    let initialized = false;

    // ------------------------------------------------------------------
    // raf loop — started once, paused/resumed around visibility changes.
    // ------------------------------------------------------------------
    function startRaf(lenis: Lenis) {
      function tick(time: number) {
        lenis.raf(time);
        rafIdRef.current = requestAnimationFrame(tick);
      }
      rafIdRef.current = requestAnimationFrame(tick);
    }

    function stopRaf() {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    }

    // ------------------------------------------------------------------
    // Visibility handler — cancel RAF when the tab is backgrounded.
    // ------------------------------------------------------------------
    function handleVisibilityChange() {
      const lenis = lenisRef.current;
      if (!lenis) return;

      if (document.visibilityState === "hidden") {
        lenis.stop();    // freeze internal state
        stopRaf();       // cancel the animation frame handle
      } else {
        lenis.start();   // unfreeze internal state
        startRaf(lenis); // restart the loop
      }
    }

    // ------------------------------------------------------------------
    // Lazy init — create Lenis only on the first real user gesture.
    // ------------------------------------------------------------------
    function initLenis() {
      if (initialized) return;
      initialized = true;

      // Remove bootstrap listeners — they have served their purpose.
      INIT_EVENTS.forEach((evt) =>
        window.removeEventListener(evt, initLenis, { capture: true })
      );

      const lenis = new Lenis({
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      lenisRef.current = lenis;

      // Only start the RAF loop if the tab is currently visible.
      if (document.visibilityState !== "hidden") {
        startRaf(lenis);
      }

      document.addEventListener("visibilitychange", handleVisibilityChange);
    }

    // Register lightweight capture listeners (passive where possible).
    INIT_EVENTS.forEach((evt) =>
      window.addEventListener(evt, initLenis, {
        capture: true,
        passive: true,
      })
    );

    // ------------------------------------------------------------------
    // Cleanup — runs on unmount, route change, or strict-mode remount.
    // ------------------------------------------------------------------
    return () => {
      INIT_EVENTS.forEach((evt) =>
        window.removeEventListener(evt, initLenis, { capture: true })
      );

      if (lenisRef.current) {
        stopRaf();
        document.removeEventListener("visibilitychange", handleVisibilityChange);
        lenisRef.current.destroy();
        lenisRef.current = null;
      }
      initialized = false;
    };
  }, [isAdmin]);

  return <>{children}</>;
}
