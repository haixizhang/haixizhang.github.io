(() => {
  const menu = document.getElementById("menuButton");
  const open = () => menu.getAttribute("aria-expanded") === "true";
  const set = (v) => menu.setAttribute("aria-expanded", String(v));
  menu.onclick = () => set(!open());
  document.addEventListener("click", (e) => {
    if (!menu.contains(e.target)) set(false);
  });
  document.addEventListener("focusin", (e) => {
    if (!menu.parentElement.contains(e.target)) set(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && open()) {
      set(false);
      menu.focus();
    }
  });
  window.matchMedia("(max-width:760px)").addEventListener("change", () => set(false));
})();
