# Google-Flow-Prompts — Fehlende Artworks (14/24, Style B)

Alle Prompts verwenden den festgesetzten **Style B (Malerische Gouache)** aus [artworks-status.md](./artworks-status.md) und die verbindlichen Negativ-Regeln (kein Text, keine Buchstaben, keine Zahlen, keine Rahmen/UI).

## Ablauf

1. In **Google Flow** das jeweilige **Seitenverhältnis** einstellen (`1:1` für Batch 2, `16:9` für Batch 3).
2. Jeden Prompt einzeln generieren und nummeriert herunterladen:
   - **Batch 2 (Katzen-Porträts):** `staging/batch2/1.png` bis `staging/batch2/8.png` (oder `.jpg` — Endung beim Import ggf. anpassen).
   - **Batch 3 (Biom-Ansichten):** `staging/batch3/1.png` bis `staging/batch3/6.png`.
3. Danach Bescheid geben (oder die PowerShell-Befehle unten selbst ausführen), damit wir alles nach `public/artworks/` importieren, in [artworks.ts](../src/data/artworks.ts) freischalten und mit `npm test` + `npm run build` prüfen.

---

### Batch 2 — Katzen-Porträts (`1:1` Square)

**Zielordner:** `public/artworks/cats/` · **Downloads:** `staging/batch2/1.png` – `8.png`

1. **`player_cat` — Spieler-Katze**
   > Painterly traditional wildlife gouache illustration, rich earthy brushwork, dappled golden-green forest light, crisp realistic anatomy and silhouette, warm amber rim light, atmospheric Warrior Cats-inspired nature-book mood. A warm cinnamon-ginger tabby woodland cat with a soft cream chest, alert golden-green eyes, and a calm determined expression, subtle dappled mossy forest backdrop. 1:1 square head-and-shoulders portrait, cat centered with eyes in the upper-middle third and generous top and side margin for circular portrait cropping, full-bleed atmospheric natural woodland backdrop. Absolutely no text, no letters, no numbers, no logos, no watermarks, no border, no frame, no UI elements.

2. **`mentor_silberstreif` — Silberstreif (Mentorkatze)**
   > Painterly traditional wildlife gouache illustration, rich earthy brushwork, dappled golden-green forest light, crisp realistic anatomy and silhouette, warm amber rim light, atmospheric Warrior Cats-inspired nature-book mood. A wise silver-grey striped tabby elder cat with pale whiskers, serene amber eyes, and quiet dignity, soft sunlit oak woodland backdrop. 1:1 square head-and-shoulders portrait, cat centered with eyes in the upper-middle third and generous top and side margin for circular portrait cropping, full-bleed atmospheric natural woodland backdrop. Absolutely no text, no letters, no numbers, no logos, no watermarks, no border, no frame, no UI elements.

3. **`stray_nebelpfote` — Nebelpfote**
   > Painterly traditional wildlife gouache illustration, rich earthy brushwork, dappled golden-green forest light, crisp realistic anatomy and silhouette, warm amber rim light, atmospheric Warrior Cats-inspired nature-book mood. A slender misty blue-grey woodland cat with soft pale paws and watchful pale-green eyes, misty morning forest edge backdrop. 1:1 square head-and-shoulders portrait, cat centered with eyes in the upper-middle third and generous top and side margin for circular portrait cropping, full-bleed atmospheric natural woodland backdrop. Absolutely no text, no letters, no numbers, no logos, no watermarks, no border, no frame, no UI elements.

4. **`stray_birkenschweif` — Birkenschweif**
   > Painterly traditional wildlife gouache illustration, rich earthy brushwork, dappled golden-green forest light, crisp realistic anatomy and silhouette, warm amber rim light, atmospheric Warrior Cats-inspired nature-book mood. A warm birch-cream and pale sandy tabby woodland cat with soft ear tufts and gentle hazel eyes, sunlit woodland meadow backdrop. 1:1 square head-and-shoulders portrait, cat centered with eyes in the upper-middle third and generous top and side margin for circular portrait cropping, full-bleed atmospheric natural woodland backdrop. Absolutely no text, no letters, no numbers, no logos, no watermarks, no border, no frame, no UI elements.

