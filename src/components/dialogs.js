import { template, t, defaultTitle, tierName, detailText } from "../i18n.js";
import { $, all, dialog, body, icon } from "../dom.js";
import { state, change } from "../state.js";
import { palette } from "../data/defaults.js";
import { paintItem } from "../services/images.js";

function modal(title, html, wide = false) {
  $("#dialogTitle").textContent = t(title);
  body.innerHTML = html;
  template(body)();
  dialog.classList.toggle("large", wide);
  if (!dialog.open) dialog.showModal();
}
$("#close").onclick = () => dialog.close();
dialog.addEventListener("click", (e) => {
  const r = dialog.getBoundingClientRect();
  if (
    e.target === dialog &&
    (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
  )
    dialog.close();
});
const foot = (name = "Salvar", extra = "") =>
  `<div class="row foot">${extra}<button type="button" onclick="this.closest('dialog').close()">Cancelar</button><button class="primary" type="submit">${name}</button></div>`;
function form(title, content, submit, button = "Salvar", extra = "") {
  modal(title, `<form class="form">${content}${foot(button, extra)}</form>`);
  $("#body form").onsubmit = (e) => {
    e.preventDefault();
    submit();
  };
}
function confirmAction(title, message, action) {
  form(title, "<p></p>", () => change(action), "Confirmar");
  $("#body p").textContent = t(message);
}
function settings() {
  form(
    "Personalizar tier list",
    `<label>Título<input id="title" required maxlength="80"></label>
 <label>Ano ou destaque em amarelo<input id="year" maxlength="18" placeholder="Opcional"></label>
 <label>Primeiro nível<select id="hero"><option value="true">Destaque com pôr do sol</option><option value="false">Igual aos demais</option></select></label>
 <p>Para editar a nota, o nome ou a cor de um nível, clique na faixa colorida.</p>`,
    () => {
      if (!$("#title").value.trim()) return $("#title").focus();
      change(() =>
        Object.assign(state, {
          customTitle: state.customTitle || $("#title").value.trim() !== defaultTitle(state),
          title:
            $("#title").value.trim() === defaultTitle(state)
              ? state.title
              : $("#title").value.trim(),
          year: $("#year").value.trim(),
          hero: $("#hero").value === "true",
        }),
      );
    },
  );
  $("#title").value = defaultTitle(state);
  $("#year").value = state.year;
  $("#hero").value = state.hero;
}
$("#settings").onclick = settings;
function editTier(i) {
  const adding = i === state.rows.length,
    row = state.rows[i] || {
      score: String(Number(state.rows.at(-1).score) - 1),
      name: "",
      color: palette[i % 6],
      items: [],
    };
  form(
    adding ? "Adicionar nível" : "Editar nível",
    `<div class="row"><label style="max-width:86px">Nota<input required maxlength="6" id="score"></label><label>Nome<input id="rowName" maxlength="32" placeholder="Opcional"></label></div>
 <label>Cor do nível</label><div class="row palette">${palette.map((c) => `<button type="button" aria-label="Cor ${c}" class="swatch" style="background:${c}"></button>`).join("")}<input aria-label="Cor personalizada" id="color" type="color"></div>
 ${adding ? "" : '<div class="row"><span>Posição</span><button type="button" class="icon end" id="up" aria-label="Subir nível">' + icon("arrow-up") + '</button><button type="button" class="icon" id="down" aria-label="Descer nível">' + icon("arrow-down") + "</button></div>"}`,
    () => {
      if (!$("#score").value.trim()) return $("#score").focus();
      change(
        () =>
          (state.rows[i] = {
            ...row,
            score: $("#score").value.trim(),
            customName: row.customName || $("#rowName").value.trim() !== tierName(row),
            name:
              $("#rowName").value.trim() === tierName(row) ? row.name : $("#rowName").value.trim(),
            color: $("#color").value,
          }),
      );
    },
    adding ? "Adicionar" : "Salvar",
    adding || state.rows.length === 1
      ? ""
      : `<button class="danger" type="button" id="delete">Excluir</button>`,
  );
  $("#score").value = row.score === "NaN" ? "" : row.score;
  $("#rowName").value = tierName(row);
  $("#color").value = row.color;
  const pick = () =>
    all(".swatch").forEach((b, j) =>
      b.classList.toggle("picked", palette[j] === $("#color").value),
    );
  all(".swatch").forEach(
    (b, j) =>
      (b.onclick = () => {
        $("#color").value = palette[j];
        pick();
      }),
  );
  $("#color").oninput = pick;
  pick();
  if (adding) return;
  const move = (delta) => change(() => state.rows.splice(i + delta, 0, state.rows.splice(i, 1)[0]));
  $("#up").disabled = !i;
  $("#down").disabled = i === state.rows.length - 1;
  $("#up").onclick = () => move(-1);
  $("#down").onclick = () => move(1);
  if ($("#delete"))
    $("#delete").onclick = () =>
      confirmAction(
        "Excluir nível?",
        "Os itens deste nível também serão removidos. Você pode desfazer essa ação.",
        () => state.rows.splice(i, 1),
      );
}
$("#addTier").onclick = () => editTier(state.rows.length);
function editItem(i, j) {
  const item = { ...state.rows[i].items[j] };
  form(
    "Editar item",
    `<label>Nome<input id="name" required maxlength="140"></label>
 <label>Detalhes do destaque<input id="detail" placeholder="Opcional, exibido quando estiver sozinho no topo" maxlength="80"></label>
 <label>Enquadramento<select id="fit"><option value="fit">Imagem inteira</option><option value="fill">Preencher automaticamente</option></select></label>
 <div class="row"><canvas id="thumb" width="196" height="289"></canvas>
 <div class="form" style="flex:auto;gap:6px">${[
   ["zoom", "Zoom"],
   ["x", "Horizontal"],
   ["y", "Vertical"],
 ]
   .map(
     ([id, label]) =>
       `<label>${label}<input type="range" min="${id === "zoom" ? 1 : 0}" max="${id === "zoom" ? 3 : 1}" step="0.01" id="${id}"></label>`,
   )
   .join("")}</div></div>
 <div class="row"><label>Nível<select id="dest"></select></label><label style="max-width:105px">Posição<input id="pos" type="number" required min="1"></label></div>`,
    () => {
      const dest = +$("#dest").value;
      if (!$("#name").value.trim()) return $("#name").focus();
      change(() => {
        item.name = $("#name").value.trim();
        if ($("#detail").value !== (detailText(item) || "")) {
          item.customDetail = true;
          item.detail = $("#detail").value.trim();
        }
        state.rows[i].items.splice(j, 1);
        state.rows[dest].items.splice(+$("#pos").value - 1, 0, item);
      });
    },
    "Salvar",
    '<button class="danger" type="button" id="remove">Remover</button>',
  );
  $("#name").value = item.name;
  $("#detail").value = detailText(item) || "";
  state.rows.forEach((r, k) =>
    $("#dest").add(
      new Option([r.score, tierName(r)].filter(Boolean).join(" · "), k, false, k === i),
    ),
  );
  $("#dest").onchange = () => {
    const d = +$("#dest").value;
    $("#pos").max = state.rows[d].items.length + (d === i ? 0 : 1);
    $("#pos").value = d === i ? j + 1 : $("#pos").max;
  };
  $("#dest").onchange();
  const update = () => {
    const c = $("#thumb").getContext("2d");
    c.clearRect(0, 0, 196, 289);
    paintItem(c, item, 0, 0, 196, 289);
  };
  for (const key of ["zoom", "x", "y"]) {
    const el = $("#" + key);
    el.value = item[key] ?? (key === "zoom" ? 1 : 0.5);
    el.oninput = () => {
      item[key] = +el.value;
      update();
    };
  }
  $("#fit").value = item.fill === false ? "fit" : "fill";
  $("#fit").onchange = () => {
    item.fill = $("#fit").value === "fill";
    for (const k of ["zoom", "x", "y"]) $("#" + k).value = item[k] = k === "zoom" ? 1 : 0.5;
    update();
  };
  update();
  $("#remove").onclick = () => change(() => state.rows[i].items.splice(j, 1));
}

export { settings, editItem, editTier, modal, confirmAction };
