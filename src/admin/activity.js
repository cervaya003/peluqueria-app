// Qué está haciendo el panel en este momento («Guardando…», «Cargando…»): lo muestra LoadingNotice.
import van from "vanjs-core";

// Lo que responde casi al instante no muestra aviso: solo parpadearía.
const DELAY_MS = 120;

const running = [];
let timer = null;

/** Texto del aviso, o "" si no hay nada en curso. */
export const activity = van.state("");

function refresh() {
  clearTimeout(timer);
  const label = running.at(-1)?.label ?? "";
  if (!label || activity.rawVal) activity.val = label;
  else timer = setTimeout(() => (activity.val = running.at(-1)?.label ?? ""), DELAY_MS);
}

/** Muestra `label` mientras dura la promesa y devuelve su resultado. Sin `label` no avisa. */
export async function track(label, promise) {
  if (!label) return promise;
  const task = { label };
  running.push(task);
  refresh();
  try {
    return await promise;
  } finally {
    running.splice(running.indexOf(task), 1);
    refresh();
  }
}
