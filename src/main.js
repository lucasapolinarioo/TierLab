import { dialog } from "./dom.js";
import "./components/toolbar.js";
import "./components/export.js";
import { suggestions } from "./components/search.js";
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
  await restoreList();
  await Promise.all([
    atlas.decode(),
    document.fonts.load("italic 700 71px Barlow"),
    document.fonts.load("italic 800 110px Barlow"),
    document.fonts.load("700 30px Barlow"),
  ]);
  render();
  suggestions();
}
init();
