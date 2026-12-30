// Galería de trabajos: filtros por etiqueta, comparador antes/después, mosaico y visor a pantalla completa
// con el botón «Quiero este look» que lleva directo a reservar ese servicio.
import van from "vanjs-core";
import Icon from "../../ui/Icon.js";
import { formatPrice, whatsappLink } from "../../core/format.js";
import { imageProps } from "../../core/image.js";
import { getGalleryTags, getSectionProps, getService, getStaffMember, isBookingOpen } from "../../core/siteSelectors.js";
import { syncDialog } from "../dialog.js";
import { startBooking } from "../booking/bookingStore.js";
import { Container, EmptyState, Photo, SectionHeading } from "../components/ui.js";

const { section, div, p, h1, h3, span, button, img, input, dialog, a } = van.tags;

const tag = van.state("");
const viewing = van.state(null);

/** Comparador antes/después: se arrastra la barra (o se usa el control deslizante, accesible con teclado). */
export function BeforeAfter(item, { className = "aspect-[4/5]" } = {}) {
  const split = van.state(50);
  const box = div(
    { class: `before-after relative overflow-hidden rounded-[min(var(--radius-card),0.75rem)] select-none ${className}`, style: () => `--split:${split.val}` },
    img({ ...imageProps(item.beforeUrl, { sizes: "(min-width: 1024px) 40vw, 90vw" }), alt: "Antes", class: "absolute inset-0 size-full object-cover", draggable: "false" }),
    div({ class: "after-layer absolute inset-0" }, img({ ...imageProps(item.imageUrl, { sizes: "(min-width: 1024px) 40vw, 90vw" }), alt: "Después", class: "size-full object-cover", draggable: "false" })),
    div(
      { class: "handle pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow" },
      span({ class: "absolute top-1/2 left-1/2 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-primary text-on-primary shadow-lg" }, Icon("sliders", "size-4")),
    ),
    span({ class: "kicker absolute bottom-3 left-3 rounded bg-black/70 px-2 py-1 text-[9px] text-white" }, "Antes"),
    span({ class: "kicker absolute right-3 bottom-3 rounded bg-black/70 px-2 py-1 text-[9px] text-white" }, "Después"),
    input({
      type: "range",
      min: 0,
      max: 100,
      value: 50,
      "aria-label": "Comparar antes y después",
      class: "absolute inset-0 size-full cursor-ew-resize opacity-0",
      oninput: (event) => (split.val = Number(event.target.value)),
    }),
  );
  return box;
}

/** Foto del mosaico (también en la sección de inicio). */
export function GalleryTile(site, item, { compact = false } = {}) {
  const service = item.serviceId ? getService(site, item.serviceId) : null;
  const member = item.staffId ? getStaffMember(site, item.staffId) : null;
  return button(
    { type: "button", class: `group text-left ${compact ? "" : "plate overflow-hidden"}`, onclick: () => (viewing.val = item) },
    div(
      { class: `relative overflow-hidden ${compact ? "aspect-square rounded-card" : "aspect-[4/5]"}` },
      Photo(item.imageUrl, { alt: item.title, className: "size-full transition duration-700 group-hover:scale-105", sizes: "(min-width: 1024px) 25vw, 50vw", widths: [320, 640] }),
      item.tag && !compact ? span({ class: "kicker absolute top-2.5 left-2.5 rounded bg-inverse/85 px-2 py-0.5 text-[9px] text-on-inverse" }, item.tag) : null,
      item.beforeUrl ? span({ class: "kicker absolute top-2.5 right-2.5 rounded bg-primary px-2 py-0.5 text-[9px] text-on-primary" }, "Antes/después") : null,
      compact && item.title ? span({ class: "absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-3 pt-8 text-xs font-semibold text-white" }, item.title) : null,
    ),
    compact
      ? null
      : div(
          { class: "p-3" },
          item.title ? p({ class: "truncate text-sm font-semibold" }, item.title) : null,
          member ? p({ class: "truncate text-xs text-muted" }, `por ${member.name}`) : null,
          service ? p({ class: "tabular mt-1.5 flex items-center justify-between text-sm font-bold text-accent" }, formatPrice(site.business, service.price, service.priceFrom), Icon("arrowRight", "size-4 -rotate-45 text-foreground")) : null,
        ),
  );
}

