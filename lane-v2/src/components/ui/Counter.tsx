"use client";
// Animated number: counts from the previous value (or `from`) to `value` when it changes or enters view.
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useSite } from "@/lib/store";

export function Counter({ value, from = 0, duration = 1.4, delay = 0, pad = 0 }: { value: number; from?: number; duration?: number; delay?: number; pad?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef(from);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fmt = (n: number) => String(Math.round(n)).padStart(pad, "0");
    if (useSite.getState().reducedMotion) {
      el.textContent = fmt(value);
      last.current = value;
      return;
    }
    const o = { n: last.current };
    const run = () =>
      gsap.to(o, {
        n: value,
        duration,
        delay,
        ease: "power3.out",
        onUpdate: () => {
          el.textContent = fmt(o.n);
        },
        onComplete: () => {
          last.current = value;
        },
      });
    let tween: gsap.core.Tween | null = null;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !tween) tween = run();
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      tween?.kill();
    };
  }, [value, duration, delay, pad]);
  return (
    <span ref={ref} className="num">
      {String(from).padStart(pad, "0")}
    </span>
  );
}
