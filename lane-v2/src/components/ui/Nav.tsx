"use client";
import { useEffect, useState } from "react";
import { NAV, SECTIONS, COMPANY } from "@/lib/config";
import { useSite } from "@/lib/store";
import { scrollToSection } from "../ScrollManager";
import { Logo } from "./Logo";
import { Btn } from "./Button";
import { Close } from "./Icons";

export function Nav() {
  const section = useSite((s) => s.section);
  const ready = useSite((s) => s.ready);
  const openQuote = useSite((s) => s.openQuote);
  const [menu, setMenu] = useState(false);
  const [solid, setSolid] = useState(false);
  const active = SECTIONS[section];

  // Over the footer there is no 3D scene behind the bar: give it a backdrop so content can't collide with it.
  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const f = document.querySelector("footer");
      setSolid(!!f && f.getBoundingClientRect().top < 110);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu]);

  const go = (id: string) => {
    setMenu(false);
    scrollToSection(id);
  };

  return (
    <header
      className="fixed z-50 flex items-center justify-between transition-[opacity,transform] duration-1000"
      style={{
        top: "calc(var(--edge) + 14px)",
        left: "var(--pad)",
        right: "var(--pad)",
        opacity: ready ? 1 : 0,
        transform: ready ? "none" : "translateY(-12px)",
        transitionTimingFunction: "var(--ease-out-expo)",
        transitionDelay: ready ? "2.8s" : "0s",
      }}
    >
      <div
        aria-hidden
        className={`pointer-events-none absolute -z-10 border-b border-line bg-[rgb(2_5_12/0.84)] backdrop-blur-md transition-opacity duration-500 ${solid ? "opacity-100" : "opacity-0"}`}
        style={{ left: "calc(-1 * var(--pad))", right: "calc(-1 * var(--pad))", top: "calc(-1 * (var(--edge) + 14px))", bottom: "-14px" }}
      />
      <a
        href="#hero"
        onClick={(e) => {
          e.preventDefault();
          go("hero");
        }}
        className="flex items-center"
        aria-label={`${COMPANY.name} — home`}
      >
        <Logo className="h-[26px] w-auto md:h-[30px]" />
      </a>

      <nav aria-label="Main" className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 rounded-full border border-line bg-[rgb(5_14_31/0.6)] p-1 backdrop-blur-md lg:flex">
        {NAV.map((n) => (
          <a
            key={n.id}
            href={`#${n.id}`}
            onClick={(e) => {
              e.preventDefault();
              go(n.id);
            }}
            aria-current={active === n.id ? "true" : undefined}
            className={`rounded-full px-4 py-2 text-[14.5px] font-medium tracking-[-0.01em] transition-colors duration-300 ${
              active === n.id ? "bg-ink text-page" : "text-mut hover:text-ink"
            }`}
          >
            {n.label}
          </a>
        ))}
      </nav>

      <div className="flex items-center gap-2">
        <Btn size="sm" onClick={() => openQuote()} className="hidden sm:inline-flex">
          Request a Quote
        </Btn>
        <button
          type="button"
          className="grid h-12 w-12 place-items-center rounded-full border border-line bg-[rgb(5_14_31/0.7)] lg:hidden"
          aria-label="Open menu"
          aria-expanded={menu}
          onClick={() => setMenu(true)}
        >
          <span className="flex flex-col gap-[5px]">
            <span className="block h-[2px] w-5 rounded bg-ink" />
            <span className="block h-[2px] w-5 rounded bg-ink" />
          </span>
        </button>
      </div>

      {menu && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-page/95 p-6 backdrop-blur-xl lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="flex items-center justify-between">
            <Logo className="h-[26px] w-auto" />
            <button type="button" className="grid h-12 w-12 place-items-center rounded-full border border-line" aria-label="Close menu" onClick={() => setMenu(false)}>
              <Close />
            </button>
          </div>
          <nav className="mt-10 flex flex-col gap-1" aria-label="Mobile">
            {NAV.map((n, i) => (
              <a
                key={n.id}
                href={`#${n.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  go(n.id);
                }}
                className="flex items-baseline justify-between border-b border-line py-4 text-[34px] font-medium tracking-[-0.04em]"
              >
                {n.label}
                <span className="label-dim">0{i + 1}</span>
              </a>
            ))}
          </nav>
          <div className="mt-auto flex flex-col gap-3">
            <Btn onClick={() => { setMenu(false); openQuote(); }} className="justify-between">Request a Quote</Btn>
            <a href={COMPANY.phoneHref} className="label text-center">{COMPANY.phone}</a>
          </div>
        </div>
      )}
    </header>
  );
}
