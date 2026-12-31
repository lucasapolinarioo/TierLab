import { t } from "./i18n.js";
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const icon = (name) =>
  `<svg class="ico" aria-hidden="true"><use href="./assets/icons.svg#i-${name}"/></svg>`;
all("[data-icon]").forEach((i) => (i.outerHTML = icon(i.dataset.icon)));
const dialog = $("#dialog"),
  body = $("#body"),
  query = $("#query"),
  board = $("#board"),
  canvas = $("#canvas"),
  ctx = canvas.getContext("2d"),
  layer = $("#overlay");
let timer;
function notice(text) {
  clearTimeout(timer);
  $("#toast").textContent = t(text);
  $("#toast").hidden = false;
  timer = setTimeout(() => ($("#toast").hidden = true), 2700);
}
function saved(text) {
  $("#saved span").textContent = t(text);
  if (text === "Falha ao salvar")
    notice("Não foi possível salvar a lista. Exporte o PNG antes de sair.");
}

export { $, all, icon, dialog, body, query, board, canvas, ctx, layer, notice, saved };
