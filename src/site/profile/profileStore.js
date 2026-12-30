// Perfil del cliente en este dispositivo: nombre, teléfono y correo (opcional). Se registra una sola vez (al reservar
// o en «Mi perfil»), se guarda cifrado y se usa para reservar, ver sus citas y su tarjeta de lealtad.
// La tarjeta es del teléfono; las citas piden teléfono + nombre (o correo). No tener citas todavía no es un error.
import van from "vanjs-core";
import { apiClient } from "../../core/apiClient.js";
import { PATTERNS, PHONE_DIGITS, dialOf, digitCount } from "../../core/textRules.js";
import { forgetCustomer, loadCustomer, saveCustomer } from "./customerStore.js";

export const EMPTY_PROFILE = Object.freeze({ name: "", country: "MX", phone: "", email: "" });

export const identity = van.state(null); // { name, country, phone, email }
export const appointments = van.state([]);
export const card = van.state(null);
export const status = van.state("idle"); // idle | loading | ready | error
export const errorMessage = van.state("");
export const cancelling = van.state("");

export const fullPhone = (value) => `${dialOf(value.country)}${value.phone.replace(/\D/g, "")}`;

const clean = ({ name, country, phone, email }) => ({
  name: (name ?? "").trim().replace(/\s+/g, " "),
  country: country || EMPTY_PROFILE.country,
  phone: phone ?? "",
  email: (email ?? "").trim().toLowerCase(),
});

/** Qué falta o está mal: { name?, phone?, email? }. Vacío: los datos sirven. */
export function profileProblems(value, { requireEmail = false } = {}) {
  const { name, phone, email } = clean(value);
  const problems = {};
  if (!name.includes(" ") || !PATTERNS.PERSON_NAME.test(name)) problems.name = "Escribe tu nombre y apellido";
  if (digitCount(phone) !== PHONE_DIGITS) problems.phone = "Tu teléfono a 10 dígitos";
  if (email && !PATTERNS.EMAIL.test(email)) problems.email = "Revisa tu correo";
  if (!email && requireEmail) problems.email = "Escribe tu correo para mandarte la confirmación";
  return problems;
}

export const isValidProfile = (value) => Object.keys(profileProblems(value)).length === 0;

/** Trae del API las citas y la tarjeta del perfil guardado. */
export async function refresh() {
  const profile = identity.rawVal;
  if (!profile) return;
  status.val = "loading";
  errorMessage.val = "";
  const payload = { phone: fullPhone(profile), name: profile.name, email: profile.email };
  try {
    const [mine, loyalty] = await Promise.all([apiClient.post("/appointments/mine", payload), apiClient.post("/loyalty/card", payload)]);
    // Mientras respondía, el cliente cambió sus datos o salió: esta respuesta ya no aplica.
    if (identity.rawVal !== profile) return;
    appointments.val = mine.appointments;
    card.val = loyalty.card;
    status.val = "ready";
  } catch (error) {
    if (identity.rawVal !== profile) return;
    status.val = "error";
    errorMessage.val = error.message;
  }
}

function setIdentity(profile) {
  identity.val = profile;
  appointments.val = [];
  card.val = null;
  status.val = "idle";
  errorMessage.val = "";
}

/** Registra (o corrige) los datos del cliente en este dispositivo y carga sus citas y su tarjeta. */
export async function saveProfile(value) {
  const profile = clean(value);
  setIdentity(profile);
  await Promise.all([saveCustomer(profile), refresh()]);
}

export async function cancel(appointment) {
  const profile = identity.rawVal;
  if (!profile) return;
  cancelling.val = appointment.publicId;
  errorMessage.val = "";
  try {
    const updated = await apiClient.post(`/appointments/${appointment.publicId}/cancel`, { phone: fullPhone(profile) });
    appointments.val = appointments.val.map((item) => (item.publicId === updated.publicId ? updated : item));
    return true;
  } catch (error) {
    errorMessage.val = error.message;
    return false;
  } finally {
    cancelling.val = "";
  }
}

/** Salir: borra los datos de este dispositivo (las citas siguen guardadas en el negocio). */
export async function logout() {
  setIdentity(null);
  await forgetCustomer();
}

/** Al abrir la app: carga el perfil guardado sin volver a preguntar. */
export async function restore() {
  const saved = await loadCustomer();
  if (!saved || identity.rawVal || !isValidProfile(saved)) return;
  setIdentity(clean(saved));
  await refresh();
}