5. **`stray_schilfherz` — Schilfherz**
   > Painterly traditional wildlife gouache illustration, rich earthy brushwork, dappled golden-green forest light, crisp realistic anatomy and silhouette, warm amber rim light, atmospheric Warrior Cats-inspired nature-book mood. A warm reed-brown tawny shorthair woodland cat with steady amber eyes, misty riverbank reeds and dappled water light in the background. 1:1 square head-and-shoulders portrait, cat centered with eyes in the upper-middle third and generous top and side margin for circular portrait cropping, full-bleed atmospheric natural woodland backdrop. Absolutely no text, no letters, no numbers, no logos, no watermarks, no border, no frame, no UI elements.

6. **`stray_felskrall` — Felskrall**
   > Painterly traditional wildlife gouache illustration, rich earthy brushwork, dappled golden-green forest light, crisp realistic anatomy and silhouette, warm amber rim light, atmospheric Warrior Cats-inspired nature-book mood. A sturdy dark slate-grey charcoal woodland cat with a broad muzzle and fierce golden eyes, rocky misty forest ridge backdrop. 1:1 square head-and-shoulders portrait, cat centered with eyes in the upper-middle third and generous top and side margin for circular portrait cropping, full-bleed atmospheric natural woodland backdrop. Absolutely no text, no letters, no numbers, no logos, no watermarks, no border, no frame, no UI elements.

7. **`stray_eichenfell` — Eichenfell**
   > Painterly traditional wildlife gouache illustration, rich earthy brushwork, dappled golden-green forest light, crisp realistic anatomy and silhouette, warm amber rim light, atmospheric Warrior Cats-inspired nature-book mood. A rich chestnut oak-brown tabby woodland cat with thick woodland fur and warm amber eyes, ancient oak forest backdrop. 1:1 square head-and-shoulders portrait, cat centered with eyes in the upper-middle third and generous top and side margin for circular portrait cropping, full-bleed atmospheric natural woodland backdrop. Absolutely no text, no letters, no numbers, no logos, no watermarks, no border, no frame, no UI elements.

8. **`kit_portrait` — Junges**
   > Painterly traditional wildlife gouache illustration, rich earthy brushwork, dappled golden-green forest light, crisp realistic anatomy and silhouette, warm amber rim light, atmospheric Warrior Cats-inspired nature-book mood. A curious fluffy young mottled-tabby forest kitten with wide bright green eyes and soft rounded ears, warm sunlit camp moss and fern backdrop. 1:1 square head-and-shoulders portrait, cat centered with eyes in the upper-middle third and generous top and side margin for circular portrait cropping, full-bleed atmospheric natural woodland backdrop. Absolutely no text, no letters, no numbers, no logos, no watermarks, no border, no frame, no UI elements.

**Import-Befehl (PowerShell):**
```powershell
& "<skill-dir>/scripts/import-artworks.ps1" `
  -InputPaths @(
    "staging/batch2/1.png",
    "staging/batch2/2.png",
    "staging/batch2/3.png",
    "staging/batch2/4.png",
    "staging/batch2/5.png",
    "staging/batch2/6.png",
    "staging/batch2/7.png",
    "staging/batch2/8.png"
  ) `
  -Ids @(
    "player_cat",
    "mentor_silberstreif",
    "stray_nebelpfote",
    "stray_birkenschweif",
    "stray_schilfherz",
    "stray_felskrall",
    "stray_eichenfell",
    "kit_portrait"
  ) `
  -OutDir "public/artworks/cats" `
  -Quality 90 -MinWidth 800 -MinHeight 800
```

---

### Batch 3 — Biom-Ansichten (`16:9` Landscape)

**Zielordner:** `public/artworks/zones/` · **Downloads:** `staging/batch3/1.png` – `6.png`

