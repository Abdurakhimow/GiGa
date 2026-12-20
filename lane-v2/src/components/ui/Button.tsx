"use client";
import { ArrowUpRight } from "./Icons";

type Common = { children: React.ReactNode; variant?: "primary" | "ghost"; size?: "md" | "sm"; icon?: React.ReactNode; className?: string };

export function Btn({ children, variant = "primary", size = "md", icon, className = "", ...rest }: Common & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={`btn btn-${variant} ${size === "sm" ? "btn-sm" : ""} ${className}`} {...rest}>
      <span>{children}</span>
      <span className="btn-ico">{icon ?? <ArrowUpRight />}</span>
    </button>
  );
}

export function BtnLink({ children, variant = "primary", size = "md", icon, className = "", ...rest }: Common & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a className={`btn btn-${variant} ${size === "sm" ? "btn-sm" : ""} ${className}`} {...rest}>
      <span>{children}</span>
      <span className="btn-ico">{icon ?? <ArrowUpRight />}</span>
    </a>
  );
}
