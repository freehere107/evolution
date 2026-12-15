import { shapes, glazes } from "./pottery.js";

// Coordinates are absolute on the 840 × 1440 print, independent of screen size.
export const sample = [[2, 228, 151], [2, 642, 269], [1, 491, 164], [0, 332, 310], [1, 571, 386]];
export const limit = 12;

export function flowerLink({ radii, glaze, bands, title, artist, stems }) {
  const rows = bands.map(mark => [mark.at, mark.ink === "iron" ? 1 : 0]);
  const data = JSON.stringify([radii, glaze, rows, title, artist, stems]);
  const url = new URL("flowers.html", location.href);
  const encoded = btoa(String.fromCharCode(...new TextEncoder().encode(data)));
  url.hash = "v1/" + encoded.replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  return url.href;
}

function inRange(n, min, max) {
  return Number.isInteger(n) && n >= min && n <= max;
}

function text(value, length) {
  return typeof value === "string" && value.length <= length && !/[\u0000-\u001f\u007f-\u009f]/u.test(value);
}

export function readVase(hash) {
  if (!hash) return { radii: shapes[0].radii, glaze: 0, bands: [], title: "春信", artist: "", stems: structuredClone(sample) };
  if (hash.length > 2400 || !/^#v1\/[\w-]+$/.test(hash)) return null;
  try {
    const bytes = atob(hash.slice(4).replaceAll("-", "+").replaceAll("_", "/"));
    const values = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(bytes, c => c.charCodeAt(0))));
    if (!Array.isArray(values) || values.length !== 6) return null;
    const [radii, glaze, rows, title, artist, stems] = values;
    if (!Array.isArray(radii) || radii.length !== 7 || !radii.every(r => inRange(r, 48, 300)) ||
      !inRange(glaze, 0, glazes.length - 1) || !text(title, 12) || !text(artist, 10) ||
      !Array.isArray(rows) || rows.length > 24 || !rows.every(row => Array.isArray(row) && row.length === 2 &&
        Number.isFinite(row[0]) && row[0] >= .02 && row[0] <= .96 && inRange(row[1], 0, 1)) ||
      !Array.isArray(stems) || stems.length > limit || !stems.every(stem => Array.isArray(stem) && stem.length === 3 &&
        inRange(stem[0], 0, 2) && inRange(stem[1], 84, 756) && inRange(stem[2], 90, 532))) return null;
    const bands = rows.map(([at, ink]) => ({ at, ink: ink ? "iron" : "ivory", width: ink ? 5 : 10 }));
    return { radii, glaze, bands, title, artist, stems };
  } catch { return null; }
}
