// Piezas pequeñas reutilizadas por todas las pantallas del sitio.
import van from "vanjs-core";
import Icon from "../../ui/Icon.js";
import { imageProps } from "../../core/image.js";
import { initials } from "../../core/format.js";
import { openStatus } from "../../core/time.js";
import { href } from "../router.js";

const { div, p, h2, span, img, a } = van.tags;

/** Logo + nombre del negocio (con el lema en pequeño, como en la portada de Stitch). */
export function Brand(business, { className = "", compact = false } = {}) {
  return a(
    { href: href("/"), class: `flex min-w-0 items-center gap-2.5 text-foreground ${className}`, "aria-label": `${business.name}, inicio` },
    business.logoUrl ? img({ src: business.logoUrl, alt: "", class: "h-9 w-auto max-w-28 shrink-0 object-contain" }) : null,
    business.logoUrl && compact
      ? null
      : span(
          { class: "min-w-0 leading-none" },
          span({ class: "block truncate font-heading text-lg font-extrabold tracking-tight uppercase" }, business.name),
          business.tagline ? span({ class: "kicker mt-1 block truncate text-[9px] text-accent" }, business.tagline) : null,
        ),
  );
}

/** Encabezado de sección: etiqueta pequeña + título grande + texto, con enlace opcional a la derecha. */
export function SectionHeading({ eyebrow, title, text, action = null, align = "left", tone = "default" }) {
  const inverse = tone === "inverse";
  return div(
    { "data-reveal": "", class: `flex items-end justify-between gap-4 ${align === "center" ? "flex-col items-center text-center" : ""}` },
    div(
      { class: align === "center" ? "max-w-2xl" : "min-w-0" },
      eyebrow ? p({ class: `kicker ${inverse ? "text-primary" : "text-accent"}` }, eyebrow) : null,
      title ? h2({ class: `mt-1.5 text-[1.7rem] leading-tight font-bold text-balance sm:text-4xl ${inverse ? "text-on-inverse" : "text-foreground"}` }, title) : null,
      text ? p({ class: `mt-2 max-w-xl text-sm leading-relaxed sm:text-base ${inverse ? "text-on-inverse/70" : "text-muted"}` }, text) : null,
    ),
    action,
  );
}

/** Enlace pequeño «Ver todo →» de los encabezados. */
export const MoreLink = (path, label) =>
  label ? a({ href: href(path), class: "kicker inline-flex shrink-0 items-center gap-1 pb-1 text-accent hover:underline" }, label, Icon("arrowRight", "size-3.5")) : null;

/** Foto con srcset responsivo; sin foto, un fondo con ícono. */
export function Photo(src, { alt = "", className = "", sizes = "100vw", widths, loading = "lazy", icon = "scissors" } = {}) {
  if (!src) return div({ class: `grid place-items-center bg-accent-soft text-accent ${className}` }, Icon(icon, "size-8 opacity-60"));
  return img({ ...imageProps(src, { sizes, widths }), alt, loading, decoding: "async", class: `object-cover ${className}` });
}

/** Avatar redondo de un integrante del equipo (con iniciales si no hay foto). */
export function Avatar(member, className = "size-16") {
  return member?.photoUrl
    ? img({ ...imageProps(member.photoUrl, { sizes: "6rem", widths: [160, 320] }), alt: member.name, loading: "lazy", class: `${className} shrink-0 rounded-full object-cover` })
    : span({ class: `${className} grid shrink-0 place-items-center rounded-full bg-accent-soft font-heading font-bold text-accent` }, member ? initials(member.name) : Icon("sparkle"));
}

/** «Abierto ahora · cierra 8:00 p.m.» con un punto verde/rojo. Se recalcula cada minuto. */
export function OpenStatusChip(site, className = "") {
  const tick = van.state(0);
  const timer = setInterval(() => (tick.val++ > 1000 ? clearInterval(timer) : null), 60_000);
  return () => {
    tick.val;
    const status = openStatus(site);
    if (!status) return span();
    return span(
      { class: `kicker inline-flex items-center gap-2 rounded-button border border-foreground/10 bg-surface/90 px-3 py-1.5 text-[10px] text-foreground backdrop-blur ${className}` },
      span({ class: `size-2 rounded-full ${status.open ? "bg-emerald-600" : "bg-red-600"}` }),
      status.label,
    );
  };
}

/** Bloque vacío con ícono. */
export const EmptyState = (icon, title, text, action = null) =>
  div(
    { class: "plate flex flex-col items-center px-6 py-10 text-center" },
    span({ class: "grid size-14 place-items-center rounded-full bg-accent-soft text-accent" }, Icon(icon, "size-6")),
    p({ class: "mt-4 font-heading text-lg font-bold" }, title),
    text ? p({ class: "mt-1 max-w-sm text-sm text-muted" }, text) : null,
    action ? div({ class: "mt-5" }, action) : null,
  );

export const Spinner = (className = "size-6") => span({ class: `${className} inline-block animate-spin rounded-full border-2 border-foreground/15 border-t-foreground` });

/** Contenedor centrado con el margen de la página. */
export const Container = (...children) => div({ class: "mx-auto w-full max-w-6xl px-4 sm:px-8" }, ...children);
