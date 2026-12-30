// Tarjeta de servicio en tres estilos (lo elige el admin en Secciones → Servicios):
// - list: foto a la izquierda, nombre, descripción, duración, precio y botón para agregar (diseño Stitch).
// - grid: foto grande arriba con la duración encima.
// - compact: estilo carta «Nombre ········ $280».
import van from "vanjs-core";
import Icon from "../../ui/Icon.js";
import { formatPrice } from "../../core/format.js";
import { formatDuration } from "../../core/time.js";
import { selected, toggleService } from "../booking/bookingStore.js";
import { href } from "../router.js";
import { Photo } from "./ui.js";

const { div, a, p, h3, span, button } = van.tags;

const isSelected = (service) => selected.val.includes(service.id);

/** Botón «+» / «✓» para ir armando la cita. */
export const AddButton = (service, className = "size-11") =>
  button(
    {
      type: "button",
      "aria-pressed": () => String(isSelected(service)),
      "aria-label": () => (isSelected(service) ? `Quitar ${service.name}` : `Agregar ${service.name}`),
      onclick: (event) => {
        event.preventDefault();
        event.stopPropagation();
        toggleService(service.id);
      },
      class: () =>
        `${className} grid shrink-0 place-items-center rounded-[min(var(--radius-card),0.75rem)] transition active:scale-90 ${
          isSelected(service) ? "bg-foreground text-background" : "bg-accent-soft text-foreground hover:brightness-95"
        }`,
    },
    () => Icon(isSelected(service) ? "check" : "plus", "size-5"),
  );

const Price = (business, service, className = "") =>
  p(
    { class: `tabular flex items-baseline gap-1 font-bold text-accent ${className}` },
    service.priceFrom ? span({ class: "text-xs font-medium text-muted" }, "desde") : null,
    formatPrice(business, service.price),
    span({ class: "kicker text-[9px] font-semibold text-muted" }, business.currency),
  );

const Duration = (service, className = "") =>
  p({ class: `kicker flex items-center gap-1.5 text-[10px] text-muted ${className}` }, Icon("clock", "size-3.5"), formatDuration(service.durationMin));

function ListCard(service, business) {
  return a(
    {
      href: href(`/servicio/${service.id}`),
      class: () =>
        `plate group flex items-center gap-4 p-3 transition sm:p-4 ${isSelected(service) ? "border-foreground/25 bg-accent-soft/50 ring-1 ring-foreground/10" : "hover:border-foreground/20"}`,
    },
    div({ class: "size-24 shrink-0 overflow-hidden rounded-[min(var(--radius-card),0.75rem)] sm:size-28" }, Photo(service.imageUrl, { alt: service.name, className: "size-full transition duration-500 group-hover:scale-105", sizes: "7rem", widths: [240, 400] })),
    div(
      { class: "min-w-0 flex-1" },
      service.badge ? span({ class: "kicker mb-1 inline-flex items-center gap-1 rounded-button bg-accent-soft px-2 py-0.5 text-[9px] text-accent" }, Icon("sparkle", "size-3"), service.badge) : null,
      h3({ class: "truncate text-lg leading-tight font-semibold text-foreground" }, service.name),
      service.description ? p({ class: "mt-0.5 line-clamp-1 text-sm text-muted" }, service.description) : null,
      div(
        { class: "mt-2 flex items-end justify-between gap-3" },
        div(Duration(service), Price(business, service, "mt-0.5 text-base")),
        AddButton(service),
      ),
    ),
  );
}

function GridCard(service, business) {
  return a(
    { href: href(`/servicio/${service.id}`), class: "plate group flex flex-col overflow-hidden" },
    div(
      { class: "relative aspect-[4/3] overflow-hidden" },
      Photo(service.imageUrl, { alt: service.name, className: "size-full transition duration-700 group-hover:scale-105", sizes: "(min-width: 1024px) 30vw, 80vw" }),
      span({ class: "kicker absolute top-3 right-3 inline-flex items-center gap-1 rounded-button bg-inverse/85 px-2.5 py-1 text-[10px] text-on-inverse backdrop-blur" }, Icon("clock", "size-3"), formatDuration(service.durationMin)),
      service.badge ? span({ class: "kicker absolute top-3 left-3 rounded-button bg-primary px-2.5 py-1 text-[10px] text-on-primary" }, service.badge) : null,
    ),
    div(
      { class: "flex flex-1 flex-col p-4" },
      h3({ class: "text-lg leading-tight font-semibold" }, service.name),
      service.description ? p({ class: "mt-1 line-clamp-2 text-sm text-muted" }, service.description) : null,
      div({ class: "mt-auto flex items-center justify-between gap-3 pt-4" }, Price(business, service, "text-base"), AddButton(service, "size-10")),
    ),
  );
}

function CompactRow(service, business) {
  return a(
    { href: href(`/servicio/${service.id}`), class: "group flex items-center gap-3 border-b border-foreground/10 py-4" },
    div(
      { class: "min-w-0 flex-1" },
      div(
        { class: "flex items-baseline gap-2" },
        h3({ class: "shrink-0 text-base font-semibold group-hover:text-accent" }, service.name),
        span({ class: "min-w-6 flex-1 translate-y-[-3px] border-b border-dotted border-foreground/30" }),
        Price(business, service, "shrink-0 text-base"),
      ),
      p({ class: "mt-1 text-xs text-muted" }, formatDuration(service.durationMin), service.description ? ` · ${service.description}` : ""),
    ),
    AddButton(service, "size-9"),
  );
}

const RENDERERS = { list: ListCard, grid: GridCard, compact: CompactRow };

export default function ServiceCard(service, business, style = "list") {
  return (RENDERERS[style] ?? ListCard)(service, business);
}

/** Contenedor de tarjetas según el estilo. */
export function ServiceList(services, business, { style = "list", columns = 3 } = {}) {
  const grid = {
    list: "grid gap-3 lg:grid-cols-2",
    grid: `grid gap-4 sm:grid-cols-2 ${{ 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4" }[columns] ?? "lg:grid-cols-3"}`,
    compact: "grid gap-x-12 lg:grid-cols-2",
  }[style] ?? "grid gap-3";
  return div({ class: grid, "data-reveal-stagger": "" }, services.map((service) => ServiceCard(service, business, style)));
}
