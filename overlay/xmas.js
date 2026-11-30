// Christmas on the jar page (overlay.html), only when the season is on (season.js). It adds to the usual
// drawing rather than changing it, so turning the season off brings the usual look back untouched:
// - the glass jar becomes a snow globe: a little snowy village inside (hills, houses with lit windows, a
//   chapel, pine trees, a snowman) under a crescent moon and twinkling stars, snow lying at the bottom and
//   drifting down, which swirls up when a gift lands, as when a snow globe is shaken; frost in the corners of
//   the glass, glints on it, snow on the rim with icicles under it;
// - now and then Santa's sleigh flies past above the jar, and always when a big gift lands, with his laugh
//   (media/santa_laugh.mp3) and sleigh bells (media/sleigh_bells.mp3) ringing all the way across (sfx.js);
//   once it has gone, "Merry Christmas" is written in gold across the sky and comes apart into glitter;
// - outside on the left, a little snowy yard: a big decorated Christmas tree with twinkling lights and a
//   shining star, presents under it, a lantern and a candy cane in the snow;
// - its wooden stand gets a cap of snow and a plaque counting down the days to Christmas; little pine trees, presents and
//   candy canes stand on it, and pine garlands with baubles climb the walls in place of the flowering vines;
// - the bow gets a jingle bell, the name tag a sprig of holly, and Ennie in the corner a knitted scarf;
// - the fish tank gets a snowy red lid, a string of Christmas lights, a pine tree and presents on its stand;
// - snow falls all round, within the jar's frame, and after 3 minutes with no gift the globe gives itself a
//   little shake.
// The colours of the ribbon, bow, lights, sparkles and the rest are in xmas.css, overlay.js and jardecor.js.
(() => {
  if (!window.XMAS) return;
  const NS = "http://www.w3.org/2000/svg";
  const wrap = document.getElementById("jarWrap");
  const TANK = window.JAR_THEME === "tank";
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const random = (a, b) => a + Math.random() * (b - a);
  const el = (name, attrs = {}, parent) => {
    const node = document.createElementNS(NS, name);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    parent?.append(node);
    return node;
  };
  const W = 272, H = 356;
  const [back, front] = [...wrap.querySelectorAll(":scope > .jar-svg:not(.jar-decor):not(.tank-decor):not(.tank-decor-back)")];

  // Shared paints, in their own little svg so every layer can use them.
  const paints = el("svg", { width: 0, height: 0, "aria-hidden": "true", style: "position:absolute" });
  wrap.prepend(paints);
  el("defs", {}, paints).innerHTML = `
    <linearGradient id="xGold" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#fff2b0"/><stop offset=".5" stop-color="#f2c94c"/><stop offset="1" stop-color="#b8860b"/></linearGradient>
    <linearGradient id="xPine" x1="0" x2="1"><stop offset="0" stop-color="#1f6b3e"/><stop offset=".5" stop-color="#3a9a5c"/><stop offset="1" stop-color="#1f6b3e"/></linearGradient>
    <linearGradient id="xSnow" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d9ecfa"/></linearGradient>
    <linearGradient id="xRed" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ff5a64"/><stop offset=".6" stop-color="#d21f2e"/><stop offset="1" stop-color="#9c0f1b"/></linearGradient>
    <radialGradient id="xBauble" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".25" stop-color="#fff" stop-opacity="0"/></radialGradient>`;

  // ---------- Small Christmas things, each standing on (x, y) ----------
  function pineTree(parent, x, y, size = 1) {
    const g = el("g", { transform: `translate(${x} ${y}) scale(${size})` }, parent);
    el("rect", { x: -3, y: -7, width: 6, height: 7, fill: "#7a4a22" }, g);
    for (const [top, half, low] of [[-46, 9, -30], [-36, 13, -18], [-25, 17, -6]]) {
      el("path", { d: `M0 ${top} L${half} ${low} Q0 ${low + 3} ${-half} ${low} Z`, fill: "url(#xPine)", stroke: "#164d2c", "stroke-width": 1, "stroke-linejoin": "round" }, g);
      // Snow along each tier's edge.
      el("path", { d: `M${-half + 2} ${low - 1} Q0 ${low + 2} ${half - 2} ${low - 1}`, fill: "none", stroke: "#fff", "stroke-width": 2, "stroke-linecap": "round", opacity: 0.9 }, g);
    }
    for (const [cx, cy, c] of [[-5, -22, "#d8323f"], [6, -14, "#f2c94c"], [-9, -10, "#f2c94c"], [3, -31, "#d8323f"], [10, -9, "#d8323f"]]) {
      el("circle", { cx, cy, r: 2, fill: c, stroke: "#fff", "stroke-width": 0.5 }, g);
    }
    el("path", { d: "M0 -54 L1.8 -49.5 L6.5 -49.5 L2.7 -46.6 L4.1 -42 L0 -44.8 L-4.1 -42 L-2.7 -46.6 L-6.5 -49.5 L-1.8 -49.5 Z", fill: "url(#xGold)", stroke: "#8a5a12", "stroke-width": 0.6 }, g);
    return g;
  }
  function present(parent, x, y, w, h, box, ribbon, angle = 0) {
    const g = el("g", { transform: `translate(${x} ${y}) rotate(${angle})` }, parent);
    el("rect", { x: -w / 2, y: -h, width: w, height: h, rx: 1.5, fill: box, stroke: "#00000033", "stroke-width": 0.8 }, g);
    el("rect", { x: -w / 2 - 1, y: -h - 3, width: w + 2, height: 5, rx: 1.5, fill: box, stroke: "#00000033", "stroke-width": 0.8 }, g);
    el("rect", { x: -2, y: -h - 3, width: 4, height: h + 3, fill: ribbon }, g);
    el("path", { d: `M0 ${-h - 3} C-8 ${-h - 12} -11 ${-h - 4} 0 ${-h - 3} C11 ${-h - 4} 8 ${-h - 12} 0 ${-h - 3}Z`, fill: ribbon, stroke: "#00000033", "stroke-width": 0.6 }, g);
    return g;
  }
  function candyCane(parent, x, y, size = 1, angle = 0) {
    const g = el("g", { transform: `translate(${x} ${y}) rotate(${angle}) scale(${size})` }, parent);
    const d = "M0 0 V-26 C0 -34 10 -34 10 -26 V-23";
    el("path", { d, fill: "none", stroke: "#fff", "stroke-width": 5, "stroke-linecap": "round" }, g);
    el("path", { d, fill: "none", stroke: "#d8323f", "stroke-width": 5, "stroke-linecap": "butt", "stroke-dasharray": "3.5 3.5" }, g);
    return g;
  }
  function jingleBell(parent, x, y, size = 1) {
    const g = el("g", { transform: `translate(${x} ${y}) scale(${size})` }, parent);
    el("path", { d: "M-5.5 9 C-5.5 2 -3.5 -0.5 0 -0.5 C3.5 -0.5 5.5 2 5.5 9 Z", fill: "url(#xGold)", stroke: "#8a5a12", "stroke-width": 0.8 }, g);
    el("rect", { x: -6.5, y: 8, width: 13, height: 2.2, rx: 1, fill: "#d9a92a", stroke: "#8a5a12", "stroke-width": 0.5 }, g);
    el("circle", { cy: 11.5, r: 1.7, fill: "#8a5a12" }, g);
    el("circle", { cx: -1.8, cy: 3, r: 1.2, fill: "#fff", opacity: 0.8 }, g);
    return g;
  }

  // ---------- The snow globe (the glass jar only) ----------
  let globeSnow = [];
  if (!TANK && back && front) {
    // The scene inside, behind the gifts and all within the glass: the sky's moon and stars up top, then the
    // village on its hills just above the snow lying at the bottom.
    const scene = el("g", { "clip-path": "url(#jarClip)", class: "globe-scene" }, back);
    // A soft blue dusk deepening towards the top, faint so the glass still reads as glass and the camera
    // picture shows through.
    el("defs", {}, scene).innerHTML = `
      <linearGradient id="xDusk" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#9cc4ea" stop-opacity=".45"/><stop offset=".55" stop-color="#cfe4f7" stop-opacity=".18"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <radialGradient id="xWindow"><stop offset="0" stop-color="#fff6c8"/><stop offset=".6" stop-color="#ffc94a"/><stop offset="1" stop-color="#ff9a2a"/></radialGradient>
      <radialGradient id="xMoonGlow"><stop offset=".45" stop-color="#fff6d0" stop-opacity=".7"/><stop offset="1" stop-color="#fff6d0" stop-opacity="0"/></radialGradient>`;
    el("rect", { x: -10, y: -10, width: W + 20, height: H * 0.75, fill: "url(#xDusk)" }, scene);
    // The crescent moon, high on the right, below the bow.
    el("circle", { cx: 206, cy: 150, r: 26, fill: "url(#xMoonGlow)" }, scene);
    el("path", { d: "M212 136 A15 15 0 1 0 216 164 A12 12 0 1 1 212 136Z", fill: "#fff3b8", stroke: "#f2d27a", "stroke-width": 0.8 }, scene);
    // Stars, each a little four-pointed glint that twinkles.
    const glint = (parent, x, y, r, fill = "#fff") => el("path", {
      d: `M0 ${-r} Q${r * 0.18} ${-r * 0.18} ${r} 0 Q${r * 0.18} ${r * 0.18} 0 ${r} Q${-r * 0.18} ${r * 0.18} ${-r} 0 Q${-r * 0.18} ${-r * 0.18} 0 ${-r}Z`,
      fill, transform: `translate(${x} ${y})`
    }, parent);
    const stars = [[38, 176, 4], [70, 206, 2.6], [150, 188, 3.4], [196, 214, 2.4], [250, 196, 3], [116, 230, 2.2], [24, 236, 2.4], [178, 160, 2.2], [92, 168, 2]]
      .map(([x, y, r]) => glint(scene, x, y, r, "#fffbe6"));
    // Far hills, then near hills, in snow.
    el("path", { d: `M-6 ${H - 52} C30 ${H - 74} 64 ${H - 76} 100 ${H - 60} C130 ${H - 48} 160 ${H - 80} 206 ${H - 72} C236 ${H - 66} 256 ${H - 58} ${W + 6} ${H - 64} V${H} H-6Z`, fill: "#e6f1fb", stroke: "#c9dff2", "stroke-width": 1 }, scene);
    // Little pine trees on the far hills.
    const farPine = (x, y, s) => {
      const g = el("g", { transform: `translate(${x} ${y}) scale(${s})` }, scene);
      el("path", { d: "M0 -22 L7 -8 L4 -8 L9 0 L-9 0 L-4 -8 L-7 -8Z", fill: "#3f7f5a", stroke: "#2c6146", "stroke-width": 0.8 }, g);
      el("path", { d: "M-5 -9 Q0 -7 5 -9 M-7 -1 Q0 1 7 -1", fill: "none", stroke: "#fff", "stroke-width": 1.4, "stroke-linecap": "round", opacity: 0.9 }, g);
    };
    farPine(24, H - 62, 0.9); farPine(38, H - 66, 0.7); farPine(176, H - 74, 0.8); farPine(250, H - 62, 1); farPine(262, H - 60, 0.7);
    el("path", { d: `M-6 ${H - 34} C26 ${H - 52} 58 ${H - 50} 92 ${H - 42} C126 ${H - 34} 150 ${H - 54} 190 ${H - 50} C222 ${H - 46} 246 ${H - 38} ${W + 6} ${H - 44} V${H} H-6Z`, fill: "#f4f9fe", stroke: "#d4e6f5", "stroke-width": 1 }, scene);
    // The village: houses with snowy roofs and warm windows, and a chapel with a steeple.
    const windows = [];
    const house = (x, y, w, h, wall, roof, s = 1.3) => {
      const g = el("g", { transform: `translate(${x} ${y}) scale(${s})` }, scene);
      el("rect", { x: -w / 2, y: -h, width: w, height: h, fill: wall, stroke: "#00000030", "stroke-width": 0.8 }, g);
      el("path", { d: `M${-w / 2 - 3} ${-h} L0 ${-h - w * 0.45} L${w / 2 + 3} ${-h}Z`, fill: roof, stroke: "#00000030", "stroke-width": 0.8 }, g);
      el("path", { d: `M${-w / 2 - 4} ${-h + 1} L0 ${-h - w * 0.45 - 1.5} L${w / 2 + 4} ${-h + 1} L${w / 2 + 1} ${-h + 2.5} C${w / 4} ${-h - 2} ${-w / 4} ${-h - 2} ${-w / 2 - 1} ${-h + 2.5}Z`, fill: "#fff", stroke: "#d4e6f5", "stroke-width": 0.6 }, g);
      el("rect", { x: w * 0.12, y: -h - w * 0.42, width: 3.6, height: 7, fill: "#8a5a3a" }, g);
      el("rect", { x: w * 0.12 - 0.6, y: -h - w * 0.42 - 1.6, width: 4.8, height: 2.2, rx: 1, fill: "#fff" }, g);
      const pane = (wx, wy, ww, wh) => { const p = el("rect", { x: wx, y: wy, width: ww, height: wh, rx: 0.8, fill: "url(#xWindow)", stroke: "#7a4a22", "stroke-width": 0.5 }, g); windows.push(p); };
      pane(-w / 2 + 3, -h + 4, 5, 5);
      pane(w / 2 - 8, -h + 4, 5, 5);
      el("rect", { x: -2.6, y: -7.5, width: 5.2, height: 7.5, rx: 2.4, fill: "#7a3d1a" }, g);
      return g;
    };
    // In the middle and left of the glass: Ennie sits in front of its lower right corner.
    house(78, H - 42, 22, 15, "#e8c79a", "#b5323c");
    house(176, H - 44, 18, 13, "#d9b07a", "#2f7d4f", 1.15);
    // The chapel, a little taller, with a steeple and a round window.
    const chapel = el("g", { transform: `translate(136 ${H - 46}) scale(1.3)` }, scene);
    el("rect", { x: -11, y: -18, width: 22, height: 18, fill: "#f3e6d2", stroke: "#00000030", "stroke-width": 0.8 }, chapel);
    el("path", { d: "M-14 -18 L0 -30 L14 -18Z", fill: "#a8323c", stroke: "#00000030", "stroke-width": 0.8 }, chapel);
    el("rect", { x: -4.5, y: -42, width: 9, height: 14, fill: "#f3e6d2", stroke: "#00000030", "stroke-width": 0.8 }, chapel);
    el("path", { d: "M-6 -42 L0 -54 L6 -42Z", fill: "#a8323c", stroke: "#00000030", "stroke-width": 0.8 }, chapel);
    el("path", { d: "M0 -54 V-60 M-2.5 -57.5 H2.5", stroke: "url(#xGold)", "stroke-width": 1.4, "stroke-linecap": "round" }, chapel);
    el("path", { d: "M-15 -17 L0 -31.5 L15 -17 L12 -16 C6 -21 -6 -21 -12 -16Z M-7 -41 L0 -55 L7 -41 L5 -40 C2 -43 -2 -43 -5 -40Z", fill: "#fff", stroke: "#d4e6f5", "stroke-width": 0.5 }, chapel);
    windows.push(el("circle", { cy: -35, r: 2.6, fill: "url(#xWindow)", stroke: "#7a4a22", "stroke-width": 0.5 }, chapel));
    windows.push(el("rect", { x: -3, y: -12, width: 6, height: 12, rx: 3, fill: "url(#xWindow)", stroke: "#7a4a22", "stroke-width": 0.5 }, chapel));
    // A lamp post between the houses.
    const lamp = el("g", { transform: `translate(108 ${H - 40}) scale(1.2)` }, scene);
    el("path", { d: "M0 0 V-22", stroke: "#2c3e50", "stroke-width": 1.6 }, lamp);
    el("circle", { cy: -24, r: 7, fill: "url(#xMoonGlow)" }, lamp);
    windows.push(el("rect", { x: -2.4, y: -27, width: 4.8, height: 5, rx: 1, fill: "url(#xWindow)", stroke: "#2c3e50", "stroke-width": 0.7 }, lamp));
    el("path", { d: "M-3.4 -27 L0 -30 L3.4 -27Z", fill: "#2c3e50" }, lamp);

    // Snow lying at the bottom, inside the glass, behind the gifts.
    const lying = el("g", { "clip-path": "url(#jarClip)" }, back);
    el("path", { d: `M-4 ${H + 4} V${H - 22} C30 ${H - 34} 70 ${H - 18} 110 ${H - 26} C150 ${H - 34} 196 ${H - 16} 236 ${H - 28} C252 ${H - 32} 266 ${H - 26} ${W + 4} ${H - 24} V${H + 4} Z`, fill: "url(#xSnow)" }, lying);
    el("path", { d: `M10 ${H - 26} C40 ${H - 34} 70 ${H - 22} 104 ${H - 28}`, fill: "none", stroke: "#fff", "stroke-width": 3, "stroke-linecap": "round", opacity: 0.9 }, lying);
    // A snowman on the snow, on the left, in a red scarf and a black hat.
    const snowman = el("g", { transform: `translate(34 ${H - 26})` }, lying);
    el("ellipse", { cy: 1, rx: 14, ry: 3, fill: "#c9dff2", opacity: 0.8 }, snowman);
    el("circle", { cy: -11, r: 12, fill: "url(#xSnow)", stroke: "#c9dff2", "stroke-width": 1 }, snowman);
    el("circle", { cy: -29, r: 8.5, fill: "url(#xSnow)", stroke: "#c9dff2", "stroke-width": 1 }, snowman);
    for (const cy of [-15, -9, -3]) el("circle", { cx: 0.5, cy, r: 1.3, fill: "#2c3e50" }, snowman);
    el("circle", { cx: -3, cy: -31, r: 1.2, fill: "#2c3e50" }, snowman);
    el("circle", { cx: 3, cy: -31, r: 1.2, fill: "#2c3e50" }, snowman);
    el("path", { d: "M0 -28.5 L8 -27 L0 -26.5Z", fill: "#f08a24" }, snowman);
    el("path", { d: "M-3.5 -25 Q0 -23 3.5 -25", fill: "none", stroke: "#2c3e50", "stroke-width": 0.9, "stroke-linecap": "round" }, snowman);
    el("path", { d: "M-8 -22 Q0 -18 8 -22 L8 -19 Q0 -15 -8 -19Z M3 -19 L6 -9 L9.5 -10 L6.5 -19.5Z", fill: "url(#xRed)", stroke: "#7e0d16", "stroke-width": 0.6 }, snowman);
    el("path", { d: "M-11 -11 L-22 -19 M-19 -17 L-22 -14 M11 -11 L21 -20 M18 -17.5 L21 -15", fill: "none", stroke: "#7a4a22", "stroke-width": 1.4, "stroke-linecap": "round" }, snowman);
    el("rect", { x: -7.5, y: -38, width: 15, height: 2.4, rx: 1, fill: "#2c3e50" }, snowman);
    el("rect", { x: -5, y: -47, width: 10, height: 9.5, rx: 1, fill: "#2c3e50" }, snowman);
    el("rect", { x: -5, y: -41.5, width: 10, height: 2, fill: "#d8323f" }, snowman);

    // Frost grown in from the corners of the glass, and glints that catch the light now and then.
    const frost = el("g", { "clip-path": "url(#jarClip)", fill: "none", stroke: "#fff", "stroke-linecap": "round", opacity: 0.95, filter: "drop-shadow(0 0 1px #9fcdf0)" }, front);
    front.querySelector("#bodyEdgeHalo")?.before(frost);
    const branch = (x, y, angle, length, depth) => {
      const x2 = x + Math.cos(angle) * length, y2 = y + Math.sin(angle) * length;
      el("path", { d: `M${x.toFixed(1)} ${y.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`, "stroke-width": Math.max(0.9, depth * 1.1) }, frost);
      if (depth <= 0) return;
      for (const t of [0.35, 0.65]) {
        const bx = x + (x2 - x) * t, by = y + (y2 - y) * t;
        branch(bx, by, angle - 0.75, length * 0.42, depth - 1);
        branch(bx, by, angle + 0.75, length * 0.42, depth - 1);
      }
      branch(x2, y2, angle + random(-0.3, 0.3), length * 0.55, depth - 1);
    };
    for (const [x, y, from, to] of [[0, H, -1.45, -0.15], [W, H, -2.99, -1.7], [0, 0, 0.15, 1.45], [W, 0, 1.7, 2.99]]) {
      for (let i = 0; i < 5; i++) branch(x, y, from + (to - from) * (i + 0.5) / 5 + random(-0.1, 0.1), random(34, 52), 2);
    }
    for (const [cx, cy] of [[0, H], [W, H], [0, 0], [W, 0]]) el("ellipse", { cx, cy, rx: 46, ry: 40, fill: "#ffffff", stroke: "none", opacity: 0.4 }, frost);
    const glints = [[28, 90, 5], [248, 250, 6], [40, 286, 4], [232, 70, 4.5], [140, 300, 3.5]]
      .map(([x, y, r]) => glint(front, x, y, r));
    for (const g of glints) front.append(g);
    if (!still) {
      stars.forEach(star => gsap.fromTo(star, { opacity: 0.25, scale: 0.6, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1.15, duration: random(0.9, 1.8), ease: "sine.inOut", yoyo: true, repeat: -1, delay: random(0, 2) }));
      glints.forEach(g => {
        gsap.set(g, { opacity: 0, scale: 0, transformOrigin: "50% 50%" });
        gsap.timeline({ repeat: -1, repeatDelay: random(3, 7), delay: random(0, 5) })
          .to(g, { opacity: 1, scale: 1.3, rotation: 45, duration: 0.35, ease: "power2.out" })
          .to(g, { opacity: 0, scale: 0, rotation: 90, duration: 0.5, ease: "power2.in" });
      });
      windows.forEach(w => gsap.to(w, { opacity: random(0.65, 0.85), duration: random(0.15, 0.4), ease: "steps(2)", yoyo: true, repeat: -1, repeatDelay: random(1, 4) }));
    } else {
      glints.forEach(g => g.setAttribute("opacity", 0));
    }
    // Snow drifting down inside the glass, in front of the gifts but faint, so they stay easy to see.
    const falling = el("g", { "clip-path": "url(#jarClip)", opacity: 0.85 }, front);
    front.querySelector("#bodyEdgeHalo")?.before(falling);
    for (let i = 0; i < (still ? 18 : 34); i++) {
      const r = random(1.2, 2.8);
      const flake = el("circle", { r, fill: "#fff", opacity: random(0.55, 0.95) }, falling);
      globeSnow.push(flake);
      gsap.set(flake, { x: random(4, W - 4), y: random(0, H) });
    }
  }
  function settleFlake(flake, from) {
    if (still) return;
    const y0 = from ?? -10;
    const duration = random(7, 13) * ((H - y0) / H);
    gsap.set(flake, { y: y0 });
    gsap.to(flake, { y: H - random(14, 28), duration, ease: "none", onComplete: () => { gsap.set(flake, { x: random(4, W - 4) }); settleFlake(flake); } });
    gsap.to(flake, { x: `+=${random(-14, 14)}`, duration: random(2, 3.5), ease: "sine.inOut", yoyo: true, repeat: Math.ceil(duration / 2) });
  }
  globeSnow.forEach(flake => settleFlake(flake, gsap.getProperty(flake, "y")));
  // A gift landing shakes the globe: the snow whirls up from the bottom and drifts down again.
  function swirlGlobe(tier) {
    if (still || !globeSnow.length) return;
    for (const flake of globeSnow) {
      gsap.killTweensOf(flake);
      const up = random(60, 160 + tier * 60);
      gsap.to(flake, {
        x: Math.max(4, Math.min(W - 4, gsap.getProperty(flake, "x") + random(-60, 60))),
        y: Math.max(4, gsap.getProperty(flake, "y") - up), duration: random(0.5, 0.9), ease: "power2.out",
        onComplete: () => settleFlake(flake, gsap.getProperty(flake, "y"))
      });
    }
  }

  // ---------- Outside the glass, in front: the stand, greenery, a bell on the bow ----------
  const decor = el("svg", { class: "jar-svg front xmas-decor", viewBox: "-14 -14 300 390", width: 300, height: 390, "aria-hidden": "true" });
  decor.style.zIndex = 9;
  wrap.append(decor);

  if (!TANK) {
    // Snow on the wooden stand, dripping over its edge, and a gold plaque on its front.
    el("path", {
      d: "M-12 357 C-13 347 2 347 14 349 C40 343 66 350 96 346 C126 342 156 350 186 346 C216 342 246 350 268 346 C280 345 285 350 284 357 C280 360 276 359 274 364 C272 368 268 368 266 362 C250 360 200 362 160 360 C140 359 132 366 128 366 C124 366 122 360 116 360 C80 361 40 359 20 361 C14 362 12 368 8 368 C4 368 4 362 0 361 C-6 360 -11 361 -12 357Z",
      fill: "url(#xSnow)", stroke: "#cfe3f3", "stroke-width": 0.8
    }, decor);
    // The plaque counts down the days to Christmas: "Còn 27 ngày nữa là Noel", on the 24th "Đêm nay là
    // Noel!", and from the 25th "Merry Christmas!" (by this computer's clock, looked at again every minute).
    const plaque = el("g", { transform: "translate(136 369)" }, decor);
    el("rect", { x: -62, y: -7, width: 124, height: 14, rx: 7, fill: "url(#xRed)", stroke: "url(#xGold)", "stroke-width": 1.6 }, plaque);
    const words = el("text", { y: 3, "text-anchor": "middle", fill: "#ffe9a8" }, plaque);
    const countdown = () => {
      const now = new Date();
      const christmas = new Date(now.getFullYear(), 11, 25);
      const days = Math.round((christmas - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
      const script = days <= 0;
      words.textContent = days > 1 ? `Còn ${days} ngày nữa là Noel 🎄` : days === 1 ? "Đêm nay là Noel! 🎄" : "Merry Christmas!";
      words.setAttribute("font-family", script ? "Pacifico, 'Segoe Script', cursive" : "'Segoe UI', system-ui, sans-serif");
      words.setAttribute("font-size", script ? 9 : 7.4);
      words.setAttribute("font-weight", script ? 400 : 700);
      // Kept inside the plaque however long the words are.
      words.removeAttribute("textLength");
      if (words.getComputedTextLength?.() > 114) {
        words.setAttribute("textLength", 114);
        words.setAttribute("lengthAdjust", "spacingAndGlyphs");
      }
    };
    countdown();
    setInterval(countdown, 60000);

    // Snow lying on the rim (overlay.html: the lip, 14..258 by -8..6), and icicles hanging from under it.
    el("path", {
      d: "M10 -6 C8 -14 20 -15 30 -13 C50 -17 70 -12 92 -15 C114 -18 136 -12 160 -15 C184 -18 206 -12 228 -15 C244 -17 262 -15 262 -8 C262 -4 258 -4 256 -1 C254 3 250 3 250 -1 C220 -3 190 -2 170 -2 C166 -2 165 3 162 3 C159 3 159 -2 154 -2 C110 -3 70 -2 40 -3 C36 -3 35 2 32 2 C29 2 29 -3 24 -3 C18 -3 12 -2 10 -6Z",
      fill: "url(#xSnow)", stroke: "#cfe3f3", "stroke-width": 0.8
    }, decor);
    const icicles = el("g", { fill: "#eaf6ff", stroke: "#b9dcf4", "stroke-width": 0.6, opacity: 0.95 }, decor);
    // None where the big bow hangs over the rim, on the right.
    for (let x = 22; x < 176; x += random(9, 15)) {
      const length = random(4, 11), width = random(1.6, 2.8);
      el("path", { d: `M${(x - width).toFixed(1)} 6 L${x.toFixed(1)} ${(6 + length).toFixed(1)} L${(x + width).toFixed(1)} 6Z` }, icicles);
    }
    // A sprig of holly on the left of the rim.
    const rimHolly = el("g", { transform: "translate(24 -10) rotate(-12) scale(1.15)" }, decor);
    rimHolly.innerHTML = `
      <path d="M-1 2 C-6 -3 -9 -1 -15 -6 C-12 -6 -12 -9 -14 -11 C-9 -9 -6 -11 -4 -8 C-4 -5 -2 -3 -1 2Z" fill="#2f7d4f" stroke="#1d5a36" stroke-width="1"/>
      <path d="M1 2 C6 -2 10 1 16 -3 C13 -4 14 -7 12 -9 C7 -7 5 -9 3 -6 C3 -3 1 -2 1 2Z" fill="#3c9a62" stroke="#1d5a36" stroke-width="1"/>
      <circle cx="-3" cy="4" r="3.4" fill="#d8323f" stroke="#7e0d16" stroke-width=".8"/><circle cx="3.5" cy="4.5" r="3.4" fill="#e8424e" stroke="#7e0d16" stroke-width=".8"/>
      <circle cx="0" cy="-.5" r="3.4" fill="#c4202e" stroke="#7e0d16" stroke-width=".8"/>`;

    // Pine garlands up both walls, where the vines were (jardecor.js), with baubles and little stars.
    const garland = (wall, inward, fromY, toY) => {
      const widthOf = y => wall + inward * (6 + Math.sin(y * 0.052) * 5);
      const g = el("g", {}, decor);
      let turn = 0;
      for (let y = fromY; y >= toY; y -= 5, turn++) {
        const x = widthOf(y);
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + turn * 0.6, len = random(6, 9);
          el("path", { d: `M${x.toFixed(1)} ${y} l${(Math.cos(a) * len).toFixed(1)} ${(Math.sin(a) * len * 0.8).toFixed(1)}`, stroke: k % 2 ? "#2f8a50" : "#1d6a3a", "stroke-width": 2.2, "stroke-linecap": "round" }, g);
        }
      }
      const COLOURS = ["#d8323f", "url(#xGold)", "#d8323f", "#3a7bd5"];
      for (let y = fromY - 12, i = 0; y > toY + 4; y -= 26, i++) {
        const x = widthOf(y) + (i % 2 ? 4 : -4) * inward;
        el("circle", { cx: x, cy: y, r: 4.6, fill: COLOURS[i % COLOURS.length], stroke: "#fff", "stroke-width": 0.8 }, g);
        el("circle", { cx: x, cy: y, r: 4.6, fill: "url(#xBauble)" }, g);
      }
      return g;
    };
    garland(6, 1, 296, 84);
    garland(266, -1, 346, 84);

    // Outside on the left, behind the little tree on the stand: a snowy yard with a big Christmas tree.
    const yard = el("g", { class: "xmas-yard" }, decor);
    decor.prepend(yard);
    el("path", { d: "M-132 378 C-130 364 -112 360 -92 363 C-70 358 -46 361 -26 364 C-14 366 -4 368 2 372 L2 380 L-132 380Z", fill: "url(#xSnow)", stroke: "#cfe3f3", "stroke-width": 0.8 }, yard);
    const treeLights = [];
    let treeStar = null;
    {
      const x = -62, base = 370, h = 172, top = base - h, step = (h - 14) / 5.6;
      const tree = el("g", {}, yard);
      el("rect", { x: x - 6, y: base - 16, width: 12, height: 16, rx: 2, fill: "#7a4a22", stroke: "#4e2e14", "stroke-width": 0.8 }, tree);
      const tiers = [];
      for (let i = 0; i < 5; i++) {
        const t0 = top + 10 + i * step, t1 = t0 + step * 1.6, half = 14 + i * 10;
        tiers.push({ t0, t1, half });
      }
      for (const { t0, t1, half } of [...tiers].reverse()) {
        el("path", { d: `M${x} ${t0} L${x + half} ${t1} Q${x + half * 0.5} ${t1 + 6} ${x} ${t1} Q${x - half * 0.5} ${t1 + 6} ${x - half} ${t1}Z`, fill: "url(#xPine)", stroke: "#164d2c", "stroke-width": 1, "stroke-linejoin": "round" }, tree);
        el("path", { d: `M${x - half + 3} ${t1 - 1} Q${x - half * 0.5} ${t1 + 4.5} ${x} ${t1 + 0.5} Q${x + half * 0.5} ${t1 + 4.5} ${x + half - 3} ${t1 - 1}`, fill: "none", stroke: "#fff", "stroke-width": 3, "stroke-linecap": "round", opacity: 0.95 }, tree);
      }
      // Gold tinsel swags across the tiers.
      tiers.slice(1).forEach(({ t0, t1, half }, i) => {
        const y = t0 + (t1 - t0) * 0.62, w = half * 0.78;
        el("path", { d: `M${x - w} ${y - 4} Q${x} ${y + 9} ${x + w} ${y - 6}`, fill: "none", stroke: "url(#xGold)", "stroke-width": 2, "stroke-linecap": "round", "stroke-dasharray": i % 2 ? "0" : "1 3" }, tree);
      });
      // Baubles and lights, scattered over each tier inside its outline.
      const BAUBLES = ["#d8323f", "url(#xGold)", "#3a7bd5", "#d8323f", "#c0c8d0"];
      const LIGHTS = ["#ff3b47", "#ffd76a", "#3fd17a", "#6fc3ff", "#ffffff"];
      tiers.forEach(({ t0, t1, half }, i) => {
        for (let k = 0; k < 2 + i; k++) {
          const y = t0 + (t1 - t0) * random(0.45, 0.85), spread = half * ((y - t0) / (t1 - t0)) * 0.8;
          const bx = x + random(-spread, spread), r = random(3.2, 4.6);
          el("circle", { cx: bx, cy: y, r, fill: BAUBLES[(i + k) % BAUBLES.length], stroke: "#fff", "stroke-width": 0.6 }, tree);
          el("circle", { cx: bx, cy: y, r, fill: "url(#xBauble)" }, tree);
        }
        for (let k = 0; k < 3 + i; k++) {
          const y = t0 + (t1 - t0) * random(0.3, 0.9), spread = half * ((y - t0) / (t1 - t0)) * 0.85;
          treeLights.push(el("circle", { cx: x + random(-spread, spread), cy: y, r: 1.9, fill: LIGHTS[(i * 3 + k) % LIGHTS.length], stroke: "#fff", "stroke-width": 0.4 }, tree));
        }
      });
      // The star on top, with a glow behind it.
      treeStar = el("g", { transform: `translate(${x} ${top + 6})` }, tree);
      el("circle", { r: 15, fill: "#fff3c2", opacity: 0.45 }, treeStar);
      el("path", { d: "M0 -11 L3.2 -3.6 L11 -3.4 L5 1.6 L7 9.4 L0 5 L-7 9.4 L-5 1.6 L-11 -3.4 L-3.2 -3.6Z", fill: "url(#xGold)", stroke: "#8a5a12", "stroke-width": 0.8 }, treeStar);
    }
    // Presents under the tree, a lantern and a candy cane in the snow.
    present(yard, -92, 373, 20, 15, "#d8323f", "#f2c94c", -5);
    present(yard, -70, 375, 14, 10, "#f2c94c", "#2f8a50", 4);
    present(yard, -40, 373, 22, 17, "#2f8a50", "#f2c94c", 3);
    present(yard, -22, 375, 13, 9, "#3a7bd5", "#ffffff", -6);
    candyCane(yard, -108, 372, 1, -8);
    const lantern = el("g", { transform: "translate(-122 372)" }, yard);
    el("circle", { cy: -11, r: 14, fill: "#fff3c2", opacity: 0.35, class: "lantern-glow" }, lantern);
    el("path", { d: "M-4 -25 A4 4 0 0 1 4 -25", fill: "none", stroke: "#2c3e50", "stroke-width": 1.4 }, lantern);
    el("path", { d: "M-6 -21 L6 -21 L4 -24 L-4 -24Z", fill: "#2c3e50" }, lantern);
    el("rect", { x: -5, y: -21, width: 10, height: 16, rx: 1, fill: "#ffd76a", stroke: "#2c3e50", "stroke-width": 1.4 }, lantern);
    el("path", { d: "M0 -21 V-5 M-5 -13 H5", stroke: "#2c3e50", "stroke-width": 0.8 }, lantern);
    el("rect", { x: -7, y: -5, width: 14, height: 3, rx: 1, fill: "#2c3e50" }, lantern);
    el("path", { d: "M-7 -24 C-4 -28 4 -28 7 -24", fill: "none", stroke: "#fff", "stroke-width": 2, "stroke-linecap": "round" }, lantern);
    if (!still) {
      treeLights.forEach((light, i) => gsap.to(light, { opacity: 0.25, duration: random(0.5, 0.9), ease: "steps(1)", yoyo: true, repeat: -1, delay: (i % 3) * 0.4 }));
      gsap.to(treeStar, { scale: 1.15, duration: 1.2, ease: "sine.inOut", yoyo: true, repeat: -1, transformOrigin: "50% 50%" });
      gsap.to(lantern.querySelector(".lantern-glow"), { opacity: 0.15, duration: 0.3, ease: "steps(2)", yoyo: true, repeat: -1, repeatDelay: 1.5 });
    }

    // On the stand, at either end: pine trees, presents and candy canes.
    pineTree(decor, -2, 352, 0.95);
    present(decor, 22, 352, 18, 14, "#2f8a50", "#f2c94c", -6);
    candyCane(decor, 40, 352, 0.9, 8);
    present(decor, 222, 352, 16, 12, "#d8323f", "#f2c94c", 5);
    candyCane(decor, 236, 352, 0.85, -10);
    present(decor, 252, 352, 20, 16, "#f2c94c", "#d8323f", -4);
    pineTree(decor, 276, 352, 1.05);
  }

  // A jingle bell hanging from the big bow's knot (overlay.html: the bow at translate(212 22)).
  const bow = [...(front?.children ?? [])].find(node => node.getAttribute?.("transform")?.startsWith("translate(212 22)"));
  let bowBell = null;
  if (bow) {
    el("path", { d: "M136 34 V43", stroke: "#f2c94c", "stroke-width": 1 }, bow);
    bowBell = jingleBell(bow, 136, 43, 1);
  }
  // The bell swings about the top of its string, which is its own origin: turned by hand in its transform
  // attribute (GSAP's origins get confused by the bow's own move, turn and scale).
  const bellSwing = { r: 0 };
  function ringBowBell() {
    if (!bowBell || still) return;
    gsap.killTweensOf(bellSwing);
    gsap.fromTo(bellSwing, { r: -28 }, { r: 0, duration: 1.2, ease: "elastic.out(1.2, .25)",
      onUpdate: () => bowBell.setAttribute("transform", `translate(136 43) rotate(${bellSwing.r.toFixed(1)})`) });
  }

  // A sprig of holly on the name tag's corner.
  const heading = wrap.querySelector(".heading");
  if (heading) {
    heading.insertAdjacentHTML("afterbegin", `<svg class="heading-holly" viewBox="-17 -14 34 28" aria-hidden="true">
      <path d="M-1 2 C-6 -3 -9 -1 -15 -6 C-12 -6 -12 -9 -14 -11 C-9 -9 -6 -11 -4 -8 C-4 -5 -2 -3 -1 2Z" fill="#2f7d4f" stroke="#1d5a36" stroke-width="1"/>
      <path d="M1 2 C6 -2 10 1 16 -3 C13 -4 14 -7 12 -9 C7 -7 5 -9 3 -6 C3 -3 1 -2 1 2Z" fill="#3c9a62" stroke="#1d5a36" stroke-width="1"/>
      <circle cx="-3" cy="4" r="3.6" fill="#d8323f" stroke="#7e0d16" stroke-width=".8"/><circle cx="3.5" cy="4.5" r="3.6" fill="#e8424e" stroke="#7e0d16" stroke-width=".8"/>
      <circle cx="0" cy="-.5" r="3.6" fill="#c4202e" stroke="#7e0d16" stroke-width=".8"/><circle cx="-1" cy="-1.6" r="1" fill="#fff" opacity=".8"/></svg>`);
  }

  // ---------- The fish tank at Christmas ----------
  const tankBulbs = [];
  if (TANK) {
    // The lid in red with snow on it (tank.js paints it from #tankLid).
    const lid = document.getElementById("tankLid");
    if (lid) lid.innerHTML = `<stop offset="0" stop-color="#ff6a72"/><stop offset="1" stop-color="#b5141f"/>`;
    el("path", { d: "M-10 -12 C-10 -20 4 -19 14 -18 C40 -22 70 -16 100 -19 C130 -22 160 -16 190 -19 C220 -22 250 -16 270 -19 C280 -20 284 -16 282 -12 C276 -9 272 -12 268 -8 C266 -4 262 -5 262 -9 C230 -11 170 -9 136 -10 C130 -10 128 -4 124 -4 C120 -4 120 -10 114 -10 C70 -11 30 -10 12 -10 C8 -10 6 -5 2 -5 C-2 -5 -2 -10 -10 -12Z", fill: "url(#xSnow)", stroke: "#cfe3f3", "stroke-width": 0.8 }, decor);
    // A string of Christmas lights across the front, in place of the pearls (tankdecor.js).
    const wire = el("path", { d: "M8 2 Q136 58 264 2", fill: "none", stroke: "#1d5a36", "stroke-width": 1.6 }, decor);
    const length = wire.getTotalLength();
    const BULBS = ["#ff3b47", "#ffd76a", "#3fd17a", "#6fc3ff"];
    for (let at = 10, i = 0; at < length - 6; at += 19, i++) {
      const { x, y } = wire.getPointAtLength(at);
      const bulb = el("g", { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` }, decor);
      el("rect", { x: -2, y: -2, width: 4, height: 4, rx: 1, fill: "#1d5a36" }, bulb);
      el("ellipse", { cy: 6, rx: 3.8, ry: 5.4, fill: BULBS[i % BULBS.length], stroke: "#fff", "stroke-width": 0.6 }, bulb);
      tankBulbs.push(bulb);
    }
    jingleBell(decor, 136, 30, 1.2);
    // On the seashell stand: a pine tree and presents on each end.
    pineTree(decor, -18, 356, 0.9);
    present(decor, 4, 354, 15, 12, "#d8323f", "#f2c94c", -6);
    present(decor, 268, 354, 16, 13, "#2f8a50", "#f2c94c", 6);
    pineTree(decor, 292, 358, 0.8);
  }
  if (!still) {
    tankBulbs.forEach((bulb, i) => gsap.to(bulb, { opacity: 0.45, duration: 0.75, ease: "steps(1)", yoyo: true, repeat: -1, delay: (i % 2) * 0.75 }));
  }

  // ---------- Snow falling all round, within the jar's frame ----------
  function snowArea() {
    const box = wrap.getBoundingClientRect();
    const s = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--scale")) || 1;
    const frame = window.jarFrame?.() ?? { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    return {
      left: Math.max((frame.left - box.left) / s, -250),
      right: Math.min((frame.right - box.left) / s, 335),
      top: Math.max((frame.top - box.top) / s, -120),
      bottom: Math.min((frame.bottom - box.top) / s, 420)
    };
  }
  function fall(flake, fromTop) {
    const { left, right, top, bottom } = snowArea();
    const x = random(left, right), y = fromTop ? top - 10 : random(top, bottom);
    const duration = random(6, 11) * ((bottom - y) / Math.max(1, bottom - top));
    gsap.set(flake, { x, y, opacity: random(0.6, 1), scale: random(0.5, 1.1) });
    gsap.to(flake, { y: bottom + 10, duration, ease: "none", onComplete: () => fall(flake, true) });
    gsap.to(flake, { x: x + random(-30, 30), rotation: random(-90, 90), duration: random(2.5, 4), ease: "sine.inOut", yoyo: true, repeat: Math.ceil(duration / 2.5) });
  }
  if (!still) {
    for (let i = 0; i < 28; i++) {
      const flake = document.createElement("span");
      flake.className = i % 5 === 0 ? "snowflake star" : "snowflake";
      if (i % 5 === 0) flake.textContent = "❄";
      wrap.append(flake);
      fall(flake, false);
    }
  }

  // ---------- Santa's sleigh flying past above the jar, now and then, and when a big gift lands ----------
  // The team rises and dips as the reindeer gallop, Santa calls "Ho Ho Ho!", a trail of magic stardust
  // falls behind the sleigh, and over the jar Santa drops a present into it, which lands in a burst of
  // sparkles and shakes up the snow globe.
  let flySleigh = () => {};
  if (!TANK && !still) {
    // Santa in his sleigh pulled by five galloping reindeer, in 3D (xmas-sleigh3d.js draws it on the canvas),
    // with "Ho Ho Ho!" over his head. Its picture is 1000 x 435 "picture units", drawn W_SLEIGH wide.
    const sleigh = document.createElement("div");
    sleigh.className = "xmas-sleigh";
    sleigh.setAttribute("aria-hidden", "true");
    sleigh.innerHTML = `<canvas class="sleigh-3d"></canvas>
      <svg class="sleigh-words" viewBox="0 0 1000 435"><g class="hoho" opacity="0"><text x="200" y="20" text-anchor="middle" font-size="64" font-family="Pacifico, 'Segoe Script', cursive" fill="#fff" stroke="#b5141f" stroke-width="12" paint-order="stroke">Ho Ho Ho!</text></g></svg>`;
    // The sky it flies in: a layer over the whole page, above Ennie's sticker on the rim (dogmain.js), laid
    // over the jar so that things in it are placed in .jar-wrap units like everything else here.
    const sky = document.createElement("div");
    sky.className = "xmas-sky";
    document.body.append(sky);
    const fitSky = () => {
      const box = wrap.getBoundingClientRect(), s = box.width / wrap.offsetWidth || 1;
      sky.style.transform = `translate(${box.left}px, ${box.top}px) scale(${s})`;
    };
    fitSky();
    addEventListener("resize", fitSky);
    sky.append(sleigh);
    // How wide it is drawn (in .jar-wrap units), from the 1000 x 435 picture: about 85% of the width of the
    // frame it flies across (the whole source on live.html), so it is big on any layout; set at each flight.
    let W_SLEIGH = 600, SCALE = W_SLEIGH / 1000, H_SLEIGH = W_SLEIGH * 0.435;
    const sizeSleigh = frameWidth => {
      W_SLEIGH = Math.round(Math.max(500, Math.min(1400, frameWidth * 0.85)));
      SCALE = W_SLEIGH / 1000;
      H_SLEIGH = W_SLEIGH * 0.435;
      sleigh.style.width = `${W_SLEIGH}px`;
      sleigh.style.height = `${H_SLEIGH.toFixed(1)}px`;
      sizeTeam();
    };
    const hoho = sleigh.querySelector(".hoho"), hohoText = hoho.querySelector("text");
    // The 3D team, loaded once when the page starts (the models are on this server), and drawn only while
    // it flies. Without WebGL there is simply no sleigh.
    let team3d = null, points = null;
    const sizeTeam = () => team3d?.resize(W_SLEIGH, H_SLEIGH, (wrap.getBoundingClientRect().width / wrap.offsetWidth || 1) * 1.1);
    import("/xmas-sleigh3d.js")
      .then(module => module.createSleigh3D(sleigh.querySelector(".sleigh-3d")))
      .then(team => { team3d = team; sizeTeam(); addEventListener("resize", sizeTeam); })
      .catch(error => console.warn("Santa's sleigh could not be drawn:", error));
    function drawTeam(time) {
      team3d.render(time);
      points = team3d.points();
      // "Ho Ho Ho!" stays over Santa's head.
      hohoText.setAttribute("x", points.head.x.toFixed(0));
      hohoText.setAttribute("y", (points.head.y - 70).toFixed(0));
    }

    // Stardust: little sparkles falling from the back of the sleigh, in gold, white and pale blue.
    const DUST = ["✦", "★", "•", "✧", "•"], DUST_COLOURS = ["#ffe08a", "#ffffff", "#fff3b0", "#bfe6ff", "#ffd76a"];
    let dustCount = 0;
    function sparkle(x, y, { spread = 1, fall = 50, life = 1.6 } = {}) {
      if (dustCount > 220) return;
      dustCount++;
      const bit = document.createElement("span");
      bit.className = "sleigh-dust";
      const k = Math.floor(random(0, DUST.length));
      bit.textContent = DUST[k];
      bit.style.color = DUST_COLOURS[Math.floor(random(0, DUST_COLOURS.length))];
      sky.append(bit);
      gsap.set(bit, { x, y, scale: random(0.5, 1.2), rotation: random(0, 90), opacity: 1 });
      gsap.to(bit, {
        x: x + random(-18, 6) * spread, y: y + random(fall * 0.4, fall), rotation: `+=${random(90, 240)}`, scale: 0.2, opacity: 0,
        duration: random(life * 0.7, life), ease: "power1.out", onComplete: () => { bit.remove(); dustCount--; }
      });
    }
    // Where things are on the sleigh, in .jar-wrap units, from its picture's units.
    // (The sleigh grows and shrinks about its middle as it comes closer and goes away.)
    const onSleigh = (px, py) => {
      const k = gsap.getProperty(sleigh, "scale");
      return {
        x: gsap.getProperty(sleigh, "x") + W_SLEIGH / 2 + (px * SCALE - W_SLEIGH / 2) * k,
        y: gsap.getProperty(sleigh, "y") + H_SLEIGH / 2 + (py * SCALE - H_SLEIGH / 2) * k
      };
    };
    let lastDust = 0;
    function trail(time) {
      if (time - lastDust < 0.025) return;
      lastDust = time;
      if (!points) return;
      const back = onSleigh(points.back.x, points.back.y);
      sparkle(back.x + random(-4, 4), back.y + random(-6, 6));
      const hoofAt = points.hooves[Math.floor(random(0, points.hooves.length))];
      if (!hoofAt) return;
      const hoof = onSleigh(hoofAt.x, hoofAt.y);
      sparkle(hoof.x + random(-3, 3), hoof.y, { spread: 0.8, fall: 26, life: 0.9 });
    }

    // The present Santa drops into the jar, and the sparkles where it lands.
    // Into the left of the jar's mouth (the jar's 56, 0), clear of Ennie's sticker sitting in its middle.
    const MOUTH = { x: 19 + 56, y: 36 }; // in .jar-wrap units
    function dropPresent() {
      const gift = document.createElementNS(NS, "svg");
      gift.setAttribute("class", "sleigh-gift");
      gift.setAttribute("viewBox", "-12 -16 24 20");
      present(gift, 0, 2, 16, 12, ["#2f8a50", "#d8323f", "#3a7bd5"][Math.floor(random(0, 3))], "#f2c94c");
      // As big as the sleigh is drawn (about a tenth of the team's length), so it reads on any layout.
      const size = Math.max(40, W_SLEIGH * 0.1), half = size / 2;
      gift.style.width = `${size.toFixed(0)}px`;
      gift.style.height = `${(size * 20 / 24).toFixed(0)}px`;
      wrap.append(gift);
      const from = points ? onSleigh(points.sack.x, points.sack.y) : onSleigh(250, 150);
      gsap.set(gift, { x: from.x - half, y: from.y - half, rotation: 0, scale: 0.7, opacity: 1, transformOrigin: "50% 50%" });
      gsap.timeline({ onComplete: () => gift.remove() })
        .to(gift, { x: MOUTH.x - half, duration: 1.1, ease: "sine.out" }, 0)
        .to(gift, { y: MOUTH.y - half * 0.9, rotation: random(200, 320), scale: 1, duration: 1.1, ease: "power2.in" }, 0)
        .add(() => {
          for (let i = 0; i < 16; i++) {
            const a = (i / 16) * Math.PI * 2;
            sparkle(MOUTH.x + Math.cos(a) * half * 0.4, MOUTH.y + Math.sin(a) * half * 0.25, { spread: 2.2 + size / 40, fall: random(-30, 40), life: 1.1 });
          }
          swirlGlobe(1);
          ringBowBell();
          window.burstSfx?.sparkle?.();
        })
        .to(gift, { y: MOUTH.y + half, scale: 0.4, opacity: 0, duration: 0.5, ease: "power1.in" });
    }

    // After the sleigh has gone: "Merry Christmas" is written across the sky where it flew, in gold, as if
    // in its stardust; it glitters a moment, then comes apart into glitter and snow that drift down onto the
    // snow globe, and the snow in the globe whirls up as it lands.
    function afterPass(cx, cy) {
      const words = document.createElement("div");
      words.className = "xmas-skytext";
      words.textContent = "Merry Christmas";
      words.style.fontSize = `${Math.max(36, W_SLEIGH * 0.15).toFixed(0)}px`;
      sky.append(words);
      const w = words.offsetWidth, h = words.offsetHeight;
      const left = cx - w / 2, edge = { p: 0 };
      // The bright point of light that writes the words, ahead of them.
      const pen = document.createElement("div");
      pen.className = "xmas-skypen";
      sky.append(pen);
      const penSize = h * 0.9;
      gsap.set(pen, { width: penSize, height: penSize, x: left - penSize / 2, y: cy - penSize / 2, opacity: 0, scale: 1 });
      gsap.set(words, { x: left, y: cy - h / 2, opacity: 1, scale: 1, clipPath: "inset(-40% 100% -40% -5%)", transformOrigin: "50% 50%" });
      window.burstSfx?.fanfare?.();
      gsap.timeline({ onComplete: () => { words.remove(); pen.remove(); } })
        // Written from left to right by the point of light, sparks flying from it.
        .to(pen, { opacity: 1, duration: 0.15 }, 0)
        .to(words, { clipPath: "inset(-40% -5% -40% -5%)", duration: 1.3, ease: "power1.inOut" }, 0)
        .to(edge, { p: 1, duration: 1.3, ease: "power1.inOut", onUpdate: () => {
          const ex = left + w * edge.p, ey = cy + Math.sin(edge.p * 18) * h * 0.18;
          gsap.set(pen, { x: ex - penSize / 2, y: ey - penSize / 2, scale: 0.85 + Math.random() * 0.4 });
          for (let i = 0; i < 4; i++) sparkle(ex + random(-6, 6), ey + random(-h * 0.3, h * 0.3), { spread: 1.4, fall: 60, life: 1.2 });
        } }, 0)
        .to(pen, { scale: 3, opacity: 0, duration: 0.35, ease: "power2.out" }, 1.3)
        // Bursts of stars at both ends and in the middle as it is finished, and again while it shines.
        .add(() => { starBurst(left + w * 0.05, cy, h); starBurst(cx, cy, h * 1.3); starBurst(left + w * 0.95, cy, h); window.burstSfx?.sparkle?.(); }, 1.3)
        .to(words, { scale: 1.08, duration: 0.5, ease: "sine.inOut", yoyo: true, repeat: 3 }, 1.4)
        .add(() => { starBurst(left + w * random(0.2, 0.45), cy - h * 0.2, h * 0.8); starBurst(left + w * random(0.55, 0.8), cy + h * 0.1, h * 0.8); }, 2.3)
        // Then it comes apart into a shower of glitter and snow onto the snow globe.
        .add(() => { for (let i = 0; i < 90; i++) glitterDown(left + random(0, w), cy + random(-h * 0.4, h * 0.4)); window.burstSfx?.done?.(); }, 3.4)
        .to(words, { opacity: 0, scale: 1.15, duration: 0.7, ease: "sine.in" }, 3.4)
        .add(() => swirlGlobe(2), 4.5);
    }
    // A burst of stars: sparks flying out all round from (x, y), and a ring of light spreading.
    function starBurst(x, y, size) {
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2, d = size * random(0.5, 1.1);
        sparkle(x + Math.cos(a) * d * 0.3, y + Math.sin(a) * d * 0.3, { spread: 2.5, fall: Math.sin(a) * d + 20, life: 1.1 });
      }
      const ring = document.createElement("div");
      ring.className = "xmas-skyring";
      sky.append(ring);
      gsap.set(ring, { width: size, height: size, x: x - size / 2, y: y - size / 2, scale: 0.2, opacity: 1 });
      gsap.to(ring, { scale: 2.2, opacity: 0, duration: 0.9, ease: "power2.out", onComplete: () => ring.remove() });
    }
    // One bit of the words coming apart: a glint or a flake drifting down, swaying, into the jar's mouth.
    function glitterDown(x, y) {
      const bit = document.createElement("span");
      bit.className = "sleigh-dust";
      const pick = list => list[Math.floor(Math.random() * list.length)];
      bit.textContent = pick(["✦", "❄", "•", "★", "❅", "•"]);
      bit.style.color = pick(["#ffe08a", "#ffffff", "#fff3b0", "#ffd76a", "#dff4ff"]);
      sky.append(bit);
      const toX = random(30, 290), toY = random(40, 120), duration = random(1.1, 1.8);
      gsap.set(bit, { x, y, scale: random(0.7, 1.4), opacity: 1, rotation: random(0, 90) });
      gsap.timeline({ onComplete: () => bit.remove() })
        .to(bit, { x: toX, y: toY, rotation: `+=${random(120, 360)}`, duration, ease: "power1.in" }, 0)
        .to(bit, { keyframes: { xPercent: [0, 120, -80, 0] }, duration, ease: "sine.inOut" }, 0)
        .to(bit, { opacity: 0, scale: 0.4, duration: 0.4, ease: "sine.in" }, duration - 0.4);
    }

    let flying = false;
    flySleigh = () => {
      if (flying || !team3d) return;
      flying = true;
      fitSky();
      const { left, right, top } = snowArea();
      // Above Ennie's sticker on the rim (which is drawn over everything in the jar), as far as the frame allows.
      const box0 = wrap.getBoundingClientRect(), s0 = box0.width / wrap.offsetWidth || 1;
      const sticker = document.querySelector(".ennie-sticker");
      const stickerTop = sticker?.isConnected ? (sticker.getBoundingClientRect().top - box0.top) / s0 : 0;
      // The frame's own top, not the falling snow's (which stops 120 above the jar).
      const frame = window.jarFrame?.() ?? { top: 0, left: 0, right: innerWidth };
      const frameTop = (frame.top - box0.top) / s0;
      // Across the whole frame, from its left edge to its right (not only the falling snow's stretch).
      const frameLeft = (frame.left - box0.left) / s0, frameRight = (frame.right - box0.left) / s0;
      sizeSleigh(frameRight - frameLeft);
      // It comes in high and far (smaller), swoops down over the jar, and climbs away again: the lowest it
      // goes is just above the sticker, the highest the top of the frame.
      const yLow = Math.max(frameTop + 22, Math.min(top, stickerTop - H_SLEIGH) - 64);
      const FAR = 0.75;
      const yHigh = Math.max(frameTop + 10 - H_SLEIGH * (1 - FAR) / 2, yLow - 90);
      const x0 = Math.min(left, frameLeft) - W_SLEIGH - 20, x1 = Math.max(right, frameRight) + 10, LENGTH = 9;
      const path = { p: 0 };
      const place = () => {
        const arc = Math.sin(Math.PI * path.p);
        const k = FAR + (1 - FAR) * arc;
        const x = x0 + (x1 - x0) * path.p;
        const y = yHigh + (yLow - yHigh) * arc;
        // Leaning with the way it is going: nose down on the way in, up on the way out.
        const slope = ((yLow - yHigh) * Math.PI * Math.cos(Math.PI * path.p)) / (x1 - x0);
        gsap.set(sleigh, { x, y, scale: k, rotation: (Math.atan(slope) * 180) / Math.PI * 0.9 });
      };
      gsap.set(sleigh, { opacity: 1, transformOrigin: "50% 50%" });
      place();
      // Its sound follows it across, from where it comes in on screen to where it leaves (-1 left, 1 right).
      const box = wrap.getBoundingClientRect(), s = box.width / wrap.offsetWidth || 1;
      const panAt = x => Math.max(-1, Math.min(1, ((box.left + x * s) / innerWidth) * 2 - 1));
      window.burstSfx?.santa(LENGTH, panAt(left - 60), panAt(right));
      gsap.ticker.add(drawTeam);
      gsap.ticker.add(trail);
      // Santa over the jar's mouth: when his presents (about 280 across the picture) are above it.
      const dropAt = ((MOUTH.x - 280 * SCALE - 20 - x0) / (x1 - x0)) * LENGTH;
      // Where the words go once it has gone: in the middle of the frame, at the height it flew, clear of the
      // sticker on the rim.
      const skyX = (Math.max(frameLeft, -400) + Math.min(frameRight, 700)) / 2;
      const skyY = Math.max(frameTop + 50, Math.min(yLow + H_SLEIGH * 0.5, stickerTop - 50));
      gsap.timeline({ onComplete: () => { flying = false; gsap.ticker.remove(drawTeam); gsap.ticker.remove(trail); points = null; gsap.set(sleigh, { opacity: 0 }); } })
        .to(path, { p: 1, duration: LENGTH, ease: "none", onUpdate: place }, 0)
        // "Ho Ho Ho!" with his laugh (sfx.js plays it 0.8 s in).
        .fromTo(hoho, { opacity: 0, scale: 0.4, transformOrigin: "50% 100%" }, { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(2.5)" }, 0.8)
        .to(hoho, { y: -4, duration: 0.25, ease: "sine.inOut", yoyo: true, repeat: 5 }, 1.15)
        .to(hoho, { opacity: 0, duration: 0.4 }, 3.4)
        .add(() => dropPresent(), Math.max(0.5, Math.min(LENGTH - 1, dropAt)))
        .add(() => afterPass(skyX, skyY), LENGTH - 0.6);
    };
    // Every 5 minutes or so (and whenever a big gift lands).
    const later = () => gsap.delayedCall(random(280, 320), () => { flySleigh(); later(); });
    gsap.set(sleigh, { opacity: 0 });
    gsap.delayedCall(6, () => { flySleigh(); later(); });
  }

  // ---------- A knitted scarf on Ennie in the jar's corner (dogsprite.js draws her) ----------
  // Drawn on her picture over the collar, which moves as she jumps, yawns and tilts her head: collar.json has
  // where the collar is in every picture of every clip, found once by matching it across the pictures.
  if (!TANK) {
    let collar = null;
    fetch("/models/dog-front/collar.json").then(res => res.json()).then(data => { collar = data; }).catch(() => {});
    const at = (clip, frame) => collar.clips[clip]?.[frame] ?? [0, 0];
    window.dogDecor = (ctx, { clip, frame, previous, fade, roam }) => {
      if (!collar || roam) return;
      let [dx, dy] = at(clip, frame);
      // While one clip dissolves into the next, the scarf slides from the old place to the new.
      if (previous && fade < 1) {
        const [px, py] = at(previous.name, previous.frame);
        dx = px + (dx - px) * fade;
        dy = py + (dy - py) * fade;
      }
      drawScarf(ctx, collar.origin[0] + dx, collar.origin[1] + dy);
    };
  }
  // Red wool with a white and a green stripe, wrapped over the collar and knotted on her left, with a tail and
  // a fringe hanging down; (x, y) is the middle of the collar, in picture pixels.
  function drawScarf(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.lineJoin = "round";
    const red = ctx.createLinearGradient(0, -14, 0, 16);
    red.addColorStop(0, "#f2434f");
    red.addColorStop(0.55, "#cf1f2d");
    red.addColorStop(1, "#8e0e18");
    // Knitted ribs: short slanted strokes in rows, inside the piece.
    const knit = (path, angle, gap) => {
      ctx.save();
      ctx.clip(path);
      ctx.strokeStyle = "rgba(90, 0, 10, .28)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let r = -60; r < 80; r += gap) {
        for (let c = -60; c < 70; c += 4) {
          ctx.moveTo(c, r);
          ctx.lineTo(c + Math.cos(angle) * 2.6, r + Math.sin(angle) * 2.6);
        }
      }
      ctx.stroke();
      ctx.restore();
    };
    const stripes = (path, list) => {
      ctx.save();
      ctx.clip(path);
      for (const [d, colour, width] of list) {
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.stroke(new Path2D(d));
      }
      ctx.restore();
    };
    const piece = (path, angle, gap) => {
      ctx.fillStyle = red;
      ctx.fill(path);
      knit(path, angle, gap);
    };
    const outline = path => {
      ctx.strokeStyle = "#7e0d16";
      ctx.lineWidth = 1.2;
      ctx.stroke(path);
    };

    // The tail, behind the wrap, with its fringe.
    const tail = new Path2D("M14 4 C18 16 22 30 26 44 L40 40 C36 26 32 12 30 2 Z");
    piece(tail, 1.2, 3.4);
    stripes(tail, [["M18 22 L38 16", "#fff", 4], ["M21 33 L41 27", "#fff", 4], ["M19 27.5 L39 21.5", "#2f8a50", 2.4]]);
    outline(tail);
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const fx = 27 + i * 2.4, fy = 44 - i * 0.7;
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + 0.6, fy + 6);
    }
    ctx.stroke();

    // The wrap round her neck, thicker in front, with a soft fold along it.
    const wrap = new Path2D("M-38 -9 C-24 -2 -10 1 2 1 C14 1 26 -3 36 -11 C40 -6 40 2 36 7 C26 13 14 16 2 16 C-12 16 -26 12 -36 5 C-41 0 -41 -5 -38 -9 Z");
    piece(wrap, 0.4, 3);
    stripes(wrap, [["M-40 -2 C-24 6 -10 9 2 9 C14 9 26 5 40 -3", "#fff", 3.4], ["M-40 3.5 C-24 11.5 -10 14.5 2 14.5 C14 14.5 26 10.5 40 2.5", "#2f8a50", 1.8]]);
    outline(wrap);
    ctx.strokeStyle = "rgba(255, 255, 255, .35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-30, -4);
    ctx.bezierCurveTo(-18, 2, -6, 4, 6, 4);
    ctx.stroke();

    // The knot the tail comes out of.
    const knot = new Path2D("M14 2 C14 -4 26 -6 30 0 C33 6 28 12 22 12 C16 12 13 8 14 2 Z");
    piece(knot, 1, 3);
    outline(knot);
    ctx.restore();
  }

  // ---------- Shaking the snow globe when nothing has happened for a while ----------
  // After 3 minutes with no gift, the globe is given a little shake: its snow whirls up and the bell on the
  // bow rings; then again every 3 minutes while it stays quiet. Not while the page is hidden.
  const IDLE_MS = 3 * 60 * 1000;
  let lastGift = Date.now();
  if (!TANK && !still) {
    setInterval(() => {
      if (document.hidden || Date.now() - lastGift < IDLE_MS) return;
      lastGift = Date.now();
      swirlGlobe(2);
      ringBowBell();
    }, 10000);
  }

  // ---------- When a gift lands ----------
  const usual = window.jarDecorGift;
  window.jarDecorGift = (tier = 0) => {
    lastGift = Date.now();
    usual?.(tier);
    swirlGlobe(tier);
    if (tier >= 2) flySleigh();
    ringBowBell();
  };
})();
