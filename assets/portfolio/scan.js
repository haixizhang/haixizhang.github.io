// Parametric vehicle and synthetic scan samples. Coordinates are in centimeters.
(() => {
  const canvas = $("#cloud"),
    ctx = canvas.getContext("2d"),
    toggle = $("#offset"),
    reset = $("#resetView");
  const { sin, cos, abs, min, max, sqrt, round, PI, exp } = Math,
    clamp = (a, l = 0, r = 1) => max(l, min(r, a));
  let seed = 8314;
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  const points = [],
    ground = [];
  // Densities, sizes and shades of the returns distinguish materials.
  const paint = [
    [95, 168, 255],
    [123, 221, 252],
    [56, 104, 230],
    [41, 76, 133],
    [25, 50, 91],
    [208, 255, 244],
    [68, 232, 216],
    [255, 160, 58],
    [106, 228, 238],
    [244, 252, 255],
    [79, 124, 204],
    [111, 152, 220],
  ];
  function dot(x, y, z, col = 0, r = 1, j = 0.17) {
    points.push(x + (rand() - 0.5) * j, y + (rand() - 0.5) * j, z + (rand() - 0.5) * j, col, r * (0.78 + 0.39 * rand()), 0.82 + 0.26 * rand());
  }
  function strip(a, b, n, c, r = 1) {
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      dot(a[0] * (1 - t) + b[0] * t, a[1] * (1 - t) + b[1] * t, a[2] * (1 - t) + b[2] * t, c, r);
    }
  }
  const profile = (x, v) => {
    for (let i = 2; i < v.length; i += 2) if (x <= v[i]) return v[i - 1] + (v[i + 1] - v[i - 1]) * clamp((x - v[i - 2]) / (v[i] - v[i - 2]));
    return v[v.length - 1];
  };
  const width = (x) => profile(x, [-225, 63, -219, 77, -202, 88, -170, 92, -143, 93, -92, 91, 50, 90, 151, 94, 202, 91, 221, 83, 225, 68]);
  const belt = (x) => profile(x, [-225, 61, -215, 72, -175, 81, -105, 89, 0, 91, 123, 95, 195, 93, 218, 88, 225, 78]);
  const roof = (x) => profile(x, [-122, 89, -105, 94, -48, 134, -28, 143, 0, 147, 55, 148, 86, 146, 110, 141, 134, 131, 188, 96, 196, 92]);
  const edge = (x, z) => width(x) - profile(z, [14, 5, 20, 1, 30, 0, 50, 2, 67, 0.5, 76, 0, 90, 3, 95, 5]);
  const arch = (x, z) => abs(abs(x) - 144) ** 2 + max(z - 36, 0) ** 2;
  // Body panels with open wheel wells, door seams and rocker trim.
  for (let x = -225; x <= 225; x += 1.56) {
    const b = belt(x),
      cabin = x > -122 && x < 196,
      h = cabin ? max(b, roof(x)) : b;
    for (const s of [-1, 1]) {
      for (let z = 15; z <= b; z += 2.16) {
        const a = arch(x, z);
        if (a < 40 ** 2) continue;
        const door = abs(x + 91 + (z - 50) * 0.08) < 0.9 || abs(x - 18 - (z - 50) * 0.09) < 0.9 || abs(x - 108 - (z - 75) * 0.5) < 1.1;
        const material =
          door && z > 22 ? 3 : a < 42 ** 2 ? 1 : z < 22 ? 3 : z < 27 ? 6 : z < 49 ? 2 : z < 66 ? 0 : z < 71 ? 1 : z < 76 ? 6 : z < 80 ? 2 : 0;
        dot(x, s * edge(x, z), z, material, 1.08);
      }
      if (cabin) {
        for (let z = b; z <= h - 2; z += 1.85) {
          const y = edge(x, b) - (z - b) * 0.32;
          const glass =
            z > b + 5 &&
            z < h - 6 &&
            x > -103 + (z - 94) * 1.37 &&
            x < 165 - (z - 94) * 1.04 &&
            abs(x - 22 + (z - 100) * 0.1) > 4 &&
            abs(x - 112 + (z - 102) * 0.32) > 2.8;
          const col = glass ? (z > b + 8 && z < h - 9 ? (rand() < 0.08 ? 6 : 3) : 4) : z < b + 2 ? 5 : z < b + 5 ? 2 : z > h - 5 ? 1 : 0;
          dot(x, s * y, z, col, glass ? 0.94 : 1.08);
        }
      }
    }
    const topWidth = edge(x, b) - 0.32 * (h - b);
    for (let yi = -50; yi <= 50; yi++) {
      const u = yi / 50,
        at = x + 4 * abs(u) ** 3;
      const glass = ((at > -104 && at < -39) || (at > 102 && at < 171)) && abs(u) < 0.95;
      const col = glass
        ? abs(u) > 0.91
          ? 4
          : abs(u - 0.39 + x * 0.002) < 0.095
            ? 2
            : rand() < 0.026
              ? 8
              : 10
        : abs(u) > 0.97
          ? 5
          : abs(u) > 0.92
            ? 0
            : !cabin && abs(abs(u) - 0.68) < 0.024
              ? 0
              : abs(u) > 0.8
                ? 1
                : rand() < 0.32
                  ? 6
                  : 1;
      dot(x, topWidth * u, h + 4.5 * (1 - u * u), col, glass ? 1.07 : 1);
    }
  }
  // A rounded nose, paired LED lamps, a grille and a diffuser.
  for (let u = -86; u <= 86; u += 1.1) {
    const a = abs(u),
      x = -225 + max(0, a - 62) * 0.84;
    for (let z = 16; z <= belt(x) + 4.5 * (1 - (a / width(x)) ** 2); z += 1.4) {
      const lamp = a > 38 && z > 48 + (a - 38) * 0.22 && z < 59 + (a - 38) * 0.25;
      const grill = z < 55 && z > 24 && a < 37 - (z - 45) ** 2 * 0.012;
      const intake = a > 50 && a < 75 && z > 20 && z < 39 - abs(a - 61) * 0.5;
      const t = z - 48 - (a - 38) * 0.22;
      const col = lamp
        ? t > 8 || t < 1.7 || a > 76
          ? 9
          : a > 66
            ? 6
            : 3
        : grill
          ? round(a) % 6 < 2
            ? 11
            : 4
          : intake
            ? z < 23
              ? 6
              : 3
            : z < 20
              ? 3
              : z > 57
                ? 1
                : 0;
      dot(x - max(0, min(z - 20, 56 - z)) * 0.17 + max(0, 25 - z) * 0.11, u, z, col, 1.01);
    }
    const xx = 225 - max(a - 66, 0) * 0.36;
    for (let z = 17; z <= belt(xx) + 4.5 * (1 - (a / width(xx)) ** 2); z += 1.6) dot(xx, u, z, z > 61 && z < 71 && a > 38 ? 7 : z < 28 ? 4 : 2, 1);
  }
  for (const s of [-1, 1]) {
    for (const x0 of [3, 92]) for (let z = 71; z < 75; z += 1.2) strip([x0 - 10, s * 92, z], [x0 + 4, s * 92, z], 13, z < 73 ? 4 : 5);
    strip([-86, s * 84, 95], [-84, s * 100, 99], 14, 3, 2.1);
    for (let a = 0; a < 2 * PI; a += 0.12)
      for (let v = -1.5; v <= 1.5; v += 0.22) {
        dot(-83 + 6 * cos(a) * cos(v), s * (101 + 10 * sin(a) * cos(v)), 100 + 5 * sin(v), v < -0.45 ? 3 : v < -0.1 ? 5 : 0, 1);
      }
    for (const hub of [-144, 144]) {
      for (let a = 0; a < 2 * PI; a += 0.036) {
        const dx = cos(a),
          dz = sin(a);
        for (let r = 4; r <= 36; r += 1.4) {
          const spoke = cos(a * 10 + r * 0.046);
          const col = r < 6 ? 2 : r < 9 ? 8 : r < 21 ? (spoke > 0.42 ? 5 : spoke > -0.1 ? 8 : 3) : r < 23 ? 5 : r < 25 ? 10 : r > 33 ? 3 : 4;
          dot(hub + r * dx, s * (92 - (r < 23 ? 1.6 : 0)), 36 + r * dz, col, 0.96);
        }
        for (let y = 67; y <= 91; y += 1.4) dot(hub + 36 * dx, s * y, 36 + 36 * dz, y < 89 ? 4 : 11, 1.13);
        if (dz > 0) for (let r = 40; r <= 43; r += 1.3) dot(hub + r * dx, s * 93, 36 + r * dz, r < 41 ? 3 : 6, 1);
      }
    }
  }
  // Roof-mounted sensor pod.
  for (let z = 152; z <= 175; z += 1.05) {
    const rad = z < 156 ? 21 : z < 160 ? 12 : z < 174 ? 15 : 13;
    for (let a = 0; a < PI * 2; a += 0.065) dot(8 + rad * cos(a), rad * sin(a), z, z < 156 ? 2 : z < 161 ? 4 : z < 168 ? 7 : z < 172 ? 3 : 1, 1.15);
  }
  for (let r = 0; r < 14; r += 1.4) for (let a = 0; a < PI * 2; a += 0.1) dot(8 + r * cos(a), r * sin(a), 175, 6, 1.2);
  // Sparse road returns in concentric rings, plus a little unstructured scatter.
  for (let i = 0; i < 35; i++) {
    const r = 75 + i * 8.6;
    for (let a = 0; a < PI * 2; a += 2.55 / r) {
      if (rand() < 0.28) continue;
      const x = r * cos(a) + rand() * 0.7,
        y = r * sin(a) + rand() * 0.7;
      ground.push(x, y, (i % 4 === 0 ? 0.53 : 0.24) * (0.32 + rand()) * clamp((320 - r) / 72));
    }
  }
  for (let i = 0; i < 4800; i++) {
    const x = 600 * (rand() - 0.5),
      y = 480 * (rand() - 0.5);
    ground.push(x, y, 0.36 * rand() * clamp((300 - abs(x)) / 50));
  }

  const samples = new Float32Array(points);
  points.length = 0;
  const home = 0.65,
    W = 1200,
    H = 768,
    S = W / 557,
    CX = W * 0.5,
    CY = H * 0.5 + S * 76;
  let yaw = home,
    offset = 0,
    depth = new Float32Array(W * H),
    frame = ctx.createImageData(W, H);
  canvas.width = W;
  canvas.height = H;
  let request = 0,
    transition = 0;
  function paintView() {
    request = 0;
    const c = cos(yaw),
      s = sin(yaw),
      cp = cos(0.345),
      sp = sin(0.345);
    const rgba = frame.data;
    depth.fill(-1e4);
    rgba.fill(0);
    const ax = S * c,
      ay = -S * s,
      bx = -S * s * sp,
      by = -S * c * sp,
      bz = -S * cp;
    for (let i = 0; i < ground.length; i += 3) {
      const x = ground[i],
        y = ground[i + 1],
        px = round(CX + x * ax + y * ay),
        py = round(CY + bx * x + by * y);
      if (px < 2 || px >= W - 2 || py < 0 || py >= H - 2) continue;
      const alpha = ground[i + 2] * clamp(min(px, W - px) / 125) * clamp((H - py) / 110);
      for (const k of [0, 1, W, W + 1]) {
        const j = 4 * (py * W + px + k);
        rgba[j] = 96;
        rgba[j + 1] = 159;
        rgba[j + 2] = 244;
        rgba[j + 3] = alpha * 255;
      }
    }
    // Render each return as a small depth-tested disk. Thin, staggered gaps
    // keep individual scan lines visible from oblique angles.
    const t = samples;
    for (let i = 0; i < t.length; i += 6) {
      const x = t[i],
        y = t[i + 1],
        z = t[i + 2],
        d = (-s * x - c * y) * cp + z * sp;
      const u = CX + ax * x + ay * y,
        v = CY + bx * x + by * y + bz * z;
      const k = t[i + 3],
        rgb = paint[k],
        r = S * t[i + 4] * 0.87;
      const bright = t[i + 5] * (1 + d * 0.00027);
      const x0 = round(u - r),
        x1 = round(u + r),
        y0 = round(v - r),
        y1 = round(v + r);
      for (let row = y0; row <= y1; row++) {
        const v2 = (row - v) ** 2;
        for (let col = x0; col <= x1; col++) {
          const j = row * W + col;
          if (d < depth[j]) continue;
          const q = (u - col) ** 2 + v2,
            alpha = (r * r - q) * 0.55 + 0.37;
          if (alpha < 0.17) continue;
          depth[j] = d;
          rgba[j * 4] = rgb[0] * bright;
          rgba[j * 4 + 1] = rgb[1] * bright;
          rgba[j * 4 + 2] = rgb[2] * bright;
          rgba[j * 4 + 3] = 255 * alpha;
        }
      }
    }
    if (offset > 0.005) {
      // A second scan with an exaggerated yaw error, in amber.
      const angle = offset * 0.3,
        ca = cos(angle),
        sa = sin(angle);
      for (let i = 0; i < t.length; i += 18) {
        const x = ca * t[i] - sa * t[i + 1],
          y = sa * t[i] + ca * t[i + 1],
          z = t[i + 2];
        if ((-s * x - c * y) * cp + z * sp < -8) continue;
        const px = round(CX + x * ax + y * ay),
          py = round(CY + x * bx + y * by + z * bz),
          j = py * W + px;
        for (const k of [j, j + 1, j + W, j + W + 1, j - 1, j - W]) {
          const f = k * 4,
            a = offset * (rgba[f + 3] > 0.1 ? 0.78 : 1);
          rgba[f] += a * (255 - rgba[f]);
          rgba[f + 1] += a * (102 - rgba[f + 1]);
          rgba[f + 2] += a * (12 - rgba[f + 2]);
          rgba[f + 3] = max(rgba[f + 3], 225 * offset);
        }
      }
    }
    ctx.putImageData(frame, 0, 0);
  }
  function draw() {
    reset.hidden = Math.abs(yaw - home) < 0.01;
    if (!request) request = requestAnimationFrame(paintView);
  }
  let origin = null;
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    origin = [e.clientX, yaw];
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!origin || !e.isPrimary) return;
    yaw = origin[1] - ((e.clientX - origin[0]) * 5.4) / canvas.clientWidth;
    draw();
  };
  canvas.onpointerup = canvas.onlostpointercapture = canvas.onpointercancel = () => (origin = null);
  canvas.onkeydown = (e) => {
    if (!["ArrowRight", "ArrowLeft", "Home"].includes(e.key)) return;
    e.preventDefault();
    yaw = e.key === "Home" ? home : yaw + (e.key === "ArrowRight" ? -0.15 : 0.15);
    draw();
  };
  reset.onclick = () => {
    yaw = home;
    canvas.focus({ preventScroll: true });
    draw();
  };
  toggle.onclick = () => {
    const active = toggle.getAttribute("aria-pressed") === "false";
    toggle.setAttribute("aria-pressed", String(active));
    toggle.querySelector("span").textContent = active ? "Realign point clouds" : "Simulate misalignment";
    const start = performance.now(),
      initial = offset,
      target = +active;
    const duration = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 460;
    cancelAnimationFrame(transition);
    function step(now) {
      const p = duration ? clamp((now - start) / duration) : 1;
      offset = initial + (target - initial) * p * p * (3 - 2 * p);
      draw();
      if (p < 1) transition = requestAnimationFrame(step);
    }
    step(start);
  };
  paintView();
})();
