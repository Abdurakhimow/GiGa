"use client";
// drei <Html> mounts into the R3F event source by default (document.body here), where absolutely
// positioned labels scroll with the page. Mount them into the fixed canvas container instead.
import { useThree } from "@react-three/fiber";
import { useMemo } from "react";

export function useHtmlPortal() {
  const gl = useThree((s) => s.gl);
  return useMemo(() => {
    const host = (gl.domElement.parentElement?.parentElement ?? gl.domElement.parentElement) as HTMLElement;
    return { current: host };
  }, [gl]);
}
