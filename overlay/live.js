// Lays out the parts of the overlay on the single Studio source (live.html). Each part is its own page in
// a frame, placed on a 1080x1920 stage by the layout from the server (data/layout.json), which the layout
// page (layout.html) changes. The stage is scaled to fit the source, so any source size shows the same.
(() => {
  const STAGE = { w: 1080, h: 1920 };
  const params = new URLSearchParams(location.search);
  const preview = params.has("preview");
  const stage = document.getElementById("stage");

  // The page shown in each part. On the jar the welcome frame is left out, since it has a part of its own.
  // The welcome frame may draw outside its box, by BLEED of the box on each side, so its bursts of light
  // are not cut off at the edge; welcome.html?layer fits the drawing to the box in the middle.
  const BLEED = { welcome: 0.3 };
  // The sleigh is drawn by the jar's page, which is told where it flies: its box, or "off" when hidden.
  let sleigh = null;
  function tellSleigh(frame) {
    try { frame.contentWindow?.postMessage({ type: "sleigh", box: sleigh }, location.origin); } catch { /* not loaded */ }
  }
  function source(id, layer) {
    const query = new URLSearchParams();
    if (id === "jar") {
      query.set("nowelcome", "");
      // Where the jar's box is from the start, so it does not first fill the whole stage.
      query.set("box", [layer.x, layer.y, layer.w, layer.h, Math.min(Number.isFinite(layer.drop) ? layer.drop : layer.y, layer.y), floorOf(layer), ...wallsOf(layer)].join(","));
      if (sleigh) query.set("sleigh", sleigh === "off" ? "off" : [sleigh.x, sleigh.y, sleigh.w, sleigh.h].join(","));
      for (const key of ["jar", "dog", "cat", "nosticker", "sfx", "roam"]) if (params.has(key)) query.set(key, params.get(key));
    }
    if (id === "welcome") query.set("layer", "");
    if (id === "pk" && Number.isFinite(layer.veil)) query.set("veil", layer.veil);
    if (id === "catch" && layer.style) query.set("style", layer.style);
    if (id === "surprise" && strip) query.set("side", strip.side);
    if (preview) {
      query.set("preview", "");
      if (id === "welcome") query.set("test", "hold");
      if (id === "heart" || id === "levelup") query.set("hold", "");
    }
    const page = { jar: "/overlay.html", welcome: "/welcome.html", heart: "/heart.html", levelup: "/levelup.html", pk: "/pk.html", catch: "/catch.html", surprise: "/surprise.html", croc: "/croc.html" }[id];
    const search = query.toString().replace(/=(&|$)/g, "$1");
    return page && (search ? `${page}?${search}` : page);
  }

  // Where gifts that spill out of the jar land: the floor set on the layout page, or the bottom of the box.
  const floorOf = layer => Math.max(layer.y, Number.isFinite(layer.floor) ? layer.floor : layer.y + layer.h);
  // How far to either side they can roll: the walls set on the layout page, or the box's sides.
  const wallsOf = layer => [
    Number.isFinite(layer.wallLeft) ? layer.wallLeft : layer.x,
    Number.isFinite(layer.wallRight) ? layer.wallRight : layer.x + layer.w
  ];

  // The countdown beside the golden present: not a part of its own, but placed by it (surprise-place.js).
  let strip = null;

  const frames = new Map();
  // The jar's page covers the whole stage (for the big gift effect) and is told where its box is and how
  // high the gifts' ceiling is (drop), in its own pixels, which are the stage's.
  function tellBox(frame) {
    const box = frame._box;
    if (!box) return;
    try { frame.contentWindow?.postMessage({ type: "box", ...box }, location.origin); } catch { /* not loaded */ }
  }
  function frameFor(id, layer) {
    if (frames.has(id)) return frames.get(id);
    const src = source(id, layer);
    if (!src) return null;
    const frame = document.createElement("iframe");
    frame.className = "layer";
    frame.dataset.id = id;
    frame.allow = "autoplay";
    frame.setAttribute("aria-hidden", "true");
    frame.src = src;
    frame.addEventListener("load", () => {
      tellBox(frame);
      if (id === "jar") tellSleigh(frame);
      if (Number.isFinite(frame._veil)) frame.contentWindow?.postMessage({ type: "veil", veil: frame._veil }, location.origin);
      if (frame._side) frame.contentWindow?.postMessage({ type: "side", side: frame._side }, location.origin);
      if (frame._style) frame.contentWindow?.postMessage({ type: "style", style: frame._style }, location.origin);
      if (frame._edge) frame.contentWindow?.postMessage({ type: "croc-edge", side: frame._edge }, location.origin);
    });
    stage.append(frame);
    frames.set(id, frame);
    return frame;
  }

  // "Khủng Long Cắn" folded (croc.js says so): its small card goes against the edge of the screen nearer to the
  // part, at the part's own height, like the countdown strip against the wall; back in its own box when it unfolds.
  function placeCroc(frame) {
    const layer = frame._layer;
    if (!layer) return;
    const side = layer.x + layer.w / 2 < STAGE.w / 2 ? "left" : "right";
    const x = !frame._folded ? layer.x : side === "left" ? 0 : STAGE.w - layer.w;
    Object.assign(frame.style, { left: `${x}px`, top: `${layer.y}px`, width: `${layer.w}px`, height: `${layer.h}px` });
    if (frame._edge !== side) {
      frame._edge = side;
      try { frame.contentWindow?.postMessage({ type: "croc-edge", side }, location.origin); } catch { /* not loaded */ }
    }
  }

  function apply(layers) {
    if (!Array.isArray(layers)) return;
    strip = window.placeSurprise(layers, STAGE);
    layers = layers.filter(layer => layer.id !== "surprise").concat(strip ?? { id: "surprise", visible: false });
    const way = layers.find(layer => layer.id === "sleigh");
    const next = !way ? null : way.visible === false ? "off" : { x: way.x, y: way.y, w: way.w, h: way.h };
    if (JSON.stringify(next) !== JSON.stringify(sleigh)) {
      sleigh = next;
      if (frames.has("jar")) tellSleigh(frames.get("jar"));
    }
    layers.forEach((layer, index) => {
      if (layer.id === "sleigh") return;
      // A hidden part is closed, not just made invisible: hidden, the heart clip would still be heard and
      // the welcome frame would still take welcomes that nobody sees. Shown again, it loads afresh.
      if (layer.visible === false) {
        frames.get(layer.id)?.remove();
        frames.delete(layer.id);
        return;
      }
      const frame = frameFor(layer.id, layer);
      if (!frame) return;
      const style = frame.style;
      if (layer.id === "jar") {
        Object.assign(style, { left: "0px", top: "0px", width: `${STAGE.w}px`, height: `${STAGE.h}px` });
        const box = { x: layer.x, y: layer.y, w: layer.w, h: layer.h, top: Math.min(Number.isFinite(layer.drop) ? layer.drop : layer.y, layer.y), floor: floorOf(layer), walls: wallsOf(layer) };
        if (JSON.stringify(box) !== JSON.stringify(frame._box)) { frame._box = box; tellBox(frame); }
      } else {
        // The game panel's background strength, told to its page when it changes.
        if (layer.id === "pk" && Number.isFinite(layer.veil) && frame._veil !== layer.veil) {
          frame._veil = layer.veil;
          try { frame.contentWindow?.postMessage({ type: "veil", veil: layer.veil }, location.origin); } catch { /* not loaded */ }
        }
        // The golden present's look, likewise.
        if (layer.id === "catch" && layer.style && frame._style !== layer.style) {
          frame._style = layer.style;
          try { frame.contentWindow?.postMessage({ type: "style", style: layer.style }, location.origin); } catch { /* not loaded */ }
        }
        const bleed = BLEED[layer.id] ?? 0;
        if (layer.id === "surprise" && frame._side !== strip.side) {
          frame._side = strip.side;
          try { frame.contentWindow?.postMessage({ type: "side", side: frame._side }, location.origin); } catch { /* not loaded */ }
        }
        if (layer.id === "croc") {
          frame._layer = layer;
          placeCroc(frame);
        } else {
          style.left = `${layer.x - layer.w * bleed}px`;
          style.top = `${layer.y - layer.h * bleed}px`;
          style.width = `${layer.w * (1 + 2 * bleed)}px`;
          style.height = `${layer.h * (1 + 2 * bleed)}px`;
        }
      }
      style.zIndex = String(index + 1); // first in the list is the bottom layer
    });
  }

  function fit() {
    const scale = Math.min(innerWidth / STAGE.w, innerHeight / STAGE.h);
    // Centred across, but down against the bottom: when the source is taller than 9:16 (TikTok's Mobile view), the
    // spare room goes above, under TikTok's own bars, and the jar still sits on the bottom edge.
    const left = (innerWidth - STAGE.w * scale) / 2, top = innerHeight - STAGE.h * scale;
    stage.style.transform = `translate(${left}px, ${top}px) scale(${scale})`;
  }
  fit();
  addEventListener("resize", fit);

  // The layout page moves its preview while a part is being dragged, before the change is saved.
  if (preview) {
    addEventListener("message", event => {
      if (event.origin === location.origin && event.data?.type === "layout") apply(event.data.layers);
    });
  }

  addEventListener("message", event => {
    const frame = frames.get("croc");
    if (event.origin !== location.origin || event.data?.type !== "croc-folded" || !frame || event.source !== frame.contentWindow) return;
    frame._folded = event.data.folded === true;
    placeCroc(frame);
  });

  const socket = io();
  socket.on("layout", layers => { if (!preview) apply(layers); });
  // "Tải lại overlay" on the control page: the page and every part in it load afresh. Only the pages: the
  // jar, the donors and everything else come back from the server as they were.
  socket.on("overlay-reload", () => { if (!preview) location.reload(); });
  // Fetched again after every reconnect, in case it changed while the server was away.
  const load = () => fetch("/api/layout").then(res => res.json()).then(data => apply(data.layers)).catch(() => {});
  socket.on("connect", load);
  load();
})();
