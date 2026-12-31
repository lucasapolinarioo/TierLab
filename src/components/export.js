import { t, defaultTitle } from "../i18n.js";
import { $, canvas, notice, icon } from "../dom.js";
import { state } from "../state.js";
import { modal } from "./dialogs.js";
import { render } from "./board.js";
import { getSource } from "../services/images.js";

async function finalImage() {
  const sources = state.rows.flatMap((r) => r.items.map((it) => getSource(it)[0]));
  await Promise.all([...new Set(sources)].map((im) => im.decode()));
  await document.fonts.ready;
  render();
  return canvas.toDataURL("image/png");
}
async function exportPNG() {
  try {
    const a = document.createElement("a");
    a.href = await finalImage();
    a.download =
      (defaultTitle(state).replace(/[^\p{L}\d]+/gu, "-") || "TierList") +
      "-" +
      canvas.width +
      "x" +
      canvas.height +
      ".png";
    a.click();
  } catch {
    notice("Uma imagem ainda não carregou. Tente novamente.");
  }
}
$("#download").onclick = exportPNG;
$("#preview").onclick = async () => {
  try {
    const src = await finalImage();
    modal(
      t("Prévia") + " · " + $("#dimensions").textContent,
      `<img alt="Prévia da tier list"><button class="primary">${icon("download")}Exportar PNG</button>`,
      true,
    );
    $("#body img").src = src;
    $("#body button").onclick = exportPNG;
  } catch {
    notice("Não foi possível abrir a prévia. Tente novamente.");
  }
};
