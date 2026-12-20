"use client";
// Vehicle specifications in a floating technical panel. Values flagged "placeholder" are labelled in the UI.
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { VEHICLES, type VehicleId, type Spec } from "@/lib/content";
import { Counter } from "./Counter";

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
        <span className="text-mut">{s.unit}</span>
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
        <div key={s.label} className={`flex items-baseline justify-between gap-6 border-t border-line first:border-t-0 ${dense ? "py-2" : "py-3"}`}>
          <dt className="label-dim flex items-center gap-2">
            {s.label}
            {s.src === "placeholder" && <span className="ph" title="Placeholder — to be confirmed by Veron">tbc</span>}
          </dt>
          <dd className={`text-right font-semibold tracking-[-0.01em] ${dense ? "text-[13.5px]" : "text-[15px]"}`}>
            <SpecValue s={s} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Large capacity readout + category, animates whenever the vehicle changes. */
export function SpecHeader({ vehicle, size = "lg" }: { vehicle: VehicleId; size?: "lg" | "sm" }) {
  const v = VEHICLES[vehicle];
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    gsap.fromTo(ref.current.children, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.06, ease: "expo.out" });
  }, [vehicle]);
  return (
    <div ref={ref} className="flex items-end justify-between gap-6">
      <div>
        <div className="label mb-2">
          {v.code} · {v.category}
        </div>
        <div className="flex items-baseline gap-2">
          <span className={`${size === "sm" ? "text-[46px]" : "text-[64px]"} font-semibold leading-[0.9] tracking-[-0.05em] num`}>
            {v.capacity.countFrom != null ? (
              <>
                <Counter value={v.capacity.countFrom} />–<Counter value={v.capacity.count!} />
              </>
            ) : (
              <>
                <span className={`${size === "sm" ? "text-[20px]" : "text-[28px]"} align-top text-mut tracking-[-0.02em] mr-1`}>up to</span>
                <Counter value={v.capacity.count!} />
              </>
            )}
          </span>
          <span className="text-mut text-lg">cars</span>
        </div>
        <div className="label-dim mt-2">Cargo capacity per truck</div>
      </div>
    </div>
  );
}
