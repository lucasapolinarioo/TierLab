import { t, tierName } from "../i18n.js";
import { $, board, query, notice, body, icon } from "../dom.js";
import { state, change } from "../state.js";
import { tile } from "../services/images.js";
import { modal } from "./dialogs.js";

let target = null;
const zones = [];
function contrast(color) {
  const [r, g, b] = color
    .slice(1)
    .match(/../g)
    .map((h) => parseInt(h, 16));
  return r * 299 + g * 587 + b * 114 > 143000 ? "#101123" : "#fff";
}
function setTarget(i) {
  target = i;
  $("#target").hidden = i === null;
  if (i !== null)
    $("#target span").textContent =
      t("Adicionar em") + " " + state.rows[i].score + " · " + tierName(state.rows[i]);
  zones.forEach(({ zone }, k) => zone.classList.toggle("active", i === k));
}
function chooseTarget(i) {
  setTarget(i === target ? null : i);
  if (target === null) return;
  if (innerWidth <= 850) $("aside").scrollIntoView({ block: "start" });
  query.focus({ preventScroll: true });
}
$("#target button").onclick = () => setTarget(null);
function insert(item, i, at) {
  change(() => state.rows[i].items.splice(at ?? state.rows[i].items.length, 0, item));
  notice(t("Item adicionado ao nível") + " " + state.rows[i].score);
}
function selectItem(item) {
  if (target !== null) return insert(item, target);
  modal("Escolha o nível", '<div class="row"><div id="thumb"></div><p></p></div>');
  $("#body p").textContent = item.name;
  const thumb = tile(item);
  thumb.style.width = "58px";
  $("#thumb").replaceWith(thumb);
  state.rows.forEach((r, i) => {
    const btn = document.createElement("button");
    btn.className = "choice";
    btn.innerHTML = "<b></b><span></span>" + icon("chevron-right");
    btn.firstChild.textContent = r.score;
    btn.firstChild.style.background = r.color;
    btn.firstChild.style.color = contrast(r.color);
    btn.children[1].textContent = tierName(r);
    btn.onclick = () => insert(item, i);
    body.append(btn);
  });
}
function draggable(el, item, source) {
  el.onpointerdown = (e) => {
    if (e.button !== 0 || e.pointerType === "touch") return;
    const x = e.clientX,
      y = e.clientY;
    let ghost,
      over = -1;
    const move = (ev) => {
      if (!ghost) {
        if (Math.hypot(ev.clientX - x, ev.clientY - y) < 6) return;

        ghost = tile(item);
        ghost.className = "ghost";
        document.body.append(ghost);
        document.body.classList.add("dragging");
      }
      ghost.style.left = ev.clientX + "px";
      ghost.style.top = ev.clientY + "px";
      over = zones.findIndex(({ zone }) => {
        const r = zone.getBoundingClientRect();
        return (
          ev.clientX >= board.getBoundingClientRect().left &&
          ev.clientX <= r.right &&
          ev.clientY >= r.top &&
          ev.clientY <= r.bottom
        );
      });
      zones.forEach(({ zone }, i) => zone.classList.toggle("active", over === i));
    };
    function finish(ev) {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      window.removeEventListener("blur", finish);
      if (!ghost) return;
      document.body.classList.remove("dragging");
      ghost.remove();
      setTarget(target);
      const stop = (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
      };
      window.addEventListener("click", stop, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", stop, true), 0);
      if (over < 0 || ev.type !== "pointerup") return;
      const hit = document.elementFromPoint(ev.clientX, ev.clientY)?.closest(".item");
      let index = hit
        ? +hit.dataset.idx +
          (ev.clientX > hit.getBoundingClientRect().left + hit.offsetWidth / 2 ? 1 : 0)
        : state.rows[over].items.length;
      if (!source) return insert(item, over, index);
      if (source.i === over && index > source.j) index--;
      change(() => {
        state.rows[source.i].items.splice(source.j, 1);
        state.rows[over].items.splice(index, 0, item);
      });
    }
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    window.addEventListener("blur", finish);
  };
}

export { zones, target, setTarget, chooseTarget, draggable, selectItem, contrast };
