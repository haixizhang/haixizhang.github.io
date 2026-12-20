(() => {
  const panel = document.getElementById("technical-figure"),
    image = document.getElementById("diagram-image"),
    surface = panel.querySelector(".diagram-surface");
  const zoom = document.getElementById("zoom"),
    next = document.getElementById("diagram-case");
  const figures = {
    camera: ["Cross-modal calibration", "Camera–LiDAR network", "/assets/img/projects/lccnet_architecture.svg", "/work/camera-lidar/", 1750],
    lidar: ["Spherical matching", "LiDAR–LiDAR network", "/assets/img/projects/lilinet_architecture.svg", "/work/lidar-lidar/", 1750],
    solver: ["C++ / Eigen", "Multi-frame Gauss–Newton solver", "/assets/portfolio/lidar-solver.svg", "/work/gauss-newton/#architecture", 1280],
    cabin: ["In-cabin perception", "From cabin sensors to occupant state", "/assets/img/projects/oms_architecture.svg", "/work/in-cabin/", 1520],
    training: ["ML infrastructure", "Calibration data pipeline", "/assets/img/projects/calibration_data_pipeline.svg", "", 1460],
    arm: ["Robotic Tool Handler", "From perception to gripper control", "/assets/img/tool.png", "", 900],
    mapping: ["TurtleBot2", "Mapping demo", "/assets/img/mapping.gif", "", 880],
  };
  function magnify(on) {
    surface.classList.toggle("zoomed", on);
    zoom.textContent = on ? "Fit to window" : "Enlarge diagram";
    zoom.setAttribute("aria-pressed", String(on));
    surface.scrollTop = surface.scrollLeft = 0;
  }
  zoom.onclick = () => magnify(!surface.classList.contains("zoomed"));
  document.querySelectorAll("[data-figure]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const key = btn.dataset.figure,
        [type, name, url, link, width] = figures[key];
      panel.querySelector(".meta").firstChild.textContent = ["arm", "mapping"].includes(key) ? "Rochester" : "Tensor Auto";
      document.getElementById("diagram-title").textContent = name;
      document.getElementById("diagram-category").textContent = type;
      image.alt = name;
      image.src = url;
      next.hidden = !link;
      if (link) next.href = link;
      surface.style.setProperty("--size", width + "px");
      magnify(false);
      panel.showModal();
    })
  );
  panel.addEventListener("close", () => image.removeAttribute("src"));
  const buttons = document.querySelectorAll("[data-missed]"),
    cells = document.querySelectorAll(".seat-dots i");
  buttons.forEach(
    (button) =>
      (button.onclick = () => {
        const missed = Number(button.dataset.missed),
          count = cells.length - missed;
        cells.forEach((cell, i) => cell.classList.toggle("miss", i >= count));
        buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
        document.getElementById("rate").textContent = ((count / cells.length) * 100).toFixed(1) + "%";
        document.getElementById("found").textContent = count + " detected";
        document.getElementById("missed").textContent = missed + " missed";
      })
  );
})();
