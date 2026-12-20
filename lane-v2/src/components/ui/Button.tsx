"use client";
// Rectangular text buttons. No icons: the label says what happens.

type Common = { children: React.ReactNode; variant?: "primary" | "ghost"; size?: "md" | "sm"; className?: string };

const cls = (variant: string, size: string, className: string) => `btn btn-${variant} ${size === "sm" ? "btn-sm" : ""} ${className}`;

export function Btn({ children, variant = "primary", size = "md", className = "", ...rest }: Common & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={cls(variant, size, className)} {...rest}>
      {children}
    </button>
  );
}

export function BtnLink({ children, variant = "primary", size = "md", className = "", ...rest }: Common & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a className={cls(variant, size, className)} {...rest}>
      {children}
    </a>
  );
}
