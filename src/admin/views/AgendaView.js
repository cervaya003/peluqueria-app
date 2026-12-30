// Agenda: citas del día (calendario por estilista en escritorio, lista en celular) o de la semana.
// Tocar una cita abre su detalle: estado, contacto, tarjeta de lealtad, recompensa y notas internas.
import van from "vanjs-core";
import Icon from "../../ui/Icon.js";
import { formatPrice } from "../../core/format.js";
import { addDays, formatDuration, formatLongDate, formatTime, toMinutes, zonedNow } from "../../core/time.js";
import { formatPhone } from "../../core/textRules.js";
import { syncDialog } from "../../site/dialog.js";
import { getBookableStaff, shopMember } from "../../core/siteSelectors.js";
import { adminStore } from "../adminStore.js";
import {
  agendaDate,
  agendaMode,
  agendaStatus,
  appointments,
  applyReward,
  busy,
  busyAction,
  changeStatus,
  fetchCustomer,
  hasMoreUpcoming,
  loadAgenda,
  loadMoreUpcoming,
  openDay,
  refreshAfterStamp,
  saveInternalNotes,
  selectedAppointment,
  selectedNumber,
  setDate,
  setMode,
  setStaffFilter,
  shiftDate,
  staffFilter,
  todayIso,
  upcomingTotal,
  weekStart,
} from "../agendaStore.js";
import ActionIcon from "../components/ActionIcon.js";
import LoyaltyPanel from "../components/LoyaltyPanel.js";
import NewAppointmentDialog, { openNewAppointment } from "./NewAppointmentDialog.js";

const { div, section, header, h1, h2, p, span, button, select, option, input, textarea, dialog, a } = van.tags;

const HOUR_PX = 72;

export const STATUS = {
  pending: { label: "Por confirmar", chip: "bg-amber-100 text-amber-800", block: "border-amber-400 bg-amber-50", dot: "bg-amber-500" },
  confirmed: { label: "Confirmada", chip: "bg-sky-100 text-sky-800", block: "border-sky-500 bg-sky-50", dot: "bg-sky-500" },
  completed: { label: "Completada", chip: "bg-emerald-100 text-emerald-800", block: "border-emerald-500 bg-emerald-50", dot: "bg-emerald-500" },
  cancelled: { label: "Cancelada", chip: "bg-zinc-200 text-zinc-600", block: "border-zinc-300 bg-zinc-100 opacity-60 line-through", dot: "bg-zinc-400" },
  no_show: { label: "No asistió", chip: "bg-red-100 text-red-700", block: "border-red-400 bg-red-50", dot: "bg-red-500" },
};

const ACTIONS = {
  confirmed: { label: "Confirmar", icon: "check", class: "btn-secondary" },
  completed: { label: "Completada", icon: "circleCheck", class: "btn-primary bg-emerald-600 hover:bg-emerald-700" },
  no_show: { label: "No asistió", icon: "ban", class: "btn-secondary text-red-600" },
  cancelled: { label: "Cancelar", icon: "circleX", class: "btn-secondary text-red-600" },
};

const business = () => adminStore.draft.rawVal?.business ?? { locale: "es-MX", currency: "MXN" };
const site = () => adminStore.draft.rawVal;
// Si nadie recibe citas, la agenda es del negocio (una sola columna con su nombre).
const staffList = () => {
  const current = site();
  if (!current) return [];
  return getBookableStaff(current).length ? current.staff : [...current.staff, shopMember(current)];
};
const isActive = (item) => item.status !== "cancelled";

/** Resumen del día o la semana. En «Próximas» no: la lista llega por partes y los totales engañarían. */
function Kpis() {
  return () => {
    if (agendaMode.val === "upcoming") return div({ class: "hidden" });
    const list = appointments.val;
    const active = list.filter(isActive);
    const income = active.filter((item) => item.status !== "no_show").reduce((sum, item) => sum + item.total - (item.reward?.amount ?? 0), 0);
    const cards = [
      ["calendar", "Citas", active.length],
      ["coin", "Ingresos estimados", formatPrice(business(), income)],
      ["clock", "Por confirmar", list.filter((item) => item.status === "pending").length],
      ["circleCheck", "Completadas", list.filter((item) => item.status === "completed").length],
    ];
    return div(
      { class: "grid grid-cols-2 gap-2 lg:grid-cols-4" },
      cards.map(([icon, label, value]) =>
        div({ class: "rounded-2xl border border-zinc-200 bg-white p-3.5" }, p({ class: "flex items-center gap-1.5 text-xs text-zinc-500" }, Icon(icon, "size-3.5"), label), p({ class: "mt-1 text-xl font-semibold tabular-nums" }, value)),
      ),
    );
  };
}

