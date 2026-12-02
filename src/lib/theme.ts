/** Switches the theme and remembers it in this browser. Browser only. */
export function toggleTheme(): "light" | "dark" {
  const root = document.documentElement;
  const next = root.dataset.theme === "light" ? "dark" : "light";
  root.dataset.theme = next;
  try {
    localStorage.setItem("theme", next);
  } catch {
    // Private mode: the choice just lasts until the page is closed.
  }
  return next;
}
