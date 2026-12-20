"use client";
// Scene 01 — Hero: headline over the night highway, transport selector (triggers the overtake),
// floating specification card for the active vehicle.
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { HERO, VEHICLES, type VehicleId } from "@/lib/content";
import { useSite, runtime } from "@/lib/store";
import { Btn } from "../ui/Button";
import { ArrowDown, TruckBox, TruckOpen } from "../ui/Icons";
import { SpecHeader, SpecRows } from "../ui/SpecPanel";
import { scrollToSection } from "../ScrollManager";
import { OVERTAKE_DURATION } from "@/lib/scenes";
import { useTallPin } from "./Scene";

gsap.registerPlugin(ScrollTrigger);

export function VehicleSelector({ size = "lg" }: { size?: "lg" | "sm" }) {
  const vehicle = useSite((s) => s.vehicle);
  const switching = useSite((s) => s.switching);
  const setVehicle = useSite((s) => s.setVehicle);
  const items: { id: VehicleId; icon: React.ReactNode; hint: string }[] = [
    { id: "open", icon: <TruckOpen size={30} />, hint: "7–10 cars · lower price" },
    { id: "enclosed", icon: <TruckBox size={30} />, hint: "Up to 7 cars · fully covered" },
  ];
  return (
    <div role="radiogroup" aria-label="Select transport" className="flex gap-2">
      {items.map((it) => {
        const active = vehicle === it.id;
        return (
          <button
            key={it.id}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={switching && !active}
            onClick={() => setVehicle(it.id)}
            className={`group relative flex flex-col justify-between overflow-hidden rounded-[22px] border text-left transition-[background-color,border-color,transform] duration-500 ${
              size === "lg" ? "h-[104px] w-[min(44vw,210px)] p-4 sm:h-[128px] sm:p-5" : "h-[96px] w-[min(43vw,180px)] p-4"
            } ${active ? "border-cobalt-2/60 bg-cobalt text-white" : "border-line bg-card text-ink hover:border-sky/40 hover:bg-raise"} disabled:cursor-wait disabled:opacity-60`}
            style={{ backdropFilter: active ? undefined : "blur(6px)" }}
          >
            <span className="flex items-center justify-between">
              <span className={active ? "text-white" : "text-sky"}>{it.icon}</span>
              <span className={`h-2.5 w-2.5 rounded-full ${active ? "bg-white shadow-[0_0_12px_white]" : "border border-mut"}`} />
            </span>
            <span>
              <span className="block text-[14px] font-bold leading-tight tracking-[0.04em] uppercase sm:text-[15px]">{VEHICLES[it.id].name}</span>
              {size === "lg" && <span className={`mt-1 hidden text-[12.5px] sm:block ${active ? "text-white/75" : "text-dim"}`}>{it.hint}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Thin progress line + status while the overtake sequence runs. */
function SwitchStatus() {
  const switching = useSite((s) => s.switching);
  const bar = useRef<HTMLDivElement>(null);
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
    <div className="mt-4 h-5" aria-live="polite">
      {switching && (
        <div className="flex items-center gap-3">
          <span className="label">Overtaking</span>
          <div className="h-px w-28 overflow-hidden bg-line">
            <div ref={bar} className="h-full origin-left bg-sky" style={{ transform: "scaleX(0)" }} />
          </div>
          <span className="label-dim num">{OVERTAKE_DURATION.toFixed(1)} s</span>
        </div>
      )}
    </div>
  );
}

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  useTallPin(pin);
  const ready = useSite((s) => s.ready);
  const vehicle = useSite((s) => s.vehicle);
  const switching = useSite((s) => s.switching);
  const openQuote = useSite((s) => s.openQuote);

  // Intro reveal (after the loader) — staged with the camera crane.
  useEffect(() => {
    if (!ready || !root.current) return;
    const el = root.current;
    const reduced = useSite.getState().reducedMotion;
    const ctx = gsap.context(() => {
      const lines = el.querySelectorAll("[data-line]");
      const items = el.querySelectorAll("[data-anim]");
      if (reduced) {
        gsap.set([...lines, ...items], { opacity: 1, y: 0, yPercent: 0 });
        return;
      }
      gsap.fromTo(lines, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.6, ease: "expo.out", stagger: 0.12, delay: 3.2 });
      gsap.fromTo(items, { y: 30, opacity: 0, filter: "blur(8px)" }, { y: 0, opacity: 1, filter: "blur(0px)", duration: 1.3, ease: "expo.out", stagger: 0.08, delay: 3.8 });
    }, el);
    return () => ctx.revert();
  }, [ready]);

  // Fade the hero UI out as the scroll leaves the scene (and back in on return).
  useEffect(() => {
    if (!root.current || !content.current) return;
    const ctx = gsap.context(() => {
      gsap.to(content.current, {
        opacity: 0,
        y: -50,
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "bottom 98%", end: "bottom 45%", scrub: true },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  const v = VEHICLES[vehicle];

  return (
    <section id="hero" ref={root} className="scene" style={{ height: "175vh" }} aria-label="Introduction">
      <div ref={pin} className="scene-pin">
        <div className="pointer-events-none absolute inset-0 scrim-top" />
        <div ref={content} className="scene-inner flex flex-col">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-[1000px]">
              <div className="mb-6 inline-flex items-center gap-3 rounded-full border border-line bg-card px-4 py-2" data-anim>
                <span className="live-dot" />
                <span className="label !text-ink">{HERO.eyebrow}</span>
              </div>
              <h1 className="h-display uppercase" style={{ fontSize: "clamp(40px, min(6.3vw, 11vh), 108px)" }}>
                <span className="block overflow-hidden pb-[0.06em]">
                  <span className="block" data-line style={{ opacity: 0 }}>
                    {HERO.title[0]}
                  </span>
                </span>
                <span className="block overflow-hidden pb-[0.06em]">
                  <span className="tone-2 block" data-line style={{ opacity: 0 }}>
                    {HERO.title[1]}
                  </span>
                </span>
              </h1>
            </div>
            <div className="max-w-[340px] lg:mt-[68px]" data-anim>
              <p className="text-[18px] leading-[1.45] text-mut">{HERO.text}</p>
              <div className="mt-6 flex flex-wrap gap-2">
                <Btn onClick={() => openQuote()}>Request a Quote</Btn>
                <Btn variant="ghost" size="sm" icon={<ArrowDown />} onClick={() => scrollToSection("fleet")} className="hidden xl:inline-flex">
                  Explore fleet
                </Btn>
              </div>
            </div>
          </div>

          <div className="mt-auto flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div data-anim>
              <div className="label-dim mb-3">Select transport</div>
              <VehicleSelector />
              <SwitchStatus />
            </div>

            <div className="card hidden w-[340px] p-5 md:block" data-anim>
              <div className="mb-4 flex items-center justify-between">
                <span className="label-dim">Active unit</span>
                <span className={`label ${switching ? "!text-amber" : ""}`}>{switching ? "Switching…" : v.code}</span>
              </div>
              <SpecHeader vehicle={vehicle} size="sm" />
              <div className="hairline my-4" />
              <SpecRows vehicle={vehicle} compact dense />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
