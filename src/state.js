import { initial } from "./data/defaults.js";

let state = initial(false),
  undo = [],
  redo = [];
function replaceList(list) {
  state = list;
}
function refresh() {
  document.dispatchEvent(new Event("tierlab:change"));
}
function change(apply) {
  undo.push(structuredClone(state));
  if (undo.length > 40) undo.shift();
  redo = [];
  apply();
  refresh();
}
function historyStep(from, to) {
  if (!from.length) return;
  to.push(state);
  state = from.pop();
  refresh();
}

export { state, undo, redo, change, historyStep, replaceList };
