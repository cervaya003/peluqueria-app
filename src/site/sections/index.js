// Secciones de la página de inicio. El admin las ordena, oculta y edita en Secciones.
import van from "vanjs-core";
import Icon from "../../ui/Icon.js";
import HeroSection from "./HeroSection.js";
import { callLink, mapsEmbed, mapsLink, whatsappLink } from "../../core/format.js";
import { canChooseStaff, getGalleryPreview, getTeam, getVisibleServices, isBookingOpen } from "../../core/siteSelectors.js";
import { weeklyHours } from "../../core/time.js";
import { startBooking } from "../booking/bookingStore.js";
import { card, identity } from "../profile/profileStore.js";
import { href } from "../router.js";
import LoyaltyCard from "../components/LoyaltyCard.js";
import { ServiceList } from "../components/ServiceCard.js";
import { Avatar, Container, MoreLink, Photo, SectionHeading } from "../components/ui.js";
import { GalleryTile } from "../pages/GalleryPage.js";

const { section, div, p, a, span, h3, button, ul, li, iframe, blockquote } = van.tags;

const Section = (config, ...children) => section({ id: config.id, class: "pt-12 sm:pt-16" }, Container(...children));

function QuickContact({ section: config, site }) {
  const { business } = site;
  const { props } = config;
  const items = [
    props.showWhatsapp !== false && whatsappLink(business) && ["chat", "WhatsApp", whatsappLink(business)],
    props.showCall !== false && callLink(business) && ["call", "Llamar", callLink(business)],
    props.showDirections !== false && mapsLink(business) && ["navigation", "Llegar", mapsLink(business)],
  ].filter(Boolean);
  if (!items.length) return null;
  return section(
    { id: config.id, class: "pt-5" },
    Container(
      div(
        { class: `grid gap-2.5 ${items.length === 3 ? "grid-cols-3" : items.length === 2 ? "grid-cols-2" : "grid-cols-1"} lg:max-w-xl` },
        items.map(([icon, label, url]) =>
          a({ href: url, target: url.startsWith("tel:") ? "_self" : "_blank", rel: "noopener", class: "plate flex h-12 items-center justify-center gap-2 text-sm font-semibold transition hover:border-foreground/25 active:scale-95" }, Icon(icon, "size-4 text-accent"), label),
        ),
      ),
    ),
  );
}

function LoyaltyTeaser({ section: config, site }) {
  const { loyalty, business } = site;
  if (!loyalty.enabled) return null;
  const { props } = config;
  return Section(
    config,
    div({ "data-reveal": "" }, () => {
      const current = card.val;
      const stamps = current?.stamps ?? 0;
      return a(
        { href: href("/perfil"), class: "block transition active:scale-[0.99]" },
        LoyaltyCard({
          business,
          loyalty,
          stamps,
          rewards: current?.rewardsAvailable ?? 0,
          title: props.title || (identity.val ? `Llevas ${stamps} de ${loyalty.stampsRequired} visitas` : `${loyalty.stampsRequired} visitas = ${loyalty.rewardText.toLowerCase()}`),
          subtitle: props.text || (identity.val ? undefined : "Cada visita suma un sello a tu tarjeta digital. Consúltala en «Mi perfil»."),
          footer: props.ctaLabel ? p({ class: "kicker flex items-center justify-between text-[10px] text-primary" }, props.ctaLabel, Icon("arrowRight", "size-4")) : null,
        }),
      );
    }),
  );
}

function ServicesSection({ section: config, site }) {
  const { props } = config;
  const all = getVisibleServices(site);
  const featured = all.filter((service) => service.featured);
  const services = props.onlyFeatured && featured.length ? featured : all;
  if (!services.length) return null;
  return Section(
    config,
    SectionHeading({ eyebrow: props.eyebrow, title: props.title, text: props.text, action: MoreLink("/servicios", props.ctaLabel) }),
    div({ class: "mt-6" }, ServiceList(services, site.business, { style: props.cardStyle ?? "list", columns: props.columns })),
  );
}

