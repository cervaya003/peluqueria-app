// Asistente de reserva: Servicios → Con quién (solo si el negocio deja elegir) → Día y hora → Confirmar.
// Solo se ofrecen horarios realmente libres (los calcula el API); al confirmar se aparta el horario.
import van from "vanjs-core";
import Icon from "../../ui/Icon.js";
import { formatPrice, whatsappLink } from "../../core/format.js";
import { canChooseStaff, getUsedCategories, getVisibleServices, isBookingOpen } from "../../core/siteSelectors.js";
import { dayParts, formatDuration, formatLongDate, formatTime, fromMinutes, toMinutes } from "../../core/time.js";
import { MAX, filters, formatPhone } from "../../core/textRules.js";
import { back, href } from "../router.js";
import CompactPicker from "./ServicePicker.js";
import BookingSuccess from "./BookingSuccess.js";
import {
  autoPickDate,
  availableStaff,
  bookableDays,
  chooseDate,
  chooseStaff,
  customer,
  customerProblems,
  date,
  direction,
  errorMessage,
  forOther,
  goNext,
  goTo,
  goToStep,
  isApproximate,
  receipt,
  selected,
  selectedServices,
  setForOther,
  slots,
  slotsReason,
  slotsStatus,
  staffId,
  step,
  steps,
  submit,
  submitting,
  time,
  totalDuration,
  totalPrice,
  usesProfile,
} from "./bookingStore.js";
import { fullPhone, identity } from "../profile/profileStore.js";
import ActionBar from "../components/ActionBar.js";
import CustomerFields, { Field } from "../components/CustomerFields.js";
import { Avatar, Container, EmptyState, Spinner } from "../components/ui.js";
import { isolate } from "../components/isolate.js";

const { section, div, p, h1, h2, span, button, textarea, a } = van.tags;

const STEP_LABELS = { services: "Servicios", staff: "Con quién", datetime: "Día y hora", confirm: "Confirmar" };

function Progress() {
  return div(
    { class: "grid gap-2", style: `grid-template-columns: repeat(${steps().length}, minmax(0, 1fr))` },
    steps().map((key, index) =>
      button(
        { type: "button", class: "text-left disabled:cursor-default", disabled: () => index >= step.val, onclick: () => goTo(index) },
        span({ class: () => `block h-1 rounded-full transition-colors duration-500 ${index <= step.val ? "bg-primary" : "bg-foreground/10"}` }),
        span({ class: () => `kicker mt-2 block truncate text-[9px] ${index === step.val ? "text-foreground" : "text-muted"}` }, STEP_LABELS[key]),
      ),
    ),
  );
}

/** Píldora con el resumen de lo elegido: «Corte + Barba · 1 h 15 min». */
const SummaryPill = () =>
  () =>
    selected.val.length
      ? p(
          { class: "kicker mt-4 inline-flex max-w-full items-center gap-2 rounded-button bg-accent-soft px-3 py-1.5 text-[10px]" },
          Icon("scissors", "size-3.5 shrink-0"),
          span({ class: "truncate" }, `${selectedServices().map((service) => service.name).join(" + ")} · ${formatDuration(totalDuration())}`),
        )
      : span();

function Footer(site, { label: text, disabled, onclick, busy = () => false }) {
  return ActionBar({
    label: () => (isApproximate() ? "Total aprox." : "Total"),
    value: () => formatPrice(site.business, totalPrice()),
    trailing: button({ type: "button", class: "btn-primary shrink-0", disabled: () => disabled() || busy(), onclick }, () => (busy() ? Spinner("size-5 border-white/30 border-t-white") : span(text)), () => (busy() ? span() : Icon("arrowRight", "size-4"))),
  });
}

// ── Paso 1: servicios ────────────────────────────────────────────────────────────────────────────
function ServicesStep(site) {
  return div(
    h2({ class: "text-2xl font-bold" }, "¿Qué te vas a hacer?"),
    p({ class: "mt-1 text-sm text-muted" }, "Puedes elegir varios servicios para la misma cita."),
    div({ class: "mt-5" }, CompactPicker(site, getVisibleServices(site), getUsedCategories(site))),
    Footer(site, { label: "Continuar", disabled: () => !selected.val.length, onclick: goNext }),
  );
}

