/* darkzin portfolio — page behaviour (vanilla JS, no dependencies)
 *
 * 1. Footer year: shows the current year.
 * 2. Dynamic accent colour: samples the profile picture and banner, blends them
 *    (65% / 35%) and publishes the result as CSS custom properties that drive
 *    hover glows, tag/icon tints and the page background glow.
 */
(function () {
  "use strict";

  /* ---------- Colour helpers ---------- */

  /** Average of the colourful pixels in an image (skips near-black, near-white and grey). */
  function extractColor(img) {
    if (!img.complete || !img.naturalWidth) return null;
    var canvas = document.createElement("canvas");
    var ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    canvas.width = 80;
    canvas.height = 80;
    try {
      ctx.drawImage(img, 0, 0, 80, 80);
      var data = ctx.getImageData(0, 0, 80, 80).data;
      var colors = [];
      for (var i = 0; i < data.length; i += 16) {
        var r = data[i] || 0;
        var g = data[i + 1] || 0;
        var b = data[i + 2] || 0;
        var max = Math.max(r, g, b);
        var min = Math.min(r, g, b);
        if (max < 30 || min > 245 || max - min < 20) continue;
        colors.push({ r: r, g: g, b: b });
      }
      if (!colors.length) return null;
      var n = colors.length;
      return colors.reduce(
        function (t, c) {
          return { r: t.r + c.r / n, g: t.g + c.g / n, b: t.b + c.b / n };
        },
        { r: 0, g: 0, b: 0 }
      );
    } catch (e) {
      // Canvas is tainted when the page is opened from file:// — keep default colours.
      return null;
    }
  }

  /** Blend: 65% profile picture, 35% banner. */
  function mixColors(pfp, banner) {
    return {
      r: Math.round(pfp.r * 0.65 + banner.r * 0.35),
      g: Math.round(pfp.g * 0.65 + banner.g * 0.35),
      b: Math.round(pfp.b * 0.65 + banner.b * 0.35)
    };
  }

  /* ---------- Footer year ---------- */

  var yearEl = document.getElementById("year");
  if (yearEl) {
    var year = new Date().getFullYear();
    yearEl.textContent = String(year);
    yearEl.setAttribute("datetime", String(year));
  }

  /* ---------- Dynamic accent colour ---------- */

  var pfp = document.getElementById("avatar-img");
  var banner = document.getElementById("banner-img");
  if (!pfp || !banner) return;

  function applyAccent() {
    if (!pfp.complete || !banner.complete) return;
    var pc = extractColor(pfp);
    var bc = extractColor(banner);
    if (!pc || !bc) return;
    var m = mixColors(pc, bc);
    var rgb = m.r + ", " + m.g + ", " + m.b;
    var root = document.documentElement.style;
    root.setProperty("--dz-accent", "rgb(" + rgb + ")");
    root.setProperty(
      "--dz-accent-dark",
      "rgb(" + Math.round(m.r * 0.65) + ", " + Math.round(m.g * 0.65) + ", " + Math.round(m.b * 0.65) + ")"
    );
    root.setProperty("--dynamic-rgb", rgb);
    root.setProperty("--dynamic-glow", "rgba(" + rgb + ", 0.22)");
  }

  pfp.addEventListener("load", applyAccent);
  banner.addEventListener("load", applyAccent);
  applyAccent(); // images may already be cached/complete by the time this runs
})();