1. **`camp` — Höhle & Lager**
   > Painterly traditional wildlife gouache illustration, rich earthy brushwork, dappled golden-green forest light, crisp realistic anatomy and silhouette, warm amber rim light, atmospheric Warrior Cats-inspired nature-book mood. A sheltered mossy stone cave entrance nestled beneath ancient oak roots, cozy green moss nests and a wooden clearing inside a protective woodland hollow, warm golden morning light filtering through overhanging branches. Wide 16:9 landscape establishing view with clear horizon, natural depth, and uncluttered center-bottom space for subtle UI overlay, full-bleed. Absolutely no text, no letters, no numbers, no logos, no watermarks, no border, no frame, no UI elements.

2. **`forest` — Wald**
   > Painterly traditional wildlife gouache illustration, rich earthy brushwork, dappled golden-green forest light, crisp realistic anatomy and silhouette, warm amber rim light, atmospheric Warrior Cats-inspired nature-book mood. A deep European deciduous oak and beech forest with fern-lined mossy hunting trails, fallen moss-covered logs, and sunbeams filtering through the dense green canopy. Wide 16:9 landscape establishing view with clear horizon, natural depth, and uncluttered center-bottom space for subtle UI overlay, full-bleed. Absolutely no text, no letters, no numbers, no logos, no watermarks, no border, no frame, no UI elements.

3. **`river` — Fluss**
   > Painterly traditional wildlife gouache illustration, rich earthy brushwork, dappled golden-green forest light, crisp realistic anatomy and silhouette, warm amber rim light, atmospheric Warrior Cats-inspired nature-book mood. A clear winding woodland river flowing over smooth wet pebbles, bordered by graceful weeping willows, green reeds, and mossy stone banks in warm golden light. Wide 16:9 landscape establishing view with clear horizon, natural depth, and uncluttered center-bottom space for subtle UI overlay, full-bleed. Absolutely no text, no letters, no numbers, no logos, no watermarks, no border, no frame, no UI elements.

4. **`meadow` — Wiese**
   > Painterly traditional wildlife gouache illustration, rich earthy brushwork, dappled golden-green forest light, crisp realistic anatomy and silhouette, warm amber rim light, atmospheric Warrior Cats-inspired nature-book mood. An open sunlit wildflower and sorrel forest clearing surrounded by tall grass, clover, and distant oak trees under a soft warm sky. Wide 16:9 landscape establishing view with clear horizon, natural depth, and uncluttered center-bottom space for subtle UI overlay, full-bleed. Absolutely no text, no letters, no numbers, no logos, no watermarks, no border, no frame, no UI elements.

5. **`road` — Straße**
   > Painterly traditional wildlife gouache illustration, rich earthy brushwork, dappled golden-green forest light, crisp realistic anatomy and silhouette, warm amber rim light, atmospheric Warrior Cats-inspired nature-book mood. A quiet rural asphalt road cutting through a misty pine and oak forest, lined with damp gravel shoulders, tall roadside grass, and a narrow grassy median strip. Wide 16:9 landscape establishing view with clear horizon, natural depth, and uncluttered center-bottom space for subtle UI overlay, full-bleed. Absolutely no text, no letters, no numbers, no logos, no watermarks, no border, no frame, no UI elements.

6. **`border` — Grenzland**
   > Painterly traditional wildlife gouache illustration, rich earthy brushwork, dappled golden-green forest light, crisp realistic anatomy and silhouette, warm amber rim light, atmospheric Warrior Cats-inspired nature-book mood. A rugged rocky woodland ridge overlooking misty treetops, windswept pines, mossy boulders, and weathered wooden territory boundary stakes. Wide 16:9 landscape establishing view with clear horizon, natural depth, and uncluttered center-bottom space for subtle UI overlay, full-bleed. Absolutely no text, no letters, no numbers, no logos, no watermarks, no border, no frame, no UI elements.

**Import-Befehl (PowerShell):**
```powershell
& "<skill-dir>/scripts/import-artworks.ps1" `
  -InputPaths @(
    "staging/batch3/1.png",
    "staging/batch3/2.png",
    "staging/batch3/3.png",
    "staging/batch3/4.png",
    "staging/batch3/5.png",
    "staging/batch3/6.png"
  ) `
  -Ids @(
    "camp",
    "forest",
    "river",
    "meadow",
    "road",
    "border"
  ) `
  -OutDir "public/artworks/zones" `
  -Quality 90 -MinWidth 1000 -MinHeight 560
```