// ── Paso 2: con quién ────────────────────────────────────────────────────────────────────────────
function StaffOption({ id, title, subtitle, avatar, extra }) {
  return button(
    {
      type: "button",
      "aria-pressed": () => String(staffId.val === id),
      onclick: () => chooseStaff(id),
      class: () =>
        `plate flex w-full items-center gap-3 p-3.5 text-left transition ${staffId.val === id ? "border-primary ring-2 ring-primary/30" : "hover:border-foreground/20"}`,
    },
    avatar,
    div({ class: "min-w-0 flex-1" }, p({ class: "font-semibold" }, title), subtitle ? p({ class: "text-xs text-muted" }, subtitle) : null, extra),
    span({ class: () => `grid size-6 shrink-0 place-items-center rounded-full border-2 transition ${staffId.val === id ? "border-primary bg-primary text-on-primary" : "border-foreground/20"}` }, () =>
      staffId.val === id ? Icon("check", "size-3.5") : span(),
    ),
  );
}

function StaffStep(site) {
  const team = availableStaff();
  if (staffId.val !== "any" && !team.some((member) => member.id === staffId.val)) staffId.val = site.booking.allowAnyStaff ? "any" : (team[0]?.id ?? "any");
  if (!site.booking.allowAnyStaff && staffId.val === "any" && team[0]) staffId.val = team[0].id;
  return div(
    h2({ class: "text-2xl font-bold" }, "¿Con quién te atiendes?"),
    SummaryPill(),
    team.length
      ? div(
          { class: "mt-5 space-y-2.5" },
          site.booking.allowAnyStaff && team.length > 1
            ? StaffOption({ id: "any", title: "Sin preferencia", subtitle: "Te asignamos a quien tenga el horario libre", avatar: span({ class: "grid size-14 shrink-0 place-items-center rounded-full bg-accent-soft text-accent" }, Icon("sparkle", "size-6")) })
            : null,
          team.map((member) =>
            StaffOption({
              id: member.id,
              title: member.name,
              subtitle: member.role,
              avatar: Avatar(member, "size-14"),
              extra: member.badge ? span({ class: "kicker mt-1 inline-block rounded bg-accent-soft px-1.5 py-0.5 text-[9px] text-accent" }, member.badge) : null,
            }),
          ),
        )
      : div({ class: "mt-5" }, EmptyState("users", "Nadie realiza todos esos servicios juntos", "Prueba quitando alguno o reserva cada servicio por separado.", button({ type: "button", class: "btn-secondary", onclick: () => goToStep("services") }, "Cambiar servicios"))),
    Footer(site, { label: "Continuar", disabled: () => !team.length, onclick: goNext }),
  );
}

// ── Paso 3: día y hora ───────────────────────────────────────────────────────────────────────────
const PERIODS = [
  { label: "Mañana", icon: "sun", test: (minutes) => minutes < 12 * 60 },
  { label: "Tarde", icon: "coffee", test: (minutes) => minutes >= 12 * 60 && minutes < 18 * 60 },
  { label: "Noche", icon: "moon", test: (minutes) => minutes >= 18 * 60 },
];

