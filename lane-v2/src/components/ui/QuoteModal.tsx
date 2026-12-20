"use client";
// Request-a-quote dialog. Sends the same URL-encoded fields as the current site's form
// (pickup, delivery, date, transport, vehicles[JSON], name, phone, email, website honeypot) to QUOTE_ENDPOINT.
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useSite } from "@/lib/store";
import { COMPANY, QUOTE_ENDPOINT } from "@/lib/config";
import type { VehicleId } from "@/lib/content";
import { Btn } from "./Button";
import { Close, Check, Phone } from "./Icons";

type Status = { kind: "idle" | "sending" | "done" | "error"; message?: string; estimate?: string };

export function QuoteModal() {
  const open = useSite((s) => s.quoteOpen);
  const mode = useSite((s) => s.quoteMode);
  const close = useSite((s) => s.closeQuote);
  const [transport, setTransport] = useState<VehicleId>(mode);
  const [runs, setRuns] = useState(true);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const panel = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLInputElement>(null);
  const lastFocus = useRef<Element | null>(null);

  useEffect(() => {
    if (!open) return;
    setTransport(mode);
    setStatus({ kind: "idle" });
    lastFocus.current = document.activeElement;
    if (panel.current && !useSite.getState().reducedMotion) {
      gsap.fromTo(panel.current, { y: 40, opacity: 0, scale: 0.98 }, { y: 0, opacity: 1, scale: 1, duration: 0.8, ease: "expo.out" });
    }
    const t = setTimeout(() => first.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "Tab" && panel.current) {
        const f = panel.current.querySelectorAll<HTMLElement>("button, input, select, textarea, a[href]");
        if (!f.length) return;
        const a = f[0];
        const b = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault();
          b.focus();
        } else if (!e.shiftKey && document.activeElement === b) {
          e.preventDefault();
          a.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      (lastFocus.current as HTMLElement | null)?.focus?.();
    };
  }, [open, mode, close]);

  if (!open) return null;

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const need = ["pickup", "delivery", "year", "make", "model", "name", "phone"];
    const missing = need.filter((k) => !String(f.get(k) || "").trim());
    if (missing.length) {
      setStatus({ kind: "error", message: "Please fill in the route, the vehicle, your name and phone." });
      return;
    }
    const body = new URLSearchParams();
    body.set("pickup", String(f.get("pickup")));
    body.set("delivery", String(f.get("delivery")));
    body.set("when", "asap");
    body.set("date", "");
    body.set("transport", transport === "open" ? "Open" : "Enclosed");
    body.set("vehicles", JSON.stringify([{ year: f.get("year"), make: f.get("make"), model: f.get("model"), runs: runs ? "Yes" : "No" }]));
    body.set("name", String(f.get("name")));
    body.set("phone", String(f.get("phone")));
    body.set("email", String(f.get("email") || ""));
    body.set("website", String(f.get("website") || ""));
    setStatus({ kind: "sending" });
    try {
      const res = await fetch(QUOTE_ENDPOINT, { method: "POST", headers: { Accept: "application/json" }, body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Your request was not sent.");
      const est = data.estimate;
      setStatus({
        kind: "done",
        estimate: est ? `${est.from} → ${est.to} · about ${Number(est.miles).toLocaleString("en-US")} miles${est.days ? `, usually ${est.days} days` : ""}` : undefined,
      });
    } catch (err) {
      setStatus({
        kind: "error",
        message: err instanceof TypeError ? "No connection to the quote service." : (err as Error).message,
      });
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-[rgb(1_3_8/0.72)] p-3 backdrop-blur-sm sm:items-center" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby="quote-title" className="card-solid relative max-h-[92svh] w-full max-w-[640px] overflow-y-auto p-6 sm:p-9" data-lenis-prevent>
        <button type="button" onClick={close} className="absolute right-5 top-5 grid h-11 w-11 place-items-center rounded-full border border-line hover:bg-white/5" aria-label="Close">
          <Close />
        </button>

        {status.kind === "done" ? (
          <div className="flex flex-col gap-5 py-6">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-cobalt">
              <Check size={22} />
            </span>
            <h2 id="quote-title" className="h-card text-[34px]">
              Request received
            </h2>
            {status.estimate && <p className="text-[17px] text-ink">{status.estimate}</p>}
            <p className="text-mut">Thanks. We’ll get back to you with a price, or with a question if we need more detail.</p>
            <div className="flex flex-wrap gap-3">
              <Btn onClick={close}>Done</Btn>
            </div>
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
            <div>
              <div className="label mb-3">Request a quote</div>
              <h2 id="quote-title" className="h-card text-[34px] sm:text-[40px]">
                Tell us the route
                <br />
                <span className="tone-2">and the vehicle.</span>
              </h2>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-2">
                <span className="label-dim">From</span>
                <input ref={first} name="pickup" className="field" placeholder="City or ZIP" autoComplete="off" maxLength={120} />
              </label>
              <label className="flex flex-col gap-2">
                <span className="label-dim">To</span>
                <input name="delivery" className="field" placeholder="City or ZIP" autoComplete="off" maxLength={120} />
              </label>
            </div>

            <div className="flex flex-col gap-2">
              <span className="label-dim">Transport</span>
              <div className="seg">
                <button type="button" aria-pressed={transport === "open"} onClick={() => setTransport("open")}>
                  Open
                </button>
                <button type="button" aria-pressed={transport === "enclosed"} onClick={() => setTransport("enclosed")}>
                  Enclosed
                </button>
              </div>
              <p className="text-[13px] text-dim">{transport === "open" ? "Most cars ship this way. The lower price." : "Covered, for classic, luxury and low cars. Higher price."}</p>
            </div>

            <div className="grid grid-cols-[90px_1fr_1fr] gap-3">
              <label className="flex flex-col gap-2">
                <span className="label-dim">Year</span>
                <input name="year" className="field" inputMode="numeric" maxLength={4} placeholder="2021" />
              </label>
              <label className="flex flex-col gap-2">
                <span className="label-dim">Make</span>
                <input name="make" className="field" placeholder="Toyota" maxLength={40} />
              </label>
              <label className="flex flex-col gap-2">
                <span className="label-dim">Model</span>
                <input name="model" className="field" placeholder="Camry" maxLength={60} />
              </label>
            </div>

            <div className="flex flex-col gap-2">
              <span className="label-dim">Does it run?</span>
              <div className="seg max-w-[320px]">
                <button type="button" aria-pressed={runs} onClick={() => setRuns(true)}>
                  Yes, it runs
                </button>
                <button type="button" aria-pressed={!runs} onClick={() => setRuns(false)}>
                  No
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="flex flex-col gap-2">
                <span className="label-dim">Full name</span>
                <input name="name" className="field" autoComplete="name" maxLength={80} />
              </label>
              <label className="flex flex-col gap-2">
                <span className="label-dim">Phone</span>
                <input name="phone" className="field" type="tel" autoComplete="tel" maxLength={20} />
              </label>
              <label className="flex flex-col gap-2">
                <span className="label-dim">Email · optional</span>
                <input name="email" className="field" type="email" autoComplete="email" maxLength={120} />
              </label>
            </div>
            <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

            {status.kind === "error" && (
              <div className="rounded-2xl border border-[rgb(255_120_100/0.3)] bg-[rgb(255_90_70/0.08)] p-4 text-[14px]" role="alert">
                {status.message}{" "}
                <a href={COMPANY.phoneHref} className="inline-flex items-center gap-1 font-semibold text-sky underline-offset-4 hover:underline">
                  <Phone size={14} /> Call {COMPANY.phone}
                </a>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-[12.5px] text-dim">Used only to answer this request.</p>
              <button type="submit" className="btn btn-primary" disabled={status.kind === "sending"}>
                <span>{status.kind === "sending" ? "Sending…" : "See my price"}</span>
                <span className="btn-ico">→</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