function Toolbar() {
  const today = todayIso();
  return header(
    { class: "flex flex-wrap items-center gap-2" },
    div(
      { class: "flex rounded-xl border border-zinc-200 bg-white p-1" },
      [
        ["upcoming", "Próximas"],
        ["day", "Día"],
        ["week", "Semana"],
      ].map(([mode, label]) => button({ type: "button", "aria-pressed": () => String(agendaMode.val === mode), onclick: () => setMode(mode), class: () => `rounded-lg px-2 py-1.5 text-sm font-medium transition sm:px-3 ${agendaMode.val === mode ? "bg-zinc-900 text-white" : "text-zinc-600 hover:text-zinc-900"}` }, label)),
    ),
    // En celular queda junto a las vistas; en escritorio, al final de la barra.
    button({ type: "button", class: "btn-primary ml-auto sm:order-last", onclick: () => openNewAppointment() }, Icon("plus", "size-4"), "Nueva cita"),
    // La fecha solo hace falta al buscar por día o por semana.
    div(
      { class: () => (agendaMode.val === "upcoming" ? "hidden" : "flex w-full items-center gap-2 sm:w-auto") },
      div(
        { class: "flex items-center gap-1 rounded-xl border border-zinc-200 bg-white p-1 max-sm:flex-1 max-sm:justify-between" },
        button({ type: "button", class: "btn-icon", "aria-label": "Anterior", onclick: () => shiftDate(-1) }, Icon("chevronLeft", "size-4")),
        input({ type: "date", class: "h-8 rounded-lg px-2 text-sm font-medium outline-none", value: () => agendaDate.val, onchange: (event) => event.target.value && setDate(event.target.value) }),
        button({ type: "button", class: "btn-icon", "aria-label": "Siguiente", onclick: () => shiftDate(1) }, Icon("chevronRight", "size-4")),
      ),
      button({ type: "button", class: "btn-secondary", disabled: () => agendaDate.val === today && agendaMode.val === "day", onclick: () => openDay(todayIso()) }, "Hoy"),
    ),
    div(
      { class: "flex w-full items-center gap-2 sm:w-auto" },
      select(
        { class: "field-input min-w-0 flex-1 sm:w-auto sm:flex-none", onchange: (event) => setStaffFilter(event.target.value), "aria-label": "Filtrar por persona" },
        option({ value: "" }, "Todo el equipo"),
        staffList().map((member) => option({ value: member.id, selected: staffFilter.rawVal === member.id }, member.name)),
      ),
      button({ type: "button", class: "btn-icon border border-zinc-200 bg-white", title: "Actualizar", "aria-label": "Actualizar", onclick: () => loadAgenda() }, Icon("refresh", "size-4")),
    ),
  );
}

/** Cita en la semana: en vertical, para que el nombre quepa en columnas angostas. */
function WeekCard(item) {
  const status = STATUS[item.status] ?? STATUS.confirmed;
  return button(
    { type: "button", title: status.label, onclick: () => (selectedNumber.val = item.number), class: `block w-full rounded-lg border-l-4 px-2 py-1.5 text-left transition hover:shadow-md ${status.block}` },
    p({ class: "text-xs text-zinc-500 tabular-nums" }, formatTime(item.time, business().locale)),
    p({ class: "truncate text-sm font-semibold" }, item.customer.name),
    p({ class: "truncate text-xs text-zinc-500" }, item.services.map((service) => service.name).join(" + ")),
  );
}

/** Tarjeta de cita (lista del día en celular). */
function AppointmentRow(item) {
  const status = STATUS[item.status] ?? STATUS.confirmed;
  return button(
    { type: "button", onclick: () => (selectedNumber.val = item.number), class: `flex w-full items-start gap-3 rounded-xl border border-zinc-200 bg-white p-3 text-left transition hover:border-zinc-400 ${item.status === "cancelled" ? "opacity-60" : ""}` },
    div({ class: "w-14 shrink-0 text-right" }, p({ class: "text-sm font-semibold tabular-nums" }, formatTime(item.time, business().locale)), p({ class: "text-[11px] text-zinc-400 tabular-nums" }, formatTime(item.endTime, business().locale))),
    span({ class: `mt-1.5 size-2 shrink-0 rounded-full ${status.dot}` }),
    div(
      { class: "min-w-0 flex-1" },
      p({ class: "truncate text-sm font-semibold" }, item.customer.name),
      p({ class: "truncate text-xs text-zinc-500" }, item.services.map((service) => service.name).join(" + ")),
      p({ class: "mt-0.5 truncate text-xs text-zinc-400" }, `con ${item.staff.name}`),
    ),
    span({ class: `shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${status.chip}` }, status.label),
  );
}

