"use client";
// Vehicle specification table. Values flagged "placeholder" carry a TBC tag until Veron confirms them.
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { VEHICLES, type VehicleId, type Spec } from "@/lib/content";
import { useSite } from "@/lib/store";
import { Counter } from "./Counter";

export const Tbc = () => (
  <span className="ph" title="Placeholder, to be confirmed by Veron">
    TBC
  </span>
);

function SpecValue({ s }: { s: Spec }) {
  if (s.count != null) {
    return (
      <span className="num">
        {s.countFrom != null ? (
          <>
            <Counter value={s.countFrom} />–<Counter value={s.count} />
          </>
        ) : (
          <Counter value={s.count} />
        )}{" "}
        {s.unit}
      </span>
    );
  }
  return <span>{s.value}</span>;
}

export function SpecRows({ vehicle, compact = false, dense = false }: { vehicle: VehicleId; compact?: boolean; dense?: boolean }) {
  const v = VEHICLES[vehicle];
  const rows = compact ? v.specs.slice(1, 4) : v.specs;
  return (
    <dl className="flex flex-col">
      {rows.map((s) => (
        <div key={s.label} className={`flex items-baseline justify-between gap-5 border-t border-line ${dense ? "py-2" : "py-2.5"}`}>
          <dt className="shrink-0 text-[13.5px] text-mut">{s.label}</dt>
          <dd className="meta flex flex-wrap items-baseline justify-end gap-x-2 text-right text-[13px] text-ink">
            <SpecValue s={s} />
            {s.src === "placeholder" && <Tbc />}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Capacity readout + category; the figure re-counts whenever the vehicle changes. */
export function SpecHeader({ vehicle, size = "lg" }: { vehicle: VehicleId; size?: "lg" | "sm" }) {
  const v = VEHICLES[vehicle];
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current || useSite.getState().reducedMotion) return;
    gsap.fromTo(ref.current, { opacity: 0.35 }, { opacity: 1, duration: 0.6, ease: "power2.out" });
  }, [vehicle]);
  return (
    <div ref={ref}>
      <div className="label">{v.category}</div>
      <div className="mt-2 flex items-baseline gap-2">
        {v.capacity.countFrom == null && <span className="text-[15px] text-mut">up to</span>}
        <span className={`${size === "sm" ? "text-[40px]" : "text-[56px]"} font-bold leading-[0.9] tracking-[-0.03em] num`}>
          {v.capacity.countFrom != null ? (
            <>
              <Counter value={v.capacity.countFrom} />–<Counter value={v.capacity.count!} />
            </>
          ) : (
            <Counter value={v.capacity.count!} />
          )}
        </span>
        <span className="text-[17px] text-mut">cars per load</span>
      </div>
    </div>
  );
}
