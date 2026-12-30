import BusinessPanel from "./BusinessPanel.js";
import CategoriesPanel from "./CategoriesPanel.js";
import GalleryPanel from "./GalleryPanel.js";
import SectionsPanel from "./SectionsPanel.js";
import ServicesPanel from "./ServicesPanel.js";
import StaffPanel from "./StaffPanel.js";
import ThemePanel from "./ThemePanel.js";

export const PANELS = {
  services: { label: "Servicios", icon: "scissors", render: ServicesPanel },
  categories: { label: "Categorías", icon: "tag", render: CategoriesPanel },
  staff: { label: "Equipo", icon: "users", render: StaffPanel },
  gallery: { label: "Galería", icon: "camera", render: GalleryPanel },
  sections: { label: "Secciones", icon: "layout", render: SectionsPanel },
  theme: { label: "Apariencia", icon: "palette", render: ThemePanel },
  business: { label: "Negocio", icon: "store", render: BusinessPanel },
};