/** Calendario del día: columnas por persona, filas por hora. */
function DayTimeline() {
  return () => {
    const draft = site();
    if (!draft) return div();
    const list = appointments.val;
    const day = draft.schedule.days.find((item) => item.day === new Date(`${agendaDate.val}T12:00:00Z`).getUTCDay());
    const starts = list.map((item) => toMinutes(item.time));
    const ends = list.map((item) => toMinutes(item.endTime));
    const open = Math.min(day?.open ? toMinutes(day.from) : 9 * 60, ...starts);
    const close = Math.max(day?.open ? toMinutes(day.to) : 20 * 60, ...ends);
    const from = Math.floor(open / 60) * 60;
    const to = Math.ceil(close / 60) * 60;
    const columns = staffFilter.val ? staffList().filter((member) => member.id === staffFilter.val) : staffList().filter((member) => (member.active !== false && member.bookable !== false) || list.some((item) => item.staff.id === member.id));
    const extra = [...new Set(list.map((item) => item.staff.id))].filter((id) => !columns.some((member) => member.id === id)).map((id) => ({ id, name: list.find((item) => item.staff.id === id).staff.name }));
    const allColumns = [...columns, ...extra];
    const hours = Array.from({ length: (to - from) / 60 + 1 }, (_, index) => from + index * 60);
    const height = ((to - from) / 60) * HOUR_PX;
    const isToday = agendaDate.val === todayIso();
    const nowMinutes = zonedNow(draft.business.timeZone).minutes;

    return div(
      { class: "overflow-x-auto rounded-2xl border border-zinc-200 bg-white" },
      div(
        { class: "min-w-fit", style: `min-width:${80 + allColumns.length * 180}px` },
        div(
          { class: "sticky top-0 z-10 flex border-b border-zinc-200 bg-white" },
          div({ class: "w-16 shrink-0" }),
          allColumns.map((member) =>
            div(
              { class: "flex flex-1 items-center gap-2 border-l border-zinc-100 px-3 py-2.5" },
              member.photoUrl ? van.tags.img({ src: member.photoUrl.includes("unsplash") ? `${member.photoUrl}?w=80&h=80&fit=crop` : member.photoUrl, alt: "", class: "size-7 rounded-full object-cover" }) : span({ class: "grid size-7 place-items-center rounded-full bg-zinc-100 text-xs" }, member.name[0]),
              span({ class: "truncate text-sm font-semibold" }, member.name),
              span({ class: "ml-auto text-xs text-zinc-400" }, list.filter((item) => item.staff.id === member.id && isActive(item)).length),
            ),
          ),
        ),
        div(
          { class: "relative mt-3 mb-2 flex", style: `height:${height}px` },
          div(
            { class: "relative w-16 shrink-0" },
            hours.map((minutes) => span({ class: "absolute right-2 -translate-y-1/2 text-[11px] text-zinc-400 tabular-nums", style: `top:${((minutes - from) / 60) * HOUR_PX}px` }, formatTime(`${String(minutes / 60).padStart(2, "0")}:00`, business().locale))),
          ),
          allColumns.map((member) =>
            div(
              { class: "relative flex-1 border-l border-zinc-100" },
              hours.map((minutes) => span({ class: "absolute inset-x-0 border-t border-zinc-100", style: `top:${((minutes - from) / 60) * HOUR_PX}px` })),
              day?.breakFrom ? span({ class: "absolute inset-x-0 bg-[repeating-linear-gradient(45deg,#f4f4f5,#f4f4f5_6px,#fafafa_6px,#fafafa_12px)]", style: `top:${((toMinutes(day.breakFrom) - from) / 60) * HOUR_PX}px;height:${((toMinutes(day.breakTo) - toMinutes(day.breakFrom)) / 60) * HOUR_PX}px` }) : null,
              list
                .filter((item) => item.staff.id === member.id)
                .map((item) => {
                  const status = STATUS[item.status] ?? STATUS.confirmed;
                  const top = ((toMinutes(item.time) - from) / 60) * HOUR_PX;
                  const blockHeight = Math.max(28, (item.durationMin / 60) * HOUR_PX - 3);
                  return button(
                    {
                      type: "button",
                      onclick: () => (selectedNumber.val = item.number),
                      class: `absolute inset-x-1.5 overflow-hidden rounded-lg border-l-4 px-2 py-1 text-left shadow-sm transition hover:shadow-md ${status.block}`,
                      style: `top:${top + 1}px;height:${blockHeight}px`,
                    },
                    p({ class: "truncate text-xs font-semibold text-zinc-900" }, item.customer.name, item.reward ? " 🎁" : ""),
                    blockHeight > 40 ? p({ class: "truncate text-[11px] text-zinc-600" }, item.services.map((service) => service.name).join(" + ")) : null,
                    blockHeight > 56 ? p({ class: "truncate text-[11px] text-zinc-400 tabular-nums" }, `${formatTime(item.time, business().locale)} – ${formatTime(item.endTime, business().locale)}`) : null,
                  );
                }),
            ),
          ),
          isToday && nowMinutes >= from && nowMinutes <= to ? span({ class: "pointer-events-none absolute inset-x-0 left-16 border-t-2 border-red-500", style: `top:${((nowMinutes - from) / 60) * HOUR_PX}px` }) : null,
        ),
      ),
    );
  };
}

