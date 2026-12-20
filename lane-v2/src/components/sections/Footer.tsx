"use client";
// Solid footer (covers the canvas): FAQ from the current site + company details.
import { useState } from "react";
import { COMPANY, LINKS, NAV } from "@/lib/config";
import { FAQ } from "@/lib/content";
import { useSite } from "@/lib/store";
import { scrollToSection } from "../ScrollManager";
import { Logo } from "../ui/Logo";
import { Btn } from "../ui/Button";
import { Tbc } from "../ui/SpecPanel";

const col = "px-[var(--pad)]";

export function Footer() {
  const [open, setOpen] = useState<number | null>(0);
  const openQuote = useSite((s) => s.openQuote);
  return (
    <footer className="relative z-10 border-t border-line bg-page">
      {/* FAQ */}
      <div className={`grid gap-10 py-16 md:py-24 lg:grid-cols-[1fr_1.3fr] ${col}`}>
        <div>
          <h2 className="h-section max-w-[440px]">Questions people ask before they book.</h2>
          <Btn className="mt-8" onClick={() => openQuote()}>
            Request a quote
          </Btn>
        </div>
        <div className="border-t border-rule">
          {FAQ.map((f, i) => (
            <div key={f.q} className="border-b border-line">
              <button
                type="button"
                className="flex w-full items-baseline justify-between gap-6 py-5 text-left text-[18px] font-semibold"
                aria-expanded={open === i}
                onClick={() => setOpen(open === i ? null : i)}
              >
                {f.q}
                <span className="meta w-4 shrink-0 text-center text-[18px] text-mut" aria-hidden>
                  {open === i ? "−" : "+"}
                </span>
              </button>
              <div className="grid transition-[grid-template-rows] duration-300" style={{ gridTemplateRows: open === i ? "1fr" : "0fr" }}>
                <p className="overflow-hidden pr-10 text-[15.5px] leading-relaxed text-mut">
                  <span className="block pb-5">{f.a}</span>
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Company */}
      <div className={`grid gap-10 border-t border-line py-14 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_0.7fr_0.7fr] ${col}`}>
        <div>
          <Logo className="h-8 w-auto" />
          <p className="mt-5 max-w-[340px] text-[15px] leading-relaxed text-mut">
            {COMPANY.tagline}. Open and enclosed auto transport across the {COMPANY.coverage.toLowerCase()}.
          </p>
        </div>
        <div>
          <div className="label mb-4">Contact</div>
          <ul className="flex flex-col gap-3 text-[15.5px]">
            <li>
              <a href={COMPANY.phoneHref} className="link meta !text-[15px]">
                {COMPANY.phone}
              </a>
            </li>
            <li>
              <a href={`mailto:${COMPANY.email}`} className="link">
                {COMPANY.email}
              </a>
            </li>
            <li className="flex items-center gap-2 text-mut">
              {COMPANY.address} <Tbc />
            </li>
          </ul>
        </div>
        <div>
          <div className="label mb-4">Site</div>
          <ul className="flex flex-col gap-2.5 text-[15.5px]">
            {NAV.map((n) => (
              <li key={n.id}>
                <a
                  href={`#${n.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection(n.id);
                  }}
                  className="text-mut hover:text-ink"
                >
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="label mb-4">Services</div>
          <ul className="flex flex-col gap-2.5 text-[15.5px]">
            <li>
              <a href={LINKS.open} className="text-mut hover:text-ink">
                Open transport
              </a>
            </li>
            <li>
              <a href={LINKS.enclosed} className="text-mut hover:text-ink">
                Enclosed transport
              </a>
            </li>
            <li>
              <a href={LINKS.track} className="text-mut hover:text-ink">
                Track an order
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className={`flex flex-col justify-between gap-2 border-t border-line py-6 text-[13px] text-dim md:flex-row ${col}`}>
        <span>
          © {new Date().getFullYear()} {COMPANY.name}
        </span>
        <span className="meta flex gap-5">
          <span>USDOT {COMPANY.usdot}</span>
          <span>MC {COMPANY.mc}</span>
        </span>
      </div>
    </footer>
  );
}
