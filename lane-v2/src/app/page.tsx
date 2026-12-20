"use client";
import dynamic from "next/dynamic";
import { ScrollManager } from "@/components/ScrollManager";
import { Nav } from "@/components/ui/Nav";
import { Loader } from "@/components/ui/Loader";
import { ProgressRail } from "@/components/ui/ProgressRail";
import { QuoteModal } from "@/components/ui/QuoteModal";
import { Hero } from "@/components/sections/Hero";
import { Fleet, Services, Network, About, Technology, Contact } from "@/components/sections/Sections";
import { Footer } from "@/components/sections/Footer";

// The WebGL scene is client-only and mounted exactly once.
const Experience = dynamic(() => import("@/components/three/Experience"), { ssr: false });

export default function Page() {
  return (
    <>
      <ScrollManager />
      <div className="fixed inset-0 z-0" aria-hidden="true">
        <Experience />
      </div>
      <div className="frame" aria-hidden="true" />
      <Nav />
      <main className="relative z-10">
        <Hero />
        <Fleet />
        <Services />
        <Network />
        <About />
        <Technology />
        <Contact />
      </main>
      <Footer />
      <ProgressRail />
      <QuoteModal />
      <Loader />
    </>
  );
}
