import { dragPreview } from "./drag-preview.js";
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
let tooltip;
function hideTooltip() {
  tooltip?.remove();
  tooltip = null;
}
function showTooltip(el, item) {
  const r = el.getBoundingClientRect();
  if (
    r.width >= 78 ||
    document.body.classList.contains("dragging") ||
    !matchMedia("(hover:hover)").matches
  )
    return;
  hideTooltip();
  tooltip = document.createElement("div");
  tooltip.className = "cover-preview";
  tooltip.append(tile(item), document.createTextNode(item.name));
  document.body.append(tooltip);
  const width = tooltip.offsetWidth,
    height = tooltip.offsetHeight;
  tooltip.style.left =
    Math.max(6, r.right + width + 16 < innerWidth ? r.right + 10 : r.left - width - 10) + "px";
  tooltip.style.top =
    Math.max(6, Math.min(innerHeight - height - 6, r.top + (r.height - height) / 2)) + "px";
}
window.addEventListener("scroll", hideTooltip, true);
window.addEventListener("resize", hideTooltip);
document.addEventListener("tierlab:change", hideTooltip);

function draggable(el, item, source) {
  if (source) {
    el.onmouseenter = () => showTooltip(el, item);
    el.onmouseleave = hideTooltip;
    el.onfocus = () => {
      if (el.matches(":focus-visible")) showTooltip(el, item);
    };
    el.onblur = hideTooltip;
  }
  el.onpointerdown = (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    hideTooltip();
    const x = e.clientX,
      y = e.clientY;
    let ghost,
      over = -1,
      scrollFrame = 0,
      px = x,
      py = y;
    function hitTest() {
      const left = board.getBoundingClientRect().left;
      over = zones.findIndex(({ zone }) => {
        const r = zone.getBoundingClientRect();
        return px >= left && px <= r.right && py >= r.top && py <= r.bottom;
      });
      zones.forEach(({ zone }, i) => zone.classList.toggle("active", over === i));
    }
    function autoScroll() {
      scrollFrame = 0;
      const speed = py < 50 ? -14 : py > innerHeight - 50 ? 14 : 0;
      if (!speed) return;
      const before = scrollY;
      window.scrollBy(0, speed);
      if (before !== scrollY) {
        hitTest();
        scrollFrame = requestAnimationFrame(autoScroll);
      }
    }
    function start() {
      ghost = dragPreview(item, el, e);
      document.body.classList.add("dragging");
      ghost.move(px, py);
      hitTest();
    }
    const touch = e.pointerType === "touch";
    const hold = touch ? setTimeout(start, 260) : null;
    function move(ev) {
      if (ev.pointerId !== e.pointerId) return;
      px = ev.clientX;
      py = ev.clientY;
      if (!ghost) {
        if (Math.hypot(px - x, py - y) < 6) return;
        if (touch) {
          clearTimeout(hold);
          return;
        }
        start();
      }
      ghost.move(px, py);
      hitTest();
      if (!scrollFrame) scrollFrame = requestAnimationFrame(autoScroll);
    }
    function preventPan(ev) {
      if (ghost && ev.cancelable) ev.preventDefault();
    }
    function finish(ev) {
      if (ev.pointerId != null && ev.pointerId !== e.pointerId) return;
      clearTimeout(hold);
      cancelAnimationFrame(scrollFrame);
      window.removeEventListener("touchmove", preventPan);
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
    if (touch) window.addEventListener("touchmove", preventPan, { passive: false });
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    window.addEventListener("blur", finish);
  };
}

export { zones, target, setTarget, chooseTarget, draggable, selectItem, contrast };
