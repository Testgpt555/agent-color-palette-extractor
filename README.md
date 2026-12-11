# Palette Extractor

A static, offline web tool that extracts dominant colors from an image you upload.
Everything runs client-side in the browser: the image never leaves your machine.

## What it does

- Upload or drag-and-drop an image (PNG, JPG, GIF, WebP).
- The image is downscaled to a configurable sample size and its pixels are clustered
  with a weighted k-means pass over quantized color buckets.
- The dominant colors are shown as swatches with hex codes.
- Copy a single hex code, copy all hex codes, or download the palette as JSON or CSS.

## How to run

Open `index.html` directly from the file system in a modern browser. No server, build
step, or network access is required.

## How to test

```
node tests/logic.test.js
```

The test file uses only Node's built-in `assert` and requires `../assets/logic.js`.

Passing output:

```
ok - toHex formats bytes
ok - toHex clamps out of range
ok - hexToRgb parses long and short hex
ok - colorDistance is zero for identical colors
ok - colorDistance computes euclidean distance
ok - quantize groups identical pixels
ok - extractPalette returns requested number of distinct colors
ok - extractPalette handles empty input
ok - extractPalette caps count at 12
ok - paletteToJson produces valid JSON with hex list
ok - paletteToCss emits custom properties
ok - 11 checks passed
```

## Limits

- Colors are approximate: results depend on the sample size and the number of colors
  requested. Very small or very large images may produce slightly different palettes.
- Fully transparent pixels are ignored; semi-transparent pixels are treated as opaque.
- The palette is capped at 12 colors.
- Clipboard access may be blocked by the browser; a fallback copy path is attempted.
- No image editing, no color naming, and no persistence between sessions.
