// Nombre, teléfono y correo del cliente. Los mismos campos al reservar y en «Mi perfil».
import van from "vanjs-core";
import { MAX, PHONE_COUNTRIES, filters } from "../../core/textRules.js";

const { div, p, span, label, input, select, option } = van.tags;

export function Field(text, control, problem = () => "", hint = "") {
  return label(
    { class: "block" },
    span({ class: "kicker mb-1.5 block text-[10px] text-muted" }, text),
    control,
    () => (problem() ? p({ class: "mt-1 text-xs text-red-600" }, problem()) : hint ? p({ class: "mt-1 text-xs text-muted" }, hint) : span()),
  );
}

/** `value`: estado con { name, country, phone, email }. `problems()`: mensajes por campo. */
export default function CustomerFields({ value, problems, requireEmail = false }) {
  const update = (key, filter = (text) => text) => (event) => {
    const text = filter(event.target.value);
    if (text !== event.target.value) event.target.value = text;
    value.val = { ...value.rawVal, [key]: text };
  };
  const invalid = (key) => () => String(Boolean(problems()[key]));
  const initial = value.rawVal;

  return div(
    { class: "space-y-4" },
    Field(
      "Nombre completo",
      input({ class: "field", autocomplete: "name", maxlength: MAX.NAME, value: initial.name, placeholder: "Nombre y apellido", oninput: update("name", filters.personName), "aria-invalid": invalid("name") }),
      () => problems().name,
    ),
    Field(
      "Teléfono",
      div(
        { class: "flex gap-2" },
        select(
          { class: "field w-28 shrink-0 px-2", "aria-label": "País", onchange: update("country") },
          PHONE_COUNTRIES.map((country) => option({ value: country.code, selected: initial.country === country.code }, `${country.code} ${country.dial}`)),
        ),
        input({ class: "field", type: "tel", inputmode: "numeric", autocomplete: "tel-national", maxlength: 14, value: initial.phone, placeholder: "10 dígitos", oninput: update("phone", filters.phone), "aria-invalid": invalid("phone") }),
      ),
      () => problems().phone,
    ),
    Field(
      requireEmail ? "Correo" : "Correo (opcional)",
      input({ class: "field", type: "email", inputmode: "email", autocomplete: "email", maxlength: MAX.EMAIL, value: initial.email, placeholder: "tu@correo.com", oninput: update("email", filters.email), "aria-invalid": invalid("email") }),
      () => problems().email,
    ),
  );
}
