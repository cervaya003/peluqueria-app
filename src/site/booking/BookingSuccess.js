// Cita confirmada: folio, boleto con día, hora y con quién, agregar al calendario, cómo llegar e invitación
// a instalar la app.
import van from "vanjs-core";
import Icon from "../../ui/Icon.js";
import { formatPrice, mapsLink, whatsappLink } from "../../core/format.js";
import { formatDuration, formatLongDate, formatTime } from "../../core/time.js";
import { canInstall, isInstalled, promptInstall, showIosGuide } from "../../core/pwa.js";
import { forOther, resetBooking } from "./bookingStore.js";
import { openInstallSheet } from "../pwa/InstallSheet.js";
import { navigate } from "../router.js";

const { div, p, h1, span, button, a } = van.tags;

const compactUtc = (value) => new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

function calendarLinks(site, receipt) {
  const title = `${receipt.services.map((service) => service.name).join(" + ")} · ${site.business.name}`;
  const details = `Folio ${receipt.folio} · con ${receipt.staff.name}`;
  const google = `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: title, dates: `${compactUtc(receipt.startAt)}/${compactUtc(receipt.endAt)}`, details, location: site.business.address ?? "" })}`;
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Reservas//ES",
    "BEGIN:VEVENT",
    `UID:${receipt.publicId}`,
    `DTSTAMP:${compactUtc(new Date())}`,
    `DTSTART:${compactUtc(receipt.startAt)}`,
    `DTEND:${compactUtc(receipt.endAt)}`,
    `SUMMARY:${title.replace(/[,;]/g, " ")}`,
    `DESCRIPTION:${details.replace(/[,;]/g, " ")}`,
    `LOCATION:${(site.business.address ?? "").replace(/[,;]/g, " ")}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT2H",
    "ACTION:DISPLAY",
    "DESCRIPTION:Recordatorio de tu cita",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  return { google, ics: `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}` };
}

export default function BookingSuccess(site, receipt) {
  const locale = site.business.locale;
  const pending = receipt.status === "pending";
  const links = calendarLinks(site, receipt);
  const maps = mapsLink(site.business);
  const whatsapp = whatsappLink(site.business, `Hola, tengo una pregunta sobre mi cita ${receipt.folio}.`);

  const goToProfile = () => {
    resetBooking();
    navigate("/perfil");
  };

  return div(
    { class: "pt-6 text-center" },
    span({ class: "mx-auto grid size-20 animate-pop place-items-center rounded-full bg-primary text-on-primary shadow-[0_12px_30px_-6px_color-mix(in_srgb,var(--color-primary)_60%,transparent)]" }, Icon(pending ? "clock" : "check", "size-9")),
    h1({ class: "mt-5 text-3xl font-extrabold text-balance" }, pending ? "¡Recibimos tu solicitud!" : "¡Tu cita está confirmada!"),
    p({ class: "mt-1 text-sm text-muted" }, pending ? "Te avisamos en cuanto la confirmemos." : "Te esperamos. Llega 5 minutos antes."),
    span({ class: "kicker mt-3 inline-block rounded-button bg-accent-soft px-3 py-1 text-[11px] text-accent" }, `Folio ${receipt.folio}`),

    div(
      { class: "plate relative mt-6 overflow-hidden text-left" },
      div(
        { class: "grid grid-cols-2 gap-px bg-foreground/8" },
        [
          ["calendar", "Día", formatLongDate(receipt.date, locale)],
          ["clock", "Hora", `${formatTime(receipt.time, locale)} – ${formatTime(receipt.endTime, locale)}`],
          ["user", "Con", receipt.staff.name],
          ["scissors", "Duración", formatDuration(receipt.durationMin)],
        ].map(([icon, label, value]) =>
          div({ class: "bg-surface p-4" }, p({ class: "kicker flex items-center gap-1.5 text-[9px] text-muted" }, Icon(icon, "size-3.5"), label), p({ class: "mt-1 text-sm font-semibold" }, value)),
        ),
      ),
      div(
        { class: "space-y-1.5 border-t border-dashed border-foreground/15 p-4" },
        receipt.services.map((service) => div({ class: "flex justify-between text-sm" }, span(service.name), span({ class: "tabular" }, formatPrice(site.business, service.price, service.priceFrom)))),
        div({ class: "flex justify-between pt-2 text-base font-bold" }, span(receipt.approximate ? "Total aprox." : "Total"), span({ class: "tabular text-accent" }, formatPrice(site.business, receipt.total))),
      ),
      site.business.address
        ? div({ class: "flex items-start gap-2 border-t border-foreground/8 bg-accent-soft/40 p-4 text-sm" }, Icon("pin", "mt-0.5 size-4 shrink-0 text-accent"), site.business.address)
        : null,
    ),

    div(
      { class: "mt-5 grid gap-2.5 sm:grid-cols-2" },
      a({ href: links.google, target: "_blank", rel: "noopener", class: "btn-primary" }, Icon("calendar", "size-4"), "Agregar a Google Calendar"),
      a({ href: links.ics, download: `cita-${receipt.folio.replace("#", "")}.ics`, class: "btn-secondary" }, Icon("download", "size-4"), "Calendario del celular"),
      maps ? a({ href: maps, target: "_blank", rel: "noopener", class: "btn-soft" }, Icon("navigation", "size-4"), "Cómo llegar") : null,
      whatsapp ? a({ href: whatsapp, target: "_blank", rel: "noopener", class: "btn-soft" }, Icon("chat", "size-4"), "¿Dudas? Escríbenos") : null,
    ),
    // La cita de otra persona no aparece en el perfil de quien la agendó.
    forOther.rawVal ? null : button({ type: "button", class: "kicker mt-5 text-[11px] text-accent underline", onclick: goToProfile }, "Ver mis citas y mi tarjeta"),

    () =>
      !isInstalled.val && (canInstall.val || showIosGuide)
        ? div(
            { class: "grain mt-8 flex items-center gap-3 rounded-card bg-inverse p-4 text-left text-on-inverse" },
            Icon("download", "size-6 shrink-0 text-primary"),
            p({ class: "min-w-0 flex-1 text-sm" }, span({ class: "block font-semibold" }, "Instala la app"), span({ class: "text-on-inverse/70" }, "Tus citas y tu tarjeta de lealtad, a un toque.")),
            button({ type: "button", class: "btn-primary min-h-10 shrink-0 px-4", onclick: () => (canInstall.val ? promptInstall() : openInstallSheet()) }, "Instalar"),
          )
        : span(),
    button({ type: "button", class: "mt-8 text-sm text-muted underline", onclick: () => { resetBooking(); navigate("/"); } }, "Volver al inicio"),
  );
}
