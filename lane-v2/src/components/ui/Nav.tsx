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
  const [shown, setShown] = useState(false);
  const active = SECTIONS[section];
  const dark = useSite((s) => s.sceneDark) && !solid;

  // Over the footer there is no 3D scene behind the bar: give it a backdrop so content can't collide with it.
  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const f = document.querySelector("footer");
      setSolid(!!f && f.getBoundingClientRect().top < 72);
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

  // The bar arrives with the end of the intro crane.
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => setShown(true), useSite.getState().reducedMotion ? 0 : 2600);
    return () => clearTimeout(t);
  }, [ready]);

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
      className={`fixed inset-x-0 top-0 z-50 flex h-[72px] items-center justify-between px-[var(--pad)] transition-[opacity,color] duration-700 ${dark ? "theme-dark" : ""} ${
        solid ? "" : "nav-fade"
      }`}
      style={{ opacity: shown ? 1 : 0 }}
    >
      {/* Solid bar over the footer, and always on small screens where content scrolls under it. */}
      <div aria-hidden className={`nav-solid pointer-events-none absolute inset-0 -z-10 border-b border-line ${solid ? "" : "lg:hidden"}`} />
      <a
        href="#hero"
        onClick={(e) => {
          e.preventDefault();
          go("hero");
        }}
        className="flex items-center"
        aria-label={`${COMPANY.name}, home`}
      >
        <Logo tone={dark ? "light" : "dark"} className="h-[24px] w-auto md:h-[28px]" />
      </a>

      <nav aria-label="Main" className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-7 lg:flex">
        {NAV.map((n) => (
          <a
            key={n.id}
            href={`#${n.id}`}
            onClick={(e) => {
              e.preventDefault();
              go(n.id);
            }}
            aria-current={active === n.id ? "true" : undefined}
            className={`relative py-2 text-[14.5px] font-semibold transition-colors duration-300 ${active === n.id ? "text-ink" : "text-mut hover:text-ink"}`}
          >
            {n.label}
            <span className={`absolute inset-x-0 -bottom-px h-[2px] bg-cobalt transition-transform duration-300 ${active === n.id ? "scale-x-100" : "scale-x-0"}`} />
          </a>
        ))}
      </nav>

      <div className="flex items-center gap-2">
        <a href={COMPANY.phoneHref} className="meta mr-3 hidden text-[13.5px] text-ink xl:inline">
          {COMPANY.phone}
        </a>
        <Btn size="sm" onClick={() => openQuote()} className="hidden sm:inline-flex">
          Request a quote
        </Btn>
        <button
          type="button"
          className="h-10 rounded-[3px] border border-rule px-4 text-[14px] font-semibold text-ink lg:hidden"
          aria-expanded={menu}
          onClick={() => setMenu(true)}
        >
          Menu
        </button>
      </div>

      {menu && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-page p-[var(--pad)] pt-0 text-ink lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="flex h-[72px] items-center justify-between">
            <Logo className="h-[24px] w-auto" />
            <button type="button" className="grid h-10 w-10 place-items-center rounded-[3px] border border-rule" aria-label="Close menu" onClick={() => setMenu(false)}>
              <Close />
            </button>
          </div>
          <nav className="mt-6 flex flex-col" aria-label="Mobile">
            {NAV.map((n) => (
              <a
                key={n.id}
                href={`#${n.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  go(n.id);
                }}
                className="border-b border-line py-3.5 text-[30px] font-semibold tracking-[-0.02em]"
              >
                {n.label}
              </a>
            ))}
          </nav>
          <div className="mt-auto flex flex-col gap-3 pb-6">
            <Btn
              onClick={() => {
                setMenu(false);
                openQuote();
              }}
            >
              Request a quote
            </Btn>
            <a href={COMPANY.phoneHref} className="btn btn-ghost">
              Call {COMPANY.phone}
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
