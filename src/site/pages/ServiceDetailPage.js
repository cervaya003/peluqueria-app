// Detalle de un servicio: fotos deslizables, precio, duración, qué incluye, estilos de referencia,
// quién lo realiza y botón fijo «Reservar cita».
import van from "vanjs-core";
import Icon from "../../ui/Icon.js";
import { formatPrice } from "../../core/format.js";
import { canChooseStaff, getCategoryName, getService, isBookingOpen, staffFor } from "../../core/siteSelectors.js";
import { formatDuration } from "../../core/time.js";
import { selected, selectedServices, startBooking, toggleService } from "../booking/bookingStore.js";
import { back, href, navigate } from "../router.js";
import ActionBar from "../components/ActionBar.js";
import { Avatar, Container, EmptyState, Photo, SectionHeading } from "../components/ui.js";

const { section, div, p, h1, h2, h3, span, button, a } = van.tags;

function Carousel(service) {
  const images = [service.imageUrl, ...(service.gallery ?? [])].filter(Boolean);
  const index = van.state(0);
  const track = div(
    {
      class: "no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto",
      onscroll: (event) => (index.val = Math.round(event.target.scrollLeft / event.target.clientWidth)),
    },
    (images.length ? images : [""]).map((src) => div({ class: "h-full w-full shrink-0 snap-center" }, Photo(src, { alt: service.name, className: "size-full", sizes: "(min-width: 1024px) 50vw, 100vw", loading: "eager" }))),
  );
  return div(
    { class: "relative aspect-[4/3.4] overflow-hidden bg-inverse sm:aspect-[16/9] lg:aspect-[4/3] lg:rounded-card" },
    track,
    div({ class: "pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/60 to-transparent" }),
    button({ type: "button", onclick: back, class: "absolute top-4 left-4 grid size-11 place-items-center rounded-full bg-surface/90 text-foreground shadow backdrop-blur", "aria-label": "Regresar" }, Icon("arrowLeft", "size-5")),
    navigator.share
      ? button(
          {
            type: "button",
            class: "absolute top-4 right-4 grid size-11 place-items-center rounded-full bg-surface/90 text-foreground shadow backdrop-blur",
            "aria-label": "Compartir",
            onclick: () => navigator.share({ title: service.name, url: location.href }).catch(() => {}),
          },
          Icon("share", "size-5"),
        )
      : null,
    service.badge ? span({ class: "kicker absolute bottom-4 left-4 rounded-md bg-inverse/80 px-2.5 py-1 text-[10px] text-on-inverse backdrop-blur" }, service.badge) : null,
    images.length > 1
      ? div(
          { class: "absolute right-4 bottom-4 flex items-center gap-1.5" },
          images.map((_, position) => span({ class: () => `h-1.5 rounded-full bg-white transition-all ${index.val === position ? "w-5" : "w-1.5 opacity-50"}` })),
        )
      : null,
  );
}