function TeamSection({ section: config, site }) {
  const team = getTeam(site);
  if (!team.length) return null;
  const { props } = config;
  // «Reservar» con alguien en particular solo si el negocio deja elegir barbero; si no, es solo informativa.
  const bookingOpen = isBookingOpen(site) && canChooseStaff(site);
  return Section(
    config,
    SectionHeading({ eyebrow: props.eyebrow, title: props.title, text: props.text }),
    div(
      { class: "no-scrollbar -mx-4 mt-6 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-4" },
      team.map((member) =>
        div(
          { class: "plate flex w-36 shrink-0 snap-start flex-col items-center p-4 text-center sm:w-auto", "data-reveal": "" },
          div({ class: "rounded-full p-0.5 ring-2 ring-primary/70" }, Avatar(member, "size-20 sm:size-24")),
          p({ class: "mt-3 text-sm font-bold" }, member.name),
          member.role ? p({ class: "kicker mt-1 text-[9px] text-accent" }, member.role) : null,
          member.bio ? p({ class: "mt-2 hidden text-xs text-muted sm:line-clamp-2" }, member.bio) : null,
          bookingOpen && member.bookable !== false
            ? button({ type: "button", class: "kicker mt-3 rounded-button bg-accent-soft px-3 py-1.5 text-[10px] text-foreground transition hover:brightness-95", onclick: () => startBooking({ staff: member.id }) }, "Reservar")
            : null,
        ),
      ),
    ),
  );
}

function GallerySection({ section: config, site }) {
  const items = getGalleryPreview(site, config.props.limit ?? 4);
  if (!items.length) return null;
  const { props } = config;
  return Section(
    config,
    SectionHeading({ eyebrow: props.eyebrow, title: props.title, text: props.text, action: MoreLink("/galeria", props.ctaLabel) }),
    div({ class: "mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4", "data-reveal-stagger": "" }, items.map((item) => GalleryTile(site, item, { compact: true }))),
  );
}

function Testimonials({ section: config }) {
  const { props } = config;
  if (!props.items?.length) return null;
  return Section(
    config,
    SectionHeading({ eyebrow: props.eyebrow, title: props.title, text: props.text }),
    div(
      { class: "no-scrollbar -mx-4 mt-6 flex snap-x gap-4 overflow-x-auto px-4 pb-2 lg:mx-0 lg:grid lg:grid-cols-3 lg:px-0" },
      props.items.map((item) =>
        blockquote(
          { class: "plate flex w-72 shrink-0 snap-start flex-col p-5 lg:w-auto", "data-reveal": "" },
          div({ class: "flex gap-0.5 text-primary" }, Array.from({ length: 5 }, () => Icon("star", "size-4 fill-current"))),
          p({ class: "mt-3 flex-1 text-sm leading-relaxed text-foreground/85 italic" }, `“${item.text}”`),
          p({ class: "kicker mt-4 text-[10px] text-muted" }, item.title),
        ),
      ),
    ),
  );
}

function Steps({ section: config, site }) {
  const { props } = config;
  if (!props.items?.length) return null;
  return Section(
    config,
    SectionHeading({ eyebrow: props.eyebrow, title: props.title }),
    div(
      { class: "mt-6 grid gap-3 sm:grid-cols-3", "data-reveal-stagger": "" },
      props.items.map((item, index) =>
        div(
          { class: "plate p-5" },
          span({ class: "tabular font-heading text-4xl font-extrabold text-primary" }, String(index + 1).padStart(2, "0")),
          h3({ class: "mt-3 text-lg font-bold" }, item.title),
          p({ class: "mt-1 text-sm leading-relaxed text-muted" }, item.text),
        ),
      ),
    ),
    props.ctaLabel && isBookingOpen(site) ? div({ class: "mt-6" }, button({ type: "button", class: "btn-primary", onclick: () => startBooking() }, props.ctaLabel, Icon("arrowRight", "size-4"))) : null,
  );
}

function Cta({ section: config, site }) {
  const { props } = config;
  const whatsapp = whatsappLink(site.business, props.title || "Hola, quiero una asesoría.");
  return Section(
    config,
    div(
      { class: "grain overflow-hidden rounded-card bg-inverse px-6 py-10 text-center text-on-inverse sm:py-14", "data-reveal": "" },
      span({ class: "mx-auto grid size-12 place-items-center rounded-full bg-primary/15 text-primary" }, Icon("wand", "size-6")),
      props.title ? h3({ class: "mx-auto mt-4 max-w-xl text-2xl font-bold text-balance sm:text-3xl" }, props.title) : null,
      props.text ? p({ class: "mx-auto mt-2 max-w-md text-sm text-on-inverse/70" }, props.text) : null,
      props.ctaLabel && whatsapp ? a({ href: whatsapp, target: "_blank", rel: "noopener", class: "btn-primary mt-6" }, Icon("chat", "size-4"), props.ctaLabel) : null,
    ),
  );
}

