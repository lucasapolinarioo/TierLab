import { tile } from "../services/images.js";

// Warp rows and columns separately so the grip follows the pointer while
// the edges lag behind, then oscillate back to the undeformed rectangle.
export function dragPreview(item, el, pointer) {
  const rect = el.getBoundingClientRect();
  const gripX = (pointer.clientX - rect.left) / rect.width;
  const gripY = (pointer.clientY - rect.top) / rect.height;
  const image = tile(item);
  const w = image.width,
    h = image.height,
    pad = 78;
  const ghost = document.createElement("canvas");
  ghost.className = "ghost";
  ghost.width = w + 2 * pad;
  ghost.height = h + 2 * pad;
  const temp = document.createElement("canvas");
  temp.width = ghost.width;
  temp.height = h;
  const a = temp.getContext("2d"),
    b = ghost.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scale = Math.min(120, Math.max(80, rect.width)) / w;
  ghost.style.width = ghost.width * scale + "px";
  ghost.style.height = ghost.height * scale + "px";
  document.body.append(ghost);
  let x = pointer.clientX,
    y = pointer.clientY,
    frame,
    last = 0;
  const springX = { d: 0, v: 0 },
    springY = { d: 0, v: 0 };
  function step(s, dt) {
    s.v += (-360 * s.d - 15 * s.v) * dt;
    s.d += s.v * dt;
    return Math.abs(s.d) + Math.abs(s.v) * 0.04;
  }
  function animate(now) {
    const dt = Math.min(0.032, (now - last) / 1000);
    last = now;
    const moving = step(springX, dt) + step(springY, dt) > 0.15;
    a.clearRect(0, 0, temp.width, h);
    b.clearRect(0, 0, ghost.width, ghost.height);
    if (!moving) {
      b.drawImage(image, pad, pad);
      frame = 0;
      return;
    }
    const dx = pad * Math.tanh(springX.d / pad),
      dy = pad * Math.tanh(springY.d / pad);
    for (let i = 0; i < h; i += 2) {
      const bend = 1 - Math.cos((i / h - gripY) * Math.PI);
      a.drawImage(image, 0, i, w, 2, pad + dx * bend * 0.5, i, w, 2);
    }
    for (let i = 0; i < temp.width; i += 2) {
      const bend = 1 - Math.cos(((i - pad) / w - gripX) * Math.PI);
      b.drawImage(temp, i, 0, 2, h, i, pad + dy * bend * 0.5, 2, h);
    }
    frame = requestAnimationFrame(animate);
  }
  b.drawImage(image, pad, pad);
  function move(px, py) {
    ghost.style.transform =
      "translate3d(" +
      (px - (pad + w * gripX) * scale) +
      "px," +
      (py - (pad + h * gripY) * scale) +
      "px,0)";
    if (!still) {
      springX.d = Math.max(-145, Math.min(145, springX.d + (x - px) / scale));
      springY.d = Math.max(-145, Math.min(145, springY.d + (y - py) / scale));
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(animate);
      }
    }
    x = px;
    y = py;
  }
  return {
    move,
    remove() {
      cancelAnimationFrame(frame);
      ghost.remove();
    },
  };
}
