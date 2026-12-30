// Clientes: búsqueda, filtros (con recompensa, inactivos) y ficha con tarjeta de lealtad, sellos manuales,
// canje de recompensas, notas internas e historial de citas.
import van from "vanjs-core";
import Icon from "../../ui/Icon.js";
import { formatPrice } from "../../core/format.js";
import { formatLongDate, formatTime } from "../../core/time.js";
import { formatPhone } from "../../core/textRules.js";
import { adminStore } from "../adminStore.js";
import {
  busyAction,
  customerDetail,
  customerFilter,
  customerQuery,
  customers,
  customersStatus,
  customersTotal,
  openCustomer,
  redeemReward,
  refreshAfterStamp,
  saveCustomer,
  searchCustomers,
} from "../agendaStore.js";
import { syncDialog } from "../../site/dialog.js";
import ActionIcon from "../components/ActionIcon.js";
import LoyaltyPanel from "../components/LoyaltyPanel.js";
import { STATUS } from "./AgendaView.js";

const { dialog, section, div, h1, h2, p, span, button, input, label, textarea, a } = van.tags;

const business = () => adminStore.draft.rawVal?.business ?? { locale: "es-MX", currency: "MXN" };
const loyalty = () => adminStore.draft.rawVal?.loyalty ?? { enabled: false, stampsRequired: 10 };
const dateOnly = (value) => (value ? new Date(value).toLocaleDateString(business().locale, { day: "numeric", month: "short", year: "numeric" }) : "—");

function List() {
  return div(
    { class: "space-y-3" },
    label(
      { class: "relative block" },
      span({ class: "pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-zinc-400" }, Icon("search", "size-4")),
      input({
        class: "field-input",
        style: "padding-left:2.25rem",
        placeholder: "Buscar por nombre, teléfono o correo",
        value: customerQuery.rawVal,
        oninput: (event) => {
          customerQuery.val = event.target.value;
          searchCustomers({ debounce: true });
        },
      }),
    ),
    div(
      { class: "flex flex-wrap gap-2" },
      [
        ["", "Todos"],
        ["rewards", "Con recompensa"],
        ["inactive", "Sin venir +60 días"],
      ].map(([key, text]) =>
        button(
          {
            type: "button",
            onclick: () => {
              customerFilter.val = key;
              searchCustomers();
            },
            class: () => `rounded-full border px-3 py-1.5 text-sm font-medium transition ${customerFilter.val === key ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"}`,
          },
          text,
        ),
      ),
    ),
    () => {
      if (customersStatus.val === "loading" && !customers.val.length) return div({ class: "grid h-32 place-items-center" }, div({ class: "size-6 animate-spin rounded-full border-2 border-zinc-200 border-t-zinc-900" }));
      if (!customers.val.length) return p({ class: "rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500" }, "Aún no hay clientes. Se agregan solos al reservar.");
      const required = loyalty().stampsRequired;
      return div(
        { class: "space-y-2" },
        p({ class: "text-xs text-zinc-400" }, `${customers.val.length} de ${customersTotal.val} clientes`),
        customers.val.map((customer) =>
          button(
            {
              type: "button",
              onclick: () => openCustomer(customer.phone),
              class: () => `flex w-full items-center gap-3 rounded-xl border bg-white p-3 text-left transition hover:border-zinc-400 ${customerDetail.val?.customer.phone === customer.phone ? "border-zinc-900" : "border-zinc-200"}`,
            },
            span({ class: "grid size-10 shrink-0 place-items-center rounded-full bg-zinc-100 text-sm font-semibold text-zinc-600" }, (customer.name || "?").slice(0, 1).toUpperCase()),
            div({ class: "min-w-0 flex-1" }, p({ class: "truncate text-sm font-semibold" }, customer.name || "Sin nombre"), p({ class: "truncate text-xs text-zinc-500" }, formatPhone(customer.phone), customer.email ? ` · ${customer.email}` : "")),
            div(
              { class: "shrink-0 text-right" },
              p({ class: "text-xs text-zinc-500" }, `${customer.visits} visitas`),
              loyalty().enabled
                ? div({ class: "mt-1 h-1.5 w-16 overflow-hidden rounded-full bg-zinc-100" }, span({ class: "block h-full rounded-full bg-amber-500", style: `width:${Math.min(100, (customer.stamps / required) * 100)}%` }))
                : null,
              customer.rewardsAvailable ? p({ class: "mt-1 text-[11px] font-semibold text-amber-600" }, `🎁 ${customer.rewardsAvailable}`) : null,
            ),
          ),
        ),
      );
    },
  );
}

