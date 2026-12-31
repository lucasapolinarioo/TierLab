// The editor and the PNG use the same grid, measured in export pixels.
const ratio = 1.475;

export function planGrid(rows, width, available) {
  const counts = rows.map((row) => row.items.length);
  const tiers = counts.length;
  const pad = Math.min(10, (available / tiers) * 0.05);
  const inner = width - 2 * pad;
  const maxCols = Math.max(1, ...counts);
  const spacing = Math.min(5, (inner / maxCols) * 0.15, pad * 0.6);

  // For each capacity, reserve exactly the lines the renderer will draw.
  // Stop when another column would only make the common cover smaller.
  let best;
  for (let capacity = 1; capacity <= maxCols; capacity++) {
    const widthLimit = (inner + spacing) / capacity - spacing;
    if (best && widthLimit * ratio < best.h) break;
    const lines = counts.map((count) => Math.max(1, Math.ceil(count / capacity)));
    const total = lines.reduce((sum, n) => sum + n, 0);
    const heightLimit = (available - 2 * pad * tiers - spacing * (total - tiers)) / total;
    const h = Math.min(heightLimit, widthLimit * ratio, width * 0.45);
    if (h <= 0) continue;
    best = { h, lines, total };
  }

  // Prefer a single line if the extra wrap would gain very little size.
  const single = ((inner + spacing) / maxCols - spacing) * ratio;
  if (best.total > tiers && single >= best.h * 0.88 && single >= (available / tiers) * 0.7) {
    best = { h: single, lines: counts.map(() => 1), total: tiers };
  }

  const { h, lines, total } = best;
  const w = h / ratio;
  const inset = (available - total * h - (total - tiers) * spacing) / (2 * tiers);
  return lines.map((n, i) => ({
    h,
    w,
    spacing,
    pad,
    lines: n,
    cols: Math.max(1, Math.ceil(counts[i] / n)),
    height: 2 * inset + n * h + (n - 1) * spacing,
  }));
}