function DateTimeStep(site) {
  const locale = site.business.locale;
  const days = bookableDays();
  if (!date.val || !days.some((day) => day.value === date.val && !day.closed)) autoPickDate();
  else if (slotsStatus.val === "idle") chooseDate(date.val);

  return div(
    h2({ class: "text-2xl font-bold" }, "Elige día y hora"),
    SummaryPill(),
    div(
      { class: "no-scrollbar -mx-4 mt-5 flex snap-x gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0" },
      days.map((day) => {
        const parts = dayParts(day.value, locale);
        return button(
          {
            type: "button",
            disabled: day.closed,
            "aria-pressed": () => String(date.val === day.value),
            "aria-label": formatLongDate(day.value, locale),
            onclick: () => chooseDate(day.value),
            class: () =>
              `flex w-16 shrink-0 snap-start flex-col items-center rounded-card border py-3 transition disabled:cursor-not-allowed disabled:opacity-35 ${
                date.val === day.value ? "border-primary bg-primary text-on-primary shadow-lg" : "border-foreground/10 bg-surface hover:border-foreground/30"
              }`,
          },
          span({ class: "kicker text-[9px] opacity-80" }, day.offset === 0 ? "Hoy" : parts.weekday),
          span({ class: "tabular mt-1 text-xl font-bold" }, parts.day),
          span({ class: "text-[10px] opacity-70" }, parts.month),
        );
      }),
    ),
    () => {
      if (!date.val) return EmptyState("calendar", "No hay días disponibles", "Escríbenos para encontrar un espacio.");
      if (slotsStatus.val === "loading") return div({ class: "grid h-48 place-items-center" }, Spinner());
      if (slotsStatus.val === "error") return div({ class: "mt-4 rounded-card bg-red-50 p-4 text-sm text-red-700" }, slotsReason.val);
      const list = slots.val;
      if (!list.length) {
        const whatsapp = whatsappLink(site.business, `Hola, busco un espacio el ${formatLongDate(date.val, locale)}.`);
        return div({ class: "mt-4" }, EmptyState("clock", slotsReason.val || "Sin horarios libres", canChooseStaff(site) ? "Prueba con otro día o con otra persona." : "Prueba con otro día.", whatsapp ? a({ href: whatsapp, target: "_blank", rel: "noopener", class: "btn-soft" }, Icon("chat", "size-4"), "Preguntar por WhatsApp") : null));
      }
      return div(
        { class: "mt-4 space-y-5" },
        PERIODS.map((period) => {
          const items = list.filter((slot) => period.test(toMinutes(slot.time)));
          if (!items.length) return null;
          return div(
            p({ class: "kicker flex items-center gap-2 text-[10px] text-muted" }, Icon(period.icon, "size-4"), period.label),
            div(
              { class: "mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5" },
              items.map((slot) =>
                button(
                  {
                    type: "button",
                    "aria-pressed": () => String(time.val === slot.time),
                    onclick: () => (time.val = slot.time),
                    class: () =>
                      `tabular h-11 rounded-button border text-sm font-semibold transition active:scale-95 ${
                        time.val === slot.time ? "border-primary bg-primary text-on-primary" : "border-foreground/12 bg-surface hover:border-foreground/40"
                      }`,
                  },
                  formatTime(slot.time, locale),
                ),
              ),
            ),
          );
        }),
        () =>
          time.val
            ? p({ class: "flex items-center gap-2 text-sm text-muted" }, Icon("clock", "size-4"), `Duración estimada: ${formatDuration(totalDuration())} · terminas ${formatTime(fromMinutes(toMinutes(time.val) + totalDuration()), locale)}`)
            : span(),
      );
    },
    Footer(site, { label: "Continuar", disabled: () => !time.val, onclick: goNext }),
  );
}

// ── Paso 4: confirmar ────────────────────────────────────────────────────────────────────────────
/** Quién recibe la cita: el perfil guardado (sin volver a escribir nada) o el formulario. */
function CustomerSection(site, problems) {
  const linkClass = "kicker shrink-0 text-[10px] text-accent underline";
  return isolate(
    () => (usesProfile() ? identity.val : null),
    (profile) => {
      if (profile) {
        return div(
          { class: "plate flex items-center gap-3 p-4" },
          span({ class: "grid size-11 shrink-0 place-items-center rounded-full bg-accent-soft text-accent" }, Icon("user", "size-5")),
          div(
            { class: "min-w-0 flex-1" },
            p({ class: "truncate text-sm font-semibold" }, profile.name),
            p({ class: "tabular text-xs text-muted" }, formatPhone(fullPhone(profile))),
            profile.email ? p({ class: "truncate text-xs text-muted" }, profile.email) : null,
          ),
          button({ type: "button", class: linkClass, onclick: () => setForOther(true) }, "Es para otra persona"),
        );
      }
      return div(
        forOther.val
          ? div(
              { class: "mb-4 flex items-center justify-between gap-3" },
              p({ class: "text-sm font-semibold" }, "Datos de la otra persona"),
              button({ type: "button", class: linkClass, onclick: () => setForOther(false) }, "Usar mis datos"),
            )
          : null,
        CustomerFields({ value: customer, problems, requireEmail: site.booking.requireEmail }),
        forOther.val ? null : p({ class: "mt-3 text-xs text-muted" }, "Guardamos tus datos en este dispositivo para que no los escribas otra vez."),
      );
    },
  );
}

