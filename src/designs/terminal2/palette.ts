// Palettes are shared with Terminal: same names, same saved choice.
import { getStoredTheme, THEMES, type Theme } from "../terminal/lib/theme";

export { THEMES };

export function setPalette(theme: Theme) {
  document.querySelector(".t2")?.setAttribute("data-theme", theme);
  try {
    localStorage.setItem("sp-theme", theme);
  } catch {
    // The palette still changes for this page.
  }
}

/** Applies the saved palette and lets the boot CSS show the page. */
export function restorePalette(root: HTMLElement) {
  root.setAttribute("data-theme", getStoredTheme());
  delete document.documentElement.dataset.hold;
}
