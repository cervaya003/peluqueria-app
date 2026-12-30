// Agenda y clientes en el panel: citas por día/semana, cambios de estado, citas manuales, recompensas
// y fichas de clientes con su tarjeta de lealtad.
import van from "vanjs-core";
import { ApiError, apiClient } from "../core/apiClient.js";
import { addDays, weekdayOf, zonedNow } from "../core/time.js";
import { track } from "./activity.js";
import { adminStore } from "./adminStore.js";

const REFRESH_MS = 60_000;

/** "agenda" | "clients" | "editor": qué ocupa la pantalla del panel. Siempre se entra por la agenda. */
export const adminView = van.state("agenda");

const timeZone = () => adminStore.draft.rawVal?.business?.timeZone ?? "America/Mexico_City";
export const todayIso = () => zonedNow(timeZone()).date;

export const agendaDate = van.state(todayIso());
export const agendaMode = van.state("upcoming"); // upcoming | day | week
export const staffFilter = van.state("");
export const appointments = van.state([]);
export const agendaStatus = van.state("idle"); // idle | loading | ready | error
export const pendingCount = van.state(0);
export const busy = van.state(0);
export const selectedNumber = van.state(0);
/** Acción en curso («completed», «reward», «notes», «stamp»…): su botón muestra el spinner. */
export const busyAction = van.state("");

/** Cita abierta en el detalle. Solo cambia si cambian sus datos: refrescar la agenda no borra lo que se escribe. */
export const selectedAppointment = van.state(null);
van.derive(() => {
  const item = appointments.val.find((entry) => entry.number === selectedNumber.val) ?? null;
  if (JSON.stringify(item) !== JSON.stringify(selectedAppointment.rawVal)) selectedAppointment.val = item;
});

/** Petición con sesión. `label` es el aviso que se ve mientras tanto (sin él, va en silencio). */
async function call(request, label) {
  try {
    return await track(label, request(adminStore.token.rawVal));
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) adminStore.logout();
    throw error;
  }
}

/** Lunes de la semana de una fecha. */
export const weekStart = (date) => addDays(date, -((weekdayOf(date) + 6) % 7));

function range() {
  if (agendaMode.rawVal === "week") {
    const from = weekStart(agendaDate.rawVal);
    return { from, to: addDays(from, 6) };
  }
  return { from: agendaDate.rawVal, to: agendaDate.rawVal };
}

// «Próximas»: se ven 10 y al bajar se agregan de 5 en 5. Siempre se pide la lista completa hasta donde se
// va viendo (no una página suelta): así no se repite ni se salta ninguna si entra o se cancela una cita.
const FIRST_PAGE = 10;
const NEXT_PAGE = 5;
const MAX_UPCOMING = 500; // tope del API
let upcomingLimit = FIRST_PAGE;
export const upcomingTotal = van.state(0);
export const hasMoreUpcoming = () => upcomingLimit < Math.min(upcomingTotal.val, MAX_UPCOMING);

export function loadMoreUpcoming() {
  upcomingLimit = Math.min(upcomingLimit + NEXT_PAGE, MAX_UPCOMING);
  return loadAgenda({ silent: true, label: "Cargando más citas…" });
}

/** La cita abierta en el detalle se conserva aunque ya no sea «próxima» (p. ej. al marcarla completada). */
function keepSelected(list) {
  const open = appointments.rawVal.find((item) => item.number === selectedNumber.rawVal);
  if (!open || list.some((item) => item.number === open.number)) return list;
  return [...list, open].sort((a, b) => a.startAt.localeCompare(b.startAt));
}

// Solo cuenta la última consulta: una respuesta atrasada no pisa lo que se está viendo.
let lastRequest = 0;

export async function loadAgenda({ silent = false, label = silent ? "" : "Cargando citas…" } = {}) {
  const request = ++lastRequest;
  const isUpcoming = agendaMode.rawVal === "upcoming";
  if (!silent) agendaStatus.val = "loading";
  try {
    const query = new URLSearchParams({ ...(isUpcoming ? { limit: upcomingLimit } : range()), ...(staffFilter.rawVal ? { staff: staffFilter.rawVal } : {}) });
    const result = await call((token) => apiClient.get(`/admin/appointments${isUpcoming ? "/upcoming" : ""}?${query}`, { token, cache: "no-store" }), label);
    if (request !== lastRequest) return;
    if (isUpcoming) upcomingTotal.val = result.total;
    appointments.val = isUpcoming ? keepSelected(result.appointments) : result.appointments;
    pendingCount.val = result.pending;
    agendaStatus.val = "ready";
  } catch (error) {
    if (request !== lastRequest) return;
    if (!silent || agendaStatus.rawVal === "loading") {
      agendaStatus.val = "error";
      adminStore.notify(error.message, "error");
    }
  }
}