function Detail() {
  return () => {
    const detail = customerDetail.val;
    if (!detail) return div({ class: "hidden rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-400 lg:block" }, Icon("users", "mx-auto mb-3 size-8 text-zinc-300"), "Elige un cliente para ver su ficha.");
    const { customer, ledger, appointments } = detail;
    const config = loyalty();
    const notes = van.state(customer.notes);
    const name = van.state(customer.name);
    const hasChanges = () => notes.val !== customer.notes || (name.val.trim().length > 1 && name.val.trim() !== customer.name);
    const phoneDigits = customer.phone.replace(/\D/g, "");
    return div(
      { class: "space-y-4" },
      div(
        { class: "rounded-2xl border border-zinc-200 bg-white p-5" },
        div(
          { class: "flex items-start justify-between gap-3" },
          div(h2({ class: "text-lg font-semibold" }, customer.name || "Sin nombre"), p({ class: "text-sm text-zinc-500" }, formatPhone(customer.phone), customer.email ? ` · ${customer.email}` : "")),
          button({ type: "button", class: "btn-icon lg:hidden", onclick: () => (customerDetail.val = null), "aria-label": "Cerrar" }, Icon("close", "size-5")),
        ),
        div(
          { class: "mt-4 grid grid-cols-3 gap-2 text-center" },
          [
            ["Visitas", customer.visits],
            ["Gastado", formatPrice(business(), customer.totalSpent)],
            ["Última visita", dateOnly(customer.lastVisitAt)],
          ].map(([text, value]) => div({ class: "rounded-xl bg-zinc-50 p-2.5" }, p({ class: "text-[11px] text-zinc-500" }, text), p({ class: "mt-0.5 text-sm font-semibold tabular-nums" }, value))),
        ),
        div(
          { class: "mt-4 grid grid-cols-2 gap-2" },
          a({ href: `https://wa.me/${phoneDigits}`, target: "_blank", rel: "noopener", class: "btn-secondary" }, Icon("chat", "size-4"), "WhatsApp"),
          a({ href: `tel:${customer.phone}`, class: "btn-secondary" }, Icon("call", "size-4"), "Llamar"),
        ),
      ),
      config.enabled
        ? LoyaltyPanel({
            customer,
            config,
            // La ficha se vuelve a pedir completa (con su historial).
            onChange: () => refreshAfterStamp(customer.phone),
            reward: customer.rewardsAvailable
              ? button({ type: "button", class: "btn-primary mt-2 w-full bg-emerald-600 hover:bg-emerald-700", disabled: () => Boolean(busyAction.val), onclick: async () => (await redeemReward(customer.phone)) && refreshAfterStamp(customer.phone) }, ActionIcon("redeem", "gift"), "Canjear recompensa")
              : null,
            footer: ledger.length
              ? div(
                  { class: "mt-4 space-y-1 border-t border-white/10 pt-3" },
                  ledger.slice(0, 6).map((entry) => p({ class: "flex justify-between gap-3 text-xs text-white/60" }, span(`${entry.label}${entry.count > 1 ? ` ×${entry.count}` : ""}${entry.note ? ` · ${entry.note}` : ""}`), span({ class: "shrink-0" }, dateOnly(entry.at)))),
                )
              : null,
          })
        : null,
      div(
        { class: "rounded-2xl border border-zinc-200 bg-white p-5" },
        label(
          { class: "mb-4 block" },
          span({ class: "mb-1.5 block text-xs font-medium text-zinc-600" }, "Nombre"),
          input({ class: "field-input", maxlength: 80, value: name.rawVal, oninput: (event) => (name.val = event.target.value) }),
          span({ class: "mt-1 block text-xs text-zinc-400" }, "Puedes corregirlo: la tarjeta es del teléfono y no pierde sus sellos."),
        ),
        p({ class: "mb-2 text-xs font-medium text-zinc-600" }, "Notas internas"),
        textarea({ class: "field-input min-h-20", maxlength: 1000, placeholder: "Ej. fade medio, raya del lado izquierdo; tinte 6.1", value: notes.rawVal, oninput: (event) => (notes.val = event.target.value) }),
        button({ type: "button", class: "btn-secondary mt-2", disabled: () => !hasChanges() || Boolean(busyAction.val), onclick: () => saveCustomer(customer.phone, { notes: notes.val, name: name.val.trim() || customer.name }) }, () => (busyAction.val === "notes" ? Icon("loader", "size-4 animate-spin") : span({ hidden: true })), "Guardar"),
      ),
      div(
        { class: "rounded-2xl border border-zinc-200 bg-white p-5" },
        p({ class: "mb-3 text-xs font-medium text-zinc-600" }, `Historial de citas (${appointments.length})`),
        appointments.length
          ? div(
              { class: "divide-y divide-zinc-100" },
              appointments.map((item) => {
                const status = STATUS[item.status] ?? STATUS.confirmed;
                return div(
                  { class: "flex items-center gap-3 py-2.5" },
                  div({ class: "min-w-0 flex-1" }, p({ class: "text-sm font-medium" }, `${formatLongDate(item.date, business().locale)} · ${formatTime(item.time, business().locale)}`), p({ class: "truncate text-xs text-zinc-500" }, `${item.services.map((service) => service.name).join(" + ")} · ${item.staff.name}`)),
                  span({ class: `shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${status.chip}` }, status.label),
                );
              }),
            )
          : p({ class: "text-sm text-zinc-400" }, "Sin citas."),
      ),
    );
  };
}

/** En celular y tableta la ficha sube desde abajo, encima de la lista; en escritorio va al lado. */
function DetailSheet() {
  const desktop = window.matchMedia("(min-width: 1024px)");
  return syncDialog(
    dialog(
      { class: "sheet-dialog m-auto max-h-[92dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-2xl bg-zinc-50 p-0 shadow-2xl backdrop:bg-black/40 max-sm:mb-0 max-sm:max-w-none max-sm:rounded-b-none" },
      div({ class: "p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]" }, Detail()),
    ),
    () => customerDetail.val && !desktop.matches,
    () => (customerDetail.val = null),
  );
}

export default function ClientsView() {
  if (customersStatus.rawVal === "idle") searchCustomers();
  return section(
    { class: "min-h-0 flex-1 overflow-y-auto bg-zinc-100 p-3 sm:p-5" },
    div(
      { class: "mx-auto max-w-6xl" },
      div({ class: "mb-4" }, h1({ class: "text-xl font-semibold" }, "Clientes"), p({ class: "text-sm text-zinc-500" }, "Se registran solos al reservar. Aquí ves su tarjeta de lealtad, sus visitas y tus notas.")),
      div(
        { class: "grid gap-4 lg:grid-cols-[1fr_1.1fr]" },
        List(),
        div({ class: "hidden lg:block lg:sticky lg:top-0 lg:self-start" }, Detail()),
      ),
    ),
    DetailSheet(),
  );
}
