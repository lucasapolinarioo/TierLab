import { library } from "../data/library.js";

const atlas = new Image();
atlas.src = "./assets/example.png";
let redraw = false;
const photos = new Map();
function getSource(item, refreshBoard = true) {
  if (item.slot) {
    const [r, j] = item.slot;
    return [atlas, 263 + 135.16 * j, 125 + 231 * r, 128, 188];
  }
  const url = item.src || library[item.id].image;
  if (!photos.has(url)) {
    const im = new Image();
    photos.set(url, im);
    im.onload = () => {
      if (refreshBoard && !redraw) {
        redraw = true;
        requestAnimationFrame(() => {
          redraw = false;
          document.dispatchEvent(new Event("tierlab:image"));
        });
      }
    };
    im.src = url;
  }
  const im = photos.get(url);
  return [im, 0, 0, im.naturalWidth, im.naturalHeight];
}
function paintItem(c, item, x, y, w, h) {
  const [im, sx, sy, sw, sh] = getSource(item);
  if (!sw || !sh) return;
  const fit = Math.min(w / sw, h / sh),
    cover = Math.max(w / sw, h / sh);
  const scale = (item.fill === false ? fit : cover) * (item.zoom || 1);
  const dw = Math.min(w, sw * scale),
    dh = Math.min(h, sh * scale);
  const cw = dw / scale,
    ch = dh / scale;
  if (dw < w - 0.01 || dh < h - 0.01) {
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    const blur = Math.min(w, h) * 0.07;
    c.filter = "blur(" + blur + "px) brightness(.68)";
    const k = cover * 1.5;
    c.drawImage(im, sx, sy, sw, sh, x + (w - sw * k) / 2, y + (h - sh * k) / 2, sw * k, sh * k);
    c.restore();
  }
  c.drawImage(
    im,
    sx + (sw - cw) * (item.x ?? 0.5),
    sy + (sh - ch) * (item.y ?? 0.5),
    cw,
    ch,
    x + (w - dw) / 2,
    y + (h - dh) / 2,
    dw,
    dh,
  );
}
function tile(item) {
  const el = document.createElement("canvas");
  el.width = 206;
  el.height = 304;
  paintItem(el.getContext("2d"), item, 0, 0, 206, 304);
  return el;
}
async function remoteImage([name, url], signal) {
  const r = await fetch(url, { signal, credentials: "omit", referrerPolicy: "no-referrer" });
  if (!r.ok || !/^image\/(jpeg|png|webp|avif|gif)/i.test(r.headers.get("content-type")))
    throw Error("imagem indisponível");
  const blob = await r.blob();
  if (blob.size > 6e6) throw Error("imagem muito grande");
  return prepareImage(blob, name);
}
async function prepareImage(blob, name) {
  const im = await createImageBitmap(blob);
  const c = document.createElement("canvas"),
    s = Math.min(1, 720 / Math.max(im.width, im.height));
  c.width = Math.round(im.width * s);
  c.height = Math.round(im.height * s);
  const g = c.getContext("2d");
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(im, 0, 0, c.width, c.height);
  im.close();
  return { name: name.slice(0, 140), src: c.toDataURL("image/jpeg", 0.93) };
}

export { atlas, photos, getSource, paintItem, tile, remoteImage, prepareImage };
