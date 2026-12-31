const formats = [
  [2048, 1512],
  [2048, 2048],
  [1080, 1920],
];
const palette = ["#ffd46b", "#ff7b78", "#ffab63", "#98dfa9", "#78c8ff", "#b9a2ff"];
const labels = ["Monte Olimpo", "Perfeito", "Excelente", "Muito bom", "Bom", "Divertido"];
const titles = [
  ["Grand Theft Auto VI"],
  [
    "The Legend of Zelda",
    "Phantom Blade Zero",
    "Titanfall 2",
    "Dark Souls II: Scholar of the First Sin",
    "Blasphemous II",
    "God of War Ragnarök",
  ],
  [
    "The Witcher 3: Wild Hunt",
    "Dark Souls II",
    "Pragmata",
    "Resident Evil Requiem",
    "Persona 5 Royal",
    "Outer Wilds",
    "Astro Bot",
    "Resident Evil 4",
    "Dark Souls II: Crown of the Old Iron King",
    "Death Stranding 2",
    "Marvel’s Spider-Man 2",
  ],
  [
    "Ninja Gaiden: Ragebound",
    "AILIMIT",
    "Control Resonant",
    "Onimusha: Way of the Sword",
    "Dark Souls II: Crown of the Ivory King",
    "Ratchet & Clank: Rift Apart",
    "Kunitsu-Gami: Path of the Goddess",
    "Ender Magnolia",
    "Spider-Man: Miles Morales",
    "The Witcher 3: Hearts of Stone",
    "Horizon Zero Dawn",
    "Final Fight",
    "Iconoclasts",
  ],
  [
    "Senua’s Saga: Hellblade II",
    "Vanquish",
    "Captain Commando",
    "Castlevania: Portrait of Ruin",
    "Portal",
  ],
  ["Until Dawn", "Thank Goodness You’re Here!"],
];
function initial(example = true) {
  return {
    title: example ? "Jogos zerados" : "Minha tier list",
    year: example ? "2026" : "",
    format: 0,
    hero: true,
    rows: labels.map((name, i) => ({
      name,
      score: String(11 - i),
      color: palette[i],
      items: example
        ? titles[i].map((name, j) => ({
            name,
            slot: [i, j],
            detail: i ? "" : "24 DE DEZEMBRO    /    PS5",
          }))
        : [],
    })),
  };
}

export { formats, palette, initial };
