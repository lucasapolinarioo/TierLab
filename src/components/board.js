import { t, defaultTitle, tierName, detailText } from "../i18n.js";
import { $, all, canvas, ctx, layer, icon } from "../dom.js";
import { state, undo, redo } from "../state.js";
import { formats, palette } from "../data/defaults.js";
import { atlas, paintItem } from "../services/images.js";
import { settings, editItem, editTier } from "./dialogs.js";
import { target, zones, chooseTarget, draggable, contrast } from "./placement.js";

function box(x, y, w, h, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}
function text(
  str,
  x,
  y,
  size,
  color,
  max,
  italic = true,
  weight = 700,
  align = "left",
  squeeze = 1,
) {
  ctx.save();
  ctx.font = (italic ? "italic " : "") + weight + " " + size + "px Barlow, sans-serif";
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  str = str.toUpperCase();
  const width = ctx.measureText(str).width * squeeze;
  ctx.translate(x, y);
  ctx.scale(squeeze, 1);
  ctx.fillText(str, 0, -size * 0.035, max / squeeze);
  ctx.restore();
  return Math.min(max, width);
}
function overlay(x, y, w, h, label, fn, cls = "", symbol) {
  const el = document.createElement(fn ? "button" : "div");
  el.className = cls;
  el.style.cssText = `left:${(100 * x) / canvas.width}%;top:${(100 * y) / canvas.height}%;width:${(100 * w) / canvas.width}%;height:${(100 * h) / canvas.height}%`;
  if (fn) {
    el.title = label;
    el.setAttribute("aria-label", label);
    el.onclick = fn;
  }
  if (symbol) el.innerHTML = icon(symbol);
  layer.append(el);
  return el;
}
function render() {
  const [W, H] = formats[state.format],
    portrait = W < H;
  canvas.width = W;
  canvas.height = H;
  layer.replaceChildren();
  zones.length = 0;
  $("#dimensions").textContent = W + " × " + H + " px";
  all("#formats button").forEach((b, i) => b.setAttribute("aria-pressed", i === state.format));
  $("#undo").disabled = !undo.length;
  $("#redo").disabled = !redo.length;
  const count = state.rows.reduce((n, row) => n + row.items.length, 0);
  const head = portrait ? 104 : 108,
    margin = portrait ? 14 : 18,
    n = state.rows.length,
    gap = Math.min(9, 100 / n),
    rh = (H - head - (portrait ? 18 : 26) - (n - 1) * gap) / n;
  const lw = portrait ? 164 : 228,
    tx = margin + lw,
    tw = W - margin - tx;
  box(0, 0, W, H, 0, "#0c0c16");
  const scale = portrait ? 0.7 : 1;
  ctx.save();
  ctx.translate(margin + 4, head / 2);
  ctx.scale(scale, scale);
  ctx.transform(1, 0, -0.28, 1, 0, 0);
  palette.forEach((color, i) => box(i * 28, -26, 20, 52, 0, color));
  ctx.restore();
  const prefix = "TIER LIST   /   " + count + " " + t(count === 1 ? "TÍTULO" : "TÍTULOS");
  const counter = text(
    prefix,
    W - margin - 8,
    head / 2 + 5,
    portrait ? 25 : 34,
    "#d7d8e4",
    W * (portrait ? 0.24 : 0.25),
    true,
    700,
    "right",
  );
  const start = portrait ? 153 : 214,
    available = W - margin - counter - start - 116;
  const yearSpace = state.year
    ? Math.min(available * 0.34, state.year.length * (portrait ? 23 : 32) + 18)
    : 0;
  const font = portrait ? 53 : 71;
  let end =
    start +
    text(
      defaultTitle(state),
      start,
      head / 2 + 4,
      font,
      "#fff",
      available - yearSpace,
      true,
      700,
    );
  if (state.year) {
    end += portrait ? 18 : 32;
    end += text(state.year, end, head / 2 + 4, font, palette[0], yearSpace);
  }
  overlay(margin, 10, end - margin, head - 20, t("Editar título"), settings);
  overlay(end + 16, head / 2 - 26, 52, 52, t("Personalizar lista"), settings, "edit", "pencil");
  state.rows.forEach((row, i) => {
    const y = head + i * (rh + gap),
      cy = y + rh / 2,
      hero = i === 0 && state.hero;
    box(tx - 7, y, tw + 7, rh, 8, hero ? "#1d152b" : "#1a1b2b");
    if (hero) {
      const bw = tw * 0.715,
        scale = Math.max(rh / 220, bw / 1273);
      const sw = bw / scale,
        sh = rh / scale,
        sx = Math.min(2029 - sw, 1625 - sw * 0.7);
      const dx = W - margin - bw,
        sy = 109 + (220 - sh) * 0.42;
      ctx.save();
      ctx.beginPath();
      ctx.rect(dx, y, bw, rh);
      ctx.clip();
      // The skyline starts below the lettering on the left of the source.
      const split = Math.max(dx, dx + (1024 - sx) * scale);
      if (split > dx) {
        ctx.drawImage(atlas, 1024, sy, 1, sh, dx, y, split - dx + 1, rh);
        const startY = Math.max(sy, 222);
        if (sy + sh > startY)
          ctx.drawImage(
            atlas,
            sx,
            startY,
            1024 - sx,
            sy + sh - startY,
            dx,
            y + (startY - sy) * scale,
            split - dx,
            rh - (startY - sy) * scale,
          );
      }
      ctx.drawImage(
        atlas,
        Math.max(sx, 1024),
        sy,
        sw - (split - dx) / scale,
        sh,
        split,
        y,
        bw - (split - dx),
        rh,
      );
      const shade = ctx.createLinearGradient(dx, 0, dx + bw * 0.4, 0);
      shade.addColorStop(0, "#1d152b");
      shade.addColorStop(0.43, "#1d152ba5");
      shade.addColorStop(1, "#1d152b00");
      box(dx, y, bw, rh, 0, shade);
      ctx.restore();
    }
    box(margin, y, lw, rh, 9, row.color);
    const ink = contrast(row.color),
      size = Math.min(rh * 0.51, lw * 0.55);
    const cx = margin + lw / 2;
    text(
      row.score,
      cx,
      cy - (tierName(row) ? size * 0.22 : 0),
      size,
      ink,
      lw * 0.87,
      true,
      800,
      "center",
      0.98,
    );
    if (tierName(row))
      text(
        tierName(row),
        cx,
        cy + size * 0.48,
        Math.min(size * 0.29, lw * 0.15),
        ink,
        lw * 0.88,
        false,
        700,
        "center",
      );
    overlay(
      margin,
      y,
      lw,
      rh,
      t("Editar nível") + " " + row.score + " · " + tierName(row),
      () => editTier(i),
    );
    const zone = overlay(tx, y, tw, rh, null, null, "drop" + (target === i ? " active" : ""));
    zones.push({ zone, y, rh });
    const pad = Math.min(16, rh * 0.08),
      area = tw - 2 * pad,
      height = rh - 2 * pad;
    const total = row.items.length;
    let best = 0,
      cols = 1,
      lines = 1,
      spacing = 6;
    for (let l = 1; l <= Math.max(1, total); l++) {
      const c = Math.max(1, Math.ceil(total / l)),
        s = Math.min(6, (height / l) * 0.04, (area / c) * 0.04);
      const h = Math.min((height - s * (l - 1)) / l, ((area - s * (c - 1)) / c) * 1.48);
      if (h > best) {
        best = h;
        cols = c;
        lines = l;
        spacing = s;
      }
      if (height / l < best) break;
    }
    const h = Math.min(best, tw * 0.45),
      w = h / 1.475,
      x = tx + pad,
      top = cy - (lines * h + (lines - 1) * spacing) / 2;
    row.items.forEach((item, j) => {
      const left = x + (j % cols) * (w + spacing),
        up = top + Math.floor(j / cols) * (h + spacing);
      paintItem(ctx, item, left, up, w, h);
      const el = overlay(left, up, w, h, item.name, () => editItem(i, j), "item");
      el.dataset.idx = j;
      el.dataset.row = i;
      draggable(el, item, { i, j });
    });
    let plusX = x + (total ? (((total - 1) % cols) + 1) * (w + spacing) : 0);
    const plusY = top + (lines - 1) * (h + spacing);
    if (hero && total === 1) {
      const item = row.items[0],
        sx = x + w + 42,
        sz = Math.min(h * 0.4, portrait ? 50 : 76);
      const max = tw * (portrait ? 0.57 : 0.615) - w - 52;
      text(item.name, sx, cy - (item.detail ? sz * 0.4 : 0), sz, "#fff", max);
      if (item.detail)
        text(detailText(item), sx + 2, cy + sz * 0.59, sz * 0.43, row.color, max);
      overlay(sx, top, max, h, t("Editar destaque"), () => editItem(i, 0));
      plusX = W - margin - pad - w;
    }
    if (plusX + w <= W - margin - pad + 1)
      overlay(
        plusX,
        plusY,
        w,
        h,
        t("Adicionar ao nível") + " " + row.score,
        () => chooseTarget(i),
        hero && total === 1 ? "add heroAdd" : "add",
        "plus",
      );
  });
}

export { render };
