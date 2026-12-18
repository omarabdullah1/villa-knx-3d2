# UPTOWN CAIRO VILLA PROJECT

> **Powered by IGNOVA Systems Integration** · [ignovasystem.com](https://www.ignovasystem.com)

An interactive, client-facing 3D walkthrough of the **Uptown Cairo Villa (Street of Dreams V 263)** — a two-storey luxury residence with a fully simulated **KNX smart-home system** and **Alexa voice control**.

Built from the architectural plans (`UPTOWN VILLA-PLANS-08-DEC.pdf`) and the 78-page interior design presentation (`Uptown Cairo - 3D Design.pdf`).

## Highlights

- **Plan-accurate architecture** — ground and first floor walls, partitions, doors, windows, terraces, U-shaped staircase and panoramic glass elevator placed to match the technical drawings.
- **Room-by-room interiors** — Living 01, Living 02, Dining, Kitchen & Breakfast, Foyer & Main Entrance, Guest Suite, Guest Bathroom, Service & Staff Wing, Alessandro's Suite, Family Living, Master Suite, Rossella's Suite, Rebecca's Suite, plus the north swimming pool, outdoor cinema and garage.
- **Live KNX automation** — dimmable lighting, cove LEDs, motorized curtains, HVAC + rotary dials, wall touch panels, PIR presence sensors, gas/water leak alert, smart door locks and Face ID terminals.
- **Alexa voice commands** — per-room natural-language commands and global scenes (Welcome, Showcase, Morning, Cinema, Dinner, Away, Night).
- **Interactive camera** — Walk Inside (first-person) with keyboard/touch controls, and 3D Cutaway orbit view with floor filters (All / Ground / First).
- **IGNOVA VA identity** — IGNO VA green/white/charcoal palette, logo, favicon and branded HUD.

## Getting Started

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm run lint     # TypeScript check (tsc --noEmit)
```

## Project Structure

```
src/
  App.tsx                    # App state, KNX scene/room logic, Alexa handler
  data/villaLayout.ts        # Room bounds, KNX initial state, scenes, voice commands
  types/knx.ts               # Shared TypeScript types
  three/
    VillaSceneManager.ts     # Three.js renderer, controls, lighting, raycasting
    villaBuilder.ts          # Plan-accurate procedural villa architecture + fit-out
    furniture.ts             # Furniture & KNX device builders + materials
    textures.ts              # Procedural textures (marble, oak, fabrics, screens)
  components/KnxHud.tsx      # IGNOVA-branded heads-up display
public/
  ignova-logo.svg            # IGNO VA Systems Integration logo
  favicon.svg                # IGNO VA favicon
```

## Design & Architecture References

- `UPTOWN VILLA-PLANS-08-DEC.pdf` — as-built, demolition, add-built, architecture and furniture layouts (Ground + 1st floor).
- `Uptown Cairo - 3D Design.pdf` — interior design concept renders and room-by-room material palettes (Hossam Saad Designs).

## Credits

- Architecture & interior design: **Hossam Saad Designs (HSD)**
- Smart systems integration & interactive experience: **IGNOVA Systems Integration**
