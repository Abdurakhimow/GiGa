"use client";
// A scroll scene: a tall section whose content is pinned (sticky) while the 3D camera performs the
// transition. Elements marked [data-anim] reveal with a staggered rise when the scene becomes active.
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useSite } from "@/lib/store";

gsap.registerPlugin(ScrollTrigger);

interface Props {
  id: string;
  /** Section height in viewport heights (scroll length). */
  vh: number;
  label: string;
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
}

export function useReveal(ref: React.RefObject<HTMLElement | null>, opts: { start?: string; end?: string } = {}) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (useSite.getState().reducedMotion) {
      gsap.set(el.querySelectorAll("[data-anim]"), { opacity: 1 });
      return;
    }
    const ctx = gsap.context(() => {
      const items = el.querySelectorAll("[data-anim]");
      const tl = gsap.timeline({ paused: true });
      tl.fromTo(
        items,
        { y: 34, opacity: 0, filter: "blur(8px)" },
        { y: 0, opacity: 1, filter: "blur(0px)", duration: 1.1, stagger: 0.07, ease: "expo.out" },
      );
      ScrollTrigger.create({
        trigger: el,
        start: opts.start ?? "top 12%",
        end: opts.end ?? "bottom 85%",
        onEnter: () => tl.timeScale(1).play(),
        onEnterBack: () => tl.timeScale(1).play(),
        onLeave: () => tl.timeScale(2.2).reverse(),
        onLeaveBack: () => tl.timeScale(2.2).reverse(),
      });
    }, el);
    return () => ctx.revert();
  }, [ref, opts.start, opts.end]);
}

/** Content taller than the viewport (small screens) scrolls until its end shows, then pins there. */
export function useTallPin(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const pin = ref.current;
    if (!pin) return;
    const update = () => {
      const over = pin.offsetHeight - window.innerHeight;
      pin.style.top = over > 1 ? `${-over}px` : "0px";
    };
    const ro = new ResizeObserver(update);
    ro.observe(pin);
    window.addEventListener("resize", update);
    update();
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [ref]);
}

export function Scene({ id, vh, label, children, className = "", innerClassName = "" }: Props) {
  const ref = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  useReveal(ref);
  useTallPin(pin);
  return (
    <section id={id} ref={ref} className={`scene ${className}`} style={{ height: `${vh}vh` }} aria-label={label}>
      <div ref={pin} className="scene-pin">
        <div className={`scene-inner ${innerClassName}`}>{children}</div>
      </div>
    </section>
  );
}

/** Numbered badge + eyebrow used at the top of each scene. */
export function SceneHead({ n, eyebrow }: { n: string; eyebrow: string }) {
  return (
    <div className="mb-6 flex items-center gap-4" data-anim>
      <span className="badge">{n}</span>
      <span className="label">{eyebrow}</span>
    </div>
  );
}
