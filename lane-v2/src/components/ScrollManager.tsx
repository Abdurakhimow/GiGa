"use client";
// Smooth scrolling (Lenis) synced with GSAP ScrollTrigger, plus the continuous scene coordinate
// (section index + progress) that drives the 3D director. No React state is touched per frame.
import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { runtime, useSite } from "@/lib/store";
import { SECTIONS } from "@/lib/config";

gsap.registerPlugin(ScrollTrigger);

let lenis: Lenis | null = null;

/** Smoothly scroll to a section by id (used by navigation and CTAs). */
export function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  // Land where the section's content is pinned (a bit past its top) so text and camera are settled.
  const vh = window.innerHeight;
  const extra = el.offsetHeight > vh * 1.4 ? vh * 0.35 : 0;
  const y = el.getBoundingClientRect().top + window.scrollY + extra;
  if (lenis) lenis.scrollTo(y, { duration: 2.2, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else window.scrollTo({ top: y, behavior: useSite.getState().reducedMotion ? "auto" : "smooth" });
}

export function ScrollManager() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile = window.matchMedia("(max-width: 820px), (pointer: coarse)").matches;
    useSite.getState().setEnv({ reducedMotion: reduced, isMobile });

    let tops: number[] = [];
    let heights: number[] = [];
    const measure = () => {
      tops = [];
      heights = [];
      for (const id of SECTIONS) {
        const el = document.getElementById(id);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        tops.push(r.top + window.scrollY);
        heights.push(r.height);
      }
    };

    const update = () => {
      if (!tops.length) return;
      const ref = window.scrollY + window.innerHeight * 0.5;
      let i = 0;
      while (i < tops.length - 1 && ref >= tops[i + 1]) i++;
      const local = Math.min(1, Math.max(0, (ref - tops[i]) / heights[i]));
      runtime.scroll = i + local;
      useSite.getState().setSection(i);
    };

    if (!reduced) {
      lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true, syncTouch: false });
      lenis.on("scroll", () => {
        ScrollTrigger.update();
        update();
      });
      const raf = (time: number) => lenis?.raf(time * 1000);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
      (lenis as unknown as { __raf: typeof raf }).__raf = raf;
    }
    const onScroll = () => update();
    window.addEventListener("scroll", onScroll, { passive: true });

    const onResize = () => {
      measure();
      update();
      ScrollTrigger.refresh();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(document.body);
    measure();
    update();

    const onPointer = (e: PointerEvent) => {
      runtime.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      runtime.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    // Debug/automation hook: jump instantly to a scroll position.
    (window as unknown as { __scrollTo: (y: number) => void }).__scrollTo = (y: number) => {
      if (lenis) lenis.scrollTo(y, { immediate: true });
      else window.scrollTo(0, y);
      update();
    };

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointer);
      ro.disconnect();
      if (lenis) {
        const raf = (lenis as unknown as { __raf: (t: number) => void }).__raf;
        if (raf) gsap.ticker.remove(raf);
        lenis.destroy();
        lenis = null;
      }
    };
  }, []);

  // Lock scrolling while the quote dialog is open.
  useEffect(
    () =>
      useSite.subscribe((s, p) => {
        if (s.quoteOpen === p.quoteOpen) return;
        if (s.quoteOpen) lenis?.stop();
        else lenis?.start();
        document.documentElement.style.overflow = s.quoteOpen ? "hidden" : "";
      }),
    [],
  );

  return null;
}