export function shiftDate(step) {
  agendaDate.val = addDays(agendaDate.rawVal, agendaMode.rawVal === "week" ? step * 7 : step);
  loadAgenda();
}

export function setDate(value) {
  agendaDate.val = value;
  loadAgenda();
}

export function setMode(mode) {
  // Se vacía la lista: las citas de una vista no deben verse un instante en otra.
  if (mode !== agendaMode.rawVal) appointments.val = [];
  agendaMode.val = mode;
  upcomingLimit = FIRST_PAGE;
  loadAgenda();
}

/** Abre un día concreto en la vista «Día». */
export function openDay(date) {
  agendaDate.val = date;
  setMode("day");
}

export function setStaffFilter(id) {
  staffFilter.val = id;
  upcomingLimit = FIRST_PAGE;
  loadAgenda();
}

const replace = (updated) => (appointments.val = appointments.rawVal.map((item) => (item.number === updated.number ? updated : item)));

const MESSAGES = {
  confirmed: (folio) => `Cita ${folio} confirmada`,
  completed: (folio) => `Cita ${folio} completada: se sumó la visita a su tarjeta`,
  cancelled: (folio) => `Cita ${folio} cancelada: el horario quedó libre`,
  no_show: (folio) => `Cita ${folio} marcada como «No asistió»`,
};

export async function changeStatus(appointment, status) {
  busy.val = appointment.number;
  busyAction.val = status;
  try {
    const updated = await call((token) => apiClient.patch(`/admin/appointments/${appointment.number}/status`, { status }, { token }), "Guardando…");
    replace(updated);
    adminStore.notify(MESSAGES[status]?.(updated.folio) ?? "Cita actualizada", "success");
    loadAgenda({ silent: true });
    return updated;
  } catch (error) {
    adminStore.notify(error.message, "error");
    loadAgenda({ silent: true });
    return null;
  } finally {
    busy.val = 0;
    busyAction.val = "";
  }
}

export async function applyReward(appointment) {
  busy.val = appointment.number;
  busyAction.val = "reward";
  try {
    const updated = await call((token) => apiClient.post(`/admin/appointments/${appointment.number}/reward`, {}, { token }), "Aplicando recompensa…");
    replace(updated);
    adminStore.notify("Recompensa aplicada a la cita", "success");
    return updated;
  } catch (error) {
    adminStore.notify(error.message, "error");
    return null;
  } finally {
    busy.val = 0;
    busyAction.val = "";
  }
}

export async function saveInternalNotes(appointment, internalNotes) {
  busyAction.val = "notes";
  try {
    const updated = await call((token) => apiClient.patch(`/admin/appointments/${appointment.number}/notes`, { internalNotes }, { token }), "Guardando notas…");
    replace(updated);
    adminStore.notify("Notas guardadas", "success");
  } catch (error) {
    adminStore.notify(error.message, "error");
  } finally {
    busyAction.val = "";
  }
}

export async function adminAvailability({ date, services, staff }) {
  const query = new URLSearchParams({ date, services: services.join(","), staff });
  return call((token) => apiClient.get(`/admin/availability?${query}`, { token, cache: "no-store" }));
}

export async function createAppointment(payload) {
  const created = await call((token) => apiClient.post("/admin/appointments", { requestId: crypto.randomUUID(), ...payload }, { token }), "Agendando cita…");
  adminStore.notify(`Cita ${created.folio} agendada`, "success");
  if (created.date !== agendaDate.rawVal && agendaMode.rawVal === "day") agendaDate.val = created.date;
  await loadAgenda({ silent: true });
  return created;
}

// ── Clientes ──────────────────────────────────────────────────────────────────────────────────

export const customers = van.state([]);
export const customersTotal = van.state(0);
export const customersStatus = van.state("idle");
export const customerQuery = van.state("");
export const customerFilter = van.state("");
export const customerDetail = van.state(null);

let searchTimer;
export function searchCustomers({ debounce = false } = {}) {
  clearTimeout(searchTimer);
  const run = async () => {
    customersStatus.val = "loading";
    try {
      const query = new URLSearchParams({ q: customerQuery.rawVal, filter: customerFilter.rawVal });
      const result = await call((token) => apiClient.get(`/admin/customers?${query}`, { token, cache: "no-store" }), "Buscando clientes…");
      customers.val = result.customers;
      customersTotal.val = result.total;
      customersStatus.val = "ready";
    } catch (error) {
      customersStatus.val = "error";
      adminStore.notify(error.message, "error");
    }
  };
  if (debounce) searchTimer = setTimeout(run, 300);
  else run();
}

