// Paletas de partida. Se aplican sobre el tema y luego se ajustan a mano.
const preset = (name, colors, fonts, radius) => ({ name, theme: { colors, fonts, radius } });

export const THEME_PRESETS = [
  preset(
    "Atelier latón",
    { background: "#f6f1ea", surface: "#ffffff", text: "#1c1b19", muted: "#6e6a63", primary: "#b8864b", primaryText: "#ffffff", accent: "#80551f", accentSoft: "#eadbc6", inverse: "#1c1b19", inverseText: "#f6f1ea" },
    { heading: "Epilogue", body: "Space Grotesk" },
    "md",
  ),
  preset(
    "Barbería clásica",
    { background: "#f4efe6", surface: "#ffffff", text: "#1f1a17", muted: "#6f6259", primary: "#9b2226", primaryText: "#ffffff", accent: "#9b2226", accentSoft: "#efd9cf", inverse: "#14213d", inverseText: "#f4efe6" },
    { heading: "Oswald", body: "Inter" },
    "sm",
  ),
  preset(
    "Medianoche dorado",
    { background: "#121212", surface: "#1c1c1c", text: "#f2efe9", muted: "#a19d95", primary: "#d4af6a", primaryText: "#121212", accent: "#d4af6a", accentSoft: "#2e2a22", inverse: "#000000", inverseText: "#f2efe9" },
    { heading: "Bebas Neue", body: "DM Sans" },
    "sm",
  ),
  preset(
    "Salón rosa",
    { background: "#fbf6f4", surface: "#ffffff", text: "#2b2024", muted: "#866f77", primary: "#c56b85", primaryText: "#ffffff", accent: "#9c4561", accentSoft: "#f5dde4", inverse: "#2b2024", inverseText: "#fbf6f4" },
    { heading: "Playfair Display", body: "Manrope" },
    "xl",
  ),
  preset(
    "Bosque & cobre",
    { background: "#f2f4ef", surface: "#ffffff", text: "#1b2a22", muted: "#5f6f64", primary: "#1f4d3a", primaryText: "#f4f6f2", accent: "#b2643a", accentSoft: "#dfe7dc", inverse: "#13261d", inverseText: "#eef2ea" },
    { heading: "DM Serif Display", body: "DM Sans" },
    "lg",
  ),
  preset(
    "Grafito",
    { background: "#ffffff", surface: "#f4f4f5", text: "#18181b", muted: "#71717a", primary: "#18181b", primaryText: "#ffffff", accent: "#18181b", accentSoft: "#e4e4e7", inverse: "#18181b", inverseText: "#ffffff" },
    { heading: "Archivo", body: "Inter" },
    "none",
  ),
  preset(
    "Azul navaja",
    { background: "#f5f7fa", surface: "#ffffff", text: "#13203a", muted: "#5c677d", primary: "#1d4ed8", primaryText: "#ffffff", accent: "#1d4ed8", accentSoft: "#dbe4f7", inverse: "#0b1529", inverseText: "#f5f7fa" },
    { heading: "Montserrat", body: "Inter" },
    "md",
  ),
  preset(
    "Vintage western",
    { background: "#f3e9d8", surface: "#fffaf0", text: "#2d1f14", muted: "#7d6650", primary: "#8c4a1f", primaryText: "#fffaf0", accent: "#8c4a1f", accentSoft: "#e8d5b5", inverse: "#2d1f14", inverseText: "#f3e9d8" },
    { heading: "Rye", body: "Lora" },
    "sm",
  ),
];
