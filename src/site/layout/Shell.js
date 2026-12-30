// Marco de la app: barra superior, barra inferior (celular), menú de escritorio y pie de página.
import van from "vanjs-core";
import Icon from "../../ui/Icon.js";
import { callLink, formatPrice, mapsLink, whatsappLink } from "../../core/format.js";
import { isBookingOpen } from "../../core/siteSelectors.js";
import { formatDuration, weeklyHours } from "../../core/time.js";
import { isScrolled } from "../motion/scroll.js";
import { route, href } from "../router.js";
import { clearSelection, selected, selectedServices, startBooking, totalDuration, totalPrice, isApproximate } from "../booking/bookingStore.js";
import { identity } from "../profile/profileStore.js";
import { Brand, Container } from "../components/ui.js";

const { header, nav, a, div, span, footer, p, ul, li, button, h3 } = van.tags;

const TABS = [
  { path: "/", name: "home", label: "Inicio", icon: "home" },
  { path: "/servicios", name: "services", label: "Servicios", icon: "scissors" },
  { path: "/reservar", name: "booking", label: "Reservar", icon: "scissors", center: true },
  { path: "/galeria", name: "gallery", label: "Galería", icon: "camera" },
  { path: "/perfil", name: "profile", label: "Mi perfil", icon: "user" },
];

const isActive = (tab) => route.val.name === tab.name || (tab.name === "services" && route.val.name === "service");

function TopBar(site) {
  const { business } = site;
  const whatsapp = whatsappLink(business);
  const desktopLinks = [...TABS.filter((tab) => !tab.center), { path: "/visitanos", name: "visit", label: "Visítanos" }];

  return header(
    {
      class: () =>
        `sticky top-0 z-40 transition-[background-color,box-shadow,backdrop-filter] duration-300 ${
          isScrolled.val ? "bg-background/85 shadow-[0_1px_0_rgb(0_0_0/0.06)] backdrop-blur-xl" : "bg-background"
        }`,
    },
    Container(
      div(
        { class: "flex h-16 items-center justify-between gap-3 pt-[env(safe-area-inset-top)] lg:h-20" },
        Brand(business),
        nav(
          { class: "hidden items-center gap-7 lg:flex", "aria-label": "Principal" },
          desktopLinks.map((tab) =>
            a(
              { href: href(tab.path), "aria-current": () => String(isActive(tab)), class: () => `kicker transition hover:text-accent ${isActive(tab) ? "text-accent" : "text-foreground/70"}` },
              tab.label,
            ),
          ),
        ),
        div(
          { class: "flex items-center gap-1.5" },
          whatsapp
            ? a({ href: whatsapp, target: "_blank", rel: "noopener", class: "grid size-10 place-items-center rounded-full text-foreground transition hover:bg-foreground/5", "aria-label": "Escríbenos por WhatsApp" }, Icon("chat", "size-6"))
            : null,
          a(
            {
              href: href("/perfil"),
              class: () => `grid size-10 place-items-center rounded-full border-2 transition ${identity.val ? "border-primary bg-accent-soft text-accent" : "border-transparent text-foreground hover:bg-foreground/5"} lg:hidden`,
              "aria-label": "Mi perfil",
            },
            Icon("user", "size-5"),
          ),
          isBookingOpen(site) ? button({ type: "button", class: "btn-primary hidden min-h-11 lg:inline-flex", onclick: () => startBooking() }, Icon("calendar", "size-4"), "Reservar cita") : null,
        ),
      ),
    ),
  );
}

function BottomNav(site) {
  const bookingOpen = isBookingOpen(site);
  return nav(
    {
      class: "fixed inset-x-0 bottom-0 z-40 border-t border-foreground/8 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden",
      "aria-label": "Navegación",
    },
    div(
      { class: "mx-auto grid h-16 max-w-lg grid-cols-5 items-end" },
      TABS.map((tab) => {
        if (tab.center) {
          return button(
            {
              type: "button",
              onclick: () => (bookingOpen ? startBooking() : (location.hash = "/visitanos")),
              class: "relative flex flex-col items-center",
              "aria-label": bookingOpen ? "Reservar cita" : "Contacto",
            },
            span(
              { class: "-mt-7 grid size-14 place-items-center rounded-full bg-primary text-on-primary shadow-[0_8px_24px_-2px_color-mix(in_srgb,var(--color-primary)_60%,transparent)] ring-4 ring-surface transition active:scale-95" },
              Icon(bookingOpen ? "scissors" : "chat", "size-6"),
            ),
            span({ class: () => `pt-1 pb-2 text-[10px] font-semibold ${isActive(tab) ? "text-accent" : "text-foreground/70"}` }, bookingOpen ? tab.label : "Contacto"),
          );
        }
        return a(
          { href: href(tab.path), "aria-current": () => String(isActive(tab)), class: () => `flex flex-col items-center gap-1 pb-2 text-[10px] font-semibold transition ${isActive(tab) ? "text-accent" : "text-foreground/60"}` },
          Icon(tab.icon, "size-5"),
          tab.label,
          span({ class: () => `size-1 rounded-full ${isActive(tab) ? "bg-primary" : "bg-transparent"}` }),
        );
      }),
    ),
  );
}

