// Copy and data for the sections. `src: "site"` = taken from the current Veron site,
// `src: "placeholder"` = illustrative value, clearly labelled in the UI, to be confirmed by the company.

export type VehicleId = "open" | "enclosed";
export type Source = "site" | "placeholder";

export interface Spec {
  label: string;
  value: string;
  /** Optional animated number shown before `unit`. */
  count?: number;
  countFrom?: number;
  unit?: string;
  src: Source;
}

export interface Vehicle {
  id: VehicleId;
  name: string;
  code: string;
  category: string;
  summary: string;
  capacity: Spec;
  specs: Spec[];
  capabilities: string[];
}

export const VEHICLES: Record<VehicleId, Vehicle> = {
  open: {
    id: "open",
    name: "Open Truck",
    code: "VT-OC",
    category: "Open car carrier",
    summary: "The usual choice, at a lower price. Most cars ship this way.",
    capacity: { label: "Cargo capacity", value: "7–10 cars", countFrom: 7, count: 10, unit: "cars", src: "site" },
    specs: [
      { label: "Vehicle category", value: "Two-level open carrier", src: "site" },
      { label: "Overall length", value: "75 ft+", count: 75, unit: "ft+", src: "site" },
      { label: "Height / width", value: "13′6″ · 8′6″", src: "placeholder" },
      { label: "Loading configuration", value: "2 decks · hydraulic ramps", src: "placeholder" },
      { label: "Cargo protection", value: "Open air · strapped wheel-lift", src: "placeholder" },
    ],
    capabilities: ["Everyday cars", "SUVs & pickups", "Non-running (winch)", "Multi-car orders"],
  },
  enclosed: {
    id: "enclosed",
    name: "Enclosed Truck",
    code: "VT-EC",
    category: "Enclosed car carrier",
    summary: "Covered, for classic, luxury and low cars. No rain, road grime or stone chips.",
    capacity: { label: "Cargo capacity", value: "Up to 7 cars", count: 7, unit: "cars", src: "site" },
    specs: [
      { label: "Vehicle category", value: "Fully enclosed carrier", src: "site" },
      { label: "Overall length", value: "75 ft+", count: 75, unit: "ft+", src: "site" },
      { label: "Height / width", value: "13′6″ · 8′6″", src: "placeholder" },
      { label: "Loading configuration", value: "Liftgate · soft-tie straps", src: "placeholder" },
      { label: "Cargo protection", value: "Fully covered, weather-sealed", src: "site" },
    ],
    capabilities: ["Classic & show cars", "Luxury & exotic", "Low clearance", "Zero road exposure"],
  },
};

export const HERO = {
  eyebrow: "Car hauling · Lower 48 states",
  title: ["Engineered to move.", "Built to deliver."],
  text: "Advanced transportation solutions for modern global logistics.",
  stats: [
    { value: "48", label: "States served, any ZIP code", src: "site" as Source },
    { value: "7–10", label: "Cars per open truck", src: "site" as Source },
    { value: "2", label: "Transport modes: open & enclosed", src: "site" as Source },
  ],
};

export const CAPABILITIES = [
  { title: "Everyday cars", text: "Sedans, crossovers and family cars on open carriers.", mode: "open" as VehicleId },
  { title: "SUVs & pickups", text: "Larger vehicles take more room and weight — priced accordingly.", mode: "open" as VehicleId },
  { title: "Classic & show cars", text: "It shouldn’t collect miles, rain or stone chips on the way.", mode: "enclosed" as VehicleId },
  { title: "Luxury & low cars", text: "Covered transport with liftgate loading for low clearance.", mode: "enclosed" as VehicleId },
  { title: "Non-running vehicles", text: "A car that doesn’t run is winched onto the trailer.", mode: "open" as VehicleId },
  { title: "Multi-car moves", text: "Dealers, relocations and online purchases — several cars, one booking.", mode: "open" as VehicleId },
];

/** Hubs on the dot map (SVG coordinates of /data/us-dots.json, 1000×640). Illustrative lanes only. */
export const HUBS = [
  { id: "sea", name: "Seattle", x: 88, y: 48 },
  { id: "sf", name: "San Francisco", x: 30, y: 262 },
  { id: "la", name: "Los Angeles", x: 86, y: 392 },
  { id: "phx", name: "Phoenix", x: 196, y: 412 },
  { id: "den", name: "Denver", x: 348, y: 280 },
  { id: "dal", name: "Dallas", x: 516, y: 462 },
  { id: "hou", name: "Houston", x: 542, y: 522 },
  { id: "chi", name: "Chicago", x: 642, y: 212 },
  { id: "atl", name: "Atlanta", x: 752, y: 414 },
  { id: "mia", name: "Miami", x: 848, y: 588 },
  { id: "dc", name: "Washington", x: 858, y: 258 },
  { id: "nyc", name: "New York", x: 912, y: 196 },
] as const;

export const ROUTES: [string, string][] = [
  ["la", "dal"],
  ["dal", "atl"],
  ["atl", "nyc"],
  ["sea", "den"],
  ["den", "chi"],
  ["chi", "nyc"],
  ["sf", "den"],
  ["phx", "dal"],
  ["hou", "atl"],
  ["mia", "atl"],
  ["chi", "dc"],
  ["la", "phx"],
  ["dal", "chi"],
];

export const NETWORK = {
  stats: [
    { value: "48", unit: "states", label: "Big city or small town", src: "site" as Source },
    { value: "1–3", unit: "days", label: "Trips under 500 miles, on the road", src: "site" as Source },
    { value: "7–10", unit: "days", label: "Coast to coast, usually", src: "site" as Source },
  ],
};

export const PROCESS = [
  { n: "01", title: "Send the details", text: "Pickup, delivery, the vehicle and whether it runs." },
  { n: "02", title: "Get a price", text: "We call or email you with a price and a pickup date." },
  { n: "03", title: "We pick up", text: "You and the driver note the car’s condition, then it’s loaded." },
  { n: "04", title: "Delivered", text: "Check the car against the pickup notes and sign for it." },
];

export const TECH = [
  { k: "Tracking", title: "Order-number tracking", text: "Every booking gets an order number. Enter it on the tracking page to see where your car is.", src: "site" as Source },
  { k: "Dispatch", title: "Route & pickup dispatch", text: "Pickup dates are confirmed by phone or email, matched to the trucks available on your lane.", src: "site" as Source },
  { k: "Condition", title: "Documented condition", text: "The car’s condition is noted with the driver at pickup and checked against it on delivery.", src: "site" as Source },
  { k: "Fleet", title: "Fleet visibility", text: "Live position, status and ETA for every truck on the road.", src: "placeholder" as Source },
];

export const FAQ = [
  { q: "How long does it take?", a: "Trips under 500 miles usually take 1 to 3 days on the road. Coast to coast is usually 7 to 10 days. Weather, traffic and the other cars on the truck all play a part." },
  { q: "Do I have to be there?", a: "You, or an adult you trust, should be at pickup and at delivery to look over the car with the driver and sign." },
  { q: "Will the truck come to my door?", a: "As close as it can safely get. A full-size car hauler is 75 feet or longer, so on a narrow street the driver may ask to meet at a parking lot nearby." },
  { q: "My car doesn’t run. Can you still move it?", a: "Yes — tell us when you ask for a quote. The truck needs a winch, so we have to know before we give you a price." },
  { q: "How can I check your company?", a: "Look us up by USDOT number in the government’s FMCSA company search. It shows whether a company is allowed to operate." },
];
