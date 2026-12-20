"use client";
// Scenes 02–07. Each is a pinned overlay; the 3D world changes state underneath as you scroll.
import { useState } from "react";
import { Scene } from "./Scene";
import { VehicleSelector } from "./Hero";
import { CAPABILITIES, NETWORK, PROCESS, TECH, VEHICLES } from "@/lib/content";
import { COMPANY, LINKS } from "@/lib/config";
import { useSite } from "@/lib/store";
import { Btn, BtnLink } from "../ui/Button";
import { SpecHeader, SpecRows, Tbc } from "../ui/SpecPanel";

/* Fleet */
export function Fleet() {
  const vehicle = useSite((s) => s.vehicle);
  const v = VEHICLES[vehicle];
  return (
    <Scene id="fleet" vh={230} label="Fleet and equipment">
      <div className="relative flex h-full flex-col justify-between gap-8 md:flex-row md:items-start">
        <div className="max-w-[520px]">
          <h2 className="h-section">An open or an enclosed carrier, depending on the car.</h2>
          <p className="lede mt-5 max-w-[460px]">
            Most cars ship on an open two-level carrier at the lower price. Classic, luxury and low cars ride enclosed, out of the rain, road grime and stone chips.
          </p>
          <div className="mt-8">
            <VehicleSelector size="sm" />
          </div>
        </div>

        <div className="sheet w-full p-6 md:w-[380px]" data-ui>
          <SpecHeader vehicle={vehicle} />
          <div className="mt-5">
            <SpecRows vehicle={vehicle} dense />
          </div>
          <div className="border-t border-line pt-3 [@media(max-height:820px)]:hidden">
            <div className="text-[13.5px] text-mut">Carries</div>
            <p className="mt-1 text-[14.5px] leading-snug">{v.capabilities.join(", ")}</p>
          </div>
          <p className="mt-4 flex items-center gap-2 text-[12.5px] text-dim">
            <Tbc /> Pending confirmation by Veron
          </p>
        </div>
      </div>
    </Scene>
  );
}

