"use client";
// Scenes 02–07. Each is a pinned overlay; the 3D world changes state underneath as you scroll.
import { useEffect, useRef, useState } from "react";
import { Scene, SceneHead } from "./Scene";
import { VehicleSelector } from "./Hero";
import { CAPABILITIES, NETWORK, PROCESS, TECH, VEHICLES } from "@/lib/content";
import { COMPANY, LINKS } from "@/lib/config";
import { runtime, useSite } from "@/lib/store";
import { Btn, BtnLink } from "../ui/Button";
import { Check, Phone } from "../ui/Icons";
import { SpecHeader, SpecRows } from "../ui/SpecPanel";

const Ph = () => (
  <span className="ph" title="Placeholder — to be confirmed by Veron">
    tbc
  </span>
);

/* ---------------------------------- 02 · Fleet ---------------------------------- */
export function Fleet() {
  const vehicle = useSite((s) => s.vehicle);
  const v = VEHICLES[vehicle];
  return (
    <Scene id="fleet" vh={230} label="Fleet and equipment">
      <div className="pointer-events-none absolute -inset-[200px] scrim-left" />
      <div className="relative flex h-full flex-col justify-between gap-8 md:flex-row md:items-start">
        <div className="max-w-[560px]">
          <SceneHead n="01" eyebrow="Fleet & equipment" />
          <h2 className="h-section" data-anim>
            Two trailers.
            <br />
            <span className="tone-2">One standard.</span>
          </h2>
          <p className="mt-6 max-w-[460px] text-[17px] leading-relaxed text-mut" data-anim>
            Open carriers for everyday cars at the lower price. Enclosed carriers for classic, luxury and low cars that shouldn’t see rain, road grime or stone chips.
          </p>
          <div className="mt-8" data-anim>
            <VehicleSelector size="sm" />
          </div>
        </div>

        <div className="card w-full p-6 md:w-[400px] md:p-7" data-anim data-ui>
          <div className="mb-5 flex items-center justify-between">
            <span className="label-dim">Specification sheet</span>
            <span className="label">{v.name}</span>
          </div>
          <SpecHeader vehicle={vehicle} />
          <div className="hairline my-4" />
          <SpecRows vehicle={vehicle} dense />
          <div className="hairline my-4 [@media(max-height:820px)]:hidden" />
          <div className="label-dim mb-3 [@media(max-height:820px)]:hidden">Transportation capabilities</div>
          <ul className="grid grid-cols-2 gap-2 text-[14px] [@media(max-height:820px)]:hidden">
            {v.capabilities.map((c) => (
              <li key={c} className="flex items-center gap-2 text-ink">
                <span className="h-1.5 w-1.5 rounded-full bg-cobalt-2" /> {c}
              </li>
            ))}
          </ul>
          <p className="mt-4 flex items-center gap-2 text-[12px] text-dim">
            <Ph /> values pending confirmation from Veron
          </p>
        </div>
      </div>
    </Scene>
  );
}

