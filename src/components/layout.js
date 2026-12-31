// All sizes are in PNG pixels. The editor scales the same layout down for display.
const ratio = 1.475;

// Find the largest cover height that fits without changing the aspect ratio.
export function pack(total, width, height) {
  let best = { h: 0 };
  for (let lines = 1; lines <= Math.max(total, 1); lines++) {
    if (height / lines <= best.h) break;
    const cols = Math.max(1, Math.ceil(total / lines));
    const spacing = Math.min(5, (height / lines) * 0.03, (width / cols) * 0.035);
    const h = Math.min(
      (height - spacing * (lines - 1)) / lines,
      ((width - spacing * (cols - 1)) / cols) * ratio,
    );
    if (h > best.h) best = { h, w: h / ratio, lines, cols, spacing };
  }
  return best;
}

// Give crowded tiers room for another line before shrinking all their covers.
// Reserve space for labels and keep the featured tier readable.
export function tierHeights(rows, width, available, hero) {
  const base = available / rows.length;
  const floor = rows.map((row, i) => {
    if (hero && i === 0 && row.items.length === 1) return base;
    return base * (row.items.length ? 0.7 : 0.48);
  });
  const pad = Math.min(10, base * 0.05);
  function needed(size) {
    const gap = Math.min(5, size * 0.03);
    const cols = Math.max(1, Math.floor((width - 2 * pad + gap) / (size / ratio + gap)));
    return rows.map(({ items }, i) => {
      const lines = Math.ceil(items.length / cols);
      return Math.max(floor[i], lines * (size + gap) - gap + 2 * pad);
    });
  }
  let lo = 0,
    hi = base - 2 * pad;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    if (needed(mid).reduce((a, b) => a + b, 0) <= available) lo = mid;
    else hi = mid;
  }
  const heights = needed(lo);
  const spare = available - heights.reduce((a, b) => a + b, 0);
  const deficit = heights.reduce((sum, h) => sum + Math.max(0, base - h), 0);
  return heights.map(
    (h) => h + spare * (deficit ? Math.max(0, base - h) / deficit : 1 / rows.length),
  );
}
