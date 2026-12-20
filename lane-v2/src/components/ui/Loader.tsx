"use client";
// Pre-loader: dark screen with load progress; fades out once the 3D scene has rendered, then the intro starts.
import { useProgress } from "@react-three/drei";
import { useEffect, useState } from "react";
import gsap from "gsap";
import { runtime, useSite } from "@/lib/store";
import { Logo } from "./Logo";

export function Loader() {
  const { progress } = useProgress();
  const ready = useSite((s) => s.ready);
  const [gone, setGone] = useState(false);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    // never let the displayed value go backwards (drei reports per batch)
    setShown((s) => Math.max(s, Math.round(progress)));
  }, [progress]);

  useEffect(() => {
    if (!ready) return;
    const reduced = useSite.getState().reducedMotion;
    setShown(100);
    if (reduced) {
      runtime.intro = 1;
      useSite.getState().setIntroDone();
    } else {
      gsap.to(runtime, {
        intro: 1,
        duration: 5.4,
        delay: 0.35,
        ease: "none",
        onComplete: () => useSite.getState().setIntroDone(),
      });
    }
    const t = setTimeout(() => setGone(true), 1400);
    return () => clearTimeout(t);
  }, [ready]);

  if (gone) return null;
  return (
    <div
      className="fixed inset-0 z-[80] grid place-items-center bg-page transition-opacity duration-[1200ms]"
      style={{ opacity: ready ? 0 : 1, transitionTimingFunction: "cubic-bezier(.7,0,.3,1)" }}
      aria-hidden={ready}
    >
      <div className="flex w-[min(320px,70vw)] flex-col items-center gap-6">
        <Logo className="h-8 w-auto opacity-90" />
        <div className="h-px w-full overflow-hidden bg-line">
          <div className="h-full bg-cobalt transition-[width] duration-500" style={{ width: `${shown}%` }} />
        </div>
        <div className="flex w-full justify-between">
          <span className="label-dim">Preparing the fleet</span>
          <span className="label num">{String(shown).padStart(3, "0")}%</span>
        </div>
      </div>
    </div>
  );
}
