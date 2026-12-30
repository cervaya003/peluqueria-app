export const getEnabledSections = (site) => site.layout.sections.filter((section) => section.enabled);

/** Props de la primera sección activa de un tipo, o null. Las páginas internas reutilizan sus textos. */
export const getSectionProps = (site, type) => getEnabledSections(site).find((section) => section.type === type)?.props ?? null;

export const getVisibleServices = (site) => site.services.filter((service) => service.active !== false);

export const getService = (site, id) => getVisibleServices(site).find((service) => service.id === id) ?? null;

export const getCategoryName = (site, categoryId) => site.categories.find((category) => category.id === categoryId)?.name ?? "";

/** Categorías que tienen al menos un servicio visible. */
export const getUsedCategories = (site) => {
  const services = getVisibleServices(site);
  return site.categories.filter((category) => services.some((service) => service.categoryId === category.id));
};

export const getActiveStaff = (site) => site.staff.filter((member) => member.active !== false);

/** Quién aparece en «Conoce al equipo» (solo informativo). */
export const getTeam = (site) => getActiveStaff(site).filter((member) => member.showInTeam !== false);

export const getBookableStaff = (site) => getActiveStaff(site).filter((member) => member.bookable !== false);

/** Si nadie del equipo recibe citas, las citas son del negocio (una a la vez, con su horario). Igual que en el API. */
export const SHOP_ID = "negocio";
export const shopMember = (site) => ({ id: SHOP_ID, name: site.business?.name || "El negocio", role: "", days: [], from: "", to: "", bookable: true, active: true });

/** Quién puede recibir citas: el equipo que acepta citas o, si no hay nadie, el negocio. */
export const getBookingPool = (site) => {
  const staff = getBookableStaff(site);
  return staff.length ? staff : [shopMember(site)];
};

/** ¿El cliente elige con quién se atiende? Apagado (o sin nadie que reciba citas): se asigna solo. */
export const canChooseStaff = (site) => getBookableStaff(site).length > 0;

export const getStaffMember = (site, id) => site.staff.find((member) => member.id === id) ?? null;

/** ¿Esta persona hace todos estos servicios? (Un servicio sin lista de personas lo hace todo el equipo.) */
export const canPerform = (member, services) => services.every((service) => !service.staffIds?.length || service.staffIds.includes(member.id));

/** Personas que pueden atender un conjunto de servicios. */
export const staffFor = (site, services) => getBookableStaff(site).filter((member) => canPerform(member, services));

/** Etiquetas de la galería (para los filtros), en el orden en que aparecen. */
export const getGalleryTags = (site) => [...new Set(site.gallery.map((item) => item.tag?.trim()).filter(Boolean))];

/** Las fotos que muestra la sección de inicio: primero las destacadas. */
export const getGalleryPreview = (site, limit = 4) => [...site.gallery].sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, limit);

/** Logo para la pestaña y la app: el ícono si lo hay; si no, el logo. */
export const getIconUrl = (business) => business.iconUrl || business.logoUrl || "";

export const isBookingOpen = (site) => Boolean(site.booking?.enabled);
