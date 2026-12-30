// «Mi perfil»: el cliente registra una vez su nombre y teléfono (correo opcional) y ve su tarjeta de lealtad,
// sus próximas citas (con cancelar) y su historial.
import van from "vanjs-core";
import Icon from "../../ui/Icon.js";
import { formatPrice, whatsappLink } from "../../core/format.js";
import { formatLongDate, formatTime } from "../../core/time.js";
import { formatPhone } from "../../core/textRules.js";
import { canInstall, isInstalled, promptInstall, showIosGuide } from "../../core/pwa.js";
import { startBooking } from "../booking/bookingStore.js";
import CustomerFields from "../components/CustomerFields.js";
import LoyaltyCard from "../components/LoyaltyCard.js";
import { Container, EmptyState, Spinner } from "../components/ui.js";
import { isolate } from "../components/isolate.js";
import { openInstallSheet } from "../pwa/InstallSheet.js";
import { EMPTY_PROFILE, appointments, cancel, cancelling, card, errorMessage, fullPhone, identity, logout, profileProblems, refresh, saveProfile, status } from "./profileStore.js";

const { section, div, p, h1, span, button, form, a } = van.tags;

const tab = van.state("upcoming");
// A nivel de módulo: lo escrito no se pierde si la pantalla se vuelve a dibujar.
let formValue = null;
const editing = van.state(false);
const confirmingCancel = van.state("");

const STATUS_STYLE = {
  pending: ["Por confirmar", "bg-amber-100 text-amber-800"],
  confirmed: ["Confirmada", "bg-emerald-100 text-emerald-800"],
  completed: ["Completada", "bg-foreground/10 text-foreground"],
  cancelled: ["Cancelada", "bg-red-100 text-red-700"],
  no_show: ["No asistió", "bg-red-100 text-red-700"],
};

function ProfileForm(site) {
  const current = identity.rawVal;
  formValue ??= van.state({ ...EMPTY_PROFILE, ...current });
  const value = formValue;
  const touched = van.state(false);
  const problems = () => (touched.val ? profileProblems(value.val) : {});
  const close = () => {
    formValue = null;
    editing.val = false;
  };
  return div(
    { class: "mx-auto max-w-md" },
    div(
      { class: "text-center" },
      span({ class: "mx-auto grid size-16 place-items-center rounded-full bg-accent-soft text-accent" }, Icon("user", "size-7")),
      h1({ class: "mt-4 text-3xl font-extrabold" }, current ? "Mis datos" : "Crea tu perfil"),
      p({ class: "mt-1 text-sm text-muted" }, "Regístrate una sola vez para reservar más rápido y ver tus citas y tu tarjeta. Si ya has venido, usa el mismo teléfono: ahí están tus sellos."),
    ),
    form(
      {
        class: "plate mt-6 space-y-4 p-5",
        novalidate: true,
        onsubmit: (event) => {
          event.preventDefault();
          touched.val = true;
          if (Object.keys(profileProblems(value.val)).length) return;
          saveProfile(value.val);
          close();
        },
      },
      CustomerFields({ value, problems }),
      button({ type: "submit", class: "btn-primary w-full" }, current ? "Guardar cambios" : "Guardar mi perfil"),
      current ? button({ type: "button", class: "btn-soft w-full", onclick: close }, "Regresar") : null,
      p({ class: "text-center text-xs text-muted" }, "Tus datos se guardan cifrados en este dispositivo."),
    ),
    !current && site.loyalty.enabled
      ? div({ class: "mt-6 opacity-90" }, LoyaltyCard({ business: site.business, loyalty: site.loyalty, stamps: 0, title: `${site.loyalty.stampsRequired} visitas = ${site.loyalty.rewardText.toLowerCase()}`, subtitle: "Cada visita completada suma un sello. ¡Empieza hoy!", compact: true }))
      : null,
  );
}

