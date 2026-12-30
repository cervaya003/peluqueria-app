// Negocio dividido en apartados con chips: Identidad, Contacto, Ubicación, Horario, Reservas, Lealtad y Región.
// Cada apartado guarda en su propia parte del sitio (business, schedule, booking o loyalty).
import van from "vanjs-core";
import SchemaForm from "../components/SchemaForm.js";
import { FieldGroup, GroupHint, PanelHeader, SectionChips } from "../components/Panel.js";
import { adminStore } from "../adminStore.js";
import { getBusinessGroups } from "../schemas.js";

const { div } = van.tags;

// A nivel de módulo: el apartado elegido se conserva cuando el panel se vuelve a dibujar.
const activeGroup = van.state("Identidad");

export default function BusinessPanel() {
  const groups = Object.fromEntries(getBusinessGroups(adminStore.get("services")).map((group) => [group.title, { ...group, label: group.title }]));

  return div(
    PanelHeader("Negocio", "Identidad, contacto, horario, reservas y tarjeta de lealtad."),
    SectionChips(groups, activeGroup, "Apartados del negocio"),
    () => {
      const group = groups[activeGroup.val] ?? Object.values(groups)[0];
      return div({ class: "space-y-4" }, GroupHint(group.icon, group.hint), FieldGroup(group.title, SchemaForm(group.fields, group.base)));
    },
  );
}
