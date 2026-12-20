(() => {
  const $ = (q) => document.querySelector(q);
  const scale = $("#scale"),
    bias = $("#bias");
  const signed = (x, d = 1) => (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(x).toFixed(d);
  function update() {
    const s = Number(scale.value) / 100,
      b = Number(bias.value);
    $("#scaleVal").textContent = signed(s, 2) + "%";
    $("#biasVal").textContent = signed(b, 0) + " cm";
    scale.setAttribute("aria-valuetext", $("#scaleVal").textContent);
    bias.setAttribute("aria-valuetext", $("#biasVal").textContent);
    const values = [s * 10 + b, s * 40 + b];
    document.querySelectorAll(".track b").forEach((bar, i) => {
      const value = values[i];
      bar.style.width = (Math.abs(value) / 60) * 100 + "%";
      bar.style.left = 50 + (Math.min(value, 0) / 60) * 100 + "%";
      bar.style.background = value < 0 ? "#2852e4" : "#bd5b11";
      $(i ? "#far" : "#near").textContent = signed(value) + " cm";
    });
    const difference = Math.abs(values[1] - values[0]);
    $(".delta").firstChild.textContent = "After matching the near wall with translation alone, the far wall ";
    $("#delta").textContent = difference ? "is still " + difference.toFixed(1) + " cm off." : "also lines up.";
  }
  scale.oninput = bias.oninput = update;
  $("#defaults").onclick = () => {
    scale.value = 30;
    bias.value = 1;
    update();
  };
  update();
})();
