// Só listas antigas usam índices de capas. Recupere as escolhas uma vez, sem executar o HTML.
const archive =
  "https://raw.githubusercontent.com/lucasapolinarioo/TierLab/1e150efce6c87938704bd9a060b8c0d00451f8ee/index.html";

export async function migrateCovers(state) {
  const items = state.rows
    .flatMap((row) => row.items)
    .filter((item) => Number.isInteger(item.id) && !item.src);
  if (!items.length) return false;
  const response = await fetch(archive, {
    signal: AbortSignal.timeout(15000),
    credentials: "omit",
  });
  if (!response.ok) throw Error("Arquivo indisponível");
  const html = await response.text();
  const line = html.split("\n").find((line) => line.startsWith("const library="));
  const old = JSON.parse(line.slice("const library=".length, -1));
  for (const item of items) {
    const src = old[item.id]?.[3];
    if (!src?.startsWith("data:image/")) throw Error("Capa indisponível");
    item.src = src;
    delete item.id;
  }
  return true;
}