/** Resumen flotante de lo elegido: «2 servicios · 1 h 35 min · $660 · Continuar». */
export function SelectionBar(site) {
  return () => {
    const count = selected.val.length;
    const hidden = !count || ["booking", "service"].includes(route.val.name) || !isBookingOpen(site);
    if (hidden) return span();
    const services = selectedServices();
    return div(
      { class: "fixed inset-x-3 bottom-[calc(6.25rem+env(safe-area-inset-bottom))] z-30 mx-auto max-w-lg animate-fade-up lg:bottom-6" },
      div(
        { class: "grain flex items-center justify-between gap-2 overflow-hidden rounded-card bg-inverse p-3 pl-2 text-on-inverse shadow-2xl" },
        button({ type: "button", class: "grid size-10 shrink-0 place-items-center rounded-full text-on-inverse/70 transition hover:bg-on-inverse/10 hover:text-on-inverse", "aria-label": "Quitar lo elegido", onclick: clearSelection }, Icon("close", "size-5")),
        div(
          { class: "min-w-0 flex-1" },
          p({ class: "flex items-center gap-1.5 truncate text-xs font-semibold text-primary" }, Icon("circleCheck", "size-4"), `${services.length} servicio${services.length === 1 ? "" : "s"} · ${formatDuration(totalDuration())}`),
          p(
            { class: "tabular mt-0.5 flex items-baseline gap-1.5" },
            span({ class: "kicker text-[9px] text-on-inverse/60" }, isApproximate() ? "Desde" : "Total"),
            span({ class: "text-xl font-bold" }, formatPrice(site.business, totalPrice())),
            span({ class: "kicker text-[9px] text-on-inverse/60" }, site.business.currency),
          ),
        ),
        button({ type: "button", class: "btn-primary min-h-11 shrink-0 px-5", onclick: () => startBooking() }, "Continuar", Icon("arrowRight", "size-4")),
      ),
    );
  };
}

function Footer(site) {
  const { business } = site;
  const contact = [
    whatsappLink(business) && ["chat", "WhatsApp", whatsappLink(business)],
    callLink(business) && ["call", "Llamar", callLink(business)],
    business.instagram && ["instagram", "Instagram", business.instagram],
    business.facebook && ["facebook", "Facebook", business.facebook],
    business.tiktok && ["tiktok", "TikTok", business.tiktok],
  ].filter(Boolean);

  return footer(
    { class: "mt-16 border-t border-foreground/8 bg-surface pb-dock lg:pb-0" },
    Container(
      div(
        { class: "grid gap-10 py-12 md:grid-cols-[1.3fr_1fr_1fr]" },
        div(Brand(business), business.description ? p({ class: "mt-4 max-w-sm text-sm leading-relaxed text-muted" }, business.description) : null),
        div(
          h3({ class: "kicker text-muted" }, "Horario"),
          ul(
            { class: "mt-4 space-y-2 text-sm" },
            weeklyHours(site).map((row) => li({ class: `flex justify-between gap-4 ${row.isToday ? "font-semibold text-foreground" : "text-muted"}` }, span(row.label), span({ class: "tabular text-right" }, row.hours))),
          ),
        ),
        div(
          h3({ class: "kicker text-muted" }, "Contacto"),
          ul(
            { class: "mt-4 space-y-3 text-sm" },
            business.address ? li(a({ href: mapsLink(business), target: "_blank", rel: "noopener", class: "flex items-start gap-2.5 hover:text-accent" }, Icon("pin", "mt-0.5 size-4 shrink-0 text-accent"), business.address)) : null,
            contact.map(([icon, label, url]) => li(a({ href: url, target: "_blank", rel: "noopener", class: "flex items-center gap-2.5 hover:text-accent" }, Icon(icon, "size-4 text-accent"), label))),
          ),
        ),
      ),
      p({ class: "border-t border-foreground/8 py-6 text-xs text-muted" }, `© ${new Date().getFullYear()} ${business.name}. Todos los derechos reservados.`),
    ),
  );
}

/**
 * Página completa: encabezado, contenido, pie, barra inferior y resumen de la reserva.
 * `focused`: páginas con su propia barra de acción (reservar, detalle). Ahí no va el menú inferior, que la taparía;
 * si no se aceptan reservas esas páginas no tienen barra de acción y el menú se queda.
 */
export default function Shell(site, content, { focused = false } = {}) {
  const hasActionBar = focused && isBookingOpen(site);
  return div(
    { class: "min-h-dvh" },
    TopBar(site),
    van.tags.main({ class: focused && !hasActionBar ? "pb-dock lg:pb-12" : "" }, content),
    focused ? null : Footer(site),
    SelectionBar(site),
    hasActionBar ? null : BottomNav(site),
  );
}
