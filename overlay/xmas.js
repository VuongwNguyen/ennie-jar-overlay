// Christmas on the jar page (overlay.html), only when the season is on (season.js). It adds to the usual
// drawing rather than changing it, so turning the season off brings the usual look back untouched:
// - the glass jar becomes a snow globe: a little snowy village inside (hills, houses with lit windows, a
//   chapel, pine trees, a snowman) under a crescent moon and twinkling stars, snow lying at the bottom and
//   drifting down, which swirls up when a gift lands, as when a snow globe is shaken; frost in the corners of
//   the glass, glints on it, snow on the rim with icicles under it;
// - now and then Santa's sleigh flies past above the jar, and always when a big gift lands, with his laugh
//   (media/santa_laugh.mp3) and sleigh bells (media/sleigh_bells.mp3) ringing all the way across (sfx.js);
//   a trail of light behind its runners, with bursts of stars going off in it just behind the sleigh;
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
  let elvesFor = () => {}, lightTree = () => {}, testTree = () => {}, testPile = () => {};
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
    el("path", { d: "M-240 380 C-238 368 -228 362 -214 364 C-200 360 -190 363 -168 362 C-148 360 -128 362 -112 361 C-102 360 -96 362 -92 363 C-70 358 -46 361 -26 364 C-14 366 -4 368 2 372 L2 381 L-240 381Z", fill: "url(#xSnow)", stroke: "#cfe3f3", "stroke-width": 0.8 }, yard);
    const treeLights = [], lightTier = [];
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
          lightTier.push(i);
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
      treeLights.forEach((light, i) => { light.twinkle = gsap.to(light, { opacity: 0.25, duration: random(0.5, 0.9), ease: "steps(1)", yoyo: true, repeat: -1, delay: (i % 3) * 0.4 }); });
      gsap.to(treeStar, { scale: 1.15, duration: 1.2, ease: "sine.inOut", yoyo: true, repeat: -1, transformOrigin: "50% 50%" });
      gsap.to(lantern.querySelector(".lantern-glow"), { opacity: 0.15, duration: 0.3, ease: "steps(2)", yoyo: true, repeat: -1, repeatDelay: 1.5 });
    }


    // Likes light the tree: every LIKES_PER_TIER of the live's likes light one more tier of its lights, from
    // the bottom up; with all five lit the star bursts into light, and the next round starts dark again. Until
    // the first likes come (no live yet) it is lit all over. A little sign under the tree says how it goes.
    const LIKES_PER_TIER = 1000, TIERS = 5;
    const sign = el("g", { transform: "translate(-62 382)", class: "xmas-like-sign" }, yard);
    el("rect", { x: -48, y: -7, width: 96, height: 13, rx: 6.5, fill: "#7a4a22", stroke: "#4e2e14", "stroke-width": 0.8 }, sign);
    const signWords = el("text", { y: 2.4, "text-anchor": "middle", fill: "#ffe9a8", "font-size": 6.6, "font-weight": 700, "font-family": "'Segoe UI', system-ui, sans-serif" }, sign);
    // Kept inside the sign however long the words are.
    const signSay = text => {
      signWords.textContent = text;
      signWords.removeAttribute("textLength");
      if (signWords.getComputedTextLength?.() > 88) {
        signWords.setAttribute("textLength", 88);
        signWords.setAttribute("lengthAdjust", "spacingAndGlyphs");
      }
    };
    signSay("❤ Thả tim thắp sáng cây thông");
    let litTiers = TIERS, likeRound = -1, celebrating = false, treeDemo = false, lastLikes = 0;
    const setTier = (light, on) => {
      light.style.filter = on ? "" : "grayscale(1) brightness(.55)";
      if (on) light.twinkle?.resume(); else { light.twinkle?.pause(); gsap.set(light, { opacity: 0.6 }); }
    };
    // The live's total, kept while a celebration or a test is showing and painted after it.
    lightTree = total => {
      lastLikes = total;
      if (!celebrating && !treeDemo) paintTree(total);
    };
    const paintTree = total => {
      const round = Math.floor(total / (LIKES_PER_TIER * TIERS));
      const lit = Math.floor((total % (LIKES_PER_TIER * TIERS)) / LIKES_PER_TIER);
      const firstTime = likeRound < 0;
      // A new round: the tree was just completed.
      if (!firstTime && round > likeRound && !still) {
        treeLights.forEach(light => setTier(light, true));
        gsap.fromTo(treeStar, { scale: 1 }, { scale: 2.2, duration: 0.5, yoyo: true, repeat: 3, ease: "sine.inOut", transformOrigin: "50% 50%" });
        for (let i = 0; i < 4; i++) gsap.delayedCall(i * 0.35, () => twinkle(-62 + random(-40, 40), random(200, 330), yard, 2));
        window.burstSfx?.fanfare?.();
        signSay("✨ Cây thông sáng rực rồi! Cảm ơn cả nhà ❤");
        celebrating = true;
        gsap.delayedCall(8, () => { celebrating = false; litTiers = -1; paintTree(treeDemo ? total : Math.max(total, lastLikes)); });
        likeRound = round;
        return;
      }
      likeRound = round;
      if (lit === litTiers) return;
      const more = lit > litTiers && !firstTime;
      litTiers = lit;
      treeLights.forEach((light, k) => {
        const on = TIERS - 1 - lightTier[k] < lit;
        setTier(light, on);
        if (on && more && TIERS - 1 - lightTier[k] === lit - 1) gsap.fromTo(light, { attr: { r: 4 } }, { attr: { r: 1.9 }, duration: 0.6, ease: "back.out(3)" });
      });
      if (more) twinkle(-62, 370 - (lit - 0.5) * 30, yard, 1.5);
      signSay(`❤ Thả tim thắp cây thông: ${lit}/${TIERS}`);
    };

    // On the stand, at either end: pine trees, presents and candy canes.
    pineTree(decor, -2, 352, 0.95);
    present(decor, 22, 352, 18, 14, "#2f8a50", "#f2c94c", -6);
    candyCane(decor, 40, 352, 0.9, 8);
    present(decor, 222, 352, 16, 12, "#d8323f", "#f2c94c", 5);
    candyCane(decor, 236, 352, 0.85, -10);
    present(decor, 252, 352, 20, 16, "#f2c94c", "#d8323f", -4);
    pineTree(decor, 276, 352, 1.05);

    // ---------- More of the snowy yard, further out on the left ----------
    // A pile of presents that grows with the coins in this session, and little elves who carry presents
    // from the Christmas tree into the jar when gifts come in.
    const twinkle = (x, y, parent = decor, size = 1) => {
      if (still) return;
      const COLOURS = ["#ffe08a", "#ffffff", "#fff3b0", "#bfe6ff", "#ffd76a"];
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2, d = random(8, 16) * size;
        const dot = el("circle", { cx: x, cy: y, r: random(1, 2) * size, fill: COLOURS[i % COLOURS.length] }, parent);
        gsap.to(dot, { attr: { cx: x + Math.cos(a) * d, cy: y + Math.sin(a) * d }, opacity: 0, duration: random(0.5, 0.8), ease: "power2.out", onComplete: () => dot.remove() });
      }
    };
    // Moves an svg group about by hand (its transform attribute), as GSAP's own transforms get confused
    // inside the scaled svg: x, y, a turn r, a size s and a flip (1 or -1, facing right or left).
    const mover = (node, state) => ({
      r: 0, s: 1, flip: 1, ...state, node,
      update() {
        node.setAttribute("transform", `translate(${this.x.toFixed(1)} ${this.y.toFixed(1)}) rotate(${this.r.toFixed(1)}) scale(${(Math.sign(this.flip) || 1) * this.s} ${this.s})`);
      }
    });

    // The pile of presents: one more for each of these totals reached, bottom row first.
    const PILE_AT = [50, 150, 300, 500, 800, 1200, 1700, 2300, 3000, 4000, 5500, 7500];
    const PILE_SPOTS = [[-214, 373], [-192, 374], [-170, 373], [-148, 374], [-203, 355], [-181, 356], [-159, 355],
      [-203, 337], [-181, 338], [-159, 337], [-192, 319], [-170, 320]];
    const PILE_LOOKS = [["#d8323f", "#f2c94c"], ["#2f8a50", "#f2c94c"], ["#3a7bd5", "#ffffff"], ["#f2c94c", "#d8323f"],
      ["#8e44ad", "#f2c94c"], ["#ffffff", "#d8323f"], ["#d8323f", "#ffffff"], ["#2f8a50", "#d8323f"]];
    const pile = el("g", { class: "xmas-pile" }, yard);
    const piled = [];
    let pileReady = false;
    let pileDemo = false, lastCoins = 0;
    window.jarDecorCoins = total => {
      lastCoins = total;
      if (!pileDemo) stackPile(total);
    };
    const stackPile = total => {
      const want = PILE_AT.filter(at => total >= at).length;
      while (piled.length > want) piled.pop().remove();
      while (piled.length < want) {
        const i = piled.length, [x, y] = PILE_SPOTS[i], [box, ribbon] = PILE_LOOKS[i % PILE_LOOKS.length];
        const holder = el("g", {}, pile);
        present(holder, 0, 0, 18 + (i % 3) * 2, 14 + (i % 2) * 2, box, ribbon, random(-6, 6));
        piled.push(holder);
        const fall = mover(holder, { x, y: y - 70 });
        // Restoring the pile when the page opens: no fuss; a new present drops on with a sparkle.
        if (still || !pileReady) { fall.y = y; fall.update(); continue; }
        fall.update();
        gsap.to(fall, { y, duration: 0.6, ease: "bounce.out", delay: (piled.length - 1 - i) * 0.2, onUpdate: () => fall.update(), onComplete: () => twinkle(x, y - 8, yard) });
      }
    };
    setTimeout(() => { pileReady = true; }, 3000);
    // "Thử tính năng Noel" on the control page: the pile growing to the top, then back to what it was.
    testPile = () => {
      if (pileDemo) return;
      pileDemo = true;
      stackPile(0);
      PILE_AT.forEach((at, i) => gsap.delayedCall(0.4 + i * 0.35, () => stackPile(at)));
      gsap.delayedCall(9, () => { pileDemo = false; stackPile(lastCoins); });
    };
    // The same for the tree: lit tier by tier, its celebration, then back.
    testTree = () => {
      if (treeDemo || celebrating) return;
      treeDemo = true;
      likeRound = 0;
      litTiers = -1;
      for (let i = 0; i <= TIERS; i++) gsap.delayedCall(0.2 + i * 0.9, () => paintTree(i * LIKES_PER_TIER));
      gsap.delayedCall(0.2 + TIERS * 0.9 + 10, () => {
        treeDemo = false;
        likeRound = -1;
        litTiers = -1;
        if (lastLikes > 0) return paintTree(lastLikes);
        litTiers = TIERS;
        treeLights.forEach(light => setTier(light, true));
        signSay("❤ Thả tim thắp sáng cây thông");
      });
    };

    // Elves: when a gift comes in, little elves run out from behind the Christmas tree with presents, hop
    // up onto the stand and toss them into the jar's mouth, then run back. One for a small gift, two for a
    // bigger one, three for the biggest.
    const elves = el("g", { class: "xmas-elves" }, decor);
    const ELF = `
      <path d="M-4 -7 L-4 0 M3 -7 L3 0" stroke="#ffffff" stroke-width="3.2"/>
      <path d="M-4 -6 L-4 -4.5 M-4 -2.5 L-4 -1 M3 -6 L3 -4.5 M3 -2.5 L3 -1" stroke="#d6263a" stroke-width="3.2"/>
      <path d="M-6.5 0.5 Q-5 -1.5 -2 -0.5 L-2 1.2 L-6 1.2 Q-8 1 -6.5 0.5Z M1 -0.5 Q4 -1.5 6 0 Q8 1 5 1.2 L1 1.2Z" fill="#1f6b3e" stroke="#123f24" stroke-width=".6"/>
      <path d="M-6 -17 L6 -17 L8 -6 L5 -7.5 L2.5 -5.5 L0 -7.5 L-2.5 -5.5 L-5 -7.5 L-8 -6Z" fill="#2f8a50" stroke="#174d2a" stroke-width=".8"/>
      <rect x="-7" y="-10.5" width="14" height="2.2" fill="#2c1d12"/><rect x="-1.6" y="-11" width="3.2" height="3.2" fill="none" stroke="#f2c94c" stroke-width="1"/>
      <path d="M-5.5 -21 L-11 -25 L-6 -23.5Z M5.5 -21 L11 -25 L6 -23.5Z" fill="#ffd2ae" stroke="#c99674" stroke-width=".5"/>
      <circle cy="-21.5" r="6" fill="#ffd9b8" stroke="#c99674" stroke-width=".6"/>
      <circle cx="-2.2" cy="-22" r=".9" fill="#2c1d12"/><circle cx="2.2" cy="-22" r=".9" fill="#2c1d12"/>
      <circle cx="-3.6" cy="-19.8" r="1.2" fill="#ff9bb0" opacity=".8"/><circle cx="3.6" cy="-19.8" r="1.2" fill="#ff9bb0" opacity=".8"/>
      <path d="M-1.6 -19.4 Q0 -18 1.6 -19.4" fill="none" stroke="#8a3b2a" stroke-width=".7" stroke-linecap="round"/>
      <path d="M-6.5 -25.5 Q-2 -40 9 -36 Q2 -34 6.5 -25.5Z" fill="#d6263a" stroke="#7e0d16" stroke-width=".7"/>
      <rect x="-7.5" y="-27" width="15" height="3" rx="1.4" fill="#ffffff"/>
      <circle cx="9.5" cy="-36" r="2" fill="#f2c94c" stroke="#8a5a12" stroke-width=".5"/>`;
    let elvesOut = 0;
    const MOUTH_AT = { x: 75, y: 20 };
    function sendElf(delay) {
      if (still || elvesOut >= 4) return;
      elvesOut++;
      const elf = el("g", {}, elves);
      // Drawn about 26 tall, shown half as big again.
      const body = el("g", {}, el("g", { transform: "scale(1.5)" }, elf));
      body.innerHTML = ELF;
      const [box, ribbon] = PILE_LOOKS[Math.floor(random(0, PILE_LOOKS.length))];
      const gift = el("g", {}, body);
      present(gift, 0, 0, 11, 8, box, ribbon);
      const giftAt = mover(gift, { x: 0, y: -7 });
      giftAt.update();
      // Arms holding the present out in front.
      el("path", { d: "M-5 -14 L-4 -10 M5 -14 L4 -10", stroke: "#2f8a50", "stroke-width": 2.6, "stroke-linecap": "round" }, body);
      const me = mover(elf, { x: -62 + random(-8, 8), y: 372, s: 0 });
      me.update();
      const step = { b: 0 };
      // A little hop at each step as it runs.
      const run = gsap.to(step, { b: 1, duration: 0.14, yoyo: true, repeat: -1, ease: "sine.inOut",
        onUpdate: () => body.setAttribute("transform", `translate(0 ${(-step.b * 2).toFixed(2)}) rotate(${((step.b - 0.5) * 6).toFixed(1)})`) });
      const move = () => me.update();
      gsap.timeline({ delay, onComplete: () => { run.kill(); elf.remove(); elvesOut--; } })
        // Out from behind the tree, and off to the stand.
        .to(me, { s: 1, duration: 0.25, ease: "back.out(2)", onUpdate: move })
        .to(me, { x: -6, duration: 1.3, ease: "none", onUpdate: move })
        // Up onto the stand.
        .to(me, { keyframes: { y: [372, 336, 350] }, x: 10, duration: 0.45, ease: "sine.inOut", onUpdate: move })
        // A crouch, then the present is tossed up into the jar's mouth.
        .to(me, { s: 0.85, duration: 0.15, ease: "sine.in", onUpdate: move })
        .to(me, { s: 1, duration: 0.12, onUpdate: move })
        .add(() => {
          const from = { x: me.x, y: me.y - 12 }, t = { p: 0 };
          giftAt.s = 1.5;
          elves.append(gift);
          gsap.to(t, { p: 1, duration: 0.8, ease: "none", onUpdate: () => {
            giftAt.x = from.x + (MOUTH_AT.x - from.x) * t.p;
            giftAt.y = from.y + (MOUTH_AT.y - from.y) * t.p - Math.sin(Math.PI * t.p) * 90;
            giftAt.r = t.p * 360;
            giftAt.s = 1.5 - t.p * 0.7;
            giftAt.update();
          }, onComplete: () => { gift.remove(); twinkle(MOUTH_AT.x, MOUTH_AT.y + 6); } });
        })
        // A happy jump, then back down and off behind the tree.
        .to(me, { keyframes: { y: [350, 338, 350] }, duration: 0.35, ease: "sine.inOut", onUpdate: move }, "+=0.3")
        .to(me, { flip: -1, duration: 0.01, onUpdate: move })
        .to(me, { keyframes: { y: [350, 338, 372] }, x: -8, duration: 0.45, ease: "sine.inOut", onUpdate: move })
        .to(me, { x: -62, duration: 1.2, ease: "none", onUpdate: move })
        .to(me, { s: 0, duration: 0.2, ease: "back.in(2)", onUpdate: move });
    }
    elvesFor = tier => { for (let i = 0; i <= tier; i++) sendElf(i * 0.45); };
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
    // With a box of its own on the layout page, as tall as that (below).
    let W_SLEIGH = 600, SCALE = W_SLEIGH / 1000, H_SLEIGH = W_SLEIGH * 0.435;
    const sizeSleigh = (frameWidth, width = Math.max(500, Math.min(1400, frameWidth * 0.85))) => {
      W_SLEIGH = Math.round(width);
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
      .then(team => { team3d = team; sizeTeam(); addEventListener("resize", sizeTeam); standStill(); })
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
    // (It is also tilted about its middle, nose down on the way in and up on the way out.)
    const onSleigh = (px, py) => {
      const k = gsap.getProperty(sleigh, "scale"), turn = (gsap.getProperty(sleigh, "rotation") * Math.PI) / 180;
      const dx = (px * SCALE - W_SLEIGH / 2) * k, dy = (py * SCALE - H_SLEIGH / 2) * k;
      return {
        x: gsap.getProperty(sleigh, "x") + W_SLEIGH / 2 + dx * Math.cos(turn) - dy * Math.sin(turn),
        y: gsap.getProperty(sleigh, "y") + H_SLEIGH / 2 + dx * Math.sin(turn) + dy * Math.cos(turn)
      };
    };

    // The runners' trail: two bands of aurora behind the sleigh, one from each runner, soft-edged and
    // shimmering through green, sky blue, violet and pink, the colours drifting along them; widest and
    // brightest at the sleigh, rippling more and more and fading away to nothing TRAIL_LIFE seconds behind
    // it, the two bands weaving about each other. Once the sleigh has gone they dissolve where they are,
    // from the far end (the left) to the near end (the right), over FADE_OUT seconds.
    const TRAIL_LIFE = 3.5, FADE_OUT = 1.6;
    const trailSvg = document.createElementNS(NS, "svg");
    trailSvg.setAttribute("class", "xmas-trail");
    trailSvg.innerHTML = `<defs>${[0, 1].map(i => `<linearGradient id="xmas-trail-glow${i}" gradientUnits="userSpaceOnUse"></linearGradient><linearGradient id="xmas-trail-core${i}" gradientUnits="userSpaceOnUse"></linearGradient>`).join("")}</defs>`
      + [1, 0].map(i => `<path class="glow" fill="url(#xmas-trail-glow${i})"/><path class="core" fill="url(#xmas-trail-core${i})"/>`).join("");
    sky.insertBefore(trailSvg, sleigh);
    const ribbons = [0, 1].map(i => ({
      glow: trailSvg.querySelectorAll(".glow")[1 - i], core: trailSvg.querySelectorAll(".core")[1 - i],
      glowFill: trailSvg.querySelector(`#xmas-trail-glow${i}`), coreFill: trailSvg.querySelector(`#xmas-trail-core${i}`)
    }));
    const tracks = [[], []];
    let trailOn = false, lastBurst = 0, lastMark = 0, gone = null;
    // A ribbon round the line through pts (tail first), width(u) wide at each point (u: 0 at the tail, 1 at
    // the head), moved off the line by shift(u) (across it).
    function ribbon(pts, width, shift = () => 0) {
      const one = [], other = [];
      pts.forEach((p, k) => {
        const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)];
        let nx = -(b.y - a.y), ny = b.x - a.x;
        const len = Math.hypot(nx, ny) || 1;
        const u = k / (pts.length - 1), w = width(u) / 2, off = shift(u);
        nx /= len; ny /= len;
        const cx = p.x + nx * off, cy = p.y + ny * off;
        one.push(`${(cx + nx * w).toFixed(1)} ${(cy + ny * w).toFixed(1)}`);
        other.push(`${(cx - nx * w).toFixed(1)} ${(cy - ny * w).toFixed(1)}`);
      });
      return `M${one.join("L")}L${other.reverse().join("L")}Z`;
    }
    // How bright the trail is at u along it (0 at the tail, 1 at the sleigh), and once it has gone, how
    // much of it is left: dissolving from the tail first.
    const smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    function shade(fill, colour, tail, head, strength, fadeAt) {
      // colour(u): the colour at u along it.
      fill.setAttribute("x1", tail.x.toFixed(1)); fill.setAttribute("y1", tail.y.toFixed(1));
      fill.setAttribute("x2", head.x.toFixed(1)); fill.setAttribute("y2", head.y.toFixed(1));
      let stops = "";
      for (let k = 0; k <= 8; k++) {
        const u = k / 8;
        const a = smooth(u / 0.75) * strength * (fadeAt == null ? 1 : smooth((u - fadeAt) / 0.35));
        stops += `<stop offset="${u}" stop-color="${colour(u)}" stop-opacity="${a.toFixed(3)}"/>`;
      }
      fill.innerHTML = stops;
    }
    function drawTrail(time) {
      // A point every 1/30 s, and the sleigh's runners where they are now on the end, so the ribbon is
      // always joined to them.
      const now = flying && points?.runners ? points.runners.map(point => ({ ...onSleigh(point.x, point.y), t: time })) : null;
      if (now && time - lastMark > 1 / 30) {
        lastMark = time;
        now.forEach((p, i) => tracks[i].push(p));
      }
      // Bursts of stars going off in the trail just behind the sleigh, one every 0.7 s or so, as it flies.
      const near = tracks[0];
      if (now && near.length > 5 && time - lastBurst > random(0.55, 0.85)) {
        lastBurst = time;
        const at = near[near.length - 5];
        starBurst(at.x, at.y, W_SLEIGH * random(0.06, 0.09));
      }
      if (flying) gone = null;
      else if (!gone) gone = time;
      const fade = gone == null ? null : (time - gone) / FADE_OUT;
      if (fade == null) for (const track of tracks) while (track.length && track[0].t < time - TRAIL_LIFE) track.shift();
      const widest = Math.max(14, W_SLEIGH * 0.03);
      tracks.forEach((track, i) => {
        const pts = now ? [...track, now[i]] : track;
        const r = ribbons[i];
        if (pts.length < 3 || (fade != null && fade >= 1)) { r.glow.removeAttribute("d"); r.core.removeAttribute("d"); return; }
        // Once gone, the dissolving front moves from just behind the tail to past the head.
        const fadeAt = fade == null ? null : -0.35 + fade * 1.35;
        // The far runner's band a little fainter, under the near one's, rippling the other way about it and
        // a little further round the colours.
        const strength = i ? 0.75 : 1, phase = i ? Math.PI : 0, hueShift = i ? 70 : 0;
        const spread = fade == null ? 1 : 1 + fade * 0.6;
        const wave = u => widest * 0.9 * (1 - u) * Math.sin(u * 9 - time * 2.6 + phase);
        // Green at the sleigh, through sky blue and violet to pink at the tail, the colours drifting along.
        const hue = (u, light) => `hsl(${(150 + (1 - u) * 170 + 25 * Math.sin(time * 0.9 + u * 4) + hueShift) % 360}, 95%, ${light}%)`;
        r.glow.setAttribute("d", ribbon(pts, u => widest * 2.2 * spread * (0.3 + 0.7 * u), wave));
        r.core.setAttribute("d", ribbon(pts, u => widest * 0.7 * spread * (0.2 + 0.8 * u), wave));
        shade(r.glowFill, u => hue(u, 62), pts[0], pts.at(-1), 0.6 * strength, fadeAt);
        shade(r.coreFill, u => hue(u, 82), pts[0], pts.at(-1), 0.9 * strength, fadeAt);
      });
      if (fade != null && fade >= 1) {
        tracks[0].length = 0; tracks[1].length = 0;
        gsap.ticker.remove(drawTrail); trailOn = false;
      }
    }
    const startTrail = () => { if (!trailOn) { trailOn = true; gsap.ticker.add(drawTrail); } };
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
    // The layout page's copy never starts a round: it would show on the live.
    const PREVIEW = new URLSearchParams(location.search).has("preview");
    let flying = false;
    // Where it flies on live.html, set on the layout page ("Xe ông già Noel"): the box it crosses, in this page's
    // pixels, "off" when that part is hidden, or null on a page of its own (above the jar then, across the frame).
    // It is as big as fits in the box. A side of the box at the edge of the screen is flown through; at a side
    // inside the screen it appears or fades away.
    const boxFrom = list => (list.length === 4 && list.every(Number.isFinite) ? { x: list[0], y: list[1], w: list[2], h: list[3] } : null);
    const asked = new URLSearchParams(location.search).get("sleigh");
    let flight = asked === "off" ? "off" : asked ? boxFrom(asked.split(",").map(Number)) : null;
    const crossing = () => {
      fitSky();
      const box = wrap.getBoundingClientRect(), s = box.width / wrap.offsetWidth || 1;
      sizeSleigh(0, Math.max(80, Math.min((flight.h * 0.81) / 0.435, flight.w * 0.96) / s));
      const left = (flight.x - box.left) / s, right = (flight.x + flight.w - box.left) / s, top = (flight.y - box.top) / s;
      const through = [flight.x <= 0, flight.x + flight.w >= innerWidth];
      return {
        x0: through[0] ? Math.min(left, -box.left / s) - W_SLEIGH - 20 : left - W_SLEIGH / 2,
        x1: through[1] ? Math.max(right, (innerWidth - box.left) / s) + 10 : right - W_SLEIGH / 2,
        yHigh: top, yLow: top + flight.h / s - H_SLEIGH, through,
        middle: { x: (left + right - W_SLEIGH) / 2, y: top + (flight.h / s - H_SLEIGH) / 2 }
      };
    };
    // On the layout page it stands still in the middle of its box.
    function standStill() {
      if (!PREVIEW || !team3d) return;
      if (!flight || flight === "off") return gsap.set(sleigh, { opacity: 0 });
      const { middle } = crossing();
      gsap.set(sleigh, { x: middle.x, y: middle.y, scale: 1, rotation: 0, opacity: 1, transformOrigin: "50% 50%" });
      team3d.render(1);
    }
    addEventListener("message", event => {
      if (event.origin !== location.origin || event.data?.type !== "sleigh") return;
      const { box } = event.data;
      flight = box === "off" ? "off" : box ? boxFrom([box.x, box.y, box.w, box.h]) : null;
      standStill();
    });
    addEventListener("resize", standStill);
    flySleigh = () => {
      if (PREVIEW) return standStill();
      // Hidden on the layout page: he does not come (his golden present still does, server/src/xmas.js).
      if (flight === "off" || flying || !team3d) return;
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
      const own = flight ? crossing() : null;
      if (!own) sizeSleigh(frameRight - frameLeft);
      // It comes in high and far (smaller), swoops down over the jar, and climbs away again: the lowest it
      // goes is just above the sticker, the highest the top of the frame.
      const yLow = own ? own.yLow : Math.max(frameTop + 22, Math.min(top, stickerTop - H_SLEIGH) - 64);
      const FAR = 0.75;
      const yHigh = own ? own.yHigh : Math.max(frameTop + 10 - H_SLEIGH * (1 - FAR) / 2, yLow - 90);
      const x0 = own ? own.x0 : Math.min(left, frameLeft) - W_SLEIGH - 20, x1 = own ? own.x1 : Math.max(right, frameRight) + 10, LENGTH = 9;
      const path = { p: 0 };
      const place = () => {
        const arc = Math.sin(Math.PI * path.p);
        const k = FAR + (1 - FAR) * arc;
        const x = x0 + (x1 - x0) * path.p;
        const y = yHigh + (yLow - yHigh) * arc;
        // Leaning with the way it is going: nose down on the way in, up on the way out.
        const slope = ((yLow - yHigh) * Math.PI * Math.cos(Math.PI * path.p)) / (x1 - x0);
        const seen = Math.min(1, own && !own.through[0] ? path.p / 0.15 : 1, own && !own.through[1] ? (1 - path.p) / 0.15 : 1);
        gsap.set(sleigh, { x, y, scale: k, rotation: (Math.atan(slope) * 180) / Math.PI * 0.9, opacity: seen });
      };
      gsap.set(sleigh, { opacity: 1, transformOrigin: "50% 50%" });
      place();
      // Its sound follows it across, from where it comes in on screen to where it leaves (-1 left, 1 right).
      const box = wrap.getBoundingClientRect(), s = box.width / wrap.offsetWidth || 1;
      const panAt = x => Math.max(-1, Math.min(1, ((box.left + x * s) / innerWidth) * 2 - 1));
      if (sleighSound) window.burstSfx?.santa(LENGTH, panAt(left - 60), panAt(right));
      gsap.ticker.add(drawTeam);
      gsap.ticker.add(trail);
      startTrail();
      // Santa over the jar's mouth: when his presents (about 280 across the picture) are above it.
      const dropAt = ((MOUTH.x - 280 * SCALE - 20 - x0) / (x1 - x0)) * LENGTH;
      gsap.timeline({ onComplete: () => { flying = false; gsap.ticker.remove(drawTeam); gsap.ticker.remove(trail); points = null; gsap.set(sleigh, { opacity: 0 }); } })
        .to(path, { p: 1, duration: LENGTH, ease: "none", onUpdate: place }, 0)
        // "Ho Ho Ho!" with his laugh (sfx.js plays it 0.8 s in).
        .fromTo(hoho, { opacity: 0, scale: 0.4, transformOrigin: "50% 100%" }, { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(2.5)" }, 0.8)
        .to(hoho, { y: -4, duration: 0.25, ease: "sine.inOut", yoyo: true, repeat: 5 }, 1.15)
        .to(hoho, { opacity: 0, duration: 0.4 }, 3.4)
        .add(() => dropPresent(), Math.max(0.5, Math.min(LENGTH - 1, dropAt)))
        // As it leaves, the snow in the globe whirls up after it.
        .add(() => swirlGlobe(2), LENGTH - 0.6);
    };
    // Every 5 minutes, when the server says (server/src/xmas.js, so every page flies together and the countdown
    // holds), and whenever a big gift lands. The server starts the rounds once a page like this is open.
    gsap.set(sleigh, { opacity: 0 });
    // Its bells and Santa's laugh, unless switched off on the control page ("Tiếng xe Noel").
    let sleighSound = true;
    const hearSettings = settings => { if (settings) sleighSound = settings.sleighSound !== false; };
    fetch("/api/effects").then(res => res.json()).then(hearSettings).catch(() => {});
    socket.on("effects", hearSettings);
    socket.on("xmas-sleigh", () => flySleigh());
    if (!PREVIEW) {
      const hello = () => socket.emit("xmas-hello");
      socket.on("connect", hello);
      if (socket.connected) hello();
    }
    // For trying it from the browser's console.
    window.xmasFlySleigh = () => flySleigh();

    // "Thử tính năng Noel" on the control page (server/src/xmas.js): one thing tried at a time. Comments, likes
    // and the golden present come as the real ones do. Nothing is saved.
    socket.on("xmas-test", ({ what } = {}) => {
      if (PREVIEW) return;
      const tests = {
        sleigh: () => flySleigh(),
        tree: testTree,
        pile: testPile,
        elves: () => elvesFor(2),
        globe: () => { swirlGlobe(2); ringBowBell(); }
      };
      tests[what]?.();
    });

    // ---------- What the viewers do: comments, wishes, likes, and catching Santa's golden present ----------
    // (server/src/xmas.js sends them.) Things here are placed in .jar-wrap units on the sky layer.
    const toSky = rect => {
      const box = wrap.getBoundingClientRect(), s = box.width / wrap.offsetWidth || 1;
      return { x: (rect.left - box.left) / s, y: (rect.top - box.top) / s, w: rect.width / s, h: rect.height / s };
    };
    const safe = text => String(text ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

    // A sky lantern for a comment about Christmas, with the person's name, rising from the yard up past the
    // top of the frame, swaying; a golden one, with a heart, for a wish.
    const LANTERN = `<svg viewBox="-16 -24 32 46" aria-hidden="true">
        <ellipse cx="0" cy="-2" rx="15" ry="19" class="glow"/>
        <path d="M-10 -18 Q0 -23 10 -18 L12 9 Q0 13 -12 9Z" class="paper"/>
        <path d="M-5 -19 L-6 10 M5 -19 L6 10 M-11 -5 Q0 -2 11 -5" class="rib"/>
        <ellipse cx="0" cy="10" rx="7" ry="2.6" class="mouth"/>
        <ellipse cx="0" cy="7" rx="3" ry="4.5" class="flame"/>
      </svg>`;
    let lanternsUp = 0;
    const lanternQueue = [];
    function sendLantern({ name, wish }) {
      if (lanternsUp >= 10) {
        if (lanternQueue.length < 15) lanternQueue.push({ name, wish });
        return;
      }
      lanternsUp++;
      fitSky();
      const { left, top } = snowArea();
      const lantern = document.createElement("div");
      lantern.className = `xmas-lantern${wish ? " wish" : ""}`;
      lantern.innerHTML = `${LANTERN}${wish ? '<span class="heart">💌</span>' : ""}<span class="name">${safe(name)}</span>`;
      sky.append(lantern);
      const x = random(Math.max(left, -240) + 10, -10), from = 330, to = top - 80, size = wish ? 1.3 : 1;
      const duration = random(10, 13) * (wish ? 1.15 : 1);
      const swing = random(14, 26) * (Math.random() < 0.5 ? -1 : 1);
      gsap.set(lantern, { x, y: from, scale: 0.3 * size, opacity: 0, rotation: 0 });
      gsap.timeline({ onComplete: () => {
        lantern.remove();
        lanternsUp--;
        if (lanternQueue.length) gsap.delayedCall(0.4, () => lanternQueue.length && sendLantern(lanternQueue.shift()));
      } })
        .to(lantern, { opacity: 1, scale: size, duration: 0.8, ease: "back.out(2)" }, 0)
        .to(lantern, { y: to, duration, ease: "sine.in" }, 0)
        .to(lantern, { keyframes: { x: [x, x + swing, x - swing * 0.6, x + swing * 0.8, x], rotation: [0, 6, -5, 4, 0] }, duration, ease: "sine.inOut" }, 0)
        .to(lantern, { opacity: 0, scale: size * 0.7, duration: duration * 0.25, ease: "sine.in" }, duration * 0.75);
      if (wish) gsap.delayedCall(0.3, () => starBurst(x + 16, from, 40));
    }

    // Ennie thanking someone out loud for a wish, with what she says in a bubble beside her on the lid: one
    // at a time, at most once every 30 seconds (a wish in between gets its lantern only, nobody waits to be
    // thanked late), and each person at most once every 10 minutes.
    const THANKS_GAP_MS = 30 * 1000;
    let wishWords = [];
    fetch("/media/wish/wishes.json").then(res => (res.ok ? res.json() : [])).then(list => { wishWords = list; }).catch(() => {});
    const thanked = new Map();
    let speaking = false, lastWish = "", lastThanks = 0;
    const bubble = document.createElement("div");
    bubble.className = "xmas-bubble";
    sky.append(bubble);
    gsap.set(bubble, { opacity: 0 });
    function thank(user) {
      const now = Date.now();
      if (speaking || !wishWords.length || now - lastThanks < THANKS_GAP_MS) return;
      if (now - (thanked.get(user.id) ?? 0) < 10 * 60 * 1000) return;
      thanked.set(user.id, now);
      lastThanks = now;
      speak(user);
    }
    function speak(user) {
      speaking = true;
      const choices = wishWords.filter(wish => wish.file !== lastWish);
      const wish = choices[Math.floor(random(0, choices.length))];
      lastWish = wish.file;
      bubble.innerHTML = `<b>Cảm ơn ${safe(user.nickname)}! 💖</b><span>${safe(wish.words)}</span>`;
      // Beside Ennie's head on the lid, to its left.
      const sticker = document.querySelector(".ennie-sticker-xmas, img.ennie-sticker");
      fitSky();
      const at = sticker ? toSky(sticker.getBoundingClientRect()) : { x: 40, y: -160, w: 240, h: 160 };
      gsap.set(bubble, { x: at.x + at.w * 0.3, y: at.y + at.h * 0.35, xPercent: -100, yPercent: -100 });
      let shown = false;
      const show = seconds => {
        if (shown) return;
        shown = true;
        gsap.timeline({ onComplete: () => { speaking = false; } })
          .fromTo(bubble, { opacity: 0, scale: 0.6, transformOrigin: "100% 100%" }, { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(2)" })
          .to(bubble, { opacity: 0, scale: 0.9, duration: 0.3 }, `+=${Math.max(4, seconds + 0.4)}`);
      };
      window.burstSfx?.wish?.(wish.file.replace(/\.mp3$/, ""), show);
      // Without sound (not allowed yet, or muted) the bubble still shows.
      gsap.delayedCall(1.2, () => show(5));
    }

    socket.on("xmas-chat", ({ user, kind } = {}) => {
      if (!user?.nickname) return;
      sendLantern({ name: user.nickname, wish: kind === "wish" });
      if (kind === "wish") thank(user);
    });

    // Likes: snowflakes and little hearts falling into the globe, and the live's total of likes lighting the
    // tree outside (lightTree, with the yard).
    const LIKE_BITS = [["❄", "#ffffff"], ["❅", "#eaf6ff"], ["♥", "#ff8fb8"], ["❆", "#ffffff"], ["♥", "#ff5c8a"]];
    let likeBits = 0;
    socket.on("xmas-like", ({ count = 1, total = 0 } = {}) => {
      for (let i = 0; i < Math.min(8, count) && likeBits < 60; i++) {
        likeBits++;
        const [text, colour] = LIKE_BITS[Math.floor(random(0, LIKE_BITS.length))];
        const bit = document.createElement("span");
        bit.className = "xmas-likebit";
        bit.textContent = text;
        bit.style.color = colour;
        sky.append(bit);
        const x = random(40, 250);
        gsap.set(bit, { x, y: random(-70, -30), scale: random(0.8, 1.5), opacity: 0 });
        gsap.timeline({ delay: i * 0.08, onComplete: () => { bit.remove(); likeBits--; } })
          .to(bit, { opacity: 1, duration: 0.2 })
          .to(bit, { y: random(170, 320), x: x + random(-20, 20), rotation: random(-120, 120), duration: random(1.6, 2.4), ease: "sine.in" }, 0)
          .to(bit, { opacity: 0, duration: 0.4 }, ">-0.4");
      }
      if (total > 0) lightTree(total);
    });

    // Santa's golden present: when he flies past on his rounds he drops it, and the first to send a gift of
    // the price it shows catches it. On live.html it is a part of its own (catch.html), and here there is
    // only its sound; on a page of its own it comes down on a little parachute beside the jar, with a card
    // under it saying which gift catches it and how long is left.
    const ON_LIVE = new URLSearchParams(location.search).has("box");
    const CATCH_AT = { x: -185, y: 50 }; // the middle of the present
    let catchBox = null, catchCard = null, catchRound = null, catchClock = null;
    const goldBox = () => {
      const box = document.createElement("div");
      box.className = "xmas-goldbox";
      box.innerHTML = `<svg viewBox="-30 -64 60 80" aria-hidden="true">
          <path d="M-28 -40 Q0 -70 28 -40 Q14 -46 0 -40 Q-14 -46 -28 -40Z" fill="#d6263a" stroke="#7e0d16" stroke-width="1.2"/>
          <path d="M-14 -44 Q0 -66 14 -44 Q7 -46 0 -41 Q-7 -46 -14 -44Z" fill="#ffffff" opacity=".9"/>
          <path d="M-27 -40 L-10 -8 M27 -40 L10 -8 M0 -40 L0 -10" stroke="#c9a24a" stroke-width="1"/>
          <circle r="22" cy="2" class="halo"/>
        </svg>`;
      const gift = el("svg", { viewBox: "-14 -20 28 22", class: "box" });
      present(gift, 0, 1, 20, 14, "url(#xGold)", "#d6263a");
      box.append(gift);
      sky.append(box);
      return box;
    };
    function clearCatch() {
      catchClock?.kill();
      catchBox?.remove();
      catchCard?.remove();
      catchBox = catchCard = catchClock = null;
    }
    function openCatch(round) {
      if (catchRound?.id === round.id) return;
      clearCatch();
      catchRound = round;
      if (ON_LIVE) { window.burstSfx?.sparkle?.(); return; }
      fitSky();
      const left = Math.max(0, (round.endsAt - Date.now()) / 1000);
      catchBox = goldBox();
      const from = flying && points ? onSleigh(points.sack.x, points.sack.y) : { x: CATCH_AT.x + 60, y: CATCH_AT.y - 300 };
      gsap.set(catchBox, { x: from.x - 30, y: from.y - 40, scale: 0.5, opacity: 1 });
      gsap.timeline()
        .to(catchBox, { x: CATCH_AT.x - 30, y: CATCH_AT.y - 40, scale: 1, duration: 1.6, ease: "sine.out" })
        .to(catchBox, { y: CATCH_AT.y - 36, rotation: 4, duration: 1.1, ease: "sine.inOut", yoyo: true, repeat: -1 });
      catchCard = document.createElement("div");
      catchCard.className = "xmas-catchcard";
      const gift = round.gift ?? {};
      catchCard.innerHTML = `<div class="title">🎁 Hộp quà của ông già Noel!</div>
        <div class="how">Tặng ${gift.image ? `<img src="${safe(gift.image)}" alt="">` : ""}<b>${round.price} xu</b> đầu tiên để mở quà!</div>
        <div class="which">${safe(gift.name ?? "")}${gift.name ? " hoặc quà nào cũng giá " + round.price + " xu" : ""}</div>
        <div class="clock"><i></i><span>${Math.ceil(left)}</span></div>`;
      sky.append(catchCard);
      gsap.set(catchCard, { x: CATCH_AT.x, y: CATCH_AT.y + 46, xPercent: -50 });
      gsap.fromTo(catchCard, { opacity: 0, scale: 0.6, transformOrigin: "50% 0%" }, { opacity: 1, scale: 1, duration: 0.5, delay: 1.2, ease: "back.out(2)" });
      const bar = catchCard.querySelector(".clock i"), seconds = catchCard.querySelector(".clock span");
      const t = { left };
      catchClock = gsap.to(t, { left: 0, duration: left, ease: "none", onUpdate: () => {
        bar.style.width = `${(t.left / (round.seconds ?? 20)) * 100}%`;
        seconds.textContent = Math.ceil(t.left);
        catchCard.classList.toggle("hurry", t.left < 6);
      } });
      window.burstSfx?.sparkle?.();
    }
    function wonCatch({ id, user, reward }) {
      if (ON_LIVE && catchRound?.id === id) { window.burstSfx?.fanfare?.(); return; }
      if (!catchBox || catchRound?.id !== id) return;
      catchClock?.kill();
      const box = catchBox, card = catchCard;
      catchBox = catchCard = null;
      gsap.killTweensOf(box);
      card.classList.add("won");
      card.innerHTML = `<div class="title">🎉 Mở được quà!</div>
        <div class="who">${user.avatar ? `<img src="${safe(user.avatar)}" alt="" referrerpolicy="no-referrer">` : ""}<b>${safe(user.nickname)}</b></div>
        <div class="reward">${safe(reward)}</div>`;
      gsap.fromTo(card, { opacity: 1, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.6, ease: "elastic.out(1.1, .4)" });
      gsap.to(box, { y: CATCH_AT.y - 60, scale: 1.3, rotation: 0, duration: 0.4, ease: "back.out(2)", onComplete: () => {
        starBurst(CATCH_AT.x, CATCH_AT.y - 20, 80);
        starBurst(CATCH_AT.x - 40, CATCH_AT.y - 40, 50);
        starBurst(CATCH_AT.x + 40, CATCH_AT.y - 40, 50);
        gsap.to(box, { opacity: 0, scale: 1.8, duration: 0.3, onComplete: () => box.remove() });
      } });
      window.burstSfx?.fanfare?.();
      gsap.to(card, { opacity: 0, y: "-=20", duration: 0.6, delay: 9, onComplete: () => card.remove() });
    }
    function missedCatch({ id }) {
      if (!catchBox || catchRound?.id !== id) return;
      catchClock?.kill();
      const box = catchBox, card = catchCard;
      catchBox = catchCard = null;
      gsap.killTweensOf(box);
      card.classList.add("missed");
      card.innerHTML = `<div class="title">Hộp quà bay mất rồi… 🎈</div><div class="which">Lần sau nhanh tay nha!</div>`;
      gsap.to(box, { y: "-=330", x: "+=60", rotation: -10, opacity: 0, duration: 3, ease: "sine.in", onComplete: () => box.remove() });
      gsap.to(card, { opacity: 0, duration: 0.6, delay: 4, onComplete: () => card.remove() });
    }
    socket.on("xmas-catch", round => {
      if (round?.state === "open") openCatch(round);
      else if (round?.state === "won") wonCatch(round);
      else if (round?.state === "missed") missedCatch(round);
      else if (round?.state === "off" && catchRound?.id === round.id) clearCatch();
    });
  }

  // ---------- Reindeer antlers on Ennie on the jar's lid ----------
  // The sticker (models/ennie.png) is an animated PNG of 16 pictures. At Christmas it is played on a canvas
  // instead, picture by picture, with a headband of antlers drawn on her head in each: HEAD has where the
  // top of her head is in every picture (x, y in the 384 x 256 picture) and how far it is tilted (degrees).
  // Browsers without ImageDecoder keep the plain sticker.
  if (!TANK && "ImageDecoder" in window) {
    const HEAD = [[194, 6, 0], [191, 7, 6], [186, 10, -9], [198, 10, 3], [190, 12, 0], [195, 15, 0], [194, 32, 0], [190, 19, 0],
      [195, 8, 0], [212, 7, -5], [201, 8, 3], [243, 11, 0], [189, 11, 0], [183, 5, 8], [186, 6, 0], [205, 6, 2]];
    // Two branching antlers in brown with a light edge, on a red headband with a sprig of holly and a gold
    // bell; (0, 0) is the middle of the headband, on top of her head.
    const antler = `<g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M0 0C-2-14-10-26-20-38C-24-44-26-50-24-57M-8-20C-1-26 2-32 2-41M-17-34C-10-40-8-46-9-53M-22-45C-30-47-36-52-38-59" stroke="#4a2a12" stroke-width="10"/>
        <path d="M0 0C-2-14-10-26-20-38C-24-44-26-50-24-57M-8-20C-1-26 2-32 2-41M-17-34C-10-40-8-46-9-53M-22-45C-30-47-36-52-38-59" stroke="#9a6534" stroke-width="7"/>
        <path d="M-1-3C-3-15-10-26-19-37M-7-22C-2-27 0-32 0-38M-16-36C-11-40-10-44-10-49" stroke="#d6a56b" stroke-width="2" opacity=".8"/>
      </g>`;
    const art = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-75 -72 150 90" width="300" height="180">
      <g transform="translate(-24 4)">${antler}</g>
      <g transform="translate(24 4) scale(-1 1)">${antler}</g>
      <path d="M-44 10Q0-10 44 10" fill="none" stroke="#5a0d16" stroke-width="9" stroke-linecap="round"/>
      <path d="M-44 10Q0-10 44 10" fill="none" stroke="#d6263a" stroke-width="6" stroke-linecap="round"/>
      <path d="M-40 7Q0-11 40 7" fill="none" stroke="#ff8a95" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
      <g transform="translate(-30 4)">
        <path d="M0 0C-6-6-14-6-18-2C-14 0-12 4-14 8C-8 4-4 4 0 0Z" fill="#2f8f4e" stroke="#174d2a" stroke-width="1.5"/>
        <path d="M0 0C6-7 14-7 17-3C13-1 12 3 14 7C8 3 4 4 0 0Z" fill="#3aa35c" stroke="#174d2a" stroke-width="1.5"/>
        <circle cx="-3" cy="2" r="3.6" fill="#e0233a" stroke="#6d0d18" stroke-width="1.2"/>
        <circle cx="3" cy="3" r="3.6" fill="#e0233a" stroke="#6d0d18" stroke-width="1.2"/>
        <circle cx="0" cy="-2.5" r="3.6" fill="#f0364c" stroke="#6d0d18" stroke-width="1.2"/>
      </g>
      <g transform="translate(31 6)">
        <circle r="6" fill="#f2c94c" stroke="#7a5410" stroke-width="1.5"/>
        <path d="M-4 1.5H4" stroke="#7a5410" stroke-width="1.4"/>
        <circle cx="-2" cy="-2" r="1.6" fill="#fff6d0"/>
      </g>
    </svg>`;
    const band = new Image();
    band.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(art)}`;
    (async () => {
      const sticker = await new Promise(resolve => {
        const find = () => { const found = document.querySelector("img.ennie-sticker"); found ? resolve(found) : setTimeout(find, 200); };
        find();
      });
      const data = await fetch(sticker.src).then(res => res.arrayBuffer());
      const decoder = new ImageDecoder({ data, type: "image/png" });
      await decoder.tracks.ready;
      const frames = [];
      for (let i = 0; i < decoder.tracks.selectedTrack.frameCount; i++) {
        const { image } = await decoder.decode({ frameIndex: i });
        frames.push({ bitmap: await createImageBitmap(image), ms: (image.duration ?? 220000) / 1000 || 220 });
        image.close();
      }
      await band.decode().catch(() => {});
      if (!frames.length) return;
      const canvas = document.createElement("canvas");
      canvas.className = "ennie-sticker-xmas";
      sticker.after(canvas);
      sticker.style.visibility = "hidden";
      const ctx = canvas.getContext("2d");
      const ROOM = 70, BAND = 1.05;
      let index = 0, shownAt = performance.now(), drawn = -1, size = "";
      const draw = now => {
        requestAnimationFrame(draw);
        // Where dogmain.js puts the sticker, kept up with.
        const { left, top, width, height } = sticker.style;
        const place = `${left}|${top}|${width}|${height}|${devicePixelRatio}`;
        if (place !== size) {
          size = place;
          // Taller than the sticker by ROOM (in picture pixels) at the top, for the antlers.
          const w = parseFloat(width) || 384, h = parseFloat(height) || 256, room = (ROOM * w) / 384;
          Object.assign(canvas.style, { left, top: `${(parseFloat(top) || 0) - room}px`, width, height: `${h + room}px` });
          canvas.width = Math.round(w * devicePixelRatio);
          canvas.height = Math.round((h + room) * devicePixelRatio);
          drawn = -1;
        }
        while (now - shownAt > frames[index].ms) { shownAt += frames[index].ms; index = (index + 1) % frames.length; }
        if (now - shownAt > 2000) shownAt = now;
        if (drawn === index) return;
        drawn = index;
        const k = canvas.width / 384;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(frames[index].bitmap, 0, ROOM * k, 384 * k, 256 * k);
        const [x, y, tilt] = HEAD[index] ?? HEAD[0];
        // The headband sits a little way down into her fur; the drawing is 150 x 90 with its middle at 75, 72.
        ctx.setTransform(k, 0, 0, k, x * k, (ROOM + y + 20) * k);
        ctx.rotate((tilt * Math.PI) / 180);
        if (band.complete && band.naturalWidth) ctx.drawImage(band, -75 * BAND, -72 * BAND, 150 * BAND, 90 * BAND);
      };
      requestAnimationFrame(draw);
    })().catch(error => console.warn("Ennie's antlers could not be drawn:", error));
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
  // Paused while a game (the jar game or "Khủng Long Cắn") is on (server/src/xmas.js): a gift only falls into the jar, with no sleigh, elves
  // or bell.
  let xmasPaused = false;
  if (typeof socket !== "undefined") socket.on("xmas-paused", ({ paused } = {}) => { xmasPaused = paused === true; });
  const usual = window.jarDecorGift;
  window.jarDecorGift = (tier = 0) => {
    lastGift = Date.now();
    usual?.(tier);
    if (xmasPaused) return;
    swirlGlobe(tier);
    if (tier >= 2) flySleigh();
    elvesFor(tier);
    ringBowBell();
  };
})();
