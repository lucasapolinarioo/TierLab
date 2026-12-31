import { messages } from "./data/messages.js";
const countries = {
  pt: ["BR", "PT", "AO", "MZ", "GW", "CV", "ST", "TL"],
  es: [
    "ES",
    "MX",
    "AR",
    "CL",
    "CO",
    "PE",
    "EC",
    "BO",
    "PY",
    "UY",
    "VE",
    "PA",
    "PR",
    "CU",
    "DO",
    "CR",
    "GT",
    "HN",
    "NI",
    "SV",
    "GQ",
  ],
};
const zones = {
  pt: [
    "Africa/Luanda",
    "America/Noronha",
    "America/Belem",
    "America/Fortaleza",
    "America/Recife",
    "America/Araguaina",
    "America/Maceio",
    "America/Bahia",
    "America/Sao_Paulo",
    "America/Campo_Grande",
    "America/Cuiaba",
    "America/Santarem",
    "America/Porto_Velho",
    "America/Boa_Vista",
    "America/Manaus",
    "America/Eirunepe",
    "America/Rio_Branco",
    "Atlantic/Cape_Verde",
    "Africa/Bissau",
    "Africa/Maputo",
    "Europe/Lisbon",
    "Atlantic/Madeira",
    "Atlantic/Azores",
    "Africa/Sao_Tome",
    "Asia/Dili",
  ],
  es: [
    "America/Argentina/Buenos_Aires",
    "America/Argentina/Cordoba",
    "America/Argentina/Salta",
    "America/Argentina/Jujuy",
    "America/Argentina/Tucuman",
    "America/Argentina/Catamarca",
    "America/Argentina/La_Rioja",
    "America/Argentina/San_Juan",
    "America/Argentina/Mendoza",
    "America/Argentina/San_Luis",
    "America/Argentina/Rio_Gallegos",
    "America/Argentina/Ushuaia",
    "America/La_Paz",
    "America/Santiago",
    "America/Coyhaique",
    "America/Punta_Arenas",
    "Pacific/Easter",
    "America/Bogota",
    "America/Costa_Rica",
    "America/Havana",
    "America/Santo_Domingo",
    "America/Guayaquil",
    "Pacific/Galapagos",
    "Europe/Madrid",
    "Africa/Ceuta",
    "Atlantic/Canary",
    "Africa/Malabo",
    "America/Guatemala",
    "America/Tegucigalpa",
    "America/Mexico_City",
    "America/Cancun",
    "America/Merida",
    "America/Monterrey",
    "America/Matamoros",
    "America/Chihuahua",
    "America/Ciudad_Juarez",
    "America/Ojinaga",
    "America/Mazatlan",
    "America/Bahia_Banderas",
    "America/Hermosillo",
    "America/Tijuana",
    "America/Managua",
    "America/Panama",
    "America/Lima",
    "America/Puerto_Rico",
    "America/Asuncion",
    "America/El_Salvador",
    "America/Montevideo",
    "America/Caracas",
    "America/Buenos_Aires",
    "America/Cordoba",
    "America/Mendoza",
    "America/Jujuy",
    "America/Catamarca",
    "America/Santa_Isabel",
  ],
};
function detectLanguage() {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const locale = new Intl.Locale(navigator.language);
  for (const lang of ["pt", "es"]) if (zones[lang].includes(zone)) return lang;
  if (zone && zone.includes("/")) return "en";
  const region = locale.region || locale.maximize().region;
  return Object.keys(countries).find((lang) => countries[lang].includes(region)) || "en";
}
const automatic = detectLanguage();
let language = automatic;
function t(key) {
  const pair = messages[key];
  return language === "pt" || !Array.isArray(pair) ? key : pair[language === "en" ? 0 : 1];
}
function defaultTitle({ title: value, customTitle }) {
  if (customTitle) return value;
  return ["Minha tier list", "Jogos zerados"].includes(value) ? t(value) : value;
}
function tierName({ name: value, customName }) {
  if (customName) return value;
  return ["Monte Olimpo", "Perfeito", "Excelente", "Muito bom", "Bom", "Divertido"].includes(value)
    ? t(value)
    : value;
}
function detailText({ detail: value, customDetail }) {
  if (customDetail) return value;
  return value === "24 DE DEZEMBRO    /    PS5" ? t(value) : value;
}

// Capture only template text, before user input, search results or tier names are inserted.
function template(root) {
  const updates = [];
  for (const el of root.querySelectorAll("*")) {
    if (el.closest('[translate="no"]')) continue;
    for (const node of el.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE) continue;
      const value = node.nodeValue,
        key = value.trim();
      if (Object.hasOwn(messages, key))
        updates.push(() => {
          node.nodeValue = value.replace(key, t(key));
        });
    }
    for (const attr of ["title", "aria-label", "placeholder"]) {
      const value = el.getAttribute(attr);
      if (!value) continue;
      const key = value.replace(/ (?:\(Ctrl .+|#[a-fA-F0-9]+)$/, "");
      if (Object.hasOwn(messages, key))
        updates.push(() => el.setAttribute(attr, value.replace(key, t(key))));
    }
  }
  return () => updates.forEach((update) => update());
}
function setupLanguage(onChange) {
  const selector = document.querySelector("#language");
  if (!selector) {
    language = "pt";
    return;
  }
  const applyTemplate = template(document.body);
  try {
    selector.value = localStorage.getItem("tierlab-language") || "auto";
  } catch {}
  if (!selector.value) selector.value = "auto";
  function apply() {
    language = selector.value === "auto" ? automatic : selector.value;
    document.documentElement.lang = language;
    applyTemplate();
    selector.options[0].textContent = t("Automático") + " (" + automatic.toUpperCase() + ")";
    selector.title = t("Idioma") + " · " + selector.selectedOptions[0].textContent;
    document.querySelector("#languageCode").textContent = language.toUpperCase();
  }
  selector.onchange = () => {
    try {
      localStorage.setItem("tierlab-language", selector.value);
    } catch {}
    apply();
    onChange();
  };
  apply();
}
export { language, t, template, setupLanguage, defaultTitle, tierName, detailText };