/** Visor a pantalla completa. */
export function GalleryViewer(site) {
  const close = () => (viewing.val = null);
  return syncDialog(
    dialog(
      { class: "m-auto max-h-dvh w-full max-w-lg bg-transparent p-4 backdrop:bg-black/85 backdrop:backdrop-blur-sm open:animate-fade-in" },
      () => {
        const item = viewing.val;
        if (!item) return div();
        const service = item.serviceId ? getService(site, item.serviceId) : null;
        const member = item.staffId ? getStaffMember(site, item.staffId) : null;
        return div(
          { class: "relative" },
          button({ type: "button", onclick: close, class: "absolute -top-1 right-0 z-10 grid size-11 place-items-center rounded-full bg-white/15 text-white backdrop-blur", "aria-label": "Cerrar" }, Icon("close", "size-5")),
          div(
            { class: "mt-12 overflow-hidden rounded-card" },
            item.beforeUrl ? BeforeAfter(item) : img({ ...imageProps(item.imageUrl, { sizes: "90vw", widths: [640, 1080] }), alt: item.title, class: "max-h-[70dvh] w-full object-cover" }),
          ),
          div(
            { class: "mt-4 flex items-end justify-between gap-3 text-white" },
            div(
              { class: "min-w-0" },
              item.title ? p({ class: "font-heading text-xl font-bold" }, item.title) : null,
              p({ class: "text-sm text-white/70" }, [member ? `por ${member.name}` : "", service ? service.name : "", item.caption].filter(Boolean).join(" · ")),
            ),
            service && isBookingOpen(site)
              ? button(
                  {
                    type: "button",
                    class: "btn-primary shrink-0",
                    onclick: () => {
                      close();
                      startBooking({ serviceId: service.id, staff: member?.bookable !== false ? member?.id : undefined });
                    },
                  },
                  "Quiero este look",
                )
              : null,
          ),
        );
      },
    ),
    () => viewing.val,
    close,
  );
}

export default function GalleryPage(site) {
  const props = getSectionProps(site, "gallery") ?? {};
  const tags = getGalleryTags(site);
  const transformation = site.gallery.find((item) => item.beforeUrl);
  const filtered = () => site.gallery.filter((item) => !tag.val || item.tag === tag.val);
  const whatsapp = whatsappLink(site.business, "Hola, tengo una foto de referencia para mi corte.");

  return section(
    { class: "pt-4" },
    Container(
      p({ class: "kicker flex items-center gap-2 text-accent" }, span({ class: "size-1.5 rounded-full bg-primary" }), props.eyebrow || "Portafolio"),
      h1({ class: "mt-1 text-4xl font-extrabold tracking-tight sm:text-5xl" }, props.title || "Nuestro trabajo"),
      props.text ? p({ class: "mt-2 max-w-2xl text-sm text-muted sm:text-base" }, props.text) : null,
      tags.length > 1
        ? div(
            { class: "no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" },
            ["", ...tags].map((value) => button({ type: "button", class: "chip", "aria-pressed": () => String(tag.val === value), onclick: () => (tag.val = value) }, value || "Todo")),
          )
        : null,
      transformation
        ? div(
            { class: "plate mt-6 p-4" },
            div(
              { class: "mb-3 flex items-center justify-between" },
              h3({ class: "flex items-center gap-2 text-lg font-bold" }, Icon("sliders", "size-5 text-accent"), "Transformación"),
              span({ class: "kicker rounded bg-accent-soft px-2 py-0.5 text-[9px] text-accent" }, "Desliza"),
            ),
            BeforeAfter(transformation, { className: "aspect-[4/5] sm:aspect-[16/10]" }),
            transformation.title ? p({ class: "mt-3 font-semibold" }, transformation.title) : null,
          )
        : null,
      () => {
        const list = filtered();
        return list.length
          ? div({ class: "mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4", "data-reveal-stagger": "" }, list.map((item) => GalleryTile(site, item)))
          : div({ class: "mt-6" }, EmptyState("camera", "Pronto subiremos más fotos", ""));
      },
      whatsapp
        ? div(
            { class: "grain mt-10 rounded-card bg-inverse p-6 text-center text-on-inverse sm:p-10" },
            Icon("wand", "mx-auto size-7 text-primary"),
            p({ class: "mt-3 font-heading text-2xl font-bold" }, "¿Tienes una foto de referencia?"),
            p({ class: "mx-auto mt-1 max-w-md text-sm text-on-inverse/70" }, "Mándanosla y te decimos cómo adaptarla a tu tipo de cabello y rostro."),
            a({ href: whatsapp, target: "_blank", rel: "noopener", class: "btn-primary mt-5" }, Icon("chat", "size-4"), "Consultar asesoría sin costo"),
          )
        : null,
    ),
  );
}