function AppointmentCard(site, appointment) {
  const locale = site.business.locale;
  const [label, style] = STATUS_STYLE[appointment.status] ?? [appointment.status, "bg-foreground/10"];
  const whatsapp = whatsappLink(site.business, `Hola, quiero cambiar mi cita ${appointment.folio} del ${formatLongDate(appointment.date, locale)}.`);
  return div(
    { class: "plate p-4" },
    div(
      { class: "flex items-start justify-between gap-3" },
      div(
        p({ class: "text-base font-bold" }, formatLongDate(appointment.date, locale)),
        p({ class: "tabular text-sm text-muted" }, `${formatTime(appointment.time, locale)} – ${formatTime(appointment.endTime, locale)} · con ${appointment.staff.name}`),
      ),
      span({ class: `kicker shrink-0 rounded-button px-2.5 py-1 text-[9px] ${style}` }, label),
    ),
    p({ class: "mt-3 text-sm" }, appointment.services.map((service) => service.name).join(" + ")),
    div(
      { class: "mt-1 flex items-center justify-between text-sm" },
      span({ class: "text-xs text-muted" }, `Folio ${appointment.folio}`),
      span({ class: "tabular font-semibold text-accent" }, formatPrice(site.business, appointment.total)),
    ),
    appointment.reward ? p({ class: "mt-2 flex items-center gap-1.5 text-xs font-semibold text-accent" }, Icon("gift", "size-4"), `Recompensa aplicada: ${appointment.reward.text}`) : null,
    appointment.canCancel
      ? () =>
          confirmingCancel.val === appointment.publicId
            ? div(
                { class: "mt-4 rounded-lg bg-red-50 p-3" },
                p({ class: "text-sm font-semibold text-red-800" }, "¿Cancelar esta cita?"),
                p({ class: "text-xs text-red-700" }, "El horario quedará libre para alguien más."),
                div(
                  { class: "mt-3 flex gap-2" },
                  button({ type: "button", class: "btn-soft min-h-10 flex-1", onclick: () => (confirmingCancel.val = "") }, "No"),
                  button(
                    {
                      type: "button",
                      class: "inline-flex min-h-10 flex-1 items-center justify-center rounded-button bg-red-600 px-4 text-sm font-semibold text-white disabled:opacity-50",
                      disabled: () => cancelling.val === appointment.publicId,
                      onclick: async () => {
                        await cancel(appointment);
                        confirmingCancel.val = "";
                      },
                    },
                    () => (cancelling.val === appointment.publicId ? Spinner("size-4 border-white/30 border-t-white") : span("Sí, cancelar")),
                  ),
                ),
              )
            : div(
                { class: "mt-4 grid grid-cols-2 gap-2" },
                whatsapp ? a({ href: whatsapp, target: "_blank", rel: "noopener", class: "btn-soft min-h-10" }, Icon("refresh", "size-4"), "Cambiar") : span(),
                button({ type: "button", class: "btn-secondary min-h-10 border-red-300 text-red-700 hover:border-red-700 hover:bg-red-700", onclick: () => (confirmingCancel.val = appointment.publicId) }, Icon("circleX", "size-4"), "Cancelar"),
              )
      : null,
  );
}

