import { metaStore } from "../core/metaStore.js";

const shortId = () => crypto.randomUUID().slice(0, 8);

// Los valores por defecto vienen del API (/meta): no se duplican en el frontend.

export const createSection = (type) => ({
  id: `${type.toLowerCase()}-${shortId()}`,
  type,
  enabled: true,
  props: structuredClone(metaStore.get().sectionDefaults[type]),
});

export const createCategory = (name = "Nueva categoría") => ({ id: `cat-${shortId()}`, name });

export const createService = (categoryId) => ({
  id: `serv-${shortId()}`,
  ...structuredClone(metaStore.get().serviceDefaults),
  categoryId,
});

export const createStaff = () => ({ id: `staff-${shortId()}`, ...structuredClone(metaStore.get().staffDefaults) });

export const createGalleryItem = (imageUrl) => ({ id: `foto-${shortId()}`, ...structuredClone(metaStore.get().galleryDefaults), imageUrl });
