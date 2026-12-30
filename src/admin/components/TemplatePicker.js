import van from "vanjs-core";
import { metaStore } from "../../core/metaStore.js";
import { adminStore } from "../adminStore.js";

const { div, button, span, p } = van.tags;

const DEFAULT_TEMPLATE = "atelier";

// Descripción y miniatura de cada plantilla. Los nombres vienen del API (/meta).
const TEMPLATE_INFO = {
  atelier: {
    description: "Editorial: portada en tarjeta con foto y degradado, tarjeta de lealtad oscura y servicios en lista. El diseño base.",
    sketch: () => [
      span({ class: "col-span-6 h-7 rounded-sm bg-zinc-700" }),
      span({ class: "col-span-2 h-2 rounded-sm bg-zinc-200" }),
      span({ class: "col-span-2 h-2 rounded-sm bg-zinc-200" }),
      span({ class: "col-span-2 h-2 rounded-sm bg-zinc-200" }),
      span({ class: "col-span-6 h-3 rounded-sm bg-zinc-800" }),
    ],
  },
  classic: {
    description: "Clara y aireada: portada a dos columnas (texto y foto), sin degradados. Ideal para salones.",
    sketch: () => [
      span({ class: "col-span-3 h-2 rounded-sm bg-zinc-400" }),
      span({ class: "col-span-3 row-span-3 h-8 rounded-sm bg-zinc-300" }),
      span({ class: "col-span-3 h-2 rounded-sm bg-zinc-200" }),
      span({ class: "col-span-2 h-2 rounded-full bg-zinc-500" }),
      span({ class: "col-span-6 h-3 rounded-sm bg-zinc-200" }),
    ],
  },
  noir: {
    description: "Todo oscuro con la foto a pantalla completa y títulos enormes. Estilo barbería clásica nocturna.",
    sketch: () => [
      span({ class: "col-span-6 h-8 rounded-sm bg-zinc-900" }),
      span({ class: "col-span-6 mx-auto h-1.5 w-2/3 rounded-sm bg-amber-600" }),
      span({ class: "col-span-3 h-3 rounded-sm bg-zinc-800" }),
      span({ class: "col-span-3 h-3 rounded-sm bg-zinc-800" }),
    ],
  },
};

const currentTemplate = () => adminStore.draft.val?.theme.template ?? DEFAULT_TEMPLATE;

function selectTemplate(id, name) {
  if (currentTemplate() === id) return;
  adminStore.set("theme.template", id);
  adminStore.notify(`Plantilla «${name}» seleccionada. Publica para aplicarla en el sitio.`);
}

function TemplateOption(id, name) {
  const info = TEMPLATE_INFO[id] ?? { description: "", sketch: () => [] };
  const isActive = () => currentTemplate() === id;

  return button(
    {
      type: "button",
      "aria-pressed": () => String(isActive()),
      onclick: () => selectTemplate(id, name),
      class: () =>
        `flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
          isActive() ? "border-zinc-900 bg-zinc-50 ring-1 ring-zinc-900" : "border-zinc-200 bg-white hover:border-zinc-400"
        }`,
    },
    div({ class: "grid w-20 shrink-0 grid-cols-6 content-start gap-1 rounded-lg bg-white p-1.5 ring-1 ring-zinc-900/10", "aria-hidden": "true" }, info.sketch()),
    div(
      { class: "min-w-0" },
      p(
        { class: "flex items-center gap-2 text-sm font-semibold text-zinc-900" },
        name,
        span({ class: () => `rounded-full bg-zinc-900 px-1.5 py-0.5 text-[10px] font-medium text-white ${isActive() ? "" : "hidden"}` }, "En uso"),
      ),
      p({ class: "mt-0.5 text-xs leading-relaxed text-zinc-500" }, info.description),
    ),
  );
}

/** Elige la plantilla del sitio. Todas usan los mismos productos, categorías, colores y textos. */
export default function TemplatePicker() {
  const templates = metaStore.get()?.templates ?? { atelier: "Atelier" };

  return div(
    { class: "space-y-2" },
    Object.entries(templates).map(([id, name]) => TemplateOption(id, name)),
    p(
      { class: "pt-1 text-xs text-zinc-400" },
      "Las tres usan los mismos servicios, equipo, galería y textos. La Noir oscurece toda la paleta.",
    ),
  );
}
