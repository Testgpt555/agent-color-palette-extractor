"use strict";

var assert = require("assert");
var Logic = require("../assets/logic.js");

var checks = 0;
function check(name, fn) {
  fn();
  checks += 1;
  console.log("ok - " + name);
}

check("toHex formats bytes", function () {
  assert.strictEqual(Logic.toHex(255, 0, 16), "#ff0010");
  assert.strictEqual(Logic.toHex(0, 0, 0), "#000000");
});

check("toHex clamps out of range", function () {
  assert.strictEqual(Logic.toHex(-5, 300, 128), "#00ff80");
});

check("hexToRgb parses long and short hex", function () {
  assert.deepStrictEqual(Logic.hexToRgb("#ff0010"), { r: 255, g: 0, b: 16 });
  assert.deepStrictEqual(Logic.hexToRgb("#0f0"), { r: 0, g: 255, b: 0 });
  assert.strictEqual(Logic.hexToRgb("nope"), null);
});

check("colorDistance is zero for identical colors", function () {
  assert.strictEqual(Logic.colorDistance({ r: 10, g: 20, b: 30 }, { r: 10, g: 20, b: 30 }), 0);
});

check("colorDistance computes euclidean distance", function () {
  assert.strictEqual(Logic.colorDistance({ r: 0, g: 0, b: 0 }, { r: 3, g: 4, b: 0 }), 5);
});

check("quantize groups identical pixels", function () {
  var pixels = [];
  for (var i = 0; i < 10; i++) pixels.push({ r: 200, g: 10, b: 10 });
  var buckets = Logic.quantize(pixels);
  assert.strictEqual(buckets.length, 1);
  assert.strictEqual(buckets[0].count, 10);
  assert.strictEqual(Math.round(buckets[0].r), 200);
});

check("extractPalette returns requested number of distinct colors", function () {
  var pixels = [];
  for (var i = 0; i < 50; i++) pixels.push({ r: 255, g: 0, b: 0 });
  for (var j = 0; j < 50; j++) pixels.push({ r: 0, g: 0, b: 255 });
  for (var k = 0; k < 50; k++) pixels.push({ r: 0, g: 255, b: 0 });
  var palette = Logic.extractPalette(pixels, 3);
  assert.strictEqual(palette.length, 3);
  var hexes = palette.map(function (c) { return c.hex; });
  assert.ok(hexes.indexOf("#ff0000") !== -1, "expected red in palette");
  assert.ok(hexes.indexOf("#0000ff") !== -1, "expected blue in palette");
  assert.ok(hexes.indexOf("#00ff00") !== -1, "expected green in palette");
});

check("extractPalette handles empty input", function () {
  assert.deepStrictEqual(Logic.extractPalette([], 5), []);
});

check("extractPalette caps count at 12", function () {
  var pixels = [];
  for (var i = 0; i < 40; i++) {
    pixels.push({ r: (i * 6) % 256, g: (i * 11) % 256, b: (i * 17) % 256 });
  }
  var palette = Logic.extractPalette(pixels, 50);
  assert.ok(palette.length <= 12);
});

check("paletteToJson produces valid JSON with hex list", function () {
  var palette = [{ hex: "#ff0000" }, { hex: "#00ff00" }];
  var parsed = JSON.parse(Logic.paletteToJson(palette));
  assert.deepStrictEqual(parsed.colors, ["#ff0000", "#00ff00"]);
});

check("paletteToCss emits custom properties", function () {
  var palette = [{ hex: "#ff0000" }, { hex: "#00ff00" }];
  var css = Logic.paletteToCss(palette);
  assert.ok(css.indexOf("--color-1: #ff0000;") !== -1);
  assert.ok(css.indexOf("--color-2: #00ff00;") !== -1);
  assert.ok(css.indexOf(":root {") === 0);
});

console.log("ok - " + checks + " checks passed");
