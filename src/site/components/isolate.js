import van from "vanjs-core";

const { div } = van.tags;

/**
 * Dibuja `render(key)` cada vez que cambia algún estado leído en `track()`, y SOLO entonces.
 * En VanJS, una función de enlace se vuelve a ejecutar si cambia cualquier estado que lea; las pantallas leen
 * muchos estados al construirse (valores iniciales de campos, selección…) y se redibujarían con cada tecla,
 * perdiendo el foco. Aquí `render` corre fuera del rastreo (en una microtarea), así que solo `track` cuenta.
 */
export function isolate(track, render, className = "contents") {
  const host = div({ class: className });
  van.derive(() => {
    const key = track();
    queueMicrotask(() => host.replaceChildren(render(key)));
  });
  return host;
}