export async function openCustomer(phone) {
  try {
    customerDetail.val = await call((token) => apiClient.get(`/admin/customers/${encodeURIComponent(phone)}`, { token, cache: "no-store" }), "Abriendo ficha…");
  } catch (error) {
    adminStore.notify(error.message, "error");
  }
}

export async function fetchCustomer(phone) {
  try {
    return await call((token) => apiClient.get(`/admin/customers/${encodeURIComponent(phone)}`, { token, cache: "no-store" }));
  } catch {
    return null;
  }
}

/** Vuelve a pedir la ficha (si es la que está abierta) y la lista. */
async function refreshDetail(phone) {
  if (customerDetail.rawVal?.customer.phone !== phone) return;
  searchCustomers();
  await openCustomer(phone);
}

/** Acción sobre la tarjeta de un cliente. Devuelve el cliente actualizado, o null si falló. */
async function cardAction({ phone, action, path, body, label, message }) {
  busyAction.val = action;
  try {
    const result = await call((token) => apiClient.post(`/admin/customers/${encodeURIComponent(phone)}/${path}`, body, { token }), label);
    adminStore.notify(message(result), "success");
    return result.customer ?? result;
  } catch (error) {
    adminStore.notify(error.message, "error");
    return null;
  } finally {
    busyAction.val = "";
  }
}

export const addStamps = (phone, count = 1, note = "") =>
  cardAction({
    phone,
    action: "stamp",
    path: "stamps",
    body: { count, note },
    label: "Agregando sello…",
    message: ({ earned }) => (earned ? `Sello agregado. ¡Ganó ${earned} recompensa${earned === 1 ? "" : "s"}!` : "Sello agregado"),
  });

export const removeStamp = (phone) => cardAction({ phone, action: "unstamp", path: "stamps/remove", body: {}, label: "Quitando sello…", message: () => "Sello quitado" });

export const redeemReward = (phone) => cardAction({ phone, action: "redeem", path: "redeem", body: { note: "" }, label: "Canjeando…", message: () => "Recompensa canjeada" });

// Sello con QR (ver StampQrDialog).
export const createStampPass = (phone, appointmentNumber) =>
  call((token) => apiClient.post(`/admin/customers/${encodeURIComponent(phone)}/stamp-pass`, appointmentNumber ? { appointmentNumber } : {}, { token }));
export const getStampPass = (id) => call((token) => apiClient.get(`/admin/stamp-passes/${id}`, { token, cache: "no-store" }));

/** La tarjeta cambió: la agenda y la ficha muestran los sellos nuevos. */
export function refreshAfterStamp(phone) {
  loadAgenda({ silent: true });
  return refreshDetail(phone);
}

export async function saveCustomer(phone, fields) {
  busyAction.val = "notes";
  try {
    await call((token) => apiClient.patch(`/admin/customers/${encodeURIComponent(phone)}`, fields, { token }), "Guardando…");
    adminStore.notify("Ficha guardada", "success");
    await refreshDetail(phone);
  } catch (error) {
    adminStore.notify(error.message, "error");
  } finally {
    busyAction.val = "";
  }
}

// ── Actualización periódica ───────────────────────────────────────────────────────────────────

let timer = null;

/** Al entrar y cada minuto mientras haya sesión: el botón «Agenda» avisa de citas por confirmar. */
export function startAgendaPolling() {
  if (timer) return;
  loadAgenda({ silent: true });
  timer = setInterval(() => {
    if (!adminStore.token.rawVal) return stopAgendaPolling();
    if (document.visibilityState === "visible") loadAgenda({ silent: true });
  }, REFRESH_MS);
}

export function stopAgendaPolling() {
  clearInterval(timer);
  timer = null;
  lastRequest++; // lo que venga en camino ya no se guarda
  upcomingLimit = FIRST_PAGE;
  upcomingTotal.val = 0;
  agendaMode.val = "upcoming";
  staffFilter.val = "";
  selectedNumber.val = 0;
  appointments.val = [];
  customers.val = [];
  customerDetail.val = null;
  pendingCount.val = 0;
  agendaStatus.val = "idle";
}

// Al cerrar sesión: fuera citas y clientes de la memoria.
window.addEventListener("admin:logout", () => {
  stopAgendaPolling();
  adminView.val = "agenda";
});
