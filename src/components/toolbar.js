import { $, all, dialog, query } from "../dom.js";
import { state, undo, redo, change, historyStep, replaceList } from "../state.js";
import { initial } from "../data/defaults.js";
import { confirmAction } from "./dialogs.js";
import { setTarget } from "./placement.js";

$("#undo").onclick = () => historyStep(undo, redo);
$("#redo").onclick = () => historyStep(redo, undo);
function toggleMenu(open) {
  $("#menu").hidden = !open;
  $("#more").setAttribute("aria-expanded", open);
}
$("#more").onclick = () => toggleMenu($("#menu").hidden);
document.addEventListener("click", (e) => {
  if (!e.target.closest("#more")) toggleMenu(false);
});
$("#clear").onclick = () =>
  confirmAction("Limpar tier list?", "O título e os níveis serão mantidos.", () =>
    state.rows.forEach((r) => (r.items = [])),
  );
$("#new").onclick = () =>
  confirmAction("Nova tier list?", "A lista atual será substituída por uma lista vazia.", () =>
    replaceList(initial(false)),
  );
$("#reset").onclick = () =>
  confirmAction("Restaurar exemplo?", "A lista atual será substituída pelo exemplo de jogos.", () =>
    replaceList(initial()),
  );
all("#formats button").forEach(
  (b, i) =>
    (b.onclick = () => {
      if (i !== state.format) change(() => (state.format = i));
    }),
);
document.addEventListener("keydown", (e) => {
  if (dialog.open) return;
  if (e.key === "Escape") {
    toggleMenu(false);
    setTarget(null);
    query.blur();
  }
  if (e.target.tagName === "INPUT") return;
  if (e.key === "/") {
    e.preventDefault();
    query.focus();
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    e.preventDefault();
    $(e.shiftKey ? "#redo" : "#undo").click();
  }
});
