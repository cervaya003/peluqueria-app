// Lista compacta para elegir servicios dentro del asistente, agrupada por categoría.
import van from "vanjs-core";
import Icon from "../../ui/Icon.js";
import { formatPrice } from "../../core/format.js";
import { formatDuration } from "../../core/time.js";
import { selected, toggleService } from "./bookingStore.js";
import { Photo } from "../components/ui.js";

const { div, p, h3, span, button } = van.tags;

export default function ServicePicker(site, services, categories) {
  const groups = categories.map((category) => ({ category, items: services.filter((service) => service.categoryId === category.id) })).filter((group) => group.items.length);
  return div(
    { class: "space-y-6" },
    groups.map(({ category, items }) =>
      div(
        p({ class: "kicker mb-2 text-[10px] text-accent" }, category.name),
        div(
          { class: "space-y-2" },
          items.map((service) =>
            button(
              {
                type: "button",
                "aria-pressed": () => String(selected.val.includes(service.id)),
                onclick: () => toggleService(service.id),
                class: () =>
                  `plate flex w-full items-center gap-3 p-2.5 text-left transition ${selected.val.includes(service.id) ? "border-primary bg-accent-soft/40 ring-2 ring-primary/25" : "hover:border-foreground/20"}`,
              },
              div({ class: "size-14 shrink-0 overflow-hidden rounded-[min(var(--radius-card),0.6rem)]" }, Photo(service.imageUrl, { alt: "", className: "size-full", sizes: "4rem", widths: [160] })),
              div(
                { class: "min-w-0 flex-1" },
                h3({ class: "truncate text-sm font-semibold" }, service.name),
                p({ class: "text-xs text-muted" }, formatDuration(service.durationMin)),
              ),
              span({ class: "tabular shrink-0 text-sm font-bold text-accent" }, formatPrice(site.business, service.price, service.priceFrom)),
              span(
                { class: () => `grid size-7 shrink-0 place-items-center rounded-full border-2 transition ${selected.val.includes(service.id) ? "border-primary bg-primary text-on-primary" : "border-foreground/20"}` },
                () => (selected.val.includes(service.id) ? Icon("check", "size-4") : span()),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}
