import { useEffect, useRef, type ReactNode } from "react";
import { useLocation } from "react-router-dom";

function motionReduced() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
    || document.documentElement.getAttribute("data-office-motion") === "reduce";
}

/** Smooth scroll on the page column, and a short entrance when the route changes. */
export function OfficeMotion({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scroller = frame.current?.closest("[data-page-scroll-container]");
    const content = frame.current;
    if (motionReduced() || !(scroller instanceof HTMLElement) || !content) return;
    let dead = false;
    let lenis: { destroy: () => void } | undefined;
    void import("lenis").then(({ default: Lenis }) => {
      if (dead) return;
      lenis = new Lenis({ wrapper: scroller, content, autoRaf: true, lerp: 0.12, smoothWheel: true });
    });
    return () => {
      dead = true;
      lenis?.destroy();
    };
  }, [pathname]);

  useEffect(() => {
    const node = frame.current;
    if (!node || motionReduced()) return;
    let dead = false;
    let tween: { kill: () => void } | undefined;
    void import("gsap").then(({ default: gsap }) => {
      if (dead) return;
      tween = gsap.fromTo(node, { autoAlpha: 0, y: 10 }, {
        autoAlpha: 1, y: 0, duration: 0.42, ease: "power2.out", clearProps: "transform,opacity,visibility",
      });
    });
    return () => {
      dead = true;
      tween?.kill();
    };
  }, [pathname]);

  return <div ref={frame} data-office-page>{children}</div>;
}
