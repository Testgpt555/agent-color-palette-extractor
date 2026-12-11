(function (root) {
  "use strict";

  function clampByte(v) {
    if (v < 0) return 0;
    if (v > 255) return 255;
    return Math.round(v);
  }

  function toHex(r, g, b) {
    var rr = clampByte(r).toString(16).padStart(2, "0");
    var gg = clampByte(g).toString(16).padStart(2, "0");
    var bb = clampByte(b).toString(16).padStart(2, "0");
    return "#" + rr + gg + bb;
  }

  function hexToRgb(hex) {
    var h = String(hex).replace(/^#/, "");
    if (h.length === 3) {
      h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    }
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16)
    };
  }

  function colorDistance(a, b) {
    var dr = a.r - b.r;
    var dg = a.g - b.g;
    var db = a.b - b.b;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  }

  // pixels: array of {r,g,b} (alpha already handled by caller)
  function quantize(pixels, buckets) {
    var map = {};
    for (var i = 0; i < pixels.length; i++) {
      var p = pixels[i];
      var key = (p.r >> 4) + "," + (p.g >> 4) + "," + (p.b >> 4);
      var entry = map[key];
      if (!entry) {
        entry = { r: 0, g: 0, b: 0, count: 0 };
        map[key] = entry;
      }
      entry.r += p.r;
      entry.g += p.g;
      entry.b += p.b;
      entry.count += 1;
    }
    var out = [];
    for (var k in map) {
      if (!Object.prototype.hasOwnProperty.call(map, k)) continue;
      var e = map[k];
      out.push({
        r: e.r / e.count,
        g: e.g / e.count,
        b: e.b / e.count,
        count: e.count
      });
    }
    out.sort(function (a, b) { return b.count - a.count; });
    if (buckets && out.length > buckets) out = out.slice(0, buckets);
    return out;
  }

  // Simple k-means over quantized buckets, weighted by count.
  function kmeans(buckets, k, iterations) {
    if (!buckets.length) return [];
    var iters = iterations || 8;
    var n = Math.min(k, buckets.length);
    var centroids = [];
    for (var i = 0; i < n; i++) {
      var src = buckets[Math.floor((i * buckets.length) / n)];
      centroids.push({ r: src.r, g: src.g, b: src.b });
    }

    var assignments = new Array(buckets.length).fill(0);

    for (var iter = 0; iter < iters; iter++) {
      var changed = false;
      for (var bi = 0; bi < buckets.length; bi++) {
        var best = 0;
        var bestDist = Infinity;
        for (var ci = 0; ci < centroids.length; ci++) {
          var d = colorDistance(buckets[bi], centroids[ci]);
          if (d < bestDist) { bestDist = d; best = ci; }
        }
        if (assignments[bi] !== best) { assignments[bi] = best; changed = true; }
      }

      var sums = centroids.map(function () { return { r: 0, g: 0, b: 0, w: 0 }; });
      for (var bj = 0; bj < buckets.length; bj++) {
        var c = assignments[bj];
        var w = buckets[bj].count;
        sums[c].r += buckets[bj].r * w;
        sums[c].g += buckets[bj].g * w;
        sums[c].b += buckets[bj].b * w;
        sums[c].w += w;
      }
      for (var cj = 0; cj < centroids.length; cj++) {
        if (sums[cj].w > 0) {
          centroids[cj] = {
            r: sums[cj].r / sums[cj].w,
            g: sums[cj].g / sums[cj].w,
            b: sums[cj].b / sums[cj].w
          };
        }
      }
      if (!changed) break;
    }

    var weights = centroids.map(function () { return 0; });
    for (var bk = 0; bk < buckets.length; bk++) {
      weights[assignments[bk]] += buckets[bk].count;
    }

    var result = centroids.map(function (c, idx) {
      return { r: c.r, g: c.g, b: c.b, count: weights[idx] };
    });
    result.sort(function (a, b) { return b.count - a.count; });
    return result;
  }

  function extractPalette(pixels, count) {
    var k = Math.max(1, Math.min(12, count || 6));
    if (!pixels || !pixels.length) return [];
    var buckets = quantize(pixels, 256);
    var clusters = kmeans(buckets, k, 10);
    var seen = {};
    var out = [];
    for (var i = 0; i < clusters.length && out.length < k; i++) {
      var hex = toHex(clusters[i].r, clusters[i].g, clusters[i].b);
      if (seen[hex]) continue;
      seen[hex] = true;
      out.push({
        hex: hex,
        r: clampByte(clusters[i].r),
        g: clampByte(clusters[i].g),
        b: clampByte(clusters[i].b),
        count: clusters[i].count
      });
    }
    return out;
  }

  function paletteToJson(palette) {
    return JSON.stringify({
      colors: palette.map(function (c) { return c.hex; })
    }, null, 2);
  }

  function paletteToCss(palette) {
    var lines = [":root {"];
    for (var i = 0; i < palette.length; i++) {
      lines.push("  --color-" + (i + 1) + ": " + palette[i].hex + ";");
    }
    lines.push("}");
    return lines.join("\n") + "\n";
  }

  var api = {
    toHex: toHex,
    hexToRgb: hexToRgb,
    colorDistance: colorDistance,
    quantize: quantize,
    kmeans: kmeans,
    extractPalette: extractPalette,
    paletteToJson: paletteToJson,
    paletteToCss: paletteToCss
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.PaletteLogic = api;
})(typeof window !== "undefined" ? window : globalThis);
