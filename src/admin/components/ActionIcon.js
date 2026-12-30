import Icon from "../../ui/Icon.js";
import { busyAction } from "../agendaStore.js";

/** Ícono de un botón: spinner mientras su acción está en curso. */
const ActionIcon = (action, icon) => () => (busyAction.val === action ? Icon("loader", "size-4 animate-spin") : Icon(icon, "size-4"));
export default ActionIcon;
