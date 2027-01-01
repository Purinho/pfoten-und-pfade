# Artwork Review Tracker (24/24)

## Status Legend

| Status | Meaning |
| --- | --- |
| `hd-approved` | Final approved HD artwork |
| `hd-unreviewed` | Imported full-res single artwork, pending final review |
| `grid-draft` | Sliced from a `2×2` or `3×3` contact sheet; usable draft |
| `rework-hd` | Flagged for single-image HD replacement |
| `missing` | No image generated yet |

## Summary

- **Total:** `24 / 24` present (`24` `hd-approved`, `0` `hd-unreviewed`, `0` `grid-draft`, `0` `rework-hd`, `0` `missing`)

## Locked Composition Specs

- **Style Prefix (Style B — Malerische Gouache):** `Painterly traditional wildlife gouache illustration, rich earthy brushwork, dappled golden-green forest light, crisp realistic anatomy and silhouette, warm amber rim light, atmospheric Warrior Cats-inspired nature-book mood.`
- **Hard Negative Constraints (all categories):** *Absolutely no text, no letters, no numbers, no logos, no watermarks, no border, no frame, no UI elements.*

| Category | Directory | Aspect Ratio | Safe Zones & Framing | Count |
| --- | --- | --- | --- | --- |
| `herbs` | `public/artworks/herbs/<id>.jpg` | `1:1` square | Centered botanical specimen filling ~65% of the frame, clean soft parchment/moss backdrop, ~15% breathing room on all sides | 6 |
| `predators` | `public/artworks/predators/<id>.jpg` | `4:3` landscape | Centered full-body animal in the middle viewing band, generous edge margin so UI frames never crop ears, paws, or muzzle | 4 |
| `cats` | `public/artworks/cats/<id>.jpg` | `1:1` square | Centered head-and-shoulders cat portrait, eyes in the upper-middle third, generous top/side margin for circular crop (`border-radius: 50%`) | 8 |
| `zones` | `public/artworks/zones/<id>.jpg` | `16:9` landscape | Atmospheric establishing landscape matching tablet `16:10`/`16:9` viewport, clear horizon and focal landmark | 6 |

## Asset List

| ID | Name | Category | Status | Resolution | Notes |
| --- | --- | --- | --- | --- | --- |
| `burdock` | Klettenwurzel | herbs | `hd-approved` | `1024x1024` | Batch 1 · Wald / Waldrand |
| `sorrel` | Ampferblätter | herbs | `hd-approved` | `1024x1024` | Batch 1 · Wiese / Lichtung |
| `horsetail` | Schachtelhalm | herbs | `hd-approved` | `1024x1024` | Batch 1 · Flussufer / Feuchtgebiet |
| `catmint` | Katzenminze | herbs | `hd-approved` | `1024x1024` | Batch 1 · Wiese / nahe Straße |
| `willow_bark` | Weidenrinde | herbs | `hd-approved` | `1024x1024` | Batch 1 · Flussufer / Weidenhain |
| `star_herb` | Sternenkraut | herbs | `hd-approved` | `1024x1024` | Batch 1 · Selten, nach Sommer-Stürmen |
| `fox` | Fuchs | predators | `hd-approved` | `1152x864` | Style-Lock B · 1v1-Duell |
| `badger` | Dachs | predators | `hd-approved` | `1152x864` | Batch 1 · 1v1-Duell |
| `dog` | Hund | predators | `hd-approved` | `1152x864` | Batch 1 · 1v1-Duell |
| `kit_sparring` | Junges · Übungsduell | predators | `hd-approved` | `1152x864` | Batch 1 · Krallenfreies Übungsduell |
| `player_cat` | Spieler-Katze | cats | `hd-approved` | `2048x2048` | Batch 2 (Google Flow) · Clan-Porträt |
| `mentor_silberstreif` | Silberstreif | cats | `hd-approved` | `2048x2048` | Batch 2 (Google Flow) · Mentorkatze |
| `stray_nebelpfote` | Nebelpfote | cats | `hd-approved` | `2048x2048` | Batch 2 (Google Flow) · Streuner / Gefährte |
| `stray_birkenschweif` | Birkenschweif | cats | `hd-approved` | `2048x2048` | Batch 2 (Google Flow) · Streuner / Gefährte |
| `stray_schilfherz` | Schilfherz | cats | `hd-approved` | `2048x2048` | Batch 2 (Google Flow) · Streuner / Gefährte |
| `stray_felskrall` | Felskrall | cats | `hd-approved` | `2048x2048` | Batch 2 (Google Flow) · Streuner / Gefährte |
| `stray_eichenfell` | Eichenfell | cats | `hd-approved` | `2048x2048` | Batch 2 (Google Flow) · Streuner / Gefährte |
| `kit_portrait` | Junges | cats | `hd-approved` | `2048x2048` | Batch 2 (Google Flow) · Nachwuchs / Ausgebildete |
| `camp` | Höhle & Lager | zones | `hd-approved` | `2720x1530` | Batch 3 (Google Flow) · Biom-Ansicht |
| `forest` | Wald | zones | `hd-approved` | `2720x1530` | Batch 3 (Google Flow) · Biom-Ansicht |
| `river` | Fluss | zones | `hd-approved` | `2720x1530` | Batch 3 (Google Flow) · Biom-Ansicht |
| `meadow` | Wiese | zones | `hd-approved` | `2720x1530` | Batch 3 (Google Flow) · Biom-Ansicht |
| `road` | Straße | zones | `hd-approved` | `2720x1530` | Batch 3 (Google Flow) · Biom-Ansicht |
| `border` | Grenzland | zones | `hd-approved` | `2720x1530` | Batch 3 (Google Flow) · Biom-Ansicht |
