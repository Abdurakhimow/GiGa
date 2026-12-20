"use client";
// Bottom "route" bar (Milebit pattern): A → B with a waypoint per section and a live miles counter.
import { useEffect, useRef } from "react";
import { SECTIONS } from "@/lib/config";
import { runtime, useSite } from "@/lib/store";
import { scrollToSection } from "../ScrollManager";

const LABELS = ["Start", "Fleet", "Services", "Network", "About", "Tech", "Contact"];
const TOTAL_MI = 2_791; // illustrative coast-to-coast distance shown on the counter

export function ProgressRail() {
  const fill = useRef<HTMLDivElement>(null);
  const truck = useRef<HTMLDivElement>(null);
  const miles = useRef<HTMLSpanElement>(null);
  const section = useSite((s) => s.section);
  const ready = useSite((s) => s.introDone);

  useEffect(() => {
    let raf = 0;
    let shown = 0;
    const loop = () => {
      const p = Math.min(1, Math.max(0, (runtime.scroll - 0.5) / (SECTIONS.length - 1)));
      shown += (p - shown) * 0.12;
      if (fill.current) fill.current.style.transform = `scaleX(${shown})`;
      if (truck.current) truck.current.style.left = `${shown * 100}%`;
      if (miles.current) miles.current.textContent = Math.round(shown * TOTAL_MI).toLocaleString("en-US");
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const visible = ready && section > 0 && section < SECTIONS.length - 1;

  return (
    <div
      data-ui
      className="fixed z-40 hidden items-center gap-5 rounded-full border border-line bg-[rgb(3_9_22/0.86)] py-2 pl-2 pr-6 backdrop-blur-md md:flex"
      style={{
        left: "var(--pad)",
        right: "var(--pad)",
        bottom: "calc(var(--edge) + 18px)",
        opacity: visible ? 1 : 0,
        transform: visible ? "none" : "translateY(16px)",
        pointerEvents: visible ? "auto" : "none",
        transition: "opacity .6s, transform .8s var(--ease-out-expo)",
      }}
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-cobalt font-semibold">A</span>
      <div className="relative h-11 flex-1">
        <div className="absolute inset-x-0 top-[13px] h-[2px] rounded bg-[rgb(139_184_255/0.18)]" />
        <div ref={fill} className="absolute inset-x-0 top-[13px] h-[2px] origin-left rounded bg-cobalt-2" style={{ transform: "scaleX(0)" }} />
        <div ref={truck} className="absolute top-[6px] -ml-3 h-4 w-6 rounded-[4px] bg-ink shadow-[0_0_16px_rgba(139,184,255,.8)]" style={{ left: 0 }} />
        {SECTIONS.map((id, i) => {
          const x = (i / (SECTIONS.length - 1)) * 100;
          const done = i <= section;
          return (
            <button
              key={id}
              type="button"
              onClick={() => scrollToSection(id)}
              className="group absolute top-0 flex -translate-x-1/2 flex-col items-center gap-[6px]"
              style={{ left: `${x}%` }}
              aria-label={`Go to ${LABELS[i]}`}
            >
              <span className={`mt-[9px] h-[10px] w-[10px] rounded-full border-2 transition-colors ${done ? "border-cobalt-2 bg-cobalt-2" : "border-[rgb(139_184_255/0.4)] bg-page"}`} />
              <span className={`text-[12px] font-medium tracking-[-0.01em] transition-colors ${i === section ? "text-ink" : "text-dim group-hover:text-mut"}`}>{LABELS[i]}</span>
            </button>
          );
        })}
      </div>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink font-semibold text-page">B</span>
      <span className="text-[15px] font-semibold num whitespace-nowrap">
        <span ref={miles}>0</span>
        <span className="text-dim"> / {TOTAL_MI.toLocaleString("en-US")} mi</span>
      </span>
    </div>
  );
}
