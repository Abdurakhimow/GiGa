// Company details and site-wide configuration.
// Values taken from the current site (temp.lane.uz) are marked "source: current site".
// Anything not confirmed by the company is marked PLACEHOLDER and must be replaced before launch.

export const COMPANY = {
  name: "Veron Transport LLC",
  shortName: "Veron",
  tagline: "Car Hauling & Transport Services", // source: current site
  phone: "(301) 660-2506", // source: current site
  phoneHref: "tel:+13016602506",
  email: "info@verontransport.com", // source: current site
  address: "Street, City, ST 00000", // PLACEHOLDER (also a placeholder on the current site)
  usdot: "6152286", // source: current site
  mc: "58972492", // source: current site
  fmcsaUrl: "https://safer.fmcsa.dot.gov/CompanySnapshot.aspx",
  coverage: "Lower 48 states", // source: current site
};

/** Links into the existing site (tracking page etc.). Override with NEXT_PUBLIC_MAIN_SITE. */
export const MAIN_SITE = process.env.NEXT_PUBLIC_MAIN_SITE || "https://temp.lane.uz";
export const LINKS = {
  track: `${MAIN_SITE}/track`,
  open: `${MAIN_SITE}/open-car-transport`,
  enclosed: `${MAIN_SITE}/enclosed-auto-transport`,
};

/**
 * Quote endpoint. The current site posts URL-encoded form data to /api/quote (same fields are sent here).
 * When the new site is deployed on the same origin as that API, the default works as-is.
 */
export const QUOTE_ENDPOINT = process.env.NEXT_PUBLIC_QUOTE_ENDPOINT || "/api/quote";

export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";
export const asset = (p: string) => `${BASE_PATH}${p}`;

/** Navigation follows the scroll order of the scenes so the active item always advances forward. */
export const NAV = [
  { id: "fleet", label: "Fleet" },
  { id: "services", label: "Services" },
  { id: "network", label: "Network" },
  { id: "about", label: "About" },
  { id: "technology", label: "Technology" },
  { id: "contact", label: "Contact" },
] as const;

/** Section ids in scroll order; index = scene index used by the 3D director. */
export const SECTIONS = ["hero", "fleet", "services", "network", "about", "technology", "contact"] as const;
export type SectionId = (typeof SECTIONS)[number];