/** Al llegar al final de la lista pide las siguientes; tocar el botón hace lo mismo. */
let endObserver;
function LoadMore() {
  const node = button({ type: "button", class: "btn-secondary w-full", onclick: () => loadMoreUpcoming() }, "Ver más citas");
  endObserver?.disconnect();
  endObserver = new IntersectionObserver((entries, observer) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    loadMoreUpcoming();
  });
  endObserver.observe(node);
  return node;
}

function dayLabel(date) {
  const today = todayIso();
  const long = formatLongDate(date, business().locale, { year: date.slice(0, 4) !== today.slice(0, 4) });
  if (date === today) return `Hoy · ${long}`;
  return date === addDays(today, 1) ? `Mañana · ${long}` : long;
}

/** Todas las citas programadas, de la más cercana a la más lejana, separadas por día. */
function UpcomingView() {
  return div(() => {
    const list = appointments.val;
    if (!list.length) return Empty("No hay citas programadas", "Cuando alguien reserve, su cita aparece aquí. Las de días pasados están en «Día» y «Semana».");
    const dates = [...new Set(list.map((item) => item.date))];
    return div(
      { class: "max-w-3xl space-y-5" },
      dates.map((date) =>
        div(
          h2({ class: "mb-2 text-sm font-semibold text-zinc-700" }, dayLabel(date)),
          div({ class: "space-y-2" }, list.filter((item) => item.date === date).map(AppointmentRow)),
        ),
      ),
      hasMoreUpcoming() ? LoadMore() : null,
    );
  });
}

function DayView() {
  return div(
    { class: "space-y-3" },
    div({ class: "hidden md:block" }, DayTimeline()),
    div({ class: "space-y-2 md:hidden" }, () => {
      const list = appointments.val;
      return list.length ? div({ class: "space-y-2" }, list.map((item) => AppointmentRow(item))) : Empty();
    }),
  );
}

function WeekView() {
  // Siempre un elemento: si se devolviera la función sola, VanJS la imprimiría como texto.
  return div(() => {
    const start = weekStart(agendaDate.val);
    const list = appointments.val;
    const today = todayIso();
    return div(
      { class: "grid gap-3 lg:grid-cols-7" },
      Array.from({ length: 7 }, (_, index) => {
        const date = addDays(start, index);
        const items = list.filter((item) => item.date === date);
        const count = items.filter(isActive).length;
        return div(
          { class: `min-w-0 rounded-2xl border bg-white p-2 ${date === today ? "border-zinc-900" : "border-zinc-200"}` },
          button(
            { type: "button", class: "w-full rounded-lg px-1 py-1 text-left hover:bg-zinc-50", onclick: () => openDay(date) },
            p({ class: "text-xs font-medium text-zinc-500" }, formatLongDate(date, business().locale).split(" ")[0].replace(",", "")),
            p({ class: "text-lg font-semibold tabular-nums" }, Number(date.slice(8)), span({ class: "ml-1.5 text-xs font-normal text-zinc-400" }, `${count} ${count === 1 ? "cita" : "citas"}`)),
          ),
          items.length ? div({ class: "mt-2 space-y-1.5" }, items.map(WeekCard)) : null,
        );
      }),
    );
  });
}

