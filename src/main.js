import { setupLanguage } from "./i18n.js";
import { dialog, notice } from "./dom.js";
import "./components/toolbar.js";
import "./components/export.js";
import "./components/search.js";
import { migrateCovers } from "./data/library.js";
import { state } from "./state.js";
import { render } from "./components/board.js";
import { setTarget } from "./components/placement.js";
import { atlas } from "./services/images.js";
import { save, restoreList } from "./services/storage.js";

document.addEventListener("tierlab:change", () => {
  dialog.close();
  setTarget(null);
  render();
  save();
});
document.addEventListener("tierlab:image", render);
async function init() {
  setupLanguage(() => {
    setTarget(null);
    render();
    document.querySelector("#query").dispatchEvent(new Event("input"));
  });
  await restoreList();
  await Promise.all([
    atlas.decode(),
    document.fonts.load("italic 700 71px Barlow"),
    document.fonts.load("italic 800 110px Barlow"),
    document.fonts.load("700 30px Barlow"),
  ]);
  render();
  try {
    if (await migrateCovers(state)) {
      save();
      render();
    }
  } catch {
    notice(
      "Não foi possível recuperar as capas antigas. Recarregue a página para tentar novamente.",
    );
  }
}
init();