export default function ServiceDetailPage(site, id) {
  const service = getService(site, id);
  if (!service) return Container(div({ class: "py-10" }, EmptyState("scissors", "Este servicio ya no está disponible", "Mira los demás servicios.", a({ href: href("/servicios"), class: "btn-primary" }, "Ver servicios"))));

  const { business } = site;
  // Solo si el cliente puede elegir con quién se atiende.
  const specialists = canChooseStaff(site) ? staffFor(site, [service]) : [];
  const bookingOpen = isBookingOpen(site);
  // Lo que se reservaría desde aquí: lo ya elegido más este servicio.
  const bookingServices = () => (selected.val.includes(service.id) ? selectedServices() : [...selectedServices(), service]);
  const addAndContinue = () => {
    if (!selected.rawVal.includes(service.id)) toggleService(service.id);
    navigate("/servicios");
  };
  const category = getCategoryName(site, service.categoryId);

  return section(
    { class: "pb-28 lg:pt-6" },
    div(
      { class: "mx-auto max-w-6xl lg:grid lg:grid-cols-2 lg:gap-10 lg:px-8" },
      div({ class: "lg:sticky lg:top-24 lg:self-start" }, Carousel(service)),
      div(
        { class: "px-4 pt-5 sm:px-8 lg:px-0 lg:pt-0" },
        category ? span({ class: "kicker inline-flex items-center gap-1.5 rounded-button bg-accent-soft px-3 py-1 text-[10px] text-foreground" }, Icon("scissors", "size-3.5"), category) : null,
        div(
          { class: "mt-3 flex items-start justify-between gap-4" },
          h1({ class: "text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl" }, service.name),
          p(
            { class: "tabular shrink-0 pt-1 text-right" },
            service.priceFrom ? span({ class: "block text-xs text-muted" }, "desde") : null,
            span({ class: "text-2xl font-bold text-accent" }, formatPrice(business, service.price)),
            span({ class: "kicker ml-1 text-[9px] text-muted" }, business.currency),
          ),
        ),
        p({ class: "kicker mt-2 flex items-center gap-2 text-[10px] text-muted" }, Icon("clock", "size-4"), `${formatDuration(service.durationMin)} de sesión`),
        service.description
          ? div({ class: "mt-5 flex gap-3 rounded-card bg-accent-soft/50 p-4" }, Icon("sparkle", "mt-0.5 size-5 shrink-0 text-accent"), p({ class: "text-sm leading-relaxed text-foreground/85" }, service.description))
          : null,
        bookingOpen
          ? button({ type: "button", class: "btn-soft mt-4 w-full sm:w-auto", onclick: addAndContinue }, Icon("plus", "size-4"), "Agregar y elegir otro servicio")
          : null,

        service.includes?.length
          ? div(
              { class: "mt-8" },
              div({ class: "flex items-baseline justify-between" }, h2({ class: "text-xl font-bold" }, "¿Qué incluye?"), span({ class: "kicker text-[10px] text-accent" }, `${service.includes.length} pasos`)),
              div(
                { class: "mt-3 space-y-2" },
                service.includes.map((item, index) =>
                  div(
                    { class: "plate flex items-center gap-3 p-3.5" },
                    span({ class: "tabular grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-sm font-bold text-accent" }, index + 1),
                    div({ class: "min-w-0 flex-1" }, p({ class: "text-sm font-semibold" }, item.title), item.text ? p({ class: "text-xs text-muted" }, item.text) : null),
                    Icon("circleCheck", "size-5 shrink-0 text-accent"),
                  ),
                ),
              ),
            )
          : null,

        service.styles?.length
          ? div(
              { class: "mt-8" },
              div({ class: "flex items-baseline justify-between" }, h2({ class: "text-xl font-bold" }, "Estilos de referencia"), span({ class: "kicker text-[10px] text-muted" }, "Desliza")),
              div(
                { class: "no-scrollbar -mx-4 mt-3 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0" },
                service.styles.map((style) =>
                  div(
                    { class: "plate w-40 shrink-0 snap-start overflow-hidden" },
                    div(
                      { class: "relative aspect-[4/5]" },
                      Photo(style.imageUrl, { alt: style.name, className: "size-full", sizes: "10rem", widths: [240, 480] }),
                      style.badge ? span({ class: "kicker absolute top-2 left-2 rounded bg-inverse/85 px-2 py-0.5 text-[9px] text-on-inverse" }, style.badge) : null,
                    ),
                    div({ class: "p-3" }, p({ class: "text-sm font-semibold" }, style.name), style.text ? p({ class: "text-xs text-muted" }, style.text) : null),
                  ),
                ),
              ),
            )
          : null,

        specialists.length && bookingOpen
          ? div(
              { class: "mt-8" },
              h2({ class: "text-xl font-bold" }, "Especialistas disponibles"),
              div(
                { class: "mt-3 space-y-2" },
                specialists.map((member) =>
                  div(
                    { class: "plate flex items-center gap-3 p-3" },
                    Avatar(member, "size-14"),
                    div(
                      { class: "min-w-0 flex-1" },
                      p({ class: "flex items-center gap-2 text-sm font-semibold" }, member.name, member.badge ? span({ class: "kicker rounded bg-accent-soft px-1.5 py-0.5 text-[9px] text-accent" }, member.badge) : null),
                      member.role ? p({ class: "text-xs text-muted" }, member.role) : null,
                    ),
                    button({ type: "button", class: "btn-soft min-h-10 px-4", onclick: () => startBooking({ serviceId: service.id, staff: member.id }) }, "Elegir"),
                  ),
                ),
              ),
            )
          : null,

        site.booking.policy
          ? p({ class: "mt-8 flex items-start gap-2 text-xs text-muted" }, Icon("shield", "size-4 shrink-0"), site.booking.policy)
          : null,
      ),
    ),
    bookingOpen
      ? ActionBar({
          label: () => {
            const count = bookingServices().length;
            const approximate = bookingServices().some((item) => item.priceFrom);
            return `${approximate ? "Desde" : "Total"}${count > 1 ? ` · ${count} servicios` : ""}`;
          },
          value: () => formatPrice(business, bookingServices().reduce((sum, item) => sum + item.price, 0)),
          onBack: back,
          trailing: button({ type: "button", class: "btn-primary shrink-0", onclick: () => startBooking({ serviceId: service.id }) }, Icon("calendar", "size-4"), "Reservar cita"),
        })
      : null,
  );
}