const Empty = (title = "No hay citas", hint = "Las reservas en línea aparecen aquí al instante.") =>
  div(
    { class: "rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center" },
    Icon("calendar", "mx-auto size-8 text-zinc-300"),
    p({ class: "mt-3 text-sm font-medium text-zinc-700" }, title),
    p({ class: "mt-1 text-xs text-zinc-400" }, hint),
  );

/** Detalle de la cita: hoja que sube desde abajo en celular, panel lateral en escritorio. */
function AppointmentDrawer() {
  const close = () => (selectedNumber.val = 0);

  return syncDialog(
    dialog(
      { class: "sheet-dialog m-0 ms-auto h-dvh max-h-dvh w-full max-w-md overflow-y-auto overscroll-contain max-sm:mt-auto max-sm:h-fit max-sm:max-h-[92dvh] max-sm:max-w-none max-sm:rounded-t-2xl bg-zinc-50 p-0 shadow-2xl backdrop:bg-black/40" },
      () => {
        const item = selectedAppointment.val;
        if (!item) return div();
        const status = STATUS[item.status] ?? STATUS.confirmed;
        const locale = business().locale;
        const notes = van.state(item.internalNotes ?? "");
        // Tarjeta de lealtad del cliente: se pide al abrir el detalle.
        const loyalty = van.state(null);
        fetchCustomer(item.customer.phone).then((detail) => (loyalty.val = detail?.customer ?? false));
        const phoneDigits = item.customer.phone.replace(/\D/g, "");
        return div(
          { class: "flex min-h-full flex-col" },
          div(
            { class: "sticky top-0 z-10 flex items-center justify-between border-b border-zinc-200 bg-white px-5 py-4" },
            div(p({ class: "text-xs text-zinc-500" }, `Folio ${item.folio}${item.source === "admin" ? " · registrada en el panel" : ""}`), h2({ class: "text-lg font-semibold" }, item.customer.name)),
            button({ type: "button", class: "btn-icon", onclick: close, "aria-label": "Cerrar" }, Icon("close", "size-5")),
          ),
          div(
            { class: "flex-1 space-y-4 p-5" },
            span({ class: `inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${status.chip}` }, status.label),
            div(
              { class: "rounded-2xl border border-zinc-200 bg-white p-4" },
              p({ class: "text-sm font-semibold" }, formatLongDate(item.date, locale, { year: true })),
              p({ class: "text-sm text-zinc-600 tabular-nums" }, `${formatTime(item.time, locale)} – ${formatTime(item.endTime, locale)} · ${formatDuration(item.durationMin)}`),
              p({ class: "mt-1 text-sm text-zinc-600" }, `Con ${item.staff.name}${item.staff.assigned ? " (asignado automáticamente)" : ""}`),
              div(
                { class: "mt-3 space-y-1 border-t border-zinc-100 pt-3" },
                item.services.map((service) => div({ class: "flex justify-between text-sm" }, span(service.name), span({ class: "tabular-nums" }, formatPrice(business(), service.price, service.priceFrom)))),
                item.reward ? div({ class: "flex justify-between text-sm text-emerald-700" }, span(`🎁 ${item.reward.text}`), span({ class: "tabular-nums" }, `−${formatPrice(business(), item.reward.amount)}`)) : null,
                div({ class: "flex justify-between pt-1 text-base font-semibold" }, span("Total"), span({ class: "tabular-nums" }, formatPrice(business(), item.total - (item.reward?.amount ?? 0)))),
              ),
              item.notes ? p({ class: "mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900" }, `📝 ${item.notes}`) : null,
            ),
            div(
              { class: "rounded-2xl border border-zinc-200 bg-white p-4" },
              p({ class: "text-sm font-semibold" }, formatPhone(item.customer.phone)),
              item.customer.email ? p({ class: "text-sm text-zinc-500" }, item.customer.email) : null,
              div(
                { class: "mt-3 grid grid-cols-2 gap-2" },
                a({ href: `https://wa.me/${phoneDigits}?text=${encodeURIComponent(`Hola ${item.customer.name.split(" ")[0]}, te escribimos de ${business().name} sobre tu cita del ${formatLongDate(item.date, locale)} a las ${formatTime(item.time, locale)}.`)}`, target: "_blank", rel: "noopener", class: "btn-secondary" }, Icon("chat", "size-4"), "WhatsApp"),
                a({ href: `tel:${item.customer.phone}`, class: "btn-secondary" }, Icon("call", "size-4"), "Llamar"),
              ),
            ),
            () => {
              const customer = loyalty.val;
              const config = site()?.loyalty;
              if (!config?.enabled) return div();
              if (customer === null) return div({ class: "rounded-2xl border border-zinc-200 bg-white p-4 text-sm text-zinc-400" }, "Cargando tarjeta de lealtad…");
              if (customer === false) return div({ class: "rounded-2xl border border-zinc-200 bg-white p-4 text-sm text-zinc-400" }, "Sin tarjeta de lealtad todavía.");
              const canReward = customer.rewardsAvailable > 0 && !item.reward && ["pending", "confirmed", "completed"].includes(item.status);
              return LoyaltyPanel({
                customer,
                config,
                appointment: item,
                onChange: (updated) => {
                  loyalty.val = updated;
                  refreshAfterStamp(updated.phone);
                },
                reward: canReward
                  ? button({ type: "button", class: "btn-primary mt-2 w-full bg-emerald-600 hover:bg-emerald-700", disabled: () => busy.val === item.number, onclick: () => applyReward(item) }, ActionIcon("reward", "gift"), `Usar en esta cita: ${config.rewardText}`)
                  : null,
              });
            },
            div(
              { class: "rounded-2xl border border-zinc-200 bg-white p-4" },
              p({ class: "mb-2 text-xs font-medium text-zinc-600" }, "Notas internas (solo las ve el equipo)"),
              textarea({ class: "field-input min-h-20", maxlength: 1000, placeholder: "Fórmula de tinte, preferencias, alergias…", value: notes.rawVal, oninput: (event) => (notes.val = event.target.value) }),
              button({ type: "button", class: "btn-secondary mt-2", disabled: () => notes.val === (item.internalNotes ?? "") || Boolean(busyAction.val), onclick: () => saveInternalNotes(item, notes.val) }, () => (busyAction.val === "notes" ? Icon("loader", "size-4 animate-spin") : span({ hidden: true })), "Guardar notas"),
            ),
          ),
          item.nextStatuses.length
            ? div(
                { class: "sticky bottom-0 grid grid-cols-2 gap-2 border-t border-zinc-200 bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]" },
                item.nextStatuses.map((next) => {
                  const action = ACTIONS[next];
                  return button({ type: "button", class: `${action.class} ${next === "completed" ? "col-span-2" : ""}`, disabled: () => busy.val === item.number, onclick: () => changeStatus(item, next) }, ActionIcon(next, action.icon), action.label);
                }),
              )
            : null,
        );
      },
    ),
    () => selectedNumber.val,
    close,
  );
}

