# PraxBen quote posts

One folder per post. Copy an existing folder, change three things, build.

1. `cp -r quotes/burke-free-will quotes/<new-slug>`
2. Replace `photo.jpg` with the new picture (any size; it gets turned black and white).
3. Edit `quote.json`:

```json
{
  "quote": "Short quote here. Wrap the punch line in **double stars** for the white highlight.",
  "author": "Who Said It",
  "source": "*Book Title*, 1790",
  "image": "photo.jpg"
}
```

4. `node quotes/build.mjs quotes/<new-slug>` → `quotes/<new-slug>/quote.png` (1080×1350)

Optional fields: `position` (which part of the photo to keep in frame, e.g. `"center 15%"`),
`zoom` (e.g. `1.15`), `brightness` (default `0.85`), `contrast` (default `1.12`),
`fade` (where the dark fade starts, default `"48%"`), `textTop` (how high the quote may reach, default `"38%"`),
`fontSize` (starting size; long quotes shrink automatically), `handle` (default `@Prax.Ben`).
`*single stars*` give italics (use them for book titles in `source`).
