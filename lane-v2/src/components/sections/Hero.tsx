"use client";
// Scene 01, hero: headline over the highway, transport selector (triggers the overtake) and the
// specification sheet of the vehicle in front.
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { HERO, VEHICLES, type VehicleId } from "@/lib/content";
import { useSite, runtime } from "@/lib/store";
import { Btn } from "../ui/Button";
import { TruckBox, TruckOpen } from "../ui/Icons";
import { SpecHeader, SpecRows } from "../ui/SpecPanel";
import { useTallPin } from "./Scene";

const OPTIONS: { id: VehicleId; icon: React.ReactNode; hint: string }[] = [
  { id: "open", icon: <TruckOpen size={34} />, hint: "7–10 cars, lower price" },
  { id: "enclosed", icon: <TruckBox size={34} />, hint: "Up to 7 cars, fully covered" },
];

export function VehicleSelector({ size = "lg" }: { size?: "lg" | "sm" }) {
  const vehicle = useSite((s) => s.vehicle);
  const switching = useSite((s) => s.switching);
  const setVehicle = useSite((s) => s.setVehicle);
  const bar = useRef<HTMLSpanElement>(null);

  // While the overtake runs, the chosen option fills along its bottom edge.
  useEffect(() => {
    if (!switching) return;
    let raf = 0;
    const loop = () => {
      if (bar.current) bar.current.style.transform = `scaleX(${runtime.overtake.p})`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [switching]);

  return (
    <div role="radiogroup" aria-label="Select transport" className="flex">
      {OPTIONS.map((it, i) => {
        const active = vehicle === it.id;
        return (
          <button
            key={it.id}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={switching && !active}
            onClick={() => setVehicle(it.id)}
            className={`relative flex flex-col justify-between border text-left transition-colors duration-300 ${i === 0 ? "rounded-l-[3px]" : "-ml-px rounded-r-[3px]"} ${
              size === "lg" ? "h-[104px] w-[min(44vw,216px)] p-4 sm:h-[116px]" : "h-[92px] w-[min(43vw,190px)] p-3.5"
            } ${active ? "z-10 border-navy bg-navy text-white" : "border-rule bg-paper text-ink hover:bg-white"} disabled:cursor-wait`}
          >
            <span className="flex items-start justify-between">
              <span className={`mt-0.5 grid h-3.5 w-3.5 place-items-center border ${active ? "border-white" : "border-rule"}`} aria-hidden>
                {active && <span className="h-1.5 w-1.5 bg-white" />}
              </span>
              <span className={active ? "text-white/80" : "text-mut"}>{it.icon}</span>
            </span>
            <span>
              <span className="block text-[14px] font-bold uppercase leading-tight sm:text-[15px]">{VEHICLES[it.id].name}</span>
              {size === "lg" && <span className={`mt-0.5 hidden text-[13px] sm:block ${active ? "text-white/70" : "text-mut"}`}>{it.hint}</span>}
            </span>
            {active && switching && <span ref={bar} className="absolute inset-x-0 bottom-0 h-[3px] origin-left bg-cobalt" style={{ transform: "scaleX(0)" }} />}
          </button>
        );
      })}
      <span className="sr-only" aria-live="polite">
        {switching ? `Switching to the ${VEHICLES[vehicle].name.toLowerCase()}` : ""}
      </span>
    </div>
  );
}

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  useTallPin(pin);
  const ready = useSite((s) => s.ready);
  const vehicle = useSite((s) => s.vehicle);
  const openQuote = useSite((s) => s.openQuote);

  // One-time intro after the loader, timed with the camera crane. Nothing else on the page animates in.
  useEffect(() => {
    const el = root.current;
    if (!el || useSite.getState().reducedMotion) return;
    const ctx = gsap.context(() => {
      const lines = el.querySelectorAll("[data-line]");
      const rest = el.querySelectorAll("[data-intro]");
      if (!ready) {
        gsap.set(lines, { yPercent: 105 });
        gsap.set(rest, { opacity: 0 });
        return;
      }
      gsap.fromTo(lines, { yPercent: 105 }, { yPercent: 0, duration: 1.4, ease: "expo.out", stagger: 0.1, delay: 3.0 });
      gsap.fromTo(rest, { opacity: 0 }, { opacity: 1, duration: 0.9, ease: "power2.out", delay: 3.6 });
    }, el);
    return () => ctx.revert();
  }, [ready]);

  return (
    <section id="hero" ref={root} className="scene" style={{ height: "175vh" }} aria-label="Introduction">
      <div ref={pin} className="scene-pin">
        <div className="pointer-events-none absolute inset-0 scrim-top" />
        <div className="scene-inner flex flex-col">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <h1 className="h-display max-w-[1000px] uppercase" style={{ fontSize: "clamp(38px, min(5.5vw, 10vh), 96px)" }}>
              {HERO.title.map((line) => (
                <span key={line} className="block overflow-hidden pb-[0.04em]">
                  <span className="block [text-wrap:balance]" data-line>
                    {line}
                  </span>
                </span>
              ))}
            </h1>
            <div className="max-w-[330px] lg:mt-[10px]" data-intro>
              <p className="lede !text-[18px] !text-ink">{HERO.text}</p>
              <Btn className="mt-6" onClick={() => openQuote()}>
                Request a quote
              </Btn>
            </div>
          </div>

          <div className="mt-auto flex flex-col gap-4 md:flex-row md:items-end md:justify-between" data-intro>
            <div>
              <div className="label mb-2.5">Choose the transport</div>
              <VehicleSelector />
            </div>
            <div className="sheet hidden w-[330px] p-5 md:block" data-ui>
              <SpecHeader vehicle={vehicle} size="sm" />
              <div className="mt-4">
                <SpecRows vehicle={vehicle} compact dense />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
