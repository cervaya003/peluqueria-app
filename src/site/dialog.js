import van from "vanjs-core";

/**
 * Mantiene un <dialog> modal sincronizado con un estado: lo abre cuando `isOpen()` es verdadero
 * y llama a `onClose` al cerrarlo con Esc o tocando el fondo.
 */
export function syncDialog(element, isOpen, onClose) {
  van.derive(() => {
    const open = Boolean(isOpen());
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  });
  element.addEventListener("close", onClose);
  element.addEventListener("click", (event) => event.target === element && onClose());
  return element;
}
