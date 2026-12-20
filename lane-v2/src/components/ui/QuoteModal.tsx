"use client";
// Request-a-quote dialog. Sends the same URL-encoded fields as the current site's form
// (pickup, delivery, date, transport, vehicles[JSON], name, phone, email, website honeypot) to QUOTE_ENDPOINT.
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useSite } from "@/lib/store";
import { COMPANY, QUOTE_ENDPOINT } from "@/lib/config";
import type { VehicleId } from "@/lib/content";
import { Btn } from "./Button";
import { Close } from "./Icons";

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
      gsap.fromTo(panel.current, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: "power3.out" });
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
        estimate: est ? `${est.from} to ${est.to}, about ${Number(est.miles).toLocaleString("en-US")} miles${est.days ? `, usually ${est.days} days` : ""}` : undefined,
      });
    } catch (err) {
      setStatus({
        kind: "error",
        message: err instanceof TypeError ? "No connection to the quote service." : (err as Error).message,
      });
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-[rgb(11_22_38/0.5)] p-3 sm:items-center" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby="quote-title" className="relative max-h-[92svh] w-full max-w-[640px] overflow-y-auto rounded-[4px] bg-paper p-6 text-ink sm:p-9" data-lenis-prevent>
        <button type="button" onClick={close} className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-[3px] text-mut hover:bg-page hover:text-ink" aria-label="Close">
          <Close />
        </button>

        {status.kind === "done" ? (
          <div className="flex flex-col gap-4 py-4">
            <h2 id="quote-title" className="h-card text-[30px]">
              Request received
            </h2>
            {status.estimate && <p className="meta !text-[15px] text-ink">{status.estimate}</p>}
            <p className="text-mut">Thanks. We’ll get back to you with a price, or with a question if we need more detail.</p>
            <div>
              <Btn onClick={close}>Done</Btn>
            </div>
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
            <div className="pr-10">
              <h2 id="quote-title" className="h-card text-[30px] sm:text-[34px]">
                Request a quote
              </h2>
              <p className="mt-2 text-[15px] text-mut">Tell us the route and the vehicle. We reply with a price and a pickup date.</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="text-[13.5px] font-semibold">From</span>
                <input ref={first} name="pickup" className="field" placeholder="City or ZIP" autoComplete="off" maxLength={120} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-[13.5px] font-semibold">To</span>
                <input name="delivery" className="field" placeholder="City or ZIP" autoComplete="off" maxLength={120} />
              </label>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[13.5px] font-semibold">Transport</span>
              <div className="seg">
                <button type="button" aria-pressed={transport === "open"} onClick={() => setTransport("open")}>
                  Open
                </button>
                <button type="button" aria-pressed={transport === "enclosed"} onClick={() => setTransport("enclosed")}>
                  Enclosed
                </button>
              </div>
              <p className="text-[13px] text-mut">{transport === "open" ? "Most cars ship this way. The lower price." : "Covered, for classic, luxury and low cars. Higher price."}</p>
            </div>

            <div className="grid grid-cols-[90px_1fr_1fr] gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-[13.5px] font-semibold">Year</span>
                <input name="year" className="field meta !text-[15px]" inputMode="numeric" maxLength={4} placeholder="2021" />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-[13.5px] font-semibold">Make</span>
                <input name="make" className="field" placeholder="Toyota" maxLength={40} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-[13.5px] font-semibold">Model</span>
                <input name="model" className="field" placeholder="Camry" maxLength={60} />
              </label>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[13.5px] font-semibold">Does it run?</span>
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
              <label className="flex flex-col gap-1.5">
                <span className="text-[13.5px] font-semibold">Full name</span>
                <input name="name" className="field" autoComplete="name" maxLength={80} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-[13.5px] font-semibold">Phone</span>
                <input name="phone" className="field" type="tel" autoComplete="tel" maxLength={20} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-[13.5px] font-semibold">
                  Email <span className="font-normal text-mut">(optional)</span>
                </span>
                <input name="email" className="field" type="email" autoComplete="email" maxLength={120} />
              </label>
            </div>
            <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

            {status.kind === "error" && (
              <p className="rounded-[3px] border border-danger/40 bg-danger/[0.06] px-4 py-3 text-[14px] text-danger" role="alert">
                {status.message}{" "}
                <a href={COMPANY.phoneHref} className="font-semibold underline underline-offset-4">
                  Call {COMPANY.phone}
                </a>
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
              <p className="text-[13px] text-mut">Used only to answer this request.</p>
              <button type="submit" className="btn btn-primary" disabled={status.kind === "sending"}>
                {status.kind === "sending" ? "Sending…" : "See my price"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
