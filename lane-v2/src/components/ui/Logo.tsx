import { asset, COMPANY } from "@/lib/config";

/** Veron wordmark from the company's current site: navy on light backgrounds, white on dark ones. */
export function Logo({ className = "h-7 w-auto", tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  const src = tone === "light" ? "/brand/veron-logo.svg" : "/brand/veron-logo-dark.svg";
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={asset(src)} alt={COMPANY.name} className={className} width={1545} height={300} />;
}
