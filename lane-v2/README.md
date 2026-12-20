# Veron Transport — cinematic 3D site (v2)

Second version of the Veron Transport LLC website (current site: temp.lane.uz). One persistent
real-time WebGL scene runs behind the whole page, and the HTML interface sits on top of it. Scrolling
moves the camera and the world through seven scenes.

| # | Section      | 3D scene |
|---|--------------|----------|
| 01 | Hero        | Night interstate builds in, the open car carrier drives in under a tracking camera. Selecting **Open / Enclosed** runs an overtake: the other truck enters from behind, passes, takes the lane, and the first one drops back. It works in both directions, without a page reload. |
| 02 | Fleet       | Side view, the truck slows to 18 mph, full specification sheet. |
| 03 | Services    | Camera pulls back over a four-truck convoy. Trucks can be selected with a click or from the capability list. |
| 04 | Network     | The highway dissolves into a grid floor and a 3D dot map of the lower 48, with animated lanes between hubs. |
| 05 | About       | Terminal: warehouse with docks, trucks backed in, car storage yard. |
| 06 | Technology  | Top-down tracking view: scan sheet, route chevrons, live telemetry labels. |
| 07 | Contact     | Blue hour behind the truck. "Let's move your business forward." |

## Stack

Next.js 16 (static export), React 19, TypeScript, Three.js with React Three Fiber and Drei,
@react-three/postprocessing, GSAP + ScrollTrigger, Lenis, Zustand and Tailwind CSS 4.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static site in out/
npm start          # serves out/
```

### Environment variables (all optional)

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_QUOTE_ENDPOINT` | `/api/quote` | Where the quote form posts. It sends the same URL-encoded fields as the current site, so on the same origin as that API it works as is. |
| `NEXT_PUBLIC_MAIN_SITE` | `https://temp.lane.uz` | Base URL for the order tracking page and service links. |
| `NEXT_PUBLIC_BASE_PATH` | (empty) | Set when the site is served from a sub-path. |

## Placeholders to replace before launch

Values confirmed by the current site are used as is. Everything else is clearly marked, both in the
code and in the UI (an amber **TBC** tag):

- `src/lib/config.ts` holds the street address (`Street, City, ST 00000`).
- `src/lib/content.ts` has every spec with `src: "placeholder"`: height and width, loading
  configuration, and cargo protection details for both trucks. The "Fleet visibility" technology item
  is a placeholder too.
- The live shipment card, the HUD telemetry ("Unit VT-07"), the terminal and the network lanes are
  illustrative, and the UI labels them that way ("demo", "illustrative").

## 3D assets

The trucks and cars are original, procedurally modelled assets. `scripts/models/*` builds them in
Node and exports them as glTF binaries (Blender-compatible), then compresses them with meshopt and
mesh quantization:

```bash
npm run models     # writes public/models/{open-truck,enclosed-truck,cars}.glb
```

| File | Size | Notes |
|---|---|---|
| `open-truck.glb` | ~250 KB | long-nose tractor and two-level carrier loaded with 7 cars |
| `enclosed-truck.glb` | ~125 KB | high-roof tractor and enclosed trailer with brand panels |
| `cars.glb` | ~77 KB | sedan, SUV and coupe used for traffic and the yard |

Node names are stable (`tractor`, `trailer`, `wheel_*`, and `brand_panel_L/R`), and materials are
assigned by name in `src/components/three/materials.ts`. A model exported from Blender with the same
names can replace these files directly.

## Architecture

- `src/components/three/Experience.tsx` holds the single `<Canvas>`. It is mounted once and never
  re-created, adapts quality through `PerformanceMonitor`, and applies post-processing on medium and
  high quality.
- `Director.tsx` runs first each frame. It damps the scroll position, blends the scene parameters
  (speed, fog, map, terminal and HUD visibility, dawn), moves the treadmill world, and positions the
  trucks (scene slots, overtake, intro).
- `CameraRig.tsx` blends the camera poses of the active scenes (`src/lib/scenes.ts`) and adds the
  intro crane, a hand-held drift and pointer parallax.
- `src/lib/scenes.ts` sets each scene's camera pose (desktop and mobile), its parameters and its
  truck slots.
- The sections (`src/components/sections/*`) are tall scroll blocks with a sticky overlay. Their
  `[data-anim]` elements reveal through ScrollTrigger.

### Performance and accessibility

- The geometry is instanced: lamps, guardrail posts, traffic, yard cars and map dots. Merged meshes
  are used per material. Models are meshopt-compressed and loaded lazily after first paint, and
  shaders are precompiled.
- The device pixel ratio and effects step down automatically when the frame rate drops. Phones get
  fewer yard cars, MSAA instead of the composer, and dedicated camera poses.
- `prefers-reduced-motion`: the intro is skipped, the overtake becomes an instant swap, camera drift
  is off, the camera moves quickly, and text is shown without animation.
- The vehicle selector is a radio group. The quote dialog has a focus trap, closes on Escape and has
  a honeypot field.

In the browser console, `window.__frame` shows the live scene state, and `window.__SCENES` lets you
adjust camera poses on the fly (for example `__SCENES[0].pose.fov = 30`).