/* Services */
export function Services() {
  const selected = useSite((s) => s.fleetSelected);
  const setSelected = useSite((s) => s.setFleetSelected);
  const openQuote = useSite((s) => s.openQuote);
  const [active, setActive] = useState<number | null>(null);
  const v = VEHICLES[selected];
  const pick = (i: number) => {
    setActive(i);
    setSelected(CAPABILITIES[i].mode);
  };
  return (
    <Scene id="services" vh={230} label="Transportation capabilities">
      <div className="pointer-events-none absolute -inset-[200px] scrim-left" />
      <div className="relative flex h-full max-w-[480px] flex-col">
        <h2 className="h-section">What we haul, and the trailer each car rides on.</h2>
        <p className="lede mt-5 max-w-[440px]">Point at a type of car, or click a truck in the convoy.</p>
        <ul className="mt-7 border-t border-rule" data-ui onMouseLeave={() => setActive(null)}>
          {CAPABILITIES.map((c, i) => (
            <li key={c.title}>
              <button
                type="button"
                onMouseEnter={() => pick(i)}
                onFocus={() => pick(i)}
                onClick={() => pick(i)}
                aria-pressed={active === i}
                className={`flex w-full items-baseline justify-between gap-4 border-b border-line py-2.5 text-left transition-colors duration-200 ${
                  active === i ? "text-ink" : "text-mut hover:text-ink"
                }`}
              >
                <span className="text-[16px] font-semibold">{c.title}</span>
                <span className={`shrink-0 text-[13.5px] ${c.mode === "enclosed" ? "text-cobalt-ink" : ""}`}>{c.mode === "enclosed" ? "Enclosed" : "Open"}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-5" aria-live="polite">
          <div className="label">{v.name}</div>
          <p className="mt-1 min-h-[44px] text-[14.5px] leading-snug text-mut">{active != null ? CAPABILITIES[active].text : v.summary}</p>
        </div>
        <div className="mt-4">
          <Btn size="sm" onClick={() => openQuote(selected)}>
            Quote an {v.name.toLowerCase()}
          </Btn>
        </div>
      </div>
    </Scene>
  );
}

/* Network (the scene is at night here, so the overlay switches to light-on-dark) */
export function Network() {
  const openQuote = useSite((s) => s.openQuote);
  return (
    <Scene id="network" vh={230} label="Network">
      <div className="pointer-events-none absolute -inset-[200px] scrim-left" />
      <div className="relative flex h-full flex-col justify-between">
        <div className="max-w-[640px]">
          <h2 className="h-section">
            48 states.
            <br />
            Any ZIP code.
          </h2>
          <p className="lede mt-5 max-w-[440px]">
            Big city or small town, send us both ends of the trip and we’ll price the route. Big cities near an interstate are cheaper than remote addresses.
          </p>
          <div className="mt-7">
            <Btn size="sm" onClick={() => openQuote()}>
              Price my route
            </Btn>
          </div>
        </div>
        <div className="flex flex-col gap-4 md:mb-6">
          <dl className="grid max-w-[640px] grid-cols-3 border-t border-rule">
            {NETWORK.stats.map((s, i) => (
              <div key={s.label} className={`pt-4 pr-4 ${i > 0 ? "border-l border-line pl-5" : ""}`}>
                <dt className="sr-only">{s.label}</dt>
                <dd>
                  <span className="whitespace-nowrap text-[clamp(26px,3.2vw,44px)] font-bold leading-none tracking-[-0.03em] num">{s.value}</span>
                  <span className="ml-1.5 text-[14px] text-mut md:text-[16px]">{s.unit}</span>
                  <span className="mt-2 block text-[13.5px] leading-snug text-mut">{s.label}</span>
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-[12.5px] text-dim">The map shows population density across the lower 48. Lanes are illustrative.</p>
        </div>
      </div>
    </Scene>
  );
}

/* About / infrastructure */
export function About() {
  return (
    <Scene id="about" vh={230} label="About and infrastructure">
      <div className="pointer-events-none absolute -inset-[200px] scrim-left" />
      <div className="relative flex h-full flex-col justify-between gap-10">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-start">
          <div className="max-w-[560px]">
            <h2 className="h-section">A licensed interstate carrier, from the first call to the signature.</h2>
            <p className="lede mt-5 max-w-[460px]">Every shipment runs the same four steps. Check our operating authority yourself before you book: it takes a minute.</p>
          </div>
          <div className="w-full border-t border-rule pt-4 lg:w-[320px]" data-ui>
            <div className="label">Operating authority</div>
            <dl className="mt-3 grid grid-cols-2 gap-4">
              <div>
                <dt className="text-[13px] text-mut">USDOT</dt>
                <dd className="meta mt-1 !text-[22px]">{COMPANY.usdot}</dd>
              </div>
              <div>
                <dt className="text-[13px] text-mut">MC</dt>
                <dd className="meta mt-1 !text-[22px]">{COMPANY.mc}</dd>
              </div>
            </dl>
            <BtnLink href={COMPANY.fmcsaUrl} target="_blank" rel="noreferrer" variant="ghost" size="sm" className="mt-4">
              Look us up on FMCSA
            </BtnLink>
          </div>
        </div>
        <div className="scene-band">
          <ol className="grid grid-cols-2 gap-x-6 gap-y-6 xl:grid-cols-4">
            {PROCESS.map((p) => (
              <li key={p.title} className="relative border-t border-rule pt-4">
                <span className="absolute -top-[4px] left-0 h-[7px] w-[7px] bg-ink" aria-hidden />
                <div className="text-[17px] font-bold">{p.title}</div>
                <div className="mt-1 max-w-[300px] text-[14px] leading-snug text-mut">{p.text}</div>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-[12.5px] text-dim">The terminal shown is an illustration, not a Veron facility.</p>
        </div>
      </div>
    </Scene>
  );
}

/* Technology */
export function Technology() {
  const [order, setOrder] = useState("");
  return (
    <Scene id="technology" vh={230} label="Technology">
      <div className="pointer-events-none absolute -inset-[200px] scrim-left" />
      <div className="relative flex h-full flex-col justify-between gap-8">
        <div className="max-w-[560px]">
          <h2 className="h-section">Track your car by its order number while it’s on the road.</h2>
          <form
            className="mt-7 max-w-[440px]"
            data-ui
            onSubmit={(e) => {
              e.preventDefault();
              const url = order.trim() ? `${LINKS.track}?order=${encodeURIComponent(order.trim())}` : LINKS.track;
              window.open(url, "_blank", "noopener");
            }}
          >
            <label htmlFor="order" className="label">
              Order number
            </label>
            <div className="mt-2 flex">
              <input id="order" value={order} onChange={(e) => setOrder(e.target.value)} className="field meta !rounded-r-none !text-[15px]" placeholder="From your booking" autoComplete="off" />
              <button type="submit" className="btn btn-primary !h-12 shrink-0 !rounded-l-none">
                Track
              </button>
            </div>
            <p className="mt-2 text-[13px] text-dim">Opens the tracking page on the current Veron site.</p>
          </form>
        </div>
        <dl className="scene-band grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-3">
          {TECH.map((t) => (
            <div key={t.k}>
              <dt className="text-[16px] font-bold">{t.title}</dt>
              <dd className="mt-1 text-[14px] leading-snug text-mut">{t.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Scene>
  );
}

/* Contact */
export function Contact() {
  const openQuote = useSite((s) => s.openQuote);
  return (
    <Scene id="contact" vh={180} label="Contact" innerClassName="flex items-center">
      <div className="pointer-events-none absolute -inset-[200px] scrim-left" />
      <div className="relative flex max-w-[980px] flex-col">
        <h2 className="h-display uppercase" style={{ fontSize: "clamp(38px, min(5.5vw, 10vh), 96px)" }}>
          Let’s move your
          <br />
          business forward.
        </h2>
        <p className="lede mt-6 max-w-[460px]">Call or write. Have both ZIP codes and the vehicle’s year, make and model ready.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Btn onClick={() => openQuote()}>Request a quote</Btn>
          <BtnLink href={COMPANY.phoneHref} variant="ghost">
            Call {COMPANY.phone}
          </BtnLink>
        </div>
        <dl className="mt-12 grid max-w-[760px] grid-cols-1 gap-y-4 border-t border-rule sm:grid-cols-3">
          <div className="pt-4 sm:pr-6">
            <dt className="text-[13px] text-mut">Email</dt>
            <dd className="mt-1">
              <a href={`mailto:${COMPANY.email}`} className="link text-[16px] font-semibold">
                {COMPANY.email}
              </a>
            </dd>
          </div>
          <div className="sm:border-l sm:border-line sm:px-6 sm:pt-4">
            <dt className="text-[13px] text-mut">Coverage</dt>
            <dd className="mt-1 text-[16px] font-semibold">{COMPANY.coverage}</dd>
          </div>
          <div className="sm:border-l sm:border-line sm:pl-6 sm:pt-4">
            <dt className="flex items-center gap-2 text-[13px] text-mut">
              Address <Tbc />
            </dt>
            <dd className="mt-1 text-[16px] font-semibold">{COMPANY.address}</dd>
          </div>
        </dl>
      </div>
    </Scene>
  );
}
