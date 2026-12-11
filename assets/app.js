(function () {
  "use strict";

  var Logic = window.PaletteLogic;

  var fileInput = document.getElementById("file");
  var drop = document.getElementById("drop");
  var countInput = document.getElementById("count");
  var countOut = document.getElementById("countOut");
  var sampleSelect = document.getElementById("sample");
  var preview = document.getElementById("preview");
  var canvas = document.getElementById("canvas");
  var statusEl = document.getElementById("status");
  var resultPanel = document.getElementById("resultPanel");
  var swatchesEl = document.getElementById("swatches");
  var copyAllBtn = document.getElementById("copyAll");
  var downloadJsonBtn = document.getElementById("downloadJson");
  var downloadCssBtn = document.getElementById("downloadCss");

  var ctx = canvas.getContext("2d", { willReadFrequently: true });
  var currentImage = null;
  var currentPalette = [];

  function setStatus(msg) {
    statusEl.textContent = msg;
  }

  function readPixels() {
    var size = parseInt(sampleSelect.value, 10);
    var w = currentImage.naturalWidth || currentImage.width;
    var h = currentImage.naturalHeight || currentImage.height;
    var scale = Math.min(1, size / Math.max(w, h));
    var dw = Math.max(1, Math.round(w * scale));
    var dh = Math.max(1, Math.round(h * scale));

    canvas.width = dw;
    canvas.height = dh;
    ctx.clearRect(0, 0, dw, dh);
    ctx.drawImage(currentImage, 0, 0, dw, dh);

    var data = ctx.getImageData(0, 0, dw, dh).data;
    var pixels = [];
    for (var i = 0; i < data.length; i += 4) {
      var a = data[i + 3];
      if (a < 128) continue;
      pixels.push({ r: data[i], g: data[i + 1], b: data[i + 2] });
    }
    return pixels;
  }

  function renderPalette(palette) {
    swatchesEl.innerHTML = "";
    palette.forEach(function (color) {
      var li = document.createElement("li");
      li.className = "swatch";

      var swatchColor = document.createElement("div");
      swatchColor.className = "swatch-color";
      swatchColor.style.background = color.hex;

      var body = document.createElement("div");
      body.className = "swatch-body";

      var hexEl = document.createElement("span");
      hexEl.className = "swatch-hex";
      hexEl.textContent = color.hex;

      var copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "swatch-copy";
      copyBtn.textContent = "Copy";
      copyBtn.addEventListener("click", function () {
        copyText(color.hex).then(function (ok) {
          if (ok) {
            copyBtn.textContent = "Copied";
            copyBtn.classList.add("copied");
            setTimeout(function () {
              copyBtn.textContent = "Copy";
              copyBtn.classList.remove("copied");
            }, 1200);
          }
        });
      });

      body.appendChild(hexEl);
      body.appendChild(copyBtn);
      li.appendChild(swatchColor);
      li.appendChild(body);
      swatchesEl.appendChild(li);
    });
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }

  function analyze() {
    if (!currentImage) return;
    var pixels = readPixels();
    if (!pixels.length) {
      setStatus("No opaque pixels found in this image.");
      resultPanel.hidden = true;
      return;
    }
    var count = parseInt(countInput.value, 10);
    currentPalette = Logic.extractPalette(pixels, count);
    renderPalette(currentPalette);
    resultPanel.hidden = false;
    setStatus("Extracted " + currentPalette.length + " colors from " + pixels.length + " sampled pixels.");
  }

  function loadFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) {
      setStatus("That file is not an image.");
      return;
    }
    var reader = new FileReader();
    reader.onload = function (e) {
      var img = new Image();
      img.onload = function () {
        currentImage = img;
        preview.hidden = false;
        setStatus("Image loaded. Analyzing...");
        analyze();
      };
      img.onerror = function () {
        setStatus("Could not decode that image.");
      };
      img.src = e.target.result;
    };
    reader.onerror = function () {
      setStatus("Could not read that file.");
    };
    reader.readAsDataURL(file);
  }

  function download(filename, text, mime) {
    var blob = new Blob([text], { type: mime || "text/plain" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  fileInput.addEventListener("change", function () {
    if (fileInput.files && fileInput.files[0]) loadFile(fileInput.files[0]);
  });

  ["dragenter", "dragover"].forEach(function (evt) {
    drop.addEventListener(evt, function (e) {
      e.preventDefault();
      drop.classList.add("dragover");
    });
  });

  ["dragleave", "dragend"].forEach(function (evt) {
    drop.addEventListener(evt, function () {
      drop.classList.remove("dragover");
    });
  });

  drop.addEventListener("drop", function (e) {
    e.preventDefault();
    drop.classList.remove("dragover");
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
      loadFile(e.dataTransfer.files[0]);
    }
  });

  countInput.addEventListener("input", function () {
    countOut.textContent = countInput.value;
    if (currentImage) analyze();
  });

  sampleSelect.addEventListener("change", function () {
    if (currentImage) analyze();
  });

  copyAllBtn.addEventListener("click", function () {
    if (!currentPalette.length) return;
    var text = currentPalette.map(function (c) { return c.hex; }).join("\n");
    copyText(text).then(function (ok) {
      copyAllBtn.textContent = ok ? "Copied!" : "Copy failed";
      setTimeout(function () { copyAllBtn.textContent = "Copy all hex"; }, 1200);
    });
  });

  downloadJsonBtn.addEventListener("click", function () {
    if (!currentPalette.length) return;
    download("palette.json", Logic.paletteToJson(currentPalette), "application/json");
  });

  downloadCssBtn.addEventListener("click", function () {
    if (!currentPalette.length) return;
    download("palette.css", Logic.paletteToCss(currentPalette), "text/css");
  });
})();
