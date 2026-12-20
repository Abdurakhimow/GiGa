"use client";
// A scroll scene: a tall section whose content is pinned (sticky) while the 3D camera performs the
// transition underneath. Content is static: the camera move is the motion.
import { useEffect, useRef } from "react";

interface Props {
  id: string;
  /** Section height in viewport heights (scroll length). */
  vh: number;
  label: string;
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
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
  const pin = useRef<HTMLDivElement>(null);
  useTallPin(pin);
  return (
    <section id={id} className={`scene ${className}`} style={{ height: `${vh}vh` }} aria-label={label}>
      <div ref={pin} className="scene-pin">
        <div className={`scene-inner ${innerClassName}`}>{children}</div>
      </div>
    </section>
  );
}
