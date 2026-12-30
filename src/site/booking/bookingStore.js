// Estado de la reserva: servicios elegidos, con quién, día, hora y datos del cliente.
// Los servicios se pueden ir eligiendo desde la carta (barra inferior «Continuar») o dentro del asistente.
import van from "vanjs-core";
import { ApiError, apiClient } from "../../core/apiClient.js";
import { canChooseStaff, staffFor } from "../../core/siteSelectors.js";
import { siteStore } from "../../core/siteStore.js";
import { addDays, zonedNow, isClosedDate, scheduleDay } from "../../core/time.js";
import { EMPTY_PROFILE, fullPhone, identity, profileProblems, saveProfile } from "../profile/profileStore.js";
import { navigate } from "../router.js";

/** Pasos del asistente. Sin «Con quién» si el negocio asigna solo al barbero. */
export const steps = () => (siteStore.site.val && canChooseStaff(siteStore.site.val) ? ["services", "staff", "datetime", "confirm"] : ["services", "datetime", "confirm"]);

export const selected = van.state([]);
export const staffId = van.state("any");
export const date = van.state("");
export const time = van.state("");
export const step = van.state(0);
/** Dirección de la última animación de paso: "next" | "back". */
export const direction = van.state("next");

export const slots = van.state([]);
export const slotsStatus = van.state("idle"); // idle | loading | ready | error
export const slotsReason = van.state("");

/** Datos de quien recibe la cita: los del perfil guardado o, con `forOther`, los de otra persona. */
export const customer = van.state({ ...EMPTY_PROFILE, notes: "" });
export const forOther = van.state(false);
export const submitting = van.state(false);
export const errorMessage = van.state("");
export const receipt = van.state(null);

let requestId = crypto.randomUUID();

const site = () => siteStore.site.val;
export const selectedServices = () => {
  const current = site();
  if (!current) return [];
  return selected.val.map((id) => current.services.find((service) => service.id === id)).filter(Boolean);
};
export const totalPrice = () => selectedServices().reduce((sum, service) => sum + service.price, 0);
export const totalDuration = () => selectedServices().reduce((sum, service) => sum + service.durationMin, 0);
export const isApproximate = () => selectedServices().some((service) => service.priceFrom);

export function toggleService(id) {
  selected.val = selected.val.includes(id) ? selected.val.filter((item) => item !== id) : [...selected.val, id].slice(0, 6);
  resetTime();
}

/** Quita todo lo elegido (la X de la barra «Continuar»). */
export function clearSelection() {
  selected.val = [];
  resetTime();
}

function resetTime() {
  time.val = "";
  slots.val = [];
  slotsStatus.val = "idle";
}

/** Empieza (o continúa) una reserva. `serviceId`: reservar directo un servicio; `staff`: con alguien en particular. */
export function startBooking({ serviceId, staff } = {}) {
  if (receipt.val) {
    // Ya terminó la cita anterior: se empieza de cero, con lo que haya elegido después.
    const chosen = selected.val;
    resetBooking();
    selected.val = chosen;
  }
  if (serviceId && !selected.val.includes(serviceId)) selected.val = [...selected.val, serviceId];
  const choosing = site() && canChooseStaff(site());
  if (staff && choosing) staffId.val = staff;
  if (!choosing) staffId.val = "any";
  direction.val = "next";
  const keys = steps();
  step.val = selected.val.length ? keys.indexOf(staff && choosing ? "datetime" : keys[1]) : 0;
  navigate("/reservar");
}

export function goTo(index) {
  direction.val = index > step.val ? "next" : "back";
  step.val = Math.max(0, Math.min(steps().length - 1, index));
  errorMessage.val = "";
}

/** Ir a un paso por su nombre ("datetime", "confirm"…). */
export const goToStep = (key) => goTo(Math.max(0, steps().indexOf(key)));

/** Paso siguiente al actual. */
export const goNext = () => goTo(step.val + 1);

export function chooseStaff(id) {
  if (staffId.val !== id) resetTime();
  staffId.val = id;
}

