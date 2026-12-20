"use client";
// Solid footer (covers the canvas): FAQ from the current site + company block (Milebit footer structure).
import { useState } from "react";
import { COMPANY, LINKS, NAV } from "@/lib/config";
import { FAQ } from "@/lib/content";
import { useSite } from "@/lib/store";
import { scrollToSection } from "../ScrollManager";
import { Logo } from "../ui/Logo";
import { Btn } from "../ui/Button";

export function Footer() {
  const [open, setOpen] = useState<number | null>(0);
  const openQuote = useSite((s) => s.openQuote);
  return (
    <footer className="relative z-10 px-[var(--edge)] pb-[var(--edge)]">
      <div className="overflow-hidden rounded-[var(--r)] border border-line bg-solid">
        {/* FAQ */}
        <div className="grid gap-10 px-[var(--cp)] py-16 md:py-24 lg:grid-cols-[1fr_1.3fr] lg:px-[calc(var(--pad)-var(--edge))]">
          <div>
            <div className="label mb-5">Questions</div>
            <h2 className="h-section">
              Questions people
              <br />
              <span className="tone-2">ask first.</span>
            </h2>
            <Btn className="mt-8" onClick={() => openQuote()}>
              Request a Quote
            </Btn>
          </div>
          <div className="flex flex-col">
            {FAQ.map((f, i) => (
              <div key={f.q} className="border-b border-line">
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-6 py-6 text-left text-[19px] font-semibold tracking-[-0.02em]"
                  aria-expanded={open === i}
                  onClick={() => setOpen(open === i ? null : i)}
                >
                  {f.q}
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line transition-transform duration-500 ${open === i ? "rotate-45" : ""}`}>+</span>
                </button>
                <div className="grid transition-[grid-template-rows] duration-500" style={{ gridTemplateRows: open === i ? "1fr" : "0fr" }}>
                  <p className="overflow-hidden pr-14 text-[15.5px] leading-relaxed text-mut">
                    <span className="block pb-6">{f.a}</span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mx-[var(--cp)] h-px bg-line lg:mx-[calc(var(--pad)-var(--edge))]" />

        {/* Company */}
        <div className="grid gap-12 px-[var(--cp)] py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_0.7fr_0.7fr] lg:px-[calc(var(--pad)-var(--edge))]">
          <div>
            <Logo className="h-9 w-auto" />
            <p className="mt-6 max-w-[340px] text-[15px] leading-relaxed text-mut">
              {COMPANY.tagline}. Open and enclosed auto transport across the {COMPANY.coverage.toLowerCase()}.
            </p>
            <p className="mt-6 text-[15px] font-semibold">Engineered to move. Built to deliver.</p>
          </div>
          <div>
            <div className="label-dim mb-5">Contact</div>
            <ul className="flex flex-col gap-4 text-[16px]">
              <li>
                <a href={COMPANY.phoneHref} className="hover:text-sky">{COMPANY.phone}</a>
                <div className="text-[13px] text-dim">Phone</div>
              </li>
              <li>
                <a href={`mailto:${COMPANY.email}`} className="hover:text-sky">{COMPANY.email}</a>
                <div className="text-[13px] text-dim">General inquiries</div>
              </li>
              <li className="text-mut">
                {COMPANY.address} <span className="ph ml-1">tbc</span>
              </li>
            </ul>
          </div>
          <div>
            <div className="label-dim mb-5">Menu</div>
            <ul className="flex flex-col gap-3 text-[16px]">
              {NAV.map((n) => (
                <li key={n.id}>
                  <a href={`#${n.id}`} onClick={(e) => { e.preventDefault(); scrollToSection(n.id); }} className="hover:text-sky">
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="label-dim mb-5">Services</div>
            <ul className="flex flex-col gap-3 text-[16px]">
              <li><a href={LINKS.open} className="hover:text-sky">Open transport</a></li>
              <li><a href={LINKS.enclosed} className="hover:text-sky">Enclosed transport</a></li>
              <li><a href={LINKS.track} className="hover:text-sky">Track order</a></li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 border-t border-line px-[var(--cp)] py-7 text-[13.5px] text-dim md:flex-row lg:px-[calc(var(--pad)-var(--edge))]">
          <span>© {new Date().getFullYear()} {COMPANY.name}</span>
          <span className="num">USDOT {COMPANY.usdot} · MC {COMPANY.mc}</span>
        </div>
      </div>
    </footer>
  );
}
