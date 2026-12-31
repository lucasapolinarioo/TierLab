import { $, all, query, dialog, notice } from "../dom.js";
import { state } from "../state.js";
import { library } from "../data/library.js";
import { initial } from "../data/defaults.js";
import { results, enebaURL } from "../services/providers.js";
import { photos, tile, getSource, prepareImage, remoteImage } from "../services/images.js";
import { selectItem, draggable } from "./placement.js";

const grid = $("#grid"),
  statusEl = $("#status");
let category = "Todos",
  request,
  debounce;
const clean = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\d]+/gu, " ")
    .trim();
const catalog = library
  .map(({ name, category: cat }, id) => ({ name, cat, id }))
  .concat(initial().rows.flatMap((r) => r.items.map((it) => ({ ...it, cat: "Jogos" }))));
function card(item, rank = -100) {
  const btn = document.createElement("button");
  btn.className = "card";
  btn.title = item.name + (item.source ? " · " + item.source : "");
  if (item.source) btn.dataset.source = item.source;
  btn.setAttribute("aria-label", "Adicionar " + item.name);
  const im = getSource(item, false)[0];
  const draw = () => btn.replaceChildren(tile(item));
  if (im.naturalWidth) draw();
  else im.addEventListener("load", draw, { once: true });
  btn.onclick = () => selectItem(item);
  draggable(btn, item);
  btn.dataset.rank = rank;
  grid.insertBefore(btn, [...grid.children].find((b) => +b.dataset.rank > rank) || null);
}
function clearGrid() {
  for (const url of photos.keys())
    if (
      !state.rows.some((r) => r.items.some((i) => i.src === url)) &&
      !library.some((entry) => entry.image === url)
    )
      photos.delete(url);
  grid.replaceChildren();
  grid.scrollTop = 0;
}
function suggestions(mix = false) {
  clearGrid();
  statusEl.textContent = "";
  $("#resultTitle").textContent = "Sugestões";
  $("#shuffle").hidden = false;
  const candidates = catalog.filter((item) => category === "Todos" || category === item.cat);
  if (mix) {
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
  }
  candidates.slice(0, 9).forEach(card);
}
async function importImage(file) {
  if (!file) return;
  if (!/^image\/(jpeg|png|webp|avif|gif)$/i.test(file.type))
    return notice("Use uma imagem PNG, JPG, WebP, GIF ou AVIF.");
  if (file.size > 20 * 1024 * 1024) return notice("Escolha uma imagem de até 20 MB.");
  try {
    const item = await prepareImage(
      file,
      query.value.trim() || file.name?.replace(/\.[^.]+$/, "") || "Imagem",
    );
    await getSource(item, false)[0].decode();
    selectItem(item);
  } catch {
    notice("Não foi possível abrir a imagem. Tente outro arquivo.");
  }
}
$("#upload").onclick = () => $("#file").click();
$("#file").onchange = (e) => {
  importImage(e.target.files[0]);
  e.target.value = "";
};
document.addEventListener("paste", (e) => {
  if (dialog.open) return;
  const file = [...e.clipboardData.files].find((f) => f.type.startsWith("image/"));
  if (file) {
    e.preventDefault();
    importImage(file);
  }
});
async function search(q) {
  const controller = new AbortController();
  request = controller;
  const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]);
  const sources =
    category === "Todos" ? ["Jogos", "Filmes", "pt", "en", "Outros"] : [category, "pt", "en"];
  if ((category === "Todos" || category === "Jogos") && q.length >= 2)
    sources.splice(1, 0, "Eneba");
  const seen = new Set(),
    key = clean(q);
  let errors = 0;
  const got = new Set();
  if (category === "Outros" || category === "Todos") sources.push("commons");
  await Promise.all(
    sources.map(async (type, i) => {
      let arr;
      try {
        arr = await results(
          q,
          type,
          AbortSignal.any([signal, AbortSignal.timeout(type === "Eneba" ? 12500 : 7000)]),
        );
      } catch {
        errors++;
        return;
      }
      if (controller.signal.aborted) return;
      const relevant =
        type === "pt" || type === "en"
          ? arr.filter(([name]) => {
              const title = clean(name);
              if (!title.includes(key)) return false;
              if (category === "Jogos")
                return !title.includes(" filme") && !title.includes(" serie");
              if (category === "Filmes")
                return !title.includes(" jogo") && !title.includes(" game");
              return true;
            })
          : arr;
      const list = relevant
        .slice(0, category === "Todos" ? 5 : 9)
        .map(([name, url], k) => {
          const title = clean(name);
          return {
            name,
            url,
            rank:
              (title === key ? -20 : title.startsWith(key) ? -7 : title.includes(key) ? -2 : 0) +
              k +
              i * 0.5 +
              (category !== "Todos" && i > 0 && type !== "Eneba" ? 5 : 0),
          };
        })
        .sort((a, b) => a.rank - b.rank)
        .filter(({ url }) => !seen.has(url) && seen.add(url));
      async function load() {
        while (list.length && !signal.aborted) {
          const next = list.shift();
          try {
            const item = await remoteImage([next.name, next.url], signal);
            if (signal.aborted) return;
            const id = item.src.slice(-1600) + item.src.length;
            if (got.has(id)) continue;
            if (type === "Eneba") item.source = "Eneba";
            got.add(id);
            card(item, next.rank);
            statusEl.textContent = "";
          } catch {
            errors++;
          }
        }
      }
      await Promise.all(Array.from({ length: 2 }, load));
    }),
  );
  if (controller.signal.aborted) return;
  statusEl.textContent = grid.children.length
    ? ""
    : (errors ? "Não foi possível carregar sugestões. " : "Nenhuma imagem encontrada. ") +
      "Abra o Google Imagens e cole o resultado aqui.";
}
function lookup() {
  clearTimeout(debounce);
  request?.abort();
  const q = query.value.trim(),
    key = clean(q);
  $("#cancelSearch").hidden = !q;
  $("kbd").hidden = !!q;
  $("#eneba").hidden = !q || !["Todos", "Jogos"].includes(category);
  $("#eneba").href = enebaURL(q);
  $("#google").hidden = !q;
  $("#google").href =
    "https://www.google.com/search?tbm=isch&q=" +
    encodeURIComponent(
      q + (category === "Jogos" ? " game cover" : category === "Filmes" ? " pôster filme" : ""),
    );
  if (!q) return suggestions();
  $("#resultTitle").textContent = "Resultados";
  $("#shuffle").hidden = true;
  clearGrid();
  catalog
    .filter(
      (it) => (category === "Todos" || category === it.cat) && key && clean(it.name).includes(key),
    )
    .slice(0, 12)
    .forEach(card);
  statusEl.textContent = "Buscando imagens…";
  debounce = setTimeout(() => search(q), 420);
}
query.oninput = lookup;
$("#cancelSearch").onclick = () => {
  query.value = "";
  lookup();
  query.focus();
};
$("#shuffle").onclick = () => suggestions(true);
all(".tabs button").forEach(
  (btn) =>
    (btn.onclick = () => {
      category = btn.textContent;
      all(".tabs button").forEach((b) => b.setAttribute("aria-pressed", b === btn));
      lookup();
    }),
);

export { suggestions };
