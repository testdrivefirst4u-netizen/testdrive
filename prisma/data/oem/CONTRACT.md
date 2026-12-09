# OEM data extraction contract

Goal: for every vehicle listed in `manifest.json`, collect images, colour variants, variants (trims) and
specifications **from the manufacturer's official Indian website** (e.g. hyundai.com/in, marutisuzuki.com,
cars.tatamotors.com, bmw.in), and write one file per brand: `prisma/data/oem/<brand-slug>.json`.

Extraction only: never write to the database, never touch files outside `prisma/data/oem/`.

## Hard rules

1. **Never invent data.** Every value must come from the official site (page HTML, embedded JSON such as
   `__NEXT_DATA__`, the site's own JSON/XHR endpoints, or its official brochure/spec PDF). If a value isn't
   found, omit it. A model with nothing found gets `"found": false` and a `notes` reason.
2. **Match to our slug.** Each output vehicle uses the `slug` from manifest.json. If the OEM no longer sells
   a model in India, set `found: false`, `notes: "not listed on OEM India site"`.
3. **Images must be real, direct image URLs** (absolute https, OEM domain or OEM CDN) that return an image
   content-type. Verify each with `curl -sIL -A "<browser UA>"` (or a ranged GET) before keeping it.
   Prefer the largest resolution offered. Skip logos, icons, banners with offer text, 360° sprite sheets,
   and people-focused lifestyle shots. Max 12 gallery images per vehicle; ideally first = 3/4 front exterior.
4. **Record provenance:** `sourceUrl` per vehicle (the model page), and `sourcePage` per image.
5. Prices: ex-showroom in **rupees as a number** (₹7.94 Lakh → 794000). If the site shows only a city
   on-road price or none, omit `priceExShowroom`.
6. Be polite: browser User-Agent, ~1 request/second, no parallel hammering. If a site blocks you (403,
   captcha, Akamai), try its JSON endpoints / sitemap / brochure PDFs; if still blocked, write the vehicles
   with `found: false, notes: "blocked: <detail>"` rather than guessing.

## Output shape (`<brand-slug>.json`)

```json
{
  "brand": "hyundai",
  "oemSite": "https://www.hyundai.com/in/en",
  "scrapedAt": "2026-12-08",
  "vehicles": [
    {
      "slug": "hyundai-creta",
      "found": true,
      "sourceUrl": "https://www.hyundai.com/in/en/find-a-car/creta/highlights",
      "notes": "",
      "images": [
        { "url": "https://…/creta-exterior-front.jpg", "type": "exterior", "alt": "Hyundai Creta front three-quarter view", "sourcePage": "https://…" }
      ],
      "colours": [
        { "name": "Abyss Black Pearl", "hex": "#0B0B0F", "imageUrl": "https://…/creta-abyss-black.png" }
      ],
      "variants": [
        { "name": "SX(O) 1.5 Turbo DCT", "priceExShowroom": 2005000, "fuelType": "Petrol", "transmission": "Automatic (DCT)",
          "engine": "1482 cc", "power": "160 PS", "torque": "253 Nm", "mileage": "18.4 kmpl", "range": null }
      ],
      "specs": {
        "Performance": { "Engine Displacement": "1482 cc", "Max Power": "160 PS @ 5500 rpm" },
        "Dimensions":  { "Length": "4330 mm" }
      }
    }
  ]
}
```

- `images[].type`: `"exterior"` | `"interior"` | `"gallery"` (unknown).
- `colours[].hex`: from swatch CSS/JSON if present, else omit. `imageUrl`: the car shown in that colour, if available.
- `variants`: one entry per trim/powertrain the OEM lists. Strings keep their units.

## Spec keys — use exactly these group and item names (omit what you can't find)

- **Performance**: Engine Displacement, Max Power, Max Torque, Transmission, Fuel Type, Mileage, Top Speed, Drivetrain, Emission Standard
- **Battery & Range** (EVs only): Battery Capacity, Claimed Range, DC Fast Charging Time, AC Charging Time, Motor Power, Motor Torque
- **Dimensions**: Length, Width, Height, Wheelbase, Ground Clearance, Boot Space, Fuel Tank Capacity, Kerb Weight, Seating Capacity, Tyre Size, Seat Height
- **Safety**: Airbags, ABS, Electronic Stability Control, NCAP Rating, ADAS, Rear Camera, ISOFIX, Traction Control
- **Comfort & Convenience**: Sunroof, Climate Control, Ventilated Seats, Cruise Control, Keyless Entry, Push Button Start, Power Seats
- **Infotainment**: Touchscreen Size, Apple CarPlay / Android Auto, Speakers, Connected Car Tech, Instrument Cluster, Navigation

For two-wheelers and commercial vehicles use the same keys where they apply (e.g. Seat Height, ABS, Payload can go in
Dimensions as "Payload Capacity" — this is the one allowed extra key; also "Gross Vehicle Weight").

## When done

Validate your file parses (`node -e "JSON.parse(require('fs').readFileSync('<file>','utf8'))"`), then report per
brand: vehicles found / total, images, colours, variants, spec values, and any blocked sites.
