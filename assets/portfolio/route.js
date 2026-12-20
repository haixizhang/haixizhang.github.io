(() => {
  const btns = document.querySelectorAll("[data-leg]");
  btns.forEach((b) =>
    b.addEventListener("click", () => {
      btns.forEach((other) => other.setAttribute("aria-pressed", String(b === other)));
      const d = b.dataset;
      document.querySelectorAll(".route .ring").forEach((r) => r.classList.toggle("current", r.id === "ring" + d.leg));
      document.getElementById("coords").textContent = d.point;
      document.getElementById("degrees").textContent = d.turn;
      document.getElementById("distance").textContent = d.distance;
    })
  );
})();
