const $ = (q) => document.querySelector(q);
for (const button of document.querySelectorAll("[data-open]")) {
  button.onclick = () => document.getElementById(button.dataset.open).showModal();
}
for (const dialog of document.querySelectorAll("dialog")) {
  dialog.onclick = (e) => {
    const r = dialog.getBoundingClientRect();
    if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dialog.close();
  };
}
for (const input of document.querySelectorAll(".scene input")) {
  const parent = input.parentElement;
  input.oninput = () => {
    parent.style.setProperty("--cut", input.value + "%");
    parent.querySelector(".before").hidden = input.value < 20;
    parent.querySelector(".after").hidden = input.value > 80;
  };
  input.oninput();
}
// An illustrative 2 s velocity rollout, in screen coordinates. No recorded robot data.
(() => {
  const svg = $("#rollout"),
    button = $("#replan");
  const origin = [40, 90],
    goal = [326, 90];
  const obstacles = [
    [189, 75],
    [177, 104],
    [174, 40],
  ];
  let scenario = 0;
  function update() {
    const [ox, oy] = obstacles[scenario],
      radius = 16,
      clearance = 13;
    let options = [];
    for (let k = -5; k <= 5; k++) {
      const yawRate = (0.32 * k) / 5,
        speed = 123;
      let path = [],
        blocked = false;
      for (let j = 0; j <= 20; j++) {
        const t = j / 10;
        const x = origin[0] + (k ? (speed * Math.sin(t * yawRate)) / yawRate : speed * t);
        const y = origin[1] + (k ? (speed * (1 - Math.cos(t * yawRate))) / yawRate : 0);
        path.push(x.toFixed(2) + "," + y.toFixed(2));
        if (Math.hypot(x - ox, y - oy) < radius + clearance) blocked = true;
      }
      const [x, y] = path.at(-1).split(",").map(Number);
      options.push({ path: path.join(" "), blocked, score: Math.hypot(x - goal[0], y - goal[1]) + (blocked ? 1e4 : 0), x, y });
    }
    options.sort((a, b) => b.score - a.score);
    const best = options.at(-1);
    const lines = options
      .map((o) => {
        const color = o === best ? "#007e70" : o.blocked ? "#c68160" : "#839bcc";
        return (
          '<polyline points="' +
          o.path +
          '" stroke="' +
          color +
          '" stroke-width="' +
          (o === best ? 3.8 : 1.35) +
          '" ' +
          (o.blocked ? 'stroke-dasharray="3 4"' : "") +
          "/>" +
          '<circle cx="' +
          o.x +
          '" cy="' +
          o.y +
          '" r="' +
          (o === best ? 4.5 : 2) +
          '" fill="' +
          color +
          '"/>'
        );
      })
      .join("");
    svg.innerHTML =
      '<defs><pattern id="map-grid" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M0 12V0H12" stroke="#d7e1e6" stroke-width=".9"/></pattern></defs>' +
      '<rect width="360" height="180" fill="url(#map-grid)"/>' +
      lines +
      '<circle cx="40" cy="90" r="15" fill="#101930"/><path d="M34 84L48 90L34 96L37 90Z" fill="white"/>' +
      '<circle cx="' +
      ox +
      '" cy="' +
      oy +
      '" r="29" stroke="#c1642d" stroke-dasharray="3 4" fill="#fa831b13"/>' +
      '<circle cx="' +
      ox +
      '" cy="' +
      oy +
      '" r="16" fill="#cc691b"/>' +
      '<circle cx="326" cy="90" r="10" stroke="#007e70" stroke-width="2"/><circle cx="326" cy="90" r="4" fill="#007e70"/>' +
      '<g font-family="Inter,sans-serif" font-size="11" fill="#43526f" text-anchor="middle"><text x="40" y="121">Robot</text><text x="326" y="118">Goal</text><text x="180" y="169" fill="#007e70">Selected path in teal</text></g>';
    svg.setAttribute(
      "aria-label",
      "Illustrative two-second rollout. The selected path " +
        (Math.abs(best.y - 90) < 1 ? "goes straight." : best.y < 90 ? "curves above the obstacle." : "curves below the obstacle.")
    );
  }
  button.onclick = () => {
    scenario = (scenario + 1) % obstacles.length;
    update();
  };
  update();
})();