const VIEWS = { upcoming: UpcomingView, day: DayView, week: WeekView };

function subtitle() {
  const { locale } = business();
  if (agendaMode.val === "week") return `Semana del ${formatLongDate(weekStart(agendaDate.val), locale)}`;
  if (agendaMode.val === "day") return formatLongDate(agendaDate.val, locale, { year: true });
  return upcomingTotal.val === 1 ? "1 cita programada" : `${upcomingTotal.val} citas programadas`;
}

export default function AgendaView() {
  if (agendaStatus.rawVal === "idle") loadAgenda();
  return section(
    { class: "min-h-0 flex-1 overflow-y-auto bg-zinc-100 p-3 sm:p-5" },
    div(
      { class: "mx-auto max-w-7xl space-y-4" },
      div(
        { class: "flex items-end justify-between gap-3" },
        div(h1({ class: "text-xl font-semibold" }, "Agenda"), p({ class: "text-sm text-zinc-500" }, subtitle)),
      ),
      Toolbar(),
      Kpis(),
      () => (agendaStatus.val === "loading" && !appointments.val.length ? div({ class: "grid h-40 place-items-center" }, div({ class: "size-6 animate-spin rounded-full border-2 border-zinc-200 border-t-zinc-900" })) : VIEWS[agendaMode.val]()),
    ),
    AppointmentDrawer(),
    NewAppointmentDialog(),
  );
}

