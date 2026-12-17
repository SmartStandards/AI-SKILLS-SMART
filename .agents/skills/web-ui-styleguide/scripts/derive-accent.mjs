// Derives all accent tokens of the web-ui-styleguide from one configured CI accent color.
// Usage: node derive-accent.mjs "#2563EB"
// Output: JSON with the accent tokens for light and dark color mode plus the achieved contrast ratios.
// The algorithm is defined in references/design-tokens.md ("Accent Derivation"); keep both in sync.

const WHITE = "#FFFFFF";
const INK = "#111418";
const LIGHT_SURFACE_BASE = "#FFFFFF";
const DARK_SURFACE_BASE = "#1E2126";

function srgbToLinear(channel) {
  const c = channel / 255;
  if (c <= 0.04045) {
    return c / 12.92;
  }
  return ((c + 0.055) / 1.055) ** 2.4;
}

function linearToSrgb(value) {
  const c = Math.max(0, Math.min(1, value));
  let v;
  if (c <= 0.0031308) {
    v = 12.92 * c;
  } else {
    v = 1.055 * c ** (1 / 2.4) - 0.055;
  }
  return Math.round(v * 255);
}

function parseHex(hex) {
  const h = hex.replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(h)) {
    throw new Error("Expected a color in the form #RRGGBB, got: " + hex);
  }
  return [0, 2, 4].map((i) => parseInt(h.substring(i, i + 2), 16));
}

function toHex(rgb) {
  return "#" + rgb.map((x) => x.toString(16).padStart(2, "0").toUpperCase()).join("");
}

function luminance(hex) {
  const [r, g, b] = parseHex(hex).map(srgbToLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [low, high] = [luminance(a), luminance(b)].sort((p, q) => p - q);
  return Math.round(((high + 0.05) / (low + 0.05)) * 100) / 100;
}

function toOklch(hex) {
  const [r, g, b] = parseHex(hex).map(srgbToLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L: L, C: Math.hypot(A, B), H: Math.atan2(B, A) };
}

// Converts OKLCH to hex; reduces chroma until the color fits into the sRGB gamut.
function fromOklch(L, C, H) {
  let chroma = C;
  let rgb = [0, 0, 0];
  for (let i = 0; i < 80; i++) {
    const a = chroma * Math.cos(H);
    const b = chroma * Math.sin(H);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    rgb = [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
    if (rgb.every((x) => x >= -1e-4 && x <= 1 + 1e-4)) {
      break;
    }
    chroma = chroma * 0.95;
  }
  return toHex(rgb.map(linearToSrgb));
}

function mix(surface, color, share) {
  const s = parseHex(surface);
  const c = parseHex(color);
  return toHex(s.map((x, i) => Math.round(x * (1 - share) + c[i] * share)));
}

function deriveAccent(configured) {
  const { L, C, H } = toOklch(configured);

  // Light mode: never lighter than L 0.60; darken until white text reaches 4.5:1.
  let lightL = Math.min(L, 0.6);
  let lightBase = fromOklch(lightL, C, H);
  while (contrast(lightBase, WHITE) < 4.5) {
    lightL = lightL - 0.01;
    lightBase = fromOklch(lightL, C, H);
  }
  const light = {
    "accent.base": lightBase,
    "accent.hover": fromOklch(lightL - 0.05, C, H),
    "accent.pressed": fromOklch(lightL - 0.1, C, H),
    "accent.subtle": mix(LIGHT_SURFACE_BASE, lightBase, 0.1),
    "accent.subtle-hover": mix(LIGHT_SURFACE_BASE, lightBase, 0.16),
    "accent.text": lightBase,
    "accent.on": WHITE,
    "focus.ring": lightBase,
  };

  // Dark mode: lighten to at least L 0.72 with limited chroma; text on accent is white or ink, whichever contrasts better.
  const darkL = Math.max(L, 0.72);
  const darkC = Math.min(C, 0.16);
  const darkBase = fromOklch(darkL, darkC, H);
  let darkOn = INK;
  if (contrast(darkBase, WHITE) >= contrast(darkBase, INK)) {
    darkOn = WHITE;
  }
  const darkText = fromOklch(Math.max(darkL, 0.78), darkC, H);
  const dark = {
    "accent.base": darkBase,
    "accent.hover": fromOklch(darkL + 0.05, darkC, H),
    "accent.pressed": fromOklch(darkL - 0.05, darkC, H),
    "accent.subtle": mix(DARK_SURFACE_BASE, darkBase, 0.2),
    "accent.subtle-hover": mix(DARK_SURFACE_BASE, darkBase, 0.28),
    "accent.text": darkText,
    "accent.on": darkOn,
    "focus.ring": darkText,
  };

  const checks = {
    "light: accent.on on accent.base (>= 4.5)": contrast(light["accent.base"], light["accent.on"]),
    "light: accent.text on surface.base (>= 4.5)": contrast(light["accent.text"], LIGHT_SURFACE_BASE),
    "dark: accent.on on accent.base (>= 4.5)": contrast(dark["accent.base"], dark["accent.on"]),
    "dark: accent.base on surface.base (>= 3)": contrast(dark["accent.base"], DARK_SURFACE_BASE),
    "dark: accent.text on surface.base (>= 4.5)": contrast(dark["accent.text"], DARK_SURFACE_BASE),
  };

  return { configured: configured.toUpperCase(), light: light, dark: dark, contrastChecks: checks };
}

const input = process.argv[2] || "#2563EB";
console.log(JSON.stringify(deriveAccent(input), null, 2));
