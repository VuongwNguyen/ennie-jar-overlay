// The countdown to Santa's next round, as a part of live.html (surprise.html): an upright strip along the wall on
// the golden present's side (live.js says which and puts it there). The server says when the next one is ("xmas-next"); while a
// golden present is out it slides into the wall, out of the way.
(() => {
  if (!window.XMAS) return;
  const params = new URLSearchParams(location.search);
  const strip = document.getElementById("strip"), time = document.getElementById("time");
  const preview = params.has("preview");
  let away = false; // in the wall
  // Scaled to the box and kept against its outer side.
  const fit = () => {
    const scale = Math.min(innerWidth / (strip.offsetWidth || 1), innerHeight / (strip.offsetHeight || 1));
    const width = strip.offsetWidth * scale, right = strip.dataset.side === "right";
    const x = (right ? innerWidth - width : 0) + (away ? (right ? 1 : -1) * (width + 4) : 0);
    strip.style.transform = `translate(${x}px, ${(innerHeight - strip.offsetHeight * scale) / 2}px) scale(${scale})`;
  };
  const setSide = side => { strip.dataset.side = side === "right" ? "right" : "left"; fit(); };
  addEventListener("resize", fit);
  addEventListener("message", event => {
    if (event.origin === location.origin && event.data?.type === "side") setSide(event.data.side);
  });

  let at = null, every = 300_000, offset = 0, busyUntil = 0;
  function paint() {
    const now = Date.now() + offset;
    strip.hidden = !at;
    if (!at) return;
    away = now < busyUntil;
    const left = Math.max(0, at - now), seconds = Math.ceil(left / 1000);
    time.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
    strip.style.setProperty("--left", Math.min(1, left / every).toFixed(4));
    fit();
  }
  setSide(params.get("side"));
  if (preview) {
    at = Date.now() + 200_000;
    paint();
    return;
  }
  const socket = io();
  socket.on("xmas-next", next => {
    at = next?.at ?? null;
    every = next?.every || every;
    offset = (next?.now ?? Date.now()) - Date.now();
    paint();
  });
  socket.on("xmas-catch", event => {
    // As long as the present shows (catch.js): while it is out, then who opened it, or that it flew away.
    const now = Date.now() + offset;
    busyUntil = event?.state === "open" ? event.endsAt + 4500 : event?.state === "won" ? now + 9500 : event?.state === "missed" ? now + 4500 : 0;
    paint();
  });
  setInterval(paint, 250);
})();