function Dashboard(site) {
  const now = Date.now();
  const profile = identity.rawVal;
  const linkClass = "kicker text-[10px] text-muted underline";
  const edit = () => {
    formValue = null;
    editing.val = true;
  };
  return div(
    { class: "mx-auto max-w-2xl" },
    div(
      { class: "flex items-start justify-between gap-3" },
      div(
        { class: "min-w-0" },
        p({ class: "kicker text-accent" }, "Mi perfil"),
        h1({ class: "mt-1 text-3xl font-extrabold" }, `Hola, ${profile.name.split(" ")[0]}`),
        p({ class: "tabular mt-1 truncate text-sm text-muted" }, [formatPhone(fullPhone(profile)), profile.email].filter(Boolean).join(" · ")),
      ),
      div(
        { class: "flex shrink-0 gap-4 pt-1" },
        button({ type: "button", class: linkClass, onclick: edit }, "Editar"),
        button({ type: "button", class: linkClass, onclick: logout }, "Salir"),
      ),
    ),
    () =>
      errorMessage.val
        ? div(
            { class: "mt-4 flex items-center justify-between gap-3 rounded-lg bg-red-50 p-3 text-sm text-red-700", role: "alert" },
            span(errorMessage.val),
            status.val === "error" ? button({ type: "button", class: "shrink-0 font-semibold underline", onclick: refresh }, "Reintentar") : null,
          )
        : span(),
    site.loyalty.enabled
      ? div(
          { class: "mt-6" },
          () =>
            LoyaltyCard({
              business: site.business,
              loyalty: site.loyalty,
              stamps: card.val?.stamps ?? 0,
              rewards: card.val?.rewardsAvailable ?? 0,
              animateLast: true,
              subtitle: card.val?.rewardsAvailable
                ? `🎁 ${site.loyalty.rewardText}. Avísanos en tu próxima visita para usarla.`
                : undefined,
              footer: p({ class: "kicker flex justify-between text-[10px] text-on-inverse/60" }, span(`${card.val?.visits ?? 0} visitas`), span(`${card.val?.rewardsRedeemed ?? 0} recompensas usadas`)),
            }),
        )
      : null,
    div(
      { class: "mt-8 grid grid-cols-2 rounded-button bg-accent-soft/60 p-1" },
      [
        ["upcoming", "Próximas"],
        ["history", "Historial"],
      ].map(([key, text]) =>
        button({ type: "button", "aria-pressed": () => String(tab.val === key), onclick: () => (tab.val = key), class: () => `h-10 rounded-button text-sm font-semibold transition ${tab.val === key ? "bg-surface shadow" : "text-muted"}` }, text),
      ),
    ),
    () => {
      const isUpcoming = (item) => ["pending", "confirmed"].includes(item.status) && new Date(item.endAt).getTime() > now;
      const list = appointments.val.filter((item) => (tab.val === "upcoming" ? isUpcoming(item) : !isUpcoming(item)));
      if (tab.val === "upcoming") list.sort((a, b) => new Date(a.startAt) - new Date(b.startAt));
      if (!list.length) {
        if (status.val === "loading") return div({ class: "mt-4 grid h-32 place-items-center" }, Spinner());
        // Sin conexión no se sabe si hay citas: arriba ya se muestra el error.
        if (status.val === "error") return div();
        return div(
          { class: "mt-4" },
          tab.val === "upcoming"
            ? EmptyState("calendar", "No tienes citas próximas", "¿Agendamos la siguiente?", button({ type: "button", class: "btn-primary", onclick: () => startBooking() }, "Reservar cita"))
            : EmptyState("clock", "Aún no hay historial", ""),
        );
      }
      return div({ class: "mt-4 space-y-3" }, list.map((item) => AppointmentCard(site, item)));
    },
    () =>
      !isInstalled.val && (canInstall.val || showIosGuide)
        ? button(
            { type: "button", class: "plate mt-8 flex w-full items-center gap-3 p-4 text-left", onclick: () => (canInstall.val ? promptInstall() : openInstallSheet()) },
            span({ class: "grid size-11 place-items-center rounded-full bg-accent-soft text-accent" }, Icon("download")),
            span({ class: "flex-1 text-sm" }, span({ class: "block font-semibold" }, "Instala la app"), span({ class: "text-muted" }, "Tu tarjeta siempre a la mano, sin buscar el sitio.")),
            Icon("chevronRight", "size-5 text-muted"),
          )
        : span(),
  );
}

export default function ProfilePage(site) {
  return section({ class: "pt-6" }, Container(isolate(
    () => ({ profile: identity.val, isEditing: editing.val }),
    ({ profile, isEditing }) => (profile && !isEditing ? Dashboard(site) : ProfileForm(site)),
  )));
}