/* ---------------------------------- 03 · Services ---------------------------------- */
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
      <div className="relative flex h-full flex-col justify-between gap-8 lg:flex-row lg:items-start">
        <div className="max-w-[520px]">
          <SceneHead n="02" eyebrow="Transportation capabilities" />
          <h2 className="h-section" data-anim>
            Every car,
            <br />
            <span className="tone-2">the right trailer.</span>
          </h2>
          <p className="mt-6 max-w-[440px] text-[17px] leading-relaxed text-mut" data-anim>
            Pick a truck in the convoy, or a type of car below, to see which trailer it rides on.
          </p>
          <ul className="mt-8 max-w-[440px] border-t border-line" data-anim data-ui onMouseLeave={() => setActive(null)}>
            {CAPABILITIES.map((c, i) => (
              <li key={c.title}>
                <button
                  type="button"
                  onMouseEnter={() => pick(i)}
                  onFocus={() => pick(i)}
                  onClick={() => pick(i)}
                  className={`group flex w-full items-center justify-between gap-4 border-b border-line py-3 text-left transition-colors duration-300 ${
                    active === i ? "text-ink" : "text-mut hover:text-ink"
                  }`}
                >
                  <span className="flex items-center gap-3 text-[16px] font-semibold tracking-[-0.01em]">
                    <span className={`h-1.5 w-1.5 rounded-full transition-colors ${active === i ? "bg-sky" : "bg-dim"}`} />
                    {c.title}
                  </span>
                  <span className={`label shrink-0 ${c.mode === "enclosed" ? "" : "!text-dim"}`}>{c.mode}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="card w-full p-6 lg:w-[360px]" data-anim data-ui>
          <div className="mb-4 flex items-center justify-between">
            <span className="label-dim">Selected</span>
            <div className="seg">
              {(["open", "enclosed"] as const).map((id) => (
                <button key={id} type="button" aria-pressed={selected === id} onClick={() => setSelected(id)} className="px-4">
                  {id === "open" ? "Open" : "Enclosed"}
                </button>
              ))}
            </div>
          </div>
          <SpecHeader vehicle={selected} size="sm" />
          <p className="mt-4 min-h-[40px] text-[14px] leading-snug text-mut">{active != null ? CAPABILITIES[active].text : v.summary}</p>
          <Btn size="sm" className="mt-5" onClick={() => openQuote(selected)}>
            Quote {v.name.toLowerCase()}
          </Btn>
        </div>
      </div>
    </Scene>
  );
}

/* ---------------------------------- 04 · Network ---------------------------------- */
export function Network() {
  const openQuote = useSite((s) => s.openQuote);
  return (
    <Scene id="network" vh={230} label="Network">
      <div className="pointer-events-none absolute -inset-[200px] scrim-left" />
      <div className="relative flex h-full flex-col justify-between">
        <div className="max-w-[640px]">
          <SceneHead n="03" eyebrow="Network · lower 48" />
          <h2 className="h-section" data-anim>
            48 states.
            <br />
            <span className="tone-2">Any ZIP code.</span>
          </h2>
          <p className="mt-6 max-w-[440px] text-[17px] leading-relaxed text-mut" data-anim>
            Big city or small town, send us both ends of the trip and we’ll price the route. Big cities near an interstate are cheaper than remote addresses.
          </p>
          <div className="mt-7" data-anim>
            <Btn size="sm" onClick={() => openQuote()}>
              Price my route
            </Btn>
          </div>
        </div>
        <div className="flex flex-col gap-4 md:mb-[84px]">
          <dl className="grid max-w-[640px] grid-cols-3 border-t border-line" data-anim>
            {NETWORK.stats.map((s, i) => (
              <div key={s.label} className={`pt-4 pr-4 ${i > 0 ? "border-l border-line pl-5" : ""}`}>
                <dt className="sr-only">{s.label}</dt>
                <dd>
                  <span className="whitespace-nowrap text-[clamp(26px,3.2vw,44px)] font-semibold leading-none tracking-[-0.05em] num">{s.value}</span>
                  <span className="ml-1.5 text-[14px] text-mut md:text-[16px]">{s.unit}</span>
                  <span className="mt-2 block text-[13px] leading-snug text-mut">{s.label}</span>
                </dd>
              </div>
            ))}
          </dl>
          <p className="label-dim" data-anim>
            Map: population density of the lower 48 · lanes shown are illustrative
          </p>
        </div>
      </div>
    </Scene>
  );
}

/* ---------------------------------- 05 · About / Infrastructure ---------------------------------- */
export function About() {
  return (
    <Scene id="about" vh={230} label="About and infrastructure">
      <div className="pointer-events-none absolute -inset-[200px] scrim-left" />
      <div className="pointer-events-none absolute inset-x-[-200px] bottom-[-200px] h-[70%] scrim-bottom" />
      <div className="relative flex h-full flex-col justify-between">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-start">
          <div className="max-w-[600px]">
            <SceneHead n="04" eyebrow="Infrastructure" />
            <h2 className="h-section" data-anim>
              From pickup
              <br />
              <span className="tone-2">to delivery.</span>
            </h2>
            <p className="mt-6 max-w-[460px] text-[17px] leading-relaxed text-mut" data-anim>
              Docks, yards and loading crews behind every truck on the road. One process, from the first call to the signature at your door.
            </p>
          </div>
          <div className="card w-full p-6 lg:w-[360px]" data-anim data-ui>
            <div className="label-dim mb-4">Licensed interstate carrier</div>
            <dl className="grid grid-cols-2 gap-4">
              <div>
                <dt className="label-dim">USDOT</dt>
                <dd className="mt-1 text-[26px] font-semibold tracking-[-0.03em] num">{COMPANY.usdot}</dd>
              </div>
              <div>
                <dt className="label-dim">MC</dt>
                <dd className="mt-1 text-[26px] font-semibold tracking-[-0.03em] num">{COMPANY.mc}</dd>
              </div>
            </dl>
            <p className="mt-4 text-[13.5px] leading-snug text-mut">Look us up by USDOT number in the government’s FMCSA company search — do this with any carrier you consider.</p>
            <BtnLink href={COMPANY.fmcsaUrl} target="_blank" rel="noreferrer" variant="ghost" size="sm" className="mt-5">
              Verify on FMCSA
            </BtnLink>
          </div>
        </div>
        <div className="md:mb-[84px]">
          <ol className="grid grid-cols-2 gap-x-6 gap-y-6 xl:grid-cols-4" data-anim>
            {PROCESS.map((p) => (
              <li key={p.n} className="relative border-t border-line pt-5">
                <span className="absolute -top-[5px] left-0 h-[9px] w-[9px] rounded-full border border-sky bg-page" />
                <span className="label">{p.n}</span>
                <div className="mt-3 text-[18px] font-semibold tracking-[-0.02em]">{p.title}</div>
                <div className="mt-1 max-w-[300px] text-[14px] leading-snug text-mut">{p.text}</div>
              </li>
            ))}
          </ol>
          <p className="label-dim mt-4" data-anim>
            Terminal shown is an illustrative visualisation
          </p>
        </div>
      </div>
    </Scene>
  );
}

/* ---------------------------------- 06 · Technology ---------------------------------- */
function LiveTracker() {
  const speed = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const miles = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      if (speed.current) speed.current.textContent = String(Math.round(runtime.speedMph));
      const done = 1340 + ((runtime.miles * 40) % 400);
      if (miles.current) miles.current.textContent = Math.round(done).toLocaleString("en-US");
      if (bar.current) bar.current.style.transform = `scaleX(${done / 2791})`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  const steps = [
    { k: "Picked up", v: "Condition noted · 7 vehicles", done: true },
    { k: "In transit", v: "I-40 W · on schedule", done: true },
    { k: "Delivered", v: "Signature at delivery", done: false },
  ];
  return (
    <div className="card w-full p-6" data-ui>
      <div className="mb-4 flex items-center justify-between">
        <span className="flex items-center gap-2">
          <span className="live-dot" />
          <span className="label">Live shipment · demo</span>
        </span>
        <span className="label-dim num">VRN-000000</span>
      </div>
      <div className="flex items-end justify-between">
        <div>
          <div className="label-dim">Speed</div>
          <div className="text-[44px] font-semibold leading-none tracking-[-0.05em] num">
            <span ref={speed}>0</span>
            <span className="ml-1 text-[16px] text-mut tracking-normal">mph</span>
          </div>
        </div>
        <div className="text-right">
          <div className="label-dim">Distance</div>
          <div className="text-[17px] font-semibold num">
            <span ref={miles}>0</span>
            <span className="text-dim"> / 2,791 mi</span>
          </div>
        </div>
      </div>
      <div className="mt-4 h-1 overflow-hidden rounded bg-line">
        <div ref={bar} className="h-full origin-left rounded bg-cobalt-2" style={{ transform: "scaleX(0.5)" }} />
      </div>
      <ol className="mt-5 flex flex-col gap-3">
        {steps.map((s) => (
          <li key={s.k} className="flex items-center gap-3">
            <span className={`grid h-6 w-6 place-items-center rounded-full ${s.done ? "bg-cobalt text-white" : "border border-line text-dim"}`}>
              <Check size={12} />
            </span>
            <span className="flex-1 text-[14.5px] font-semibold">{s.k}</span>
            <span className="text-[13px] text-mut">{s.v}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function Technology() {
  const [order, setOrder] = useState("");
  return (
    <Scene id="technology" vh={230} label="Technology">
      <div className="pointer-events-none absolute -inset-[200px] scrim-left" />
      <div className="relative flex h-full flex-col justify-between gap-8 lg:flex-row lg:items-start">
        <div className="flex max-w-[560px] flex-col">
          <SceneHead n="05" eyebrow="Technology" />
          <h2 className="h-section" data-anim>
            Every mile,
            <br />
            <span className="tone-2">accounted for.</span>
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
            {TECH.map((t) => (
              <div key={t.k} data-anim>
                <div className="label mb-2 flex items-center gap-2">
                  {t.k} {t.src === "placeholder" && <Ph />}
                </div>
                <div className="text-[17px] font-semibold tracking-[-0.02em]">{t.title}</div>
                <div className="mt-1 text-[14px] leading-snug text-mut">{t.text}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex w-full flex-col gap-2 lg:w-[400px] md:mb-[84px]">
          <form
            className="card flex flex-col gap-3 p-6"
            data-anim
            data-ui
            onSubmit={(e) => {
              e.preventDefault();
              const url = order.trim() ? `${LINKS.track}?order=${encodeURIComponent(order.trim())}` : LINKS.track;
              window.open(url, "_blank", "noopener");
            }}
          >
            <label htmlFor="order" className="label-dim">
              Track your order
            </label>
            <div className="flex gap-2">
              <input id="order" value={order} onChange={(e) => setOrder(e.target.value)} className="field" placeholder="Order number" autoComplete="off" />
              <button type="submit" className="btn btn-primary !h-[52px] shrink-0 !px-5">
                Track
              </button>
            </div>
            <p className="text-[12.5px] text-dim">We give you the number when you book.</p>
          </form>
          <div className="hidden md:block" data-anim>
            <LiveTracker />
          </div>
        </div>
      </div>
    </Scene>
  );
}

/* ---------------------------------- 07 · Contact ---------------------------------- */
export function Contact() {
  const openQuote = useSite((s) => s.openQuote);
  return (
    <Scene id="contact" vh={180} label="Contact" innerClassName="flex items-center">
      <div className="pointer-events-none absolute -inset-[200px] scrim-left" />
      <div className="relative flex max-w-[980px] flex-col">
        <SceneHead n="06" eyebrow="Contact" />
        <h2 className="h-display uppercase" data-anim style={{ fontSize: "clamp(40px, min(6.4vw, 11vh), 112px)" }}>
          Let’s move your
          <br />
          <span className="tone-2">business forward.</span>
        </h2>
        <p className="mt-6 max-w-[480px] text-[17px] leading-relaxed text-mut" data-anim>
          Call or write, and have your ZIP codes and the vehicle’s make and model handy.
        </p>
        <div className="mt-8 flex flex-wrap gap-3" data-anim>
          <Btn onClick={() => openQuote()}>Request a Quote</Btn>
          <BtnLink href={COMPANY.phoneHref} variant="ghost" icon={<Phone />}>
            {COMPANY.phone}
          </BtnLink>
        </div>
        <dl className="mt-12 grid max-w-[760px] grid-cols-1 border-t border-line sm:grid-cols-3" data-anim>
          <div className="pt-4 sm:pr-6">
            <dt className="label-dim">Email</dt>
            <dd className="mt-1">
              <a href={`mailto:${COMPANY.email}`} className="text-[16px] font-semibold hover:text-sky">
                {COMPANY.email}
              </a>
            </dd>
          </div>
          <div className="pt-4 sm:border-l sm:border-line sm:px-6">
            <dt className="label-dim">Coverage</dt>
            <dd className="mt-1 text-[16px] font-semibold">{COMPANY.coverage}</dd>
          </div>
          <div className="pt-4 sm:border-l sm:border-line sm:pl-6">
            <dt className="label-dim flex items-center gap-2">
              Address <Ph />
            </dt>
            <dd className="mt-1 text-[16px] font-semibold">{COMPANY.address}</dd>
          </div>
        </dl>
      </div>
    </Scene>
  );
}
