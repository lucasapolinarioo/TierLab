const enebaURL = (q) => "https://www.eneba.com/store/all?text=" + encodeURIComponent(q);
async function eneba(q, signal) {
  const response = await fetch("https://r.jina.ai/" + enebaURL(q), {
    signal,
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  if (!response.ok) throw Error(response.status);
  const page = await response.text(),
    covers = new Map();
  for (const [, title, path] of page.matchAll(
    /!\[(?:Image \d+: )?([^\]\n]+)\]\(https:\/\/(imgproxy\.eneba\.games\/[\w/:.-]+)\)/g,
  )) {
    if (!path.includes("rs:fit:300/") || covers.has(path)) continue;
    const name = title.split(
      /\s+(?:\(PC\)|Steam Key|XBOX LIVE|PlayStation Network|Epic Games Key|GOG Key|Nintendo Switch Key)/i,
    )[0];
    covers.set(path, [name, "https://i0.wp.com/" + path]);
  }
  return [...covers.values()];
}
async function results(q, type, signal) {
  if (type === "Eneba") return eneba(q, signal);
  const term = encodeURIComponent(q);
  async function json(url) {
    const r = await fetch(url, { signal, credentials: "omit", referrerPolicy: "no-referrer" });
    if (!r.ok) throw Error(r.status);
    return r.json();
  }
  if (type === "Jogos") {
    const list = await json("https://www.cheapshark.com/api/1.0/games?title=" + term + "&limit=12");
    return list
      .filter((g) => /^\d+$/.test(g.steamAppID))
      .map((g) => [
        g.external,
        "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/" +
          g.steamAppID +
          "/library_600x900.jpg",
      ]);
  }
  if (type === "Filmes") {
    const list = await json(
      "https://v3-cinemeta.strem.io/catalog/movie/top/search=" + term + ".json",
    );
    return list.metas
      .filter((m) => /^tt\d+$/.test(m.id))
      .map((m) => [
        m.name,
        "https://images.weserv.nl/?url=images.metahub.space/poster/small/" + m.id + "/img&w=320",
      ]);
  }
  if (type === "Outros") {
    const list = await json(
      "https://api.openverse.org/v1/images/?q=" + term + "&page_size=12&mature=false",
    );
    return list.results
      .filter((r) => /^[a-f0-9-]+$/.test(r.id))
      .map((r) => [r.title || q, "https://api.openverse.org/v1/images/" + r.id + "/thumb/"]);
  }
  if (type === "commons") {
    const data = await json(
      "https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=" +
        term +
        "%20filetype%3Abitmap&gsrnamespace=6&gsrlimit=10&prop=imageinfo&iiprop=url&iiurlwidth=500&format=json&origin=*",
    );
    return Object.values(data.query?.pages || {})
      .sort((a, b) => a.index - b.index)
      .map((p) => [q, p.imageinfo?.[0]?.thumburl])
      .filter(([, url]) => /^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(url));
  }
  const list = await json(
    "https://" +
      type +
      ".wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=" +
      term +
      "&gsrlimit=12&prop=pageimages&piprop=thumbnail&pilicense=any&pithumbsize=500&format=json&origin=*",
  );
  return Object.values(list.query?.pages || {})
    .sort((a, b) => a.index - b.index)
    .filter((a) => a.thumbnail?.source.startsWith("https://upload.wikimedia.org/"))
    .map((a) => [a.title, a.thumbnail.source]);
}

export { results, enebaURL };
