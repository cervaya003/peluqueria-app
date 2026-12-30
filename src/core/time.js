// Fechas y horas en la zona horaria del NEGOCIO (no la del celular del cliente): «abierto ahora», «hoy»
// y los días del calendario de reservas se calculan como los ve la barbería.

const pad = (value) => String(value).padStart(2, "0");
const formatters = new Map();

function formatterFor(timeZone) {
  if (!formatters.has(timeZone)) {
    try {
      formatters.set(
        timeZone,
        new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short" }),
      );
    } catch {
      return formatterFor("America/Mexico_City");
    }
  }
  return formatters.get(timeZone);
}

const WEEKDAYS = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

/** { date: "2026-12-06", minutes: 990, weekday: 6 } de un instante en la zona del negocio. */
export function zonedNow(timeZone, now = new Date()) {
  const parts = Object.fromEntries(formatterFor(timeZone).formatToParts(now).map((part) => [part.type, part.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, minutes: Number(parts.hour) * 60 + Number(parts.minute), weekday: WEEKDAYS[parts.weekday] };
}

export const toMinutes = (time) => {
  const [hours, minutes] = (time ?? "").split(":").map(Number);
  return Number.isFinite(hours) && Number.isFinite(minutes) ? hours * 60 + minutes : null;
};

export const fromMinutes = (total) => `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;

export function addDays(isoDate, days) {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function weekdayOf(isoDate) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

const asUtcDate = (isoDate) => {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
};

/** "sábado 6 de diciembre" */
export function formatLongDate(isoDate, locale = "es-MX", { year = false } = {}) {
  if (!isoDate) return "";
  const text = asUtcDate(isoDate).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", ...(year ? { year: "numeric" } : {}), timeZone: "UTC" }).replace(",", "");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** { weekday: "sáb", day: 6, month: "dic" } para los botones del calendario. */
export function dayParts(isoDate, locale = "es-MX") {
  const date = asUtcDate(isoDate);
  return {
    weekday: date.toLocaleDateString(locale, { weekday: "short", timeZone: "UTC" }).replace(".", ""),
    day: date.getUTCDate(),
    month: date.toLocaleDateString(locale, { month: "short", timeZone: "UTC" }).replace(".", ""),
  };
}

/** "16:30" → "4:30 p.m." */
export function formatTime(time, locale = "es-MX") {
  const minutes = toMinutes(time);
  if (minutes === null) return time ?? "";
  return new Date(Date.UTC(2026, 0, 1, Math.floor(minutes / 60), minutes % 60)).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit", timeZone: "UTC" });
}

/** "1 h 15 min" */
export function formatDuration(minutes = 0) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} min`;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

/** Horario del día de una fecha según la configuración del negocio. */
export const scheduleDay = (schedule, isoDate) => schedule?.days?.find((day) => day.day === weekdayOf(isoDate)) ?? null;

export const isClosedDate = (schedule, isoDate) => (schedule?.closedDates ?? []).some((item) => item.date === isoDate);

/**
 * Estado de «abierto ahora»: { open, label }. Ej.: «Abierto ahora · cierra 8:00 p.m.», «Cerrado · abre mañana 10:00 a.m.».
 */
export function openStatus(site, now = new Date()) {
  const { schedule, business } = site;
  if (!schedule?.days?.length) return null;
  const locale = business.locale;
  const current = zonedNow(business.timeZone, now);
  const today = scheduleDay(schedule, current.date);
  const openToday = today?.open && !isClosedDate(schedule, current.date);
  if (openToday) {
    const from = toMinutes(today.from);
    const to = toMinutes(today.to);
    const inBreak = today.breakFrom && current.minutes >= toMinutes(today.breakFrom) && current.minutes < toMinutes(today.breakTo);
    if (current.minutes >= from && current.minutes < to && !inBreak) return { open: true, label: `Abierto ahora · cierra ${formatTime(today.to, locale)}` };
    if (inBreak) return { open: false, label: `En descanso · regresamos ${formatTime(today.breakTo, locale)}` };
    if (current.minutes < from) return { open: false, label: `Cerrado · abre hoy ${formatTime(today.from, locale)}` };
  }
  for (let offset = 1; offset <= 14; offset++) {
    const date = addDays(current.date, offset);
    const day = scheduleDay(schedule, date);
    if (day?.open && !isClosedDate(schedule, date)) {
      const when = offset === 1 ? "mañana" : formatLongDate(date, locale).split(" ")[0];
      return { open: false, label: `Cerrado · abre ${when} ${formatTime(day.from, locale)}` };
    }
  }
  return { open: false, label: "Cerrado por ahora" };
}

/** Líneas del horario semanal agrupando días iguales: [{ label: "Martes a viernes", hours: "10:00 a.m. – 8:00 p.m." }]. */
export function weeklyHours(site) {
  const { schedule, business } = site;
  const names = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  // La semana empieza en lunes.
  const ordered = [1, 2, 3, 4, 5, 6, 0].map((day) => schedule.days.find((item) => item.day === day)).filter(Boolean);
  const describe = (day) =>
    day.open
      ? `${formatTime(day.from, business.locale)} – ${formatTime(day.to, business.locale)}${day.breakFrom ? ` (descanso ${formatTime(day.breakFrom, business.locale)}–${formatTime(day.breakTo, business.locale)})` : ""}`
      : "Cerrado";
  const groups = [];
  for (const day of ordered) {
    const hours = describe(day);
    const last = groups.at(-1);
    if (last && last.hours === hours) last.days.push(day.day);
    else groups.push({ hours, days: [day.day], open: day.open });
  }
  const todayWeekday = zonedNow(business.timeZone).weekday;
  return groups.map((group) => ({
    label: group.days.length > 2 ? `${names[group.days[0]]} a ${names[group.days.at(-1)].toLowerCase()}` : group.days.map((day) => names[day]).join(" y "),
    hours: group.hours,
    open: group.open,
    isToday: group.days.includes(todayWeekday),
  }));
}
