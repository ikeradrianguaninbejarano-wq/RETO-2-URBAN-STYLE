import { $, feedback, fail } from './ui.js';
import { toggleFavorite } from '../models/preferences.js';
export function favoriteActions() {
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-favorite]");
    if (!button) return;
    try {
      const id = Number(button.dataset.favorite);
      const selected = !toggleFavorite(id);
      document
        .querySelectorAll(`[data-favorite="${id}"]`)
        .forEach((el) => el.setAttribute("aria-pressed", String(!selected)));
      feedback(
        selected
          ? "Prenda eliminada de favoritos."
          : "Prenda guardada en favoritos.",
      );
      if ($("#favorites-only")?.getAttribute("aria-pressed") === "true")
        $("#filters").dispatchEvent(new Event("change"));
    } catch (error) {
      fail(error);
    }
  });
}