/** Ubicación: mapa, dirección, horario y comodidades. También es la página «Visítanos». */
export function VisitBlock(site, props = {}) {
  const { business } = site;
  const embed = props.showMap !== false ? mapsEmbed(business) : null;
  const amenityIcons = { café: "coffee", wifi: "wifi", "wi-fi": "wifi", estacionamiento: "car", tarjeta: "card", parking: "car" };
  const iconFor = (text) => Object.entries(amenityIcons).find(([key]) => text.toLowerCase().includes(key))?.[1] ?? "sparkle";
  return div(
    { class: "grid gap-4 lg:grid-cols-2", "data-reveal": "" },
    div(
      { class: "plate overflow-hidden" },
      embed
        ? iframe({ src: embed, title: `Mapa de ${business.name}`, loading: "lazy", referrerpolicy: "no-referrer-when-downgrade", class: "block h-64 w-full border-0 grayscale-[35%] sm:h-80" })
        : Photo(props.imageUrl, { alt: business.name, className: "h-64 w-full sm:h-80", icon: "pin" }),
      div(
        { class: "flex items-start gap-3 p-4" },
        span({ class: "grid size-11 shrink-0 place-items-center rounded-[min(var(--radius-card),0.75rem)] bg-accent-soft text-accent" }, Icon("pin")),
        div(
          { class: "min-w-0 flex-1" },
          p({ class: "font-heading text-lg leading-tight font-bold" }, business.name),
          business.address ? p({ class: "mt-0.5 text-sm text-muted" }, business.address) : null,
        ),
        mapsLink(business) ? a({ href: mapsLink(business), target: "_blank", rel: "noopener", class: "btn-soft min-h-10 shrink-0 px-4" }, Icon("navigation", "size-4"), "Ir") : null,
      ),
      business.amenities?.length
        ? div({ class: "flex flex-wrap gap-2 border-t border-foreground/8 p-4" }, business.amenities.map((item) => span({ class: "kicker inline-flex items-center gap-1.5 text-[10px] text-muted" }, Icon(iconFor(item), "size-4 text-accent"), item)))
        : null,
    ),
    div(
      { class: "plate p-5" },
      p({ class: "kicker flex items-center gap-2 text-accent" }, Icon("clock", "size-4"), "Horario"),
      ul(
        { class: "mt-4 divide-y divide-foreground/8" },
        weeklyHours(site).map((row) =>
          li(
            { class: `flex items-center justify-between gap-4 py-3 text-sm ${row.isToday ? "-mx-2 rounded-lg bg-accent-soft px-2 font-semibold" : ""}` },
            span({ class: row.open ? "" : "text-muted" }, row.label, row.isToday ? span({ class: "kicker ml-2 text-[9px] text-accent" }, "Hoy") : null),
            span({ class: `tabular text-right ${row.open ? "" : "text-muted"}` }, row.hours),
          ),
        ),
      ),
      div(
        { class: "mt-5 grid gap-2.5" },
        whatsappLink(business) ? a({ href: whatsappLink(business), target: "_blank", rel: "noopener", class: "btn-primary w-full bg-[#25D366] text-white shadow-none" }, Icon("chat", "size-4"), "WhatsApp") : null,
        callLink(business) ? a({ href: callLink(business), class: "btn-secondary w-full" }, Icon("call", "size-4"), "Llamar") : null,
        div(
          { class: "grid grid-cols-3 gap-2.5" },
          [
            ["instagram", business.instagram],
            ["facebook", business.facebook],
            ["tiktok", business.tiktok],
          ]
            .filter(([, url]) => url)
            .map(([icon, url]) => a({ href: url, target: "_blank", rel: "noopener", class: "btn-soft w-full", "aria-label": icon }, Icon(icon, "size-5"))),
        ),
      ),
    ),
  );
}

function Visit({ section: config, site }) {
  const { props } = config;
  return Section(config, SectionHeading({ eyebrow: props.eyebrow, title: props.title, text: props.text }), div({ class: "mt-6" }, VisitBlock(site, props)));
}

export const SECTION_COMPONENTS = {
  hero: HeroSection,
  quickContact: QuickContact,
  loyalty: LoyaltyTeaser,
  services: ServicesSection,
  team: TeamSection,
  gallery: GallerySection,
  testimonials: Testimonials,
  steps: Steps,
  cta: Cta,
  visit: Visit,
};
