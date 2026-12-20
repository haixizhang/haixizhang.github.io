(() => {
  // An independent illustrative model. No hardware or vehicle data.
  const canvas = $("#arm"),
    ctx = canvas.getContext("2d"),
    render = document.createElement("canvas"),
    g = render.getContext("2d");
  const PI = Math.PI,
    TAU = 2 * PI,
    { sin, cos, atan2, sqrt, hypot, round, min, max, abs, acos } = Math;
  const add = (p, q) => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];
  const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
  const scaled = (p, k) => [p[0] * k, p[1] * k, p[2] * k];
  const muladd = (p, q, k) => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k];
  const unit = (p) => scaled(p, 1 / (hypot(...p) || 1));
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const X = [1, 0, 0],
    Y = [0, 1, 0],
    Z = [0, 0, 1];
  let w, h, scale, pixels, zbuf, view, right, up, shine;
  let az = 0.42,
    pitch = 0.26,
    lift = 0,
    grip = 0,
    cubeHeight = 0;
  const sun = unit([-0.5, 0.45, 1]);
  const blue = [32, 76, 246],
    dark = [21, 40, 92],
    ink = [19, 31, 60],
    rail = [108, 154, 251],
    white = [203, 219, 250],
    amber = [255, 102, 16],
    rubber = [16, 25, 45],
    bright = [67, 121, 254];
  function resize() {
    const r = canvas.getBoundingClientRect(),
      dpr = min(2, max(1.6, window.devicePixelRatio || 1));
    w = canvas.width = render.width = round(r.width * dpr);
    h = canvas.height = render.height = round(r.height * dpr);
    pixels = g.createImageData(w, h);
    zbuf = new Float32Array(w * h);
    scale = min(w / 488, h / 392);
    paint();
  }
  function project(p) {
    return [w * 0.515 + scale * dot(p, right), h * 0.837 - scale * dot(p, up), dot(p, view)];
  }
  function face(p, n, color) {
    const lambert = max(0, dot(sun, n)),
      fresnel = (1 - Math.abs(dot(view, n))) ** 3;
    const spec = max(0, dot(shine, n));
    const alpha = 0.55 + 0.56 * lambert + 0.13 * n[2],
      glint = 72 * spec ** 13 + 54 * spec ** 58 + 34 * fresnel;
    return [...project(p), color[0] * alpha + glint, color[1] * alpha + glint, color[2] * alpha + glint + 5];
  }
  // Orthographic rasterizer. Interpolate lighting and depth independently for each face.
  function tri(a, b, c) {
    const u = b[0] - a[0],
      v = b[1] - a[1],
      l = c[0] - a[0],
      k = c[1] - a[1],
      det = u * k - v * l;
    if (abs(det) < 0.001) return;
    const x0 = max(0, Math.ceil(min(a[0], b[0], c[0]))),
      x1 = min(w - 1, Math.floor(max(a[0], b[0], c[0])));
    const y0 = max(0, Math.ceil(min(a[1], b[1], c[1]))),
      y1 = min(h - 1, Math.floor(max(a[1], b[1], c[1])));
    const db = k / det,
      dc = -v / det,
      arr = pixels.data;
    for (let y = y0; y <= y1; y++) {
      let s = ((x0 - a[0]) * k - (y - a[1]) * l) / det,
        t = ((y - a[1]) * u - (x0 - a[0]) * v) / det;
      for (let x = x0, i = y * w + x0; x <= x1; x++, i++, s += db, t += dc) {
        if (s < -0.0001 || t < -0.0001 || s + t > 1.0001) continue;
        const r = 1 - s - t,
          z = a[2] * r + b[2] * s + c[2] * t;
        if (z <= zbuf[i]) continue;
        zbuf[i] = z;
        const j = i * 4;
        arr[j] = a[3] * r + b[3] * s + c[3] * t;
        arr[j + 1] = a[4] * r + b[4] * s + c[4] * t;
        arr[j + 2] = a[5] * r + b[5] * s + c[5] * t;
        arr[j + 3] = 255;
      }
    }
  }
  function quad(a, b, c, d) {
    tri(a, b, c);
    tri(a, c, d);
  }
  function tube(p, q, r, s, color, segments = 32, caps = true) {
    const axis = unit(sub(q, p)),
      a = unit(cross(axis, abs(axis[2]) < 0.9 ? Z : X)),
      b = cross(axis, a);
    const taper = (r - s) / hypot(...sub(q, p));
    const base = face(p, scaled(axis, -1), color),
      tip = face(q, axis, color);
    let pa, pb, pc, pd;
    for (let i = 0; i <= segments; i++) {
      const theta = (TAU * i) / segments,
        along = add(scaled(a, cos(theta)), scaled(b, sin(theta))),
        normal = unit(muladd(along, axis, taper));
      const v = muladd(p, along, r),
        z = muladd(q, along, s),
        A = face(v, normal, color),
        B = face(z, normal, color);
      if (i) quad(pa, A, B, pb);
      pa = A;
      pb = B;
      if (caps) {
        const C = face(v, scaled(axis, -1), color),
          D = face(z, axis, color);
        if (i) {
          tri(base, pc, C);
          tri(tip, pd, D);
        }
        pc = C;
        pd = D;
      }
    }
  }
  function lathe(p, axis, steps, count = 48) {
    for (let i = 1; i < steps.length; i++) {
      const [a, r] = steps[i - 1],
        [b, s, color] = steps[i];
      tube(muladd(p, axis, a), muladd(p, axis, b), r, s, color, count);
    }
  }
  function box(pos, ww, dd, hh, color) {
    const axes = [X, Y, Z],
      ext = [ww / 2, dd / 2, hh / 2];
    for (let j = 0; j < 3; j++) {
      const i = (j + 1) % 3,
        k = (j + 2) % 3;
      const s = dot(axes[j], view) > 0 ? 1 : -1,
        n = scaled(axes[j], s);
      const p = muladd(pos, n, ext[j]);
      const corner = (a, b) => face(muladd(muladd(p, axes[i], a * ext[i]), axes[k], b * ext[k]), n, color);
      quad(corner(-1, -1), corner(-1, 1), corner(1, 1), corner(1, -1));
    }
  }
  function cable(p, a, b, q, r, color) {
    let last = p;
    for (let i = 1; i <= 30; i++) {
      const t = i / 30,
        u = 1 - t;
      const pt = add(add(scaled(p, u * u * u), scaled(a, 3 * u * u * t)), add(scaled(b, 3 * t * t * u), scaled(q, t * t * t)));
      const dr = scaled(unit(sub(pt, last)), 0.52);
      tube(sub(last, dr), add(pt, dr), r, r, color, 9);
      last = pt;
    }
  }
  const at = (p, x = 0, y = 0, z = 0) => add(p, [x, y, z]);
  function joint(p, R, d) {
    const k = R / 39;
    lathe(p, Y, [
      [-d - 3, 28 * k],
      [-d, 33 * k, dark],
      [-d + 2, 36 * k, rail],
      [-d + 6, R, blue],
      [d - 6, R, blue],
      [d - 2, R - 3 * k, bright],
      [d, R - 6 * k, blue],
      [d + 1.5, 31 * k, ink],
      [d + 3, 30 * k, rail],
      [d + 4, 28 * k, blue],
      [d + 5, 24 * k, bright],
      [d + 6, 22 * k, blue],
      [d + 6.2, 13 * k, dark],
      [d + 7, 11.6 * k, white],
      [d + 8, 10 * k, rail],
    ]);
    for (let i = 0; i < 8; i++) {
      const a = (TAU * i) / 8 + PI / 8,
        c = at(p, cos(a) * 26 * k, d + 4, sin(a) * 26 * k);
      tube(c, at(c, 0, 1.2), 1.8 * k, 1.45 * k, ink, 7);
    }
  }
  function shaft(p, q, r, rr) {
    const d = unit(sub(q, p)),
      L = hypot(...sub(q, p));
    lathe(p, d, [
      [0, r],
      [20, r, blue],
      [34, r - 2, blue],
      [39, r - 3, bright],
      [41, r - 3, ink],
      [45, r - 4, white],
      [L - 46, rr - 4, rail],
      [L - 43, rr - 3, white],
      [L - 40, rr - 3, dark],
      [L - 35, rr - 1, blue],
      [L - 20, rr, blue],
      [L, rr, blue],
    ]);
    const n = unit(cross(d, Y));
    for (let off of [-1, 1]) {
      let a = muladd(muladd(p, d, 40), n, off * (r - 6)),
        b = muladd(muladd(q, d, -40), n, off * (rr - 6));
      tube(a, b, 3.6, 3, blue, 9);
    }
  }
  function arm() {
    const base = [-108, 0, 0],
      shoulder = at(base, 0, 0, 97),
      wrist = [150, 0, 189 + lift];
    const L1 = 164,
      L2 = 318,
      delta = sub(wrist, shoulder),
      dist = hypot(...delta);
    const a = atan2(delta[2], delta[0]) + acos((dist ** 2 + L1 ** 2 - L2 ** 2) / (2 * dist * L1));
    const elbow = at(shoulder, L1 * cos(a), 0, L1 * sin(a));
    lathe(
      base,
      Z,
      [
        [0, 62],
        [4, 65, dark],
        [9, 65, blue],
        [12, 61, bright],
        [13, 51, ink],
        [16, 50, white],
        [20, 49, blue],
        [24, 46, blue],
        [25, 43, dark],
        [27, 43, rail],
        [46, 42, blue],
        [50, 40, blue],
        [52, 40, ink],
        [56, 39, rail],
        [69, 37, blue],
        [88, 36, blue],
      ],
      72
    );
    for (let i = 0; i < 10; i++) {
      const a = (i * TAU) / 10,
        p = at(base, 56 * cos(a), 56 * sin(a), 11);
      tube(p, at(p, 0, 0, 3), 2.5, 2.1, ink, 6);
    }
    shaft(shoulder, elbow, 33, 31);
    shaft(elbow, wrist, 28, 23);
    joint(shoulder, 43, 42);
    joint(elbow, 39, 39);
    joint(wrist, 28, 30);
    const v = unit(sub(wrist, elbow));
    for (let s of [0, 8]) {
      cable(
        at(shoulder, -23, -5 + s, -15),
        at(shoulder, -92, -5 + s, 24),
        at(elbow, -92, -5 + s, 22),
        at(elbow, -11, -5 + s, 18),
        3.4,
        s ? dark : blue
      );
      cable(
        at(elbow, -18, -6 + s, 20),
        at(elbow, 1, -6 + s, 83),
        at(muladd(elbow, v, 105), 20, -6 + s, 36),
        at(muladd(elbow, v, 137), 0, -6 + s, 16),
        3.3,
        s ? dark : blue
      );
    }
    cable(at(muladd(wrist, v, -90), 0, -10, 11), at(wrist, 55, -10, 56), at(wrist, 44, -10, -45), at(wrist, 14, -10, -48), 3.3, dark);
    lathe(wrist, Z, [
      [-66, 21],
      [-62, 23, ink],
      [-55, 23, white],
      [-53, 24, dark],
      [-48, 24, blue],
      [-46, 23, ink],
      [-42, 23, rail],
      [-28, 23, blue],
      [-18, 21, blue],
      [0, 21, blue],
    ]);
    box(at(wrist, 0, 0, -68), 78, 34, 14, ink);
    box(at(wrist, 0, 0, -65), 74, 36, 8, blue);
    for (let s of [-1, 1]) {
      const x = s * (40 - 11 * grip);
      box(at(wrist, x, 0, -78), 13, 27, 13, blue);
      box(at(wrist, x, 0, -96), 7, 23, 36, dark);
      box(at(wrist, x - s * 3.75, 0, -103), 2.5, 20, 20, rubber);
      for (let step of [-78, -89]) {
        let p = at(wrist, x, step === -78 ? 13.5 : 11.5, step);
        tube(p, at(p, 1, 2), 2, 2, white, 10);
      }
    }
    box([150, 0, 24 + cubeHeight], 48, 48, 48, amber);
  }

  function floor() {
    ctx.save();
    const origin = project([0, 0, 0]),
      dx = project(X),
      dy = project(Y);
    ctx.setTransform(dx[0] - origin[0], dx[1] - origin[1], dy[0] - origin[0], dy[1] - origin[1], origin[0], origin[1]);
    const glow = (x, y, rx, ry, color) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(rx, ry);
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      grad.addColorStop(0, color);
      grad.addColorStop(1, "rgba(55,102,202,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    };
    glow(-110, 2, 180, 165, "rgba(62,110,255,.22)");
    glow(-109, 1, 97, 85, "rgba(6,29,105,.48)");
    glow(150, 2, 60, 55, "rgba(9,42,120,.19)");
    ctx.fillStyle = "#4166ac";
    for (let x = -320; x <= 320; x += 10) {
      for (let y = -230; y <= 230; y += 10) {
        const a = 1 - (x / 300) ** 2 - (y / 210) ** 2;
        if (a <= 0) continue;
        const r = x % 50 === 0 && y % 50 === 0 ? 1.05 : 0.7;
        ctx.globalAlpha = 0.56 * a;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = "#6382d7";
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.arc(-108, 0, 83, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.arc(-108, 0, 99, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = "#fe741e";
    ctx.strokeRect(114, -36, 72, 72);
    ctx.restore();
  }
  function paint() {
    if (!pixels) return;
    scale = min(w / 488, h / (392 + max(0, sin(az) - 0.51) * 26));
    view = [sin(az) * cos(pitch), cos(az) * cos(pitch), sin(pitch)];
    right = [cos(az), -sin(az), 0];
    up = cross(right, view);
    shine = unit(add(view, sun));
    ctx.clearRect(0, 0, w, h);
    floor();
    pixels.data.fill(0);
    zbuf.fill(-1e5);
    arm();
    // Fine screen-printed texture and silhouette accents.
    const arr = pixels.data;
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) {
        const j = i * 4;
        if (arr[j + 3] === 0) continue;
        const z = zbuf[i],
          dx = z - zbuf[i + 1],
          dy = z - zbuf[i + w],
          scaleY = dx > 10 || dy > 10 ? 0.75 : 1;
        const pattern = (((Math.imul(i, 15485863) ^ Math.imul(i, 5737)) >>> 7) & 255) / 255;
        const noise = (pattern - 0.5) * 17;
        const dotMark = (x + 2 * (y % 2)) % 5 == 0 && y % 4 == 0 ? 17 : 0;
        for (let k = 0; k < 3; k++) arr[j + k] = arr[j + k] * scaleY + noise + dotMark;
      }
    }
    g.putImageData(pixels, 0, 0);
    ctx.drawImage(render, 0, 0);
  }
  let raf;
  function redraw() {
    if (!raf)
      raf = requestAnimationFrame(() => {
        raf = null;
        paint();
      });
  }
  let pointer;
  canvas.onpointerdown = (e) => {
    pointer = [e.clientX, az];
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (pointer) {
      az = pointer[1] + (e.clientX - pointer[0]) * 0.009;
      redraw();
    }
  };
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = () => (pointer = null);
  canvas.onkeydown = (e) => {
    if (["ArrowRight", "ArrowLeft", "Home"].includes(e.key)) {
      e.preventDefault();
      az = e.key === "Home" ? 0.42 : az + (e.key === "ArrowRight" ? 1 : -1) * 0.15;
      redraw();
    }
  };
  canvas.ondblclick = () => {
    az = 0.42;
    redraw();
  };
  const pick = $("#pick"),
    run = $("#run");
  const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (10 + x * (-15 + 6 * x)));
  function pose(t) {
    const t1 = min(t, 5.6 - t),
      approach = smooth(t1 / 1.05),
      close = smooth((t1 - 1.05) / 0.48),
      rise = smooth((t1 - 1.53) / 1.02);
    lift = -58 * approach + 79 * rise;
    grip = close;
    cubeHeight = 79 * rise;
  }
  let raised = false;
  pick.onclick = () => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      raised = !raised;
      pose(raised ? 2.8 : 0);
      run.textContent = raised ? "Lower cube" : "Run simulation";
      redraw();
      return;
    }
    pick.disabled = true;
    const start = performance.now();
    function cycle(now) {
      const t = min(5.6, max(0, (now - start) / 1000));
      pose(t);
      paint();
      run.textContent =
        t < 1.05 ? "Approaching" : t < 1.53 ? "Gripping" : t < 2.8 ? "Lifting" : t < 4.07 ? "Lowering" : t < 4.55 ? "Releasing" : "Returning";
      if (t < 5.6) requestAnimationFrame(cycle);
      else {
        pick.disabled = false;
        run.textContent = "Run simulation";
      }
    }
    requestAnimationFrame(cycle);
  };
  new ResizeObserver(resize).observe(canvas);
  resize();
})();
