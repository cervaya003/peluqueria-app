import { metaStore } from "./metaStore.js";

const FONT_LINK_ID = "theme-fonts";
const GOOGLE_FONTS_URL = "https://fonts.googleapis.com/css2";
const PILL_RADIUS = "999px";
const DEFAULT_RADIUS = "0.75rem";
const FALLBACK_FONT = { fallback: "sans-serif", weights: "400" };

const toKebab = (value) => value.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
const findFont = (family) => metaStore.get()?.fonts.find((font) => font.family === family) ?? FALLBACK_FONT;
const fontStack = (family) => `"${family}", ${findFont(family).fallback}`;

/** Mezcla dos colores hex (0 = a, 1 = b). */
function mix(a, b, amount) {
  const parse = (hex) => [1, 3, 5].map((index) => Number.parseInt(hex.slice(index, index + 2), 16));
  const [ra, ga, ba] = parse(a);
  const [rb, gb, bb] = parse(b);
  const channel = (x, y) => Math.round(x + (y - x) * amount).toString(16).padStart(2, "0");
  return `#${channel(ra, rb)}${channel(ga, gb)}${channel(ba, bb)}`;
}

/** La plantilla Noir usa los colores de la «sección oscura» como fondo de todo el sitio. */
function colorsFor(theme) {
  const colors = { ...theme.colors };
  if (theme.template !== "noir") return colors;
  return {
    ...colors,
    background: colors.inverse,
    text: colors.inverseText,
    surface: mix(colors.inverse, "#ffffff", 0.07),
    muted: mix(colors.inverseText, colors.inverse, 0.4),
    accent: colors.primary,
    accentSoft: mix(colors.inverse, colors.primary, 0.28),
    inverse: mix(colors.inverse, "#ffffff", 0.1),
  };
}

function loadFonts(families) {
  const query = [...new Set(families)]
    .map((family) => `family=${family.replace(/ /g, "+")}:wght@${findFont(family).weights}`)
    .join("&");
  const href = `${GOOGLE_FONTS_URL}?${query}&display=swap`;

  let link = document.getElementById(FONT_LINK_ID);
  if (!link) {
    link = Object.assign(document.createElement("link"), { id: FONT_LINK_ID, rel: "stylesheet" });
    document.head.append(link);
  }
  if (link.href !== href) link.href = href;
}

/** Traduce el tema guardado a variables CSS que consumen las clases de Tailwind. Devuelve los colores aplicados. */
export function applyTheme(theme, root = document.documentElement) {
  const radius = metaStore.get()?.radiusOptions[theme.radius]?.value ?? DEFAULT_RADIUS;
  const colors = colorsFor(theme);
  const variables = {
    ...Object.fromEntries(Object.entries(colors).map(([key, value]) => [toKebab(key), value])),
    radius,
    "button-radius": theme.radius === "none" ? "0px" : PILL_RADIUS,
    "font-heading": fontStack(theme.fonts.heading),
    "font-body": fontStack(theme.fonts.body),
    "background-image": theme.backgroundImageUrl ? `url(${JSON.stringify(theme.backgroundImageUrl)})` : "none",
  };

  for (const [name, value] of Object.entries(variables)) root.style.setProperty(`--site-${name}`, value);
  root.dataset.template = theme.template ?? "atelier";
  loadFonts([theme.fonts.heading, theme.fonts.body]);
  return colors;
}
