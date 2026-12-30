// Galería de trabajos: subir varias fotos a la vez (arrastrar o elegir), ordenar y editar cada una.
import van from "vanjs-core";
import { confirmDelete } from "../components/ConfirmDialog.js";
import SchemaForm from "../components/SchemaForm.js";
import { PanelHeader } from "../components/Panel.js";
import Icon from "../../ui/Icon.js";
import { metaStore } from "../../core/metaStore.js";
import { moveItem } from "../../core/objectPath.js";
import { adminStore } from "../adminStore.js";
import { createGalleryItem } from "../factories.js";
import { getGalleryFields } from "../schemas.js";

const { div, button, img, span, p, label, input } = van.tags;

const thumb = (url) => (url.includes("images.unsplash.com") ? `${url}?auto=format&fit=crop&w=300&h=300&q=60` : url);

export default function GalleryPanel() {
  const selectedId = van.state(null);
  const version = van.state(0);
  const uploading = van.state(0);
  const isDragging = van.state(false);
  const gallery = () => adminStore.get("gallery") ?? [];
  const max = () => metaStore.get()?.limits.GALLERY ?? 150;
  const commit = (next) => {
    adminStore.set("gallery", next);
    version.val++;
  };

  async function upload(files) {
    const images = [...(files ?? [])].filter((file) => file.type.startsWith("image/")).slice(0, Math.max(0, max() - gallery().length));
    for (const file of images) {
      uploading.val++;
      try {
        const url = await adminStore.uploadImage(file);
        commit([...gallery(), createGalleryItem(url)]);
      } catch {
        // `uploadImage` ya avisó del error.
      } finally {
        uploading.val--;
      }
    }
    if (images.length) adminStore.notify(`${images.length} foto${images.length === 1 ? "" : "s"} agregada${images.length === 1 ? "" : "s"}. Ponles título y etiqueta.`, "success");
  }

  async function remove(id) {
    const confirmed = await confirmDelete({ title: "¿Quitar esta foto?", message: "Se quitará de la galería del sitio.", confirmLabel: "Quitar foto" });
    if (!confirmed) return;
    commit(gallery().filter((item) => item.id !== id));
    selectedId.val = null;
  }

  const Tile = (item, index, list) =>
    div(
      { class: "group relative aspect-square overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100" },
      button({ type: "button", class: "size-full", onclick: () => (selectedId.val = item.id), "aria-label": `Editar ${item.title || "foto"}` }, img({ src: thumb(item.imageUrl), alt: "", class: "size-full object-cover" })),
      item.featured ? span({ class: "absolute top-1.5 left-1.5 grid size-6 place-items-center rounded-full bg-white/90 text-amber-500 shadow" }, Icon("star", "size-3.5 fill-current")) : null,
      item.beforeUrl ? span({ class: "absolute top-1.5 right-1.5 rounded bg-zinc-900/80 px-1.5 py-0.5 text-[10px] font-semibold text-white" }, "Antes/después") : null,
      div(
        { class: "absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/70 to-transparent p-1.5 pt-6" },
        span({ class: "truncate px-1 text-[11px] font-medium text-white" }, item.title || item.tag || ""),
        div(
          { class: "flex shrink-0 opacity-0 transition group-hover:opacity-100 max-sm:opacity-100" },
          button({ type: "button", class: "grid size-7 place-items-center rounded text-white hover:bg-white/20 disabled:opacity-30", disabled: index === 0, "aria-label": "Mover antes", onclick: () => commit(moveItem(gallery(), index, index - 1)) }, Icon("chevronLeft", "size-4")),
          button({ type: "button", class: "grid size-7 place-items-center rounded text-white hover:bg-white/20 disabled:opacity-30", disabled: index === list.length - 1, "aria-label": "Mover después", onclick: () => commit(moveItem(gallery(), index, index + 1)) }, Icon("chevronRight", "size-4")),
        ),
      ),
    );

  const List = () =>
    div(
      PanelHeader("Galería", "Fotos de tus trabajos. La primera fila sale en el inicio (las destacadas primero)."),
      label(
        {
          class: () =>
            `mb-4 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center transition ${isDragging.val ? "border-zinc-900 bg-zinc-100" : "border-zinc-300 bg-white hover:border-zinc-500"}`,
          ondragover: (event) => {
            event.preventDefault();
            isDragging.val = true;
          },
          ondragleave: () => (isDragging.val = false),
          ondrop: (event) => {
            event.preventDefault();
            isDragging.val = false;
            upload(event.dataTransfer.files);
          },
        },
        input({ type: "file", accept: "image/*", multiple: true, class: "sr-only", onchange: (event) => upload(event.target.files) }),
        () => (uploading.val ? div({ class: "size-6 animate-spin rounded-full border-2 border-zinc-200 border-t-zinc-900" }) : Icon("camera", "size-6 text-zinc-400")),
        p({ class: "text-sm font-medium text-zinc-700" }, () => (uploading.val ? `Subiendo ${uploading.val}…` : "Sube fotos (puedes elegir varias)")),
        p({ class: "text-xs text-zinc-400" }, "Se comprimen solas antes de subirse."),
      ),
      () => {
        version.val;
        const list = gallery();
        return list.length ? div({ class: "grid grid-cols-3 gap-2" }, list.map((item, index) => Tile(item, index, list))) : p({ class: "text-center text-sm text-zinc-500" }, "Aún no hay fotos.");
      },
    );

  const Editor = (index) =>
    div(
      button({ type: "button", class: "mb-5 inline-flex items-center gap-2 text-sm font-medium text-zinc-500 hover:text-zinc-900", onclick: () => (selectedId.val = null) }, Icon("arrowLeft", "size-4"), "Toda la galería"),
      SchemaForm(getGalleryFields(adminStore.get("services"), adminStore.get("staff") ?? []), `gallery.${index}`),
      button({ type: "button", class: "btn-secondary mt-8 w-full text-red-600 hover:border-red-300 hover:text-red-700", onclick: () => remove(selectedId.rawVal) }, Icon("trash", "size-4"), "Quitar foto"),
    );

  return div(() => {
    version.val;
    adminStore.formVersion.val;
    const index = gallery().findIndex((item) => item.id === selectedId.val);
    return index >= 0 ? Editor(index) : List();
  });
}
