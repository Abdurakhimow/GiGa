import { asset, COMPANY } from "@/lib/config";

/** Veron wordmark (white + cobalt swoosh), from the company's current site. */
export function Logo({ className = "h-7 w-auto" }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={asset("/brand/veron-logo.svg")} alt={COMPANY.name} className={className} width={1545} height={300} />;
}
