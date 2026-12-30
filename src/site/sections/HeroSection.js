// Portada. Cada plantilla tiene su acomodo:
// - Atelier: tarjeta con la foto a todo lo ancho y el texto encima, sobre un degradado oscuro (Stitch).
// - Clásica: dos columnas en escritorio, texto a la izquierda y foto a la derecha, sin degradado.
// - Noir: foto a pantalla completa con el título enorme centrado.
import van from "vanjs-core";
import Icon from "../../ui/Icon.js";
import { isBookingOpen } from "../../core/siteSelectors.js";
import { startBooking } from "../booking/bookingStore.js";
import { href } from "../router.js";
import { Container, OpenStatusChip, Photo } from "../components/ui.js";

const { section, div, p, h1, em, a, button, span } = van.tags;

function Actions(site, props, { inverse }) {
  const bookingOpen = isBookingOpen(site);
  return div(
    { class: "mt-6 flex flex-wrap gap-3" },
    props.ctaLabel && bookingOpen
      ? button({ type: "button", class: "btn-primary flex-1 sm:flex-none", onclick: () => startBooking() }, Icon("calendar", "size-4"), props.ctaLabel)
      : null,
    props.secondaryLabel
      ? a({ href: href("/servicios"), class: inverse ? "btn-ghost-inverse" : "btn-secondary" }, props.secondaryLabel)
      : null,
  );
}

const Title = (props, className) => h1({ class: className }, props.title, props.highlight ? [" ", em({ class: "font-[inherit] text-primary not-italic" }, props.highlight)] : null);

function Atelier(site, props) {
  return Container(
    div(
      { class: "relative mt-2 overflow-hidden rounded-card bg-inverse text-white shadow-[0_24px_48px_-16px_rgb(0_0_0/0.45)]" },
      Photo(props.imageUrl, { alt: "", className: "absolute inset-0 size-full", sizes: "(min-width: 1024px) 70rem, 100vw", loading: "eager" }),
      div({ class: "absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/5" }),
      div(
        { class: "relative flex min-h-[30rem] flex-col justify-end p-5 sm:min-h-[34rem] sm:p-10 lg:max-w-2xl" },
        props.eyebrow ? span({ class: "kicker w-fit rounded-button bg-accent-soft px-3 py-1 text-[10px] text-accent" }, props.eyebrow) : null,
        Title(props, "mt-3 text-[2.15rem] leading-[1.05] font-extrabold tracking-tight text-balance sm:text-6xl"),
        props.text ? p({ class: "mt-3 max-w-lg text-sm leading-relaxed text-white/80 sm:text-base" }, props.text) : null,
        Actions(site, props, { inverse: true }),
      ),
    ),
  );
}

function Classic(site, props) {
  return Container(
    div(
      { class: "grid items-center gap-8 pt-4 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:pt-10" },
      div(
        props.eyebrow ? p({ class: "kicker text-accent" }, props.eyebrow) : null,
        Title(props, "mt-3 text-[2.4rem] leading-[1.05] font-extrabold tracking-tight text-balance text-foreground sm:text-6xl"),
        props.text ? p({ class: "mt-4 max-w-xl text-base leading-relaxed text-muted sm:text-lg" }, props.text) : null,
        Actions(site, props, { inverse: false }),
      ),
      div(
        { class: "relative" },
        div({ class: "aspect-[4/5] overflow-hidden rounded-card shadow-2xl shadow-black/15 sm:aspect-[5/4] lg:aspect-[4/5]" }, Photo(props.imageUrl, { alt: "", className: "size-full", sizes: "(min-width: 1024px) 45vw, 100vw", loading: "eager" })),
        props.badgeTitle
          ? div(
              { class: "plate absolute -bottom-5 left-4 flex items-center gap-3 px-4 py-3 sm:left-8" },
              span({ class: "grid size-10 place-items-center rounded-full bg-accent-soft text-accent" }, Icon("sparkle")),
              div(p({ class: "text-sm font-bold" }, props.badgeTitle), props.badgeText ? p({ class: "text-xs text-muted" }, props.badgeText) : null),
            )
          : null,
      ),
    ),
  );
}

function Noir(site, props) {
  return div(
    { class: "relative -mt-16 overflow-hidden lg:-mt-20" },
    Photo(props.imageUrl, { alt: "", className: "absolute inset-0 size-full", sizes: "100vw", loading: "eager" }),
    div({ class: "absolute inset-0 bg-gradient-to-b from-black/70 via-black/55 to-background" }),
    Container(
      div(
        { class: "relative flex min-h-[88svh] flex-col items-center justify-center pt-24 pb-16 text-center text-white" },
        props.eyebrow ? p({ class: "kicker text-primary" }, props.eyebrow) : null,
        Title(props, "mt-4 max-w-4xl text-5xl leading-[0.95] font-extrabold tracking-tight text-balance uppercase sm:text-7xl lg:text-8xl"),
        props.text ? p({ class: "mt-5 max-w-xl text-base text-white/75 sm:text-lg" }, props.text) : null,
        div({ class: "flex justify-center" }, Actions(site, props, { inverse: true })),
      ),
    ),
  );
}

const VARIANTS = { atelier: Atelier, classic: Classic, noir: Noir };

export default function HeroSection({ section: config, site }) {
  const { props } = config;
  const template = site.theme.template;
  return section(
    { id: config.id, class: "relative" },
    props.showStatus !== false && template !== "noir" ? Container(div({ class: "flex items-center justify-between gap-3 pb-3" }, OpenStatusChip(site))) : null,
    (VARIANTS[template] ?? Atelier)(site, props),
  );
}