/** Días que se pueden mostrar en el calendario: de hoy a `maxDaysAhead`, marcando los cerrados. */
export function bookableDays() {
  const current = site();
  if (!current) return [];
  const { schedule, booking, business } = current;
  const today = zonedNow(business.timeZone).date;
  const member = staffId.val === "any" ? null : current.staff.find((item) => item.id === staffId.val);
  return Array.from({ length: booking.maxDaysAhead + 1 }, (_, offset) => {
    const value = addDays(today, offset);
    const day = scheduleDay(schedule, value);
    const memberOff = member?.days?.length && !member.days.includes(day?.day);
    return { value, offset, closed: !day?.open || isClosedDate(schedule, value) || Boolean(memberOff) };
  });
}

/** Elige sola el primer día abierto que todavía tenga horarios libres (revisa hasta 14 días). */
export async function autoPickDate() {
  const candidates = bookableDays().filter((day) => !day.closed).slice(0, 14);
  for (const day of candidates) {
    await chooseDate(day.value);
    if (slots.rawVal.length || slotsStatus.rawVal === "error") return;
  }
  if (candidates[0]) await chooseDate(candidates[0].value);
}

export async function chooseDate(value) {
  date.val = value;
  time.val = "";
  await loadSlots();
}

export async function loadSlots() {
  if (!date.val || !selected.val.length) return;
  slotsStatus.val = "loading";
  slotsReason.val = "";
  const query = new URLSearchParams({ date: date.val, services: selected.val.join(","), staff: staffId.val });
  try {
    const result = await apiClient.get(`/availability?${query}`, { cache: "no-store" });
    if (result.date !== date.val) return;
    slots.val = result.slots;
    slotsReason.val = result.reason ?? "";
    slotsStatus.val = "ready";
  } catch (error) {
    slots.val = [];
    slotsReason.val = error.message;
    slotsStatus.val = "error";
  }
}

/** ¿Hay alguien que haga todos los servicios elegidos? */
export const availableStaff = () => (site() ? staffFor(site(), selectedServices()) : []);

const requireEmail = () => Boolean(site()?.booking.requireEmail);

export const customerProblems = () => profileProblems(customer.val, { requireEmail: requireEmail() });

/** ¿Se reserva con el perfil guardado, sin volver a pedir los datos? */
export const usesProfile = () => Boolean(identity.val) && !forOther.val && !Object.keys(profileProblems(identity.val, { requireEmail: requireEmail() })).length;

/** Cambia entre reservar para mí (perfil guardado) y para otra persona (datos en blanco, no se guardan). */
export function setForOther(value) {
  forOther.val = value;
  customer.val = { ...EMPTY_PROFILE, ...(value ? {} : identity.rawVal), notes: customer.rawVal.notes };
}

export async function submit() {
  errorMessage.val = "";
  if (Object.keys(customerProblems()).length) return false;
  submitting.val = true;
  const value = customer.val;
  try {
    const result = await apiClient.post("/appointments", {
      requestId,
      customer: { name: value.name.trim(), phone: fullPhone(value), email: value.email.trim() },
      serviceIds: selected.val,
      staffId: staffId.val,
      date: date.val,
      time: time.val,
      notes: value.notes.trim(),
      website: "",
    });
    receipt.val = result;
    // Lo elegido ya quedó reservado: sin esto, la barra «Continuar» seguiría saliendo en las demás páginas.
    selected.val = [];
    // Queda registrado en este dispositivo; de paso se cargan sus citas y su tarjeta (sin hacerlo esperar).
    if (!forOther.val) saveProfile(value);
    return true;
  } catch (error) {
    errorMessage.val = error.message;
    // Horario ganado por otra persona: se vuelve a elegir hora.
    if (error instanceof ApiError && error.status === 409) {
      requestId = crypto.randomUUID();
      time.val = "";
      await loadSlots();
    }
    return false;
  } finally {
    submitting.val = false;
  }
}

export function resetBooking() {
  selected.val = [];
  staffId.val = "any";
  date.val = "";
  resetTime();
  step.val = 0;
  receipt.val = null;
  errorMessage.val = "";
  customer.val = { ...customer.rawVal, notes: "" };
  setForOther(false);
  requestId = crypto.randomUUID();
}

// El perfil se cargó, se corrigió o se borró: los datos de la reserva lo siguen (salvo si es para otra persona).
van.derive(() => {
  const profile = identity.val;
  if (!forOther.rawVal) customer.val = { ...EMPTY_PROFILE, ...profile, notes: customer.rawVal.notes };
});