function ConfirmStep(site) {
  const locale = site.business.locale;
  const touched = van.state(false);
  const problems = () => (touched.val ? customerProblems() : {});
  const updateNotes = (event) => {
    const value = filters.safeText(event.target.value);
    if (value !== event.target.value) event.target.value = value;
    customer.val = { ...customer.rawVal, notes: value };
  };
  const member = site.staff.find((item) => item.id === staffId.val);
  const services = selectedServices();

  return div(
    h2({ class: "text-2xl font-bold" }, "Confirma tu cita"),
    div(
      { class: "plate mt-5 overflow-hidden" },
      div(
        { class: "space-y-2.5 p-4" },
        services.map((service) =>
          div(
            { class: "flex items-baseline justify-between gap-3 text-sm" },
            span({ class: "font-medium" }, service.name, span({ class: "ml-2 text-xs text-muted" }, formatDuration(service.durationMin))),
            span({ class: "tabular font-semibold" }, formatPrice(site.business, service.price, service.priceFrom)),
          ),
        ),
      ),
      div(
        { class: "flex items-center gap-3 border-t border-foreground/8 bg-accent-soft/40 p-4" },
        member ? Avatar(member, "size-11") : span({ class: "grid size-11 place-items-center rounded-full bg-accent-soft text-accent" }, Icon("sparkle")),
        div(
          { class: "min-w-0 flex-1" },
          p({ class: "text-sm font-semibold" }, member ? member.name : canChooseStaff(site) ? "Sin preferencia" : site.business.name),
          p({ class: "text-xs text-muted" }, `${formatLongDate(date.val, locale)} · ${formatTime(time.val, locale)} – ${formatTime(fromMinutes(toMinutes(time.val) + totalDuration()), locale)}`),
        ),
        button({ type: "button", class: "kicker text-[10px] text-accent underline", onclick: () => goToStep("datetime") }, "Cambiar"),
      ),
      div(
        { class: "flex items-center justify-between border-t border-foreground/8 p-4" },
        span({ class: "text-sm text-muted" }, isApproximate() ? "Total aproximado · pagas en el local" : "Total · pagas en el local"),
        span({ class: "tabular text-xl font-bold text-accent" }, formatPrice(site.business, totalPrice())),
      ),
    ),

    div(
      { class: "mt-6 space-y-4" },
      CustomerSection(site, problems),
      Field("Notas para tu estilista (opcional)", textarea({ class: "field h-auto min-h-24 py-3", maxlength: MAX.NOTES, value: customer.val.notes, placeholder: "Ej. quiero un fade medio, traigo foto de referencia…", oninput: updateNotes })),
    ),
    site.loyalty.enabled
      ? p({ class: "mt-5 flex items-center gap-2 rounded-card bg-accent-soft/60 p-3 text-sm" }, Icon("stamp", "size-5 shrink-0 text-accent"), `Esta visita suma 1 sello a tu tarjeta (${site.loyalty.stampsRequired} = ${site.loyalty.rewardText.toLowerCase()}).`)
      : null,
    site.booking.policy ? p({ class: "mt-4 flex items-start gap-2 text-xs text-muted" }, Icon("shield", "size-4 shrink-0"), site.booking.policy) : null,
    () => (errorMessage.val ? p({ class: "mt-4 rounded-card bg-red-50 p-3 text-sm text-red-700", role: "alert" }, errorMessage.val) : span()),
    Footer(site, {
      label: "Confirmar cita",
      disabled: () => false,
      busy: () => submitting.val,
      onclick: async () => {
        touched.val = true;
        if (Object.keys(customerProblems()).length) return;
        const ok = await submit();
        if (!ok && !time.val) goToStep("datetime");
        window.scrollTo({ top: 0, behavior: "smooth" });
      },
    }),
  );
}

const RENDER = { services: ServicesStep, staff: StaffStep, datetime: DateTimeStep, confirm: ConfirmStep };

export default function BookingPage(site) {
  if (!isBookingOpen(site)) {
    const whatsapp = whatsappLink(site.business, "Hola, quiero agendar una cita.");
    return Container(div({ class: "py-10" }, EmptyState("calendar", "Por ahora agendamos por WhatsApp", "Escríbenos y te damos el primer espacio disponible.", whatsapp ? a({ href: whatsapp, target: "_blank", rel: "noopener", class: "btn-primary" }, Icon("chat", "size-4"), "Escribir por WhatsApp") : null)));
  }

  return section(
    { class: "pb-28 pt-2" },
    Container(
      div(
        { class: "mx-auto max-w-2xl" },
        () => {
          if (receipt.val) return BookingSuccess(site, receipt.val);
          return div(
            div(
              { class: "flex items-center gap-3" },
              button({ type: "button", onclick: () => (step.val > 0 ? goTo(step.val - 1) : back()), class: "grid size-10 place-items-center rounded-full hover:bg-foreground/5", "aria-label": "Regresar" }, Icon("arrowLeft", "size-5")),
              h1({ class: "text-lg font-bold" }, "Reservar cita"),
            ),
            div({ class: "mt-3" }, Progress()),
            isolate(
              () => steps()[step.val],
              (key) => div({ class: `mt-6 ${direction.rawVal === "next" ? "animate-step-next" : "animate-step-back"}` }, RENDER[key](site)),
            ),
          );
        },
      ),
    ),
  );
}

export { href };
